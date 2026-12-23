# Plugin local para Figma Desktop

Automação do design system do Olist Analytics por meio da Figma Plugin API, em JavaScript puro. O plugin cria elementos nativos no arquivo de design com três páginas e utiliza estilos locais, componentes, variantes e Auto Layout. A rede está desabilitada no manifesto.

- `manifest.json` declara o editor, o script e os três comandos.
- `code.js` contém a preparação do arquivo, tokens, construtores de componentes e lógica de reexecução.
- `executive.js` implementa o layout da Visão Executiva e a atualização dos campos agregados.
- `prepare_executive_data.py` prepara a cópia local do plugin com os agregados aprovados em `.tools/figma-dashboard/`.
- `test_plugin.js` exercita a lógica com uma simulação da API, sem acessar o editor.

## Comandos

1. **01 · Validar elementos nativos** — cria ou completa as três páginas e uma seção de teste contendo estilos, um conjunto de variantes e uma instância.
2. **02 · Gerar ou completar Design System** — cria as dez seções da biblioteca no arquivo preparado e aplica a atualização pontual de navegação, preservando os masters existentes.
3. **03 · Gerar ou atualizar Visão Executiva** — cria o wireframe, dois estados da tela de alta fidelidade e o exemplo de tooltip com os resultados reais. Utilize o manifesto da cópia local gerada pelo comando abaixo.

Para a primeira execução, siga o [guia de instalação e validação](../../docs/figma/plugin_setup.md). As definições da biblioteca estão em [Design system](../../docs/figma/design_system.md) e [Componentes](../../docs/figma/components.md).

## Preparar a fotografia local

Na raiz do repositório, com o ambiente Python do projeto e os Parquets disponíveis:

```sh
python tools/figma-plugin/prepare_executive_data.py
```

Importe `.tools/figma-dashboard/manifest.json` no Figma Desktop. Os mesmos comandos anteriores continuam disponíveis. O arquivo gerado contém apenas agregados da Visão Executiva e permanece fora do Git. [Instruções detalhadas](../../docs/figma/plugin_setup.md#gerar-ou-atualizar-a-visão-executiva)

## Testes locais

Após preparar a fotografia, em um ambiente com Node.js disponível, execute na raiz do repositório:

```sh
node tools/figma-plugin/test_plugin.js
```

O teste utiliza apenas JavaScript e módulos nativos do Node.js para leitura do código. A validação automatizada usa uma API simulada e a conferência de contraste e grid. A execução real foi confirmada no Figma Desktop com o plano Starter, incluindo a geração da biblioteca e a reexecução com zero novos objetos. A inspeção por MCP verificou a estrutura nativa, estilos, variáveis e amostras visuais. Os testes simulados também cobrem a atualização de navegação sobre a biblioteca anterior, seus identificadores, a reexecução e a preservação de ajustes manuais. O refinamento da navegação foi aprovado na revisão do projeto. A geração e atualização da Visão Executiva também são verificadas em simulação, utilizando a fotografia real. A primeira tela foi gerada no Figma Desktop e conferida pelas capturas fornecidas. A atualização mantém o menu compacto como estado padrão, expansão por sobreposição e o mesmo master de conteúdo. Os testes cobrem a migração visual e a proteção de ajustes manuais. O refinamento requer inspeção no editor.
