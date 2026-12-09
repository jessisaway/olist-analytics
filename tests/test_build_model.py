"""Testes integrados do processamento sobre os nove CSVs originais."""

from decimal import Decimal
from hashlib import file_digest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import SkipTest, TestCase

import duckdb

from src.modeling.build_model import PARQUET_NAMES, build_model
from src.validation.check_raw_files import raw_csv_paths
from src.validation.validate_model import validate_key, validate_reference


def hashes(paths) -> dict[str, str]:
    result = {}
    for path in paths:
        with path.open("rb") as file:
            result[path.name] = file_digest(file, "sha256").hexdigest()
    return result


class ModelBuildTest(TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        if any(not path.is_file() for path in raw_csv_paths()):
            raise SkipTest("Coloque os nove CSVs originais em data/raw/ para testar o modelo.")
        workspace = TemporaryDirectory()
        cls.addClassCleanup(workspace.cleanup)
        cls.output_dir = Path(workspace.name) / "model"
        cls.raw_hashes = hashes(raw_csv_paths())
        cls.results = build_model(output_dir=cls.output_dir)

    def test_granularidade_e_reconciliacao_com_a_origem(self) -> None:
        self.assertEqual({path.name for path in self.output_dir.iterdir()}, PARQUET_NAMES)
        self.assertEqual(
            self.results["counts"],
            {
                "dim_date": 1827,
                "dim_customer": 99441,
                "dim_product": 32951,
                "dim_seller": 3095,
                "fct_orders": 99441,
                "fct_order_items": 112650,
                "fct_order_payments": 103886,
                "fct_order_reviews": 99224,
            },
        )
        self.assertEqual(
            self.results["items"], (112650, Decimal("13591643.70"), Decimal("2251909.54"))
        )
        self.assertEqual(self.results["payments"], (103886, Decimal("16008872.12")))

        with duckdb.connect(":memory:") as connection:
            connection.read_parquet(str(self.output_dir / "fct_orders.parquet")).create_view("orders")
            self.assertEqual(
                connection.execute(
                    """
                    SELECT
                        count(*) FILTER (WHERE order_status = 'canceled'),
                        count(*) FILTER (WHERE order_status = 'unavailable'),
                        count(*) FILTER (WHERE order_status = 'delivered' AND delivery_date IS NULL),
                        count(*) FILTER (WHERE order_status = 'delivered' AND NOT has_payment)
                    FROM orders
                    """
                ).fetchone(),
                (625, 609, 8, 1),
            )
            self.assertEqual(
                connection.execute(
                    "SELECT count(*) FROM orders WHERE delivery_before_carrier IS TRUE"
                ).fetchone()[0],
                23,
            )
            self.assertEqual(
                connection.execute(
                    "SELECT count(*) FROM orders WHERE carrier_date IS NULL "
                    "AND delivery_before_carrier IS NOT NULL"
                ).fetchone()[0],
                0,
            )

    def test_rotulos_e_ordenacao_do_calendario(self) -> None:
        months = (
            "janeiro", "fevereiro", "março", "abril", "maio", "junho",
            "julho", "agosto", "setembro", "outubro", "novembro", "dezembro",
        )
        weekdays = (
            "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira",
            "sexta-feira", "sábado", "domingo",
        )
        with duckdb.connect(":memory:") as connection:
            rows = connection.execute(
                """
                SELECT date_key, month_name_pt, month_short_pt, year_month_label,
                       year_month_key, weekday_name_pt
                FROM read_parquet(?) ORDER BY date_key
                """,
                [str(self.output_dir / "dim_date.parquet")],
            ).fetchall()

        for day, *attributes in rows:
            month = months[day.month - 1]
            short_month = month[:3]
            with self.subTest(day=day):
                self.assertEqual(
                    attributes,
                    [month, short_month, f"{short_month}/{day.year:04d}",
                     day.year * 100 + day.month, weekdays[day.isoweekday() - 1]],
                )

    def test_contrato_rejeita_chave_repetida_e_referencia_ausente(self) -> None:
        with duckdb.connect(":memory:") as connection:
            connection.read_parquet(str(self.output_dir / "dim_customer.parquet")).create_view("customers")
            connection.execute("CREATE TEMP TABLE repeated AS SELECT * FROM customers LIMIT 1")
            connection.execute("INSERT INTO repeated SELECT * FROM repeated")
            with self.assertRaisesRegex(ValueError, "repetida ou ausente"):
                validate_key(connection, "repeated", ("customer_id",))

            connection.read_parquet(str(self.output_dir / "fct_orders.parquet")).create_view("orders")
            connection.execute("CREATE TEMP TABLE incomplete AS SELECT * FROM customers LIMIT 1")
            with self.assertRaisesRegex(ValueError, "sem correspondência"):
                validate_reference(connection, "orders", "customer_id", "incomplete", "customer_id")

    def test_agregacao_por_pedido_e_inflacao_na_juncao_direta(self) -> None:
        with duckdb.connect(":memory:") as connection:
            for table in ("fct_orders", "fct_order_items", "fct_order_payments", "fct_order_reviews"):
                connection.read_parquet(str(self.output_dir / f"{table}.parquet")).create_view(table)
            direct = connection.execute(
                """
                SELECT count(*), sum(i.price), sum(i.freight_value), sum(p.payment_value)
                FROM fct_orders AS o
                LEFT JOIN fct_order_items AS i USING (order_id)
                LEFT JOIN fct_order_payments AS p USING (order_id)
                LEFT JOIN fct_order_reviews AS r USING (order_id)
                """
            ).fetchone()
            grouped = connection.execute(
                """
                WITH items AS (
                    SELECT order_id, sum(price) AS price, sum(freight_value) AS freight
                    FROM fct_order_items GROUP BY order_id
                ), payments AS (
                    SELECT order_id, sum(payment_value) AS paid
                    FROM fct_order_payments GROUP BY order_id
                ), reviews AS (
                    SELECT order_id, count(*) AS responses
                    FROM fct_order_reviews GROUP BY order_id
                )
                SELECT count(*), sum(i.price), sum(i.freight), sum(p.paid), sum(r.responses)
                FROM fct_orders AS o
                LEFT JOIN items AS i USING (order_id)
                LEFT JOIN payments AS p USING (order_id)
                LEFT JOIN reviews AS r USING (order_id)
                """
            ).fetchone()

        self.assertEqual(direct, (
            119143, Decimal("14273699.65"), Decimal("2370031.65"), Decimal("20579664.01"),
        ))
        self.assertEqual(grouped, (99441, *self.results["items"][1:], self.results["payments"][1], 99224))

    def test_reexecucao_preserva_dados_e_falha_na_origem_preserva_saida(self) -> None:
        before = hashes(self.output_dir.glob("*.parquet"))
        self.assertEqual(build_model(output_dir=self.output_dir), self.results)
        self.assertEqual(hashes(self.output_dir.glob("*.parquet")), before)

        with self.assertRaisesRegex(FileNotFoundError, "CSVs ausentes"):
            build_model(raw_dir=self.output_dir.parent / "missing", output_dir=self.output_dir)
        self.assertEqual(hashes(self.output_dir.glob("*.parquet")), before)
        self.assertEqual(hashes(raw_csv_paths()), self.raw_hashes)
