CREATE TEMP TABLE dim_customer AS
SELECT
    c.*,
    g.geolocation_zip_code_prefix IS NOT NULL AS has_geolocation_prefix,
    list_contains(g.geolocation_states, c.customer_state) AS has_geolocation_state_match
FROM stg_customers AS c
LEFT JOIN stg_geolocation_prefixes AS g
    ON c.customer_zip_code_prefix = g.geolocation_zip_code_prefix;

CREATE TEMP TABLE dim_seller AS
SELECT
    s.*,
    g.geolocation_zip_code_prefix IS NOT NULL AS has_geolocation_prefix,
    list_contains(g.geolocation_states, s.seller_state) AS has_geolocation_state_match
FROM stg_sellers AS s
LEFT JOIN stg_geolocation_prefixes AS g
    ON s.seller_zip_code_prefix = g.geolocation_zip_code_prefix;

CREATE TEMP TABLE dim_product AS
SELECT
    p.*,
    coalesce(replace(nullif(trim(p.product_category_name), ''), '_', ' '), 'Sem categoria') AS category_label_pt,
    t.product_category_name_english,
    CASE
        WHEN nullif(trim(p.product_category_name), '') IS NULL THEN 'sem_categoria'
        WHEN t.product_category_name_english IS NULL THEN 'sem_traducao'
        ELSE 'traduzida'
    END AS category_translation_status
FROM stg_products AS p
LEFT JOIN stg_category_translation AS t
    ON nullif(trim(p.product_category_name), '') = t.category_key;

CREATE TEMP TABLE fct_orders AS
SELECT
    o.*,
    o.order_purchase_timestamp::DATE AS purchase_date,
    o.order_approved_at::DATE AS approval_date,
    o.order_delivered_carrier_date::DATE AS carrier_date,
    o.order_delivered_customer_date::DATE AS delivery_date,
    o.order_estimated_delivery_date::DATE AS estimated_delivery_date,
    o.order_approved_at < o.order_purchase_timestamp AS approval_before_purchase,
    o.order_delivered_carrier_date < o.order_purchase_timestamp AS carrier_before_purchase,
    o.order_delivered_carrier_date < o.order_approved_at AS carrier_before_approval,
    o.order_delivered_customer_date < o.order_purchase_timestamp AS delivery_before_purchase,
    o.order_delivered_customer_date < o.order_delivered_carrier_date AS delivery_before_carrier,
    o.order_estimated_delivery_date::DATE < o.order_purchase_timestamp::DATE AS estimate_before_purchase_day,
    EXISTS (FROM stg_order_items AS i WHERE i.order_id = o.order_id) AS has_items,
    EXISTS (FROM stg_order_payments AS p WHERE p.order_id = o.order_id) AS has_payment,
    EXISTS (FROM stg_order_reviews AS r WHERE r.order_id = o.order_id) AS has_review
FROM stg_orders AS o;

-- Cada fato filho recebe apenas o contexto da compra. Valores monetários ficam
-- restritos à tabela cuja granularidade corresponde à sua origem.
CREATE TEMP TABLE fct_order_items AS
SELECT
    i.*,
    o.customer_id,
    o.order_purchase_timestamp::DATE AS purchase_date,
    i.shipping_limit_date::DATE AS shipping_limit_day,
    i.shipping_limit_date < o.order_purchase_timestamp AS shipping_limit_before_purchase,
    i.shipping_limit_date::DATE > o.order_estimated_delivery_date::DATE AS shipping_limit_after_estimated_day
FROM stg_order_items AS i
LEFT JOIN stg_orders AS o USING (order_id);

CREATE TEMP TABLE fct_order_payments AS
SELECT p.*, o.customer_id, o.order_purchase_timestamp::DATE AS purchase_date
FROM stg_order_payments AS p
LEFT JOIN stg_orders AS o USING (order_id);

CREATE TEMP TABLE fct_order_reviews AS
SELECT
    r.*,
    o.customer_id,
    o.order_purchase_timestamp::DATE AS purchase_date,
    r.review_creation_date::DATE AS review_creation_day,
    r.review_answer_timestamp::DATE AS review_answer_day,
    r.review_answer_timestamp < r.review_creation_date AS answer_before_creation
FROM stg_order_reviews AS r
LEFT JOIN stg_orders AS o USING (order_id);

CREATE TEMP TABLE dim_date AS
WITH event_dates AS (
    SELECT unnest([purchase_date, approval_date, carrier_date, delivery_date, estimated_delivery_date]) AS event_date
    FROM fct_orders
    UNION ALL SELECT shipping_limit_day FROM fct_order_items
    UNION ALL SELECT unnest([review_creation_day, review_answer_day]) FROM fct_order_reviews
),
calendar_bounds AS (
    SELECT date_trunc('year', min(event_date)) AS first_day,
           date_trunc('year', max(event_date)) + INTERVAL '1 year' - INTERVAL '1 day' AS last_day
    FROM event_dates
),
purchase_months AS (
    SELECT date_trunc('month', min(purchase_date)) AS first_month,
           date_trunc('month', max(purchase_date)) AS last_month
    FROM fct_orders
)
SELECT
    day::DATE AS date_key,
    year(day)::SMALLINT AS year,
    quarter(day)::TINYINT AS quarter,
    month(day)::TINYINT AS month,
    dayofmonth(day)::TINYINT AS day_of_month,
    isodow(day)::TINYINT AS iso_weekday,
    date_trunc('month', day)::DATE AS month_start,
    CASE
        WHEN date_trunc('month', day) NOT BETWEEN first_month AND last_month THEN 'fora_da_janela_de_compras'
        WHEN day >= DATE '2016-09-01' AND day < DATE '2017-01-01'
          OR day >= DATE '2018-09-01' AND day < DATE '2018-11-01' THEN 'baixa_cobertura_observada'
        ELSE 'na_janela_observada'
    END AS purchase_coverage,
    -- Rótulos fixos em PT-BR, indexados pelo mês e pelo dia ISO da semana.
    (['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho',
      'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'])[month(day)] AS month_name_pt,
    left(month_name_pt, 3) AS month_short_pt,
    printf('%s/%04d', month_short_pt, year(day)) AS year_month_label,
    (year(day) * 100 + month(day))::INTEGER AS year_month_key,
    (['segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira',
      'sexta-feira', 'sábado', 'domingo'])[isodow(day)] AS weekday_name_pt
FROM calendar_bounds
CROSS JOIN purchase_months
CROSS JOIN LATERAL generate_series(first_day, last_day, INTERVAL '1 day') AS calendar(day);
