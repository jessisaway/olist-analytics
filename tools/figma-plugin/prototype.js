/* Interações do plugin clássico no Figma Desktop, independentes da geração visual. */

const PROTOTYPE_PAGES = ["executive", "products", "logistics"];

function prototypeFrame(ctx, page, key, width, height) {
    const node = ctx.nodes.get(key);
    if (!node || node.type !== "FRAME" || node.parent?.parent !== page || node.parent.type !== "SECTION"
        || (width !== undefined && (node.width !== width || node.height !== height))) {
        throw new Error("Frame aprovado ausente, movido ou com dimensões diferentes: " + key);
    }
    return node;
}

function prototypeBounds(node, screen) {
    const result = { x: 0, y: 0, width: node.width, height: node.height };
    for (let current = node; current !== screen; current = current.parent) {
        if (!current || current.visible === false || Math.abs(current.rotation || 0) > .01) {
            throw new Error("Controle invisível ou com geometria incompatível: " + node.name);
        }
        result.x += current.x;
        result.y += current.y;
    }
    if (result.x < -.01 || result.y < -.01 || result.x + result.width > screen.width + .01
        || result.y + result.height > screen.height + .01) {
        throw new Error("Controle fora do frame: " + node.name);
    }
    return Object.fromEntries(Object.entries(result).map(([key, value]) => [key, Math.round(value * 1000) / 1000]));
}

async function prototypeInstance(parent, master, direct = false) {
    const matches = [];
    for (const node of direct ? parent.children : parent.findAll(n => n.type === "INSTANCE")) {
        if (node.type === "INSTANCE" && (await node.getMainComponentAsync())?.id === master.id) matches.push(node);
    }
    if (matches.length !== 1) throw new Error("Instância aprovada ausente ou duplicada: " + master.name);
    return matches[0];
}

function prototypeSnapshot(content, tooltip, data, specs) {
    if (getMeta(content, "exec_snapshot") !== snapshot(data)) {
        throw new Error("Fotografia divergente em " + content.name + ". Revise a geração aprovada antes de configurar.");
    }
    const bindings = new Map();
    for (const root of [content, tooltip]) {
        for (const node of root.findAll(child => Boolean(getMeta(child, "exec_binding")))) {
            const key = getMeta(node, "exec_binding");
            if (!specs.has(key) || bindings.has(key)) throw new Error("Campo agregado incompatível: " + key);
            if (getMeta(node, "exec_applied") !== snapshot(readExecutiveBinding(node, specs.get(key)))) {
                throw new Error("Campo agregado editado: " + key + ". A alteração manual foi preservada.");
            }
            bindings.set(key, node);
        }
    }
    if (bindings.size !== specs.size) throw new Error("Campos agregados ausentes em " + content.name);
    return bindings;
}

async function prototypeScreens(ctx, page) {
    const data = [executiveSnapshot(), productsSnapshot(), logisticsSnapshot()];
    const specs = [executiveBindings(data[0], true), productsBindings(data[1]), logisticsBindings(data[2])];
    const screens = [];
    for (const [index, prefix] of PROTOTYPE_PAGES.entries()) {
        const compact = prototypeFrame(ctx, page, prefix + "/compact", 1440, 810);
        const expanded = prototypeFrame(ctx, page, prefix + "/expanded", 1440, 810);
        const tooltip = prototypeFrame(ctx, page, prefix + "/tooltip-example");
        const content = ctx.nodes.get(prefix + "/content");
        const area = EXEC_REFINED_LAYOUT.content;
        if (!content || content.type !== "COMPONENT" || content.parent !== compact
            || !Object.entries(area).every(([key, value]) => Math.abs(content[key] - value) < .01)) {
            throw new Error("Master de conteúdo incompatível: " + prefix);
        }
        const view = await prototypeInstance(expanded, content, true);
        if (!Object.entries(area).every(([key, value]) => Math.abs(view[key] - value) < .01)) {
            throw new Error("Conteúdo expandido deslocado: " + prefix);
        }
        const overlay = ctx.nodes.get(prefix + "/overlay");
        if (!overlay || overlay.parent !== expanded || overlay.type !== "RECTANGLE"
            || overlay.x !== 232 || overlay.y !== 0 || overlay.width !== 1208 || overlay.height !== 810) {
            throw new Error("Área de fechamento incompatível: " + prefix);
        }
        const navs = [];
        for (const [screen, isCompact] of [[compact, true], [expanded, false]]) {
            const sidebar = await prototypeInstance(screen, executiveMaster(ctx, "nav/sidebar/" + index + "-" + isCompact), true);
            if (sidebar.x !== 0 || sidebar.y !== 0 || sidebar.width !== (isCompact ? 72 : 232) || sidebar.height !== 810) {
                throw new Error("Sidebar incompatível: " + screen.name);
            }
            if (!isCompact && !(screen.children.indexOf(view) < screen.children.indexOf(overlay)
                && screen.children.indexOf(overlay) < screen.children.indexOf(sidebar))) {
                throw new Error("Ordem de sobreposição incompatível: " + screen.name);
            }
            const toggle = await prototypeInstance(sidebar, executiveMaster(ctx, "nav/toggle/" + (isCompact ? "expand" : "collapse")));
            const items = [];
            for (let target = 0; target < PROTOTYPE_PAGES.length; target++) {
                items.push(await prototypeInstance(sidebar, executiveMaster(ctx,
                    "nav/item/" + navId(target, isCompact, target === index ? "Selecionado" : "Padrão"))));
            }
            navs.push({ screen, toggle, items, isCompact });
        }
        const filters = await prototypeInstance(content, executiveMaster(ctx, "controls/open/Padrão"), true);
        const period = await prototypeInstance(content, executiveMaster(ctx, "filters/period/Aplicado"), true);
        const uf = await prototypeInstance(content, executiveMaster(ctx, "filters/uf/Padrão"), true);
        const bindings = prototypeSnapshot(content, tooltip, data[index], specs[index]);
        screens.push({ prefix, compact, expanded, tooltip, content, filters, overlay, navs, bindings,
            period: slotText(period, "Seleção do filtro").characters, uf: slotText(uf, "Seleção do filtro").characters });
    }
    const peak = data[0].months.filter(month => month.sold_cents !== null)
        .reduce((best, month) => month.sold_cents > best.sold_cents ? month : best);
    screens[0].tooltipKeys = ["monthly/" + peak.key + "/bar"];
    screens[1].tooltipKeys = ["products/items/0/bar"];
    screens[2].tooltipKeys = ["logistics/band/3/bar", "logistics/kpi/score", "logistics/kpi/delivery"];
    for (const screen of screens) {
        if (screen.period !== screens[0].period || screen.uf !== screens[0].uf
            || screen.tooltipKeys.some(key => !screen.bindings.has(key))) {
            throw new Error("Recortes ou amostras divergentes entre as telas aprovadas.");
        }
    }
    return screens;
}

function prototypeAction(destination, navigation = "NAVIGATE") {
    return { type: "NODE", destinationId: destination.id, navigation, transition: null };
}

function prototypeReactions(node) {
    if (typeof node.setReactionsAsync !== "function" || !Array.isArray(node.reactions)) {
        throw new Error("API de prototipação indisponível para " + node.name + ". Consulte a configuração manual.");
    }
    return JSON.parse(JSON.stringify(node.reactions));
}

function prototypeReactionSignature(reaction) {
    return snapshot({ trigger: reaction.trigger, actions: reaction.actions || [reaction.action] });
}

function prototypeMatches(reaction, desired) {
    const actions = reaction.actions || [reaction.action];
    const action = actions[0];
    return reaction.trigger?.type === "ON_CLICK" && actions.length === 1 && action?.type === desired.type
        && (desired.type !== "NODE" || (action.destinationId === desired.destinationId
            && action.navigation === desired.navigation && (action.transition ?? null) === desired.transition));
}

async function prototypeConnect(ctx, node, action) {
    const before = prototypeReactions(node);
    const clicks = before.filter(reaction => reaction.trigger?.type === "ON_CLICK");
    const metadata = getMeta(node, "prototype_applied");
    if (clicks.length === 1 && prototypeMatches(clicks[0], action)) {
        ctx.reused++;
        return;
    }
    if (clicks.length > 1 || (clicks.length === 1 && metadata !== prototypeReactionSignature(clicks[0]))
        || (clicks.length === 0 && metadata)) {
        throw new Error("Interação manual preservada em " + node.name + ". Revise o clique antes de reexecutar.");
    }
    const reaction = { trigger: { type: "ON_CLICK" }, actions: [action] };
    const next = clicks.length ? before.map(item => item === clicks[0] ? reaction : item) : [...before, reaction];
    ctx.undo.push(async () => {
        await node.setReactionsAsync(before);
        setMeta(node, "prototype_applied", metadata);
    });
    await node.setReactionsAsync(next);
    const applied = prototypeReactions(node).filter(item => item.trigger?.type === "ON_CLICK");
    if (applied.length !== 1 || !prototypeMatches(applied[0], action)) {
        throw new Error("A API não confirmou a conexão em " + node.name);
    }
    setMeta(node, "prototype_applied", prototypeReactionSignature(applied[0]));
    ctx.updated++;
}

function prototypeGeometry(node) {
    return snapshot(Object.fromEntries(["x", "y", "width", "height"].map(key => [key, Math.round(node[key] * 1000) / 1000])));
}

// Camadas de clique independentes evitam editar elementos internos de instâncias ou masters.
async function prototypeHotspot(ctx, screen, source, key, action) {
    for (const node of [source, ...(typeof source.findAll === "function" ? source.findAll(() => true) : [])]) {
        if (Array.isArray(node.reactions) && node.reactions.length) {
            throw new Error("Interação existente no controle " + source.name + ". Revise antes de criar a área de clique.");
        }
    }
    for (let parent = source.parent; parent && parent !== screen.parent; parent = parent.parent) {
        if (Array.isArray(parent.reactions) && parent.reactions.length) {
            throw new Error("Interação existente no contêiner " + parent.name + ". Revise antes de criar a área de clique.");
        }
    }
    const bounds = prototypeBounds(source, screen);
    let topLayer = source;
    while (topLayer.parent !== screen) topLayer = topLayer.parent;
    const id = "prototype/hotspot/" + key;
    let hotspot = ctx.nodes.get(id);
    if (hotspot) {
        if (hotspot.type !== "RECTANGLE" || hotspot.parent !== screen
            || screen.children.indexOf(hotspot) <= screen.children.indexOf(topLayer)
            || hotspot.visible === false || !Array.isArray(hotspot.fills)
            || hotspot.fills.length !== 1 || hotspot.fills[0].opacity !== 0
            || getMeta(hotspot, "prototype_geometry") !== prototypeGeometry(hotspot)) {
            throw new Error("Área de clique movida ou editada manualmente: " + id);
        }
        if (prototypeGeometry(hotspot) !== snapshot(bounds)) {
            const previous = JSON.parse(prototypeGeometry(hotspot));
            ctx.undo.push(() => {
                hotspot.resize(previous.width, previous.height);
                hotspot.x = previous.x; hotspot.y = previous.y;
                setMeta(hotspot, "prototype_geometry", snapshot(previous));
            });
            hotspot.resize(bounds.width, bounds.height);
            hotspot.x = bounds.x; hotspot.y = bounds.y;
            setMeta(hotspot, "prototype_geometry", prototypeGeometry(hotspot));
            ctx.updated++;
        }
    } else {
        hotspot = allocate(ctx, "createRectangle", screen);
        hotspot.name = "Interação · " + source.name;
        hotspot.resize(bounds.width, bounds.height);
        hotspot.x = bounds.x; hotspot.y = bounds.y;
        hotspot.fills = [{ ...solid(PALETTE.surface), opacity: 0 }];
        setMeta(hotspot, KEY, id);
        setMeta(hotspot, "prototype_geometry", prototypeGeometry(hotspot));
        ctx.nodes.set(id, hotspot);
    }
    await prototypeConnect(ctx, hotspot, action);
}

function prototypeOwn(ctx, node, key) {
    setMeta(node, KEY, key);
    ctx.nodes.set(key, node);
    return node;
}

async function prototypeFilterPanel(ctx, page, screen) {
    const section = ensureSection(ctx, page, "section/prototype", "Protótipo · painel de filtros", 1680);
    const key = "prototype/filters";
    const overlay = await tile(ctx, section, key, "FRAME", async () => {
        const root = frame(ctx, section, "Filtros · sobreposição demonstrativa", 1440, 810);
        const scrim = await rectangle(ctx, root, "Fechar filtros · área externa", 0, 0, 1440, 810, "textPrimary");
        scrim.opacity = .10;
        prototypeOwn(ctx, scrim, key + "/outside");
        const panel = await executiveCard(ctx, root, "Painel de filtros", 1016, 24, 400, 762);
        await positionText(ctx, panel, "Título", "Filtros", 24, 24, 280, "execTitle", "textPrimary");
        const close = frame(ctx, panel, "Fechar filtros", 40, 40);
        close.x = 336; close.y = 24;
        await cardSurface(ctx, close, "surface", false);
        close.cornerRadius = 8;
        placeInstance(ctx, close, "icons/clear", "Fechar", 8, 8);
        prototypeOwn(ctx, close, key + "/close");
        await positionText(ctx, panel, "Contexto", "Demonstração · fotografia histórica fixa", 24, 76, 352, "execSubtitle");
        await positionText(ctx, panel, "Período", "Período de compra", 24, 136, 352, "execChartTitle", "textPrimary");
        const period = placeInstance(ctx, panel, "filters/period/Aplicado", "Período aplicado", 24, 168);
        await overrideSlots(ctx, period, { "Seleção do filtro": screen.period });
        await positionText(ctx, panel, "UF", "UF do cadastro", 24, 236, 352, "execChartTitle", "textPrimary");
        const uf = placeInstance(ctx, panel, "filters/uf/Padrão", "UF padrão", 24, 268);
        await overrideSlots(ctx, uf, { "Seleção do filtro": screen.uf });
        await rectangle(ctx, panel, "Separador", 24, 336, 352, 1, "border");
        await positionText(ctx, panel, "Compatibilidade", "Filtros globais", 24, 356, 352, "execChartTitle", "textPrimary");
        await positionText(ctx, panel, "Explicação", "Compra e UF orientam os universos compatíveis de cada indicador.", 24, 388, 352, "execText");
        await positionText(ctx, panel, "Restrições", "Categoria, vendedor e status indisponíveis como filtros globais.",
            24, 446, 352, "execText", "warning");
        await positionText(ctx, panel, "Comparação fixa", "O comparativo histórico da Visão Executiva permanece fixo.",
            24, 504, 352, "execText");
        await positionText(ctx, panel, "Simulação", "Os valores permanecem fixos. Aplicar retorna à tela.", 24, 628, 352, "execText");
        placeInstance(ctx, panel, "controls/reset/Desabilitado", "Limpar · indisponível no recorte inicial", 24, 680);
        await positionText(ctx, panel, "Estado", "Recorte inicial", 24, 728, 160, "execNote");
        placeInstance(ctx, panel, "controls/primary/Padrão", "Aplicar filtros", 224, 680);
        prototypeOwn(ctx, panel, key + "/panel");
        return root;
    });
    const panel = ctx.nodes.get(key + "/panel");
    const outside = ctx.nodes.get(key + "/outside");
    const close = ctx.nodes.get(key + "/close");
    if (!panel || panel.parent !== overlay || !outside || outside.parent !== overlay
        || !close || close.parent !== panel || overlay.width !== 1440 || overlay.height !== 810
        || outside.x !== 0 || outside.y !== 0 || outside.width !== 1440 || outside.height !== 810
        || overlay.children.indexOf(outside) >= overlay.children.indexOf(panel)) {
        throw new Error("Painel de filtros movido ou incompatível.");
    }
    const period = await prototypeInstance(panel, executiveMaster(ctx, "filters/period/Aplicado"), true);
    const uf = await prototypeInstance(panel, executiveMaster(ctx, "filters/uf/Padrão"), true);
    if (slotText(period, "Seleção do filtro").characters !== screen.period
        || slotText(uf, "Seleção do filtro").characters !== screen.uf) {
        throw new Error("Seleção manual no painel de filtros preservada. Revise o recorte inicial.");
    }
    const apply = await prototypeInstance(panel, executiveMaster(ctx, "controls/primary/Padrão"), true);
    for (const node of [close, outside, apply]) await prototypeConnect(ctx, node, { type: "CLOSE" });
    return overlay;
}

async function runPrototype(ctx, page) {
    prepareRefinedDashboardLibrary(ctx, 0, ["principal", "secundario", "numerico", "monetario"]);
    const screens = await prototypeScreens(ctx, page);
    const filters = await prototypeFilterPanel(ctx, page, screens[0]);
    for (const [index, entry] of screens.entries()) {
        for (const nav of entry.navs) {
            const prefix = entry.prefix + "/" + (nav.isCompact ? "compact" : "expanded");
            await prototypeHotspot(ctx, nav.screen, nav.toggle, prefix + "/toggle",
                prototypeAction(nav.isCompact ? entry.expanded : entry.compact));
            for (const [target, item] of nav.items.entries()) {
                if (nav.isCompact && target === index) continue;
                await prototypeHotspot(ctx, nav.screen, item, prefix + "/nav/" + target,
                    prototypeAction(screens[target].compact));
            }
        }
        await prototypeConnect(ctx, entry.overlay, prototypeAction(entry.compact));
        await prototypeHotspot(ctx, entry.compact, entry.filters, entry.prefix + "/filters", prototypeAction(filters, "OVERLAY"));
        for (const [index, key] of entry.tooltipKeys.entries()) {
            await prototypeHotspot(ctx, entry.compact, entry.bindings.get(key), entry.prefix + "/tooltip/" + index,
                prototypeAction(entry.tooltip, "OVERLAY"));
        }
        await prototypeConnect(ctx, entry.tooltip, { type: "CLOSE" });
    }
    if (page.flowStartingPoints?.[0]?.nodeId !== screens[0].compact.id) {
        ctx.warnings.push("Defina a Visão Executiva compacta como ponto inicial no painel Prototype; frame selecionado.");
    }
    ctx.warnings.push("Confira no modo Apresentar: abertura de filtros, tooltips e fechamento. Dados fixos.");
    return screens[0].compact;
}
