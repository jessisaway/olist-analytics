CREATE TEMP TABLE executive_totals AS
SELECT count(*) AS orders_placed,
       count(*) FILTER (WHERE delivered) AS orders_delivered,
       count(*) FILTER (WHERE order_status = 'canceled') AS orders_canceled,
       count(*) FILTER (WHERE order_status = 'unavailable') AS orders_unavailable,
       count(*) FILTER (WHERE order_status IS NULL OR order_status NOT IN ('delivered','canceled','unavailable')) AS orders_other,
       count(*) FILTER (WHERE order_status = 'canceled')::DOUBLE / nullif(count(*), 0) AS cancellation_rate,
       coalesce(sum(item_count), 0) AS all_items, sum(product_value) AS all_product_value,
       sum(freight_value) AS all_freight, sum(payment_value) AS all_payments,
       coalesce(sum(item_count) FILTER (WHERE delivered), 0) AS items_sold,
       sum(product_value) FILTER (WHERE delivered) AS sold_value,
       sum(freight_value) FILTER (WHERE delivered) AS sold_freight,
       sum(product_value + freight_value) FILTER (WHERE delivered) AS sold_with_freight,
       sum(payment_value) FILTER (WHERE delivered) AS payments_delivered,
       count(*) FILTER (WHERE delivered AND product_value IS NOT NULL) AS priced_delivered_orders,
       count(*) FILTER (WHERE delivered AND payment_value IS NOT NULL) AS paid_delivered_orders,
       sold_value / nullif(priced_delivered_orders, 0) AS average_ticket,
       sold_freight / nullif(sum(freight_items) FILTER (WHERE delivered), 0) AS freight_per_item,
       sold_freight / nullif(sold_value, 0) AS freight_ratio
FROM order_analytics;

CREATE TEMP TABLE status_summary AS
SELECT order_status, count(*) AS orders, sum(item_count) AS items,
       count(*) FILTER (WHERE product_value IS NOT NULL) AS priced_orders,
       sum(product_value) AS product_value, sum(freight_value) AS freight_value,
       sum(product_value + freight_value) AS value_with_freight,
       sum(payment_value) AS payment_value, count(*) FILTER (WHERE payment_value IS NOT NULL) AS paid_orders,
       sum(product_value) / nullif(priced_orders, 0) AS average_ticket
FROM order_analytics GROUP BY order_status;

CREATE TEMP TABLE monthly_performance AS
WITH months AS (
    SELECT DISTINCT month_start, year_month_key, year_month_label, purchase_coverage
    FROM dim_date WHERE purchase_coverage <> 'fora_da_janela_de_compras'
), totals AS (
    SELECT month_start, count(*) AS orders_placed, count(*) FILTER (WHERE delivered) AS orders_delivered,
           sum(product_value) FILTER (WHERE delivered) AS sold_value,
           sold_value / nullif(count(*) FILTER (WHERE delivered AND product_value IS NOT NULL), 0) AS average_ticket
    FROM order_analytics GROUP BY month_start
), series AS (
    SELECT m.*, coalesce(t.orders_placed, 0) AS orders_placed,
           coalesce(t.orders_delivered, 0) AS orders_delivered, t.sold_value, t.average_ticket,
           m.purchase_coverage = 'na_janela_observada' AND coalesce(t.orders_placed, 0) > 0 AS comparable
    FROM months m LEFT JOIN totals t USING (month_start)
)
SELECT s.*,
       CASE WHEN s.comparable AND p.comparable
            THEN s.sold_value / nullif(p.sold_value, 0) - 1 END AS mom_sold_growth,
       CASE WHEN s.comparable AND p.comparable
            THEN s.orders_delivered::DOUBLE / nullif(p.orders_delivered, 0) - 1 END AS mom_orders_growth,
       CASE WHEN s.comparable AND y.comparable
            THEN s.sold_value / nullif(y.sold_value, 0) - 1 END AS yoy_sold_growth,
       CASE WHEN s.comparable AND y.comparable
            THEN s.orders_delivered::DOUBLE / nullif(y.orders_delivered, 0) - 1 END AS yoy_orders_growth
FROM series s
LEFT JOIN series p ON p.month_start = s.month_start - INTERVAL '1 month'
LEFT JOIN series y ON y.month_start = s.month_start - INTERVAL '1 year';

-- Comparação anual com os mesmos meses observados em ambos os anos.
CREATE TEMP TABLE comparable_years AS
WITH matching_months AS (
    SELECT curr.month_start, prev.month_start AS previous_month
    FROM monthly_performance curr JOIN monthly_performance prev
        ON prev.month_start = curr.month_start - INTERVAL '1 year'
    WHERE curr.comparable AND prev.comparable
),
period_orders AS (
    SELECT year(m.month_start) AS comparison_year, o.*, 'atual' AS period
    FROM matching_months m JOIN order_analytics o ON o.month_start = m.month_start
    UNION ALL
    SELECT year(m.month_start) AS comparison_year, o.*, 'anterior' AS period
    FROM matching_months m JOIN order_analytics o ON o.month_start = m.previous_month
),
totals AS (
    SELECT comparison_year, period, min(month_start) AS first_month, max(month_start) AS last_month,
           count(DISTINCT month_start) AS months, count(*) AS orders_placed,
           count(*) FILTER (WHERE delivered AND product_value IS NOT NULL) AS priced_orders,
           count(*) FILTER (WHERE delivered) AS orders_delivered,
           sum(product_value) FILTER (WHERE delivered) AS sold_value,
           sold_value / nullif(priced_orders, 0) AS average_ticket
    FROM period_orders GROUP BY comparison_year, period
)
SELECT c.comparison_year, p.first_month AS prior_start, p.last_month AS prior_end,
       c.first_month AS current_start, c.last_month AS current_end, c.months,
       p.orders_placed AS prior_placed, c.orders_placed AS current_placed,
       p.orders_delivered AS prior_delivered, c.orders_delivered AS current_delivered,
       p.sold_value AS prior_value, c.sold_value AS current_value,
       p.average_ticket AS prior_ticket, c.average_ticket AS current_ticket,
       c.sold_value / nullif(p.sold_value, 0) - 1 AS value_growth,
       c.priced_orders::DOUBLE / nullif(p.priced_orders, 0) - 1 AS volume_growth,
       c.average_ticket / nullif(p.average_ticket, 0) - 1 AS ticket_growth,
       (c.priced_orders - p.priced_orders) * p.average_ticket AS volume_effect,
       c.priced_orders * (c.average_ticket - p.average_ticket) AS ticket_effect
FROM totals c JOIN totals p USING (comparison_year)
WHERE c.period = 'atual' AND p.period = 'anterior';

CREATE TEMP TABLE commercial_sensitivity AS
WITH populations AS (
    SELECT 'todos_status' AS population, * FROM order_analytics
    UNION ALL
    SELECT 'sem_cancelados_indisponiveis', * FROM order_analytics
    WHERE order_status NOT IN ('canceled', 'unavailable')
    UNION ALL
    SELECT 'entregues', * FROM order_analytics WHERE delivered
)
SELECT population, count(*) AS orders, count(product_value) AS priced_orders,
       sum(product_value) AS product_value, sum(freight_value) AS freight_value,
       sum(payment_value) AS payment_value,
       sum(product_value) / nullif(count(product_value), 0) AS average_ticket
FROM populations GROUP BY population;
