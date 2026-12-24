"""Prepara uma cópia local do plugin com os agregados aprovados dos dashboards."""

import json
import sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

PROJECT_DIR = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(PROJECT_DIR))

from src.analytics.run_analytics import run_analytics

PLUGIN_DIR = Path(__file__).resolve().parent
OUTPUT_DIR = PROJECT_DIR / ".tools" / "figma-dashboard"
CATEGORY_LABELS = {
    "beleza saude": "Beleza e saúde",
    "relogios presentes": "Relógios e presentes",
    "cama mesa banho": "Cama, mesa e banho",
    "esporte lazer": "Esporte e lazer",
    "informatica acessorios": "Informática e acessórios",
    "moveis decoracao": "Móveis e decoração",
}


def records(results, name):
    columns, rows = results[name]
    return [dict(zip(columns, row)) for row in rows]


def cents(value):
    """Converte somas decimais e formata razões monetárias na precisão de exibição."""
    if value is None:
        return None
    return int((Decimal(str(value)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def require(condition, message):
    if not condition:
        raise ValueError(message)


def build_snapshot(results):
    """Seleciona apenas agregados das cinco consultas utilizadas pelo protótipo."""
    total, = records(results, "executive_totals")
    months = records(results, "monthly_performance")
    growth, = records(results, "comparable_years")
    categories = records(results, "category_performance")
    states = records(results, "state_performance")
    require(all(row["passed"] is True for row in records(results, "kpi_validation")),
            "As verificações analíticas devem passar antes da exportação.")

    total_cents = cents(total["sold_value"])
    require(len(months) == 26 and months[0]["year_month_key"] == 201609
            and months[-1]["year_month_key"] == 201810,
            "A janela histórica precisa corresponder à estrutura aprovada.")
    keys = [row["year_month_key"] for row in months]
    expected = [year * 100 + month for year in (2016, 2017, 2018)
                for month in range(1, 13) if 201609 <= year * 100 + month <= 201810]
    require(keys == expected, "Série mensal fora de ordem ou com meses ausentes.")
    for rows in (months, categories, states):
        require(sum(cents(row["sold_value"]) or 0 for row in rows) == total_cents,
                "Os agregados monetários não conciliam com executive_totals.")
    for column in ("orders_placed", "orders_delivered"):
        require(sum(row[column] for row in months) == total[column]
                and sum(row[column] for row in states) == total[column],
                f"Os agregados de {column} não conciliam.")
    require([row["value_rank"] for row in categories[:5]] == [1, 2, 3, 4, 5]
            and len(states) >= 5
            and all(states[i]["sold_value"] >= states[i + 1]["sold_value"] for i in range(4)),
            "A ordenação dos rankings não corresponde às consultas.")
    require(str(growth["prior_start"]) == "2017-01-01"
            and str(growth["prior_end"]) == "2017-08-01"
            and str(growth["current_start"]) == "2018-01-01"
            and str(growth["current_end"]) == "2018-08-01" and growth["months"] == 8,
            "A janela anual comparável não corresponde à referência aprovada.")
    delta = Decimal(growth["current_value"]) - Decimal(growth["prior_value"])
    require(delta > 0 and growth["volume_effect"] >= 0 and growth["ticket_effect"] >= 0,
            "A decomposição requer uma diferença positiva e efeitos não negativos.")
    require(cents(growth["volume_effect"]) + cents(growth["ticket_effect"]) == cents(delta),
            "A decomposição monetária não concilia com a diferença entre períodos.")

    return {
        "schema": 1,
        "totals": {
            "sold_cents": total_cents,
            "orders_placed": total["orders_placed"],
            "orders_delivered": total["orders_delivered"],
            "priced_orders": total["priced_delivered_orders"],
            "ticket_cents": cents(total["average_ticket"]),
        },
        "months": [{
            "key": row["year_month_key"],
            "label": row["year_month_label"],
            "coverage": row["purchase_coverage"],
            "placed": row["orders_placed"],
            "delivered": row["orders_delivered"],
            "sold_cents": cents(row["sold_value"]),
            "ticket_cents": cents(row["average_ticket"]),
        } for row in months],
        "growth": {
            "prior_start": str(growth["prior_start"]),
            "prior_end": str(growth["prior_end"]),
            "current_start": str(growth["current_start"]),
            "current_end": str(growth["current_end"]),
            "prior_sold_cents": cents(growth["prior_value"]),
            "current_sold_cents": cents(growth["current_value"]),
            "prior_delivered": growth["prior_delivered"],
            "current_delivered": growth["current_delivered"],
            "prior_ticket_cents": cents(growth["prior_ticket"]),
            "current_ticket_cents": cents(growth["current_ticket"]),
            "value_growth": growth["value_growth"],
            "volume_growth": growth["volume_growth"],
            "ticket_growth": growth["ticket_growth"],
            "volume_effect_cents": cents(growth["volume_effect"]),
            "ticket_effect_cents": cents(growth["ticket_effect"]),
            # Participação na diferença aritmética já decomposta pela consulta aprovada.
            "volume_share": float(Decimal(str(growth["volume_effect"])) / delta),
            "ticket_share": float(Decimal(str(growth["ticket_effect"])) / delta),
        },
        "categories": [{
            "label": CATEGORY_LABELS.get(row["category_label_pt"], row["category_label_pt"].capitalize()),
            "sold_cents": cents(row["sold_value"]),
            "share": row["value_share"],
            "cumulative_share": row["cumulative_share"],
        } for row in categories[:5]],
        "states": [{"label": row["customer_state"], "sold_cents": cents(row["sold_value"])}
                   for row in states[:5]],
    }


def build_products_snapshot(results):
    """Seleciona os resultados de produtos e clientes sem registros individuais."""
    total, = records(results, "executive_totals")
    summary, = (row for row in records(results, "customer_summary") if row["population"] == "entregues")
    frequency = records(results, "customer_frequency")
    categories = records(results, "category_performance")
    months = records(results, "monthly_performance")
    require(all(row["passed"] is True for row in records(results, "kpi_validation")),
            "As verificações analíticas devem passar antes da exportação.")
    require(summary["single_purchase"] + summary["recurring_customers"] == summary["unique_customers"]
            and sum(row["customers"] for row in frequency) == summary["unique_customers"]
            and sum(row["customers"] for row in frequency if row["orders_delivered"] >= 2)
            == summary["recurring_customers"],
            "A distribuição de compras não concilia com as identidades elegíveis.")
    require(abs(summary["recurrence_rate"] -
                summary["recurring_customers"] / summary["unique_customers"]) < 1e-12,
            "A taxa de recorrência não corresponde à população aprovada.")
    require(sum(cents(row["sold_value"]) or 0 for row in frequency) == cents(total["sold_value"])
            and sum(row["items_sold"] for row in categories) == total["items_sold"]
            and sum(cents(row["sold_value"]) or 0 for row in categories) == cents(total["sold_value"]),
            "Os agregados de produtos e clientes não conciliam com os totais comerciais.")
    ranked_items = sorted(categories, key=lambda row: row["item_rank"])
    require(len(categories) >= 18 and [row["value_rank"] for row in categories] == list(range(1, len(categories) + 1))
            and [row["item_rank"] for row in ranked_items] == list(range(1, len(categories) + 1)),
            "Os rankings precisam preservar a classificação completa da consulta.")
    top5 = categories[4]["cumulative_share"]
    top18 = categories[17]["cumulative_share"]
    require(0 < top5 <= top18 <= 1 and abs(categories[-1]["cumulative_share"] - 1) < 1e-12,
            "A participação deve considerar todas as categorias do universo.")
    profile = [row for row in frequency if row["orders_delivered"] in (1, 2, 3)]
    require([row["orders_delivered"] for row in profile] == [1, 2, 3]
            and profile[0]["customers"] == summary["single_purchase"],
            "Os grupos de frequência de compra estão incompletos.")
    watches, = (row for row in categories if row["category_label_pt"] == "relogios presentes")

    def category_label(row):
        label = row["category_label_pt"]
        return CATEGORY_LABELS.get(label, label.capitalize())

    return {
        "schema": 1,
        "period": {"start": months[0]["year_month_label"], "end": months[-1]["year_month_label"]},
        "totals": {
            "unique_customers": summary["unique_customers"],
            "items_sold": total["items_sold"],
            "single_purchase": summary["single_purchase"],
            "recurring_customers": summary["recurring_customers"],
            "recurrence_rate": summary["recurrence_rate"],
            "single_share": 1 - summary["recurrence_rate"],
            "purchase_frequency": summary["purchase_frequency"],
            "value_per_customer_cents": cents(summary["value_per_customer"]),
        },
        "categories": [{
            "label": category_label(row),
            "items_sold": row["items_sold"],
            "orders_with_category": row["orders_with_category"],
            "item_rank": row["item_rank"],
            "value_rank": row["value_rank"],
        } for row in ranked_items[:5]],
        "watches": {"label": category_label(watches), "item_rank": watches["item_rank"],
                    "value_rank": watches["value_rank"]},
        "concentration": {
            "groups": len(categories),
            "top5_share": top5,
            "top18_share": top18,
            # Diferenças entre os acumulados da consulta, com denominador integral.
            "middle_share": top18 - top5,
            "remaining_share": 1 - top18,
        },
        "profile": [{"orders": row["orders_delivered"], "customers": row["customers"],
                     "value_per_customer_cents": cents(row["value_per_customer"])} for row in profile],
    }


def build_logistics_snapshot(results):
    """Reúne somente agregados reconciliados de logística e avaliações."""
    delivery, = records(results, "delivery_summary")
    satisfaction, = records(results, "satisfaction_summary")
    total, = records(results, "executive_totals")
    months = records(results, "monthly_performance")
    require(all(row["passed"] is True for row in records(results, "kpi_validation")),
            "As verificações analíticas devem passar antes da exportação.")
    eligible = delivery["eligible_orders"]
    on_time = delivery["early"] + delivery["on_estimated_day"]
    late = delivery["late"]
    require(eligible + delivery["missing_dates"] + delivery["inconsistent_dates"]
            == delivery["delivered_orders"] == total["orders_delivered"]
            and on_time + late == eligible
            and abs(delivery["on_time_rate"] - on_time / eligible) < 1e-12
            and abs(delivery["late_rate"] - late / eligible) < 1e-12,
            "A classificação de entregas não concilia.")
    bands = {row["delay_band"]: row for row in records(results, "satisfaction_by_delay")}
    keys = ("no_prazo_ou_antes", "1_a_3_dias", "4_a_7_dias", "8_a_14_dias", "15_ou_mais_dias")
    require(set(bands) == set(keys) | {"todos_atrasados"}, "Faixas de atraso inesperadas.")
    ordered = [bands[key] for key in keys]
    overdue = bands["todos_atrasados"]
    punctual = ordered[0]
    require(punctual["eligible_orders"] == on_time
            and sum(row["eligible_orders"] for row in ordered[1:]) == overdue["eligible_orders"] == late
            and sum(row["reviews"] for row in ordered[1:]) == overdue["reviews"],
            "As faixas exclusivas não conciliam com a pontualidade.")
    ratings = sorted(records(results, "review_distribution"), key=lambda row: row["review_score"])
    require([row["review_score"] for row in ratings] == [1, 2, 3, 4, 5]
            and sum(row["reviews"] for row in ratings) == satisfaction["reviews"]
            and abs(sum(row["share"] for row in ratings[:2]) - satisfaction["negative_rate"]) < 1e-12
            and abs(sum(row["review_score"] * row["share"] for row in ratings) - satisfaction["avg_score"]) < 1e-12
            and abs(satisfaction["reviewed_orders"] / satisfaction["orders"] - satisfaction["review_coverage"]) < 1e-12,
            "A distribuição de avaliações não concilia.")
    distribution = records(results, "delivery_distribution")
    ranges = [(0, 7), (8, 14), (15, 21), (22, 29), (30, None)]
    grouped = [{"start": start, "end": end,
                "orders": sum(row["orders"] for row in distribution
                              if row["delivery_days"] >= start and (end is None or row["delivery_days"] <= end))}
               for start, end in ranges]
    require(sum(row["orders"] for row in grouped) == sum(row["orders"] for row in distribution) == eligible,
            "A distribuição de prazos não concilia com as entregas classificáveis.")
    operations = {row["customer_state"]: row for row in records(results, "operations_by_state")}
    commercial = {row["customer_state"]: row for row in records(results, "state_performance")}
    require(sum(row["eligible_orders"] for row in operations.values()) == eligible
            and sum(row["late_orders"] for row in operations.values()) == late
            and sum(cents(row["sold_value"]) or 0 for row in commercial.values()) == cents(total["sold_value"]),
            "Os recortes regionais não conciliam.")
    states = []
    for uf in ("AL", "MA", "RJ", "SP"):
        row = operations[uf]
        require(row["sufficient_sample"] and row["eligible_orders"] >= 100
                and abs(row["late_orders"] / row["eligible_orders"] - row["late_rate"]) < 1e-12,
                f"Recorte regional incompatível: {uf}.")
        states.append({"uf": uf, "eligible": row["eligible_orders"], "late": row["late_orders"],
                       "rate": row["late_rate"],
                       "value_share": float(Decimal(commercial[uf]["sold_value"]) / Decimal(total["sold_value"]))})

    def delay_row(row):
        return {"key": row["delay_band"], "eligible": row["eligible_orders"], "reviews": row["reviews"],
                "negative_rate": row["negative_rate"], "avg_score": row["avg_score"]}

    return {
        "schema": 1,
        "period": {"start": months[0]["year_month_label"], "end": months[-1]["year_month_label"]},
        "delivery": {**{key: delivery[key] for key in (
            "delivered_orders", "eligible_orders", "missing_dates", "inconsistent_dates", "early",
            "on_estimated_day", "late", "on_time_rate", "late_rate", "avg_delivery_days", "median_delivery_days",
            "p95_delivery_days", "avg_late_days", "median_late_days")}, "on_time": on_time},
        "satisfaction": {key: satisfaction[key] for key in (
            "reviews", "reviewed_orders", "review_coverage", "avg_score", "negative_rate")},
        "bands": [delay_row(row) for row in ordered],
        "comparison": {"late": delay_row(overdue),
                       "ratio": overdue["negative_rate"] / punctual["negative_rate"],
                       "difference": overdue["negative_rate"] - punctual["negative_rate"]},
        "states": states,
        "regional": {"rj_late_share": operations["RJ"]["late_orders"] / late,
                     "rj_value_share": next(row["value_share"] for row in states if row["uf"] == "RJ")},
        "distribution": grouped,
        "ratings": ratings,
    }


def write_local_plugin(snapshot, output_dir=OUTPUT_DIR, products_snapshot=None, logistics_snapshot=None):
    """Empacota os mesmos comandos com a fotografia agregada, fora do Git."""
    manifest = json.loads((PLUGIN_DIR / "manifest.json").read_text(encoding="utf-8"))
    base = (PLUGIN_DIR / "code.js").read_text(encoding="utf-8")
    executive = (PLUGIN_DIR / "executive.js").read_text(encoding="utf-8")
    products = (PLUGIN_DIR / "products_clients.js").read_text(encoding="utf-8")
    logistics = (PLUGIN_DIR / "logistics_satisfaction.js").read_text(encoding="utf-8")
    prototype = (PLUGIN_DIR / "prototype.js").read_text(encoding="utf-8")
    logistics_data = json.dumps(logistics_snapshot, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
    data = json.dumps(snapshot, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
    product_data = json.dumps(products_snapshot, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
    source = '"use strict";\n// Agregados gerados localmente. Não versionar.\nconst EXECUTIVE_SNAPSHOT = '
    source += data + ";\nconst PRODUCTS_SNAPSHOT = " + product_data + ";\nconst LOGISTICS_SNAPSHOT = " + logistics_data + ";\n\n" + executive + "\n\n" + products + "\n\n" + logistics + "\n\n" + prototype + "\n\n" + base
    output_dir.mkdir(parents=True, exist_ok=True)
    for filename, content in (("code.js", source),
                              ("manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")):
        target = output_dir / filename
        temporary = target.with_suffix(target.suffix + ".tmp")
        temporary.write_text(content, encoding="utf-8", newline="\n")
        temporary.replace(target)
    return output_dir / "manifest.json"


def main():
    results = run_analytics()
    snapshot = build_snapshot(results)
    products = build_products_snapshot(results)
    logistics = build_logistics_snapshot(results)
    manifest = write_local_plugin(snapshot, products_snapshot=products, logistics_snapshot=logistics)
    print(f"Fotografia verificada: {len(snapshot['months'])} meses, "
          f"{len(snapshot['categories'])} categorias e {len(snapshot['states'])} UFs.")
    print(f"Produtos e clientes: {products['totals']['unique_customers']} identidades, "
          f"{products['concentration']['groups']} grupos de categoria e {len(products['profile'])} grupos de compra exibidos.")
    print(f"Logística e satisfação: {logistics['delivery']['eligible_orders']} entregas classificáveis, "
          f"{logistics['satisfaction']['reviews']} respostas válidas.")
    print(f"Importe no Figma Desktop: {manifest}")


if __name__ == "__main__":
    main()
