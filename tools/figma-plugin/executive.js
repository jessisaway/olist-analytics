/* Visão Executiva. Incorporado ao mesmo plugin pela preparação local da fotografia. */

const EXEC_LAYOUT = {
    content: { x: 256, y: 24, width: 1160, height: 762 },
    filtersY: 64, kpiY: 120, mainY: 264, rankingY: 540,
    monthly: { width: 768, height: 260, plotX: 58, plotY: 76, plotWidth: 692, plotHeight: 120 },
    growth: { x: 784, width: 376, height: 260 },
    ranking: { width: 572, height: 222, secondX: 588 },
};


const EXEC_REFINED_LAYOUT = {
    content: { x: 96, y: 24, width: 1320, height: 762 },
    filtersY: 68, kpiY: 124, kpiWidth: 318, mainY: 268, rankingY: 532,
    monthly: { width: 875, height: 248, plotX: 64, plotY: 72, plotWidth: 793, plotHeight: 112 },
    growth: { x: 891, width: 429, height: 248 },
    ranking: { width: 652, height: 230, secondX: 668 },
    categoryBar: { x: 192, width: 280 },
    stateBar: { x: 92, width: 380 },
};

function executiveSnapshot() {
    if (typeof EXECUTIVE_SNAPSHOT === "undefined") {
        throw new Error("Prepare a fotografia com tools/figma-plugin/prepare_executive_data.py e importe o manifesto local gerado.");
    }
    const data = EXECUTIVE_SNAPSHOT;
    if (data.schema !== 1 || data.months.length !== 26 || data.categories.length !== 5 || data.states.length !== 5
        || data.months[0].key !== 201609 || data.months.at(-1).key !== 201810) {
        throw new Error("Fotografia incompatível com a especificação da Visão Executiva.");
    }
    return data;
}

function numberPt(value, decimals = 0) {
    if (value === null) return "—";
    const [whole, fraction] = value.toFixed(decimals).split(".");
    return whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (decimals ? "," + fraction : "");
}

function currencyPt(cents) {
    return cents === null ? "—" : "R$ " + numberPt(cents / 100, 2);
}

function compactCurrency(cents) {
    if (cents === null) return "—";
    return cents >= 100000000 ? "R$ " + numberPt(cents / 100000000, 2) + " mi" : currencyPt(cents);
}

function percentPt(value, signed = false) {
    return (signed && value > 0 ? "+" : "") + numberPt(value * 100, 2) + "%";
}

function monthlyScale(data) {
    const maximum = Math.max(...data.months.map(month => month.sold_cents ?? 0));
    // Quatro intervalos com múltiplos de R$ 250 mil, sem alterar valores de origem.
    return Math.max(25000000, Math.ceil(maximum / 4 / 25000000) * 25000000) * 4;
}

function executiveBindings(data, refined = false) {
    const specs = new Map();
    const text = (key, characters, extra = {}) => specs.set(key, { kind: "text", characters, ...extra });
    const geometry = (key, values) => specs.set(key, { kind: "geometry", ...values });
    const slots = (key, values) => specs.set(key, { kind: "slots", values });
    const totals = data.totals;
    slots("kpi/value", { "Valor": compactCurrency(totals.sold_cents) });
    slots("kpi/placed", { "Valor": numberPt(totals.orders_placed) });
    slots("kpi/delivered", { "Valor": numberPt(totals.orders_delivered) });
    slots("kpi/ticket", { "Valor": currencyPt(totals.ticket_cents),
        "Contexto ou comparação": numberPt(totals.priced_orders) + " entregues com preço" });

    const visual = refined ? EXEC_REFINED_LAYOUT : EXEC_LAYOUT;
    const plot = visual.monthly;
    const maximum = monthlyScale(data);
    const baseline = plot.plotY + plot.plotHeight;
    for (let i = 0; i <= 4; i++) {
        const amount = maximum * (4 - i) / 4;
        text("monthly/tick/" + i, numberPt(amount / 100000, 0));
    }
    for (const month of data.months) {
        const key = "monthly/" + month.key;
        const height = month.sold_cents === null ? 0 : month.sold_cents / maximum * plot.plotHeight;
        const visible = month.sold_cents !== null && month.sold_cents > 0;
        const layerName = month.label + " · " + currencyPt(month.sold_cents)
            + " · " + numberPt(month.delivered) + " entregues · ticket " + currencyPt(month.ticket_cents)
            + (month.coverage === "baixa_cobertura_observada" ? " · baixa cobertura" : "");
        geometry(key + "/bar", { y: baseline - Math.max(1, height),
            height: Math.max(1, height), visible, name: layerName });
        text(key + "/marker", month.sold_cents === 0 ? "0" : "—", {
            visible: month.sold_cents === null || month.sold_cents === 0,
            name: layerName,
        });
        geometry(key + "/coverage", { visible: month.coverage === "baixa_cobertura_observada" });
    }
    const growth = data.growth;
    text("growth/value", percentPt(growth.value_growth, true));
    text("growth/volume", percentPt(growth.volume_growth, true));
    text("growth/ticket", percentPt(growth.ticket_growth, true));
    const effectWidth = visual.growth.width - 32;
    const shareWidth = effectWidth * growth.volume_share;
    geometry("growth/volume/bar", { width: Math.max(.01, shareWidth), visible: shareWidth > 0,
        name: "Efeito volume · " + currencyPt(growth.volume_effect_cents) });
    geometry("growth/ticket/bar", { x: 16 + shareWidth, width: Math.max(.01, effectWidth - shareWidth),
        visible: growth.ticket_share > 0, name: "Efeito ticket · " + currencyPt(growth.ticket_effect_cents) });
    text("growth/effects", "Volume " + percentPt(growth.volume_share) + "  ·  Ticket " + percentPt(growth.ticket_share));
    text("categories/share", "Top 5 · " + percentPt(data.categories[4].cumulative_share));
    for (const [group, rows, width] of [["categories", data.categories, refined ? visual.categoryBar.width : 226], ["states", data.states, refined ? visual.stateBar.width : 330]]) {
        const max = Math.max(...rows.map(row => row.sold_cents));
        for (const [index, row] of rows.entries()) {
            const prefix = group + "/" + index;
            text(prefix + "/label", row.label);
            text(prefix + "/value", currencyPt(row.sold_cents));
            geometry(prefix + "/bar", { width: Math.max(.01, width * row.sold_cents / max),
                name: row.label + " · " + currencyPt(row.sold_cents) });
        }
    }
    const peak = data.months.filter(month => month.sold_cents !== null)
        .reduce((best, month) => month.sold_cents > best.sold_cents ? month : best);
    slots("monthly/tooltip", {
        "Categoria": peak.label + " · compra",
        "Medida": currencyPt(peak.sold_cents),
        "População": numberPt(peak.delivered) + " entregues · ticket " + currencyPt(peak.ticket_cents),
    });
    return specs;
}

function executiveMaster(ctx, key) {
    const node = ctx.nodes.get(key);
    if (!node || node.type !== "COMPONENT") {
        throw new Error("Componente aprovado ausente: " + key + ". Execute 02 · Gerar ou completar Design System.");
    }
    return node;
}

function prepareExecutiveLibrary(ctx) {
    for (const key of [...Object.keys(PALETTE), "gradient"]) {
        const style = ctx.resources.get("style/paint/" + key);
        if (!style || style.type !== "PAINT") throw new Error("Estilo do design system ausente: " + key);
        ctx.paints[key] = style;
    }
    for (const key of Object.keys(TEXT_STYLES)) {
        const style = ctx.resources.get("style/text/" + key);
        if (!style || style.type !== "TEXT") throw new Error("Estilo de texto ausente: " + key);
        ctx.textStyles[key] = style;
    }
    ctx.shadowStyle = ctx.resources.get("style/effect/card");
    for (const key of ["nav/sidebar/0-false", "nav/sidebar/0-true", "kpi/cards/principal",
        "kpi/cards/secundario", "kpi/cards/numerico", "kpi/cards/monetario", "filters/period/Aplicado",
        "filters/uf/Padrão", "controls/open/Padrão", "controls/reset/Desabilitado",
        "chart/header", "chart/tooltip"]) executiveMaster(ctx, key);
    for (const key of ["nav/sidebar/0-false", "nav/sidebar/0-true"]) {
        if (!currentNavigation(executiveMaster(ctx, key))) {
            throw new Error("Atualize a navegação aprovada com o comando 02 antes de gerar a tela.");
        }
    }
}

function slotText(node, name) {
    const matches = node.findAll(child => child.type === "TEXT" && child.name === name);
    if (matches.length !== 1) throw new Error("Campo editável ausente ou duplicado: " + name + " em " + node.name);
    return matches[0];
}

async function overrideText(ctx, node, characters) {
    if (node.characters === characters) return;
    const fonts = typeof node.getRangeAllFontNames === "function" && node.characters.length
        ? node.getRangeAllFontNames(0, node.characters.length)
        : [node.fontName];
    for (const font of fonts) {
        if (font && typeof font === "object") await ctx.api.loadFontAsync(font);
    }
    node.characters = characters;
}

async function overrideSlots(ctx, node, values) {
    for (const [name, characters] of Object.entries(values)) {
        await overrideText(ctx, slotText(node, name), characters);
    }
}

function readExecutiveBinding(node, spec) {
    if (spec.kind === "slots") {
        return { kind: spec.kind, values: Object.fromEntries(
            Object.keys(spec.values).map(name => [name, slotText(node, name).characters])) };
    }
    return Object.fromEntries(Object.keys(spec).map(key => [
        key, key === "kind" ? spec.kind : typeof node[key] === "number" ? Math.round(node[key] * 10000) / 10000 : node[key],
    ]));
}

async function writeExecutiveBinding(ctx, node, spec) {
    if (spec.kind === "slots") {
        await overrideSlots(ctx, node, spec.values);
        return;
    }
    if (spec.kind === "text") await overrideText(ctx, node, spec.characters);
    if (spec.kind === "geometry" && ("width" in spec || "height" in spec)) {
        node.resizeWithoutConstraints(spec.width ?? node.width, spec.height ?? node.height);
    }
    for (const key of ["x", "y", "visible", "name"]) {
        if (key in spec) node[key] = spec[key];
    }
}

async function bindExecutive(ctx, node, key, specs) {
    const spec = specs.get(key);
    if (!spec) throw new Error("Campo de fotografia não definido: " + key);
    await writeExecutiveBinding(ctx, node, spec);
    setMeta(node, "exec_binding", key);
    setMeta(node, "exec_applied", snapshot(readExecutiveBinding(node, spec)));
    return node;
}

async function boundText(ctx, parent, specs, key, x, y, width, role = "secondary", color = "textSecondary") {
    const node = await positionText(ctx, parent, key, specs.get(key).characters, x, y, width, role, color);
    return bindExecutive(ctx, node, key, specs);
}

function placeInstance(ctx, parent, key, name, x, y) {
    const node = instance(ctx, parent, executiveMaster(ctx, key), name);
    node.x = x;
    node.y = y;
    return node;
}

async function executiveHeader(ctx, card, title, subtitle) {
    const node = placeInstance(ctx, card, "chart/header", "Cabeçalho", 16, 12);
    await overrideSlots(ctx, node, { "Título": title, "Subtítulo": subtitle });
    return node;
}

async function executiveCard(ctx, parent, name, x, y, width, height) {
    const node = frame(ctx, parent, name, width, height);
    node.x = x;
    node.y = y;
    await cardSurface(ctx, node);
    return node;
}

async function buildExecutiveHeader(ctx, content, data) {
    await positionText(ctx, content, "Título", "Visão Executiva", 0, 0, 540, "pageTitle", "textPrimary");
    await positionText(ctx, content, "Subtítulo", "Acompanhe o desempenho comercial do e-commerce brasileiro.",
        0, 34, 680, "subtitle");
    const context = await positionText(ctx, content, "Contexto", "Fotografia histórica · dados de compra",
        760, 8, 400, "secondary");
    context.textAlignHorizontal = "RIGHT";
    const period = placeInstance(ctx, content, "filters/period/Aplicado", "Período de compra", 0, EXEC_LAYOUT.filtersY);
    await overrideSlots(ctx, period, { "Seleção do filtro": data.months[0].label + " – " + data.months.at(-1).label });
    const uf = placeInstance(ctx, content, "filters/uf/Padrão", "UF do cadastro", 294, EXEC_LAYOUT.filtersY);
    await overrideSlots(ctx, uf, { "Seleção do filtro": "Todas as UFs" });
    placeInstance(ctx, content, "controls/open/Padrão", "Abrir filtros", 490, EXEC_LAYOUT.filtersY);
    placeInstance(ctx, content, "controls/reset/Desabilitado", "Limpar filtros", 634, EXEC_LAYOUT.filtersY);
    const note = await positionText(ctx, content, "Contexto de filtros", "Compra e UF do cadastro · comparativo fixo",
        770, 76, 390, "note");
    note.textAlignHorizontal = "RIGHT";
}

async function buildExecutiveKpis(ctx, content, specs) {
    const cards = [
        ["principal", "kpi/value", "C04 · Valor vendido"],
        ["secundario", "kpi/placed", "C01 · Pedidos realizados"],
        ["numerico", "kpi/delivered", "C02 · Pedidos entregues"],
        ["monetario", "kpi/ticket", "C06 · Ticket médio"],
    ];
    for (const [index, [variant, key, name]] of cards.entries()) {
        const node = placeInstance(ctx, content, "kpi/cards/" + variant, name, index * 294, EXEC_LAYOUT.kpiY);
        await bindExecutive(ctx, node, key, specs);
    }
}

async function buildExecutiveMonthly(ctx, content, data, specs) {
    const plot = EXEC_LAYOUT.monthly;
    const card = await executiveCard(ctx, content, "Evolução comercial · monthly_performance",
        0, EXEC_LAYOUT.mainY, plot.width, plot.height);
    await executiveHeader(ctx, card, "Evolução mensal do valor vendido", "Produtos de pedidos entregues · R$ mil");
    const baseline = plot.plotY + plot.plotHeight;
    const band = plot.plotWidth / data.months.length;
    for (const [index, month] of data.months.entries()) {
        const background = await rectangle(ctx, card, "Cobertura " + month.label,
            plot.plotX + index * band, plot.plotY, band, plot.plotHeight, "warningSubtle");
        await bindExecutive(ctx, background, "monthly/" + month.key + "/coverage", specs);
    }
    for (let index = 0; index <= 4; index++) {
        const y = plot.plotY + plot.plotHeight * index / 4;
        await rectangle(ctx, card, "Grade horizontal", plot.plotX, y, plot.plotWidth, 1, "border");
        const label = await boundText(ctx, card, specs, "monthly/tick/" + index, 12, y - 8, 38, "axis");
        label.textAlignHorizontal = "RIGHT";
    }
    const tickIndices = new Set([0, 4, 7, 10, 13, 16, 19, 22, 25]);
    for (const [index, month] of data.months.entries()) {
        const key = "monthly/" + month.key;
        const center = plot.plotX + (index + .5) * band;
        const bar = await rectangle(ctx, card, month.label, center - 8, baseline - 1, 16, 1,
            "primary", 2);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        const missing = await boundText(ctx, card, specs, key + "/marker", center - 8, baseline - 16, 16, "axis");
        missing.textAlignHorizontal = "CENTER";
        if (tickIndices.has(index)) {
            const x = Math.min(plot.width - 48, Math.max(16, center - 24));
            const label = await positionText(ctx, card, "Mês " + month.label,
                month.label.replace(/\/20/, "/"), x, baseline + 9, 48, "axis");
            label.textAlignHorizontal = "CENTER";
        }
    }
    await rectangle(ctx, card, "Legenda de baixa cobertura", 16, 232, 12, 12, "warningSubtle", 2);
    await positionText(ctx, card, "Nota de cobertura",
        "Faixas âmbar: baixa cobertura (quedas inconclusivas)  ·  — sem valor observado",
        36, 230, 716, "note");
    return card;
}

async function buildExecutiveGrowth(ctx, content, specs) {
    const { x, width, height } = EXEC_LAYOUT.growth;
    const card = await executiveCard(ctx, content, "Crescimento comercial · comparable_years",
        x, EXEC_LAYOUT.mainY, width, height);
    await positionText(ctx, card, "Título", "Crescimento comercial", 16, 12, 344, "chartTitle", "textPrimary");
    await positionText(ctx, card, "Períodos", "Jan–ago/2018 × jan–ago/2017 · histórico fixo", 16, 38, 344, "secondary");
    await boundText(ctx, card, specs, "growth/value", 16, 62, 192, "kpiValue", "primary");
    await positionText(ctx, card, "Medida", "Valor vendido", 216, 76, 144, "secondary");
    await boundText(ctx, card, specs, "growth/volume", 16, 108, 164, "chartTitle", "textPrimary");
    await boundText(ctx, card, specs, "growth/ticket", 192, 108, 168, "chartTitle", "textPrimary");
    await positionText(ctx, card, "Medida volume", "Pedidos entregues", 16, 132, 164, "secondary");
    await positionText(ctx, card, "Medida ticket", "Ticket médio", 192, 132, 168, "secondary");
    await positionText(ctx, card, "Título da decomposição", "Composição da variação de valor",
        16, 156, 344, "note");
    await rectangle(ctx, card, "Base da decomposição", 16, 178, 344, 10, "primarySubtle", 4);
    const volume = await rectangle(ctx, card, "Efeito volume", 16, 178, 1, 10, "primary", 3);
    await bindExecutive(ctx, volume, "growth/volume/bar", specs);
    const ticket = await rectangle(ctx, card, "Efeito ticket", 16, 178, 1, 10, "chart2", 1);
    await bindExecutive(ctx, ticket, "growth/ticket/bar", specs);
    await boundText(ctx, card, specs, "growth/effects", 16, 194, 344, "note", "textPrimary");
    await positionText(ctx, card, "Interpretação", "Crescimento concentrado no volume. Decomposição aritmética.",
        16, 218, 344, "note");
    return card;
}

async function buildExecutiveRanking(ctx, content, specs, isCategory) {
    const group = isCategory ? "categories" : "states";
    const card = await executiveCard(ctx, content,
        isCategory ? "Categorias · category_performance" : "UFs · state_performance",
        isCategory ? 0 : EXEC_LAYOUT.ranking.secondX, EXEC_LAYOUT.rankingY,
        EXEC_LAYOUT.ranking.width, EXEC_LAYOUT.ranking.height);
    if (isCategory) {
        await positionText(ctx, card, "Título", "Categorias por valor vendido", 16, 12, 366, "chartTitle", "textPrimary");
        await positionText(ctx, card, "Subtítulo", "Itens de pedidos entregues · R$", 16, 38, 540, "secondary");
        const share = await boundText(ctx, card, specs, "categories/share", 394, 16, 162, "button", "primary");
        share.textAlignHorizontal = "RIGHT";
    } else {
        await executiveHeader(ctx, card, "UFs por valor vendido", "UF do cadastro · pedidos entregues · R$");
    }
    const barX = isCategory ? 176 : 72;
    const barWidth = isCategory ? 226 : 330;
    for (let index = 0; index < 5; index++) {
        const y = 64 + index * 28;
        const prefix = group + "/" + index;
        await boundText(ctx, card, specs, prefix + "/label", 16, y, barX - 24, "secondary", "textPrimary");
        await rectangle(ctx, card, "Base da barra", barX, y + 4, barWidth, 10, "primarySubtle", 4);
        const bar = await rectangle(ctx, card, "Valor vendido", barX, y + 4, 1, 10, "primary", 4);
        await bindExecutive(ctx, bar, prefix + "/bar", specs);
        const value = await boundText(ctx, card, specs, prefix + "/value", 410, y, 146, "secondary", "textPrimary");
        value.textAlignHorizontal = "RIGHT";
    }
    return card;
}

async function buildExecutiveContent(ctx, screen, data, specs) {
    const g = EXEC_LAYOUT.content;
    const node = frame(ctx, screen, "Visão Executiva/Conteúdo", g.width, g.height, true);
    node.x = g.x; node.y = g.y;
    node.description = "Conteúdo compartilhado pelos estados da navegação. Fotografia agregada das consultas aprovadas.";
    setMeta(node, KEY, "executive/content");
    ctx.nodes.set("executive/content", node);
    await buildExecutiveHeader(ctx, node, data);
    await buildExecutiveKpis(ctx, node, specs);
    await buildExecutiveMonthly(ctx, node, data, specs);
    await buildExecutiveGrowth(ctx, node, specs);
    await buildExecutiveRanking(ctx, node, specs, true);
    await buildExecutiveRanking(ctx, node, specs, false);
    return node;
}

async function buildExecutiveWireframe(ctx, section) {
    const screen = frame(ctx, section, "Visão Executiva · Wireframe", GRID.width, GRID.height);
    await fill(ctx, screen, "background");
    await rectangle(ctx, screen, "Sidebar", 0, 0, GRID.expanded, GRID.height, "primarySubtle", 20);
    await positionText(ctx, screen, "Navegação", "Olist Analytics", 16, 28, 200, "sectionTitle", "textPrimary");
    for (const [index, item] of NAV_ITEMS.entries()) {
        await rectangle(ctx, screen, "Navegação " + item.title, 16, 96 + index * 52, 200, 44, "surface", 8);
        await positionText(ctx, screen, "Item", item.title, 28, 109 + index * 52, 176, "secondary");
    }
    await positionText(ctx, screen, "Título", "Visão Executiva", 256, 24, 540, "pageTitle", "textPrimary");
    await positionText(ctx, screen, "Subtítulo", "Contexto comercial e período", 256, 58, 540, "subtitle");
    const boxes = [
        ["Período", 256, 88, 278, 40], ["UF", 550, 88, 180, 40],
        ["Filtros", 746, 88, 128, 40], ["Limpar", 890, 88, 120, 40],
        ["Valor vendido", 256, 144, 278, 128], ["Pedidos realizados", 550, 144, 278, 128],
        ["Pedidos entregues", 844, 144, 278, 128], ["Ticket médio", 1138, 144, 278, 128],
        ["Evolução mensal · valor vendido", 256, 288, 768, 260],
        ["Crescimento e decomposição", 1040, 288, 376, 260],
        ["Top 5 categorias", 256, 564, 572, 222], ["Top 5 UFs", 844, 564, 572, 222],
    ];
    for (const [label, x, y, width, height] of boxes) {
        const box = await executiveCard(ctx, screen, label, x, y, width, height);
        await positionText(ctx, box, "Área", label, 12, 10, width - 24, "body", "textPrimary");
    }
    return screen;
}

async function refreshExecutiveBindings(ctx, content, tooltip, data, specs) {
    const next = snapshot(data);
    const previous = getMeta(content, "exec_snapshot");
    if (previous === next) return;
    const bindings = new Map();
    for (const root of [content, tooltip]) {
        for (const node of root.findAll(child => Boolean(getMeta(child, "exec_binding")))) {
            const key = getMeta(node, "exec_binding");
            if (bindings.has(key)) throw new Error("Campo agregado duplicado: " + key);
            bindings.set(key, node);
        }
    }
    // Uma fotografia inteira deve permanecer consistente. Se houver edição manual em um
    // campo agregado, preservar a versão anterior e pedir revisão em vez de misturar resultados.
    for (const [key, spec] of specs) {
        const node = bindings.get(key);
        if (!node || getMeta(node, "exec_applied") !== snapshot(readExecutiveBinding(node, spec))) {
            throw new Error("Campo agregado alterado manualmente ou ausente: " + key + ". A fotografia anterior foi preservada.");
        }
    }
    if (bindings.size !== specs.size) throw new Error("Estrutura de campos agregados incompatível.");
    if (previous || !ctx.created.includes(content)) {
        for (const [key, spec] of specs) {
            const node = bindings.get(key);
            const before = readExecutiveBinding(node, spec);
            const metadata = getMeta(node, "exec_applied");
            const desired = Object.fromEntries(Object.entries(spec).map(([property, value]) => [
                property, typeof value === "number" ? Math.round(value * 10000) / 10000 : value,
            ]));
            if (snapshot(before) === snapshot(desired)) continue;
            ctx.undo.push(async () => {
                await writeExecutiveBinding(ctx, node, before);
                setMeta(node, "exec_applied", metadata);
            });
            // A geometria do Figma pode ser arredondada. Registra o valor efetivamente aplicado.
            await bindExecutive(ctx, node, key, specs);
            if (metadata !== getMeta(node, "exec_applied")) ctx.updated++;
        }
    }
    if (!ctx.created.includes(content)) ctx.undo.push(() => setMeta(content, "exec_snapshot", previous));
    setMeta(content, "exec_snapshot", next);
}

// Refinamento versionado da estrutura aprovada. As camadas existentes são editadas em lugar.
function directLayer(parent, name, type) {
    const nodes = parent.children.filter(node => node.name === name && (!type || node.type === type));
    if (nodes.length !== 1) throw new Error("Camada para revisão ausente ou duplicada: " + name + " em " + parent.name);
    return nodes[0];
}

function directLayers(parent, name, count) {
    const nodes = parent.children.filter(node => node.name === name);
    if (nodes.length !== count) throw new Error("Estrutura modificada em " + parent.name + ": " + name);
    return nodes;
}

function executiveBoundLayer(parent, key) {
    const nodes = parent.findAll(node => getMeta(node, "exec_binding") === key);
    if (nodes.length !== 1) throw new Error("Campo de layout ausente ou duplicado: " + key);
    return nodes[0];
}

function editExecutiveGeometry(ctx, node, expected, next) {
    for (const [property, value] of Object.entries(expected)) {
        if (typeof value === "number" ? Math.abs(node[property] - value) > .1 : node[property] !== value) {
            throw new Error("Ajuste manual de layout preservado: " + node.name + " (" + property + "). Revise antes de atualizar.");
        }
    }
    const before = Object.fromEntries(Object.keys(next).map(key => [key, node[key]]));
    const apply = values => {
        if ("width" in values || "height" in values) {
            const width = values.width ?? node.width;
            const height = values.height ?? node.height;
            if (node.type === "INSTANCE" || node.type === "TEXT") node.resize(width, height);
            else node.resizeWithoutConstraints(width, height);
        }
        for (const [key, value] of Object.entries(values)) {
            if (key !== "width" && key !== "height") node[key] = value;
        }
    };
    ctx.undo.push(() => apply(before));
    apply(next);
}

function moveText(ctx, node, expected, next) {
    editExecutiveGeometry(ctx, node, expected, next);
}

async function refineExecText(ctx, parent, name, oldRole, newRole, expected, next) {
    const node = directLayer(parent, name, "TEXT");
    moveText(ctx, node, expected, next);
    await refineTextStyle(ctx, node, oldRole, newRole);
    return node;
}

async function prepareExecutiveRefinedStyles(ctx) {
    for (const [key, name, size, line, weight] of [
        ["execTitle", "Dashboard/Título", 32, 38, "bold"],
        ["execSubtitle", "Dashboard/Subtítulo", 15, 20, "regular"],
        ["execChartTitle", "Dashboard/Título de gráfico", 18, 24, "semibold"],
        ["execText", "Dashboard/Texto", 13, 18, "regular"],
        ["execNote", "Dashboard/Nota e eixos", 12, 18, "regular"],
        ["execHighlight", "Dashboard/Destaque", 32, 38, "bold"],
        ["execMetric", "Dashboard/Indicador auxiliar", 20, 26, "semibold"],
        ["execRankValue", "Dashboard/Valor de ranking", 13, 18, "semibold"],
    ]) await localRefinedTextStyle(ctx, key, name, size, line, weight);
}

async function refineBoundGeometry(ctx, parent, key, oldSpecs, newSpecs, geometry = null) {
    const node = executiveBoundLayer(parent, key);
    const prior = readExecutiveBinding(node, oldSpecs.get(key));
    const metadata = getMeta(node, "exec_applied");
    if (metadata !== snapshot(prior)) {
        throw new Error("Campo agregado alterado manualmente: " + key + ". Fotografia preservada.");
    }
    if (geometry) editExecutiveGeometry(ctx, node, geometry.before, geometry.after);
    ctx.undo.push(async () => {
        await writeExecutiveBinding(ctx, node, prior);
        setMeta(node, "exec_applied", metadata);
    });
    await bindExecutive(ctx, node, key, newSpecs);
    return node;
}

async function refineHeaderInstance(ctx, card) {
    const header = directLayer(card, "Cabeçalho", "INSTANCE");
    await refineTextStyle(ctx, slotText(header, "Título"), "chartTitle", "execChartTitle");
    await refineTextStyle(ctx, slotText(header, "Subtítulo"), "secondary", "execText");
}

async function refineExecutiveHeaderAndKpis(ctx, content) {
    await refineExecText(ctx, content, "Título", "pageTitle", "execTitle", { x: 0, y: 0, width: 540 }, { width: 650 });
    await refineExecText(ctx, content, "Subtítulo", "subtitle", "execSubtitle", { x: 0, y: 34, width: 680 }, { y: 40, width: 760 });
    await refineExecText(ctx, content, "Contexto", "secondary", "execText", { x: 760, width: 400 }, { x: 920 });
    for (const [name, x] of [["Período de compra", 0], ["UF do cadastro", 294], ["Abrir filtros", 490], ["Limpar filtros", 634]]) {
        editExecutiveGeometry(ctx, directLayer(content, name, "INSTANCE"), { x, y: 64 }, { y: 68 });
    }
    await refineExecText(ctx, content, "Contexto de filtros", "note", "execNote", { x: 770, y: 76, width: 390 },
        { x: 930, y: 80 });
    for (const [index, key] of ["kpi/value", "kpi/placed", "kpi/delivered", "kpi/ticket"].entries()) {
        const node = executiveBoundLayer(content, key);
        editExecutiveGeometry(ctx, node, { x: index * 294, y: 120, width: 278, height: 128 },
            { x: index * 334, y: 124, width: 318 });
    }
}

async function refineExecutiveMonthly(ctx, card, data, oldSpecs, newSpecs) {
    const former = EXEC_LAYOUT.monthly;
    const next = EXEC_REFINED_LAYOUT.monthly;
    editExecutiveGeometry(ctx, card, { x: 0, y: 264, width: 768, height: 260 },
        { y: 268, width: next.width, height: next.height });
    await refineHeaderInstance(ctx, card);
    const oldBand = former.plotWidth / data.months.length;
    const nextBand = next.plotWidth / data.months.length;
    const formerBase = former.plotY + former.plotHeight;
    const nextBase = next.plotY + next.plotHeight;
    const tickIndices = new Set([0, 4, 7, 10, 13, 16, 19, 22, 25]);
    const grid = directLayers(card, "Grade horizontal", 5);
    for (let index = 0; index <= 4; index++) {
        const oldY = former.plotY + former.plotHeight * index / 4;
        const newY = next.plotY + next.plotHeight * index / 4;
        editExecutiveGeometry(ctx, grid[index], { x: former.plotX, y: oldY, width: former.plotWidth, height: 1 },
            { x: next.plotX, y: newY, width: next.plotWidth, opacity: .65 });
        const label = executiveBoundLayer(card, "monthly/tick/" + index);
        moveText(ctx, label, { x: 12, y: oldY - 8, width: 38 }, { y: newY - 9, width: 44 });
        await refineTextStyle(ctx, label, "axis", "execNote");
    }
    for (const [index, month] of data.months.entries()) {
        const key = "monthly/" + month.key;
        const oldCenter = former.plotX + (index + .5) * oldBand;
        const center = next.plotX + (index + .5) * nextBand;
        const background = executiveBoundLayer(card, key + "/coverage");
        editExecutiveGeometry(ctx, background,
            { x: former.plotX + index * oldBand, y: former.plotY, width: oldBand, height: former.plotHeight },
            { x: next.plotX + index * nextBand, y: next.plotY, width: nextBand, height: next.plotHeight, opacity: .65 });
        await refineBoundGeometry(ctx, card, key + "/bar", oldSpecs, newSpecs, {
            before: { x: oldCenter - 8, width: 16 },
            after: { x: center - 10, width: 20, cornerRadius: 3 },
        });
        const marker = executiveBoundLayer(card, key + "/marker");
        moveText(ctx, marker, { x: oldCenter - 8, y: formerBase - 16, width: 16 },
            { x: center - 10, y: nextBase - 18, width: 20 });
        await refineTextStyle(ctx, marker, "axis", "execNote");
        if (tickIndices.has(index)) {
            const oldX = Math.min(former.width - 48, Math.max(16, oldCenter - 24));
            const newX = Math.min(next.width - 54, Math.max(16, center - 27));
            await refineExecText(ctx, card, "Mês " + month.label, "axis", "execNote",
                { x: oldX, y: formerBase + 9, width: 48 }, { x: newX, y: nextBase + 9, width: 54 });
        }
    }
    editExecutiveGeometry(ctx, directLayer(card, "Legenda de baixa cobertura", "RECTANGLE"),
        { x: 16, y: 232, width: 12, height: 12 }, { y: 222, opacity: .65 });
    await refineExecText(ctx, card, "Nota de cobertura", "note", "execNote",
        { x: 36, y: 230, width: 716 }, { y: 220, width: 823 });
}

async function refineExecutiveGrowth(ctx, card, oldSpecs, newSpecs) {
    editExecutiveGeometry(ctx, card, { x: 784, y: 264, width: 376, height: 260 },
        { x: 891, y: 268, width: 429, height: 248 });
    for (const [name, oldRole, newRole, before, after] of [
        ["Título", "chartTitle", "execChartTitle", { x: 16, y: 12, width: 344 }, { width: 397 }],
        ["Períodos", "secondary", "execText", { x: 16, y: 38, width: 344 }, { y: 40, width: 397 }],
        ["Medida", "secondary", "execText", { x: 216, y: 76, width: 144 }, { x: 250, width: 163 }],
        ["Medida volume", "secondary", "execText", { x: 16, y: 132, width: 164 }, { y: 135, width: 190 }],
        ["Medida ticket", "secondary", "execText", { x: 192, y: 132, width: 168 }, { x: 220, y: 135, width: 193 }],
        ["Título da decomposição", "note", "execNote", { x: 16, y: 156, width: 344 }, { y: 157, width: 397 }],
        ["Interpretação", "note", "execNote", { x: 16, y: 218, width: 344 }, { y: 220, width: 397 }],
    ]) await refineExecText(ctx, card, name, oldRole, newRole, before, after);
    for (const [key, oldRole, newRole, before, after] of [
        ["growth/value", "kpiValue", "execHighlight", { x: 16, y: 62, width: 192 }, { width: 220 }],
        ["growth/volume", "chartTitle", "execMetric", { x: 16, y: 108, width: 164 }, { width: 190 }],
        ["growth/ticket", "chartTitle", "execMetric", { x: 192, y: 108, width: 168 }, { x: 220, width: 193 }],
        ["growth/effects", "note", "execNote", { x: 16, y: 194, width: 344 }, { y: 195, width: 397 }],
    ]) {
        const node = executiveBoundLayer(card, key);
        moveText(ctx, node, before, after);
        await refineTextStyle(ctx, node, oldRole, newRole);
    }
    editExecutiveGeometry(ctx, directLayer(card, "Base da decomposição", "RECTANGLE"),
        { x: 16, y: 178, width: 344, height: 10 }, { width: 397, y: 180 });
    for (const key of ["growth/volume/bar", "growth/ticket/bar"]) {
        await refineBoundGeometry(ctx, card, key, oldSpecs, newSpecs, {
            before: { y: 178, height: 10 }, after: { y: 180 },
        });
    }
}

async function refineExecutiveRanking(ctx, card, oldSpecs, newSpecs, isCategory) {
    const group = isCategory ? "categories" : "states";
    const next = isCategory ? EXEC_REFINED_LAYOUT.categoryBar : EXEC_REFINED_LAYOUT.stateBar;
    const oldX = isCategory ? 176 : 72;
    const oldWidth = isCategory ? 226 : 330;
    editExecutiveGeometry(ctx, card, { x: isCategory ? 0 : 588, y: 540, width: 572, height: 222 },
        { x: isCategory ? 0 : 668, y: 532, width: 652, height: 230 });
    if (isCategory) {
        await refineExecText(ctx, card, "Título", "chartTitle", "execChartTitle", { x: 16, y: 12, width: 366 }, { width: 418 });
        await refineExecText(ctx, card, "Subtítulo", "secondary", "execText", { x: 16, y: 38, width: 540 }, { y: 40, width: 620 });
        const share = executiveBoundLayer(card, "categories/share");
        moveText(ctx, share, { x: 394, y: 16, width: 162 }, { x: 466, width: 170 });
        await refineTextStyle(ctx, share, "button", "execRankValue");
    } else await refineHeaderInstance(ctx, card);
    const subtitle = isCategory ? directLayer(card, "Subtítulo", "TEXT") : slotText(directLayer(card, "Cabeçalho", "INSTANCE"), "Subtítulo");
    const previousSubtitle = isCategory ? "Itens de pedidos entregues · R$" : "UF do cadastro · pedidos entregues · R$";
    if (subtitle.characters === previousSubtitle) {
        ctx.undo.push(() => overrideText(ctx, subtitle, previousSubtitle));
        await overrideText(ctx, subtitle, previousSubtitle + " · escala própria");
    }
    const tracks = directLayers(card, "Base da barra", 5);
    for (let index = 0; index < 5; index++) {
        const oldY = 64 + index * 28;
        const y = 68 + index * 30;
        const prefix = group + "/" + index;
        const label = executiveBoundLayer(card, prefix + "/label");
        moveText(ctx, label, { x: 16, y: oldY, width: oldX - 24 }, { y, width: next.x - 24 });
        await refineTextStyle(ctx, label, "secondary", "execText");
        // Oculta o trilho decorativo anterior, mantendo a camada para edição.
        editExecutiveGeometry(ctx, tracks[index], { x: oldX, y: oldY + 4, width: oldWidth, height: 10 },
            { visible: false });
        await refineBoundGeometry(ctx, card, prefix + "/bar", oldSpecs, newSpecs, {
            before: { x: oldX, y: oldY + 4, height: 10 },
            after: { x: next.x, y: y + 3, height: 12, cornerRadius: 3 },
        });
        const value = executiveBoundLayer(card, prefix + "/value");
        moveText(ctx, value, { x: 410, y: oldY, width: 146 }, { x: 484, y, width: 152 });
        await refineTextStyle(ctx, value, "secondary", "execRankValue");
    }
}

async function refineExecutiveWireframe(ctx, screen) {
    if (getMeta(screen, "exec_visual_revision") === "2") return;
    editExecutiveGeometry(ctx, directLayer(screen, "Sidebar", "RECTANGLE"),
        { x: 0, y: 0, width: 232, height: 810 }, { width: 72, cornerRadius: 16 });
    const identity = directLayer(screen, "Navegação", "TEXT");
    editExecutiveGeometry(ctx, identity, {}, { visible: false });
    const symbol = await logo(ctx, screen);
    symbol.x = 16; symbol.y = 28;
    const labels = directLayers(screen, "Item", 3);
    for (const [index, item] of NAV_ITEMS.entries()) {
        const row = directLayer(screen, "Navegação " + item.title, "RECTANGLE");
        editExecutiveGeometry(ctx, row, { x: 16, y: 96 + index * 52, width: 200, height: 44 },
            { x: 12, width: 48 });
        editExecutiveGeometry(ctx, labels[index], {}, { visible: false });
        const glyph = await icon(ctx, screen, item.icon, "textSecondary");
        glyph.x = 24; glyph.y = 106 + index * 52;
    }
    await refineExecText(ctx, screen, "Título", "pageTitle", "execTitle", { x: 256, y: 24, width: 540 }, { x: 96, width: 650 });
    await refineExecText(ctx, screen, "Subtítulo", "subtitle", "execSubtitle", { x: 256, y: 58, width: 540 }, { x: 96, y: 64, width: 760 });
    const boxes = [
        ["Período", 256, 88, 278, 40, 96, 92, 278, 40],
        ["UF", 550, 88, 180, 40, 390, 92, 180, 40],
        ["Filtros", 746, 88, 128, 40, 586, 92, 128, 40],
        ["Limpar", 890, 88, 120, 40, 730, 92, 120, 40],
        ["Valor vendido", 256, 144, 278, 128, 96, 148, 318, 128],
        ["Pedidos realizados", 550, 144, 278, 128, 430, 148, 318, 128],
        ["Pedidos entregues", 844, 144, 278, 128, 764, 148, 318, 128],
        ["Ticket médio", 1138, 144, 278, 128, 1098, 148, 318, 128],
        ["Evolução mensal · valor vendido", 256, 288, 768, 260, 96, 292, 875, 248],
        ["Crescimento e decomposição", 1040, 288, 376, 260, 987, 292, 429, 248],
        ["Top 5 categorias", 256, 564, 572, 222, 96, 556, 652, 230],
        ["Top 5 UFs", 844, 564, 572, 222, 764, 556, 652, 230],
    ];
    for (const [name, x, y, width, height, newX, newY, newWidth, newHeight] of boxes) {
        const box = directLayer(screen, name, "FRAME");
        editExecutiveGeometry(ctx, box, { x, y, width, height },
            { x: newX, y: newY, width: newWidth, height: newHeight });
        const label = directLayer(box, "Área", "TEXT");
        moveText(ctx, label, { width: width - 24 }, { width: newWidth - 24 });
    }
    ctx.undo.push(() => setMeta(screen, "exec_visual_revision", ""));
    setMeta(screen, "exec_visual_revision", "2");
}

async function addExecutiveOverlay(ctx, expanded, sidebar) {
    const overlay = await rectangle(ctx, expanded, "Área de fechamento · menu aberto", 232, 0, 1208, 810, "textPrimary");
    overlay.opacity = .10;
    setMeta(overlay, KEY, "executive/overlay");
    ctx.nodes.set("executive/overlay", overlay);
    expanded.appendChild(sidebar);
    return overlay;
}

async function refineExecutiveScreens(ctx, expanded, compact, content, data, oldSpecs, newSpecs) {
    const expandedSidebar = directLayer(expanded, "Sidebar expandida", "INSTANCE");
    const compactSidebar = directLayer(compact, "Sidebar compacta", "INSTANCE");
    const view = directLayer(compact, "Conteúdo compartilhado", "INSTANCE");
    if (content.parent !== expanded || expanded.children.length !== 2 || compact.children.length !== 2
        || (await view.getMainComponentAsync())?.id !== content.id) {
        throw new Error("Estrutura das telas alterada. Revise a composição antes de atualizar.");
    }
    if (expanded.width !== 1440 || expanded.height !== 810 || compact.width !== 1440 || compact.height !== 810) {
        throw new Error("Dimensões manuais das telas preservadas.");
    }
    // O master passa ao estado padrão. A instância existente passa ao estado sobreposto.
    const originalContent = { x: content.x, y: content.y };
    const originalView = { x: view.x, y: view.y };
    for (const node of [content, view]) {
        if (Math.abs(node.x - 256) > .1 || Math.abs(node.y - 24) > .1 || node.width !== 1160 || node.height !== 762) {
            throw new Error("Posição ou dimensão manual do conteúdo preservada.");
        }
    }
    ctx.undo.push(() => {
        expanded.insertChild(0, expandedSidebar);
        expanded.appendChild(content);
        compact.insertChild(0, compactSidebar);
        compact.appendChild(view);
        Object.assign(content, originalContent);
        Object.assign(view, originalView);
    });
    compact.appendChild(content);
    expanded.insertChild(0, view);
    editExecutiveGeometry(ctx, content, { width: 1160, height: 762 }, { x: 96, y: 24, width: 1320 });
    await refineExecutiveHeaderAndKpis(ctx, content);
    await refineExecutiveMonthly(ctx, directLayer(content, "Evolução comercial · monthly_performance", "FRAME"), data, oldSpecs, newSpecs);
    await refineExecutiveGrowth(ctx, directLayer(content, "Crescimento comercial · comparable_years", "FRAME"), oldSpecs, newSpecs);
    await refineExecutiveRanking(ctx, directLayer(content, "Categorias · category_performance", "FRAME"), oldSpecs, newSpecs, true);
    await refineExecutiveRanking(ctx, directLayer(content, "UFs · state_performance", "FRAME"), oldSpecs, newSpecs, false);
    editExecutiveGeometry(ctx, view, {}, { x: 96, y: 24, width: 1320, height: 762 });
    await addExecutiveOverlay(ctx, expanded, expandedSidebar);
    if (expanded.name === "Visão Executiva · Menu expandido") {
        editExecutiveGeometry(ctx, expanded, {}, { name: "Visão Executiva · Menu expandido (sobreposição)" });
    }
    if (compact.name === "Visão Executiva · Menu compacto") {
        editExecutiveGeometry(ctx, compact, {}, { name: "Visão Executiva · Menu compacto (padrão)" });
    }
    // Troca as posições apenas no arranjo original da galeria, preservando arranjos manuais.
    if (expanded.x === 32 && expanded.y === 32 && compact.x === 32 && compact.y === 866) {
        editExecutiveGeometry(ctx, expanded, { x: 32, y: 32 }, { y: 866 });
        editExecutiveGeometry(ctx, compact, { x: 32, y: 866 }, { y: 32 });
    }
    ctx.undo.push(() => setMeta(content, "exec_visual_revision", ""));
    setMeta(content, "exec_visual_revision", "2");
    if (!ctx.created.includes(content)) ctx.updated++;
}

async function reviseCompactGridSpec(ctx) {
    const sample = ctx.nodes.get("grid/desktop");
    if (sample && getMeta(sample, "grid_visual_revision") !== "2") {
        const content = directLayer(sample, "Conteúdo · 12 colunas", "FRAME");
        const overlay = directLayer(sample, "Área reservada à navegação", "RECTANGLE");
        const measure = directLayer(sample, "Medida", "TEXT");
        const note = directLayer(content, "Dimensões de módulos", "FRAME");
        const dimensions = directLayer(note, "Dimensões", "TEXT");
        const header = directLayer(note, "Cabeçalho", "TEXT");
        const oldDimensions = "Margem 24 · gutter 16 · coluna 82 px\n3 colunas: 278 px · 4: 376 px · 6: 572 px\n8: 768 px · 12: 1.160 px";
        const oldHeader = "Cabeçalho 56 px · filtros 40 px · KPI 128 px";
        if (dimensions.characters !== oldDimensions || header.characters !== oldHeader || measure.characters !== "232 px") {
            throw new Error("Anotação manual preservada no grid do design system. Revise antes da atualização.");
        }
        editExecutiveGeometry(ctx, content, { x: 256, y: 24, width: 1160, height: 762 },
            { x: COMPACT_GRID.x, width: COMPACT_GRID.contentWidth });
        const labels = directLayers(content, "Número da coluna", 12);
        for (let index = 0; index < GRID.columns; index++) {
            const oldX = index * (GRID.columnWidth + GRID.gutter);
            const x = index * (COMPACT_GRID.columnWidth + GRID.gutter);
            editExecutiveGeometry(ctx, directLayer(content, "Coluna " + (index + 1), "RECTANGLE"),
                { x: oldX, y: 0, width: GRID.columnWidth, height: 762 }, { x, width: COMPACT_GRID.columnWidth });
            moveText(ctx, labels[index], { x: oldX + 12, y: 8 }, { x: x + 12 });
        }
        editExecutiveGeometry(ctx, overlay, { x: 0, y: 0, width: 232, height: 810 },
            { x: 72, width: 160, opacity: .16 });
        ctx.undo.push(() => sample.insertChild(0, overlay));
        sample.appendChild(overlay);
        moveText(ctx, measure, { x: 86, y: 24, width: 130 }, { x: 12, width: 48 });
        editExecutiveGeometry(ctx, note, { width: 572, height: 160 }, { height: 184 });
        for (const [node, text] of [
            [measure, "72 px"],
            [dimensions, "Margem 24 · gutter 16 · coluna 95,33 px\n3 colunas: 318 px · 4: 429 px · 6: 652 px\n8: 875 px · 12: 1.320 px\nExpansão: +160 px, sobreposição de 136 px do conteúdo"],
            [header, "Cabeçalho 60 px · filtros 40 px · KPI 128 px"],
        ]) {
            const previous = node.characters;
            ctx.undo.push(() => overrideText(ctx, node, previous));
            await overrideText(ctx, node, text);
        }
        ctx.undo.push(() => setMeta(sample, "grid_visual_revision", ""));
        setMeta(sample, "grid_visual_revision", "2");
        ctx.updated++;
    }
    for (const [index] of NAV_ITEMS.entries()) {
        for (const compact of [false, true]) {
            const sidebar = ctx.nodes.get("nav/sidebar/" + index + "-" + compact);
            if (!sidebar) continue;
            const width = compact ? GRID.compact : GRID.expanded;
            const legacy = "Barra lateral de " + width + " px. Área de dados permanece com posicionamento fixo de 232 px no Power BI.";
            if (sidebar.description === legacy) {
                ctx.undo.push(() => { sidebar.description = legacy; });
                sidebar.description = "Barra lateral de " + width + " px. Conteúdo fixo em x=96; o menu expandido é uma sobreposição temporária no Power BI.";
            }
        }
    }
}

async function runExecutive(ctx, page, data) {
    // Atualiza os masters aprovados no próprio local da biblioteca antes de montar a tela.
    const library = ctx.api.root.children.find(item => item.name === PAGE_NAMES[1]);
    await ctx.api.setCurrentPageAsync(library);
    await refineKpiCards(ctx);
    await reviseCompactGridSpec(ctx);
    for (const key of ["principal", "secundario", "numerico", "monetario"]) {
        if (getMeta(executiveMaster(ctx, "kpi/cards/" + key), "kpi_visual_revision") !== "2") {
            throw new Error("KPI com ajuste manual a revisar: " + key + ". O componente foi preservado.");
        }
    }
    await prepareExecutiveRefinedStyles(ctx);
    await ctx.api.setCurrentPageAsync(page);
    const existingContent = ctx.nodes.get("executive/content");
    const refined = existingContent && getMeta(existingContent, "exec_visual_revision") === "2";
    const specs = executiveBindings(data, refined);
    const wireSection = ensureSection(ctx, page, "section/executive-wireframe", "Visão Executiva · Wireframe", 1680);
    const wireframe = await tile(ctx, wireSection, "executive/wireframe", "FRAME", () => buildExecutiveWireframe(ctx, wireSection));
    const designSection = ensureSection(ctx, page, "section/executive-design", "Visão Executiva · Alta fidelidade", 2000);

    const expanded = await tile(ctx, designSection, "executive/expanded", "FRAME", async () => {
        const screen = frame(ctx, designSection, "Visão Executiva · Menu expandido", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        const sidebar = placeInstance(ctx, screen, "nav/sidebar/0-false", "Sidebar expandida", 0, 0);
        if (refined) {
            const view = instance(ctx, screen, existingContent, "Conteúdo compartilhado");
            view.x = EXEC_REFINED_LAYOUT.content.x; view.y = EXEC_REFINED_LAYOUT.content.y;
            await addExecutiveOverlay(ctx, screen, sidebar);
            screen.insertChild(0, view);
            screen.name = "Visão Executiva · Menu expandido (sobreposição)";
        } else await buildExecutiveContent(ctx, screen, data, specs);
        return screen;
    });
    const content = ctx.nodes.get("executive/content");
    if (!content || content.type !== "COMPONENT") {
        throw new Error("Conteúdo compartilhado da Visão Executiva movido ou ausente.");
    }
    const tooltip = await tile(ctx, designSection, "executive/tooltip-example", "FRAME", async () => {
        const node = frame(ctx, designSection, "Tooltip · exemplo de um mês", 288, 154);
        await cardSurface(ctx, node, "surface", false);
        await positionText(ctx, node, "Título", "Tooltip de evolução · exemplo", 12, 8, 264, "chartTitle", "textPrimary");
        const sample = placeInstance(ctx, node, "chart/tooltip", "Tooltip do maior valor mensal", 12, 38);
        await bindExecutive(ctx, sample, "monthly/tooltip", specs);
        return node;
    });
    const compact = await tile(ctx, designSection, "executive/compact", "FRAME", async () => {
        if (refined) throw new Error("Estado compacto movido ou ausente; preserve o master no estado padrão.");
        const screen = frame(ctx, designSection, "Visão Executiva · Menu compacto", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        placeInstance(ctx, screen, "nav/sidebar/0-true", "Sidebar compacta", 0, 0);
        const view = instance(ctx, screen, content, "Conteúdo compartilhado");
        view.x = EXEC_LAYOUT.content.x; view.y = EXEC_LAYOUT.content.y;
        return screen;
    });
    if (content.parent !== (refined ? compact : expanded)) throw new Error("Master de conteúdo movido.");
    await refreshExecutiveBindings(ctx, content, tooltip, data, specs);
    await refineExecutiveWireframe(ctx, wireframe);
    if (!refined) {
        await refineExecutiveScreens(ctx, expanded, compact, content, data, specs, executiveBindings(data, true));
    }
    return compact;
}
