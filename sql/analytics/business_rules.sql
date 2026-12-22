-- Camada de consulta. Os fatos são agregados antes de serem cruzados.
CREATE TEMP TABLE item_context AS
SELECT i.*, p.category_label_pt, c.customer_state, o.order_status
FROM fct_order_items i
JOIN dim_product p USING (product_id)
JOIN dim_customer c ON c.customer_id = i.customer_id
JOIN fct_orders o USING (order_id);

CREATE TEMP TABLE items_by_order AS
SELECT order_id, count(*) AS item_count, sum(price) AS product_value,
       sum(freight_value) AS freight_value, count(price) AS priced_items,
       count(freight_value) AS freight_items
FROM fct_order_items GROUP BY order_id;

CREATE TEMP TABLE payments_by_order AS
SELECT order_id, count(*) AS payment_count, sum(payment_value) AS payment_value
FROM fct_order_payments GROUP BY order_id;

-- Nota válida é 1 a 5. A alternativa mais recente exige cronologia
-- verificável em todas as respostas válidas e um único último timestamp.
CREATE TEMP TABLE valid_reviews AS
SELECT *, review_score <= 2 AS negative,
       review_answer_timestamp IS NOT NULL
           AND review_creation_date IS NOT NULL
           AND review_answer_timestamp >= review_creation_date AS reliable_time
FROM fct_order_reviews
WHERE review_score BETWEEN 1 AND 5;

CREATE TEMP TABLE reviews_by_order AS
WITH summary AS (
    SELECT order_id, count(*) AS review_count, sum(review_score) AS review_sum,
           avg(review_score) AS mean_score, count(*) FILTER (WHERE negative) AS negative_reviews,
           bool_and(reliable_time) AS reliable_times,
           max(review_answer_timestamp) AS last_answer
    FROM valid_reviews GROUP BY order_id
), latest AS (
    SELECT s.order_id, count(*) AS tied_latest, max(r.review_score) AS latest_score
    FROM summary s JOIN valid_reviews r
      ON s.order_id = r.order_id AND s.last_answer = r.review_answer_timestamp
    GROUP BY s.order_id
)
SELECT s.* EXCLUDE (last_answer, reliable_times),
       CASE WHEN s.reliable_times AND l.tied_latest = 1 THEN l.latest_score END AS latest_score
FROM summary s LEFT JOIN latest l USING (order_id);

CREATE TEMP TABLE order_analytics AS
WITH joined AS (
    SELECT o.*, c.customer_unique_id, c.customer_state, d.month_start,
           d.purchase_coverage,
           coalesce(i.item_count, 0) AS item_count, i.product_value, i.freight_value,
           i.priced_items, i.freight_items,
           coalesce(p.payment_count, 0) AS payment_count, p.payment_value,
           coalesce(r.review_count, 0) AS review_count, r.review_sum, r.mean_score,
           coalesce(r.negative_reviews, 0) AS negative_reviews, r.latest_score,
           coalesce(o.order_status = 'delivered', false) AS delivered,
           coalesce(o.order_status = 'delivered', false) AND o.delivery_date IS NOT NULL
               AND o.estimated_delivery_date IS NOT NULL AND o.purchase_date IS NOT NULL AS has_delivery_dates,
           coalesce(o.delivery_before_purchase, false)
               OR coalesce(o.delivery_before_carrier, false)
               OR coalesce(o.estimate_before_purchase_day, false) AS delivery_inconsistent,
           coalesce(o.approval_before_purchase, false)
               OR coalesce(o.carrier_before_purchase, false)
               OR coalesce(o.carrier_before_approval, false) AS other_temporal_signals
    FROM fct_orders o
    JOIN dim_customer c USING (customer_id)
    JOIN dim_date d ON d.date_key = o.purchase_date
    LEFT JOIN items_by_order i USING (order_id)
    LEFT JOIN payments_by_order p USING (order_id)
    LEFT JOIN reviews_by_order r USING (order_id)
), eligible AS (
    SELECT *, has_delivery_dates AND NOT delivery_inconsistent AS delivery_eligible
    FROM joined
)
SELECT *,
       CASE WHEN delivery_eligible THEN date_diff('day', purchase_date, delivery_date) END AS delivery_days,
       CASE WHEN delivery_eligible THEN date_diff('day', estimated_delivery_date, delivery_date) END AS days_vs_estimate,
       CASE WHEN NOT delivered THEN 'nao_entregue'
            WHEN NOT has_delivery_dates THEN 'sem_datas'
            WHEN delivery_inconsistent THEN 'inconsistencia_temporal'
            WHEN delivery_date < estimated_delivery_date THEN 'antecipada'
            WHEN delivery_date = estimated_delivery_date THEN 'no_dia_previsto'
            ELSE 'atrasada' END AS delivery_class
FROM eligible;

-- Uma associação por pedido e categoria. Nenhum valor monetário do pedido
-- é atribuído a todas as categorias; apenas o contexto operacional é associado.
CREATE TEMP TABLE order_categories AS
SELECT DISTINCT order_id, category_label_pt FROM item_context;
