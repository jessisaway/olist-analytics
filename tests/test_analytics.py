"""Contratos analíticos com entradas pequenas e a amostra original."""

from decimal import Decimal
from unittest import SkipTest, TestCase

import duckdb

from src.analytics.run_analytics import create_analytics, run_analytics
from src.modeling.build_model import MODEL_DIR, PARQUET_NAMES

# Dados sintéticos exclusivos dos testes; os relatórios usam os Parquets reais.
FIXTURE = """
CREATE TEMP TABLE dim_customer AS SELECT * FROM (VALUES
    ('c1','u1','SP'), ('c2','u1','RJ'), ('c3','u2','SP'),
    ('c4','u3','SP'), ('c5','u4','RJ')
) t(customer_id, customer_unique_id, customer_state);

CREATE TEMP TABLE dim_product AS SELECT * FROM (VALUES ('p1','A'), ('p2','B'))
    t(product_id, category_label_pt);

CREATE TEMP TABLE dim_date AS
SELECT day::DATE AS date_key, date_trunc('month', day)::DATE AS month_start,
       (year(day)*100+month(day))::INTEGER AS year_month_key,
       strftime(day,'%Y-%m') AS year_month_label, 'na_janela_observada' AS purchase_coverage
FROM generate_series(DATE '2017-01-01', DATE '2017-03-31', INTERVAL '1 day') t(day);

CREATE TEMP TABLE fct_orders AS
SELECT order_id, customer_id, order_status, purchase_date::DATE AS purchase_date,
       delivery_ts::TIMESTAMP AS order_delivered_customer_date,
       estimate::TIMESTAMP AS order_estimated_delivery_date,
       delivery_ts::DATE AS delivery_date, estimate::DATE AS estimated_delivery_date,
       false AS delivery_before_purchase, inconsistent AS delivery_before_carrier,
       false AS estimate_before_purchase_day, false AS approval_before_purchase,
       false AS carrier_before_purchase, false AS carrier_before_approval
FROM (VALUES
    ('a','c1','delivered','2017-01-01','2017-01-02 15:00:00','2017-01-02 00:00:00',false),
    ('b','c2','delivered','2017-03-01','2017-03-06 12:00:00','2017-03-03 00:00:00',false),
    ('c','c3','delivered','2017-03-01',NULL,'2017-03-03 00:00:00',NULL),
    ('d','c4','canceled','2017-01-02',NULL,'2017-01-05 00:00:00',NULL),
    ('e','c5','delivered','2017-03-01','2017-03-03 12:00:00','2017-03-04 00:00:00',true)
) t(order_id,customer_id,order_status,purchase_date,delivery_ts,estimate,inconsistent);

CREATE TEMP TABLE fct_order_items AS
SELECT i.order_id, i.order_item_id, i.product_id, 'seller' AS seller_id,
       o.customer_id, o.purchase_date, i.price::DECIMAL(18,2) AS price,
       i.freight::DECIMAL(18,2) AS freight_value
FROM (VALUES ('a',1,'p1',10,1), ('a',2,'p1',10,1), ('a',3,'p2',20,2),
             ('b',1,'p1',15,2), ('c',1,'p2',30,NULL),
             ('d',1,'p1',7,1), ('e',1,'p2',12,3))
    i(order_id,order_item_id,product_id,price,freight)
JOIN fct_orders o USING (order_id);

CREATE TEMP TABLE fct_order_payments AS
SELECT order_id, payment_sequential, payment_value::DECIMAL(18,2) AS payment_value
FROM (VALUES ('a',1,20),('a',2,20),('b',1,20),('d',1,7)) t(order_id,payment_sequential,payment_value);

CREATE TEMP TABLE fct_order_reviews AS
SELECT order_id, review_id, review_score, '2017-01-01'::TIMESTAMP AS review_creation_date,
       answered::TIMESTAMP AS review_answer_timestamp
FROM (VALUES ('a','r1',1,'2017-01-03 10:00:00'), ('a','r2',5,'2017-01-04 10:00:00'),
             ('b','r3',2,'2017-03-07 10:00:00'), ('d','r4',NULL,NULL),
             ('e','r5',1,'2017-03-04 10:00:00'), ('e','r6',4,'2017-03-04 10:00:00'))
    t(order_id,review_id,review_score,answered);
"""


class AnalyticsRulesTest(TestCase):
    def setUp(self):
        self.db = duckdb.connect(":memory:")
        self.addCleanup(self.db.close)
        self.db.execute(FIXTURE)

    def test_granularidade_valores_e_categorias(self):
        create_analytics(self.db)
        self.assertEqual(self.db.execute("SELECT count(*) FROM order_analytics").fetchone(), (5,))
        self.assertEqual(self.db.execute("""
            SELECT sold_value, all_product_value, all_payments, payments_delivered, sold_freight
            FROM executive_totals
        """).fetchone(), tuple(map(Decimal, ("97", "104", "67", "60", "9"))))
        self.assertEqual(self.db.execute("""
            SELECT category_label_pt, orders_with_category, items_sold, sold_value
            FROM category_performance ORDER BY category_label_pt
        """).fetchall(), [("A", 2, 3, Decimal("35")), ("B", 3, 3, Decimal("62"))])
        self.assertEqual(self.db.execute("""
            SELECT eligible_orders FROM operations_by_category WHERE category_label_pt='A'
        """).fetchone(), (2,))
        self.assertEqual(self.db.execute("""
            SELECT freight_value, payment_value, mean_score FROM order_analytics WHERE order_id='c'
        """).fetchone(), (None, None, None))
        self.assertTrue(all(row[0] for row in self.db.execute("SELECT passed FROM kpi_validation").fetchall()))

    def test_entrega_revisoes_e_recorrencia(self):
        create_analytics(self.db)
        self.assertEqual(self.db.execute("""
            SELECT eligible_orders, on_estimated_day, late, missing_dates, inconsistent_dates,
                   late_rate FROM delivery_summary
        """).fetchone(), (2, 1, 1, 1, 1, .5))
        self.assertEqual(self.db.execute("""
            SELECT eligible, late FROM delay_sensitivity WHERE criterion='timestamp_sem_inconsistencias_entrega'
        """).fetchone(), (2, 2))
        self.assertEqual(self.db.execute("""
            SELECT days_vs_estimate FROM order_analytics WHERE order_id IN ('c','e') ORDER BY order_id
        """).fetchall(), [(None,), (None,)])
        self.assertEqual(self.db.execute("""
            SELECT order_id, review_count, mean_score, latest_score FROM order_analytics
            WHERE order_id IN ('a','e') ORDER BY order_id
        """).fetchall(), [("a", 2, 3.0, 5), ("e", 2, 2.5, None)])
        self.assertEqual(self.db.execute("""
            SELECT unique_customers, recurring_customers, recurrence_rate FROM customer_summary
            WHERE population='entregues'
        """).fetchone(), (3, 1, 1/3))
        self.assertEqual(self.db.execute("""
            SELECT eligible_orders, reviews, negative_rate FROM satisfaction_by_delay
            WHERE delay_band='no_prazo_ou_antes'
        """).fetchone(), (1, 2, .5))

    def test_periodo_sem_registros_e_comparacao(self):
        create_analytics(self.db)
        self.assertEqual(self.db.execute("""
            SELECT orders_placed, sold_value, average_ticket, comparable, mom_sold_growth
            FROM monthly_performance WHERE year_month_key=201702
        """).fetchone(), (0, None, None, False, None))
        self.assertIsNone(self.db.execute("""
            SELECT mom_sold_growth FROM monthly_performance WHERE year_month_key=201703
        """).fetchone()[0])
        self.assertEqual(self.db.execute("SELECT count(*) FROM comparable_years").fetchone(), (0,))

    def test_denominadores_zero(self):
        self.db.execute("UPDATE fct_orders SET order_status='canceled'")
        self.db.execute("DELETE FROM fct_order_reviews")
        create_analytics(self.db)
        self.assertEqual(self.db.execute("""
            SELECT orders_delivered, items_sold, sold_value, average_ticket FROM executive_totals
        """).fetchone(), (0, 0, None, None))
        self.assertEqual(self.db.execute("SELECT late_rate, on_time_rate FROM delivery_summary").fetchone(),
                         (None, None))
        self.assertEqual(self.db.execute("""
            SELECT reviews, avg_score, negative_rate FROM satisfaction_summary
        """).fetchone(), (0, None, None))
        self.assertTrue(all(row[0] for row in self.db.execute("SELECT passed FROM kpi_validation").fetchall()))


class AnalyticsIntegrationTest(TestCase):
    @classmethod
    def setUpClass(cls):
        if any(not (MODEL_DIR / name).is_file() for name in PARQUET_NAMES):
            raise SkipTest("Gere os oito Parquets para validar a amostra real.")
        cls.results = run_analytics()

    def test_referencia_real_e_elegibilidade(self):
        cols, rows = self.results["executive_totals"]
        totals = dict(zip(cols, rows[0]))
        self.assertEqual(totals["orders_placed"], 99441)
        self.assertEqual(totals["orders_delivered"], 96478)
        self.assertEqual(totals["all_product_value"], Decimal("13591643.70"))
        self.assertEqual(totals["all_freight"], Decimal("2251909.54"))
        self.assertEqual(totals["all_payments"], Decimal("16008872.12"))
        self.assertEqual(totals["sold_value"], Decimal("13221498.11"))
        cols, rows = self.results["delivery_summary"]
        delivery = dict(zip(cols, rows[0]))
        self.assertEqual((delivery["eligible_orders"], delivery["late"]), (96447, 6534))
        def records(name):
            columns, rows = self.results[name]
            return [dict(zip(columns, row, strict=True)) for row in rows]

        year = records("comparable_years")[0]
        self.assertEqual((year["prior_value"], year["current_value"]),
                         (Decimal("2993456.13"), Decimal("7218125.12")))
        self.assertAlmostEqual(year["value_growth"], 1.4113014544)
        self.assertAlmostEqual(year["ticket_growth"], .0049411628)
        months = records("monthly_performance")
        self.assertEqual([row["year_month_key"] for row in months],
                         sorted(row["year_month_key"] for row in months))
        self.assertEqual(sum(row["orders_placed"] for row in months if not row["comparable"]), 349)
        self.assertTrue(all(row["mom_sold_growth"] is None and row["yoy_sold_growth"] is None
                            for row in months if not row["comparable"]))
        categories = records("category_performance")
        self.assertEqual((categories[0]["category_label_pt"], categories[0]["sold_value"]),
                         ("beleza saude", Decimal("1233131.72")))
        self.assertAlmostEqual(categories[4]["cumulative_share"], .39831497)
        customers = {row["population"]: row for row in records("customer_summary")}
        self.assertEqual((customers["entregues"]["unique_customers"],
                          customers["entregues"]["recurring_customers"]), (93358, 2801))
        ratings = records("satisfaction_summary")[0]
        self.assertEqual((ratings["reviews"], ratings["reviewed_orders"]), (99224, 98673))
        groups = {row["delay_band"]: row for row in records("satisfaction_by_delay")}
        self.assertAlmostEqual(groups["todos_atrasados"]["negative_rate"], .62412233)
        self.assertAlmostEqual(groups["no_prazo_ou_antes"]["negative_rate"], .09269247)
        states = {row["customer_state"]: row for row in records("operations_by_state")}
        self.assertEqual((states["RJ"]["eligible_orders"], states["RJ"]["late_orders"]), (12349, 1495))
        self.assertTrue(all(passed for _, passed in self.results["kpi_validation"][1]))

    def test_reexecucao_consistente(self):
        new_results = run_analytics()
        self.assertEqual(new_results.keys(), self.results.keys())
        for name, (columns, rows) in self.results.items():
            with self.subTest(report=name):
                actual_columns, actual_rows = new_results[name]
                self.assertEqual(actual_columns, columns)
                self.assertEqual(len(actual_rows), len(rows))
                for expected, actual in zip(rows, actual_rows, strict=True):
                    for e, a in zip(expected, actual, strict=True):
                        if isinstance(e, float):
                            self.assertAlmostEqual(a, e, delta=1e-9 * max(1, abs(e)))
                        else:
                            self.assertEqual(a, e)
