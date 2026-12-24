# Compatibilidade com Power BI

O design system define a experiência visual de um relatório de três páginas com canvas de 1440 × 810 px. A camada analítica segue o [modelo dimensional](../data_model.md), as [regras de negócio](../business_rules.md) e o [catálogo de indicadores](../kpi_dictionary.md).

| Elemento Figma | Estratégia de reprodução no Power BI Desktop |
| --- | --- |
| Canvas e grid | Tamanho de página personalizado 1440 × 810, alinhamento de objetos por coordenadas |
| Sidebar e identidade | Formas arredondadas (20/16 px), imagens/ícones e botões com navegação de páginas; seleção explícita por página com sobreposição de 18% ou cor equivalente #6C5DD1 |
| Menu compacto | Estado padrão de 72 px, controle de 32 × 32 px, menu expandido de 232 px sobreposto por bookmarks e painel de seleção |
| Cartão principal | Fundo em forma ou imagem de gradiente e cartão nativo com fundo transparente |
| Cartões secundários | Cartões nativos, contagem, valor e texto de contexto |
| Botões e filtros | Botões, segmentações, painel de seleção e indicadores de visibilidade |
| Linha, colunas e barras | Visuais nativos; rótulo de período, eixo temporal e unidades |
| Distribuição | Colunas por faixa com contagens coerentes com o contrato |
| Pareto | Gráfico combinado de colunas e linha, valor e participação acumulada |
| Tabela analítica | Tabela/matriz com volumes, denominadores e taxas |
| Participação/concentração | Cartão e barra de participação ou gráfico combinado |
| Tooltip, notas e estados | Tooltip nativo ou página de tooltip quando necessário, texto de contexto e formatação condicional |
| Tipografia | Inter quando reproduzível no ambiente; Segoe UI como alternativa |
| Tokens e estilos | Tema de relatório e ajustes locais de cores, fontes, bordas e fundos |

Auto Layout do Figma organiza os componentes e o Power BI utiliza posicionamento fixo. Os visuais mantêm a área útil de 1320 px e a origem x=96 nos dois estados. A expansão fica sobre o mesmo conjunto de visuais. Os bookmarks de navegação devem capturar apenas a visibilidade dos grupos do menu, com Data desabilitado, preservando as seleções dos filtros. Esse é o padrão previsto para as três páginas. A reprodução do gradiente, sombras e estados depende das capacidades e formatos suportados pelos visuais. Formas auxiliares e imagens de fundo preservam a hierarquia visual quando necessário. [Especificação dos bookmarks](powerbi_ui_spec.md#navegação-padrão-das-três-telas)


### Recursos decorativos e tema

O diretório [assets](assets/) contém os SVGs do símbolo original de 40 × 40, os ícones de navegação, expansão, filtros, KPI e o fundo de gradiente de 318 × 128. Os traçados derivam dos vetores do plugin, com a mesma paleta e traço arredondado. Aplicar `nav-*.svg` sobre a sidebar violeta, filtros e seletores nos controles claros, e `valor-principal.svg`, `clientes.svg`, `prazo.svg` em branco sobre o cartão principal. `atraso.svg` e `pontualidade.svg` usam os tokens semânticos. Usar `fundo-kpi.svg` atrás do cartão dinâmico, preservando fundo transparente e cantos do visual. Os demais fundos, gráficos, rótulos e valores serão nativos.

O [tema preliminar](olist_theme.json) utiliza classes de texto, cores de série e cores estruturais. O arquivo foi validado localmente contra o esquema oficial reportThemeSchema-2.160.json, e os 22 SVGs foram lidos como XML válido. A importação e a renderização real no Power BI Desktop ainda dependem de conferência, incluindo a disponibilidade de Inter. A formatação individual cobre as diferenças de raios, sombras, estilos de cartão e semântica de cores. [Temas personalizados](https://learn.microsoft.com/pt-br/power-bi/create-reports/report-themes-create-custom)

## Restrições analíticas

- Compra e UF do cadastro podem filtrar os indicadores conforme o modelo. O status no fato de pedidos precisa de regras explícitas para alcançar os demais fatos.
- Produto/categoria e vendedor filtram diretamente itens. Indicadores de pedidos, clientes, pagamentos e avaliações exigem a compatibilidade prevista no catálogo; categoria por presença em pedidos é um recorte específico, com sobreposição.
- A janela de comparação é jan/2017 a ago/2018. Exibir períodos de baixa cobertura e ausência de base válida; preservar os meses históricos.
- Taxas, participação, médias e recorrência devem recalcular suas populações corretas. O atraso segue dias de calendário e considera entregas classificáveis; indicar os volumes e evitar destaque de grupos com menos de 100 observações elegíveis.
- Satisfação por resposta e por pedido são populações distintas. A relação entre atraso e notas descreve associação.
- Valores monetários são exibidos em formato brasileiro. A ordenação de meses utiliza `year_month_key`, de mês `month` e de dia da semana `iso_weekday`.

A seleção de visuais e os filtros interativos seguirão [Requisitos do dashboard](../dashboard_requirements.md), incluindo dispersões e mapas quando pertinentes. A configuração detalhada dos módulos, do painel de filtros e da navegação está na [especificação visual](powerbi_ui_spec.md#configuração-reproduzível-e-inventário-de-visuais) e no [handoff](handoff.md). A implementação, validação de interações, importação do tema e medidas dependem da construção do relatório.

Documentação oficial: [Temas de relatório](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-report-themes) · [Indicadores](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-bookmarks) · [Botões](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-buttons) · [Interações entre visuais](https://learn.microsoft.com/pt-br/power-bi/create-reports/service-reports-visual-interactions).
