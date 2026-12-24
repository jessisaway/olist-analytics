"""Gera os visuais nativos da Visão Executiva no projeto PBIR."""

from hashlib import sha256
import json
from pathlib import Path
import re
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
PROJECT = ROOT / "powerbi"
REPORT = PROJECT / "Olist Analytics.Report"
MODEL = PROJECT / "Olist Analytics.SemanticModel"
ASSETS = ROOT / "docs/figma/assets"
THEME = ROOT / "docs/figma/olist_theme.json"
VISUAL_SCHEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition/visualContainer/2.16.0/schema.json"

INK = "#201D2B"
MUTED = "#6B677C"
WHITE = "#FFFFFF"
BORDER = "#E7E4EF"
VIOLET = "#6950DB"
SIDEBAR = "#4C3AC7"
TEAL = "#087D77"
AMBER = "#C78D3B"
FONT = "Segoe UI"


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


def visual_id(key):
    return sha256(f"olist/visao-executiva/{key}".encode()).hexdigest()[:20]


def expression(value):
    if isinstance(value, bool):
        serialized = "true" if value else "false"
    elif isinstance(value, int):
        serialized = f"{value}L"
    elif isinstance(value, float):
        serialized = f"{value}D"
    else:
        serialized = "'" + value.replace("'", "''") + "'"
    return {"Literal": {"Value": serialized}}


def color(hex_code):
    return {"solid": {"color": {"expr": expression(hex_code)}}}


def properties(**items):
    return {key: (value if isinstance(value, dict) else {"expr": expression(value)})
            for key, value in items.items()}


def option(**items):
    return [{"properties": properties(**items)}]


def field(table, prop, *, measure=False, alias=None):
    source = {"Source": alias} if alias else {"Entity": table}
    return {"Measure" if measure else "Column": {
        "Expression": {"SourceRef": source}, "Property": prop
    }}


def projection(table, prop, *, measure=False, active=False, name=None):
    item = {
        "field": field(table, prop, measure=measure),
        "queryRef": f"{table}.{prop}",
        "nativeQueryRef": name or prop,
    }
    if active:
        item["active"] = True
    return item


def container(title, tooltip=False):
    return {
        "title": option(show=False, text=title),
        "background": option(show=False),
        "border": option(show=False),
        "dropShadow": option(show=False),
        "padding": option(top=0.0, bottom=0.0, left=0.0, right=0.0),
        "visualHeader": option(show=False),
        "visualTooltip": option(show=tooltip),
        "general": option(keepLayerOrder=True),
    }


def historical_filter():
    table, prop = "dim_date", "purchase_coverage"
    included = ["baixa_cobertura_observada", "na_janela_observada"]
    return {"filters": [{
        "name": "ComprasHistoricas",
        "field": field(table, prop),
        "type": "Categorical",
        "filter": {
            "Version": 2,
            "From": [{"Name": "d", "Entity": table, "Type": 0}],
            "Where": [{"Condition": {"In": {
                "Expressions": [field(table, prop, alias="d")],
                "Values": [[expression(value)] for value in included],
            }}}],
        },
        "howCreated": "User",
        "isHiddenInViewMode": True,
        "isLockedInViewMode": True,
    }]}


def highest_rank(table, name):
    def compare(kind, value):
        return {"Comparison": {"ComparisonKind": kind,
            "Left": field(table, name, measure=True, alias="m"), "Right": expression(value)}}

    return {"filters": [{
        "name": "CincoPrimeirasPosicoes",
        "field": field(table, name, measure=True),
        "type": "Advanced",
        "filter": {
            "Version": 2,
            "From": [{"Name": "m", "Entity": table, "Type": 0}],
            "Where": [{"Condition": {"And": {"Left": compare(1, 0), "Right": compare(4, 5.5)}}}],
        },
        "howCreated": "User",
        "isHiddenInViewMode": True,
        "isLockedInViewMode": True,
    }]}


class ExecutivePage:
    def __init__(self):
        self.visuals = {}
        self.images = set()
        self.measures = {}
        for path in (MODEL / "definition/tables").glob("*.tmdl"):
            for line in path.read_text(encoding="utf-8-sig").splitlines():
                match = re.match(r"\tmeasure '((?:''|[^'])+)'\s*=", line)
                if match:
                    self.measures[match[1].replace("''", "'")] = path.stem

    def add(self, key, kind, rect, *, layer, objects=None, chrome=None, roles=None, sort=None, filters=None):
        x, y, width, height = rect
        if not (0 <= x < x + width <= 1440 and 0 <= y < y + height <= 810):
            raise ValueError(f"Visual fora do canvas: {key}")
        name = visual_id(key)
        if name in self.visuals:
            raise ValueError(f"Identificador repetido: {key}")
        z = layer * 10000 + len(self.visuals) * 100
        visual = {"visualType": kind, "drillFilterOtherVisuals": True}
        if objects:
            visual["objects"] = objects
        if chrome:
            visual["visualContainerObjects"] = chrome
        if roles is not None:
            visual["query"] = {"queryState": {role: {"projections": cols} for role, cols in roles.items()}}
            if sort:
                visual["query"]["sortDefinition"] = {
                    "sort": [{"field": sort[0], "direction": sort[1]}], "isDefaultSort": False
                }
        data = {
            "$schema": VISUAL_SCHEMA, "name": name,
            "position": {"x": x, "y": y, "z": z, "width": width, "height": height, "tabOrder": z},
            "visual": visual,
        }
        if filters:
            data["filterConfig"] = filters
        self.visuals[name] = data
        return name

    def measure(self, name, label=None):
        return projection(self.measures[name], name, measure=True, name=label)

    def surface(self, key, rect, fill=WHITE, *, border=None, radius=12, layer=1):
        chrome = container(key)
        chrome["background"] = option(show=True, color=color(fill), transparency=0)
        chrome["border"] = option(show=True, color=color(border or fill), radius=radius)
        self.add(key, "shape", rect, layer=layer, chrome=chrome, objects={
            "shape": option(tileShape="rectangle"),
            "fill": option(show=False), "outline": option(show=False),
        })

    def text(self, key, value, rect, *, px=14, shade=INK, bold=False, align="left", layer=3):
        style = {"fontFamily": FONT, "fontSize": f"{px * 0.75:g}pt", "color": shade}
        if bold:
            style["fontWeight"] = "bold"
        paragraph = {"horizontalTextAlignment": align,
                     "textRuns": [{"value": value, "textStyle": style}]}
        self.add(key, "textbox", rect, layer=layer, chrome=container(key), objects={
            "general": [{"properties": {"paragraphs": [paragraph]}}]
        })

    def image(self, key, file, rect, *, layer=3):
        self.images.add(file)
        image = {
            "name": {"expr": expression(file)},
            "url": {"expr": {"ResourcePackageItem": {
                "PackageName": "RegisteredResources", "PackageType": 1, "ItemName": file
            }}},
            "scaling": {"expr": expression("Normal")},
        }
        self.add(key, "image", rect, layer=layer, chrome=container(key), objects={
            "image": [{"properties": {"sourceFile": {"image": image}}}]
        })

    def card(self, key, measure, rect, *, px=32, shade=INK, units=1, precision=0):
        return self.add(key, "card", rect, layer=3, roles={"Values": [self.measure(measure)]},
            chrome=container(measure, tooltip=True), objects={
                "labels": option(color=color(shade), fontFamily=FONT, fontSize=px * 0.75,
                                 bold=True, alignment="left", horizontalAlignment="left",
                                 labelDisplayUnits=units, labelPrecision=precision),
                "categoryLabels": option(show=False), "wordWrap": option(show=False),
            })

    def dropdown(self, key, title, table, prop, rect, *, historic=False):
        column = projection(table, prop, active=True, name=title)
        chrome = container(title)
        chrome["padding"] = option(top=0.0, bottom=0.0, left=0.0, right=0.0)
        return self.add(key, "slicer", rect, layer=4, chrome=chrome, roles={"Values": [column]},
            sort=(column["field"], "Ascending"), filters=historical_filter() if historic else None,
            objects={
                "data": option(mode="Dropdown"),
                "header": option(show=False),
                "items": option(fontColor=color(INK), fontFamily=FONT, textSize=10.0,
                                background=color(WHITE)),
                "selection": option(singleSelect=False, multiSelectWithCtrl=False, selectAllCheckboxEnabled=True),
            })

    def series(self, key, kind, rect, *, category=None, measures, tooltip=(), series=None,
               objects=None, sort=None, filters=None):
        values = [self.measure(name) for name in measures]
        roles = {"Y": values}
        if category:
            table, prop, complete = category
            x = projection(table, prop, active=True)
            roles["Category"] = [x]
        if series:
            roles["Series"] = [projection(*series, active=True)]
        if tooltip:
            roles["Tooltips"] = [self.measure(name) for name in tooltip]
        chrome = container(key, tooltip=True)
        chrome["padding"] = option(top=0.0, bottom=0.0, left=0.0, right=0.0)
        name = self.add(key, kind, rect, layer=3, roles=roles, objects=objects,
                        sort=sort, filters=filters, chrome=chrome)
        if category and complete:
            self.visuals[name]["visual"]["query"]["queryState"]["Category"]["showAll"] = True
        return name

    def save(self, page_filter, interactions):
        definition = REPORT / "definition"
        pages = read(definition / "pages/pages.json")
        page_id, = pages["pageOrder"]
        page_root = definition / "pages" / page_id
        page_path = page_root / "page.json"
        page = read(page_path)
        page.update(displayName="Visão Executiva", width=1440, height=810,
                    filterConfig=page_filter, visualInteractions=interactions)
        write(page_path, page)
        for key, visual in self.visuals.items():
            write(page_root / "visuals" / key / "visual.json", visual)

        report_path = definition / "report.json"
        report = read(report_path)
        resources = next(p for p in report["resourcePackages"] if p["name"] == "RegisteredResources")
        resource_files = REPORT / "StaticResources/RegisteredResources"
        registered = {item["name"] for item in resources["items"]}
        for file in sorted(self.images):
            if file not in registered:
                resources["items"].append({"name": file, "path": file, "type": "Image"})
            copyfile(ASSETS / file, resource_files / file)
        write(report_path, report)
        theme = read(THEME)
        for text_class in theme["textClasses"].values():
            text_class["fontFace"] = FONT
        write(resource_files / report["themeCollection"]["customTheme"]["name"], theme)


def header(page):
    page.surface("menu-compacto", (0, 0, 72, 810), SIDEBAR, radius=20, layer=2)
    page.image("marca-olist", "simbolo.svg", (16, 23, 40, 40), layer=5)
    page.surface("fundo-expandir", (16, 82, 40, 36), "#5B48CB", radius=8, layer=4)
    page.image("expandir-menu", "expandir.svg", (24, 88, 24, 24), layer=5)
    page.surface("item-executiva-ativo", (12, 134, 48, 42), "#6C5DD1", radius=10, layer=4)
    for key, y in (("executiva", 143), ("produtos", 197), ("logistica", 249)):
        page.image("navegacao-" + key, "nav-" + key + ".svg", (24, y, 24, 24), layer=5)
    page.text("rodape-menu", "BI", (14, 766, 44, 24), shade=WHITE, px=13, bold=True, align="center", layer=5)

    page.text("titulo-pagina", "Visão Executiva", (96, 20, 650, 43), px=32, bold=True)
    page.text("subtitulo-pagina", "Acompanhe o desempenho comercial do e-commerce brasileiro.",
              (96, 63, 760, 24), px=15, shade=MUTED)
    page.text("contexto-historico", "Fotografia histórica · dados de compra",
              (1016, 30, 400, 21), px=13, shade=MUTED, align="right")
    page.text("contexto-segmentacoes", "Compra e UF do cadastro · comparativo fixo",
              (984, 101, 432, 24), px=13, shade=MUTED, align="right")

    page.surface("fundo-controle-periodo", (96, 92, 278, 40), "#F1EDFF", border="#B5A8F0", radius=8)
    page.image("icone-periodo", "periodo.svg", (105, 100, 24, 24), layer=5)
    page.text("rotulo-periodo", "Período", (133, 100, 88, 24), px=14)
    period = page.dropdown("segmentacao-periodo", "Mês de compra", "dim_date", "year_month_label",
                           (220, 96, 145, 32), historic=True)

    page.surface("fundo-controle-uf", (390, 92, 180, 40), border=BORDER, radius=8)
    page.image("icone-uf", "uf.svg", (399, 100, 24, 24), layer=5)
    page.text("rotulo-uf", "UF", (428, 100, 38, 24), px=14)
    state = page.dropdown("segmentacao-uf", "UF do cadastro", "dim_customer", "customer_state",
                          (467, 96, 94, 32))
    page.surface("controle-filtros", (586, 92, 128, 40), border=BORDER, radius=8)
    page.image("icone-filtros", "filtros.svg", (597, 100, 24, 24), layer=5)
    page.text("rotulo-filtros", "Filtros", (628, 100, 78, 24), px=14, bold=True)
    page.surface("controle-limpar", (730, 92, 120, 40), "#EFEDF5", radius=8)
    page.image("icone-limpar", "fechar.svg", (740, 100, 24, 24), layer=5)
    page.text("rotulo-limpar", "Limpar", (770, 100, 76, 24), px=14, shade=MUTED)
    return [period, state]


def kpis(page):
    cards = [
        ("ve01", 96, "Valor vendido dos produtos", "Valor vendido dos produtos",
         "Pedidos entregues · histórico", "valor-principal.svg", 1000000, 2),
        ("ve02", 430, "Pedidos realizados", "Pedidos realizados", "Todos os status · histórico", "pedidos.svg", 1, 0),
        ("ve03", 764, "Pedidos entregues", "Pedidos entregues", "Status entregue · histórico", "entregues.svg", 1, 0),
        ("ve04", 1098, "Ticket médio de produtos", "Ticket médio de produtos",
         "Pedidos entregues com preço", "valor.svg", 1, 2),
    ]
    data = []
    for key, x, title, measure, context, icon, units, precision in cards:
        primary = key == "ve01"
        if primary:
            page.image(key + "-gradiente", "fundo-kpi.svg", (x, 148, 318, 128), layer=1)
        else:
            page.surface(key + "-fundo", (x, 148, 318, 128), border=BORDER)
        shade = WHITE if primary else INK
        page.text(key + "-rotulo", title, (x + 15, 166, 246, 24), px=15, shade=shade, bold=True)
        page.surface(key + "-fundo-icone", (x + 268, 164, 36, 36),
                     "#6751D6" if primary else "#F1EDFF", radius=10, layer=2)
        page.image(key + "-icone", icon, (x + 274, 170, 24, 24), layer=5)
        data.append(page.card(key, measure, (x + 12, 191, 243 if primary else (255 if key == "ve04" else 159), 56),
                              px=34, shade=shade, units=units, precision=precision))
        page.text(key + "-contexto", context, (x + 15, 247, 286, 22),
                  px=13, shade="#F4F0FF" if primary else MUTED)
    return data


def panel(page, key, title, subtitle, rect):
    x, y, width, height = rect
    page.surface(key + "-fundo", rect, border=BORDER)
    page.text(key + "-titulo", title, (x + 15, y + 11, width - 30, 27), px=18, bold=True)
    page.text(key + "-subtitulo", subtitle, (x + 15, y + 39, width - 30, 22), px=13, shade=MUTED)


def common_axes():
    return {
        "categoryAxis": option(show=True, showAxisTitle=False, labelColor=color(MUTED),
                               fontFamily=FONT, fontSize=9.0, innerPadding=30),
        "valueAxis": option(show=True, showAxisTitle=False, labelColor=color(MUTED), fontFamily=FONT,
                            fontSize=9.0, start=0.0, gridlineShow=True,
                            gridlineColor=color(BORDER), gridlineStyle="solid"),
        "legend": option(show=False),
        "labels": option(show=False),
        "general": option(responsive=False),
    }


def coverage_color(category, shade):
    left = field("dim_date", "purchase_coverage")
    selector = {"data": [{"scopeId": {"Comparison": {
        "ComparisonKind": 0, "Left": left, "Right": expression(category)
    }}}]}
    return {"selector": selector, "properties": properties(fill=color(shade))}


def monthly(page):
    panel(page, "ve05", "Evolução mensal do valor vendido",
          "Produtos de pedidos entregues · R$ mil", (96, 292, 875, 248))
    axes = common_axes()
    axes["valueAxis"][0]["properties"].update(properties(labelDisplayUnits=1000, labelPrecision=0))
    axes["categoryAxis"][0]["properties"].update(properties(labelDensity=65))
    axes["dataPoint"] = [
        coverage_color("baixa_cobertura_observada", AMBER),
        coverage_color("na_janela_observada", VIOLET),
    ]
    visual = page.series("ve05", "columnChart", (113, 355, 840, 148),
        category=("dim_date", "year_month_label", True),
        measures=["Valor vendido dos produtos"], series=("dim_date", "purchase_coverage"),
        tooltip=("Pedidos realizados", "Pedidos entregues", "Ticket médio de produtos",
                 "Variação mensal do valor vendido"),
        objects=axes, sort=(field("dim_date", "year_month_label"), "Ascending"))
    page.surface("amostra-cobertura", (113, 516, 13, 13), AMBER, radius=3, layer=2)
    page.text("nota-cobertura", "Baixa cobertura nas pontas da série · lacuna indica valor ausente",
              (132, 509, 805, 22), px=13, shade=MUTED)
    return visual

def growth(page):
    panel(page, "ve06", "Crescimento comercial",
          "Jan–ago/2018 × jan–ago/2017 · histórico fixo", (987, 292, 429, 248))
    data = [
        page.card("ve06-crescimento", "Crescimento comparável do valor",
                  (1001, 349, 195, 52), px=30, shade=VIOLET, precision=2),
        page.card("ve06-volume", "Crescimento comparável do volume",
                  (1002, 399, 151, 37), px=19, precision=2),
        page.card("ve06-ticket", "Crescimento comparável do ticket",
                  (1213, 399, 130, 37), px=19, precision=2),
    ]
    page.text("ve06-rotulo-crescimento", "Valor vendido", (1209, 368, 164, 21), px=14, shade=MUTED)
    page.text("ve06-rotulo-volume", "Pedidos entregues", (1004, 434, 196, 19), px=13, shade=MUTED)
    page.text("ve06-rotulo-ticket", "Ticket médio", (1216, 434, 184, 19), px=13, shade=MUTED)
    page.text("ve06-rotulo-efeitos", "Composição da variação de valor", (1004, 455, 372, 19),
              px=13, shade=MUTED)
    shares = ["Participação do volume no crescimento", "Participação do ticket no crescimento"]
    config = {
        "categoryAxis": option(show=False), "valueAxis": option(show=False, gridlineShow=False),
        "legend": option(show=False), "labels": option(show=False),
        "general": option(responsive=False),
        "dataPoint": [
            {"selector": {"metadata": f"{page.measures[name]}.{name}"},
             "properties": properties(fill=color(shade))}
            for name, shade in zip(shares, (VIOLET, TEAL), strict=True)
        ],
    }
    data.append(page.series("ve06-efeitos", "hundredPercentStackedBarChart",
                (1004, 473, 396, 25), measures=shares,
                tooltip=("Efeito volume no valor vendido", "Efeito ticket no valor vendido"),
                objects=config))
    page.text("ve06-legenda-volume", "Volume", (1004, 495, 65, 17), px=12)
    page.text("ve06-legenda-ticket", "Ticket", (1216, 495, 57, 17), px=12)
    data.append(page.card("ve06-participacao-volume", shares[0], (1060, 488, 95, 31), px=13, precision=2))
    data.append(page.card("ve06-participacao-ticket", shares[1], (1268, 488, 82, 31), px=13, precision=2))
    page.text("ve06-nota", "Decomposição aritmética da variação.", (1004, 517, 396, 19),
              px=12, shade=MUTED)
    return data


def rankings(page):
    result = []
    for key, x, title, subtitle, table, column, rank, tooltip in [
        ("ve07", 96, "Categorias por valor vendido", "Itens de pedidos entregues · R$",
         "dim_product", "category_label_pt", "Posição da categoria por valor",
         ("Pedidos com categoria", "Participação no valor vendido", "Concentração acumulada")),
        ("ve08", 764, "UFs por valor vendido", "UF do cadastro · pedidos entregues · R$",
         "dim_customer", "customer_state", "Posição da UF por valor",
         ("Pedidos entregues", "Ticket médio de produtos", "Participação da UF no valor vendido")),
    ]:
        panel(page, key, title, subtitle, (x, 556, 652, 230))
        axes = common_axes()
        axes["categoryAxis"][0]["properties"].update(properties(
            labelColor=color(INK), fontSize=10.0, maxMarginFactor=35, innerPadding=43
        ))
        axes["valueAxis"] = option(show=False, gridlineShow=False, start=0.0)
        axes["labels"] = option(show=True, color=color(INK), fontFamily=FONT, fontSize=9.75,
                                labelDisplayUnits=1, labelPrecision=2, labelPosition="OutsideEnd",
                                labelOverflow=True)
        axes["dataPoint"] = option(fill=color(VIOLET))
        value = page.measure("Valor vendido dos produtos")
        result.append(page.series(key, "barChart", (x + 15, 616, 618, 159),
            category=(table, column, False), measures=["Valor vendido dos produtos"],
            tooltip=(*tooltip, rank), objects=axes, sort=(value["field"], "Descending"),
            filters=highest_rank(page.measures[rank], rank)))
    page.text("ve07-legenda-top", "Top 5", (585, 568, 74, 20), px=13, shade=VIOLET, bold=True, align="right")
    result.append(page.card("ve07-concentracao", "Participação das 5 maiores categorias",
                            (650, 563, 88, 31), px=14, shade=VIOLET, precision=2))
    return result


def main():
    page = ExecutivePage()
    slicers = header(page)
    cards = kpis(page)
    evolution = monthly(page)
    fixed = growth(page)
    rank_visuals = rankings(page)

    # Os gráficos ficam isolados. Os dois controles operam sobre toda a página,
    # com exceção do comparativo que usa a janela histórica fixa.
    chart_sources = [evolution, *rank_visuals[:2]]
    data_visuals = [*cards, evolution, *fixed, *rank_visuals]
    disabled = [
        {"source": source, "target": target, "type": "NoFilter"}
        for source in chart_sources
        for target in [*slicers, *data_visuals]
        if source != target
    ]
    disabled.extend(
        {"source": source, "target": target, "type": "NoFilter"}
        for source in slicers for target in fixed
    )
    page.save(historical_filter(), disabled)


if __name__ == "__main__":
    main()
