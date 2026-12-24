"""Gera Logística e Satisfação com os componentes PBIR do relatório."""

import gerar_visao_executiva as executive
from gerar_produtos_clientes import ProductsPage, bars


GREEN = "#16734C"
RED = "#B02F45"
VIOLET = executive.VIOLET
MUTED = executive.MUTED
INK = executive.INK
WHITE = executive.WHITE
FONT = executive.FONT
option = executive.option
color = executive.color


class LogisticsPage(ProductsPage):
    page_id = executive.visual_id("pagina-logistica-satisfacao")
    page_name = "Logística e Satisfação"
    key_prefix = "logistica-satisfacao"
    subtitle = "Acompanhe a pontualidade das entregas e a experiência dos clientes."
    filter_context = "Compra e UF do cadastro · entregas e avaliações"
    active_y = 240


def kpis(page):
    specs = [
        ("ls01", 96, "Prazo médio de entrega", "Dias corridos · entregas classificáveis", "prazo.svg", WHITE, "#6751D6"),
        ("ls02", 430, "Taxa de atraso", "Após o dia previsto · classificáveis", "atraso.svg", RED, "#FCECEF"),
        ("ls03", 764, "Nota média por avaliação", "Escala de 1 a 5 · respostas válidas", "nota.svg", INK, "#F1EDFF"),
        ("ls04", 1098, "Entregas no prazo", "Até o dia previsto · classificáveis", "pontualidade.svg", GREEN, "#E9F7EE"),
    ]
    targets = []
    for key, x, measure, note, icon, ink, background in specs:
        primary = key == "ls01"
        rect = (x, 148, 318, 128)
        if primary:
            page.image(key + "-gradiente", "fundo-kpi.svg", rect, layer=1)
        else:
            page.surface(key + "-fundo", rect, border=executive.BORDER)
        page.text(key + "-titulo", measure, (x + 15, 166, 247, 24),
                  px=15, shade=WHITE if primary else INK, bold=True)
        page.surface(key + "-fundo-icone", (x + 268, 164, 36, 36), background, radius=10, layer=2)
        page.image(key + "-icone", icon, (x + 274, 170, 24, 24), layer=5)
        targets.append(page.card(key, measure, (x + 12, 191, 169, 56), px=34, shade=ink, precision=2))
        if primary:
            page.text("ls01-unidade", "dias", (x + 169, 206, 76, 28), px=16, shade=WHITE)
        page.text(key + "-contexto", note, (x + 15, 247, 292, 22), px=13,
                  shade="#F4F0FF" if primary else MUTED)
    return targets


def label_color(table, column, value, shade):
    return {"selector": {"data": [{"scopeId": {"Comparison": {
        "ComparisonKind": 0, "Left": executive.field(table, column),
        "Right": executive.expression(value),
    }}}]}, "properties": executive.properties(fill=color(shade))}


def column_options(precision, upper=None):
    axes = executive.common_axes()
    axes["labels"] = option(show=True, color=color(INK), fontFamily=FONT, fontSize=9.75,
                            labelDisplayUnits=1, labelPrecision=precision, labelPosition="OutsideEnd")
    axes["valueAxis"][0]["properties"].update(executive.properties(labelDisplayUnits=1))
    if upper is not None:
        axes["valueAxis"][0]["properties"].update(executive.properties(end=upper))
    return axes


def negative_reviews(page):
    executive.panel(page, "ls05", "Avaliações negativas por atraso",
                    "Notas 1 e 2 · respostas válidas em entregas classificáveis", (96, 292, 875, 248))
    table, label = "Faixa de atraso", "rótulo"
    groups = ["No prazo ou antes", "1 a 3 dias", "4 a 7 dias", "8 a 14 dias", "15 ou mais dias"]
    axes = column_options(2, 1.0)
    axes["dataPoint"] = [label_color(table, label, group, GREEN if not i else RED)
                         for i, group in enumerate(groups)]
    chart = page.series("ls05", "columnChart", (111, 353, 841, 151),
        category=(table, label, False), measures=["Avaliações negativas por faixa de atraso"],
        tooltip=("Entregas por faixa de atraso", "Respostas por faixa de atraso", "Nota média por faixa de atraso"),
        sort=(executive.field(table, label), "Ascending"), objects=axes)
    for x, key, title, shade in [(112, "no-prazo", "No prazo ou antes", GREEN), (279, "atraso", "Entregas atrasadas", RED)]:
        page.surface("ls05-legenda-" + key, (x, 516, 13, 13), shade, radius=2, layer=2)
        page.text("ls05-texto-" + key, title, (x + 19, 510, 150, 23), px=13, shade=MUTED)
    return chart


def comparison(page):
    executive.panel(page, "ls06", "Pontualidade e satisfação",
                    "Avaliações negativas · comparação observacional", (987, 292, 429, 248))
    targets = []
    for key, x, suffix, title, shade in (
        ("no-prazo", 1004, "no prazo", "No prazo ou antes", GREEN),
        ("atrasadas", 1206, "em atrasadas", "Entregas atrasadas", RED),
    ):
        page.text("ls06-grupo-" + key, title, (x, 352, 192, 20), px=14, shade=shade, bold=True)
        targets.append(page.card("ls06-negativas-" + key, "Avaliações negativas · " + suffix,
                                 (x, 370, 142, 43), px=27, shade=shade, precision=2))
        for metric, label, y, precision in [
            ("Nota média", "Nota média", 411, 2), ("Respostas", "Respostas válidas", 435, 0),
        ]:
            page.text(f"ls06-{metric}-{key}", label, (x, y, 117, 22), px=13, shade=MUTED)
            targets.append(page.card(f"ls06-valor-{metric}-{key}", metric + " · " + suffix,
                                     (x + 111, y - 4, 74, 30), px=14, precision=precision))
    page.text("ls06-diferenca-label", "Diferença", (1004, 478, 90, 22), px=13, bold=True)
    page.text("ls06-razao-label", "Razão", (1206, 478, 65, 22), px=13, bold=True)
    targets.extend([
        page.card("ls06-diferenca", "Diferença de avaliações negativas", (1082, 471, 115, 37), px=17, precision=2),
        page.card("ls06-razao", "Razão de avaliações negativas", (1260, 471, 107, 37), px=17, precision=2),
    ])
    page.text("ls06-nota", "A associação observada não estabelece causalidade.",
              (1004, 514, 395, 20), px=12, shade=MUTED)
    return targets


def priority_regions(page):
    executive.panel(page, "ls07", "UFs prioritárias",
                    "AL, MA, RJ e SP · destaque a partir de 100 entregas classificáveis", (96, 556, 652, 230))
    table, col = "dim_customer", "customer_state"
    filters = {"filters": [{
        "name": "UFsPrioritarias", "field": executive.field(table, col), "type": "Categorical",
        "filter": {"Version": 2, "From": [{"Name": "u", "Entity": table, "Type": 0}],
                   "Where": [{"Condition": {"In": {
                       "Expressions": [executive.field(table, col, alias="u")],
                       "Values": [[executive.expression(uf)] for uf in ("AL", "MA", "RJ", "SP")],
                   }}}]},
        "howCreated": "User", "isHiddenInViewMode": True, "isLockedInViewMode": True,
    }]}
    metric = "Entregas classificáveis"
    fact = page.measures[metric]
    qualified = {"filters": [*filters["filters"], {
        "name": "VolumeDeDestaque", "field": executive.field(fact, metric, measure=True), "type": "Advanced",
        "filter": {"Version": 2, "From": [{"Name": "m", "Entity": fact, "Type": 0}],
                   "Where": [{"Condition": {"Comparison": {
                       "ComparisonKind": 2, "Left": executive.field(fact, metric, measure=True, alias="m"),
                       "Right": executive.expression(100),
                   }}}]},
        "howCreated": "User", "isHiddenInViewMode": True, "isLockedInViewMode": True,
    }]}
    rate = "Taxa de atraso"
    sort = (page.measure(rate)["field"], "Descending")
    axes = bars(2)
    axes["dataPoint"] = option(fill=color(RED))
    chart = page.series("ls07-atraso", "barChart", (110, 620, 271, 148),
        category=(table, col, False), measures=[rate],
        tooltip=("Quantidade de entregas atrasadas", metric, "Participação da UF no valor vendido"),
        objects=axes, sort=sort, filters=qualified)
    columns = [executive.projection(table, col), page.measure(rate), page.measure("Quantidade de entregas atrasadas"),
               page.measure(metric), page.measure("Participação da UF no valor vendido")]
    for column, label in zip(columns, ("UF", "Taxa", "Atrasos", "Elegíveis", "% do valor"), strict=True):
        column["displayName"] = label
    matrix = page.add("ls07-tabela", "tableEx", (388, 615, 348, 153), layer=3,
        roles={"Values": columns}, sort=sort, filters=filters, chrome=executive.container("UFs prioritárias"),
        objects={"grid": option(rowPadding=2), "total": option(totals=False),
                 "columnHeaders": option(fontFamily=FONT, fontSize=8.5, fontColor=color(MUTED)),
                 "values": option(fontFamily=FONT, fontSize=9.0, fontColorPrimary=color(INK))})
    return chart, matrix


def delivery_distribution(page):
    executive.panel(page, "ls08", "Distribuição dos prazos",
                    "Dias corridos da compra à entrega · pedidos classificáveis", (764, 556, 652, 230))
    table, label = "Faixa de prazo", "rótulo"
    axes = column_options(0)
    axes["dataPoint"] = option(fill=color(VIOLET))
    chart = page.series("ls08", "columnChart", (779, 620, 620, 150),
        category=(table, label, False), measures=["Entregas por faixa de prazo"],
        tooltip=("Entregas classificáveis", "Prazo mediano", "Prazo P95"),
        sort=(executive.field(table, label), "Ascending"), objects=axes)
    page.text("ls08-rotulo-mediana", "Mediana", (1155, 571, 74, 20), px=13, shade=MUTED)
    page.text("ls08-rotulo-percentil", "P95", (1282, 571, 54, 20), px=13, shade=MUTED)
    median = page.card("ls08-mediana", "Prazo mediano", (1222, 565, 55, 32), px=17)
    p95 = page.card("ls08-p95", "Prazo P95", (1329, 565, 65, 32), px=17)
    return chart, median, p95


def main():
    page = LogisticsPage()
    slicers = page.header()
    cards = kpis(page)
    negative = negative_reviews(page)
    comparison_visuals = comparison(page)
    regions = priority_regions(page)
    distribution = delivery_distribution(page)
    page.save(slicers, (*cards, negative, *comparison_visuals, *regions, *distribution),
              (negative, *regions, distribution[0]))


if __name__ == "__main__":
    main()
