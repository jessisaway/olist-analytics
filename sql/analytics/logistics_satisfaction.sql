CREATE TEMP TABLE delivery_summary AS
SELECT count(*) AS orders_placed, count(*) FILTER (WHERE delivered) AS delivered_orders,
       count(*) FILTER (WHERE delivery_eligible) AS eligible_orders,
       count(*) FILTER (WHERE delivery_class = 'sem_datas') AS missing_dates,
       count(*) FILTER (WHERE delivery_class = 'inconsistencia_temporal') AS inconsistent_dates,
       count(*) FILTER (WHERE delivery_class = 'nao_entregue') AS not_delivered,
       count(*) FILTER (WHERE days_vs_estimate < 0) AS early,
       count(*) FILTER (WHERE days_vs_estimate = 0) AS on_estimated_day,
       count(*) FILTER (WHERE days_vs_estimate > 0) AS late,
       (early + on_estimated_day)::DOUBLE / nullif(eligible_orders, 0) AS on_time_rate,
       late::DOUBLE / nullif(eligible_orders, 0) AS late_rate,
       avg(delivery_days) AS avg_delivery_days, median(delivery_days) AS median_delivery_days,
       quantile_cont(delivery_days, .95) AS p95_delivery_days,
       avg(days_vs_estimate) FILTER (WHERE days_vs_estimate > 0) AS avg_late_days,
       median(days_vs_estimate) FILTER (WHERE days_vs_estimate > 0) AS median_late_days
FROM order_analytics;

CREATE TEMP TABLE delay_sensitivity AS
SELECT 'dia_com_datas' AS criterion, count(*) FILTER (WHERE has_delivery_dates) AS eligible,
       count(*) FILTER (WHERE has_delivery_dates AND delivery_date > estimated_delivery_date) AS late,
       late::DOUBLE / nullif(eligible, 0) AS rate FROM order_analytics
UNION ALL
SELECT 'timestamp_com_datas', count(*) FILTER (WHERE has_delivery_dates),
       count(*) FILTER (WHERE has_delivery_dates AND order_delivered_customer_date > order_estimated_delivery_date),
       count(*) FILTER (WHERE has_delivery_dates AND order_delivered_customer_date > order_estimated_delivery_date)::DOUBLE
           / nullif(count(*) FILTER (WHERE has_delivery_dates), 0) FROM order_analytics
UNION ALL
SELECT 'dia_sem_inconsistencias_entrega', eligible_orders, late, late_rate FROM delivery_summary
UNION ALL
SELECT 'timestamp_sem_inconsistencias_entrega', count(*) FILTER (WHERE delivery_eligible),
       count(*) FILTER (WHERE delivery_eligible AND order_delivered_customer_date > order_estimated_delivery_date),
       count(*) FILTER (WHERE delivery_eligible AND order_delivered_customer_date > order_estimated_delivery_date)::DOUBLE
           / nullif(count(*) FILTER (WHERE delivery_eligible), 0) FROM order_analytics
UNION ALL
SELECT 'dia_sem_seis_sinais', count(*) FILTER (WHERE delivery_eligible AND NOT other_temporal_signals),
       count(*) FILTER (WHERE delivery_eligible AND NOT other_temporal_signals AND days_vs_estimate > 0),
       count(*) FILTER (WHERE delivery_eligible AND NOT other_temporal_signals AND days_vs_estimate > 0)::DOUBLE
           / nullif(count(*) FILTER (WHERE delivery_eligible AND NOT other_temporal_signals), 0) FROM order_analytics;

CREATE TEMP TABLE delivery_distribution AS
SELECT delivery_days, count(*) AS orders FROM order_analytics
WHERE delivery_eligible GROUP BY delivery_days;

CREATE TEMP TABLE satisfaction_summary AS
SELECT count(*) AS orders, coalesce(sum(review_count), 0) AS reviews,
       count(*) FILTER (WHERE review_count > 0) AS reviewed_orders,
       reviewed_orders::DOUBLE / nullif(count(*), 0) AS review_coverage,
       sum(review_sum)::DOUBLE / nullif(sum(review_count), 0) AS avg_score,
       sum(negative_reviews)::DOUBLE / nullif(sum(review_count), 0) AS negative_rate,
       avg(mean_score) AS avg_order_score,
       count(*) FILTER (WHERE mean_score <= 2)::DOUBLE / nullif(count(mean_score), 0) AS negative_mean_order_rate,
       count(latest_score) AS orders_with_reliable_latest,
       avg(latest_score) AS avg_latest_score,
       count(*) FILTER (WHERE latest_score <= 2)::DOUBLE / nullif(count(latest_score), 0) AS negative_latest_rate,
       count(*) FILTER (WHERE review_count > 1) AS multiple_reviews
FROM order_analytics;

CREATE TEMP TABLE review_distribution AS
SELECT review_score, count(*) AS reviews, count(*)::DOUBLE / nullif(sum(count(*)) OVER (), 0) AS share
FROM valid_reviews GROUP BY review_score;

CREATE TEMP TABLE satisfaction_by_delay AS
WITH bands AS (
    SELECT *,
           CASE WHEN days_vs_estimate <= 0 THEN 'no_prazo_ou_antes'
                WHEN days_vs_estimate <= 3 THEN '1_a_3_dias'
                WHEN days_vs_estimate <= 7 THEN '4_a_7_dias'
                WHEN days_vs_estimate <= 14 THEN '8_a_14_dias'
                ELSE '15_ou_mais_dias' END AS delay_band
    FROM order_analytics WHERE delivery_eligible
), groups AS (
    SELECT * FROM bands
    UNION ALL
    SELECT * REPLACE ('todos_atrasados' AS delay_band) FROM bands WHERE days_vs_estimate > 0
)
SELECT delay_band, count(*) AS eligible_orders, count(*) FILTER (WHERE review_count > 0) AS reviewed_orders,
       reviewed_orders::DOUBLE / nullif(count(*), 0) AS review_coverage,
       sum(review_count) AS reviews, sum(review_sum)::DOUBLE / nullif(sum(review_count), 0) AS avg_score,
       sum(negative_reviews)::DOUBLE / nullif(sum(review_count), 0) AS negative_rate,
       avg(mean_score) AS avg_order_score,
       count(*) FILTER (WHERE mean_score <= 2)::DOUBLE / nullif(count(mean_score), 0) AS negative_mean_order_rate
FROM groups GROUP BY delay_band;

-- A triagem de 100 pedidos elegíveis é descritiva e conserva os grupos menores.
CREATE TEMP TABLE operations_by_state AS
SELECT customer_state, count(*) FILTER (WHERE delivery_eligible) AS eligible_orders,
       count(*) FILTER (WHERE days_vs_estimate > 0) AS late_orders,
       late_orders::DOUBLE / nullif(eligible_orders, 0) AS late_rate,
       avg(delivery_days) AS avg_delivery_days,
       sum(review_count) FILTER (WHERE delivery_eligible) AS reviews,
       sum(negative_reviews) FILTER (WHERE delivery_eligible)::DOUBLE / nullif(reviews, 0) AS negative_rate,
       eligible_orders >= 100 AS sufficient_sample
FROM order_analytics GROUP BY customer_state;

CREATE TEMP TABLE operations_by_category AS
SELECT c.category_label_pt, count(*) FILTER (WHERE o.delivery_eligible) AS eligible_orders,
       count(*) FILTER (WHERE o.days_vs_estimate > 0) AS late_orders,
       late_orders::DOUBLE / nullif(eligible_orders, 0) AS late_rate,
       avg(o.delivery_days) AS avg_delivery_days,
       sum(o.review_count) FILTER (WHERE o.delivery_eligible) AS reviews,
       sum(o.negative_reviews) FILTER (WHERE o.delivery_eligible)::DOUBLE / nullif(reviews, 0) AS negative_rate,
       eligible_orders >= 100 AS sufficient_sample
FROM order_categories c JOIN order_analytics o USING (order_id)
GROUP BY c.category_label_pt;

CREATE TEMP TABLE operational_coverage AS
SELECT 'uf' AS dimension, count(*) AS groups,
       count(*) FILTER (WHERE sufficient_sample) AS groups_highlightable,
       coalesce(sum(eligible_orders) FILTER (WHERE NOT sufficient_sample), 0) AS eligible_below_threshold
FROM operations_by_state
UNION ALL
SELECT 'categoria', count(*), count(*) FILTER (WHERE sufficient_sample),
       coalesce(sum(eligible_orders) FILTER (WHERE NOT sufficient_sample), 0)
FROM operations_by_category;
