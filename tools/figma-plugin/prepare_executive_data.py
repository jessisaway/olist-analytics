"""Prepara uma cópia local do plugin com os agregados aprovados da Visão Executiva."""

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


def write_local_plugin(snapshot, output_dir=OUTPUT_DIR):
    """Empacota os mesmos comandos com a fotografia agregada, fora do Git."""
    manifest = json.loads((PLUGIN_DIR / "manifest.json").read_text(encoding="utf-8"))
    base = (PLUGIN_DIR / "code.js").read_text(encoding="utf-8")
    executive = (PLUGIN_DIR / "executive.js").read_text(encoding="utf-8")
    data = json.dumps(snapshot, ensure_ascii=True, allow_nan=False, separators=(",", ":"))
    source = '"use strict";\n// Agregados gerados localmente. Não versionar.\nconst EXECUTIVE_SNAPSHOT = '
    source += data + ";\n\n" + executive + "\n\n" + base
    output_dir.mkdir(parents=True, exist_ok=True)
    for filename, content in (("code.js", source),
                              ("manifest.json", json.dumps(manifest, ensure_ascii=False, indent=2) + "\n")):
        target = output_dir / filename
        temporary = target.with_suffix(target.suffix + ".tmp")
        temporary.write_text(content, encoding="utf-8", newline="\n")
        temporary.replace(target)
    return output_dir / "manifest.json"


def main():
    snapshot = build_snapshot(run_analytics())
    manifest = write_local_plugin(snapshot)
    print(f"Fotografia verificada: {len(snapshot['months'])} meses, "
          f"{len(snapshot['categories'])} categorias e {len(snapshot['states'])} UFs.")
    print(f"Importe no Figma Desktop: {manifest}")


if __name__ == "__main__":
    main()
