"""Executa consultas de negócio sobre o modelo dimensional, em modo de leitura."""

import csv
import sys
from pathlib import Path

import duckdb

from src.modeling.build_model import MODEL_DIR, PROJECT_DIR
from src.validation.validate_model import PRIMARY_KEYS, validate_key, validate_reference

SQL_DIR = PROJECT_DIR / "sql" / "analytics"
SQL_FILES = (
    "business_rules.sql",
    "executive_overview.sql",
    "products_customers.sql",
    "logistics_satisfaction.sql",
    "kpi_validation.sql",
)
REPORTS = {
    "executive_totals": "ALL",
    "status_summary": "orders DESC, order_status",
    "commercial_sensitivity": "population",
    "monthly_performance": "month_start",
    "comparable_years": "comparison_year",
    "category_performance": "value_rank",
    "state_performance": "sold_value DESC NULLS LAST, customer_state",
    "customer_summary": "population",
    "customer_frequency": "orders_delivered",
    "item_frequency": "ALL",
    "delivery_summary": "ALL",
    "delay_sensitivity": "criterion",
    "delivery_distribution": "delivery_days",
    "satisfaction_summary": "ALL",
    "review_distribution": "review_score",
    "satisfaction_by_delay": "delay_band",
    "operations_by_state": "late_rate DESC NULLS LAST, customer_state",
    "operations_by_category": "late_rate DESC NULLS LAST, category_label_pt",
    "operational_coverage": "dimension",
    "kpi_validation": "check_name",
}


def load_model(connection: duckdb.DuckDBPyConnection, model_dir: Path) -> None:
    """Verifica arquivos e chaves antes das junções analíticas."""
    paths = {table: model_dir / f"{table}.parquet" for table in PRIMARY_KEYS}
    missing = [path.name for path in paths.values() if not path.is_file()]
    if missing:
        raise FileNotFoundError(f"Parquets ausentes: {', '.join(missing)}. Execute src.modeling.build_model.")
    for table, path in paths.items():
        connection.read_parquet(str(path)).create_view(table)
        validate_key(connection, table, PRIMARY_KEYS[table])

    for fact in (table for table in PRIMARY_KEYS if table.startswith("fct_")):
        validate_reference(connection, fact, "customer_id", "dim_customer", "customer_id")
        validate_reference(connection, fact, "purchase_date", "dim_date", "date_key")
        if fact != "fct_orders":
            validate_reference(connection, fact, "order_id", "fct_orders", "order_id")
            if connection.execute(f"""
                SELECT EXISTS (
                    SELECT 1 FROM {fact} f JOIN fct_orders o USING (order_id)
                    WHERE f.customer_id IS DISTINCT FROM o.customer_id
                       OR f.purchase_date IS DISTINCT FROM o.purchase_date
                )
            """).fetchone()[0]:
                raise ValueError(f"{fact}: contexto de compra divergente.")
    validate_reference(connection, "fct_order_items", "product_id", "dim_product", "product_id")
    validate_reference(connection, "fct_order_items", "seller_id", "dim_seller", "seller_id")


def create_analytics(connection: duckdb.DuckDBPyConnection) -> None:
    """Executa as definições SQL em ordem de dependência."""
    for filename in SQL_FILES:
        connection.execute((SQL_DIR / filename).read_text(encoding="utf-8"))


def run_analytics(model_dir: Path = MODEL_DIR) -> dict:
    """Retorna as tabelas agregadas e interrompe a execução se uma checagem falhar."""
    with duckdb.connect(":memory:") as connection:
        load_model(connection, model_dir)
        create_analytics(connection)
        checks = connection.execute("SELECT * FROM kpi_validation").fetchall()
        failures = [name for name, passed in checks if passed is not True]
        if failures:
            raise ValueError(f"Validações analíticas com falha: {', '.join(failures)}")

        results = {}
        for name, order in REPORTS.items():
            cursor = connection.execute(f"SELECT * FROM {name} ORDER BY {order}")
            results[name] = ([column[0] for column in cursor.description], cursor.fetchall())
        return results


def main() -> None:
    results = run_analytics()
    # A saída usa CSV por seção para facilitar conferências e exportações locais.
    writer = csv.writer(sys.stdout, lineterminator="\n")
    for name, (columns, rows) in results.items():
        print(f"\n[{name}]")
        writer.writerow(columns)
        writer.writerows(rows)


if __name__ == "__main__":
    main()
