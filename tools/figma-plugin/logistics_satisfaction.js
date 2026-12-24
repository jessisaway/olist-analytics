/* Logística e Satisfação. Agregados das consultas aprovadas, em elementos nativos. */

function logisticsSnapshot() {
    if (typeof LOGISTICS_SNAPSHOT === "undefined" || !LOGISTICS_SNAPSHOT) {
        throw new Error("Prepare as fotografias pelo script prepare_executive_data.py e importe o manifesto local.");
    }
    const data = LOGISTICS_SNAPSHOT;
    if (data.schema !== 1 || data.bands.length !== 5 || data.states.length !== 4
        || data.distribution.length !== 5 || data.ratings.length !== 5) {
        throw new Error("Fotografia incompatível com Logística e Satisfação.");
    }
    return data;
}

const LOGISTICS_BANDS = ["No prazo ou antes", "1–3 dias", "4–7 dias", "8–14 dias", "15+ dias"];

function logisticsBindings(data) {
    const specs = new Map();
    const text = (key, characters) => specs.set(key, { kind: "text", characters });
    const geometry = (key, values) => specs.set(key, { kind: "geometry", ...values });
    const slots = (key, values) => specs.set(key, { kind: "slots", values });
    const d = data.delivery;
    const s = data.satisfaction;
    const c = data.comparison;
    slots("logistics/period", { "Seleção do filtro": data.period.start + " – " + data.period.end });
    slots("logistics/kpi/delivery", {
        "Rótulo": "Prazo médio de entrega", "Valor": numberPt(d.avg_delivery_days, 2) + " dias",
        "Contexto ou comparação": numberPt(d.eligible_orders) + " entregas classificáveis",
    });
    slots("logistics/kpi/late", {
        "Rótulo": "Taxa de atraso", "Valor": percentPt(d.late_rate),
        "Contexto ou comparação": numberPt(d.late) + " / " + numberPt(d.eligible_orders) + " classificáveis",
    });
    slots("logistics/kpi/score", {
        "Rótulo": "Nota média por avaliação", "Valor": numberPt(s.avg_score, 2),
        "Contexto ou comparação": numberPt(s.reviews) + " respostas · todos os status",
    });
    slots("logistics/kpi/punctual", {
        "Rótulo": "Entregas no prazo ou antes", "Valor": percentPt(d.on_time_rate),
        "Contexto ou comparação": numberPt(d.on_time) + " / " + numberPt(d.eligible_orders) + " classificáveis",
    });
    for (const [index, row] of data.bands.entries()) {
        const key = "logistics/band/" + index;
        const height = row.negative_rate * 120;
        text(key + "/label", LOGISTICS_BANDS[index]);
        specs.set(key + "/value", {kind: "text", characters: percentPt(row.negative_rate), y: 192 - height - 20});
        geometry(key + "/bar", { y: 192 - height, height: Math.max(.01, height), visible: height > 0,
            name: LOGISTICS_BANDS[index] + " · " + percentPt(row.negative_rate) + " negativas · "
                + numberPt(row.eligible) + " pedidos · " + numberPt(row.reviews) + " respostas válidas" });
    }
    text("logistics/comparison/ratio", numberPt(c.ratio, 2) + "×");
    text("logistics/comparison/difference", "+" + numberPt(c.difference * 100, 2) + " p.p.");
    for (const [key, row] of [["punctual", data.bands[0]], ["late", c.late]]) {
        const prefix = "logistics/comparison/" + key;
        text(prefix + "/rate", percentPt(row.negative_rate));
        text(prefix + "/score", "Nota média " + numberPt(row.avg_score, 2) + " / 5");
        text(prefix + "/reviews", numberPt(row.reviews) + " respostas");
    }
    const stateMaximum = Math.max(.25, Math.ceil(Math.max(...data.states.map(row => row.rate)) / .05) * .05);
    text("logistics/state/scale", "Taxa (0–" + numberPt(stateMaximum * 100) + "%)");
    for (const [index, row] of data.states.entries()) {
        const key = "logistics/state/" + index;
        text(key + "/uf", row.uf);
        text(key + "/rate", percentPt(row.rate));
        text(key + "/late", numberPt(row.late));
        text(key + "/eligible", numberPt(row.eligible));
        text(key + "/value", percentPt(row.value_share));
        geometry(key + "/bar", { width: Math.max(.01, 150 * row.rate / stateMaximum), visible: row.rate > 0,
            name: row.uf + " · " + numberPt(row.late) + " atrasos / " + numberPt(row.eligible) + " classificáveis" });
    }
    text("logistics/state/rj", "RJ: " + percentPt(data.regional.rj_late_share)
        + " dos atrasos e " + percentPt(data.regional.rj_value_share) + " do valor vendido.");
    const maximum = Math.max(20000, Math.ceil(Math.max(...data.distribution.map(row => row.orders)) / 20000) * 20000);
    for (let index = 0; index < 3; index++) {
        text("logistics/distribution/axis/" + index, numberPt(maximum * (2 - index) / 2000) + (index === 2 ? "" : " mil"));
    }
    for (const [index, row] of data.distribution.entries()) {
        const key = "logistics/distribution/" + index;
        const height = 95 * row.orders / maximum;
        const label = row.end === null ? row.start + "+ dias" : row.start + "–" + row.end + " dias";
        text(key + "/label", label);
        specs.set(key + "/value", {kind: "text", characters: numberPt(row.orders), y: 170 - height - 18});
        geometry(key + "/bar", { y: 170 - height, height: Math.max(.01, height), visible: height > 0,
            name: label + " · " + numberPt(row.orders) + " entregas" });
    }
    text("logistics/distribution/summary", "Mediana " + numberPt(d.median_delivery_days)
        + " dias · P95 " + numberPt(d.p95_delivery_days) + " dias");
    const sample = data.bands[3];
    slots("logistics/tooltip/delay", {
        "Categoria": "8 a 14 dias de atraso", "Medida": percentPt(sample.negative_rate) + " negativas",
        "População": numberPt(sample.eligible) + " pedidos · " + numberPt(sample.reviews) + " respostas",
    });
    for (const [index, row] of data.ratings.entries()) {
        const key = "logistics/rating/" + index;
        text(key + "/label", "Nota " + row.review_score);
        text(key + "/value", numberPt(row.reviews));
        text(key + "/share", percentPt(row.share));
        geometry(key + "/bar", { width: Math.max(.01, 200 * row.share), visible: row.share > 0,
            name: "Nota " + row.review_score + " · " + numberPt(row.reviews) + " respostas" });
    }
    text("logistics/rating/summary", numberPt(s.reviews) + " respostas válidas · " + percentPt(s.negative_rate) + " negativas");
    text("logistics/rating/coverage", numberPt(s.reviewed_orders) + " pedidos · " + percentPt(s.review_coverage) + " cobertura");
    text("logistics/method/excluded", numberPt(d.delivered_orders - d.eligible_orders) + " excluídos: "
        + numberPt(d.missing_dates) + " sem datas · " + numberPt(d.inconsistent_dates) + " inconsistentes");
    text("logistics/method/early", numberPt(d.early) + " antecipadas · " + numberPt(d.on_estimated_day) + " no dia");
    text("logistics/method/late", "Atrasados: média " + numberPt(d.avg_late_days, 2)
        + " dias · mediana " + numberPt(d.median_late_days) + " dias");
    return specs;
}

function prepareLogisticsLibrary(ctx) {
    prepareRefinedDashboardLibrary(ctx, 2, ["principal", "percentual", "avaliacao"]);
    for (const icon of ["clock", "alert", "check"]) executiveMaster(ctx, "icons/" + icon);
}

async function logisticsHeader(ctx, content, specs) {
    await positionText(ctx, content, "Título", "Logística e Satisfação", 0, 0, 650, "execTitle", "textPrimary");
    await positionText(ctx, content, "Subtítulo", "Desempenho das entregas e experiência do cliente.",
        0, 40, 760, "execSubtitle");
    const context = await positionText(ctx, content, "Contexto", "Fotografia histórica · dados de compra",
        920, 8, 400, "execText");
    context.textAlignHorizontal = "RIGHT";
    const period = placeInstance(ctx, content, "filters/period/Aplicado", "Período de compra", 0, 68);
    await bindExecutive(ctx, period, "logistics/period", specs);
    const uf = placeInstance(ctx, content, "filters/uf/Padrão", "UF do cadastro", 294, 68);
    await overrideSlots(ctx, uf, { "Seleção do filtro": "Todas as UFs" });
    placeInstance(ctx, content, "controls/open/Padrão", "Abrir filtros", 490, 68);
    placeInstance(ctx, content, "controls/reset/Desabilitado", "Limpar filtros", 634, 68);
    const note = await positionText(ctx, content, "Contexto de filtros", "Compra e UF · elegibilidade por indicador",
        930, 80, 390, "execNote");
    note.textAlignHorizontal = "RIGHT";
}

async function logisticsKpis(ctx, content, specs) {
    const cards = [
        ["principal", "delivery", "L01 · Prazo médio de entrega", "clock", "surface"],
        ["percentual", "late", "L04 · Taxa de atraso", "alert", "error"],
        ["avaliacao", "score", "L11 · Nota média por avaliação", null, null],
        ["percentual", "punctual", "L03 · Entregas no prazo", "check", "success"],
    ];
    for (const [index, [variant, key, name, icon, color]] of cards.entries()) {
        const node = placeInstance(ctx, content, "kpi/cards/" + variant, name, index * 334, 124);
        node.resize(318, 128);
        if (icon) {
            const badge = node.findOne(child => child.type === "FRAME" && child.name === "Fundo do ícone");
            const glyph = badge?.children.find(child => child.type === "INSTANCE");
            if (!glyph) throw new Error("Ícone reutilizável do cartão ausente.");
            glyph.swapComponent(executiveMaster(ctx, "icons/" + icon));
            const vector = glyph.findOne(child => child.type === "VECTOR");
            if (vector) await vector.setStrokeStyleIdAsync(ctx.paints[color].id);
            if (color !== "surface") {
                await fill(ctx, badge, color + "Subtle");
                await fill(ctx, slotText(node, "Valor"), color);
            }
        }
        await bindExecutive(ctx, node, "logistics/kpi/" + key, specs);
    }
}

async function logisticsBands(ctx, content, data, specs) {
    const card = await executiveCard(ctx, content, "Atraso e satisfação · satisfaction_by_delay", 0, 268, 875, 248);
    await productsChartHeader(ctx, card, "Avaliações negativas por faixa de atraso",
        "Respostas válidas de entregas classificáveis · notas 1 ou 2");
    for (let index = 0; index <= 4; index++) {
        const y = 72 + index * 30;
        await rectangle(ctx, card, "Linha de grade", 64, y, 795, 1, "border");
        const tick = await positionText(ctx, card, "Eixo percentual", (100 - 25 * index) + "%", 12, y - 8, 44, "execNote");
        tick.textAlignHorizontal = "RIGHT";
    }
    for (const [index] of data.bands.entries()) {
        const key = "logistics/band/" + index;
        const center = 64 + (index + .5) * 795 / 5;
        const color = index === 0 ? "success" : "error";
        const bar = await rectangle(ctx, card, "Faixa", center - 38, 72, 76, 1, color, 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        const value = await boundText(ctx, card, specs, key + "/value", center - 50, 72, 100, "execRankValue", color);
        value.textAlignHorizontal = "CENTER";
        const label = await boundText(ctx, card, specs, key + "/label", center - 78, 199, 156, "execText", "textPrimary");
        label.textAlignHorizontal = "CENTER";
    }
    await positionText(ctx, card, "Legenda", "Verde: no prazo ou antes · vermelho: atraso · faixas exclusivas",
        16, 224, 843, "execNote");
}

async function logisticsAssociation(ctx, content, specs) {
    const card = await executiveCard(ctx, content, "Associação · satisfaction_by_delay", 891, 268, 429, 248);
    await positionText(ctx, card, "Título", "Pontualidade e satisfação", 16, 12, 397, "execChartTitle", "textPrimary");
    await positionText(ctx, card, "Subtítulo", "Proporção de notas 1 ou 2 · respostas válidas", 16, 40, 397, "execText");
    await boundText(ctx, card, specs, "logistics/comparison/ratio", 16, 64, 195, "execHighlight", "error");
    await rightBoundText(ctx, card, specs, "logistics/comparison/difference", 220, 76, 193, "execMetric", "error");
    await positionText(ctx, card, "Interpretação", "Maior proporção observada entre atrasados", 16, 104, 397, "execText");
    for (const [index, [key, label, color]] of [
        ["punctual", "No prazo ou antes", "success"], ["late", "Atrasados", "error"],
    ].entries()) {
        const x = 16 + index * 204;
        const prefix = "logistics/comparison/" + key;
        await positionText(ctx, card, "Grupo", label, x, 128, 193, "execText", color);
        await boundText(ctx, card, specs, prefix + "/rate", x, 149, 193, "execMetric", color);
        await boundText(ctx, card, specs, prefix + "/score", x, 178, 193, "execText", "textPrimary");
        await boundText(ctx, card, specs, prefix + "/reviews", x, 198, 193, "execNote");
    }
    await positionText(ctx, card, "Limitação", "Associação observada · causalidade não estabelecida.", 16, 225, 397, "execNote");
}

async function logisticsStates(ctx, content, data, specs) {
    const card = await executiveCard(ctx, content, "Recortes regionais · operations_by_state", 0, 532, 652, 230);
    await productsChartHeader(ctx, card, "UFs prioritárias", "Recortes prioritários · ≥100 entregas classificáveis");
    await positionText(ctx, card, "UF", "UF", 16, 60, 38, "execNote");
    await boundText(ctx, card, specs, "logistics/state/scale", 58, 60, 150, "execNote");
    for (const [label, x, width] of [["Atrasos", 308, 85], ["Classificáveis", 408, 112], ["Valor (%)", 536, 100]]) {
        const header = await positionText(ctx, card, label, label, x, 60, width, "execNote");
        header.textAlignHorizontal = "RIGHT";
    }
    for (const [index] of data.states.entries()) {
        const key = "logistics/state/" + index;
        const y = 84 + index * 28;
        await boundText(ctx, card, specs, key + "/uf", 16, y, 36, "execRankValue", "textPrimary");
        const bar = await rectangle(ctx, card, "Taxa de atraso", 58, y + 3, 1, 12, "error", 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        await rightBoundText(ctx, card, specs, key + "/rate", 218, y, 78, "execRankValue", "error");
        await rightBoundText(ctx, card, specs, key + "/late", 308, y, 85);
        await rightBoundText(ctx, card, specs, key + "/eligible", 408, y, 112, "execText");
        await rightBoundText(ctx, card, specs, key + "/value", 536, y, 100, "execText");
    }
    await boundText(ctx, card, specs, "logistics/state/rj", 16, 205, 620, "execNote");
}

async function logisticsDistribution(ctx, content, data, specs) {
    const card = await executiveCard(ctx, content, "Prazos · delivery_distribution", 668, 532, 652, 230);
    await productsChartHeader(ctx, card, "Distribuição dos prazos", "Dias corridos · pedidos entregues classificáveis");
    for (let index = 0; index < 3; index++) {
        const y = 75 + index * 47.5;
        await rectangle(ctx, card, "Linha de grade", 64, y, 572, 1, "border");
        await rightBoundText(ctx, card, specs, "logistics/distribution/axis/" + index, 12, y - 8, 44, "execNote", "textSecondary");
    }
    for (const [index] of data.distribution.entries()) {
        const key = "logistics/distribution/" + index;
        const center = 64 + (index + .5) * 572 / 5;
        const bar = await rectangle(ctx, card, "Entregas por faixa", center - 29, 75, 58, 1, "primary", 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        const value = await boundText(ctx, card, specs, key + "/value", center - 45, 75, 90, "execRankValue", "textPrimary");
        value.textAlignHorizontal = "CENTER";
        const label = await boundText(ctx, card, specs, key + "/label", center - 53, 177, 106, "execText", "textPrimary");
        label.textAlignHorizontal = "CENTER";
    }
    await boundText(ctx, card, specs, "logistics/distribution/summary", 16, 205, 620, "execNote");
}

async function logisticsTooltips(ctx, section, data, specs) {
    const box = frame(ctx, section, "Tooltips · Logística e Satisfação", 440, 552);
    await fill(ctx, box, "background");
    const delay = await executiveCard(ctx, box, "Tooltip · faixa de atraso", 16, 12, 408, 142);
    await positionText(ctx, delay, "Título", "Tooltip de atraso · exemplo", 16, 12, 376, "execChartTitle", "textPrimary");
    const sample = placeInstance(ctx, delay, "chart/tooltip", "8 a 14 dias de atraso", 16, 36);
    await bindExecutive(ctx, sample, "logistics/tooltip/delay", specs);
    const ratings = await executiveCard(ctx, box, "Tooltip · distribuição de avaliações", 16, 166, 408, 242);
    await positionText(ctx, ratings, "Título", "Distribuição de avaliações", 16, 12, 376, "execChartTitle", "textPrimary");
    await boundText(ctx, ratings, specs, "logistics/rating/summary", 16, 38, 376, "execNote");
    for (const [index, row] of data.ratings.entries()) {
        const key = "logistics/rating/" + index;
        const color = row.review_score <= 2 ? "error" : row.review_score === 3 ? "warning" : "success";
        const y = 63 + index * 29;
        await boundText(ctx, ratings, specs, key + "/label", 16, y, 54, "execText", "textPrimary");
        const bar = await rectangle(ctx, ratings, "Participação das respostas", 76, y + 3, 1, 12, color, 3);
        await bindExecutive(ctx, bar, key + "/bar", specs);
        await rightBoundText(ctx, ratings, specs, key + "/value", 276, y, 55, "execRankValue", "textPrimary");
        await rightBoundText(ctx, ratings, specs, key + "/share", 337, y, 55, "execText", color);
    }
    await boundText(ctx, ratings, specs, "logistics/rating/coverage", 16, 215, 376, "execNote");
    const method = await executiveCard(ctx, box, "Tooltip · critérios logísticos", 16, 420, 408, 120);
    await positionText(ctx, method, "Título", "Critérios e prazos", 16, 10, 376, "execChartTitle", "textPrimary");
    await positionText(ctx, method, "Método", "Entrega comparada em dias corridos de calendário.", 16, 34, 376, "execNote");
    await boundText(ctx, method, specs, "logistics/method/excluded", 16, 55, 376, "execNote", "warning");
    await boundText(ctx, method, specs, "logistics/method/early", 16, 75, 376, "execNote");
    await boundText(ctx, method, specs, "logistics/method/late", 16, 95, 376, "execNote");
    return box;
}

async function logisticsContent(ctx, screen, data, specs) {
    const g = EXEC_REFINED_LAYOUT.content;
    const content = frame(ctx, screen, "Logística e Satisfação/Conteúdo", g.width, g.height, true);
    content.x = g.x; content.y = g.y;
    content.description = "Master compartilhado pelos estados de navegação. Fotografia agregada logística e satisfação.";
    setMeta(content, KEY, "logistics/content");
    ctx.nodes.set("logistics/content", content);
    await logisticsHeader(ctx, content, specs);
    await logisticsKpis(ctx, content, specs);
    await logisticsBands(ctx, content, data, specs);
    await logisticsAssociation(ctx, content, specs);
    await logisticsStates(ctx, content, data, specs);
    await logisticsDistribution(ctx, content, data, specs);
    return content;
}

async function logisticsWireframe(ctx, section) {
    const screen = frame(ctx, section, "Logística e Satisfação · Wireframe", GRID.width, GRID.height);
    await fill(ctx, screen, "background");
    placeInstance(ctx, screen, "nav/sidebar/2-true", "Sidebar compacta", 0, 0);
    await positionText(ctx, screen, "Título", "Logística e Satisfação", 96, 24, 650, "execTitle", "textPrimary");
    await positionText(ctx, screen, "Subtítulo", "Pontualidade, prazos e satisfação", 96, 64, 760, "execSubtitle");
    const boxes = [
        ["Período", 96, 92, 278, 40], ["UF", 390, 92, 180, 40],
        ["Filtros", 586, 92, 128, 40], ["Limpar", 730, 92, 120, 40],
        ["Prazo médio", 96, 148, 318, 128], ["Taxa de atraso", 430, 148, 318, 128],
        ["Nota média", 764, 148, 318, 128], ["Entregas no prazo", 1098, 148, 318, 128],
        ["Avaliações negativas por faixa de atraso", 96, 292, 875, 248],
        ["Pontualidade e satisfação", 987, 292, 429, 248],
        ["UFs prioritárias", 96, 556, 652, 230],
        ["Distribuição dos prazos", 764, 556, 652, 230],
    ];
    for (const [label, x, y, width, height] of boxes) {
        const box = await executiveCard(ctx, screen, label, x, y, width, height);
        await positionText(ctx, box, "Área", label, 12, 10, width - 24, "execText", "textPrimary");
    }
    return screen;
}

async function runLogisticsSatisfaction(ctx, page, data) {
    prepareLogisticsLibrary(ctx);
    const specs = logisticsBindings(data);
    const section = ensureSection(ctx, page, "section/logistics-satisfaction", "Logística e Satisfação", 2000);
    await tile(ctx, section, "logistics/wireframe", "FRAME", () => logisticsWireframe(ctx, section));
    const compact = await tile(ctx, section, "logistics/compact", "FRAME", async () => {
        const screen = frame(ctx, section, "Logística e Satisfação · Menu compacto (padrão)", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        placeInstance(ctx, screen, "nav/sidebar/2-true", "Sidebar compacta", 0, 0);
        await logisticsContent(ctx, screen, data, specs);
        return screen;
    });
    const content = ctx.nodes.get("logistics/content");
    if (!content || content.parent !== compact || content.type !== "COMPONENT") {
        throw new Error("Master de conteúdo de Logística e Satisfação movido ou ausente.");
    }
    const tooltip = await tile(ctx, section, "logistics/tooltip-example", "FRAME", () => logisticsTooltips(ctx, section, data, specs));
    await refreshExecutiveBindings(ctx, content, tooltip, data, specs);
    await tile(ctx, section, "logistics/expanded", "FRAME", async () => {
        const screen = frame(ctx, section, "Logística e Satisfação · Menu expandido (sobreposição)", GRID.width, GRID.height);
        await fill(ctx, screen, "background");
        const view = instance(ctx, screen, content, "Conteúdo compartilhado");
        view.x = EXEC_REFINED_LAYOUT.content.x; view.y = EXEC_REFINED_LAYOUT.content.y;
        const overlay = await rectangle(ctx, screen, "Área de fechamento · menu aberto", 232, 0, 1208, 810, "textPrimary");
        overlay.opacity = .10;
        setMeta(overlay, KEY, "logistics/overlay");
        ctx.nodes.set("logistics/overlay", overlay);
        placeInstance(ctx, screen, "nav/sidebar/2-false", "Sidebar expandida", 0, 0);
        return screen;
    });
    return compact;
}
