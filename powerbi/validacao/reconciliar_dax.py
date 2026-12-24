"""Reconcilia as consultas DAX exportadas do Power BI Desktop com os resultados SQL."""

import argparse
from decimal import Decimal
import json
import math
from pathlib import Path

import duckdb

from src.analytics.run_analytics import MODEL_DIR, create_analytics, load_model


def rows(connection, query):
    cursor = connection.execute(query)
    columns = [column[0] for column in cursor.description]
    return [dict(zip(columns, row, strict=True)) for row in cursor.fetchall()]


def one(connection, query):
    result, = rows(connection, query)
    return result


def keyed(records, key):
    result = {record[key]: record for record in records}
    if len(result) != len(records):
        raise ValueError(f"Chave repetida em {key}.")
    return result


def general(connection):
    sales = one(connection, "SELECT * FROM executive_totals")
    customers = one(connection, "SELECT * FROM customer_summary WHERE population = 'entregues'")
    logistics = one(connection, "SELECT * FROM delivery_summary")
    reviews = one(connection, "SELECT * FROM satisfaction_summary")
    history = one(connection, "SELECT * FROM comparable_years WHERE comparison_year = 2018")
    categories = keyed(rows(connection, "SELECT * FROM category_performance"), "value_rank")
    bands = keyed(rows(connection, "SELECT * FROM satisfaction_by_delay"), "delay_band")
    ontime, late = bands["no_prazo_ou_antes"], bands["todos_atrasados"]
    priced = one(connection, """
        SELECT count(*) FILTER (WHERE year(purchase_date) = 2017) AS prior_priced,
               count(*) FILTER (WHERE year(purchase_date) = 2018) AS current_priced
        FROM order_analytics
        WHERE delivered AND product_value IS NOT NULL AND month(purchase_date) <= 8
    """)
    expected = {
        "C01": sales["orders_placed"], "C02": sales["orders_delivered"],
        "C04": sales["sold_value"], "C05": sales["items_sold"], "C06": sales["average_ticket"],
        "C07": sales["sold_freight"], "C08": sales["sold_with_freight"], "C09": sales["payments_delivered"],
        "pedidos_preco": sales["priced_delivered_orders"], "pedidos_pagamento": sales["paid_delivered_orders"],
        "base_preco": sales["all_product_value"], "base_frete": sales["all_freight"],
        "base_pagamentos": sales["all_payments"],
        "P01": customers["unique_customers"], "P02": customers["single_purchase"],
        "P03": customers["recurring_customers"], "P04": customers["recurrence_rate"],
        "P05": customers["purchase_frequency"], "P06": customers["value_per_customer"],
        "P07": one(connection, "SELECT items_per_delivered_order FROM item_frequency")["items_per_delivered_order"],
        "top5": categories[5]["cumulative_share"], "top18": categories[18]["cumulative_share"],
        "comp_top18": categories[18]["cumulative_share"] - categories[5]["cumulative_share"],
        "restante": 1 - categories[18]["cumulative_share"],
        "L01": logistics["avg_delivery_days"], "L02": logistics["median_delivery_days"],
        "L03": logistics["on_time_rate"], "L04": logistics["late_rate"], "L05": logistics["avg_late_days"],
        "L06": sales["freight_per_item"], "L07": sales["freight_ratio"], "L08": sales["cancellation_rate"],
        "L09": reviews["reviews"], "L10": reviews["reviewed_orders"], "L11": reviews["avg_score"],
        "L12": reviews["negative_rate"], "L13": reviews["review_coverage"], "L14": reviews["avg_order_score"],
        "L15_elegiveis": logistics["eligible_orders"],
        "L15_cobertura": logistics["eligible_orders"] / logistics["delivered_orders"],
        "faltantes": logistics["missing_dates"], "inconsistentes": logistics["inconsistent_dates"],
        "nao_classificaveis": logistics["missing_dates"] + logistics["inconsistent_dates"],
        "antecipadas": logistics["early"], "dia_previsto": logistics["on_estimated_day"],
        "no_prazo": logistics["early"] + logistics["on_estimated_day"], "atrasadas": logistics["late"],
        "L17_p95": logistics["p95_delivery_days"], "ordens_negativas": reviews["negative_mean_order_rate"],
        "diferenca_pp": (late["negative_rate"] - ontime["negative_rate"]) * 100,
        "razao_negativas": late["negative_rate"] / ontime["negative_rate"],
        "C12_valor": history["value_growth"], "C12_volume": history["volume_growth"],
        "C12_ticket": history["ticket_growth"], "efeito_volume": history["volume_effect"],
        "efeito_ticket": history["ticket_effect"],
        "prior_value": history["prior_value"], "current_value": history["current_value"],
        "prior_ticket": history["prior_ticket"], "current_ticket": history["current_ticket"],
        **priced,
    }
    delta = float(history["current_value"] - history["prior_value"])
    expected["participacao_volume"] = history["volume_effect"] / delta
    expected["participacao_ticket"] = history["ticket_effect"] / delta
    for label, record in [("pontuais", ontime), ("atrasadas", late)]:
        for source, alias in [
            ("avg_score", "nota"), ("negative_rate", "negativas"), ("reviews", "respostas"),
            ("reviewed_orders", "avaliados"), ("review_coverage", "cobertura"),
        ]:
            expected[f"{alias}_{label}"] = record[source]
    return [expected]


def months_and_status(connection):
    return rows(connection, """
        SELECT 'status' AS recorte, order_status AS chave, orders AS pedidos,
            NULL AS entregues, NULL AS valor, NULL AS ticket, NULL AS comparavel,
            NULL AS mom_valor, NULL AS mom_pedidos, NULL AS yoy_valor, NULL AS yoy_pedidos
        FROM status_summary
        UNION ALL
        SELECT 'mês', year_month_key::VARCHAR, orders_placed, orders_delivered,
            sold_value, average_ticket, comparable, mom_sold_growth, mom_orders_growth,
            yoy_sold_growth, yoy_orders_growth
        FROM monthly_performance
    """)


def categories(connection):
    return rows(connection, """
        SELECT cp.*, op.eligible_orders, op.late_orders, op.late_rate, op.avg_delivery_days,
               coalesce(op.reviews, 0) AS reviews, op.negative_rate, op.sufficient_sample,
               c.review_coverage
        FROM category_performance cp
        JOIN operations_by_category op USING (category_label_pt)
        JOIN (
            SELECT category_label_pt,
                   count(*) FILTER (WHERE delivery_eligible AND review_count > 0)::DOUBLE
                       / nullif(count(*) FILTER (WHERE delivery_eligible), 0) AS review_coverage
            FROM order_categories JOIN order_analytics USING (order_id)
            GROUP BY category_label_pt
        ) c USING (category_label_pt)
    """)


def states(connection):
    return rows(connection, """
        SELECT p.*, op.eligible_orders, op.late_orders, op.late_rate, op.avg_delivery_days,
               coalesce(op.reviews, 0) AS reviews, op.negative_rate, op.sufficient_sample,
               p.sold_value / nullif(sum(p.sold_value) OVER (), 0) AS part_valor,
               op.late_orders::DOUBLE / nullif(sum(op.late_orders) OVER (), 0) AS part_atrasos,
               row_number() OVER (ORDER BY p.sold_value DESC NULLS LAST, p.customer_state) AS rank_valor
        FROM state_performance p JOIN operations_by_state op USING (customer_state)
    """)


def distribution(connection):
    return rows(connection, """
        SELECT 'prazo diário' AS eixo, delivery_days AS ordem, orders AS volume,
               NULL AS referencia, NULL AS frequencia
        FROM delivery_distribution
        UNION ALL
        SELECT 'faixa de prazo', CASE WHEN delivery_days <= 7 THEN 1 WHEN delivery_days <= 14 THEN 2
            WHEN delivery_days <= 21 THEN 3 WHEN delivery_days <= 29 THEN 4 ELSE 5 END,
            sum(orders), NULL, NULL
        FROM delivery_distribution GROUP BY 2
        UNION ALL
        SELECT 'nota', review_score, reviews, share, NULL FROM review_distribution
        UNION ALL
        SELECT 'frequência', least(orders_delivered, 4), sum(customers),
               sum(sold_value) / nullif(sum(known_value), 0),
               sum(customers * orders_delivered)::DOUBLE / nullif(sum(customers), 0)
        FROM customer_frequency
        JOIN (SELECT orders_delivered, count(sold_value) AS known_value
              FROM customer_history GROUP BY orders_delivered) USING (orders_delivered)
        GROUP BY 2
    """)


def delay_bands(connection):
    return rows(connection, """
        SELECT CASE delay_band WHEN 'no_prazo_ou_antes' THEN 1 WHEN '1_a_3_dias' THEN 2
            WHEN '4_a_7_dias' THEN 3 WHEN '8_a_14_dias' THEN 4 ELSE 5 END AS ordem,
            eligible_orders, reviewed_orders, review_coverage, coalesce(reviews, 0) AS reviews,
            avg_score, negative_rate, avg_order_score, negative_mean_order_rate
        FROM satisfaction_by_delay WHERE delay_band <> 'todos_atrasados'
    """)


CASES = {
    "uf_e_meses": ("customer_state IN ('SP', 'RJ') AND year(purchase_date) * 100 + month(purchase_date) IN (201801, 201808)", "TRUE", "TRUE", "TRUE"),
    "jan_ago_2018": ("purchase_date >= DATE '2018-01-01' AND purchase_date < DATE '2018-09-01'", "TRUE", "TRUE", "TRUE"),
    "status_cancelado": ("TRUE", "order_status = 'canceled'", "TRUE", "TRUE"),
    "status_multiplos_uf": ("customer_state = 'SP'", "order_status IN ('delivered', 'canceled')", "TRUE", "TRUE"),
    "periodo_vazio": ("purchase_date >= DATE '2019-01-01' AND purchase_date < DATE '2019-02-01'", "TRUE", "TRUE", "TRUE"),
    "categorias_multiplas": ("TRUE", "TRUE", "category_label_pt IN ('beleza saude', 'relogios presentes')", "TRUE"),
    "vendedores_multiplos": ("TRUE", "TRUE", "TRUE", "seller_id IN (SELECT seller_id FROM dim_seller ORDER BY seller_id LIMIT 2)"),
    "categoria_pcs": ("TRUE", "TRUE", "category_label_pt = 'pcs'", "TRUE"),
}


def context(connection, name):
    dimensions, status, category, seller = CASES[name]
    return one(connection, f"""
        WITH todos_status AS MATERIALIZED (
            SELECT * FROM order_analytics WHERE {dimensions}
        ), pedidos AS MATERIALIZED (
            SELECT * FROM todos_status WHERE {status}
        ), clientes AS MATERIALIZED (
            SELECT customer_unique_id, count(*) AS compras, sum(product_value) AS valor
            FROM pedidos WHERE delivered AND customer_unique_id IS NOT NULL GROUP BY customer_unique_id
        ), itens_totais AS MATERIALIZED (
            SELECT i.* FROM item_context i
            JOIN (SELECT order_id FROM pedidos WHERE delivered) o USING (order_id)
        ), itens AS MATERIALIZED (
            SELECT * FROM itens_totais WHERE ({category}) AND ({seller})
        ), operacao AS MATERIALIZED (
            SELECT p.* FROM pedidos p
            SEMI JOIN (SELECT order_id FROM item_context WHERE {category}) i USING (order_id)
            WHERE p.delivery_eligible
        ), totais AS (
            SELECT count(*) AS C01, count(*) FILTER (WHERE delivered) AS C02,
                sum(product_value + freight_value) FILTER (WHERE delivered) AS C08,
                sum(payment_value) FILTER (WHERE delivered) AS C09,
                avg(delivery_days) AS L01,
                count(*) FILTER (WHERE days_vs_estimate <= 0)::DOUBLE
                    / nullif(count(*) FILTER (WHERE delivery_eligible), 0) AS L03,
                count(*) FILTER (WHERE days_vs_estimate > 0)::DOUBLE
                    / nullif(count(*) FILTER (WHERE delivery_eligible), 0) AS L04,
                coalesce(sum(review_count), 0) AS L09,
                count(*) FILTER (WHERE review_count > 0) AS L10,
                sum(review_sum)::DOUBLE / nullif(sum(review_count), 0) AS L11,
                sum(negative_reviews)::DOUBLE / nullif(sum(review_count), 0) AS L12,
                count(*) FILTER (WHERE review_count > 0)::DOUBLE / nullif(count(*), 0) AS L13,
                avg(mean_score) AS L14,
                count(*) FILTER (WHERE delivery_eligible) AS L15_elegiveis
            FROM pedidos
        ), volumes AS (
            SELECT sum(price) AS C04, count(*) AS C05, sum(freight_value) AS C07,
                   count(DISTINCT order_id) AS P09,
                   count(DISTINCT order_id) FILTER (WHERE price IS NOT NULL) AS pedidos_com_preco
            FROM itens
        ), identidades AS (
            SELECT count(*) AS P01, count(*) FILTER (WHERE compras = 1) AS P02,
                   count(*) FILTER (WHERE compras > 1) AS P03,
                   count(*) FILTER (WHERE compras > 1)::DOUBLE / nullif(count(*), 0) AS P04,
                   sum(compras)::DOUBLE / nullif(count(*), 0) AS P05, avg(valor) AS P06
            FROM clientes
        )
        SELECT '{name}' AS contexto, totais.*, volumes.* EXCLUDE (pedidos_com_preco), identidades.*,
            C04 / nullif(pedidos_com_preco, 0) AS C06,
            C05::DOUBLE / nullif(CASE WHEN {str(category == 'TRUE' and seller == 'TRUE')}
                THEN C02 ELSE P09 END, 0) AS P07,
            C04 / nullif(pedidos_com_preco, 0) AS P08,
            C04 / nullif((SELECT sum(price) FROM itens_totais WHERE {seller}), 0) AS P10,
            (SELECT count(*) FILTER (WHERE order_status = 'canceled')::DOUBLE
                / nullif(count(*), 0) FROM todos_status) AS L08,
            (SELECT value_growth FROM comparable_years WHERE comparison_year = 2018) AS C12_fixo,
            (SELECT count(*) FROM operacao) AS oper_elegiveis,
            (SELECT count(*) FROM operacao WHERE days_vs_estimate > 0) AS oper_atrasadas,
            (SELECT sum(negative_reviews)::DOUBLE / nullif(sum(review_count), 0) FROM operacao) AS oper_negativas
        FROM totais CROSS JOIN volumes CROSS JOIN identidades
    """)


QUERIES = {
    "05_contratos_gerais.dax": (general, ()),
    "06_status_e_series.dax": (months_and_status, ("recorte", "chave")),
    "07_categorias.dax": (categories, ("category_label_pt",)),
    "08_unidades_federativas.dax": (states, ("customer_state",)),
    "09_distribuicoes.dax": (distribution, ("eixo", "ordem")),
    "10_satisfacao_por_atraso.dax": (delay_bands, ("ordem",)),
    "11_recortes_e_contextos_vazios.dax": (lambda connection: [context(connection, name) for name in CASES], ("contexto",)),
}


def dax_column(label):
    if "[" in label and label.endswith("]"):
        return label.rsplit("[", 1)[1][:-1]
    return label


def equal(expected, actual):
    if expected is None or actual is None:
        return expected is actual
    if isinstance(expected, (Decimal, int)):
        return expected == actual
    if isinstance(expected, float):
        return isinstance(actual, (Decimal, int, float)) and math.isclose(
            expected, float(actual), rel_tol=1e-10, abs_tol=1e-11
        )
    return expected == actual


def reconcile(connection, dax_result):
    if dax_result.keys() != QUERIES.keys():
        raise ValueError("O JSON precisa conter os resultados das sete consultas DAX versionadas.")
    differences = []
    by_query = {}
    for query, (reference, keys) in QUERIES.items():
        sql = reference(connection)
        dax = [{dax_column(col): value for col, value in item.items()} for item in dax_result[query]]
        if keys:
            def index(items):
                result = {tuple(item[key] for key in keys): item for item in items}
                if len(result) != len(items):
                    raise ValueError(f"{query} tem chaves duplicadas.")
                return result
            indexed_sql, indexed_dax = index(sql), index(dax)
        else:
            indexed_sql, indexed_dax = dict(enumerate(sql)), dict(enumerate(dax))
        if indexed_sql.keys() != indexed_dax.keys():
            differences.append((query, "chaves", sorted(indexed_sql.keys() - indexed_dax.keys()),
                                sorted(indexed_dax.keys() - indexed_sql.keys())))
        compared = 0
        for key in indexed_sql.keys() & indexed_dax.keys():
            expected, actual = indexed_sql[key], indexed_dax[key]
            if expected.keys() != actual.keys():
                differences.append((query, key, sorted(expected.keys() - actual.keys()),
                                    sorted(actual.keys() - expected.keys())))
            for name in expected.keys() & actual.keys():
                if name not in keys:
                    compared += 1
                    if not equal(expected[name], actual[name]):
                        differences.append((query, key, name, expected[name], actual[name]))
        by_query[query] = (len(sql), compared)
    return by_query, differences


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("resultados_dax", type=Path, help="JSON com o nome de cada consulta e seu vetor de linhas do MCP.")
    args = parser.parse_args()
    dax_result = json.loads(args.resultados_dax.read_text(encoding="utf-8"), parse_float=Decimal)
    with duckdb.connect(":memory:") as connection:
        load_model(connection, MODEL_DIR)
        create_analytics(connection)
        assert all(passed is True for _, passed in connection.execute("SELECT * FROM kpi_validation").fetchall())
        summary, differences = reconcile(connection, dax_result)
    for query, (row_count, comparisons) in summary.items():
        print(f"{query} — {row_count} linhas, {comparisons} comparações")
    if differences:
        for diff in differences[:25]:
            print(*diff, sep=" | ")
        parser.exit(1, f"{len(differences)} divergências encontradas.\n")
    print(f"{sum(comparisons for _, comparisons in summary.values())} comparações aprovadas e 13 verificações SQL.")


if __name__ == "__main__":
    main()
