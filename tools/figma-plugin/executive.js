/* Visão Executiva. Incorporado ao mesmo plugin pela preparação local da fotografia. */

const EXEC_LAYOUT = {
    content: { x: 256, y: 24, width: 1160, height: 762 },
    filtersY: 64, kpiY: 120, mainY: 264, rankingY: 540,
    monthly: { width: 768, height: 260, plotX: 58, plotY: 76, plotWidth: 692, plotHeight: 120 },
    growth: { x: 784, width: 376, height: 260 },
    ranking: { width: 572, height: 222, secondX: 588 },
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

function executiveBindings(data) {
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

    const plot = EXEC_LAYOUT.monthly;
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
    const shareWidth = 344 * growth.volume_share;
    geometry("growth/volume/bar", { width: Math.max(.01, shareWidth), visible: shareWidth > 0,
        name: "Efeito volume · " + currencyPt(growth.volume_effect_cents) });
    geometry("growth/ticket/bar", { x: 16 + shareWidth, width: Math.max(.01, 344 - shareWidth),
        visible: growth.ticket_share > 0, name: "Efeito ticket · " + currencyPt(growth.ticket_effect_cents) });
    text("growth/effects", "Volume " + percentPt(growth.volume_share) + "  ·  Ticket " + percentPt(growth.ticket_share));
    text("categories/share", "Top 5 · " + percentPt(data.categories[4].cumulative_share));
    for (const [group, rows, width] of [["categories", data.categories, 226], ["states", data.states, 330]]) {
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

async function runExecutive(ctx, page, data) {
    const specs = executiveBindings(data);
    const wireSection = ensureSection(ctx, page, "section/executive-wireframe", "Visão Executiva · Wireframe", 1680);
    await tile(ctx, wireSection, "executive/wireframe", "FRAME", () => buildExecutiveWireframe(ctx, wireSection));
    const designSection = ensureSection(ctx, page, "section/executive-design", "Visão Executiva · Alta fidelidade", 2000);
    const expanded = await tile(ctx, designSection, "executive/expanded", "FRAME", async () => {
        const screen = frame(ctx, designSection, "Visão Executiva · Menu expandido", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        placeInstance(ctx, screen, "nav/sidebar/0-false", "Sidebar expandida", 0, 0);
        await buildExecutiveContent(ctx, screen, data, specs);
        return screen;
    });
    const content = ctx.nodes.get("executive/content");
    if (!content || content.parent !== expanded || content.type !== "COMPONENT") {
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
    await refreshExecutiveBindings(ctx, content, tooltip, data, specs);
    await tile(ctx, designSection, "executive/compact", "FRAME", async () => {
        const screen = frame(ctx, designSection, "Visão Executiva · Menu compacto", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        placeInstance(ctx, screen, "nav/sidebar/0-true", "Sidebar compacta", 0, 0);
        const view = instance(ctx, screen, content, "Conteúdo compartilhado");
        view.x = EXEC_LAYOUT.content.x; view.y = EXEC_LAYOUT.content.y;
        return screen;
    });
    return expanded;
}
