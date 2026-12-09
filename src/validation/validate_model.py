"""Valida os contratos das tabelas e reconcilia o modelo com os CSVs."""

from pathlib import Path

import duckdb

PRIMARY_KEYS = {
    "dim_date": ("date_key",),
    "dim_customer": ("customer_id",),
    "dim_product": ("product_id",),
    "dim_seller": ("seller_id",),
    "fct_orders": ("order_id",),
    "fct_order_items": ("order_id", "order_item_id"),
    "fct_order_payments": ("order_id", "payment_sequential"),
    "fct_order_reviews": ("order_id", "review_id"),
}

MODEL_SOURCES = {
    "dim_customer": "customers",
    "dim_product": "products",
    "dim_seller": "sellers",
    "fct_orders": "orders",
    "fct_order_items": "order_items",
    "fct_order_payments": "order_payments",
    "fct_order_reviews": "order_reviews",
}

EVENT_DATE_KEYS = {
    "fct_orders": ("approval_date", "carrier_date", "delivery_date", "estimated_delivery_date"),
    "fct_order_items": ("shipping_limit_day",),
    "fct_order_reviews": ("review_creation_day", "review_answer_day"),
}

EXTRA_COLUMNS = {
    "dim_date": ("date_key", "year", "quarter", "month", "day_of_month", "iso_weekday",
                 "month_start", "purchase_coverage", "month_name_pt", "month_short_pt",
                 "year_month_label", "year_month_key", "weekday_name_pt"),
    "dim_customer": ("has_geolocation_prefix", "has_geolocation_state_match"),
    "dim_product": ("category_label_pt", "product_category_name_english", "category_translation_status"),
    "dim_seller": ("has_geolocation_prefix", "has_geolocation_state_match"),
    "fct_orders": ("purchase_date", *EVENT_DATE_KEYS["fct_orders"], "approval_before_purchase",
                   "carrier_before_purchase", "carrier_before_approval", "delivery_before_purchase",
                   "delivery_before_carrier", "estimate_before_purchase_day", "has_items", "has_payment",
                   "has_review"),
    "fct_order_items": ("customer_id", "purchase_date", *EVENT_DATE_KEYS["fct_order_items"],
                        "shipping_limit_before_purchase", "shipping_limit_after_estimated_day"),
    "fct_order_payments": ("customer_id", "purchase_date"),
    "fct_order_reviews": ("customer_id", "purchase_date", *EVENT_DATE_KEYS["fct_order_reviews"],
                          "answer_before_creation"),
}

TYPES = {
    "DATE": ("date_key", "month_start", "purchase_date", *(col for cols in EVENT_DATE_KEYS.values() for col in cols)),
    "TIMESTAMP": ("order_purchase_timestamp", "order_approved_at", "order_delivered_carrier_date",
                  "order_delivered_customer_date", "order_estimated_delivery_date", "shipping_limit_date",
                  "review_creation_date", "review_answer_timestamp"),
    "DECIMAL(18,2)": ("price", "freight_value", "payment_value"),
    "DECIMAL(18,4)": ("product_weight_g", "product_length_cm", "product_height_cm", "product_width_cm"),
    "INTEGER": ("order_item_id", "payment_sequential", "payment_installments", "review_score",
                "product_name_length", "product_description_length", "product_photos_qty", "year_month_key"),
    "SMALLINT": ("year",),
    "TINYINT": ("quarter", "month", "day_of_month", "iso_weekday"),
    "BOOLEAN": ("has_geolocation_prefix", "has_geolocation_state_match", "approval_before_purchase",
                "carrier_before_purchase", "carrier_before_approval", "delivery_before_purchase",
                "delivery_before_carrier", "estimate_before_purchase_day", "has_items", "has_payment",
                "has_review", "shipping_limit_before_purchase", "shipping_limit_after_estimated_day",
                "answer_before_creation"),
}
COLUMN_TYPES = {column: kind for kind, columns in TYPES.items() for column in columns}

NUMERIC_INPUTS = {
    "order_items": {"order_item_id": 0, "price": 2, "freight_value": 2},
    "order_payments": {"payment_sequential": 0, "payment_installments": 0, "payment_value": 2},
    "order_reviews": {"review_score": 0},
    "products": {
        "product_name_lenght": 0, "product_description_lenght": 0, "product_photos_qty": 0,
        "product_weight_g": 4, "product_length_cm": 4, "product_height_cm": 4, "product_width_cm": 4,
    },
}


def require(condition: bool, message: str) -> None:
    """Interrompe a execução quando o contrato de dados não é atendido."""
    if not condition:
        raise ValueError(message)


def validate_numeric_inputs(connection: duckdb.DuckDBPyConnection) -> None:
    """Impede que conversões numéricas válidas no SQL arredondem valores da origem."""
    for table, fields in NUMERIC_INPUTS.items():
        for column, scale in fields.items():
            fractional = f"([.][0-9]{{1,{scale}}})?" if scale else "([.]0+)?"
            pattern = "[+-]?[0-9]+" + fractional
            bad = connection.execute(
                f"SELECT count(*) FROM raw_{table} WHERE NOT regexp_full_match({column}, ?)",
                [pattern],
            ).fetchone()[0]
            require(bad == 0, f"{table}.{column}: {bad} valores fora da escala ou formato aceito.")


def count_rows(connection: duckdb.DuckDBPyConnection, table: str) -> int:
    return connection.execute(f"SELECT count(*) FROM {table}").fetchone()[0]


def schema(connection: duckdb.DuckDBPyConnection, table: str) -> dict[str, str]:
    return {name: kind for name, kind, *_ in connection.execute(f"DESCRIBE {table}").fetchall()}


def validate_key(connection: duckdb.DuckDBPyConnection, table: str, columns: tuple[str, ...]) -> None:
    key = ", ".join(columns)
    any_null = " OR ".join(f"{column} IS NULL" for column in columns)
    failed = connection.execute(
        f"""
        SELECT EXISTS (FROM {table} WHERE {any_null})
            OR EXISTS (SELECT 1 FROM {table} GROUP BY {key} HAVING count(*) > 1)
        """
    ).fetchone()[0]
    require(not failed, f"{table}: chave ({key}) repetida ou ausente.")


def validate_reference(
    connection: duckdb.DuckDBPyConnection,
    table: str,
    column: str,
    dimension: str,
    key: str,
    *,
    nullable: bool = False,
) -> None:
    missing = connection.execute(
        f"""
        SELECT count(*)
        FROM {table} AS f
        LEFT JOIN {dimension} AS d ON f.{column} = d.{key}
        WHERE d.{key} IS NULL {"AND f." + column + " IS NOT NULL" if nullable else ""}
        """
    ).fetchone()[0]
    require(missing == 0, f"{table}.{column}: {missing} linhas sem correspondência em {dimension}.{key}.")


def validate_same_rows(
    connection: duckdb.DuckDBPyConnection, source: str, target: str, columns: tuple[str, ...]
) -> None:
    names = ", ".join(columns)
    matches = connection.execute(
        f"""
        SELECT NOT EXISTS (
            (SELECT {names} FROM {source} EXCEPT ALL SELECT {names} FROM {target})
            UNION ALL
            (SELECT {names} FROM {target} EXCEPT ALL SELECT {names} FROM {source})
        )
        """
    ).fetchone()[0]
    require(matches, f"{target}: valores ou multiplicidade divergentes em relação a {source}.")


def validate_model(connection: duckdb.DuckDBPyConnection) -> dict:
    """Confere chaves, tipos, preservação de linhas, vínculos e somas."""
    counts = {}
    for table, key in PRIMARY_KEYS.items():
        validate_key(connection, table, key)
        source = MODEL_SOURCES.get(table)
        original_columns = tuple(schema(connection, f"stg_{source}")) if source else ()
        columns = (*original_columns, *EXTRA_COLUMNS[table])
        expected = {column: COLUMN_TYPES.get(column, "VARCHAR") for column in columns}
        require(schema(connection, table) == expected, f"{table}: colunas ou tipos fora do contrato.")
        counts[table] = count_rows(connection, table)
        require(counts[table] > 0, f"{table}: tabela sem registros.")
        if source:
            require(counts[table] == count_rows(connection, f"raw_{source}"),
                    f"{table}: total de linhas divergente de raw_{source}.")
            validate_same_rows(connection, f"stg_{source}", table, original_columns)

    connected_days = connection.execute(
        "SELECT count(*) = date_diff('day', min(date_key), max(date_key)) + 1 FROM dim_date"
    ).fetchone()[0]
    require(connected_days, "dim_date: calendário com lacunas.")

    for fact in (name for name in PRIMARY_KEYS if name.startswith("fct_")):
        validate_reference(connection, fact, "customer_id", "dim_customer", "customer_id")
        validate_reference(connection, fact, "purchase_date", "dim_date", "date_key")
        for column in EVENT_DATE_KEYS.get(fact, ()):
            validate_reference(connection, fact, column, "dim_date", "date_key", nullable=True)
        if fact != "fct_orders":
            inconsistent = connection.execute(
                f"""
                SELECT count(*)
                FROM {fact} AS f
                LEFT JOIN fct_orders AS o USING (order_id)
                WHERE o.order_id IS NULL
                   OR f.customer_id IS DISTINCT FROM o.customer_id
                   OR f.purchase_date IS DISTINCT FROM o.purchase_date
                """
            ).fetchone()[0]
            require(inconsistent == 0, f"{fact}: {inconsistent} linhas com contexto de compra divergente.")
    validate_reference(connection, "fct_order_items", "product_id", "dim_product", "product_id")
    validate_reference(connection, "fct_order_items", "seller_id", "dim_seller", "seller_id")

    # Cada soma usa apenas um fato e dimensões com chave única.
    source_items = connection.execute(
        "SELECT count(*), sum(price::DECIMAL(18,2)), sum(freight_value::DECIMAL(18,2)) FROM raw_order_items"
    ).fetchone()
    dimensional_items = connection.execute(
        """
        SELECT count(*), sum(f.price), sum(f.freight_value)
        FROM fct_order_items AS f
        JOIN dim_date AS d ON f.purchase_date = d.date_key
        JOIN dim_customer USING (customer_id)
        JOIN dim_product USING (product_id)
        JOIN dim_seller USING (seller_id)
        """
    ).fetchone()
    source_payments = connection.execute(
        "SELECT count(*), sum(payment_value::DECIMAL(18,2)) FROM raw_order_payments"
    ).fetchone()
    dimensional_payments = connection.execute(
        """
        SELECT count(*), sum(f.payment_value)
        FROM fct_order_payments AS f
        JOIN dim_date AS d ON f.purchase_date = d.date_key
        JOIN dim_customer USING (customer_id)
        """
    ).fetchone()
    require(source_items == dimensional_items, "Itens ou fretes divergentes após junções dimensionais.")
    require(source_payments == dimensional_payments, "Pagamentos divergentes após junções dimensionais.")
    return {"counts": counts, "items": dimensional_items, "payments": dimensional_payments}


def validate_parquet(connection: duckdb.DuckDBPyConnection, output_dir: Path) -> None:
    """Confere o esquema e as linhas após reler os arquivos candidatos à publicação."""
    for table in PRIMARY_KEYS:
        exported = f"export_{table}"
        connection.read_parquet(str(output_dir / f"{table}.parquet")).create_view(exported)
        columns = schema(connection, table)
        require(schema(connection, exported) == columns, f"{exported}: esquema divergente após exportação.")
        validate_same_rows(connection, table, exported, tuple(columns))
