# Plugin local para Figma Desktop

Automação do design system do Olist Analytics por meio da Figma Plugin API, em JavaScript puro. O plugin cria elementos nativos no arquivo de design com três páginas e utiliza estilos locais, componentes, variantes e Auto Layout. A rede está desabilitada no manifesto.

- `manifest.json` declara o editor, o script e os dois comandos.
- `code.js` contém a preparação do arquivo, tokens, construtores de componentes e lógica de reexecução.
- `test_plugin.js` exercita a lógica com uma simulação da API, sem acessar o editor.

## Comandos

1. **01 · Validar elementos nativos** — cria ou completa as três páginas e uma seção de teste contendo estilos, um conjunto de variantes e uma instância.
2. **02 · Gerar ou completar Design System** — cria as dez seções da biblioteca no arquivo preparado e aplica a atualização pontual de navegação, preservando os masters existentes.

Para a primeira execução, siga o [guia de instalação e validação](../../docs/figma/plugin_setup.md). As definições da biblioteca estão em [Design system](../../docs/figma/design_system.md) e [Componentes](../../docs/figma/components.md).

## Testes locais

Em um ambiente com Node.js disponível, execute na raiz do repositório:

```sh
node tools/figma-plugin/test_plugin.js
```

O teste utiliza apenas JavaScript e módulos nativos do Node.js para leitura do código. A validação automatizada usa uma API simulada e a conferência de contraste e grid. A execução real foi confirmada no Figma Desktop com o plano Starter, incluindo a geração da biblioteca e a reexecução com zero novos objetos. A inspeção por MCP verificou a estrutura nativa, estilos, variáveis e amostras visuais. Os testes simulados também cobrem a atualização de navegação sobre a biblioteca anterior, seus identificadores, a reexecução e a preservação de ajustes manuais. O refinamento ainda precisa ser conferido visualmente no Figma.
