/* Testes do fluxo e dos contratos locais, sem abrir o editor ou acessar a rede. */
"use strict";

function assert(condition, message) {
    if (!condition) throw new Error(message);
}

function createMock() {
    let nextId = 0;
    const resources = [];
    const fonts = ["Regular", "Medium", "Semi Bold", "Bold"].map(style => ({ fontName: { family: "Inter", style } }));

    class Item {
        constructor(type, name = type) {
            this.id = String(++nextId);
            this.type = type;
            this.name = name;
            this.meta = {};
            this.removed = false;
        }
        getSharedPluginData(namespace, key) { return this.meta[namespace + "/" + key] || ""; }
        setSharedPluginData(namespace, key, value) {
            assert(/^[a-z0-9]{3,}$/i.test(namespace), "Namespace inválido");
            this.meta[namespace + "/" + key] = value;
        }
        remove() { this.removed = true; }
    }

    class Node extends Item {
        constructor(type, name) {
            super(type, name);
            this.parent = null;
            this.children = [];
            this.width = 100;
            this.height = 100;
            this.x = 0;
            this.y = 0;
            this.layoutMode = "NONE";
            this.cornerRadius = 0;
            this.visible = true;
            this.description = "";
            this.textAlignHorizontal = "LEFT";
            this.primaryAxisAlignItems = "MIN";
            this.counterAxisAlignItems = "MIN";
            this.fillStyleId = this.strokeStyleId = "";
            this.reactions = [];
        }
        appendChild(node) { this.insertChild(this.children.length, node); }
        insertChild(index, node) {
            if (node.parent) node.parent.children.splice(node.parent.children.indexOf(node), 1);
            node.parent = this;
            this.children.splice(index, 0, node);
        }
        remove() {
            for (const child of [...this.children]) child.remove();
            if (this.parent) this.parent.children.splice(this.parent.children.indexOf(this), 1);
            this.parent = null;
            super.remove();
        }
        findAll(predicate) {
            return this.children.flatMap(child => [
                ...(predicate(child) ? [child] : []), ...child.findAll(predicate),
            ]);
        }
        findOne(predicate) { return this.findAll(predicate)[0] || null; }
        async loadAsync() {}
        resize(width, height) {
            assert(width > 0 && height > 0, "Dimensão inválida: " + this.name);
            this.width = width;
            this.height = height;
        }
        resizeWithoutConstraints(width, height) { this.resize(width, height); }
        createInstance() {
            function clone(source, type) {
                const node = new Node(type || source.type, source.name);
                for (const key of ["width", "height", "layoutMode", "characters", "x", "y", "textStyleId", "fontName", "fontSize", "lineHeight", "fillStyleId", "strokeStyleId", "visible", "cornerRadius", "layoutSizingHorizontal", "opacity"]) node[key] = source[key];
                node.meta = { ...source.meta };
                node.mainComponent = source.mainComponent;
                for (const child of source.children) node.appendChild(clone(child));
                return node;
            }
            const instance = clone(this, "INSTANCE");
            instance.mainComponent = this;
            return instance;
        }
        swapComponent(component) {
            const view = component.createInstance();
            for (const child of [...this.children]) child.remove();
            for (const child of [...view.children]) this.appendChild(child);
            this.mainComponent = component;
            view.remove();
        }
        async getMainComponentAsync() { return this.mainComponent || null; }

        async setReactionsAsync(reactions) { this.reactions = JSON.parse(JSON.stringify(reactions)); }
        async setFillStyleIdAsync(id) { this.fillStyleId = id; }
        async setStrokeStyleIdAsync(id) { this.strokeStyleId = id; }
        async setTextStyleIdAsync(id) { this.textStyleId = id; }
        async setEffectStyleIdAsync(id) { this.effectStyleId = id; }
        async setGridStyleIdAsync(id) { this.gridStyleId = id; }
    }

    const root = new Node("DOCUMENT", "Olist Analytics — Dashboard UI Design");
    const defaultPage = new Node("PAGE", "Page 1");
    root.appendChild(defaultPage);
    const createResource = type => {
        const item = new Item(type);
        resources.push(item);
        return item;
    };
    const local = type => resources.filter(item => item.type === type && !item.removed);
    const api = {
        root, currentPage: defaultPage, editorType: "figma", mode: "default", command: "test",
        async setCurrentPageAsync(page) { this.currentPage = page; },
        async listAvailableFontsAsync() { return fonts; },
        async loadFontAsync() {},
        viewport: { scrollAndZoomIntoView() {} },
        closePlugin(message) { this.message = message; },
        createPage() { const page = new Node("PAGE"); root.appendChild(page); return page; },
        combineAsVariants(components, parent) {
            const set = new Node("COMPONENT_SET");
            parent.appendChild(set);
            for (const child of components) set.appendChild(child);
            return set;
        },
        createPaintStyle() { return createResource("PAINT"); },
        createTextStyle() { return createResource("TEXT"); },
        createEffectStyle() { return createResource("EFFECT"); },
        createGridStyle() { return createResource("GRID"); },
        async getLocalPaintStylesAsync() { return local("PAINT"); },
        async getLocalTextStylesAsync() { return local("TEXT"); },
        async getLocalEffectStylesAsync() { return local("EFFECT"); },
        async getLocalGridStylesAsync() { return local("GRID"); },
        variables: {
            async getLocalVariableCollectionsAsync() { return local("COLLECTION"); },
            async getLocalVariablesAsync() { return local("VARIABLE"); },
            createVariableCollection(name) {
                const item = createResource("COLLECTION");
                item.name = name;
                item.defaultModeId = "default";
                return item;
            },
            createVariable(name, collection, type) {
                const item = createResource("VARIABLE");
                item.name = name;
                item.resolvedType = type;
                item.variableCollectionId = collection.id;
                item.valuesByMode = {};
                item.setValueForMode = (mode, value) => { item.valuesByMode[mode] = value; };
                return item;
            },
            setBoundVariableForPaint(paint, prop, variable) { return { ...paint, boundVariables: { [prop]: { id: variable.id } } }; },
        },
        allResources() { return resources.filter(item => !item.removed); },
    };
    for (const [method, type] of [
        ["createFrame", "FRAME"], ["createSection", "SECTION"], ["createText", "TEXT"],
        ["createRectangle", "RECTANGLE"], ["createVector", "VECTOR"], ["createComponent", "COMPONENT"],
    ]) {
        api[method] = () => {
            const node = new Node(type);
            api.currentPage.appendChild(node);
            return node;
        };
    }
    return api;
}

async function runPluginTests(code) {
    const { runPlugin, contrast, PALETTE, GRID, PAGE_NAMES, getMeta, setMeta, layout, NAV_ITEMS, selectedNavigationPaints } =
        new Function("console", code + "\nreturn { runPlugin, contrast, PALETTE, GRID, PAGE_NAMES, getMeta, setMeta, layout, NAV_ITEMS, selectedNavigationPaints };")({ log() {}, error() {} });
    const keyOf = item => getMeta(item);
    const managed = (api, id) => api.root.findOne(item => keyOf(item) === id && item.type !== "INSTANCE");
    const testResults = [];
    function passed(title) { testResults.push(title); }

    const api = createMock();
    api.currentPage.name = PAGE_NAMES[0];
    const manual = api.createRectangle();
    manual.name = "Referência manual";
    let result = await runPlugin(api);
    assert(result.ok, "Teste nativo: " + result.error);
    assert(JSON.stringify(api.root.children.map(p => p.name)) === JSON.stringify(PAGE_NAMES), "Três páginas");
    assert(api.root.children[0].children.includes(manual), "Referência preservada");
    const sample = managed(api, "test/sample");
    const set = managed(api, "test/component");
    assert(sample.layoutMode === "VERTICAL" && sample.findOne(n => n.type === "TEXT"), "Auto Layout e texto");
    assert(sample.findOne(n => n.type === "INSTANCE") && set.children.length === 2, "Instância e variantes");
    assert(api.allResources().some(item => keyOf(item) === "style/paint/teste"), "Estilo de cor");
    assert(api.root.children[1].children.length === 1, "Somente seção de validação");
    sample.name = "Alteração manual";
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && managed(api, "test/sample") === sample, "Teste idempotente");
    assert(sample.name === "Alteração manual", "Edição manual preservada");
    passed("Teste nativo, três páginas, estilos, instância, variantes e reexecução");

    api.command = "design";
    result = await runPlugin(api);
    assert(result.ok, "Design System: " + result.error);
    assert(api.root.children[1].children.length === 11 && api.root.children[2].children.length === 0, "Dez seções de biblioteca e área de teste");
    assert(managed(api, "nav/item").children.length === 18, "18 variantes de navegação");
    assert(managed(api, "nav/sidebar").children.length === 6, "6 variantes de sidebar");
    assert(managed(api, "kpi/cards").children.length === 8, "8 variantes de KPI");
    assert(managed(api, "chart/table") && managed(api, "chart/concentration") && managed(api, "context/insight"), "Componentes analíticos");
    assert(api.allResources().filter(item => item.type === "COLLECTION").length === 1, "Coleção única");
    const count = api.root.findAll(() => true).length;
    const resourceCount = api.allResources().length;
    const master = managed(api, "kpi/cards/principal");
    master.name = "Tipo=Ajuste manual";
    const style = api.allResources().find(item => keyOf(item) === "style/paint/primary");
    style.paints = [{ type: "SOLID", color: { r: 0.2, g: 0.3, b: 0.4 } }];
    const changedPaint = JSON.stringify(style.paints);
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && api.root.findAll(() => true).length === count
        && api.allResources().length === resourceCount, "Geração idempotente");
    assert(master.name === "Tipo=Ajuste manual" && JSON.stringify(style.paints) === changedPaint, "Edições manuais preservadas");
    passed("Biblioteca completa, ausência de telas, reexecução e preservação de edição");

    // A biblioteca nova deve usar o mesmo resultado visual que a migração.
    const navItem = managed(api, "nav/item/0-expandido-Padrão");
    const activeItem = managed(api, "nav/item/0-expandido-Selecionado");
    const activeStyle = api.allResources().find(item => keyOf(item) === "style/text/navActive");
    const regularStyle = api.allResources().find(item => keyOf(item) === "style/text/secondary");
    const textOf = node => node.children.find(child => child.type === "TEXT");
    assert(textOf(navItem).textStyleId === regularStyle.id && textOf(activeItem).textStyleId === activeStyle.id, "Peso dos itens");
    assert(activeStyle.fontName.style === "Semi Bold", "Peso semibold preferido");
    assert(activeItem.fills[1].opacity === 0.18 && activeItem.strokes.length === 0, "Seleção sem contorno");
    for (const compact of [false, true]) {
        const sidebar = managed(api, "nav/sidebar/0-" + compact);
        const [group, footer] = sidebar.children;
        const header = group.children[0];
        assert(sidebar.cornerRadius === (compact ? 16 : 20) && sidebar.paddingTop === 24 && sidebar.paddingBottom === 24, "Raios e margens");
        assert(header.layoutMode === (compact ? "VERTICAL" : "HORIZONTAL") && group.children.length === 4, "Cabeçalho integrado");
        assert(header.children.at(-1).width === 32 && header.children.at(-1).height === 32, "Controle compacto");
        assert(footer.height === (compact ? 48 : 44), "Rodapé");
    }
    passed("Navegação nova, pesos tipográficos, seleção translúcida e cabeçalho integrado");

    // Reconstitui as propriedades da versão anterior com os mesmos objetos da biblioteca.
    // A migração deve operar sobre os masters existentes e manter seus IDs e instâncias.
    const originalMasters = new Map();
    const navRoots = ["nav/item", "nav/toggle", "nav/sidebar"];
    for (const rootKey of navRoots) {
        for (const node of managed(api, rootKey).children) {
            originalMasters.set(keyOf(node), node);
            setMeta(node, "nav_visual_revision", "");
        }
    }
    const styleId = key => api.allResources().find(item => keyOf(item) === key).id;
    for (const item of managed(api, "nav/item").children) {
        const selected = item.name.includes("Estado=Selecionado");
        const hover = item.name.includes("Estado=Hover");
        await item.setFillStyleIdAsync(styleId("style/paint/" + (selected ? "selected" : hover ? "hover" : "sidebar")));
        if (selected) {
            await item.setStrokeStyleIdAsync(styleId("style/paint/surface"));
            item.strokeWeight = 1;
        }
        if (textOf(item)) await textOf(item).setTextStyleIdAsync(styleId("style/text/button"));
    }
    const collapse = managed(api, "nav/toggle/collapse");
    for (const toggle of managed(api, "nav/toggle").children) {
        layout(toggle, "HORIZONTAL", 12, 8);
        toggle.primaryAxisAlignItems = "MIN";
        toggle.resize(toggle === collapse ? 200 : 48, 40);
        await toggle.setFillStyleIdAsync(styleId("style/paint/selected"));
        toggle.description = "";
    }
    const legacyLabel = api.createText();
    legacyLabel.characters = "Recolher menu";
    collapse.appendChild(legacyLabel);

    const previousToggleInstances = new Map();
    for (const sidebar of managed(api, "nav/sidebar").children) {
        const compact = sidebar.name.includes("Menu=Compacto");
        const inner = compact ? 48 : 200;
        const [group, footer] = sidebar.children;
        const header = group.children[0];
        const toggle = header.children.at(-1);
        previousToggleInstances.set(sidebar.id, toggle);
        group.insertChild(1, toggle);
        toggle.resize(compact ? 48 : 200, 40);
        sidebar.cornerRadius = 0;
        sidebar.paddingTop = sidebar.paddingBottom = compact ? 12 : 16;
        sidebar.itemSpacing = 16;
        group.itemSpacing = 12;
        group.resize(inner, 288);
        layout(header, "HORIZONTAL", 0, 8);
        header.resize(inner, 56);
        if (!compact) textOf(header).resize(148, textOf(header).height);
        footer.counterAxisAlignItems = "MIN";
        footer.resize(inner, 56);
        if (compact) textOf(footer).textAlignHorizontal = "LEFT";
    }

    // Um ajuste manual em propriedade destinada à migração exige revisão pontual.
    const changedItem = managed(api, "nav/item/2-expandido-Padrão");
    changedItem.paddingLeft = 14;
    const legacyNodeCount = api.root.findAll(() => true).length;
    activeStyle.remove();
    const failingItem = managed(api, "nav/item/0-compacto-Selecionado");
    const originalSetter = failingItem.setStrokeStyleIdAsync.bind(failingItem);
    let failOnce = true;
    failingItem.setStrokeStyleIdAsync = async id => {
        if (failOnce) { failOnce = false; throw new Error("Falha de atualização simulada"); }
        await originalSetter(id);
    };
    result = await runPlugin(api);
    assert(!result.ok && !getMeta(navItem, "nav_visual_revision")
        && textOf(navItem).textStyleId === styleId("style/text/button")
        && api.root.findAll(() => true).length === legacyNodeCount
        && !api.allResources().some(item => keyOf(item) === "style/text/navActive"), "Rollback da migração");
    failingItem.setStrokeStyleIdAsync = originalSetter;
    result = await runPlugin(api);
    assert(result.ok && result.created === 1 && result.updated === 25, "Migração seletiva: " + result.error + " / " + JSON.stringify(result));
    assert(result.warnings.some(message => message.includes(keyOf(changedItem))) && changedItem.paddingLeft === 14, "Ajuste manual preservado");
    assert(api.root.findAll(() => true).length === legacyNodeCount && !legacyLabel.visible && legacyLabel.parent === collapse, "Sem duplicar ou excluir camadas");
    for (const [key, node] of originalMasters) assert(managed(api, key) === node, "Master preservado: " + key);
    for (const sidebar of managed(api, "nav/sidebar").children) {
        const toggle = previousToggleInstances.get(sidebar.id);
        assert(toggle.parent === sidebar.children[0].children[0] && toggle.width === 32, "Instância original reposicionada");
    }
    assert(JSON.stringify(style.paints) === changedPaint && master.name === "Tipo=Ajuste manual", "Outros componentes preservados");
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 0, "Migração idempotente");
    passed("Migração de componentes existentes, IDs e instâncias preservados, conflito manual e reexecução");

    const unknown = createMock();
    const originalPage = unknown.currentPage;
    unknown.createRectangle();
    result = await runPlugin(unknown);
    assert(!result.ok && unknown.root.children.length === 1 && unknown.currentPage === originalPage, "Página não reconhecida");
    const view = createMock();
    view.mode = "inspect";
    assert(!(await runPlugin(view)).ok, "Permissão ou modo incompatível");
    const fontMissing = createMock();
    fontMissing.listAvailableFontsAsync = async () => [];
    assert(!(await runPlugin(fontMissing)).ok && fontMissing.root.children.length === 1, "Fonte ausente");
    const duplicate = createMock();
    assert((await runPlugin(duplicate)).ok, "Preparação da duplicata");
    const duplicateNode = duplicate.createFrame();
    duplicateNode.meta = { ...managed(duplicate, "test/sample").meta };
    assert(!(await runPlugin(duplicate)).ok && !duplicateNode.removed, "Duplicata detectada e preservada");
    passed("Validações prévias de página, modo, fontes e identificadores repetidos");

    const fallback = createMock();
    fallback.command = "design";
    fallback.variables.getLocalVariableCollectionsAsync = async () => { throw new Error("Indisponível"); };
    result = await runPlugin(fallback);
    assert(result.ok && result.warnings.length > 0 && fallback.allResources().some(item => item.type === "PAINT"), "Fallback de estilos");
    passed("Alternativa de estilos locais sem variáveis");

    const failure = createMock();
    failure.currentPage.name = PAGE_NAMES[0];
    const untouched = failure.createRectangle();
    failure.createText = () => { throw new Error("Falha simulada"); };
    result = await runPlugin(failure);
    assert(!result.ok && failure.root.children.length === 1 && failure.currentPage.children.includes(untouched)
        && failure.allResources().length === 0, "Rollback de objetos recém-criados");
    passed("Recuperação de falha sem apagar referência");

    for (const [a, b] of [["sidebar", "surface"], ["primary", "surface"], ["selected", "surface"], ["hover", "surface"],
        ["textSecondary", "surface"], ["textSecondary", "background"], ["success", "successSubtle"],
        ["warning", "warningSubtle"], ["error", "errorSubtle"], ["info", "infoSubtle"], ["disabledText", "disabledSurface"]]) {
        assert(contrast(PALETTE[a], PALETTE[b]) >= 4.5, "Contraste: " + a + "/" + b);
    }
    const [base, overlay] = selectedNavigationPaints();
    const mixed = "#" + ["r", "g", "b"].map(channel =>
        Math.round(255 * (base.color[channel] * (1 - overlay.opacity) + overlay.color[channel] * overlay.opacity))
            .toString(16).padStart(2, "0")).join("");
    assert(contrast(mixed, PALETTE.surface) >= 4.5, "Contraste da seleção translúcida");
    assert(GRID.expanded + GRID.margin * 2 + GRID.columns * GRID.columnWidth + (GRID.columns - 1) * GRID.gutter === GRID.width,
        "Grid de 12 colunas");
    passed("Contraste e dimensões do grid");
    return testResults;
}

async function runExecutiveTests(code, sourceCode) {
    const create = source => new Function("console", source + "\nreturn {runPlugin,getMeta,setMeta};")({log() {}, error() {}});
    const {runPlugin, getMeta, setMeta, executiveSnapshot, executiveBindings, snapshot, readExecutiveBinding} =
        new Function("console", code + "\nreturn {runPlugin,getMeta,setMeta,executiveSnapshot,executiveBindings,snapshot,readExecutiveBinding};")({log() {}, error() {}});
    const data = executiveSnapshot();
    const specs = executiveBindings(data, true);
    const results = [];
    const api = createMock();
    api.command = "executive";
    const missing = await create(sourceCode).runPlugin(api);
    assert(!missing.ok && missing.error.includes("prepare_executive_data.py") && api.root.children.length === 1,
        "Comando sem fotografia deve orientar a preparação sem modificar páginas");

    api.command = "design";
    assert((await runPlugin(api)).ok, "Biblioteca para o teste da Visão Executiva");
    const ds = api.root.children[1];
    const originalLibrary = ds.findAll(() => true).map(node => node.id).join(",");
    const manual = api.createRectangle();
    manual.name = "Conteúdo manual";
    api.root.children[2].appendChild(manual);
    const managed = key => api.root.findOne(node => getMeta(node) === key && node.type !== "INSTANCE");
    api.command = "executive";
    let result = await runPlugin(api);
    assert(result.ok, "Visão Executiva: " + result.error);
    const wire = managed("executive/wireframe");
    const expanded = managed("executive/expanded");
    const compact = managed("executive/compact");
    const content = managed("executive/content");
    const tooltip = managed("executive/tooltip-example");
    for (const node of [wire, expanded, compact]) assert(node.type === "FRAME" && node.width === 1440 && node.height === 810,
        "Frame 1440 × 810: " + node.name);
    assert(api.root.children.length === 3 && api.root.children[2].children.length === 3
        && api.root.children[2].children.includes(manual) && ds.findAll(() => true).map(n => n.id).join(",") === originalLibrary,
        "Páginas, referências manuais e biblioteca preservadas");
    const expandedView = expanded.children[0];
    const overlay = managed("executive/overlay");
    assert(expanded.children.at(-1).type === "INSTANCE" && expanded.children.at(-1).mainComponent === managed("nav/sidebar/0-false")
        && compact.children[0].mainComponent === managed("nav/sidebar/0-true"), "Sidebars reutilizadas");
    assert(compact.children[1] === content && expandedView.type === "INSTANCE" && expandedView.mainComponent === content
        && expandedView.x === content.x && expandedView.y === content.y && content.x === 96 && content.width === 1320,
        "Master no estado compacto e instância de conteúdo fixo na sobreposição");
    assert(expanded.children.length === 3 && expanded.children[1] === overlay && overlay.x === 232
        && overlay.width === 1208 && overlay.height === 810 && overlay.opacity === .10,
        "Sobreposição temporária e área de fechamento");
    assert(getMeta(managed("grid/desktop"), "grid_visual_revision") === "2", "Grid compacto no design system");
    const kpiKeys = ["principal", "secundario", "numerico", "monetario"];
    const kpis = content.children.filter(n => n.type === "INSTANCE" && n.name.startsWith("C0"));
    assert(kpis.length === 4 && kpis.every((node, i) => node.mainComponent === managed("kpi/cards/" + kpiKeys[i])),
        "Quatro instâncias dos KPIs aprovados");
    assert(kpis.every(node => node.width === 318 && node.height === 128), "KPIs responsivos de 318 × 128");
    for (const key of kpiKeys) {
        const master = managed("kpi/cards/" + key);
        const header = master.children[0];
        assert(getMeta(master, "kpi_visual_revision") === "2" && header.children[1].name === "Fundo do ícone"
            && header.layoutSizingHorizontal === "FILL" && header.children[1].width === 32,
            "Ícone superior direito e master responsivo");
    }
    const bound = new Map();
    for (const root of [content, tooltip]) for (const n of root.findAll(child => Boolean(getMeta(child, "exec_binding")))) {
        const key = getMeta(n, "exec_binding");
        assert(!bound.has(key), "Campo agregado único");
        bound.set(key, n);
    }
    assert(bound.size === specs.size && [...specs].every(([key, spec]) =>
        getMeta(bound.get(key), "exec_applied") === snapshot(readExecutiveBinding(bound.get(key), spec))), "Campos vinculados à fotografia");
    const actualText = key => bound.get(key).characters;
    assert(readExecutiveBinding(bound.get("kpi/value"), specs.get("kpi/value")).values.Valor === "R$ 13,22 mi"
        && readExecutiveBinding(bound.get("kpi/placed"), specs.get("kpi/placed")).values.Valor === "99.441"
        && readExecutiveBinding(bound.get("kpi/delivered"), specs.get("kpi/delivered")).values.Valor === "96.478"
        && readExecutiveBinding(bound.get("kpi/ticket"), specs.get("kpi/ticket")).values.Valor === "R$ 137,04",
        "KPIs com resultados reais");
    assert(data.months.length === 26 && bound.get("monthly/201611/marker").visible
        && !bound.get("monthly/201611/bar").visible
        && !bound.get("monthly/201809/bar").visible && bound.get("monthly/201810/coverage").visible,
        "Série mensal com lacunas e baixa cobertura");
    assert(actualText("growth/value") === "+141,13%" && actualText("growth/volume") === "+139,94%"
        && actualText("growth/ticket") === "+0,49%" && actualText("growth/effects") === "Volume 99,16%  ·  Ticket 0,84%"
        && actualText("categories/share") === "Top 5 · 39,83%"
        && actualText("states/0/label") === "SP", "Crescimento e rankings reais");
    results.push("Visão Executiva nativa, três frames, instâncias e agregados reais");

    // A simulação não reproduz o motor de Auto Layout do Figma. Nas camadas posicionadas
    // explicitamente, estima-se a altura do texto pelo estilo e largura para conferir limites.
    const textBounds = node => {
        const style = api.allResources().find(item => item.id === node.textStyleId);
        const size = style?.fontSize ?? node.fontSize ?? 12;
        const line = style?.lineHeight?.value ?? node.lineHeight?.value ?? 18;
        const lines = node.characters.split("\n").reduce((sum, value) =>
            sum + Math.max(1, Math.ceil(value.length * size * .54 / node.width)), 0);
        return lines * line;
    };
    const bounds = node => ({x: node.x, y: node.y, w: node.width, h: node.type === "TEXT" ? textBounds(node) : node.height});
    const intersects = (a,b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
    function checkBounds(parent) {
        for (const node of parent.children.filter(n => n.visible)) {
            const b = bounds(node);
            assert(b.x >= -.01 && b.y >= -.01 && b.x + b.w <= parent.width + .01 && b.y + b.h <= parent.height + .01,
                "Camada fora dos limites: " + parent.name + " / " + node.name + " " + JSON.stringify(b));
        }
    }
    function checkOverlap(nodes) {
        for (let i=0;i<nodes.length;i++) for (let j=i+1;j<nodes.length;j++) {
            assert(!intersects(bounds(nodes[i]),bounds(nodes[j])), "Sobreposição: " + nodes[i].name + " / " + nodes[j].name);
        }
    }
    for (const parent of [wire, expanded, compact, content, tooltip]) checkBounds(parent);
    checkOverlap(content.children);
    checkOverlap(compact.children);
    assert(intersects(bounds(expanded.children[0]), bounds(expanded.children.at(-1))), "Sobreposição intencional do menu aberto");
    for (const card of content.children.filter(n => n.type === "FRAME")) {
        checkBounds(card);
        // Grades, faixas de cobertura, barras e seus fundos se sobrepõem por definição.
        checkOverlap(card.children.filter(n => n.type === "TEXT" && n.visible));
    }
    const count = api.root.findAll(() => true).length;
    const previousName = content.name;
    content.name = "Ajuste manual no master";
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 0 && api.root.findAll(() => true).length === count
        && content.name === "Ajuste manual no master" && managed("executive/expanded") === expanded, "Reexecução preserva IDs e edições manuais");
    const ranks = content.children.filter(node => node.name.startsWith("Categorias ·") || node.name.startsWith("UFs ·"));
    assert(ranks.every(card => card.width === 652 && card.children.filter(n => n.name === "Base da barra").every(n => !n.visible)), "Rankings sem trilhos decorativos");
    assert(bound.get("monthly/201609/coverage").opacity === .65 && bound.get("monthly/201610/bar").width === 20, "Acabamento mensal");
    results.push("Limites e alinhamentos, menu compacto padrão, sobreposição, rankings e reexecução");

    // Simula uma representação anterior do mesmo valor real, sem inventar resultados de negócio.
    const value = bound.get("kpi/value");
    const valueText = value.findOne(n => n.type === "TEXT" && n.name === "Valor");
    valueText.characters = "R$ 13.221.498,11";
    setMeta(value, "exec_applied", snapshot(readExecutiveBinding(value, specs.get("kpi/value"))));
    setMeta(content, "exec_snapshot", "formatação anterior da mesma fotografia");
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 1 && valueText.characters === "R$ 13,22 mi"
        && managed("executive/content") === content, "Atualização de campo agregado em lugar");
    valueText.characters = "Anotação manual";
    setMeta(content, "exec_snapshot", "fotografia anterior");
    result = await runPlugin(api);
    assert(!result.ok && result.error.includes("Campo agregado alterado manualmente") && valueText.characters === "Anotação manual"
        && api.root.findAll(() => true).length === count, "Atualização em conflito deve preservar a fotografia anterior");
    content.name = previousName;
    results.push("Atualização agregada sem substituir componentes e proteção de alterações manuais");

    // A estrutura original ainda é construída pelos mesmos geradores. Simula um arquivo
    // salvo antes da aplicação da revisão visual, sem trocar dados nem inventar resultados.
    const legacyApi = createMock();
    legacyApi.command = "design";
    assert((await runPlugin(legacyApi)).ok, "Biblioteca da fixture de migração");
    const legacyRun = new Function("console", code + "\nreturn async api => { refineExecutiveScreens = async () => {}; refineExecutiveWireframe = async () => {}; return runPlugin(api); };")({log() {}, error() {}});
    legacyApi.command = "executive";
    assert((await legacyRun(legacyApi)).ok, "Estrutura anterior da Visão Executiva");
    const legacy = key => legacyApi.root.findOne(n => getMeta(n) === key && n.type !== "INSTANCE");
    const legacyContent = legacy("executive/content");
    const legacyExpanded = legacy("executive/expanded");
    const legacyCompact = legacy("executive/compact");
    const legacyView = legacyCompact.children[1];
    const allIds = legacyApi.root.findAll(n => Boolean(getMeta(n)) && n.type !== "INSTANCE").map(n => [getMeta(n), n.id]);
    const oldCount = legacyApi.root.findAll(() => true).length;
    const title = legacyContent.children.find(n => n.name === "Título");
    title.y = 2;
    result = await runPlugin(legacyApi);
    assert(!result.ok && result.error.includes("Ajuste manual de layout preservado")
        && title.y === 2 && legacyContent.parent === legacyExpanded
        && legacyApi.root.findAll(() => true).length === oldCount, "Conflito manual preserva a estrutura anterior");
    title.y = 0;
    result = await runPlugin(legacyApi);
    assert(result.ok && legacyContent.parent === legacyCompact && legacyExpanded.children[0] === legacyView
        && allIds.every(([key, id]) => legacy(key)?.id === id), "Migração mantém os identificadores e a instância original");
    result = await runPlugin(legacyApi);
    assert(result.ok && result.created === 0 && result.updated === 0, "Reexecução após migração visual");
    results.push("Migração visual da estrutura existente, IDs preservados e recuperação de conflito manual");
    return results;
}

async function runProductsTests(code, sourceCode) {
    const {runPlugin, getMeta, setMeta, productsSnapshot, productsBindings, snapshot, readExecutiveBinding} =
        new Function("console", code + "\nreturn {runPlugin,getMeta,setMeta,productsSnapshot,productsBindings,snapshot,readExecutiveBinding};")({log() {}, error() {}});
    const data = productsSnapshot();
    const specs = productsBindings(data);
    const results = [];
    const api = createMock();
    api.command = "products";
    const source = new Function("console", sourceCode + "\nreturn runPlugin;")({log() {}, error() {}});
    assert(!(await source(api)).ok && api.root.children.length === 1, "Comando 04 sem fotografia");
    api.command = "design";
    assert((await runPlugin(api)).ok, "Biblioteca");
    api.command = "products";
    assert(!(await runPlugin(api)).ok && api.root.children[2].children.length === 0, "Estilos refinados necessários");
    api.command = "executive";
    assert((await runPlugin(api)).ok, "Visão Executiva preparada");
    const managed = key => api.root.findOne(n => getMeta(n) === key && n.type !== "INSTANCE");
    // Inclui atributos visuais e metadados, além dos IDs, para detectar alterações indevidas.
    const signature = parent => JSON.stringify([parent, ...parent.findAll(() => true)].map(n => [
        n.id, n.type, n.name, n.x, n.y, n.width, n.height, n.characters, n.visible,
        n.fillStyleId, n.strokeStyleId, n.textStyleId, n.mainComponent?.id, n.meta,
    ]));
    const executive = [managed("section/executive-wireframe"), managed("section/executive-design")];
    const earlier = executive.map(signature);
    const library = signature(api.root.children[1]);
    const manual = api.createRectangle();
    manual.name = "Conteúdo manual";
    api.root.children[2].appendChild(manual);
    api.command = "products";
    let result = await runPlugin(api);
    assert(result.ok, "Produtos e Clientes: " + result.error);
    const section = managed("section/products-clients");
    const wire = managed("products/wireframe");
    const compact = managed("products/compact");
    const expanded = managed("products/expanded");
    const content = managed("products/content");
    const tooltip = managed("products/tooltip-example");
    const overlay = managed("products/overlay");
    assert(api.root.children.length === 3 && api.root.children[2].children.includes(manual)
        && executive.every((node, index) => signature(node) === earlier[index])
        && signature(api.root.children[1]) === library, "Biblioteca, Visão Executiva e conteúdo manual preservados");
    assert(section.y >= Math.max(...executive.map(node => node.y + node.height)), "Seção própria sem sobreposição");
    for (const node of [wire, compact, expanded]) assert(node.type === "FRAME" && node.width === 1440 && node.height === 810, "Frame desktop");
    assert(compact.children[0].mainComponent === managed("nav/sidebar/1-true") && compact.children[1] === content
        && expanded.children[0].mainComponent === content && expanded.children.at(-1).mainComponent === managed("nav/sidebar/1-false")
        && content.width === 1320 && content.x === 96 && expanded.children[0].x === 96
        && expanded.children[1] === overlay && overlay.width === 1208 && overlay.x === 232,
        "Página selecionada e conteúdo compartilhado nos dois estados");
    const variants = ["principal", "secundario", "percentual", "monetario"];
    const kpis = content.children.filter(n => n.type === "INSTANCE" && /^(P01|C05|P04|P06)/.test(n.name));
    assert(kpis.length === 4 && kpis.every((n,i) => n.width === 318 && n.height === 128
        && n.mainComponent === managed("kpi/cards/" + variants[i])), "Instâncias KPI refinadas");
    const glyph = kpis[0].findOne(n => n.name === "Fundo do ícone").children[0];
    assert(glyph.mainComponent === managed("icons/users"), "Ícone de clientes no cartão principal");
    const bound = new Map();
    for (const root of [content, tooltip]) {
        for (const node of root.findAll(n => Boolean(getMeta(n, "exec_binding")))) {
            const key = getMeta(node, "exec_binding");
            assert(!bound.has(key), "Binding único");
            bound.set(key, node);
        }
    }
    assert(bound.size === specs.size && [...specs].every(([key,spec]) =>
        getMeta(bound.get(key), "exec_applied") === snapshot(readExecutiveBinding(bound.get(key), spec))), "Campos reais vinculados");
    const slot = key => readExecutiveBinding(bound.get(key), specs.get(key)).values.Valor;
    const label = key => bound.get(key).characters;
    assert(slot("products/kpi/clients") === "93.358" && slot("products/kpi/items") === "110.197"
        && slot("products/kpi/recurrence") === "3,00%" && slot("products/kpi/value") === "R$ 141,62", "Quatro KPIs reais");
    assert(label("products/items/0/label") === "Cama, mesa e banho" && label("products/items/0/value") === "10.953"
        && label("products/items/3/label") === "Móveis e decoração" && label("products/items/3/value") === "8.160"
        && label("products/items/watch").includes("2º em valor e 7º em itens"), "Ranking real por quantidade");
    assert(label("products/recurrence/one") === "90.557" && label("products/recurrence/multiple") === "2.801"
        && label("products/recurrence/rate") === "3,00%" && label("products/recurrence/average").includes("1,0334"), "Denominador da recorrência");
    assert(Math.abs(bound.get("products/recurrence/one-bar").width + bound.get("products/recurrence/multiple-bar").width - 397) < .001
        && label("products/concentration/top5") === "39,83%" && label("products/concentration/top18") === "81,29%"
        && label("products/concentration/groups").startsWith("74"), "Composições proporcionais");
    assert(Math.abs([0,1,2].reduce((sum,i) => sum + bound.get("products/concentration/"+i+"/bar").width,0) - 620) < .001
        && label("products/profile/0/value") === "R$ 137,96" && label("products/profile/1/value") === "R$ 245,35"
        && label("products/profile/1/clients") === "2.573 clientes" && label("products/profile/2/clients") === "181 clientes", "Concentração integral e perfil");
    results.push("Produtos e Clientes com agregados reais, componentes e Visão Executiva preservada");

    // Estimativa de textos posicionados explicitamente. Auto Layout e renderização final
    // permanecem sujeitos ao motor do editor.
    const textHeight = node => {
        const style = api.allResources().find(item => item.id === node.textStyleId);
        const size = style?.fontSize ?? node.fontSize ?? 12;
        const line = style?.lineHeight?.value ?? node.lineHeight?.value ?? 18;
        return node.characters.split("\n").reduce((sum, value) =>
            sum + Math.max(1, Math.ceil(value.length * size * .54 / node.width)), 0) * line;
    };
    const bounds = n => ({x:n.x,y:n.y,w:n.width,h:n.type === "TEXT" ? textHeight(n) : n.height});
    const intersects = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y<b.y+b.h && a.y+a.h>b.y;
    function checkBounds(parent) {
        for (const node of parent.children.filter(n => n.visible)) {
            const b = bounds(node);
            assert(b.x >= -.01 && b.y >= -.01 && b.x+b.w <= parent.width+.01 && b.y+b.h <= parent.height+.01,
                "Camada fora dos limites: " + parent.name + " / " + node.name + " " + JSON.stringify(b));
        }
    }
    function checkOverlap(nodes) {
        for(let i=0;i<nodes.length;i++) for(let j=i+1;j<nodes.length;j++) {
            assert(!intersects(bounds(nodes[i]), bounds(nodes[j])), "Sobreposição: " + nodes[i].name + " / " + nodes[j].name);
        }
    }
    for (const node of [wire, compact, expanded, content, tooltip]) checkBounds(node);
    checkOverlap(content.children);
    checkOverlap(compact.children);
    for (const card of content.children.filter(n => n.type === "FRAME")) {
        checkBounds(card);
        checkOverlap(card.children.filter(n => n.type === "TEXT" && n.visible));
    }
    const count = api.root.findAll(() => true).length;
    const ids = section.findAll(n => n.type !== "INSTANCE").map(n => n.id).join(",");
    content.name = "Ajuste manual no master de produtos";
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 0 && api.root.findAll(() => true).length === count
        && section.findAll(n => n.type !== "INSTANCE").map(n => n.id).join(",") === ids
        && content.name === "Ajuste manual no master de produtos", "Reexecução sem duplicação");
    api.command = "executive";
    const productsBefore = signature(section);
    assert((await runPlugin(api)).ok && signature(section) === productsBefore, "Compatibilidade do comando 03");
    results.push("Layout fixo, limites estimados, reexecução e compatibilidade entre telas");

    api.command = "products";
    const card = bound.get("products/kpi/clients");
    const value = card.findOne(n => n.type === "TEXT" && n.name === "Valor");
    value.characters = "93358";
    setMeta(card, "exec_applied", snapshot(readExecutiveBinding(card, specs.get("products/kpi/clients"))));
    setMeta(content, "exec_snapshot", "formatação anterior do mesmo valor");
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 1 && value.characters === "93.358"
        && managed("products/content") === content, "Atualização conservadora");
    value.characters = "Anotado manualmente";
    setMeta(content, "exec_snapshot", "fotografia anterior");
    const unchanged = signature(section);
    result = await runPlugin(api);
    assert(!result.ok && result.error.includes("Campo agregado alterado manualmente") && signature(section) === unchanged,
        "Conflito manual preserva a fotografia anterior");
    results.push("Atualização da fotografia sem sobrescrever edição manual");
    return results;
}


async function runLogisticsTests(code, sourceCode) {
    const {runPlugin, getMeta, setMeta, logisticsSnapshot, logisticsBindings, snapshot, readExecutiveBinding, PALETTE, contrast} =
        new Function("console", code + "\nreturn {runPlugin,getMeta,setMeta,logisticsSnapshot,logisticsBindings,snapshot,readExecutiveBinding,PALETTE,contrast};")({log() {}, error() {}});
    const data = logisticsSnapshot();
    const specs = logisticsBindings(data);
    const api = createMock();
    api.command = "logistics";
    const source = new Function("console", sourceCode + "\nreturn runPlugin;")({log() {}, error() {}});
    assert(!(await source(api)).ok && api.root.children.length === 1, "Comando 05 sem fotografia");
    for (const command of ["design", "executive", "products"]) {
        api.command = command;
        assert((await runPlugin(api)).ok, "Preparação: " + command);
    }
    const managed = key => api.root.findOne(n => getMeta(n) === key && n.type !== "INSTANCE");
    const signature = parent => JSON.stringify([parent, ...parent.findAll(() => true)].map(n => [
        n.id, n.type, n.name, n.x, n.y, n.width, n.height, n.characters, n.visible,
        n.fillStyleId, n.strokeStyleId, n.textStyleId, n.mainComponent?.id, n.meta,
    ]));
    const earlier = [api.root.children[1], managed("section/executive-wireframe"),
        managed("section/executive-design"), managed("section/products-clients")];
    const signatures = earlier.map(signature);
    const manual = api.createRectangle();
    manual.name = "Conteúdo manual";
    api.root.children[2].appendChild(manual);
    api.command = "logistics";
    let result = await runPlugin(api);
    assert(result.ok, "Logística e Satisfação: " + result.error);
    const section = managed("section/logistics-satisfaction");
    const wire = managed("logistics/wireframe");
    const compact = managed("logistics/compact");
    const expanded = managed("logistics/expanded");
    const content = managed("logistics/content");
    const tooltip = managed("logistics/tooltip-example");
    assert(api.root.children.length === 3 && api.root.children[2].children.includes(manual)
        && earlier.every((node, i) => signature(node) === signatures[i]), "Biblioteca e duas telas preservadas");
    assert(section.y >= Math.max(...earlier.slice(1).map(node => node.y + node.height)), "Seção própria");
    for (const node of [wire, compact, expanded]) assert(node.width === 1440 && node.height === 810, "Frame desktop");
    assert(compact.children[0].mainComponent === managed("nav/sidebar/2-true")
        && compact.children[1] === content && content.width === 1320 && content.x === 96
        && expanded.children[0].mainComponent === content && expanded.children[0].x === 96
        && expanded.children[1] === managed("logistics/overlay")
        && expanded.children[1].x === 232 && expanded.children[1].width === 1208
        && expanded.children.at(-1).mainComponent === managed("nav/sidebar/2-false"), "Navegação e conteúdo compartilhado");
    const bound = new Map();
    for (const root of [content, tooltip]) for (const node of root.findAll(n => Boolean(getMeta(n, "exec_binding")))) {
        const key = getMeta(node, "exec_binding");
        assert(!bound.has(key), "Campo agregado único");
        bound.set(key, node);
    }
    assert(bound.size === specs.size && [...specs].every(([key,spec]) =>
        getMeta(bound.get(key), "exec_applied") === snapshot(readExecutiveBinding(bound.get(key), spec))), "Fotografia vinculada");
    const slot = key => readExecutiveBinding(bound.get("logistics/kpi/" + key), specs.get("logistics/kpi/" + key)).values.Valor;
    const label = key => bound.get("logistics/" + key).characters;
    const style = key => {
        const resource = api.allResources().find(r => getMeta(r) === "style/paint/" + key);
        assert(resource, "Token local " + key);
        return resource.id;
    };
    assert(slot("delivery") === "12,50 dias" && slot("late") === "6,77%"
        && slot("score") === "4,09" && slot("punctual") === "93,23%", "Quatro KPIs reais");
    for (const [key, variant] of [["delivery", "principal"], ["late", "percentual"], ["score", "avaliacao"], ["punctual", "percentual"]]) {
        const kpi = bound.get("logistics/kpi/" + key);
        assert(kpi.mainComponent === managed("kpi/cards/" + variant) && kpi.width === 318 && kpi.height === 128, "KPI nativo " + key);
    }
    for (const [key, token, icon] of [["late", "error", "alert"], ["punctual", "success", "check"]]) {
        const kpi = bound.get("logistics/kpi/" + key);
        const badge = kpi.findOne(n => n.name === "Fundo do ícone");
        assert(badge.children[0].mainComponent === managed("icons/" + icon)
            && badge.fillStyleId === style(token + "Subtle")
            && kpi.findOne(n => n.name === "Valor").fillStyleId === style(token), "Semântica nos KPIs");
    }
    assert(data.bands.length === 5 && [0,1,2,3,4].map(i => label("band/" + i + "/value")).join("|")
        === "9,27%|32,17%|67,65%|80,03%|78,29%"
        && bound.get("logistics/band/3/bar").height > bound.get("logistics/band/4/bar").height, "Faixas exclusivas e proporções reais");
    for (let i = 0; i < 5; i++) {
        assert(bound.get("logistics/band/" + i + "/bar").fillStyleId === style(i === 0 ? "success" : "error"), "Semântica das faixas");
        assert(bound.get("logistics/rating/" + i + "/bar").fillStyleId === style(i < 2 ? "error" : i === 2 ? "warning" : "success"), "Semântica das notas");
    }
    assert(label("comparison/ratio") === "6,73×" && label("comparison/difference") === "+53,14 p.p."
        && label("comparison/late/reviews") === "6.409 respostas"
        && label("state/rj").includes("22,88% dos atrasos e 13,31%")
        && label("state/3/late") === "1.820" && label("state/0/eligible") === "397", "Associação e recortes regionais");
    assert([0,1,2,3,4].map(i => label("distribution/" + i + "/value")).join("|")
        === "30.677|37.975|16.168|6.898|4.729" && label("rating/4/value") === "57.328", "Distribuições reais");
    for (const token of ["success", "error", "warning"]) {
        assert(contrast(PALETTE[token], PALETTE.surface) >= 4.5
            && contrast(PALETTE[token], PALETTE[token + "Subtle"]) >= 4.5, "Contraste semântico " + token);
    }
    const bounds = n => {
        const style = api.allResources().find(item => item.id === n.textStyleId);
        const size = style?.fontSize ?? n.fontSize ?? 12;
        const line = style?.lineHeight?.value ?? n.lineHeight?.value ?? 18;
        const height = n.type === "TEXT" ? n.characters.split("\n").reduce((sum, str) =>
            sum + Math.max(1, Math.ceil(str.length * size * .54 / n.width)), 0) * line : n.height;
        return {x:n.x, y:n.y, w:n.width, h:height};
    };
    const intersects = (a,b) => a.x < b.x+b.w && a.x+a.w > b.x && a.y<b.y+b.h && a.y+a.h>b.y;
    function checkBounds(parent) {
        for (const node of parent.children.filter(n => n.visible)) {
            const b = bounds(node);
            assert(b.x >= -.01 && b.y >= -.01 && b.x+b.w <= parent.width+.01 && b.y+b.h <= parent.height+.01,
                "Camada fora dos limites: " + parent.name + " / " + node.name + " " + JSON.stringify(b));
        }
    }
    function checkOverlap(nodes) {
        for(let i=0;i<nodes.length;i++) for(let j=i+1;j<nodes.length;j++) {
            assert(!intersects(bounds(nodes[i]), bounds(nodes[j])), "Sobreposição: " + nodes[i].name + " / " + nodes[j].name);
        }
    }
    for (const node of [wire,compact,expanded,content,tooltip]) checkBounds(node);
    checkOverlap(content.children);
    checkOverlap(compact.children);
    checkOverlap(tooltip.children);
    for (const card of [...content.children, ...tooltip.children].filter(n => n.type === "FRAME")) {
        checkBounds(card);
        checkOverlap(card.children.filter(n => n.type === "TEXT" && n.visible));
    }
    const count = api.root.findAll(() => true).length;
    content.name = "Ajuste manual no master logístico";
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 0 && api.root.findAll(() => true).length === count
        && content.name === "Ajuste manual no master logístico" && managed("logistics/content") === content, "Reexecução");
    const before = signature(section);
    for (const command of ["design", "executive", "products"]) {
        api.command = command;
        assert((await runPlugin(api)).ok && signature(section) === before, "Comando anterior preserva logística: " + command);
    }
    api.command = "logistics";
    const card = bound.get("logistics/kpi/delivery");
    const value = card.findOne(n => n.name === "Valor");
    value.characters = "12,50 d";
    setMeta(card, "exec_applied", snapshot(readExecutiveBinding(card, specs.get("logistics/kpi/delivery"))));
    setMeta(content, "exec_snapshot", "formatação anterior");
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 1 && value.characters === "12,50 dias", "Atualização conservadora");
    value.characters = "Anotação manual";
    setMeta(content, "exec_snapshot", "fotografia anterior");
    const preserved = signature(section);
    result = await runPlugin(api);
    assert(!result.ok && result.error.includes("Campo agregado alterado manualmente") && signature(section) === preserved, "Conflito preservado");
    return ["Logística e Satisfação: quatro KPIs, faixas exclusivas, recortes, distribuições e contrastes",
        "Layout e tooltips estimados, preservação das outras telas e atualização sem duplicação"];
}


async function runPrototypeTests(code, sourceCode) {
    const {runPlugin, getMeta, setMeta, prototypeReactionSignature} =
        new Function("console", code + "\nreturn {runPlugin,getMeta,setMeta,prototypeReactionSignature};")({log() {}, error() {}});
    const source = new Function("console", sourceCode + "\nreturn runPlugin;")({log() {}, error() {}});
    const api = createMock();
    api.command = "prototype";
    assert(!(await source(api)).ok && api.root.children.length === 1, "Comando 06 exige bundle");
    api.command = "design";
    assert((await runPlugin(api)).ok, "Biblioteca para protótipo");
    api.command = "prototype";
    assert(!(await runPlugin(api)).ok && api.root.children[2].children.length === 0, "Três telas obrigatórias");
    for (const command of ["executive", "products", "logistics"]) {
        api.command = command;
        assert((await runPlugin(api)).ok, "Tela preparada: " + command);
    }
    const managed = key => api.root.findOne(n => getMeta(n) === key && n.type !== "INSTANCE");
    const prefixes = ["executive", "products", "logistics"];
    // A simulação não calcula Auto Layout. Materializa só as posições da sidebar
    // usadas pelo teste, de acordo com a geometria declarada nos componentes.
    for (const [index, prefix] of prefixes.entries()) {
        for (const compact of [true, false]) {
            const screen = managed(prefix + (compact ? "/compact" : "/expanded"));
            const sidebar = screen.children.find(n => n.mainComponent === managed("nav/sidebar/" + index + "-" + compact));
            const group = sidebar.children.find(n => n.name === "Navegação e identidade");
            group.x = compact ? 12 : 16; group.y = 24;
            const brand = group.children.find(n => n.name === "Identidade");
            const toggle = brand.children.find(n => n.name === "Recolhimento");
            toggle.x = compact ? 8 : 168; toggle.y = compact ? 48 : 16;
            const items = group.children.filter(n => n.type === "INSTANCE");
            items.forEach((item, i) => { item.x = 0; item.y = (compact ? 104 : 72) + i * 52; });
        }
    }
    const dashboard = api.root.children[2];
    const visualSignature = parent => JSON.stringify([parent, ...parent.findAll(() => true)]
        .filter(n => !getMeta(n).startsWith("prototype/") && !getMeta(n).startsWith("section/prototype")
            && ![n, ...ancestors(n)].some(a => getMeta(a) === "prototype/filters"))
        .map(n => [n.id,n.type,n.name,n.x,n.y,n.width,n.height,n.characters,n.visible,n.fillStyleId,n.strokeStyleId,n.textStyleId,n.mainComponent?.id]));
    function ancestors(node) {
        const result = [];
        for (let parent = node.parent; parent; parent = parent.parent) result.push(parent);
        return result;
    }
    const library = visualSignature(api.root.children[1]);
    const preserved = prefixes.map(prefix => visualSignature(managed(prefix + "/content")));
    const compact = prefixes.map(prefix => managed(prefix + "/compact"));
    const expanded = prefixes.map(prefix => managed(prefix + "/expanded"));
    const allBefore = dashboard.findAll(() => true).map(n => n.id);
    const manual = api.createRectangle();
    manual.name = "Anotação independente";
    dashboard.appendChild(manual);
    api.command = "prototype";
    let result = await runPlugin(api);
    assert(result.ok, "Prototipação: " + result.error);
    assert(api.root.children.length === 3 && api.currentPage === dashboard && dashboard.selection[0] === compact[0], "Página e início selecionado");
    assert(result.warnings.some(w => w.includes("ponto inicial")), "Propriedade somente de leitura informada");
    assert(allBefore.every(id => dashboard.findOne(n => n.id === id)), "IDs anteriores preservados");
    assert(visualSignature(api.root.children[1]) === library && prefixes.every((prefix,i) =>
        visualSignature(managed(prefix + "/content")) === preserved[i]), "Biblioteca e masters preservados");
    const action = node => {
        const clicks = node.reactions.filter(r => r.trigger?.type === "ON_CLICK");
        assert(clicks.length === 1 && clicks[0].actions.length === 1, "Clique único: " + node.name);
        return clicks[0].actions[0];
    };
    const hot = key => managed("prototype/hotspot/" + key);
    const filter = managed("prototype/filters");
    assert(filter.width === 1440 && filter.height === 810 && filter.parent === managed("section/prototype"), "Overlay compartilhado");
    for (const [index,prefix] of prefixes.entries()) {
        assert(action(hot(prefix + "/compact/toggle")).destinationId === expanded[index].id
            && action(hot(prefix + "/expanded/toggle")).destinationId === compact[index].id
            && action(managed(prefix + "/overlay")).destinationId === compact[index].id, "Abertura e fechamento");
        for (let target = 0; target < 3; target++) {
            if (target !== index) assert(action(hot(prefix + "/compact/nav/" + target)).destinationId === compact[target].id, "Navegação compacta");
            else assert(!hot(prefix + "/compact/nav/" + target), "Sem autonav no item ativo");
            assert(action(hot(prefix + "/expanded/nav/" + target)).destinationId === compact[target].id, "Navegação expandida");
        }
        assert(action(hot(prefix + "/filters")).navigation === "OVERLAY"
            && action(hot(prefix + "/filters")).destinationId === filter.id, "Filtros compartilhados");
        assert(action(hot(prefix + "/tooltip/0")).destinationId === managed(prefix + "/tooltip-example").id
            && action(managed(prefix + "/tooltip-example")).type === "CLOSE", "Tooltip representativo com retorno");
    }
    assert(action(hot("logistics/tooltip/1")).navigation === "OVERLAY"
        && action(hot("logistics/tooltip/2")).navigation === "OVERLAY", "População de avaliações e prazos");
    const panel = managed("prototype/filters/panel");
    const apply = panel.children.find(n => n.mainComponent === managed("controls/primary/Padrão"));
    for (const control of [managed("prototype/filters/close"), managed("prototype/filters/outside"), apply]) {
        assert(action(control).type === "CLOSE", "Retorno do painel");
    }
    const hotspots = dashboard.findAll(n => getMeta(n).startsWith("prototype/hotspot/"));
    assert(hotspots.length === 29 && hotspots.every(n => n.x >= 0 && n.y >= 0 && n.x+n.width <= n.parent.width
        && n.y+n.height <= n.parent.height && n.fills[0].opacity === 0), "Áreas transparentes dentro dos frames");
    const panelText = panel.children.filter(n => n.type === "TEXT");
    for (const node of panel.children) {
        const style = api.allResources().find(r => r.id === node.textStyleId);
        const fontSize = style?.fontSize ?? node.fontSize ?? 12;
        const line = style?.lineHeight?.value ?? node.lineHeight?.value ?? 18;
        const height = node.type === "TEXT" ? Math.max(1, Math.ceil(node.characters.length * fontSize * .54 / node.width)) * line : node.height;
        assert(node.x >= 0 && node.y >= 0 && node.x + node.width <= panel.width
            && node.y + height <= panel.height, "Limites estimados do painel: " + node.name);
    }
    assert(panelText.some(n => n.characters.includes("fotografia histórica fixa"))
        && panelText.some(n => n.characters.includes("indisponíveis como filtros globais")), "Escopo demonstrativo explícito");
    for (const prefix of prefixes) {
        const content = managed(prefix + "/content");
        const modules = content.children.filter(n => n.type === "FRAME" || (n.type === "INSTANCE" && n.width === 318));
        const expected = [[0,124,318,128],[334,124,318,128],[668,124,318,128],[1002,124,318,128],
            [0,268,875,248],[891,268,429,248],[0,532,652,230],[668,532,652,230]];
        assert(modules.length === expected.length && modules.every((node,i) =>
            [node.x,node.y,node.width,node.height].every((value,j) => value === expected[i][j])),
            "Coordenadas de handoff: " + prefix);
    }
    const count = api.root.findAll(() => true).length;
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && result.updated === 0 && api.root.findAll(() => true).length === count, "Reexecução sem duplicação");
    // Um destino anterior gerenciado pode ser corrigido, com preservação de gatilho distinto.
    const trigger = hot("executive/compact/toggle");
    const old = {trigger:{type:"ON_CLICK"},actions:[{type:"NODE",destinationId:compact[1].id,navigation:"NAVIGATE",transition:null}]};
    const hover = {trigger:{type:"ON_HOVER"},actions:[{type:"NODE",destinationId:compact[2].id,navigation:"NAVIGATE",transition:null}]};
    await trigger.setReactionsAsync([old, hover]);
    setMeta(trigger, "prototype_applied", prototypeReactionSignature(old));
    result = await runPlugin(api);
    assert(result.ok && result.created === 0 && action(trigger).destinationId === expanded[0].id
        && trigger.reactions.some(r => r.trigger.type === "ON_HOVER"), "Atualiza conexão gerenciada e preserva gatilho distinto");
    // Edição manual não pode ser substituída nem criar uma cópia do controle.
    await trigger.setReactionsAsync([old, hover]);
    const before = JSON.stringify(trigger.reactions);
    result = await runPlugin(api);
    assert(!result.ok && result.error.includes("Interação manual preservada") && JSON.stringify(trigger.reactions) === before
        && api.root.findAll(() => true).length === count, "Conflito preservado");
    for (const command of ["design", "executive", "products", "logistics"]) {
        api.command = command;
        result = await runPlugin(api);
        assert(result.ok && api.root.findAll(() => true).length === count, "Comando anterior preserva protótipo: " + command);
    }
    return ["Prototipação: frames aprovados, navegação, sobreposição, filtros e tooltips",
        "Conexões conservadoras, reexecução, preservação de IDs, ajustes e comandos anteriores"];
}

if (typeof module !== "undefined" && typeof require !== "undefined" && require.main === module) {
    const fs = require("node:fs");
    const path = require("node:path");
    const source = fs.readFileSync(path.join(__dirname, "code.js"), "utf8");
    const bundled = path.join(__dirname, "../../.tools/figma-dashboard/code.js");
    runPluginTests(source)
        .then(async results => {
            if (!fs.existsSync(bundled)) throw new Error("Execute prepare_executive_data.py antes dos testes da Visão Executiva.");
            const bundle = fs.readFileSync(bundled, "utf8");
            const executive = await runExecutiveTests(bundle, source);
            const products = await runProductsTests(bundle, source);
            const logistics = await runLogisticsTests(bundle, source);
            const prototype = await runPrototypeTests(bundle, source);
            for (const title of [...results, ...executive, ...products, ...logistics, ...prototype]) console.log("OK · " + title);
        })
        .catch(error => { console.error(error); process.exitCode = 1; });
}
