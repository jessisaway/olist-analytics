-- Verificações calculadas para a entrada atual, sem constantes da amostra.
CREATE TEMP TABLE kpi_validation AS
SELECT 'pedidos_unicos' AS check_name,
       (SELECT count(*) = count(DISTINCT order_id) FROM order_analytics)
       AND (SELECT count(*) FROM order_analytics) = (SELECT count(*) FROM fct_orders) AS passed
UNION ALL
SELECT 'itens_contexto', (SELECT count(*) FROM item_context) = (SELECT count(*) FROM fct_order_items)
    AND (SELECT sum(price) FROM item_context) IS NOT DISTINCT FROM (SELECT sum(price) FROM fct_order_items)
    AND (SELECT sum(freight_value) FROM item_context) IS NOT DISTINCT FROM (SELECT sum(freight_value) FROM fct_order_items)
UNION ALL
SELECT 'reconciliacao_base',
    all_product_value IS NOT DISTINCT FROM (SELECT sum(price) FROM fct_order_items)
    AND all_freight IS NOT DISTINCT FROM (SELECT sum(freight_value) FROM fct_order_items)
    AND all_payments IS NOT DISTINCT FROM (SELECT sum(payment_value) FROM fct_order_payments)
    AND all_items IS NOT DISTINCT FROM (SELECT count(*) FROM fct_order_items)
FROM executive_totals
UNION ALL
SELECT 'elegibilidade_comercial',
    sold_value IS NOT DISTINCT FROM (
        SELECT sum(price) FROM fct_order_items
        WHERE order_id IN (SELECT order_id FROM fct_orders WHERE order_status = 'delivered')
    ) AND sold_freight IS NOT DISTINCT FROM (
        SELECT sum(freight_value) FROM fct_order_items
        WHERE order_id IN (SELECT order_id FROM fct_orders WHERE order_status = 'delivered')
    ) AND payments_delivered IS NOT DISTINCT FROM (
        SELECT sum(payment_value) FROM fct_order_payments
        WHERE order_id IN (SELECT order_id FROM fct_orders WHERE order_status = 'delivered')
    ) AND orders_placed = orders_delivered + orders_canceled + orders_unavailable + orders_other
FROM executive_totals
UNION ALL
SELECT 'segmentacao_status', orders_placed = (SELECT coalesce(sum(orders), 0) FROM status_summary)
    AND all_product_value IS NOT DISTINCT FROM (SELECT sum(product_value) FROM status_summary)
    AND all_freight IS NOT DISTINCT FROM (SELECT sum(freight_value) FROM status_summary)
    AND all_payments IS NOT DISTINCT FROM (SELECT sum(payment_value) FROM status_summary)
FROM executive_totals
UNION ALL
SELECT 'segmentacao_categoria', sold_value IS NOT DISTINCT FROM (SELECT sum(sold_value) FROM category_performance)
    AND sold_freight IS NOT DISTINCT FROM (SELECT sum(sold_freight) FROM category_performance)
    AND items_sold = (SELECT coalesce(sum(items_sold), 0) FROM category_performance)
    AND (SELECT coalesce(sum(orders_with_category), 0) FROM category_performance) >= priced_delivered_orders
FROM executive_totals
UNION ALL
SELECT 'segmentacao_uf', orders_placed = (SELECT coalesce(sum(orders_placed), 0) FROM state_performance)
    AND sold_value IS NOT DISTINCT FROM (SELECT sum(sold_value) FROM state_performance)
    AND sold_freight IS NOT DISTINCT FROM (SELECT sum(sold_freight) FROM state_performance)
FROM executive_totals
UNION ALL
SELECT 'segmentacao_mes', orders_placed = (SELECT coalesce(sum(orders_placed), 0) FROM monthly_performance)
    AND sold_value IS NOT DISTINCT FROM (SELECT sum(sold_value) FROM monthly_performance)
FROM executive_totals
UNION ALL
SELECT 'elegibilidade_entrega', delivered_orders = eligible_orders + missing_dates + inconsistent_dates
    AND eligible_orders = early + on_estimated_day + late
    AND orders_placed = delivered_orders + not_delivered
    AND NOT EXISTS (SELECT 1 FROM order_analytics WHERE NOT delivery_eligible AND days_vs_estimate IS NOT NULL)
FROM delivery_summary
UNION ALL
SELECT 'avaliacoes', reviews IS NOT DISTINCT FROM (SELECT count(*) FROM valid_reviews)
    AND reviewed_orders = (SELECT count(DISTINCT order_id) FROM valid_reviews)
    AND orders_with_reliable_latest <= reviewed_orders
FROM satisfaction_summary
UNION ALL
SELECT 'recorrencia', NOT EXISTS (
    SELECT 1 FROM customer_summary
    WHERE single_purchase + recurring_customers <> unique_customers
)
UNION ALL
SELECT 'associacoes_categoria', NOT EXISTS (
    SELECT order_id, category_label_pt FROM order_categories GROUP BY ALL HAVING count(*) > 1
)
UNION ALL
SELECT 'taxas_validas', NOT EXISTS (
    SELECT rate FROM (
        SELECT cancellation_rate AS rate FROM executive_totals
        UNION ALL SELECT late_rate FROM delivery_summary
        UNION ALL SELECT on_time_rate FROM delivery_summary
        UNION ALL SELECT recurrence_rate FROM customer_summary
        UNION ALL SELECT negative_rate FROM satisfaction_summary
        UNION ALL SELECT review_coverage FROM satisfaction_summary
        UNION ALL SELECT negative_rate FROM satisfaction_by_delay
        UNION ALL SELECT late_rate FROM operations_by_state
        UNION ALL SELECT late_rate FROM operations_by_category
        UNION ALL SELECT negative_rate FROM operations_by_state
        UNION ALL SELECT negative_rate FROM operations_by_category
        UNION ALL SELECT value_share FROM category_performance
    ) WHERE rate NOT BETWEEN 0 AND 1
);
