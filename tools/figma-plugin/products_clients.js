/* Produtos e Clientes. Reutiliza as funções de composição e fotografia da Visão Executiva. */

function productsSnapshot() {
    if (typeof PRODUCTS_SNAPSHOT === "undefined" || !PRODUCTS_SNAPSHOT) {
        throw new Error("Prepare as fotografias pelo script prepare_executive_data.py e importe o manifesto local.");
    }
    const data = PRODUCTS_SNAPSHOT;
    if (data.schema !== 1 || data.categories.length !== 5 || data.profile.length !== 3
        || data.categories.some((row, index) => row.item_rank !== index + 1)) {
        throw new Error("Fotografia incompatível com Produtos e Clientes.");
    }
    return data;
}

function productsBindings(data) {
    const specs = new Map();
    const text = (key, characters) => specs.set(key, { kind: "text", characters });
    const geometry = (key, values) => specs.set(key, { kind: "geometry", ...values });
    const slots = (key, values) => specs.set(key, { kind: "slots", values });
    const t = data.totals;
    slots("products/period", { "Seleção do filtro": data.period.start + " – " + data.period.end });
    slots("products/kpi/clients", {
        "Rótulo": "Clientes únicos", "Valor": numberPt(t.unique_customers),
        "Contexto ou comparação": "Identidades com compras entregues",
    });
    slots("products/kpi/items", {
        "Rótulo": "Itens vendidos", "Valor": numberPt(t.items_sold),
        "Contexto ou comparação": "Linhas de itens de pedidos entregues",
    });
    slots("products/kpi/recurrence", {
        "Rótulo": "Taxa de recorrência observada", "Valor": percentPt(t.recurrence_rate),
        "Contexto ou comparação": numberPt(t.recurring_customers) + " / " + numberPt(t.unique_customers) + " clientes",
    });
    slots("products/kpi/value", {
        "Rótulo": "Valor médio de produtos por cliente", "Valor": currencyPt(t.value_per_customer_cents),
        "Contexto ou comparação": "Clientes elegíveis com valor conhecido",
    });

    const maximum = Math.max(...data.categories.map(row => row.items_sold));
    for (const [index, row] of data.categories.entries()) {
        const key = "products/items/" + index;
        text(key + "/label", row.label);
        text(key + "/value", numberPt(row.items_sold));
        text(key + "/rank", row.value_rank + "º");
        geometry(key + "/bar", {
            width: Math.max(.01, 380 * row.items_sold / maximum),
            name: row.label + " · " + numberPt(row.items_sold) + " itens · "
                + numberPt(row.orders_with_category) + " pedidos distintos · " + row.value_rank + "º em valor",
        });
    }
    text("products/items/watch", data.watches.label + ": " + data.watches.value_rank
        + "º em valor e " + data.watches.item_rank + "º em itens.");

    text("products/recurrence/rate", percentPt(t.recurrence_rate));
    text("products/recurrence/population", numberPt(t.recurring_customers) + " de " + numberPt(t.unique_customers) + " clientes");
    text("products/recurrence/one", numberPt(t.single_purchase));
    text("products/recurrence/multiple", numberPt(t.recurring_customers));
    text("products/recurrence/one-share", "1 compra · " + percentPt(t.single_share));
    text("products/recurrence/multiple-share", "2+ compras · " + percentPt(t.recurrence_rate));
    text("products/recurrence/average", "Frequência média: " + numberPt(t.purchase_frequency, 4) + " compra por cliente");
    const oneWidth = 397 * t.single_share;
    geometry("products/recurrence/one-bar", { width: Math.max(.01, oneWidth), visible: oneWidth > 0 });
    geometry("products/recurrence/multiple-bar", {
        x: 16 + oneWidth, width: Math.max(.01, 397 - oneWidth), visible: t.recurrence_rate > 0,
    });

    const concentration = data.concentration;
    text("products/concentration/top5", percentPt(concentration.top5_share));
    text("products/concentration/top18", percentPt(concentration.top18_share));
    text("products/concentration/groups", numberPt(concentration.groups) + " grupos · universo integral");
    const shares = [concentration.top5_share, concentration.middle_share, concentration.remaining_share];
    const groups = ["1–5", "6–18", "19–" + concentration.groups];
    let x = 16;
    for (const [index, share] of shares.entries()) {
        const key = "products/concentration/" + index;
        const width = 620 * share;
        geometry(key + "/bar", { x, width: Math.max(.01, width), visible: width > 0 });
        text(key + "/label", groups[index] + " · " + percentPt(share));
        x += width;
    }
    const maxProfile = Math.max(...data.profile.map(row => row.value_per_customer_cents));
    for (const [index, row] of data.profile.entries()) {
        const key = "products/profile/" + index;
        const label = row.orders === 1 ? "1 compra" : row.orders + " compras";
        text(key + "/label", label);
        text(key + "/clients", numberPt(row.customers) + " clientes");
        text(key + "/value", currencyPt(row.value_per_customer_cents));
        geometry(key + "/bar", { width: Math.max(.01, 310 * row.value_per_customer_cents / maxProfile),
            name: label + " · " + numberPt(row.customers) + " clientes · " + currencyPt(row.value_per_customer_cents) });
    }
    const leader = data.categories[0];
    slots("products/tooltip", {
        "Categoria": leader.label,
        "Medida": numberPt(leader.items_sold) + " itens",
        "População": numberPt(leader.orders_with_category) + " pedidos distintos · " + leader.value_rank + "º valor",
    });
    return specs;
}

function prepareRefinedDashboardLibrary(ctx, pageIndex, variants) {
    // A biblioteca está aprovada. Apenas consulta os estilos e componentes existentes.
    prepareExecutiveLibrary(ctx);
    for (const role of ["execTitle", "execSubtitle", "execChartTitle", "execText", "execNote",
        "execHighlight", "execMetric", "execRankValue"]) {
        const style = ctx.resources.get("style/text/" + role);
        if (!style || style.type !== "TEXT") {
            throw new Error("Estilo refinado ausente: " + role + ". Conclua a Visão Executiva antes da geração.");
        }
        ctx.textStyles[role] = style;
    }
    for (const key of ["nav/sidebar/" + pageIndex + "-false", "nav/sidebar/" + pageIndex + "-true"]) {
        if (!currentNavigation(executiveMaster(ctx, key))) {
            throw new Error("Navegação da página ainda precisa da revisão aprovada.");
        }
    }
    for (const variant of variants) {
        if (getMeta(executiveMaster(ctx, "kpi/cards/" + variant), "kpi_visual_revision") !== "2") {
            throw new Error("Cartão KPI ainda precisa da revisão aprovada: " + variant);
        }
    }
}

function prepareProductsLibrary(ctx) {
    prepareRefinedDashboardLibrary(ctx, 1, ["principal", "secundario", "percentual", "monetario"]);
    executiveMaster(ctx, "icons/users");
}

async function productsHeader(ctx, content, specs) {
    await positionText(ctx, content, "Título", "Produtos e Clientes", 0, 0, 650, "execTitle", "textPrimary");
    await positionText(ctx, content, "Subtítulo", "Desempenho das categorias e comportamento de compra.",
        0, 40, 760, "execSubtitle");
    const context = await positionText(ctx, content, "Contexto", "Fotografia histórica · dados de compra",
        920, 8, 400, "execText");
    context.textAlignHorizontal = "RIGHT";
    const period = placeInstance(ctx, content, "filters/period/Aplicado", "Período de compra", 0, 68);
    await bindExecutive(ctx, period, "products/period", specs);
    const uf = placeInstance(ctx, content, "filters/uf/Padrão", "UF do cadastro", 294, 68);
    await overrideSlots(ctx, uf, { "Seleção do filtro": "Todas as UFs" });
    placeInstance(ctx, content, "controls/open/Padrão", "Abrir filtros", 490, 68);
    placeInstance(ctx, content, "controls/reset/Desabilitado", "Limpar filtros", 634, 68);
    const note = await positionText(ctx, content, "Contexto de filtros", "Compra e UF · clientes com entregas",
        930, 80, 390, "execNote");
    note.textAlignHorizontal = "RIGHT";
}

async function productsKpis(ctx, content, specs) {
    const cards = [
        ["principal", "clients", "P01 · Clientes únicos"],
        ["secundario", "items", "C05 · Itens vendidos"],
        ["percentual", "recurrence", "P04 · Recorrência observada"],
        ["monetario", "value", "P06 · Valor por cliente"],
    ];
    for (const [index, [variant, key, name]] of cards.entries()) {
        const node = placeInstance(ctx, content, "kpi/cards/" + variant, name, index * 334, 124);
        node.resize(318, 128);
        if (variant === "principal") {
            // Troca nativa somente no ícone da instância; o master de KPI continua intacto.
            const badge = node.findOne(child => child.type === "FRAME" && child.name === "Fundo do ícone");
            const glyph = badge?.children.find(child => child.type === "INSTANCE");
            if (!glyph) throw new Error("Ícone reutilizável do cartão principal ausente.");
            glyph.swapComponent(executiveMaster(ctx, "icons/users"));
            const vector = glyph.findOne(child => child.type === "VECTOR");
            if (vector) await vector.setStrokeStyleIdAsync(ctx.paints.surface.id);
        }
        await bindExecutive(ctx, node, "products/kpi/" + key, specs);
    }
}

async function productsChartHeader(ctx, card, title, subtitle) {
    await executiveHeader(ctx, card, title, subtitle);
    await refineHeaderInstance(ctx, card);
}

async function rightBoundText(ctx, parent, specs, key, x, y, width, role = "execRankValue", color = "textPrimary") {
    const node = await boundText(ctx, parent, specs, key, x, y, width, role, color);
    node.textAlignHorizontal = "RIGHT";
    return node;
}

async function productsCategories(ctx, content, data, specs) {
    const card = await executiveCard(ctx, content, "Categorias · category_performance", 0, 268, 875, 248);
    await productsChartHeader(ctx, card, "Categorias por quantidade de itens", "Top 5 por itens · linhas de pedidos entregues");
    await positionText(ctx, card, "Cabeçalho de categoria", "Categoria", 16, 60, 188, "execNote");
    const items = await positionText(ctx, card, "Cabeçalho de itens", "Itens", 615, 60, 100, "execNote");
    items.textAlignHorizontal = "RIGHT";
    const rank = await positionText(ctx, card, "Cabeçalho de rank", "Posição em valor", 729, 60, 130, "execNote");
    rank.textAlignHorizontal = "RIGHT";
    for (const [index] of data.categories.entries()) {
        const key = "products/items/" + index;
        const y = 82 + index * 28;
        await boundText(ctx, card, specs, key + "/label", 16, y, 188, "execText", "textPrimary");
        const bar = await rectangle(ctx, card, "Itens vendidos", 220, y + 3, 1, 12, "primary", 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        await rightBoundText(ctx, card, specs, key + "/value", 615, y, 100);
        await rightBoundText(ctx, card, specs, key + "/rank", 729, y, 130, "execText");
    }
    await boundText(ctx, card, specs, "products/items/watch", 16, 222, 843, "execNote");
}

async function productsRecurrence(ctx, content, specs) {
    const card = await executiveCard(ctx, content, "Recorrência · customer_summary", 891, 268, 429, 248);
    await positionText(ctx, card, "Título", "Recorrência observada", 16, 12, 397, "execChartTitle", "textPrimary");
    await positionText(ctx, card, "Subtítulo", "Identidades com compras entregues · histórico", 16, 40, 397, "execText");
    await boundText(ctx, card, specs, "products/recurrence/rate", 16, 64, 220, "execHighlight", "primary");
    await positionText(ctx, card, "Medida", "2 ou mais compras", 244, 76, 169, "execText");
    await boundText(ctx, card, specs, "products/recurrence/population", 16, 104, 397, "execText");
    const one = await rectangle(ctx, card, "Clientes com uma compra", 16, 134, 1, 14, "secondary", 2);
    await bindExecutive(ctx, one, "products/recurrence/one-bar", specs);
    const multiple = await rectangle(ctx, card, "Clientes recorrentes", 16, 134, 1, 14, "primary", 2);
    await bindExecutive(ctx, multiple, "products/recurrence/multiple-bar", specs);
    await boundText(ctx, card, specs, "products/recurrence/one", 16, 158, 194, "execMetric", "textPrimary");
    await rightBoundText(ctx, card, specs, "products/recurrence/multiple", 220, 158, 193, "execMetric");
    await boundText(ctx, card, specs, "products/recurrence/one-share", 16, 186, 194, "execText");
    await rightBoundText(ctx, card, specs, "products/recurrence/multiple-share", 220, 186, 193, "execText", "primary");
    await boundText(ctx, card, specs, "products/recurrence/average", 16, 220, 397, "execNote");
}

async function productsConcentration(ctx, content, specs) {
    const card = await executiveCard(ctx, content, "Concentração · category_performance", 0, 532, 652, 230);
    await productsChartHeader(ctx, card, "Concentração comercial", "Participação acumulada no valor vendido · universo integral");
    await boundText(ctx, card, specs, "products/concentration/top5", 16, 66, 300, "execHighlight", "primary");
    await boundText(ctx, card, specs, "products/concentration/top18", 336, 66, 300, "execHighlight", "textPrimary");
    await positionText(ctx, card, "Medida 5", "Cinco maiores categorias", 16, 108, 300, "execText");
    await positionText(ctx, card, "Medida 18", "Dezoito maiores categorias", 336, 108, 300, "execText");
    const colors = ["primary", "secondary", "primarySubtle"];
    for (let index = 0; index < colors.length; index++) {
        const key = "products/concentration/" + index;
        const bar = await rectangle(ctx, card, "Faixa de participação", 16, 140, 1, 16, colors[index], 2);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        const legendX = 16 + index * 208;
        await rectangle(ctx, card, "Legenda de faixa", legendX, 174, 12, 12, colors[index], 2);
        await boundText(ctx, card, specs, key + "/label", legendX + 20, 171, 186, "execText", "textPrimary");
    }
    await boundText(ctx, card, specs, "products/concentration/groups", 16, 207, 620, "execNote");
}

async function productsProfile(ctx, content, data, specs) {
    const card = await executiveCard(ctx, content, "Perfil de compra · customer_frequency", 668, 532, 652, 230);
    await productsChartHeader(ctx, card, "Perfil por frequência de compra", "Valor médio de produtos por cliente · grupos de 1–3 compras");
    for (const [index] of data.profile.entries()) {
        const key = "products/profile/" + index;
        const y = 68 + index * 43;
        await boundText(ctx, card, specs, key + "/label", 16, y, 136, "execText", "textPrimary");
        await boundText(ctx, card, specs, key + "/clients", 16, y + 18, 136, "execNote");
        const bar = await rectangle(ctx, card, "Valor por cliente", 160, y + 10, 1, 12, "primary", 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        await rightBoundText(ctx, card, specs, key + "/value", 484, y + 7, 152);
    }
    await positionText(ctx, card, "Contexto", "Comparação descritiva · valor acumulado por cliente.", 16, 207, 620, "execNote");
}

async function productsContent(ctx, screen, data, specs) {
    const g = EXEC_REFINED_LAYOUT.content;
    const content = frame(ctx, screen, "Produtos e Clientes/Conteúdo", g.width, g.height, true);
    content.x = g.x; content.y = g.y;
    content.description = "Master compartilhado pelos estados da navegação. Fotografia agregada de produtos e clientes.";
    setMeta(content, KEY, "products/content");
    ctx.nodes.set("products/content", content);
    await productsHeader(ctx, content, specs);
    await productsKpis(ctx, content, specs);
    await productsCategories(ctx, content, data, specs);
    await productsRecurrence(ctx, content, specs);
    await productsConcentration(ctx, content, specs);
    await productsProfile(ctx, content, data, specs);
    return content;
}

async function productsWireframe(ctx, section) {
    const screen = frame(ctx, section, "Produtos e Clientes · Wireframe", GRID.width, GRID.height);
    await fill(ctx, screen, "background");
    placeInstance(ctx, screen, "nav/sidebar/1-true", "Sidebar compacta", 0, 0);
    await positionText(ctx, screen, "Título", "Produtos e Clientes", 96, 24, 650, "execTitle", "textPrimary");
    await positionText(ctx, screen, "Subtítulo", "Categorias, recorrência e perfil de compra", 96, 64, 760, "execSubtitle");
    const boxes = [
        ["Período", 96, 92, 278, 40], ["UF", 390, 92, 180, 40],
        ["Filtros", 586, 92, 128, 40], ["Limpar", 730, 92, 120, 40],
        ["Clientes únicos", 96, 148, 318, 128], ["Itens vendidos", 430, 148, 318, 128],
        ["Recorrência observada", 764, 148, 318, 128], ["Valor por cliente", 1098, 148, 318, 128],
        ["Categorias por itens + posição em valor", 96, 292, 875, 248],
        ["Recorrência e frequência", 987, 292, 429, 248],
        ["Concentração comercial", 96, 556, 652, 230],
        ["Perfil de compra", 764, 556, 652, 230],
    ];
    for (const [label, x, y, width, height] of boxes) {
        const box = await executiveCard(ctx, screen, label, x, y, width, height);
        await positionText(ctx, box, "Área", label, 12, 10, width - 24, "execText", "textPrimary");
    }
    return screen;
}

async function runProductsClients(ctx, page, data) {
    prepareProductsLibrary(ctx);
    const specs = productsBindings(data);
    const section = ensureSection(ctx, page, "section/products-clients", "Produtos e Clientes", 2000);
    await tile(ctx, section, "products/wireframe", "FRAME", () => productsWireframe(ctx, section));
    const compact = await tile(ctx, section, "products/compact", "FRAME", async () => {
        const screen = frame(ctx, section, "Produtos e Clientes · Menu compacto (padrão)", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        placeInstance(ctx, screen, "nav/sidebar/1-true", "Sidebar compacta", 0, 0);
        await productsContent(ctx, screen, data, specs);
        return screen;
    });
    const content = ctx.nodes.get("products/content");
    if (!content || content.parent !== compact || content.type !== "COMPONENT") {
        throw new Error("Master de conteúdo de Produtos e Clientes movido ou ausente.");
    }
    const tooltip = await tile(ctx, section, "products/tooltip-example", "FRAME", async () => {
        const box = frame(ctx, section, "Tooltip · categoria", 288, 154);
        await cardSurface(ctx, box, "surface", false);
        await positionText(ctx, box, "Título", "Tooltip de categoria · exemplo", 12, 8, 264, "chartTitle", "textPrimary");
        const sample = placeInstance(ctx, box, "chart/tooltip", "Categoria líder em itens", 12, 38);
        await bindExecutive(ctx, sample, "products/tooltip", specs);
        return box;
    });
    // Atualização conservadora da fotografia. O mesmo gerenciador já é usado na Visão Executiva.
    await refreshExecutiveBindings(ctx, content, tooltip, data, specs);
    await tile(ctx, section, "products/expanded", "FRAME", async () => {
        const screen = frame(ctx, section, "Produtos e Clientes · Menu expandido (sobreposição)", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        const view = instance(ctx, screen, content, "Conteúdo compartilhado");
        view.x = EXEC_REFINED_LAYOUT.content.x; view.y = EXEC_REFINED_LAYOUT.content.y;
        const overlay = await rectangle(ctx, screen, "Área de fechamento · menu aberto", 232, 0, 1208, 810, "textPrimary");
        overlay.opacity = .10;
        setMeta(overlay, KEY, "products/overlay");
        ctx.nodes.set("products/overlay", overlay);
        placeInstance(ctx, screen, "nav/sidebar/1-false", "Sidebar expandida", 0, 0);
        return screen;
    });
    return compact;
}
