/* Olist Analytics — plugin clássico para Figma Design (JavaScript puro). */
"use strict";

const FILE_NAME = "Olist Analytics — Dashboard UI Design";
const PAGE_NAMES = ["01 — Referências", "02 — Design System", "03 — Dashboard"];
const NAMESPACE = "olistanalyticsui";
const KEY = "stable_id";
const PALETTE = Object.freeze({
    sidebar: "#4C3AC7",
    primary: "#6950DB",
    secondary: "#A69AF5",
    primarySubtle: "#EFEBFC",
    background: "#F5F4FA",
    surface: "#FFFFFF",
    textPrimary: "#201D2B",
    textSecondary: "#6B677C",
    border: "#E7E4EF",
    selected: "#3826A5",
    hover: "#5846CD",
    disabledSurface: "#EFEDF5",
    disabledText: "#6B677C",
    success: "#16734C",
    successSubtle: "#E9F7EE",
    warning: "#855300",
    warningSubtle: "#FFF4DC",
    error: "#B02F45",
    errorSubtle: "#FCECEF",
    info: "#235C9F",
    infoSubtle: "#EAF2FC",
    logisticsAdverse: "#B02F45",
    chart1: "#6950DB",
    chart2: "#087D77",
    chart3: "#996000",
    chart4: "#2D67A6",
    chart5: "#A54172",
    chart6: "#70697E",
});
const SPACE = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48, section: 64 };
const GRID = {
    width: 1440, height: 810, expanded: 232, compact: 72, margin: 24,
    gutter: 16, columns: 12, columnWidth: 82, contentWidth: 1160,
    headerHeight: 56, filterHeight: 40, kpiHeight: 128,
    radius: 12, controlRadius: 8, stroke: 1,
};
// Área útil padrão do dashboard com a navegação compacta e expansão sobreposta.
const COMPACT_GRID = {
    x: GRID.compact + GRID.margin,
    contentWidth: GRID.width - GRID.compact - 2 * GRID.margin,
    columnWidth: (GRID.width - GRID.compact - 2 * GRID.margin - (GRID.columns - 1) * GRID.gutter) / GRID.columns,
};
const TEXT_STYLES = {
    pageTitle: { name: "Título de página", size: 26, line: 32, weight: "bold" },
    subtitle: { name: "Subtítulo", size: 14, line: 20, weight: "regular" },
    sectionTitle: { name: "Título de seção", size: 20, line: 26, weight: "semibold" },
    chartTitle: { name: "Título de gráfico", size: 16, line: 22, weight: "semibold" },
    kpiValue: { name: "Valor de KPI", size: 28, line: 34, weight: "bold" },
    kpiLabel: { name: "Rótulo de KPI", size: 12, line: 16, weight: "medium" },
    body: { name: "Texto padrão", size: 14, line: 20, weight: "regular" },
    secondary: { name: "Texto secundário", size: 12, line: 18, weight: "regular" },
    axis: { name: "Eixos e legendas", size: 11, line: 16, weight: "regular" },
    tooltip: { name: "Tooltip", size: 12, line: 18, weight: "medium" },
    note: { name: "Nota metodológica", size: 11, line: 16, weight: "regular" },
    button: { name: "Controle", size: 12, line: 16, weight: "semibold" },
};
const NAV_ITEMS = [
    { title: "Visão Executiva", icon: "overview" },
    { title: "Produtos e Clientes", icon: "products" },
    { title: "Logística e Satisfação", icon: "logistics" },
];
const SHADOW = [{
    type: "DROP_SHADOW", color: { r: 0.125, g: 0.114, b: 0.169, a: 0.065 },
    offset: { x: 0, y: 2 }, radius: 8, spread: 0, visible: true, blendMode: "NORMAL",
}];
const COLUMN_GRID = [{
    pattern: "COLUMNS", alignment: "STRETCH", count: GRID.columns,
    gutterSize: GRID.gutter, offset: 0, visible: true,
    color: { r: 0.412, g: 0.314, b: 0.859, a: 0.10 },
}];

function rgb(hex) {
    const value = hex.replace("#", "");
    return { r: parseInt(value.slice(0, 2), 16) / 255,
        g: parseInt(value.slice(2, 4), 16) / 255,
        b: parseInt(value.slice(4, 6), 16) / 255 };
}

function solid(hex) {
    return { type: "SOLID", color: rgb(hex) };
}

function gradient() {
    return {
        type: "GRADIENT_LINEAR",
        gradientTransform: [[1, 0, 0], [0, 1, 0]],
        gradientStops: [
            { position: 0, color: { ...rgb(PALETTE.sidebar), a: 1 } },
            { position: 1, color: { ...rgb(PALETTE.primary), a: 1 } },
        ],
    };
}

function contrast(a, b) {
    const luminance = hex => {
        const channels = Object.values(rgb(hex)).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
    };
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + 0.05) / (values[1] + 0.05);
}

function getMeta(item, key = KEY) {
    return item.getSharedPluginData(NAMESPACE, key);
}

function setMeta(item, key, value) {
    item.setSharedPluginData(NAMESPACE, key, value);
}

function canonical(value) {
    if (Array.isArray(value)) return value.map(canonical);
    if (value && typeof value === "object") {
        return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
    }
    return value;
}

function snapshot(value) {
    return JSON.stringify(canonical(value));
}

function indexOwned(items) {
    const index = new Map();
    for (const item of items) {
        const id = getMeta(item);
        if (!id) continue;
        if (index.has(id)) throw new Error("Identificador duplicado: " + id + ". Revise as cópias antes de continuar.");
        index.set(id, item);
    }
    return index;
}

function createContext(api) {
    return {
        api, nodes: new Map(), resources: new Map(), created: [], undo: [],
        reused: 0, updated: 0, warnings: [], shelves: new Map(), paints: {},
        textStyles: {}, variables: {},
    };
}

function track(ctx, item) {
    ctx.created.push(item);
    return item;
}

function allocate(ctx, method, parent) {
    const item = track(ctx, ctx.api[method]());
    if (parent) parent.appendChild(item);
    return item;
}

// Somente objetos criados nesta execução são removidos em caso de erro.
async function rollback(ctx) {
    for (const restore of ctx.undo.reverse()) {
        try { await restore(); } catch (error) { ctx.warnings.push("Restauro parcial: " + error.message); }
    }
    for (const item of ctx.created.reverse()) {
        try {
            if (!item.removed) item.remove();
        } catch (error) {
            ctx.warnings.push("Não foi possível remover um objeto recém-criado: " + error.message);
        }
    }
}

async function preflight(ctx) {
    const api = ctx.api;
    if (api.editorType !== "figma" || api.mode !== "default") {
        throw new Error("Abra o arquivo no editor Figma Design com permissão de edição.");
    }
    if (api.root.name !== FILE_NAME) {
        throw new Error('Abra ou renomeie o arquivo para "' + FILE_NAME + '".');
    }
    const pages = [...api.root.children];
    if (pages.length > PAGE_NAMES.length) throw new Error("O projeto deve ter somente três páginas. Revise a estrutura manualmente.");
    for (const page of pages) await page.loadAsync();

    const assignment = new Map();
    const blank = [];
    for (const page of pages) {
        if (PAGE_NAMES.includes(page.name)) {
            if (assignment.has(page.name)) throw new Error("Página repetida: " + page.name);
            assignment.set(page.name, page);
        } else if (page.children.length === 0) {
            blank.push(page);
        } else {
            throw new Error('A página "' + page.name + '" tem conteúdo. Renomeie-a para a página de destino correta.');
        }
    }
    // Inspeciona elementos gerenciados em todas as páginas, inclusive se foram movidos.
    // Instâncias e seus descendentes não são proprietários de componentes ou frames.
    const insideInstance = node => {
        for (let parent = node; parent && parent.type !== "PAGE"; parent = parent.parent) {
            if (parent.type === "INSTANCE") return true;
        }
        return false;
    };
    const managed = pages.flatMap(page => page.findAll(node => Boolean(getMeta(node)) && !insideInstance(node)));
    ctx.nodes = indexOwned(managed);
    const resources = [
        ...await api.getLocalPaintStylesAsync(),
        ...await api.getLocalTextStylesAsync(),
        ...await api.getLocalEffectStylesAsync(),
        ...await api.getLocalGridStylesAsync(),
    ];
    try {
        resources.push(...await api.variables.getLocalVariableCollectionsAsync(),
            ...await api.variables.getLocalVariablesAsync());
    } catch (error) {
        ctx.variablesUnavailable = true;
        ctx.warnings.push("Variáveis locais indisponíveis; os estilos locais serão utilizados.");
    }
    ctx.resources = indexOwned(resources);

    // Fonte validada antes da primeira alteração do documento.
    const available = await api.listAvailableFontsAsync();
    ctx.availableFonts = available;
    for (const family of ["Inter", "Segoe UI", "Roboto", "Arial"]) {
        const options = available.map(f => f.fontName).filter(f => f.family === family);
        const pick = candidates => options.find(f => candidates.includes(f.style));
        const regular = pick(["Regular", "Normal"]);
        const medium = pick(["Medium"]) || regular;
        const semibold = pick(["Semi Bold", "Semibold", "SemiBold", "Bold"]) || medium;
        const bold = pick(["Bold", "Semi Bold", "Semibold"]) || semibold;
        if (!regular || !bold) continue;
        const fonts = { regular, medium, semibold, bold };
        try {
            for (const font of Object.values(fonts)) await api.loadFontAsync(font);
            ctx.fonts = fonts;
            ctx.fontFamily = family;
            break;
        } catch (error) { /* tenta a próxima família completa */ }
    }
    if (!ctx.fonts) throw new Error("Nenhuma fonte compatível foi localizada. Verifique Inter ou Segoe UI no editor.");
    if (ctx.fontFamily !== "Inter") ctx.warnings.push("Fonte alternativa utilizada: " + ctx.fontFamily);
    ctx.originalPages = pages;
    ctx.originalCurrent = api.currentPage;
    return { assignment, blank };
}

async function preparePages(ctx, plan) {
    const api = ctx.api;
    const original = ctx.originalPages.map(page => ({ page, name: page.name }));
    ctx.undo.push(() => {
        for (const entry of original) entry.page.name = entry.name;
        for (let i = 0; i < original.length; i++) api.root.insertChild(i, original[i].page);
    });
    const pages = [];
    for (const name of PAGE_NAMES) {
        const page = plan.assignment.get(name) || plan.blank.shift() || allocate(ctx, "createPage");
        page.name = name;
        pages.push(page);
    }
    for (let i = 0; i < pages.length; i++) {
        if (api.root.children[i] !== pages[i]) api.root.insertChild(i, pages[i]);
    }
    await api.setCurrentPageAsync(pages[1]);
    return pages[1];
}

async function resource(ctx, key, expectedType, spec, creator, readValue, writeValue) {
    const definition = snapshot(spec);
    let item = ctx.resources.get(key);
    if (item) {
        if (expectedType && item.type !== expectedType) throw new Error("Tipo inesperado do recurso " + key);
        ctx.reused++;
        const previous = getMeta(item, "definition");
        if (previous === definition) return item;
        if (!previous || getMeta(item, "applied") !== snapshot(readValue(item))) {
            ctx.warnings.push("Ajuste manual preservado em " + item.name);
            return item;
        }
        // Atualiza somente um recurso cuja definição mudou e cujo valor ainda é o aplicado anteriormente.
        const before = readValue(item);
        const metadata = getMeta(item, "applied");
        ctx.undo.push(() => {
            writeValue(item, before);
            setMeta(item, "definition", previous);
            setMeta(item, "applied", metadata);
        });
        await writeValue(item, spec);
        ctx.updated++;
    } else {
        item = track(ctx, creator());
        await writeValue(item, spec);
        setMeta(item, KEY, key);
        ctx.resources.set(key, item);
    }
    setMeta(item, "definition", definition);
    setMeta(item, "applied", snapshot(readValue(item)));
    return item;
}

async function prepareVariables(ctx) {
    if (ctx.variablesUnavailable) return;
    const api = ctx.api;
    const createdStart = ctx.created.length;
    try {
        const collectionKey = "variables/collection";
        let collection = ctx.resources.get(collectionKey);
        if (!collection) {
            collection = track(ctx, api.variables.createVariableCollection("Olist Analytics / Tokens"));
            setMeta(collection, KEY, collectionKey);
            ctx.resources.set(collectionKey, collection);
        } else {
            ctx.reused++;
        }
        const mode = collection.defaultModeId;
        const inputs = [
            ...Object.entries(PALETTE).map(([key, value]) => ({ name: "cor/" + key, type: "COLOR", value: rgb(value) })),
            ...Object.entries(SPACE).map(([key, value]) => ({ name: "espacamento/" + key, type: "FLOAT", value })),
        ];
        for (const input of inputs) {
            const key = "variables/" + input.name;
            const existing = ctx.resources.get(key);
            if (existing && (existing.resolvedType !== input.type || existing.variableCollectionId !== collection.id)) {
                ctx.warnings.push("Variável incompatível preservada: " + input.name);
                continue;
            }
            const variable = await resource(ctx, key, null, input.value,
                () => api.variables.createVariable(input.name, collection, input.type),
                item => item.valuesByMode[mode],
                (item, value) => item.setValueForMode(mode, value));
            ctx.variables[input.name] = variable;
        }
    } catch (error) {
        // Fallback apenas para recursos novos deste bloco. Recursos manuais nunca são removidos.
        const fresh = ctx.created.splice(createdStart);
        for (const item of fresh.reverse()) {
            const key = getMeta(item);
            try { if (!item.removed) item.remove(); } catch (failure) { ctx.warnings.push(failure.message); }
            if (key) ctx.resources.delete(key);
        }
        ctx.variables = {};
        ctx.warnings.push("Variáveis locais indisponíveis: " + error.message + ". Estilos de cor serão utilizados.");
    }
}

async function paintStyle(ctx, key, hex, useVariable = true) {
    let paint = solid(hex);
    const variable = ctx.variables["cor/" + key];
    if (useVariable && variable) {
        try { paint = ctx.api.variables.setBoundVariableForPaint(paint, "color", variable); }
        catch (error) { ctx.warnings.push("Vínculo de variável indisponível para " + key); }
    }
    const style = await resource(ctx, "style/paint/" + key, "PAINT", [paint],
        () => {
            const item = ctx.api.createPaintStyle();
            item.name = "Olist Analytics/Cor/" + key;
            return item;
        },
        item => item.paints, (item, value) => { item.paints = value; });
    ctx.paints[key] = style;
}

async function prepareStyles(ctx, testOnly) {
    if (testOnly) {
        await paintStyle(ctx, "teste", PALETTE.primary, false);
    } else {
        await prepareVariables(ctx);
        for (const [key, hex] of Object.entries(PALETTE)) await paintStyle(ctx, key, hex);
        ctx.paints.gradient = await resource(ctx, "style/paint/gradient", "PAINT", [gradient()],
            () => { const style = ctx.api.createPaintStyle(); style.name = "Olist Analytics/Cor/gradiente KPI"; return style; },
            item => item.paints, (item, value) => { item.paints = value; });
        ctx.shadowStyle = await resource(ctx, "style/effect/card", "EFFECT", SHADOW,
            () => { const style = ctx.api.createEffectStyle(); style.name = "Olist Analytics/Efeito/Cartão"; return style; },
            item => item.effects, (item, value) => { item.effects = value; });
        ctx.gridStyle = await resource(ctx, "style/grid/content", "GRID", COLUMN_GRID,
            () => { const style = ctx.api.createGridStyle(); style.name = "Olist Analytics/Grid/12 colunas"; return style; },
            item => item.layoutGrids, (item, value) => { item.layoutGrids = value; });
    }
    const definitions = testOnly ? { body: TEXT_STYLES.body, button: TEXT_STYLES.button } : TEXT_STYLES;
    for (const [key, spec] of Object.entries(definitions)) {
        const definition = { fontName: ctx.fonts[spec.weight], fontSize: spec.size,
            lineHeight: { unit: "PIXELS", value: spec.line } };
        const style = await resource(ctx, "style/text/" + key, "TEXT", definition,
            () => { const item = ctx.api.createTextStyle(); item.name = "Olist Analytics/Texto/" + spec.name; return item; },
            item => ({ fontName: item.fontName, fontSize: item.fontSize, lineHeight: item.lineHeight }),
            (item, value) => { item.fontName = value.fontName; item.fontSize = value.fontSize; item.lineHeight = value.lineHeight; });
        ctx.textStyles[key] = style;
    }
}

async function fill(ctx, node, token) {
    if (ctx.paints[token]) await node.setFillStyleIdAsync(ctx.paints[token].id);
    else node.fills = [token === "gradient" ? gradient() : solid(token === "teste" ? PALETTE.primary : PALETTE[token])];
}

async function stroke(ctx, node, token, weight = 1) {
    if (ctx.paints[token]) await node.setStrokeStyleIdAsync(ctx.paints[token].id);
    else node.strokes = [solid(PALETTE[token])];
    node.strokeWeight = weight;
    node.strokeAlign = node.type === "VECTOR" || node.type === "LINE" ? "CENTER" : "INSIDE";
}

function frame(ctx, parent, name, width, height, component = false) {
    const node = allocate(ctx, component ? "createComponent" : "createFrame", parent);
    node.name = name;
    node.resize(width, height);
    node.fills = [];
    node.clipsContent = false;
    return node;
}

function layout(node, direction, padding = 0, gap = 8, hugHeight = false) {
    const width = node.width;
    const height = node.height;
    node.layoutMode = direction;
    node.primaryAxisSizingMode = direction === "VERTICAL" && hugHeight ? "AUTO" : "FIXED";
    node.counterAxisSizingMode = "FIXED";
    node.paddingLeft = node.paddingRight = node.paddingTop = node.paddingBottom = padding;
    node.itemSpacing = gap;
    node.counterAxisAlignItems = direction === "HORIZONTAL" ? "CENTER" : "MIN";
    if (!hugHeight) node.resize(width, height);
}

function row(ctx, parent, name, width, height, gap = 8) {
    const node = frame(ctx, parent, name, width, height);
    layout(node, "HORIZONTAL", 0, gap);
    return node;
}

async function textNode(ctx, parent, role, characters, color = "textPrimary", width, type = "body") {
    const node = allocate(ctx, "createText", parent);
    const spec = TEXT_STYLES[type];
    // Um estilo existente pode ter recebido uma fonte manualmente. Carregue-a antes de editar o texto.
    const style = ctx.textStyles[type];
    const font = style ? style.fontName : ctx.fonts[spec.weight];
    await ctx.api.loadFontAsync(font);
    node.fontName = font;
    if (style) await node.setTextStyleIdAsync(style.id);
    else {
        node.fontSize = spec.size;
        node.lineHeight = { unit: "PIXELS", value: spec.line };
    }
    node.name = role;
    await fill(ctx, node, color);
    node.characters = characters;
    if (width !== undefined) {
        node.textAutoResize = "HEIGHT";
        node.resize(width, Math.max(node.height, 1));
    } else node.textAutoResize = "WIDTH_AND_HEIGHT";
    return node;
}

async function rectangle(ctx, parent, name, x, y, width, height, token, radius = 0) {
    const node = allocate(ctx, "createRectangle", parent);
    node.name = name;
    node.resize(width, height);
    node.x = x;
    node.y = y;
    node.cornerRadius = radius;
    await fill(ctx, node, token);
    return node;
}

async function cardSurface(ctx, node, token = "surface", shadow = true) {
    await fill(ctx, node, token);
    node.cornerRadius = GRID.radius;
    if (token === "surface") await stroke(ctx, node, "border", GRID.stroke);
    if (shadow && ctx.shadowStyle) await node.setEffectStyleIdAsync(ctx.shadowStyle.id);
}

function growBounds(ctx, node, width, height) {
    if (width === node.width && height === node.height) return;
    const before = { width: node.width, height: node.height };
    if (!ctx.created.includes(node)) {
        // Uma ampliação não desloca grupos vizinhos nem encobre conteúdo manual.
        if (node.type === "SECTION") {
            const intersects = (other, w, h) =>
                node.x < other.x + other.width && node.x + w > other.x
                && node.y < other.y + other.height && node.y + h > other.y;
            if (node.parent.children.some(child => child !== node && Number.isFinite(child.width)
                && intersects(child, width, height) && !intersects(child, before.width, before.height))) {
                throw new Error("Espaço insuficiente ao ampliar " + node.name + ". Mova a seção antes de atualizar.");
            }
        }
        ctx.undo.push(() => node.resizeWithoutConstraints(before.width, before.height));
    }
    node.resizeWithoutConstraints(width, height);
}

// Galeria em prateleiras. Elementos já existentes conservam suas posições.
function place(ctx, section, node) {
    let cursor = ctx.shelves.get(section.id);
    if (!cursor) {
        const others = section.children.filter(child => child !== node);
        const bottom = Math.max(0, ...others.map(child => child.y + child.height));
        cursor = { x: 32, y: Math.max(32, bottom + 24), rowHeight: 0 };
        ctx.shelves.set(section.id, cursor);
    }
    if (cursor.x + node.width > section.width - 32 && cursor.x > 32) {
        cursor.x = 32;
        cursor.y += cursor.rowHeight + 24;
        cursor.rowHeight = 0;
    }
    node.x = cursor.x;
    node.y = cursor.y;
    cursor.x += node.width + 24;
    cursor.rowHeight = Math.max(cursor.rowHeight, node.height);
    const width = Math.max(section.width, node.x + node.width + 32);
    const height = Math.max(section.height, node.y + node.height + 32);
    growBounds(ctx, section, width, height);
}

function ensureSection(ctx, page, key, name, width = 1680) {
    const existing = ctx.nodes.get(key);
    if (existing) {
        if (existing.parent !== page || existing.type !== "SECTION") throw new Error("Seção movida ou incompatível: " + key);
        ctx.reused++;
        return existing;
    }
    const maxY = Math.max(0, ...page.children.map(child => child.y + child.height));
    const section = allocate(ctx, "createSection", page);
    section.name = name;
    section.x = 0;
    section.y = maxY + SPACE.section;
    section.resizeWithoutConstraints(width, 160);
    setMeta(section, KEY, key);
    ctx.nodes.set(key, section);
    return section;
}

async function tile(ctx, section, key, type, builder) {
    const existing = ctx.nodes.get(key);
    if (existing) {
        if (existing.parent !== section || existing.type !== type) throw new Error("Elemento movido ou incompatível: " + key);
        ctx.reused++;
        return existing;
    }
    const node = await builder();
    setMeta(node, KEY, key);
    ctx.nodes.set(key, node);
    if (node.parent !== section) section.appendChild(node);
    place(ctx, section, node);
    return node;
}

async function variantSet(ctx, section, key, name, definitions, builder, columns = 3) {
    let set = ctx.nodes.get(key);
    const newSet = !set;
    if (set && (set.type !== "COMPONENT_SET" || set.parent !== section)) throw new Error("Conjunto movido: " + key);
    if (set) ctx.reused++;
    const createdVariants = [];
    for (const definition of definitions) {
        const memberKey = key + "/" + definition.id;
        const existing = ctx.nodes.get(memberKey);
        if (existing) {
            if (!set || existing.type !== "COMPONENT" || existing.parent !== set) throw new Error("Variante movida: " + memberKey);
            ctx.reused++;
            continue;
        }
        const node = await builder(definition);
        node.name = definition.name;
        setMeta(node, KEY, memberKey);
        ctx.nodes.set(memberKey, node);
        createdVariants.push(node);
    }
    if (newSet) {
        if (!createdVariants.length) throw new Error("Conjunto sem variantes: " + name);
        set = track(ctx, ctx.api.combineAsVariants(createdVariants, section));
        set.name = name;
        setMeta(set, KEY, key);
        ctx.nodes.set(key, set);
    } else {
        if (createdVariants.length && set.layoutMode !== "NONE") throw new Error("Conjunto com Auto Layout manual: " + name);
        for (const node of createdVariants) set.appendChild(node);
    }
    if (createdVariants.length) {
        const other = set.children.filter(node => !createdVariants.includes(node));
        const top = Math.max(32, ...other.map(node => node.y + node.height + 32));
        const cellWidth = Math.max(...createdVariants.map(n => n.width)) + 24;
        const cellHeight = Math.max(...createdVariants.map(n => n.height)) + 32;
        createdVariants.forEach((node, index) => {
            node.x = 24 + (index % columns) * cellWidth;
            node.y = top + Math.floor(index / columns) * cellHeight;
        });
        const width = Math.max(...set.children.map(n => n.x + n.width)) + 24;
        const height = Math.max(...set.children.map(n => n.y + n.height)) + 24;
        const targetWidth = newSet ? width : Math.max(width, set.width);
        const targetHeight = newSet ? height : Math.max(height, set.height);
        if (!newSet) {
            const overlaps = (other, w, h) => set.x < other.x + other.width && set.x + w > other.x
                && set.y < other.y + other.height && set.y + h > other.y;
            if (section.children.some(other => other !== set && overlaps(other, targetWidth, targetHeight)
                && !overlaps(other, set.width, set.height))) {
                throw new Error("Espaço insuficiente para novas variantes de " + name + ". Mova o conjunto antes de atualizar.");
            }
        }
        growBounds(ctx, set, targetWidth, targetHeight);
    }
    if (newSet) place(ctx, section, set);
    else if (createdVariants.length) {
        growBounds(ctx, section, Math.max(section.width, set.x + set.width + 32),
            Math.max(section.height, set.y + set.height + 32));
    }
    return set;
}

function instance(ctx, parent, component, name) {
    if (!component || component.type !== "COMPONENT") throw new Error("Componente não encontrado: " + name);
    const node = track(ctx, component.createInstance());
    setMeta(node, KEY, "");
    parent.appendChild(node);
    node.name = name;
    return node;
}


const ICON_PATHS = {
    overview: "M3 3H10V10H3Z M14 3H21V10H14Z M3 14H10V21H3Z M14 14H21V21H14Z",
    products: "M3 7L12 3L21 7V17L12 21L3 17Z M3 7L12 11L21 7 M12 11V21",
    logistics: "M2 5H15V16H2Z M15 9H19L22 12V16H15 M4 18L6 16L8 18L6 20Z M16 18L18 16L20 18L18 20Z",
    expand: "M3 4H21V20H3Z M8 4V20 M12 9L16 12L12 15",
    collapse: "M3 4H21V20H3Z M8 4V20 M16 9L12 12L16 15",
    calendar: "M3 5H21V21H3Z M7 2V8 M17 2V8 M3 10H21",
    location: "M12 22C8 17 4 13 4 9A8 8 0 0 1 20 9C20 13 16 17 12 22Z M12 6A3 3 0 1 1 12 12A3 3 0 1 1 12 6Z",
    chevron: "M5 8L12 15L19 8",
    filter: "M3 5H21L15 12V20L9 17V12Z",
    clear: "M5 5L19 19 M19 5L5 19",
    info: "M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2Z M12 10V17 M12 6V7",
    trend: "M3 18L9 12L13 15L21 5 M15 5H21V11",
    currency: "M12 2V22 M18 6H8A3 3 0 0 0 8 12H16A3 3 0 0 1 16 18H6",
    star: "M12 2L15 8L22 9L17 14L18 21L12 18L6 21L7 14L2 9L9 8Z",
    clock: "M12 2A10 10 0 1 1 12 22A10 10 0 1 1 12 2Z M12 6V12L16 14",
    alert: "M12 3L22 20H2Z M12 9V14 M12 17V18",
    check: "M3 12L9 18L21 6",
    users: "M9 3A4 4 0 1 1 9 11A4 4 0 1 1 9 3Z M2 21V18A7 7 0 0 1 16 18V21 M17 4A4 4 0 0 1 17 12 M17 14C20 14 22 17 22 20",
};
const ICON_LABELS = {
    overview: "Visão executiva", products: "Produtos", logistics: "Logística", expand: "Expandir", collapse: "Recolher",
    calendar: "Período", location: "UF", chevron: "Selecionar", filter: "Filtros", clear: "Limpar",
    info: "Informação", trend: "Evolução", currency: "Valor", star: "Avaliação", clock: "Prazo",
    alert: "Atenção", check: "Confirmação", users: "Clientes",
};

async function vectorIcon(ctx, parent, glyph, token = "textPrimary", size = 24) {
    const holder = frame(ctx, parent, "Ícone/" + glyph, size, size);
    const vector = allocate(ctx, "createVector", holder);
    vector.name = "Traço";
    vector.vectorPaths = [{ windingRule: "NONZERO", data: ICON_PATHS[glyph] }];
    vector.fills = [];
    const scale = Math.min((size - 6) / Math.max(vector.width, 1), (size - 6) / Math.max(vector.height, 1));
    vector.resizeWithoutConstraints(Math.max(vector.width * scale, .1), Math.max(vector.height * scale, .1));
    vector.x = (size - vector.width) / 2;
    vector.y = (size - vector.height) / 2;
    await stroke(ctx, vector, token, 1.8);
    vector.strokeCap = "ROUND";
    vector.strokeJoin = "ROUND";
    return holder;
}

async function icon(ctx, parent, glyph, token = "textPrimary") {
    const master = ctx.nodes.get("icons/" + glyph);
    if (!master) return vectorIcon(ctx, parent, glyph, token);
    const node = instance(ctx, parent, master, "Ícone/" + glyph);
    const vector = node.findOne(child => child.type === "VECTOR");
    if (vector) {
        if (ctx.paints[token]) await vector.setStrokeStyleIdAsync(ctx.paints[token].id);
        else vector.strokes = [solid(PALETTE[token])];
    }
    return node;
}

async function logo(ctx, parent) {
    const master = ctx.nodes.get("identity/symbol");
    if (master) return instance(ctx, parent, master, "Símbolo do estudo");
    const symbol = frame(ctx, parent, "Símbolo do estudo", 40, 40, true);
    symbol.cornerRadius = 10;
    await fill(ctx, symbol, "gradient");
    await rectangle(ctx, symbol, "Barra 1", 9, 23, 5, 8, "surface", 1.5);
    await rectangle(ctx, symbol, "Barra 2", 17, 17, 5, 14, "surface", 1.5);
    await rectangle(ctx, symbol, "Barra 3", 25, 9, 5, 22, "surface", 1.5);
    symbol.description = "Símbolo original de análise de dados do projeto de portfólio.";
    return symbol;
}

async function buildIdentity(ctx, section) {
    await tile(ctx, section, "identity/symbol", "COMPONENT", () => logo(ctx, section));
    await tile(ctx, section, "identity/wordmark", "COMPONENT", async () => {
        const node = frame(ctx, section, "Identidade/Assinatura", 344, 80, true);
        layout(node, "HORIZONTAL", 16, 12);
        await cardSurface(ctx, node);
        await logo(ctx, node);
        const copy = frame(ctx, node, "Nome e descrição", 256, 48);
        layout(copy, "VERTICAL", 0, 2);
        await textNode(ctx, copy, "Nome", "Olist Analytics", "textPrimary", 244, "sectionTitle");
        await textNode(ctx, copy, "Contexto", "Estudo de caso · Análise de Dados e BI", "textSecondary", 244, "secondary");
        return node;
    });
}

async function buildTokens(ctx, section) {
    for (const [key, hex] of Object.entries(PALETTE)) {
        await tile(ctx, section, "tokens/swatch/" + key, "FRAME", async () => {
            const tile = frame(ctx, section, "Cor/" + key, 152, 116);
            layout(tile, "VERTICAL", 8, 4);
            await cardSurface(ctx, tile, "surface", false);
            await rectangle(ctx, tile, "Amostra da cor", 0, 0, 136, 48, key, 6);
            const style = ctx.paints[key];
            const color = style.paints[0].color || rgb(hex);
            const displayedHex = "#" + [color.r, color.g, color.b].map(channel => Math.round(channel * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
            await textNode(ctx, tile, "Token", key, "textPrimary", 136, "button");
            await textNode(ctx, tile, "HEX", displayedHex, "textSecondary", 136, "note");
            return tile;
        });
    }
    await tile(ctx, section, "tokens/gradient", "FRAME", async () => {
        const node = frame(ctx, section, "Gradiente do KPI", 320, 116);
        layout(node, "VERTICAL", 12, 6);
        await cardSurface(ctx, node, "gradient", false);
        await textNode(ctx, node, "Nome", "Gradiente / KPI principal", "surface", 296, "chartTitle");
        await textNode(ctx, node, "Extremos", PALETTE.sidebar + " → " + PALETTE.primary, "surface", 296, "secondary");
        return node;
    });
}

async function buildTypography(ctx, section) {
    for (const [key, spec] of Object.entries(TEXT_STYLES)) {
        await tile(ctx, section, "typography/" + key, "FRAME", async () => {
            const sample = frame(ctx, section, "Texto/" + spec.name, 376, 96);
            layout(sample, "VERTICAL", 12, 4);
            await cardSurface(ctx, sample, "surface", false);
            await textNode(ctx, sample, "Exemplo", spec.name, "textPrimary", 352, key);
            await textNode(ctx, sample, "Especificação", ctx.fontFamily + " · " + spec.size + "/" + spec.line + " px", "textSecondary", 352, "note");
            return sample;
        });
    }
}

async function buildGrid(ctx, section) {
    await tile(ctx, section, "grid/desktop", "FRAME", async () => {
        const node = frame(ctx, section, "Especificação / Desktop 1440 × 810", GRID.width, GRID.height);
        await fill(ctx, node, "background");
        const overlay = await rectangle(ctx, node, "Área reservada à navegação", GRID.compact, 0, GRID.expanded - GRID.compact, 810, "sidebar");
        overlay.opacity = .16;
        await rectangle(ctx, node, "Largura compacta", 0, 0, GRID.compact, 810, "selected");
        const navText = await textNode(ctx, node, "Medida", "72 px", "surface", 48, "chartTitle");
        navText.x = 12; navText.y = 24;
        const content = frame(ctx, node, "Conteúdo · 12 colunas", COMPACT_GRID.contentWidth, GRID.height - 48);
        content.x = COMPACT_GRID.x;
        content.y = GRID.margin;
        if (ctx.gridStyle) await content.setGridStyleIdAsync(ctx.gridStyle.id);
        else content.layoutGrids = COLUMN_GRID;
        for (let i = 0; i < GRID.columns; i++) {
            const x = i * (COMPACT_GRID.columnWidth + GRID.gutter);
            await rectangle(ctx, content, "Coluna " + (i + 1), x, 0, COMPACT_GRID.columnWidth, content.height, "primarySubtle", 0);
            const label = await textNode(ctx, content, "Número da coluna", String(i + 1), "textSecondary", 36, "axis");
            label.x = x + 12; label.y = 8;
        }
        const note = frame(ctx, content, "Dimensões de módulos", 572, 184);
        note.x = 0; note.y = 72;
        layout(note, "VERTICAL", 16, 8);
        await cardSurface(ctx, note, "surface", false);
        await textNode(ctx, note, "Título", "Grid e módulos", "textPrimary", 540, "chartTitle");
        await textNode(ctx, note, "Dimensões", "Margem 24 · gutter 16 · coluna 95,33 px\n3 colunas: 318 px · 4: 429 px · 6: 652 px\n8: 875 px · 12: 1.320 px\nExpansão: +160 px, sobreposição de 136 px do conteúdo", "textSecondary", 540, "body");
        await textNode(ctx, note, "Cabeçalho", "Cabeçalho 60 px · filtros 40 px · KPI 128 px", "textSecondary", 540, "note");
        node.appendChild(overlay);
        setMeta(node, "grid_visual_revision", "2");
        return node;
    });
    await tile(ctx, section, "grid/spacing", "FRAME", async () => {
        const node = frame(ctx, section, "Escala de espaçamento", 572, 160);
        layout(node, "VERTICAL", 16, 8);
        await cardSurface(ctx, node, "surface", false);
        await textNode(ctx, node, "Título", "Espaçamento em px", "textPrimary", 540, "chartTitle");
        for (const [key, value] of Object.entries(SPACE)) {
            const r = row(ctx, node, key, 540, 12, 8);
            await rectangle(ctx, r, "Medida", 0, 0, value, 8, "primary", 2);
            await textNode(ctx, r, "Valor", key + " " + value, "textSecondary", 120, "axis");
        }
        // sete linhas de 16 px + título, padding e gaps
        node.resize(572, 256);
        return node;
    });
}

async function buildIcons(ctx, section) {
    for (const glyph of Object.keys(ICON_PATHS)) {
        await tile(ctx, section, "icons/" + glyph, "COMPONENT", async () => {
            const master = frame(ctx, section, "Ícone/" + ICON_LABELS[glyph], 24, 24, true);
            const view = await vectorIcon(ctx, master, glyph);
            view.x = 0; view.y = 0;
            master.description = ICON_LABELS[glyph] + " · vetor editável de 24 px.";
            return master;
        });
    }
}

const NAV_REVISION = "2";
const NAV_SELECTED_OPACITY = 0.18;
const NAV_TOGGLE_SIZE = 32;

function navId(pageIndex, compact, state) {
    return pageIndex + "-" + (compact ? "compacto" : "expandido") + "-" + state;
}

function markNavigation(ctx, node) {
    const previous = getMeta(node, "nav_visual_revision");
    if (!ctx.created.includes(node)) {
        ctx.undo.push(() => setMeta(node, "nav_visual_revision", previous));
        ctx.updated++;
    }
    setMeta(node, "nav_visual_revision", NAV_REVISION);
}

function skipNavigation(ctx, node) {
    ctx.warnings.push("Ajuste manual ou estrutura diferente preservada em " + node.name + " (" + getMeta(node) + ")");
}

function currentNavigation(node) {
    return getMeta(node, "nav_visual_revision") === NAV_REVISION;
}

// A camada translúcida usa os próprios tokens da paleta.
// A base violeta mantém a amostra legível também fora da sidebar.
function selectedNavigationPaints() {
    return [solid(PALETTE.sidebar), { ...solid(PALETTE.surface), opacity: NAV_SELECTED_OPACITY }];
}

async function setSelectedNavigation(node) {
    await node.setFillStyleIdAsync("");
    node.fills = selectedNavigationPaints();
    await node.setStrokeStyleIdAsync("");
    node.strokes = [];
}

function matchesLayout(node, direction, width, height, padding, gap) {
    return node.layoutMode === direction && node.width === width && node.height === height
        && node.primaryAxisSizingMode === "FIXED" && node.counterAxisSizingMode === "FIXED"
        && node.paddingLeft === padding && node.paddingRight === padding
        && node.paddingTop === padding && node.paddingBottom === padding && node.itemSpacing === gap;
}

function rememberLayout(ctx, node) {
    const keys = ["layoutMode", "primaryAxisSizingMode", "counterAxisSizingMode",
        "primaryAxisAlignItems", "counterAxisAlignItems", "paddingLeft", "paddingRight",
        "paddingTop", "paddingBottom", "itemSpacing"];
    const previous = Object.fromEntries(keys.map(key => [key, node[key]]));
    const { width, height } = node;
    ctx.undo.push(() => {
        Object.assign(node, previous);
        node.resize(width, height);
    });
}

function rememberSize(ctx, node) {
    const { width, height } = node;
    ctx.undo.push(() => node.resize(width, height));
}

async function prepareNavActiveStyle(ctx) {
    const fonts = ctx.availableFonts.map(item => item.fontName).filter(font => font.family === ctx.fontFamily);
    const preferred = ["Semi Bold", "Semibold", "SemiBold", "Demi Bold", "DemiBold", "Medium", "Bold"];
    const fontName = preferred.map(weight => fonts.find(font => font.style === weight)).find(Boolean)
        || ctx.fonts.semibold;
    if (!preferred.slice(0, 5).includes(fontName.style)) {
        ctx.warnings.push("Peso semibold indisponível para navegação; utilizado " + fontName.style + ".");
    }
    await ctx.api.loadFontAsync(fontName);
    const definition = { fontName, fontSize: 12, lineHeight: { unit: "PIXELS", value: 16 } };
    ctx.navActiveStyle = await resource(ctx, "style/text/navActive", "TEXT", definition,
        () => { const style = ctx.api.createTextStyle(); style.name = "Olist Analytics/Texto/Navegação ativa"; return style; },
        style => ({ fontName: style.fontName, fontSize: style.fontSize, lineHeight: style.lineHeight }),
        (style, value) => { style.fontName = value.fontName; style.fontSize = value.fontSize; style.lineHeight = value.lineHeight; });
}

async function setNavLabel(ctx, text, selected) {
    const style = selected ? ctx.navActiveStyle : ctx.textStyles.secondary;
    await ctx.api.loadFontAsync(style.fontName);
    await text.setTextStyleIdAsync(style.id);
}

async function refineExistingItem(ctx, node, def) {
    if (currentNavigation(node)) return;
    const selected = def.state === "Selecionado";
    const text = node.children.find(child => child.type === "TEXT");
    const legacyFill = ctx.paints[selected ? "selected" : def.state === "Hover" ? "hover" : "sidebar"].id;
    const expectedWidth = def.compact ? 48 : 200;
    if (getMeta(node, "nav_visual_revision")
        || !matchesLayout(node, "HORIZONTAL", expectedWidth, 44, def.compact ? 12 : 10, 8)
        || node.children.length !== (def.compact ? 1 : 2)
        || node.fillStyleId !== legacyFill
        || (selected && (node.strokeStyleId !== ctx.paints.surface.id || node.strokeWeight !== 1))
        || (!def.compact && (!text || text.textStyleId !== ctx.textStyles.button.id))) {
        skipNavigation(ctx, node);
        return;
    }
    if (selected) {
        const fillId = node.fillStyleId;
        const strokeId = node.strokeStyleId;
        ctx.undo.push(async () => {
            await node.setFillStyleIdAsync(fillId);
            await node.setStrokeStyleIdAsync(strokeId);
        });
        await setSelectedNavigation(node);
    }
    if (text) {
        const previous = text.textStyleId;
        await ctx.api.loadFontAsync(ctx.textStyles.button.fontName);
        ctx.undo.push(() => text.setTextStyleIdAsync(previous));
        await setNavLabel(ctx, text, selected);
    }
    markNavigation(ctx, node);
}

function configureToggle(node) {
    layout(node, "HORIZONTAL", 4, 0);
    node.primaryAxisAlignItems = "CENTER";
    node.resize(NAV_TOGGLE_SIZE, NAV_TOGGLE_SIZE);
}

async function refineExistingToggle(ctx, node, def) {
    if (currentNavigation(node)) return;
    const label = node.children.find(child => child.type === "TEXT");
    const legacyWidth = def.id === "expand" ? 48 : 200;
    if (getMeta(node, "nav_visual_revision")
        || !matchesLayout(node, "HORIZONTAL", legacyWidth, 40, 12, 8)
        || node.fillStyleId !== ctx.paints.selected.id
        || node.primaryAxisAlignItems !== "MIN" || node.counterAxisAlignItems !== "CENTER"
        || node.children.length !== (def.id === "expand" ? 1 : 2)
        || node.children[0]?.width !== 24 || node.children[0]?.height !== 24
        || (def.id === "collapse" && (!label || label.characters !== "Recolher menu" || !label.visible))) {
        skipNavigation(ctx, node);
        return;
    }
    rememberLayout(ctx, node);
    const previousStyle = node.fillStyleId;
    ctx.undo.push(() => node.setFillStyleIdAsync(previousStyle));
    if (label) {
        ctx.undo.push(() => { label.visible = true; });
        label.visible = false;
    }
    configureToggle(node);
    await fill(ctx, node, "hover");
    if (!node.description) {
        ctx.undo.push(() => { node.description = ""; });
        node.description = def.action;
    }
    markNavigation(ctx, node);
}

function configureSidebar(sidebar, group, brand, footer, compact) {
    const padding = compact ? 12 : 16;
    const inner = (compact ? GRID.compact : GRID.expanded) - 2 * padding;
    sidebar.cornerRadius = compact ? 16 : 20;
    sidebar.paddingTop = sidebar.paddingBottom = 24;
    sidebar.itemSpacing = 20;
    group.itemSpacing = 8;
    group.resize(inner, compact ? 252 : 220);
    layout(brand, compact ? "VERTICAL" : "HORIZONTAL", 0, 8);
    brand.primaryAxisAlignItems = "MIN";
    brand.counterAxisAlignItems = "CENTER";
    brand.resize(inner, compact ? 96 : 64);
    footer.counterAxisAlignItems = compact ? "CENTER" : "MIN";
    footer.resize(inner, compact ? 48 : 44);
}

async function refineExistingSidebar(ctx, node, def) {
    if (currentNavigation(node)) return;
    const { compact } = def;
    const width = compact ? GRID.compact : GRID.expanded;
    const padding = compact ? 12 : 16;
    const inner = width - 2 * padding;
    const [group, footer] = node.children;
    const [brand, toggle, ...items] = group?.children || [];
    const name = brand?.children.find(child => child.type === "TEXT");
    const footerLabel = footer?.children.find(child => child.type === "TEXT");
    const toggleMaster = ctx.nodes.get("nav/toggle/" + (compact ? "expand" : "collapse"));
    // Verifica a estrutura e as propriedades que serão editadas antes de qualquer alteração.
    // Renomeações e conteúdo manual das demais camadas são preservados.
    if (getMeta(node, "nav_visual_revision")
        || !currentNavigation(toggleMaster)
        || !matchesLayout(node, "VERTICAL", width, GRID.height, padding, 16)
        || node.cornerRadius !== 0 || node.primaryAxisAlignItems !== "SPACE_BETWEEN"
        || node.children.length !== 2 || group?.type !== "FRAME" || footer?.type !== "FRAME"
        || !matchesLayout(group, "VERTICAL", inner, 288, 0, 12)
        || !matchesLayout(brand || {}, "HORIZONTAL", inner, 56, 0, 8)
        || brand.children.length !== (compact ? 1 : 2)
        || brand.primaryAxisAlignItems !== "MIN" || brand.counterAxisAlignItems !== "CENTER"
        || brand.children[0]?.width !== 40 || brand.children[0]?.height !== 40
        || (!compact && (!name || name.width !== 148))
        || toggle?.type !== "INSTANCE" || (await toggle.getMainComponentAsync())?.id !== toggleMaster.id
        || ![compact ? 48 : 200, NAV_TOGGLE_SIZE].includes(toggle.width)
        || ![40, NAV_TOGGLE_SIZE].includes(toggle.height)
        || items.length !== NAV_ITEMS.length || items.some(item => item.type !== "INSTANCE" || item.width !== inner || item.height !== 44)
        || !matchesLayout(footer, "VERTICAL", inner, 56, 0, 4)
        || footer.counterAxisAlignItems !== "MIN" || footer.children.length !== 2 || (compact && (!footerLabel || footerLabel.textAlignHorizontal !== "LEFT"))) {
        skipNavigation(ctx, node);
        return;
    }
    for (const layer of [node, group, brand, footer]) rememberLayout(ctx, layer);
    const previousRadius = node.cornerRadius;
    ctx.undo.push(() => { node.cornerRadius = previousRadius; });
    rememberSize(ctx, toggle);
    ctx.undo.push(() => group.insertChild(1, toggle));
    if (name) {
        rememberSize(ctx, name);
        name.resize(112, name.height);
    }
    if (compact) {
        ctx.undo.push(() => { footerLabel.textAlignHorizontal = "LEFT"; });
        footerLabel.textAlignHorizontal = "CENTER";
    }
    brand.appendChild(toggle);
    toggle.resize(NAV_TOGGLE_SIZE, NAV_TOGGLE_SIZE);
    configureSidebar(node, group, brand, footer, compact);
    markNavigation(ctx, node);
}

async function buildNavigation(ctx, section) {
    await prepareNavActiveStyle(ctx);
    const navDefinitions = [];
    for (let index = 0; index < NAV_ITEMS.length; index++) {
        for (const compact of [false, true]) {
            for (const state of ["Padrão", "Selecionado", "Hover"]) {
                navDefinitions.push({
                    id: navId(index, compact, state), index, compact, state,
                    name: "Página=" + NAV_ITEMS[index].title + ", Menu=" + (compact ? "Compacto" : "Expandido") + ", Estado=" + state,
                });
            }
        }
    }
    await variantSet(ctx, section, "nav/item", "Navegação/Item", navDefinitions, async def => {
        const w = def.compact ? 48 : 200;
        const padding = def.compact ? 12 : 10;
        const item = frame(ctx, section, def.name, w, 44, true);
        layout(item, "HORIZONTAL", padding, 8);
        item.cornerRadius = GRID.controlRadius;
        const selected = def.state === "Selecionado";
        if (selected) await setSelectedNavigation(item);
        else await fill(ctx, item, def.state === "Hover" ? "hover" : "sidebar");
        await icon(ctx, item, NAV_ITEMS[def.index].icon, "surface");
        if (!def.compact) {
            const label = await textNode(ctx, item, "Página", NAV_ITEMS[def.index].title, "surface", 144, selected ? "button" : "secondary");
            if (selected) await setNavLabel(ctx, label, true);
        }
        markNavigation(ctx, item);
        return item;
    }, 6);
    for (const def of navDefinitions) await refineExistingItem(ctx, ctx.nodes.get("nav/item/" + def.id), def);

    const toggleDefs = [
        { id: "expand", name: "Ação=Expandir", glyph: "expand", action: "Expandir menu" },
        { id: "collapse", name: "Ação=Recolher", glyph: "collapse", action: "Recolher menu" },
    ];
    await variantSet(ctx, section, "nav/toggle", "Navegação/Controle de menu", toggleDefs, async def => {
        const node = frame(ctx, section, def.name, NAV_TOGGLE_SIZE, NAV_TOGGLE_SIZE, true);
        configureToggle(node);
        node.cornerRadius = 8;
        await fill(ctx, node, "hover");
        await icon(ctx, node, def.glyph, "surface");
        node.description = def.action;
        markNavigation(ctx, node);
        return node;
    }, 2);
    for (const def of toggleDefs) await refineExistingToggle(ctx, ctx.nodes.get("nav/toggle/" + def.id), def);

    const definitions = NAV_ITEMS.flatMap((page, index) => [false, true].map(compact => ({
        id: index + "-" + compact, index, compact,
        name: "Menu=" + (compact ? "Compacto" : "Expandido") + ", Página=" + page.title,
    })));
    await variantSet(ctx, section, "nav/sidebar", "Navegação/Sidebar", definitions, async def => {
        const w = def.compact ? GRID.compact : GRID.expanded;
        const pad = def.compact ? 12 : 16;
        const inner = w - pad * 2;
        const sidebar = frame(ctx, section, def.name, w, GRID.height, true);
        layout(sidebar, "VERTICAL", pad, 20);
        sidebar.primaryAxisAlignItems = "SPACE_BETWEEN";
        await fill(ctx, sidebar, "sidebar");
        const group = frame(ctx, sidebar, "Navegação e identidade", inner, def.compact ? 252 : 220);
        layout(group, "VERTICAL", 0, 8);
        const brand = frame(ctx, group, "Identidade", inner, def.compact ? 96 : 64);
        await logo(ctx, brand);
        if (!def.compact) {
            await textNode(ctx, brand, "Nome do estudo", "Olist Analytics", "surface", 112, "body");
        }
        const toggle = instance(ctx, brand, ctx.nodes.get("nav/toggle/" + (def.compact ? "expand" : "collapse")), "Recolhimento");
        toggle.resize(NAV_TOGGLE_SIZE, NAV_TOGGLE_SIZE);
        for (let index = 0; index < NAV_ITEMS.length; index++) {
            const key = "nav/item/" + navId(index, def.compact, index === def.index ? "Selecionado" : "Padrão");
            instance(ctx, group, ctx.nodes.get(key), NAV_ITEMS[index].title);
        }
        const footer = frame(ctx, sidebar, "Identificação do estudo", inner, def.compact ? 48 : 44);
        layout(footer, "VERTICAL", 0, 4);
        if (def.compact) {
            await icon(ctx, footer, "info", "surface");
            const label = await textNode(ctx, footer, "Identificação", "BI", "surface", 40, "note");
            label.textAlignHorizontal = "CENTER";
        } else {
            await textNode(ctx, footer, "Identificação", "Estudo de caso", "surface", inner, "button");
            await textNode(ctx, footer, "Descrição", "Análise de Dados e BI", "surface", inner, "secondary");
        }
        configureSidebar(sidebar, group, brand, footer, def.compact);
        sidebar.description = "Barra lateral de " + w + " px. Conteúdo fixo em x=96; o menu expandido é uma sobreposição temporária no Power BI.";
        markNavigation(ctx, sidebar);
        return sidebar;
    }, 4);
    for (const def of definitions) await refineExistingSidebar(ctx, ctx.nodes.get("nav/sidebar/" + def.id), def);
}

const KPI_DEFINITIONS = [
    { id: "principal", name: "Tipo=Principal", title: "Valor vendido dos produtos", value: "R$ 13,22 mi",
        unit: "", context: "Pedidos entregues · histórico", glyph: "currency", gradient: true, reference: "C04 · R$ 13.221.498,11" },
    { id: "secundario", name: "Tipo=Secundário", title: "Pedidos realizados", value: "99.441",
        unit: "", context: "Todos os status · histórico", glyph: "products", reference: "C01" },
    { id: "monetario", name: "Tipo=Monetário", title: "Ticket médio de produtos", value: "R$ 137,04",
        unit: "", context: "96.478 entregues com preço", glyph: "currency", reference: "C06" },
    { id: "numerico", name: "Tipo=Numérico", title: "Pedidos entregues", value: "96.478",
        unit: "pedidos", context: "Status entregue · histórico", glyph: "check", reference: "C02" },
    { id: "percentual", name: "Tipo=Percentual", title: "Taxa de atraso", value: "6,77%",
        unit: "", context: "6.534 / 96.447 classificáveis", glyph: "clock", reference: "L04" },
    { id: "avaliacao", name: "Tipo=Avaliação", title: "Nota média", value: "4,09",
        unit: "/ 5", context: "99.224 respostas válidas", glyph: "star", reference: "L11" },
    { id: "temporal", name: "Tipo=Variação válida", title: "Variação anual de valor", value: "+141,13%",
        unit: "", context: "Jan–ago/2018 vs. jan–ago/2017", glyph: "trend", reference: "C12" },
    { id: "ausencia", name: "Tipo=Sem dados", title: "Indicador indisponível", value: "—",
        unit: "", context: "Sem observações no recorte", glyph: "info", reference: "Demonstração de estado" },
];

// Estilos específicos de cartões e tela, sem modificar a tipografia dos demais componentes.
async function localRefinedTextStyle(ctx, key, name, size, line, weight) {
    const definition = { fontName: ctx.fonts[weight], fontSize: size, lineHeight: { unit: "PIXELS", value: line } };
    await ctx.api.loadFontAsync(definition.fontName);
    const style = await resource(ctx, "style/text/" + key, "TEXT", definition,
        () => { const item = ctx.api.createTextStyle(); item.name = "Olist Analytics/Texto/" + name; return item; },
        item => ({ fontName: item.fontName, fontSize: item.fontSize, lineHeight: item.lineHeight }),
        (item, value) => { item.fontName = value.fontName; item.fontSize = value.fontSize; item.lineHeight = value.lineHeight; });
    ctx.textStyles[key] = style;
    return style;
}

async function refineTextStyle(ctx, node, oldRole, newRole) {
    if (node.textStyleId !== ctx.textStyles[oldRole].id) {
        ctx.warnings.push("Estilo manual preservado em " + node.name);
        return;
    }
    const previous = node.textStyleId;
    // A alteração é aplicada apenas ao estilo; conteúdo e cor continuam editáveis.
    await ctx.api.loadFontAsync(ctx.textStyles[oldRole].fontName);
    await ctx.api.loadFontAsync(ctx.textStyles[newRole].fontName);
    ctx.undo.push(() => node.setTextStyleIdAsync(previous));
    await node.setTextStyleIdAsync(ctx.textStyles[newRole].id);
}

function setHorizontalFill(ctx, node) {
    const previous = node.layoutSizingHorizontal;
    ctx.undo.push(() => { if (previous) node.layoutSizingHorizontal = previous; });
    node.layoutSizingHorizontal = "FILL";
}

async function refineKpiCards(ctx) {
    await localRefinedTextStyle(ctx, "kpiCardLabel", "KPI/Cartão · rótulo", 13, 18, "medium");
    await localRefinedTextStyle(ctx, "kpiCardValue", "KPI/Cartão · valor", 32, 38, "bold");
    await localRefinedTextStyle(ctx, "kpiCardContext", "KPI/Cartão · contexto", 13, 18, "regular");
    for (const def of KPI_DEFINITIONS) {
        const node = ctx.nodes.get("kpi/cards/" + def.id);
        if (!node || getMeta(node, "kpi_visual_revision") === "2") continue;
        const [header, valueRow, context] = node.children;
        const [glyph, label] = header?.children || [];
        const value = valueRow?.children.find(child => child.type === "TEXT" && child.name === "Valor");
        if (getMeta(node, "kpi_visual_revision")
            || !matchesLayout(node, "VERTICAL", 278, 128, 16, 6)
            || node.children.length !== 3
            || header?.type !== "FRAME" || valueRow?.type !== "FRAME" || context?.type !== "TEXT"
            || !matchesLayout(header, "HORIZONTAL", 246, 24, 0, 8)
            || !matchesLayout(valueRow, "HORIZONTAL", 246, 34, 0, 8)
            || header.children.length !== 2 || glyph.type !== "INSTANCE" || glyph.width !== 24 || glyph.height !== 24
            || label.type !== "TEXT" || label.width !== 214 || context.width !== 246 || !value
            || label.textStyleId !== ctx.textStyles.kpiLabel.id || value.textStyleId !== ctx.textStyles.kpiValue.id
            || context.textStyleId !== ctx.textStyles.secondary.id) {
            ctx.warnings.push("Estrutura ou ajuste manual de KPI preservado: " + def.id);
            continue;
        }
        for (const layer of [node, header, valueRow]) rememberLayout(ctx, layer);
        rememberSize(ctx, label);
        rememberSize(ctx, context);
        node.paddingTop = node.paddingBottom = 12;
        node.itemSpacing = 4;
        header.resize(246, 32);
        label.resize(206, label.height);
        valueRow.resize(246, 40);
        const badge = frame(ctx, header, "Fundo do ícone", 32, 32);
        layout(badge, "HORIZONTAL", 4, 0);
        badge.cornerRadius = 12;
        if (def.gradient) badge.fills = [{ ...solid(PALETTE.surface), opacity: .18 }];
        else await fill(ctx, badge, "primarySubtle");
        ctx.undo.push(() => header.insertChild(0, glyph));
        badge.appendChild(glyph);
        // Ordem horizontal: rótulo à esquerda e ícone à direita, com largura responsiva.
        setHorizontalFill(ctx, header);
        setHorizontalFill(ctx, label);
        setHorizontalFill(ctx, valueRow);
        setHorizontalFill(ctx, context);
        await refineTextStyle(ctx, label, "kpiLabel", "kpiCardLabel");
        await refineTextStyle(ctx, value, "kpiValue", "kpiCardValue");
        await refineTextStyle(ctx, context, "secondary", "kpiCardContext");
        ctx.undo.push(() => setMeta(node, "kpi_visual_revision", ""));
        setMeta(node, "kpi_visual_revision", "2");
        if (!ctx.created.includes(node)) ctx.updated++;
    }
}

async function buildKpis(ctx, section) {
    await variantSet(ctx, section, "kpi/cards", "KPI/Cartão", KPI_DEFINITIONS, async def => {
        const node = frame(ctx, section, def.name, 278, GRID.kpiHeight, true);
        layout(node, "VERTICAL", 16, 6);
        await cardSurface(ctx, node, def.gradient ? "gradient" : "surface");
        const mainColor = def.gradient ? "surface" : "textPrimary";
        const secondary = def.gradient ? "surface" : "textSecondary";
        const header = row(ctx, node, "Rótulo e ícone", 246, 24, 8);
        await icon(ctx, header, def.glyph, def.gradient ? "surface" : "primary");
        await textNode(ctx, header, "Rótulo", def.title, mainColor, 214, "kpiLabel");
        const value = row(ctx, node, "Valor e unidade", 246, 34, 8);
        await textNode(ctx, value, "Valor", def.value, mainColor, undefined, "kpiValue");
        if (def.unit) await textNode(ctx, value, "Unidade", def.unit, secondary, undefined, "note");
        await textNode(ctx, node, "Contexto ou comparação", def.context, secondary, 246, "secondary");
        node.description = def.reference + " · valores de referência do histórico aprovado, com exceção do estado sem dados.";
        return node;
    }, 4);
    await refineKpiCards(ctx);
}

async function buildButtons(ctx, section) {
    const families = [
        { id: "primary", name: "Primário", label: "Aplicar filtros", width: 152, glyph: null, primary: true },
        { id: "secondary", name: "Secundário", label: "Limpar filtros", width: 152, glyph: "clear" },
        { id: "icon", name: "Ícone", label: "", width: 40, glyph: "filter" },
        { id: "open", name: "Abrir filtros", label: "Filtros", width: 128, glyph: "filter" },
        { id: "reset", name: "Limpar filtros", label: "Limpar", width: 120, glyph: "clear" },
    ];
    for (const family of families) {
        const states = ["Padrão", "Hover", "Desabilitado"].map(state => ({ id: state, name: "Estado=" + state, state }));
        await variantSet(ctx, section, "controls/" + family.id, "Botão/" + family.name, states, async def => {
            const node = frame(ctx, section, def.name, family.width, 40, true);
            const pad = family.glyph && !family.label ? 8 : 12;
            layout(node, "HORIZONTAL", pad, 6);
            node.primaryAxisAlignItems = "CENTER";
            node.cornerRadius = GRID.controlRadius;
            const disabled = def.state === "Desabilitado";
            const background = disabled ? "disabledSurface" : family.primary ?
                (def.state === "Hover" ? "sidebar" : "primary") : (def.state === "Hover" ? "primarySubtle" : "surface");
            const foreground = disabled ? "disabledText" : family.primary ? "surface" : "textPrimary";
            await fill(ctx, node, background);
            if (!family.primary && !disabled) await stroke(ctx, node, "border");
            if (family.glyph) await icon(ctx, node, family.glyph, foreground);
            if (family.label) await textNode(ctx, node, "Rótulo", family.label, foreground, undefined, "button");
            return node;
        }, 3);
    }
    const filters = [
        { id: "period", name: "Período", glyph: "calendar", width: 278, value: "Período de compra", applied: "Jan/2017 – ago/2018" },
        { id: "uf", name: "UF", glyph: "location", width: 180, value: "UF do cadastro", applied: "SP · aplicado" },
        { id: "category", name: "Categoria", glyph: "products", width: 256, value: "Categoria", applied: "Beleza e saúde" },
    ];
    for (const filter of filters) {
        const states = ["Padrão", "Aplicado", "Desabilitado"].map(state => ({ id: state, name: "Estado=" + state, state }));
        await variantSet(ctx, section, "filters/" + filter.id, "Filtro/" + filter.name, states, async def => {
            const node = frame(ctx, section, def.name, filter.width, GRID.filterHeight, true);
            layout(node, "HORIZONTAL", 8, 8);
            node.cornerRadius = GRID.controlRadius;
            const applied = def.state === "Aplicado";
            const disabled = def.state === "Desabilitado";
            await fill(ctx, node, disabled ? "disabledSurface" : applied ? "primarySubtle" : "surface");
            await stroke(ctx, node, applied ? "primary" : "border");
            const color = disabled ? "disabledText" : "textPrimary";
            await icon(ctx, node, filter.glyph, color);
            const value = disabled ? "Indisponível" : applied ? filter.applied : filter.value;
            await textNode(ctx, node, "Seleção do filtro", value, color, filter.width - 80, "secondary");
            await icon(ctx, node, applied ? "check" : "chevron", disabled ? "disabledText" : "primary");
            node.description = disabled ? "Filtro incompatível com o indicador. Consultar matriz de compatibilidade." :
                "Representação visual de segmentação do Power BI. Recálculo e interações dependem do contrato analítico.";
            return node;
        }, 3);
    }
}


/* Estruturas de visualização. Traços e barras sem escala são amostras de interface. */
async function positionText(ctx, parent, name, value, x, y, width, role = "axis", token = "textSecondary") {
    const node = await textNode(ctx, parent, name, value, token, width, role);
    node.x = x;
    node.y = y;
    return node;
}

async function plotLine(ctx, parent, name, path, x, y, token = "chart1") {
    const node = allocate(ctx, "createVector", parent);
    node.name = name;
    node.vectorPaths = [{ windingRule: "NONZERO", data: path }];
    node.fills = [];
    await stroke(ctx, node, token, 2);
    node.strokeCap = "ROUND";
    node.strokeJoin = "ROUND";
    node.x = x;
    node.y = y;
    return node;
}

async function chartHeader(ctx, parent, title, subtitle, component = false) {
    const node = frame(ctx, parent, "Gráfico/Cabeçalho", 540, 48, component);
    layout(node, "VERTICAL", 0, 4);
    await textNode(ctx, node, "Título", title, "textPrimary", 540, "chartTitle");
    await textNode(ctx, node, "Subtítulo", subtitle, "textSecondary", 540, "secondary");
    return node;
}

const SAMPLE = "Amostra de componente · estrutura ilustrativa";

async function chartBase(ctx, section, title, subtitle = SAMPLE, height = 288) {
    const node = frame(ctx, section, "Gráfico/" + title, 572, height, true);
    await cardSurface(ctx, node);
    const header = await chartHeader(ctx, node, title, subtitle);
    header.x = 16;
    header.y = 16;
    node.description = subtitle;
    return node;
}

async function axes(ctx, parent, x = 32, y = 86) {
    for (let i = 0; i < 4; i++) await rectangle(ctx, parent, "Linha de referência", x, y + i * 44, 508, 1, "border");
    await rectangle(ctx, parent, "Eixo vertical", x, y, 1, 133, "border");
    await positionText(ctx, parent, "Rótulo de eixo", "Valor", x, y - 18, 100);
    await positionText(ctx, parent, "Rótulo de eixo", "Período ou categoria", x, y + 144, 240);
}

async function bars(ctx, parent, heights, token = "chart1") {
    for (let i = 0; i < heights.length; i++) {
        await rectangle(ctx, parent, "Barra ilustrativa", 56 + i * 66, 218 - heights[i], 34, heights[i], token, 3);
    }
}

async function buildCharts(ctx, section) {
    await tile(ctx, section, "chart/header", "COMPONENT", () =>
        chartHeader(ctx, section, "Título do gráfico", "População, período ou unidade", true));
    await tile(ctx, section, "chart/legend", "COMPONENT", async () => {
        const node = frame(ctx, section, "Gráfico/Legenda", 280, 36, true);
        layout(node, "HORIZONTAL", 8, 8);
        for (const [token, label] of [["chart1", "Série A"], ["chart2", "Série B"]]) {
            await rectangle(ctx, node, "Marcador", 0, 0, 12, 12, token, 3);
            await textNode(ctx, node, "Série", label, "textSecondary", 86, "axis");
        }
        node.description = SAMPLE;
        return node;
    });
    await tile(ctx, section, "chart/axes", "COMPONENT", async () => {
        const node = frame(ctx, section, "Gráfico/Eixos", 572, 220, true);
        await cardSurface(ctx, node, "surface", false);
        await axes(ctx, node, 32, 40);
        return node;
    });
    await tile(ctx, section, "chart/tooltip", "COMPONENT", async () => {
        const node = frame(ctx, section, "Gráfico/Tooltip", 236, 104, true);
        layout(node, "VERTICAL", 12, 6);
        await cardSurface(ctx, node);
        await textNode(ctx, node, "Categoria", "Categoria · contexto", "textPrimary", 212, "tooltip");
        await textNode(ctx, node, "Medida", "Valor e unidade", "textPrimary", 212, "body");
        await textNode(ctx, node, "População", "População do indicador", "textSecondary", 212, "note");
        return node;
    });
    await tile(ctx, section, "chart/container", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Contêiner de gráfico");
        const area = frame(ctx, node, "Área de plotagem", 540, 182);
        area.x = 16; area.y = 80;
        await fill(ctx, area, "background");
        area.cornerRadius = 8;
        await positionText(ctx, area, "Área reservada", "Área de visualização", 16, 76, 508, "body");
        return node;
    });
    await tile(ctx, section, "chart/line", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Linha");
        await axes(ctx, node);
        await plotLine(ctx, node, "Série ilustrativa", "M0 104L78 83L156 96L234 46L312 60L390 26L468 0", 52, 94);
        return node;
    });
    await tile(ctx, section, "chart/columns", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Colunas");
        await axes(ctx, node);
        await bars(ctx, node, [46, 82, 64, 106, 92, 122, 74]);
        return node;
    });
    await tile(ctx, section, "chart/horizontal", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Barras horizontais");
        for (const [i, width] of [354, 276, 214, 142].entries()) {
            const y = 88 + i * 40;
            await positionText(ctx, node, "Categoria", "Grupo " + String.fromCharCode(65 + i), 16, y + 4, 98);
            await rectangle(ctx, node, "Barra ilustrativa", 118, y, width, 24, "chart1", 4);
        }
        return node;
    });
    await tile(ctx, section, "chart/distribution", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Distribuição");
        await axes(ctx, node);
        await bars(ctx, node, [16, 38, 96, 128, 84, 42, 18], "chart2");
        return node;
    });
    await tile(ctx, section, "chart/pareto", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Pareto", SAMPLE, 312);
        await axes(ctx, node);
        await bars(ctx, node, [122, 94, 74, 48, 34, 23, 14]);
        await plotLine(ctx, node, "Participação acumulada ilustrativa", "M0 94L66 64L132 42L198 26L264 15L330 6L396 0", 74, 86, "chart2");
        await positionText(ctx, node, "Legenda", "Barras · valor   /   linha · participação acumulada", 32, 258, 500);
        return node;
    });
    await tile(ctx, section, "chart/table", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Tabela analítica",
            "Atraso por UF · entregas classificáveis · histórico", 252);
        const columns = [88, 154, 140, 150];
        const entries = [
            ["UF", "Classificáveis", "Atrasos", "Taxa"],
            ["SP", "40.480", "1.820", "4,50%"],
        ];
        for (const [index, values] of entries.entries()) {
            const r = row(ctx, node, index === 0 ? "Cabeçalho" : "UF", 540, 32, 0);
            r.x = 16; r.y = 88 + index * 34;
            await fill(ctx, r, index === 0 ? "primarySubtle" : "background");
            for (const [i, value] of values.entries()) {
                await textNode(ctx, r, "Coluna " + i, value, "textPrimary", columns[i], index === 0 ? "button" : "body");
            }
        }
        await positionText(ctx, node, "Nota", "Exemplo com recorte real. Taxa por dia de calendário.", 16, 176, 540, "note");
        return node;
    });
    await tile(ctx, section, "chart/share", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Participação",
            "Participação das cinco categorias líderes · valor vendido", 176);
        await positionText(ctx, node, "Valor", "39,83%", 16, 72, 250, "kpiValue", "textPrimary");
        await rectangle(ctx, node, "Total", 16, 120, 540, 12, "primarySubtle", 6);
        await rectangle(ctx, node, "Participação", 16, 120, 540 * 0.3983, 12, "chart1", 6);
        return node;
    });
    await tile(ctx, section, "chart/concentration", "COMPONENT", async () => {
        const node = await chartBase(ctx, section, "Concentração",
            "18 categorias líderes · valor vendido · histórico", 176);
        await positionText(ctx, node, "Valor", "81,29%", 16, 72, 250, "kpiValue", "textPrimary");
        await rectangle(ctx, node, "Total", 16, 120, 540, 12, "primarySubtle", 6);
        await rectangle(ctx, node, "Participação", 16, 120, 540 * 0.8129, 12, "chart1", 6);
        return node;
    });
}

const CONTEXT_STATES = [
    ["empty", "Sem observações no recorte", "A seleção atual não possui observações para este indicador.", "info", "info"],
    ["coverage", "Baixa cobertura histórica", "Set–dez/2016 e set–out/2018 têm cobertura reduzida. Uma queda aparente pode refletir a cobertura da base.", "warning", "alert"],
    ["comparison", "Comparação indisponível", "Não há base comparável válida ou o valor de referência é zero.", "info", "info"],
    ["sample", "Amostra insuficiente para destaque", "Menos de 100 entregas classificáveis. Interpretar o percentual com cautela.", "warning", "alert"],
    ["filter", "Filtro incompatível", "Este indicador exige filtros compatíveis com sua granularidade. Consulte a matriz de compatibilidade.", "warning", "filter"],
    ["method", "Como o atraso é calculado", "Atraso por dia de calendário: 6.534 de 96.447 entregas classificáveis.", "info", "clock"],
    ["note", "Contexto do valor vendido", "Soma dos preços dos itens de pedidos entregues.", "info", "info"],
    ["insight", "Atrasos e satisfação", "62,41% de notas 1 ou 2 entre respostas associadas a atrasos, ante 9,27% no prazo ou antes. Associação observada.", "error", "alert"],
];

async function buildStates(ctx, section) {
    for (const [id, title, detail, token, glyph] of CONTEXT_STATES) {
        await tile(ctx, section, "context/" + id, "COMPONENT", async () => {
            const node = frame(ctx, section, "Contexto/" + title, 572, 104, true);
            layout(node, "HORIZONTAL", 16, 12);
            await fill(ctx, node, token + "Subtle");
            node.cornerRadius = GRID.radius;
            await icon(ctx, node, glyph, token);
            const copy = frame(ctx, node, "Mensagem", 504, 72);
            layout(copy, "VERTICAL", 0, 4);
            await textNode(ctx, copy, "Título", title, token, 504, "chartTitle");
            await textNode(ctx, copy, "Detalhes", detail, "textPrimary", 504, "secondary");
            return node;
        });
    }
}

async function runTest(ctx, page) {
    const section = ensureSection(ctx, page, "section/test", "Validação · elementos nativos", 920);
    const definitions = [
        { id: "default", name: "Estado=Padrão", label: "Padrão" },
        { id: "selected", name: "Estado=Selecionado", label: "Selecionado" },
    ];
    await variantSet(ctx, section, "test/component", "Validação/Botão", definitions, async def => {
        const node = frame(ctx, section, def.name, 160, 40, true);
        layout(node, "HORIZONTAL", 8, 6);
        node.primaryAxisAlignItems = "CENTER";
        node.cornerRadius = 8;
        await fill(ctx, node, def.id === "selected" ? "teste" : "primarySubtle");
        await textNode(ctx, node, "Rótulo editável", def.label,
            def.id === "selected" ? "surface" : "textPrimary", undefined, "button");
        return node;
    }, 2);
    await tile(ctx, section, "test/sample", "FRAME", async () => {
        const node = frame(ctx, section, "Validação/Auto Layout e instância", 420, 148);
        layout(node, "VERTICAL", 16, 8);
        await cardSurface(ctx, node, "surface", false);
        await textNode(ctx, node, "Texto editável", "Olist Analytics · validação nativa", "textPrimary", 388, "body");
        await textNode(ctx, node, "Contexto", "Frame, texto, variantes e instância de componente", "textSecondary", 388, "secondary");
        instance(ctx, node, ctx.nodes.get("test/component/selected"), "Instância editável");
        return node;
    });
    return section;
}

async function runDesign(ctx, page) {
    const sections = [
        ["identity", "01 · Identidade visual", buildIdentity],
        ["tokens", "02 · Cores e tokens", buildTokens],
        ["typography", "03 · Tipografia", buildTypography],
        ["grid", "04 · Grid e espaçamento", buildGrid],
        ["icons", "05 · Ícones", buildIcons],
        ["navigation", "06 · Navegação", buildNavigation],
        ["kpis", "07 · Cartões de KPI", buildKpis],
        ["controls", "08 · Botões e filtros", buildButtons],
        ["charts", "09 · Gráficos e tabelas", buildCharts],
        ["context", "10 · Estados e informações contextuais", buildStates],
    ];
    let first;
    for (const [key, name, build] of sections) {
        const section = ensureSection(ctx, page, "section/" + key, name);
        if (!first) first = section;
        await build(ctx, section);
    }
    return first;
}

async function runPlugin(api) {
    const ctx = createContext(api);
    try {
        const command = api.command || "test";
        if (!["test", "design", "executive", "products", "logistics", "prototype"].includes(command)) throw new Error("Comando do plugin desconhecido.");
        const plan = await preflight(ctx);
        let page;
        let section;
        if (["executive", "products", "logistics"].includes(command)) {
            if (typeof runExecutive !== "function" || (command === "products" && typeof runProductsClients !== "function")
                || (command === "logistics" && typeof runLogisticsSatisfaction !== "function")) {
                throw new Error("Execute tools/figma-plugin/prepare_executive_data.py e importe o manifesto local gerado.");
            }
            const data = command === "executive" ? executiveSnapshot()
                : command === "products" ? productsSnapshot() : logisticsSnapshot();
            if (plan.assignment.size !== PAGE_NAMES.length) {
                throw new Error("Gere o design system nas três páginas aprovadas antes de criar a tela.");
            }
            page = plan.assignment.get(PAGE_NAMES[2]);
            if (command === "executive") {
                prepareExecutiveLibrary(ctx);
                await api.setCurrentPageAsync(page);
                section = await runExecutive(ctx, page, data);
            } else {
                await api.setCurrentPageAsync(page);
                section = command === "products" ? await runProductsClients(ctx, page, data)
                    : await runLogisticsSatisfaction(ctx, page, data);
            }
        } else if (command === "prototype") {
            if (typeof runPrototype !== "function") throw new Error("Prepare e importe o manifesto local atualizado.");
            if (plan.assignment.size !== PAGE_NAMES.length) throw new Error("Gere as três telas aprovadas antes de configurar o protótipo.");
            page = plan.assignment.get(PAGE_NAMES[2]);
            await api.setCurrentPageAsync(page);
            section = await runPrototype(ctx, page);
        } else {
            page = await preparePages(ctx, plan);
            const testOnly = command === "test";
            await prepareStyles(ctx, testOnly);
            section = testOnly ? await runTest(ctx, page) : await runDesign(ctx, page);
        }
        page.selection = [section];
        api.viewport.scrollAndZoomIntoView([section]);
        const result = { ok: true, created: ctx.created.length, reused: ctx.reused, updated: ctx.updated, warnings: ctx.warnings };
        const title = command === "prototype" ? "Protótipo navegável" : command === "logistics" ? "Logística e Satisfação" : command === "products" ? "Produtos e Clientes" : command === "executive" ? "Visão Executiva"
            : command === "test" ? "Validação nativa" : "Design System";
        const message = title + ": " + result.created + " objetos criados, " + result.reused + " reutilizados, " +
            result.updated + " recursos atualizados." + (result.warnings.length ? " Avisos: " + result.warnings.join(" | ") : "");
        console.log(message);
        api.closePlugin(message);
        return result;
    } catch (error) {
        if (ctx.originalCurrent && !ctx.originalCurrent.removed) {
            try { await api.setCurrentPageAsync(ctx.originalCurrent); } catch (failure) { ctx.warnings.push(failure.message); }
        }
        await rollback(ctx);
        const message = "Olist Analytics · " + error.message + (ctx.warnings.length ? " · " + ctx.warnings.join(" | ") : "");
        console.error(message);
        api.closePlugin(message);
        return { ok: false, error: error.message, warnings: ctx.warnings };
    }
}

if (typeof figma !== "undefined") void runPlugin(figma);
