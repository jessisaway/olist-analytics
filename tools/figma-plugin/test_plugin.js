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
                for (const key of ["width", "height", "layoutMode", "characters", "x", "y"]) node[key] = source[key];
                node.meta = { ...source.meta };
                for (const child of source.children) node.appendChild(clone(child));
                return node;
            }
            const instance = clone(this, "INSTANCE");
            instance.mainComponent = this;
            return instance;
        }
        async getMainComponentAsync() { return this.mainComponent || null; }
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

if (typeof module !== "undefined" && typeof require !== "undefined" && require.main === module) {
    const fs = require("node:fs");
    const path = require("node:path");
    runPluginTests(fs.readFileSync(path.join(__dirname, "code.js"), "utf8"))
        .then(results => { for (const title of results) console.log("OK · " + title); })
        .catch(error => { console.error(error); process.exitCode = 1; });
}
