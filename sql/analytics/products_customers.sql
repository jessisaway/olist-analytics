CREATE TEMP TABLE category_performance AS
WITH grouped AS (
    SELECT category_label_pt, count(*) AS items_sold, count(DISTINCT order_id) AS orders_with_category,
           count(DISTINCT order_id) FILTER (WHERE price IS NOT NULL) AS priced_orders,
           sum(price) AS sold_value, sum(freight_value) AS sold_freight
    FROM item_context WHERE order_status = 'delivered' GROUP BY category_label_pt
)
SELECT *, sold_value / nullif(sum(sold_value) OVER (), 0) AS value_share,
       sum(sold_value) OVER (ORDER BY sold_value DESC NULLS LAST, category_label_pt
           ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW)
           / nullif(sum(sold_value) OVER (), 0) AS cumulative_share,
       row_number() OVER (ORDER BY sold_value DESC NULLS LAST, category_label_pt) AS value_rank,
       row_number() OVER (ORDER BY items_sold DESC, category_label_pt) AS item_rank,
       sold_value / nullif(priced_orders, 0) AS category_value_per_order
FROM grouped;

CREATE TEMP TABLE state_performance AS
SELECT customer_state, count(*) AS orders_placed, count(*) FILTER (WHERE delivered) AS orders_delivered,
       count(DISTINCT customer_unique_id) FILTER (WHERE delivered) AS unique_customers,
       sum(product_value) FILTER (WHERE delivered) AS sold_value,
       sum(freight_value) FILTER (WHERE delivered) AS sold_freight,
       sold_value / nullif(count(*) FILTER (WHERE delivered AND product_value IS NOT NULL), 0) AS average_ticket,
       sold_freight / nullif(sum(freight_items) FILTER (WHERE delivered), 0) AS freight_per_item,
       sold_freight / nullif(sold_value, 0) AS freight_ratio
FROM order_analytics GROUP BY customer_state;

CREATE TEMP TABLE customer_history AS
SELECT customer_unique_id, count(*) AS orders_delivered, sum(product_value) AS sold_value,
       count(DISTINCT customer_id) AS registrations
FROM order_analytics WHERE delivered AND customer_unique_id IS NOT NULL GROUP BY customer_unique_id;

CREATE TEMP TABLE customer_summary AS
WITH populations AS (
    SELECT 'todos_status' AS population, customer_unique_id, count(*) AS orders,
           sum(product_value) AS product_value, count(DISTINCT customer_id) AS registrations
    FROM order_analytics WHERE customer_unique_id IS NOT NULL GROUP BY customer_unique_id
    UNION ALL
    SELECT 'entregues', customer_unique_id, orders_delivered, sold_value, registrations
    FROM customer_history
    UNION ALL
    SELECT 'entregues_jan2018_ago2018', customer_unique_id, count(*), sum(product_value), count(DISTINCT customer_id)
    FROM order_analytics WHERE delivered AND customer_unique_id IS NOT NULL
      AND purchase_date >= DATE '2018-01-01' AND purchase_date < DATE '2018-09-01'
    GROUP BY customer_unique_id
)
SELECT population, sum(registrations) AS registrations, count(*) AS unique_customers,
       count(*) FILTER (WHERE orders = 1) AS single_purchase,
       count(*) FILTER (WHERE orders >= 2) AS recurring_customers,
       recurring_customers::DOUBLE / nullif(unique_customers, 0) AS recurrence_rate,
       sum(orders)::DOUBLE / nullif(unique_customers, 0) AS purchase_frequency,
       sum(product_value) / nullif(count(product_value), 0) AS value_per_customer
FROM populations GROUP BY population;

CREATE TEMP TABLE customer_frequency AS
SELECT orders_delivered, count(*) AS customers, sum(sold_value) AS sold_value,
       avg(sold_value) AS value_per_customer
FROM customer_history GROUP BY orders_delivered;

CREATE TEMP TABLE item_frequency AS
SELECT sum(item_count) FILTER (WHERE delivered)::DOUBLE
           / nullif(count(*) FILTER (WHERE delivered), 0) AS items_per_delivered_order,
       count(*) FILTER (WHERE delivered AND item_count = 0) AS delivered_without_items,
       count(*) FILTER (WHERE delivered AND item_count > 1) AS delivered_multiple_items,
       (SELECT count(*) FROM (SELECT order_id FROM order_categories GROUP BY order_id HAVING count(*) > 1))
           AS orders_multiple_categories
FROM order_analytics;
