-- A tipagem falha se um valor preenchido não puder ser interpretado.
-- As tabelas de origem e as tabelas tipadas existem apenas durante a execução.

CREATE TEMP TABLE stg_customers AS
SELECT customer_id, customer_unique_id, customer_zip_code_prefix, customer_city, customer_state
FROM raw_customers;

CREATE TEMP TABLE stg_sellers AS
SELECT seller_id, seller_zip_code_prefix, seller_city, seller_state
FROM raw_sellers;

CREATE TEMP TABLE stg_products AS
SELECT
    product_id,
    product_category_name,
    CAST(product_name_lenght AS INTEGER) AS product_name_length,
    CAST(product_description_lenght AS INTEGER) AS product_description_length,
    CAST(product_photos_qty AS INTEGER) AS product_photos_qty,
    CAST(product_weight_g AS DECIMAL(18, 4)) AS product_weight_g,
    CAST(product_length_cm AS DECIMAL(18, 4)) AS product_length_cm,
    CAST(product_height_cm AS DECIMAL(18, 4)) AS product_height_cm,
    CAST(product_width_cm AS DECIMAL(18, 4)) AS product_width_cm
FROM raw_products;

CREATE TEMP TABLE stg_orders AS
SELECT
    order_id, customer_id, order_status,
    strptime(order_purchase_timestamp, '%Y-%m-%d %H:%M:%S') AS order_purchase_timestamp,
    strptime(order_approved_at, '%Y-%m-%d %H:%M:%S') AS order_approved_at,
    strptime(order_delivered_carrier_date, '%Y-%m-%d %H:%M:%S') AS order_delivered_carrier_date,
    strptime(order_delivered_customer_date, '%Y-%m-%d %H:%M:%S') AS order_delivered_customer_date,
    strptime(order_estimated_delivery_date, '%Y-%m-%d %H:%M:%S') AS order_estimated_delivery_date
FROM raw_orders;

CREATE TEMP TABLE stg_order_items AS
SELECT
    order_id,
    CAST(order_item_id AS INTEGER) AS order_item_id,
    product_id, seller_id,
    strptime(shipping_limit_date, '%Y-%m-%d %H:%M:%S') AS shipping_limit_date,
    CAST(price AS DECIMAL(18, 2)) AS price,
    CAST(freight_value AS DECIMAL(18, 2)) AS freight_value
FROM raw_order_items;

CREATE TEMP TABLE stg_order_payments AS
SELECT
    order_id,
    CAST(payment_sequential AS INTEGER) AS payment_sequential,
    payment_type,
    CAST(payment_installments AS INTEGER) AS payment_installments,
    CAST(payment_value AS DECIMAL(18, 2)) AS payment_value
FROM raw_order_payments;

CREATE TEMP TABLE stg_order_reviews AS
SELECT
    order_id, review_id,
    CAST(review_score AS INTEGER) AS review_score,
    review_comment_title, review_comment_message,
    strptime(review_creation_date, '%Y-%m-%d %H:%M:%S') AS review_creation_date,
    strptime(review_answer_timestamp, '%Y-%m-%d %H:%M:%S') AS review_answer_timestamp
FROM raw_order_reviews;

CREATE TEMP TABLE stg_category_translation AS
SELECT
    nullif(trim(product_category_name), '') AS category_key,
    nullif(trim(product_category_name_english), '') AS product_category_name_english
FROM raw_product_category_name_translation;

-- Um prefixo por linha, usando a referência somente para conferir cobertura.
CREATE TEMP TABLE stg_geolocation_prefixes AS
SELECT
    geolocation_zip_code_prefix,
    list(DISTINCT geolocation_state ORDER BY geolocation_state)
        FILTER (WHERE geolocation_state IS NOT NULL) AS geolocation_states
FROM raw_geolocation
WHERE geolocation_zip_code_prefix IS NOT NULL
GROUP BY geolocation_zip_code_prefix;
