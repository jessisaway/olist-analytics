"""Testa contratos de validação com entradas mínimas em memória."""

from unittest import TestCase

import duckdb

from src.validation.validate_model import NUMERIC_INPUTS, validate_key, validate_numeric_inputs


class ModelValidationTest(TestCase):
    def setUp(self) -> None:
        self.connection = duckdb.connect(":memory:")
        self.addCleanup(self.connection.close)

    def create_numeric_sources(self) -> None:
        for table, fields in NUMERIC_INPUTS.items():
            columns = ", ".join(f"{column} VARCHAR" for column in fields)
            self.connection.execute(f"CREATE TEMP TABLE raw_{table} ({columns})")

    def test_rejeita_valor_monetario_que_exigiria_arredondamento(self) -> None:
        self.create_numeric_sources()
        for table, column in (
            ("order_items", "price"),
            ("order_items", "freight_value"),
            ("order_payments", "payment_value"),
        ):
            with self.subTest(column=column):
                self.connection.execute(f"INSERT INTO raw_{table} ({column}) VALUES ('10.125')")
                with self.assertRaisesRegex(ValueError, rf"{table}\.{column}:"):
                    validate_numeric_inputs(self.connection)
                self.connection.execute(f"DELETE FROM raw_{table}")

    def test_aceita_valores_numericos_validos(self) -> None:
        self.create_numeric_sources()
        self.connection.execute(
            """
            INSERT INTO raw_order_items (order_item_id, price, freight_value)
            VALUES ('1', '10.50', '0'), ('2.0', '+15.2', NULL);
            INSERT INTO raw_order_payments (payment_sequential, payment_installments, payment_value)
            VALUES ('1', '2', '20.00');
            INSERT INTO raw_order_reviews (review_score) VALUES ('5');
            INSERT INTO raw_products (product_weight_g) VALUES ('12.3456');
            """
        )
        validate_numeric_inputs(self.connection)

    def test_rejeita_chave_nula(self) -> None:
        self.connection.execute("CREATE TEMP TABLE items AS SELECT 'pedido' AS order_id, NULL::INTEGER AS item_id")
        with self.assertRaisesRegex(ValueError, "chave .* repetida ou ausente"):
            validate_key(self.connection, "items", ("order_id", "item_id"))

    def test_rejeita_chave_duplicada(self) -> None:
        self.connection.execute(
            "CREATE TEMP TABLE items AS SELECT * FROM (VALUES ('pedido', 1), ('pedido', 1)) t(order_id, item_id)"
        )
        with self.assertRaisesRegex(ValueError, "chave .* repetida ou ausente"):
            validate_key(self.connection, "items", ("order_id", "item_id"))
