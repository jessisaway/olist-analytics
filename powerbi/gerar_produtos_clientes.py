"""Gera a página Produtos e Clientes com os componentes PBIR existentes."""

from shutil import copyfile

import gerar_visao_executiva as executive


PAGE_ID = executive.visual_id("pagina-produtos-clientes")
EXECUTIVE_ID = "e593314b59928630e56a"
VIOLET = executive.VIOLET
TEAL = executive.TEAL
MUTED = executive.MUTED
INK = executive.INK
WHITE = executive.WHITE
FONT = executive.FONT
option = executive.option
color = executive.color


class ProductsPage(executive.ExecutivePage):
    page_id = PAGE_ID
    page_name = "Produtos e Clientes"
    key_prefix = "produtos-clientes"
    subtitle = "Explore categorias, recorrência e o perfil de compra dos clientes."
    filter_context = "Compra e UF do cadastro · pedidos entregues"
    active_y = 188

    def add(self, key, *args, **kwargs):
        return super().add(self.key_prefix + "/" + key, *args, **kwargs)

    def visual(self, key):
        return self.visuals[executive.visual_id(self.key_prefix + "/" + key)]

    def header(self):
        slicers = executive.header(self)
        for key, value in (
            ("titulo-pagina", self.page_name),
            ("subtitulo-pagina", self.subtitle),
            ("contexto-segmentacoes", self.filter_context),
        ):
            text = self.visual(key)["visual"]["objects"]["general"][0]["properties"]
            text["paragraphs"][0]["textRuns"][0]["value"] = value
        self.visual("item-executiva-ativo")["position"]["y"] = self.active_y
        return slicers

    def save(self, slicers, targets, sources):
        definition = executive.REPORT / "definition"
        pages_path = definition / "pages/pages.json"
        pages = executive.read(pages_path)
        if self.page_id not in pages["pageOrder"]:
            pages["pageOrder"].append(self.page_id)
        original = executive.read(definition / "pages" / EXECUTIVE_ID / "page.json")
        page_dir = definition / "pages" / self.page_id
        original.update(name=self.page_id, displayName=self.page_name, visualInteractions=[
            {"source": source, "target": target, "type": "NoFilter"}
            for source in sources for target in (*slicers, *targets) if source != target
        ])
        for name, visual in self.visuals.items():
            executive.write(page_dir / "visuals" / name / "visual.json", visual)
        executive.write(page_dir / "page.json", original)
        executive.write(pages_path, pages)

        report_path = definition / "report.json"
        report = executive.read(report_path)
        items = next(p["items"] for p in report["resourcePackages"] if p["name"] == "RegisteredResources")
        present = {item["name"] for item in items}
        for name in sorted(self.images - present):
            items.append({"name": name, "path": name, "type": "Image"})
            copyfile(executive.ASSETS / name, executive.REPORT / "StaticResources/RegisteredResources" / name)
        if self.images - present:
            executive.write(report_path, report)


def kpis(page):
    cards = [
        ("pc01", 96, "Clientes únicos", "Identidades com compra entregue", "clientes.svg", 0),
        ("pc02", 430, "Itens vendidos", "Itens de pedidos entregues", "pedidos.svg", 0),
        ("pc03", 764, "Taxa de recorrência observada", "Clientes com duas compras ou mais", "entregues.svg", 2),
        ("pc04", 1098, "Valor de produtos por cliente", "Clientes com valor conhecido", "valor.svg", 2),
    ]
    data = []
    for key, x, measure, context, asset, precision in cards:
        primary = key == "pc01"
        rect = (x, 148, 318, 128)
        if primary:
            page.image(key + "-gradiente", "fundo-kpi.svg", rect, layer=1)
        else:
            page.surface(key + "-fundo", rect, border=executive.BORDER)
        shade = WHITE if primary else INK
        page.text(key + "-titulo", measure, (x + 15, 166, 249, 24), px=15, shade=shade, bold=True)
        page.surface(key + "-icone-fundo", (x + 268, 164, 36, 36),
                     "#6751D6" if primary else "#F1EDFF", radius=10, layer=2)
        page.image(key + "-icone", asset, (x + 274, 170, 24, 24), layer=5)
        data.append(page.card(key, measure, (x + 12, 191, 255 if key == "pc04" else 159, 56),
                              px=34, shade=shade, precision=precision))
        page.text(key + "-contexto", context, (x + 15, 247, 286, 22),
                  px=13, shade="#F4F0FF" if primary else MUTED)
    return data


def bars(precision):
    axes = executive.common_axes()
    axes["categoryAxis"] = option(show=True, showAxisTitle=False, labelColor=color(INK),
                                  fontSize=10.0, fontFamily=FONT, maxMarginFactor=42, innerPadding=43)
    axes["valueAxis"] = option(show=False, gridlineShow=False, start=0.0)
    axes["labels"] = option(show=True, color=color(INK), fontFamily=FONT, fontSize=10.0,
                            labelDisplayUnits=1, labelPrecision=precision, labelPosition="OutsideEnd",
                            labelOverflow=True)
    axes["dataPoint"] = option(fill=color(VIOLET))
    return axes


def categories(page):
    executive.panel(page, "pc05", "Categorias por itens vendidos",
                    "Itens de pedidos entregues · posição no ranking integral por valor", (96, 292, 875, 248))
    rank = "Posição da categoria por itens"
    rank_value = "Posição da categoria por valor"
    filt = executive.highest_rank(page.measures[rank], rank)
    sort = (page.measure("Itens vendidos")["field"], "Descending")
    chart = page.series("pc05", "barChart", (111, 352, 472, 170),
                        category=("dim_product", "category_label_pt", False),
                        measures=["Itens vendidos"], tooltip=("Valor vendido dos produtos", "Pedidos com categoria", rank_value),
                        objects=bars(0), sort=sort, filters=filt)
    table = page.add("pc05-posicoes", "tableEx", (593, 349, 366, 185), layer=3, chrome=executive.container("Posição por valor"),
                     roles={"Values": [executive.projection("dim_product", "category_label_pt", name="Categoria"),
                                       page.measure("Itens vendidos", "Itens"), page.measure(rank_value, "Posição")]},
                     sort=sort, filters=filt, objects={
                         "grid": option(rowPadding=1),
                         "columnHeaders": option(fontFamily=FONT, fontSize=8.5, fontColor=color(MUTED)),
                         "values": option(fontFamily=FONT, fontSize=8.5, fontColorPrimary=color(INK)),
                         "total": option(totals=False),
                     })
    return chart, table


def share_bar(page, key, names, rect, colors):
    return page.series(key, "hundredPercentStackedBarChart", rect, measures=names, objects={
        "categoryAxis": option(show=False), "valueAxis": option(show=False, gridlineShow=False),
        "legend": option(show=False), "labels": option(show=False), "general": option(responsive=False),
        "dataPoint": [{"selector": {"metadata": f"{page.measures[name]}.{name}"},
                       "properties": executive.properties(fill=color(shade))}
                      for name, shade in zip(names, colors, strict=True)],
    })


def recurrence(page):
    executive.panel(page, "pc06", "Recorrência observada",
                    "Identidades com pedidos entregues no recorte", (987, 292, 429, 248))
    shares = ["Parcela de clientes com uma compra", "Taxa de recorrência observada"]
    data = [share_bar(page, "pc06-composicao", shares, (1004, 398, 395, 31), (VIOLET, TEAL))]
    for i, (x, title, measure) in enumerate(((1004, "Uma compra", "Clientes com uma compra"),
                                            (1212, "Duas ou mais compras", "Clientes recorrentes"))):
        data.append(page.card(f"pc06-quantidade-{i}", measure, (x, 353, 126, 35), px=22))
        page.text(f"pc06-rotulo-{i}", title, (x, 385, 183, 19), px=13, shade=MUTED)
        data.append(page.card(f"pc06-parcela-{i}", shares[i], (x, 430, 97, 29), px=17, precision=2))
    page.text("pc06-frequencia-label", "Frequência média de compra", (1004, 474, 250, 20), px=14, bold=True)
    data.append(page.card("pc06-frequencia", "Frequência média de compra", (1257, 463, 118, 40), px=22, precision=4))
    page.text("pc06-nota", "A recompra é recalculada na janela selecionada.",
              (1004, 515, 395, 20), px=13, shade=MUTED)
    return data


def concentration(page):
    executive.panel(page, "pc07", "Concentração comercial",
                    "Participação no valor vendido · universo de categorias", (96, 556, 652, 230))
    shares = ["Participação das 5 maiores categorias", "Participação das categorias da 6ª à 18ª",
              "Participação das demais categorias"]
    data = [
        page.card("pc07-top5", shares[0], (111, 615, 143, 48), px=29, shade=VIOLET, precision=2),
        page.card("pc07-top18", "Participação das 18 maiores categorias", (379, 615, 152, 48), px=29, precision=2),
        share_bar(page, "pc07-composicao", shares, (111, 687, 620, 32), (VIOLET, TEAL, "#C4B9F3")),
    ]
    for i, (x, label, share) in enumerate(zip((111, 318, 525), ("Top 5", "6ª a 18ª", "Demais"), shares, strict=True)):
        if i < 2:
            page.text(f"pc07-total-label-{i}", ("Top 5", "Top 18")[i], ((111, 379)[i], 662, 145, 20), px=13, shade=MUTED)
        page.text(f"pc07-faixa-{i}", label, (x, 729, 86, 19), px=13)
        data.append(page.card(f"pc07-parcela-{i}", share, (x + 76, 721, 87, 33), px=16, precision=2))
    return data


def purchase_profile(page):
    executive.panel(page, "pc08", "Perfil por frequência de compra",
                    "Valor médio de produtos por cliente · pedidos entregues", (764, 556, 652, 230))
    table = "Frequência de compra"
    field = executive.field
    filt = {"filters": [{
        "name": "UmaDuasTresCompras", "field": field(table, "ordem"), "type": "Categorical",
        "filter": {"Version": 2, "From": [{"Name": "f", "Entity": table, "Type": 0}],
                   "Where": [{"Condition": {"In": {
                       "Expressions": [field(table, "ordem", alias="f")],
                       "Values": [[executive.expression(i)] for i in (1, 2, 3)],
                   }}}]},
        "howCreated": "User", "isHiddenInViewMode": True, "isLockedInViewMode": True,
    }]}
    return page.series("pc08", "barChart", (779, 617, 621, 149),
                       category=(table, "rótulo", False), measures=["Valor de produtos por faixa de compras"],
                       tooltip=("Clientes por faixa de compras", "Frequência média por faixa de compras"),
                       objects=bars(2), sort=(field(table, "rótulo"), "Ascending"), filters=filt)


def main():
    page = ProductsPage()
    slicers = page.header()
    cards = kpis(page)
    ranking = categories(page)
    recurrence_visuals = recurrence(page)
    concentration_visuals = concentration(page)
    profile = purchase_profile(page)
    page.save(slicers, (*cards, *ranking, *recurrence_visuals, *concentration_visuals, profile),
              (*ranking, profile))


if __name__ == "__main__":
    main()
