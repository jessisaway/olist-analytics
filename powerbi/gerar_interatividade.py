"""Adiciona navegação, filtros sincronizados e tooltips ao relatório PBIR."""

from shutil import copyfile

import gerar_visao_executiva as pbir
from gerar_logistica_satisfacao import LogisticsPage
from gerar_produtos_clientes import ProductsPage


SCHEMA = "https://developer.microsoft.com/json-schemas/fabric/item/report/definition"
DEFINITION = pbir.REPORT / "definition"
PAGES = DEFINITION / "pages"
BOOKMARKS = DEFINITION / "bookmarks"
SIDEBAR_ITEMS = (
    ("executiva", "Visão Executiva", "e593314b59928630e56a", "", 134),
    ("produtos", ProductsPage.page_name, ProductsPage.page_id, ProductsPage.key_prefix + "/", 188),
    ("logistica", LogisticsPage.page_name, LogisticsPage.page_id, LogisticsPage.key_prefix + "/", 240),
)
FILTERS = (
    ("periodo", "Período de compra", "dim_date", "year_month_label", 122),
    ("uf", "UF do cadastro", "dim_customer", "customer_state", 200),
)
CLOSED = "fechado"
MENU = "menu"
FILTER_PANEL = "filtros"
NAVIGATE = "navegar"


def bookmark_id(page_id, state):
    return pbir.visual_id(f"interatividade/{page_id}/bookmark/{state}")


def bookmark(page_id, state, label, visible, hidden):
    name = bookmark_id(page_id, state)
    visual_states = {name: {"singleVisual": {}} for name in sorted(visible)}
    visual_states.update({
        name: {"singleVisual": {"display": {"mode": "hidden"}}} for name in sorted(hidden)
    })
    pbir.write(BOOKMARKS / f"{name}.bookmark.json", {
        "$schema": f"{SCHEMA}/bookmark/2.1.0/schema.json",
        "name": name,
        "displayName": label,
        "options": {
            "targetVisualNames": list(visual_states),
            "suppressData": True,
            "suppressDisplay": False,
            "suppressActiveSection": state != NAVIGATE,
            "applyOnlyToTargetVisuals": False,
        },
        "explorationState": {
            "version": "1.3",
            "activeSection": page_id,
            "sections": {page_id: {"visualContainers": visual_states}},
        },
    })
    return name


class Interface(pbir.ExecutivePage):
    def __init__(self, page_id, prefix):
        super().__init__()
        self.page_id = page_id
        self.prefix = prefix
        self.root = PAGES / page_id
        self.originals = {}

    def add(self, key, *args, **kwargs):
        return super().add(f"interatividade/{self.page_id}/{key}", *args, **kwargs)

    def original(self, key):
        name = pbir.visual_id(self.prefix + key)
        if name not in self.originals:
            self.originals[name] = pbir.read(self.root / "visuals" / name / "visual.json")
        return self.originals[name]

    def button(self, key, label, rect, *, target=None, layer=9):
        link = {"show": True, "type": "ClearAllSlicers", "tooltip": label}
        if target is not None:
            link.update(type="Bookmark", bookmark=target)
        chrome = pbir.container(label)
        chrome["general"][0]["properties"].update(pbir.properties(altText=label))
        chrome["visualLink"] = pbir.option(**link)
        name = self.add(key, "actionButton", rect, layer=layer, chrome=chrome, objects={
            prop: pbir.option(show=False) for prop in ("text", "icon", "fill", "outline")
        })
        self.visuals[name]["howCreated"] = "InsertVisualButton"
        return name

    def backdrop(self, key, label, rect):
        chrome = pbir.container(label)
        chrome["background"] = pbir.option(show=True, color=pbir.color("#201D2B"), transparency=90)
        self.add(f"{key}-fundo", "shape", rect, layer=6, chrome=chrome, objects={
            "shape": pbir.option(tileShape="rectangle"),
            "fill": pbir.option(show=False), "outline": pbir.option(show=False),
        })
        self.button(f"{key}-fechar-area-externa", label, rect,
                    target=bookmark_id(self.page_id, CLOSED), layer=7)

    def menu(self, active):
        expanded_keys = set(self.visuals)
        self.backdrop("menu", "Recolher menu", (232, 0, 1208, 810))
        self.surface("menu-expandido", (0, 0, 232, 810), pbir.SIDEBAR, radius=20, layer=8)
        self.image("logo", "simbolo.svg", (16, 23, 40, 40), layer=9)
        self.text("marca", "Olist Analytics", (64, 34, 119, 24),
                  px=16, shade=pbir.WHITE, bold=True, layer=9)
        self.surface("fundo-recolher", (184, 27, 36, 34), "#5B48CB", radius=8, layer=9)
        self.image("recolher", "recolher.svg", (190, 32, 24, 24), layer=9)
        self.button("recolher-botao", "Recolher menu", (184, 27, 36, 34),
                    target=bookmark_id(self.page_id, CLOSED), layer=10)
        self.text("menu-rodape", "Estudo de caso · BI", (20, 765, 194, 25),
                  px=14, shade=pbir.WHITE, layer=9)
        for key, title, page_id, _, y in SIDEBAR_ITEMS:
            if key == active:
                self.surface("ativo", (12, y, 208, 42), "#6C5DD1", radius=10, layer=8)
            self.image(f"{key}-icone", f"nav-{key}.svg", (24, y + 9, 24, 24), layer=9)
            self.text(f"{key}-titulo", title, (56, y + 10, 164, 23),
                      px=15, shade=pbir.WHITE, bold=key == active, layer=9)
            self.button(f"{key}-expandido", title, (12, y, 208, 42),
                        target=bookmark_id(page_id, NAVIGATE), layer=10)
        expanded = self.visuals.keys() - expanded_keys

        compact = {self.original(key)["name"] for key in (
            "menu-compacto", "marca-olist", "fundo-expandir", "expandir-menu",
            "item-executiva-ativo", "navegacao-executiva", "navegacao-produtos",
            "navegacao-logistica", "rodape-menu",
        )}
        compact.add(self.button("expandir-botao", "Expandir menu", (16, 82, 40, 36),
                                target=bookmark_id(self.page_id, MENU)))
        for key, title, page_id, _, y in SIDEBAR_ITEMS:
            compact.add(self.button(f"{key}-compacto", title, (12, y, 48, 42),
                                   target=bookmark_id(page_id, NAVIGATE)))
        return compact, expanded

    def filter_panel(self):
        original_keys = set(self.visuals)
        self.backdrop("filtros", "Fechar filtros", (0, 0, 1440, 810))
        self.surface("painel-filtros", (1016, 24, 400, 762), border=pbir.BORDER, radius=16, layer=8)
        self.text("painel-titulo", "Filtros", (1040, 45, 288, 34), px=24, bold=True, layer=9)
        self.image("painel-fechar", "fechar.svg", (1366, 49, 24, 24), layer=10)
        self.button("painel-fechar-botao", "Fechar filtros", (1358, 41, 40, 40),
                    target=bookmark_id(self.page_id, CLOSED), layer=11)
        mirrors = {}
        for key, title, table, column, y in FILTERS:
            self.text(f"painel-{key}-rotulo", title, (1040, y - 27, 344, 24), px=15, bold=True, layer=9)
            self.surface(f"painel-{key}-fundo", (1040, y, 352, 40), border=pbir.BORDER, radius=8, layer=9)
            name = self.dropdown(f"painel-{key}", title, table, column, (1050, y + 4, 330, 32),
                                 historic=key == "periodo")
            mirror = self.visuals[name]
            mirror["position"].update(z=100000 + y, tabOrder=100000 + y)
            original = self.original(f"segmentacao-{key}")
            sync = {"groupName": f"Olist-{key}", "fieldChanges": True, "filterChanges": True}
            for slicer in (original, mirror):
                slicer["visual"]["syncGroup"] = sync
            mirrors[original["name"]] = name
        self.text("painel-contexto", "Filtros compartilhados pelas três páginas.", (1040, 260, 352, 24),
                  px=14, shade=pbir.MUTED, layer=9)
        self.text("painel-comparativo", "Crescimento comercial usa o comparativo histórico fixo.",
                  (1040, 287, 352, 44), px=14, shade=pbir.MUTED, layer=9)
        self.surface("painel-limpar-fundo", (1040, 718, 150, 42), "#EFEDF5", radius=8, layer=9)
        self.text("painel-limpar-texto", "Limpar", (1050, 727, 130, 24),
                  px=15, align="center", layer=10)
        self.button("painel-limpar-botao", "Limpar período e UF", (1040, 718, 150, 42), layer=11)
        self.surface("painel-aplicar-fundo", (1242, 718, 150, 42), pbir.VIOLET, radius=8, layer=9)
        self.text("painel-aplicar-texto", "Aplicar", (1252, 727, 130, 24),
                  px=15, shade=pbir.WHITE, bold=True, align="center", layer=10)
        self.button("painel-aplicar-botao", "Aplicar e fechar filtros", (1242, 718, 150, 42),
                    target=bookmark_id(self.page_id, CLOSED), layer=11)
        panel = self.visuals.keys() - original_keys
        self.button("painel-abrir", "Abrir filtros", (586, 92, 128, 40),
                    target=bookmark_id(self.page_id, FILTER_PANEL), layer=6)
        self.button("cabecalho-limpar", "Limpar período e UF", (730, 92, 120, 40), layer=6)
        return panel, mirrors

    def add_tooltip_fields(self, key, *measures):
        visual = self.original(key)["visual"]
        existing = visual["query"]["queryState"].setdefault("Tooltips", {"projections": []})["projections"]
        additions = [self.measure(name) for name in measures]
        refs = {entry["queryRef"] for entry in existing}
        existing.extend(entry for entry in additions if entry["queryRef"] not in refs)

    def save(self, active, title):
        compact, expanded = self.menu(active)
        panel, mirrors = self.filter_panel()
        header = set(mirrors)
        # Z-order and default visibility do not depend on opening a bookmark first.
        for name in expanded | panel:
            self.visuals[name]["isHidden"] = True
        states = (
            (CLOSED, "Controles fechados", compact | header, expanded | panel),
            (MENU, "Menu expandido", expanded | header, compact | panel),
            (FILTER_PANEL, "Painel de filtros", panel, compact | header | expanded),
            (NAVIGATE, "Abrir página", compact | header, expanded | panel),
        )
        children = [bookmark(self.page_id, state, label, visible, hidden)
                    for state, label, visible, hidden in states]
        page_path = self.root / "page.json"
        page = pbir.read(page_path)
        panel_slicers = set(mirrors.values())
        interactions = [rule for rule in page.get("visualInteractions", [])
                        if rule["source"] not in panel_slicers and rule["target"] not in panel_slicers]
        for original, mirror in mirrors.items():
            for rule in tuple(interactions):
                if original in (rule["source"], rule["target"]):
                    clone = {key: mirror if value == original else value for key, value in rule.items()}
                    if clone not in interactions:
                        interactions.append(clone)
            # The synchronized controls do not constrain one another's choices.
            for source, target in ((original, mirror), (mirror, original)):
                rule = {"source": source, "target": target, "type": "NoFilter"}
                if rule not in interactions:
                    interactions.append(rule)
        page["visualInteractions"] = interactions
        pbir.write(page_path, page)
        for name, visual in (self.originals | self.visuals).items():
            pbir.write(self.root / "visuals" / name / "visual.json", visual)
        return {"name": bookmark_id(self.page_id, "grupo"), "displayName": title, "children": children}


def tooltip_page(interface, key, title, note, metrics, *, scores=False):
    page_id = pbir.visual_id(f"interatividade/tooltip/{key}")
    root = PAGES / page_id
    layout = pbir.ExecutivePage()
    width, height = 364, 98 + 28 * len(metrics) + (100 if scores else 0)
    layout.text(f"{key}-titulo", title, (12, 8, 340, 27), px=19, bold=True)
    for index, (label, measure, precision) in enumerate(metrics):
        y = 40 + 28 * index
        layout.text(f"{key}-label-{index}", label, (12, y, 218, 24), px=14)
        layout.card(f"{key}-dado-{index}", measure, (236, y - 3, 116, 28), px=15, precision=precision)
    note_y = 42 + 28 * len(metrics)
    if scores:
        score = ("fct_order_reviews", "review_score")
        layout.series(f"{key}-notas", "columnChart", (10, note_y, 342, 96),
                      category=(*score, False), measures=["Participação por nota"],
                      tooltip=("Quantidade de avaliações",), sort=(pbir.field(*score), "Ascending"),
                      objects={
                          "categoryAxis": pbir.option(show=True, showAxisTitle=False),
                          "valueAxis": pbir.option(show=False, gridlineShow=False),
                          "dataPoint": pbir.option(fill=pbir.color(pbir.VIOLET)),
                          "labels": pbir.option(show=True, labelPrecision=1),
                      })
        note_y += 100
    layout.text(f"{key}-criterio", note, (12, note_y, 336, 48), px=13, shade=pbir.MUTED)
    for name, visual in layout.visuals.items():
        pbir.write(root / "visuals" / name / "visual.json", visual)
    pbir.write(root / "page.json", {
        "$schema": f"{SCHEMA}/page/2.2.0/schema.json",
        "name": page_id, "displayName": title,
        "displayOption": "ActualSize", "width": width, "height": height,
        "visibility": "HiddenInViewMode",
        "pageBinding": {"name": "Pod", "type": "Tooltip", "parameters": []},
    })
    chrome = interface.original(key)["visual"]["visualContainerObjects"]
    chrome["visualTooltip"] = pbir.option(show=True, type="Canvas", section=page_id)
    return page_id


def analytical_tooltips(interfaces):
    executive, products, logistics = interfaces
    executive.add_tooltip_fields("ve05", "Mês comparável")
    executive.add_tooltip_fields("ve06-efeitos", "Valor vendido · base", "Valor vendido · atual",
        "Pedidos com preço · base", "Pedidos com preço · atual", "Ticket médio · base", "Ticket médio · atual")
    products.add_tooltip_fields("pc05", "Posição da categoria por itens", "Valor por pedido na categoria")
    products.add_tooltip_fields("pc06-composicao", "Clientes únicos", "Clientes com uma compra",
        "Clientes recorrentes", "Frequência média de compra", "Valor de produtos por cliente")
    products.add_tooltip_fields("pc07-composicao", "Valor vendido dos produtos")
    logistics.add_tooltip_fields("ls05", "Cobertura por faixa de atraso", "Pedidos avaliados por faixa de atraso")
    logistics.add_tooltip_fields("ls07-atraso", "Entregas classificáveis", "Pedidos avaliados", "Cobertura de avaliações")
    logistics.add_tooltip_fields("ls08", "Cobertura de classificação das entregas", "Prazo médio de entrega")
    return [
        tooltip_page(logistics, "ls01", "Prazo de entrega",
            "Dias corridos entre compra e entrega. Inclui pedidos que atendem aos critérios de classificação.",
            (("Prazo médio · dias", "Prazo médio de entrega", 2),
             ("Entregas classificáveis", "Entregas classificáveis", 0),
             ("Cobertura de classificação", "Cobertura de classificação das entregas", 2),
             ("Entregas sem datas suficientes", "Entregues sem datas para classificação", 0),
             ("Entregas com inconsistência", "Entregues com inconsistência de prazo", 0))),
        tooltip_page(logistics, "ls03", "Avaliações e distribuição das notas",
            "Barras de 1 a 5 mostram a participação entre as respostas válidas.",
            (("Nota média por avaliação", "Nota média por avaliação", 2),
             ("Respostas válidas", "Quantidade de avaliações", 0),
             ("Pedidos avaliados", "Pedidos avaliados", 0),
             ("Cobertura de avaliações", "Cobertura de avaliações", 2)), scores=True),
    ]


def main():
    interfaces = [Interface(page_id, prefix) for _, _, page_id, prefix, _ in SIDEBAR_ITEMS]
    tooltips = analytical_tooltips(interfaces)
    groups = [interface.save(key, title) for interface, (key, title, *_) in zip(interfaces, SIDEBAR_ITEMS, strict=True)]
    pbir.write(BOOKMARKS / "bookmarks.json", {
        "$schema": f"{SCHEMA}/bookmarksMetadata/1.0.0/schema.json",
        "items": groups,
    })
    page_metadata = PAGES / "pages.json"
    pages = pbir.read(page_metadata)
    for name in tooltips:
        if name not in pages["pageOrder"]:
            pages["pageOrder"].append(name)
    pbir.write(page_metadata, pages)
    report_path = DEFINITION / "report.json"
    report = pbir.read(report_path)
    items = next(p["items"] for p in report["resourcePackages"] if p["name"] == "RegisteredResources")
    registered = {item["name"] for item in items}
    images = set().union(*(interface.images for interface in interfaces))
    for name in sorted(images - registered):
        items.append({"name": name, "path": name, "type": "Image"})
        copyfile(pbir.ASSETS / name, pbir.REPORT / "StaticResources/RegisteredResources" / name)
    if images - registered:
        pbir.write(report_path, report)


if __name__ == "__main__":
    main()
