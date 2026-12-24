# Produtos e Clientes

A tela utiliza o padrão visual da Visão Executiva, com 1440 × 810 px, menu compacto padrão de 72 px, conteúdo fixo de 1320 px e expansão por sobreposição. A página Produtos e Clientes fica selecionada na navegação. Os componentes nativos reutilizados incluem a sidebar, os filtros, os cartões KPI refinados, cabeçalhos e tooltip.

## Indicadores do histórico

| Indicador | Resultado | Origem e população |
| --- | ---: | --- |
| P01 – Clientes únicos | 93.358 | `customer_summary.unique_customers`, identidades com compras entregues |
| C05 – Itens vendidos | 110.197 | `executive_totals.items_sold`, linhas de itens de pedidos entregues |
| P04 – Taxa de recorrência observada | 3,00% | `customer_summary.recurrence_rate`, 2.801 de 93.358 identidades |
| P06 – Valor médio de produtos por cliente | R$ 141,62 | `customer_summary.value_per_customer`, clientes elegíveis com valor conhecido |

Os cartões preservam os estilos e o gradiente aprovados, com ícone de clientes na instância principal. O valor por cliente compreende as compras elegíveis acumuladas na janela.

## Categorias e posições de valor

O gráfico apresenta as cinco categorias com mais itens entregues, segundo `category_performance.item_rank` calculado sobre os 74 grupos. As barras partem de zero, usam escala linear e indicam a contagem exata de linhas. Uma coluna mostra a posição de cada categoria no ranking integral por valor vendido.

| Posição em itens | Categoria | Itens | Posição em valor |
| ---: | --- | ---: | ---: |
| 1 | Cama, mesa e banho | 10.953 | 3 |
| 2 | Beleza e saúde | 9.465 | 1 |
| 3 | Esporte e lazer | 8.431 | 4 |
| 4 | Móveis e decoração | 8.160 | 6 |
| 5 | Informática e acessórios | 7.644 | 5 |

Relógios e presentes ocupa o segundo lugar por valor e o sétimo por itens. Essa diferença justifica priorizar quantidade nesta tela, complementando o ranking por valor da Visão Executiva. O tooltip de exemplo da categoria líder informa 10.953 itens, 9.272 pedidos distintos e terceira posição em valor. Pedidos distintos por categoria podem se sobrepor entre grupos.

A escolha estática de quantidade evita sugerir uma segmentação dinâmica inexistente no protótipo. No relatório, um eventual parâmetro de campos pode alternar C04, C05, P09 e P08, respeitando as unidades, o grão de item, a classificação da métrica selecionada e o denominador de cada contrato.

## Recorrência

`customer_summary` e `customer_frequency` reconciliam a população histórica entregue.

| Grupo | Identidades | Participação |
| --- | ---: | ---: |
| Uma compra | 90.557 | 97,00% |
| Duas ou mais compras | 2.801 | 3,00% |
| Total | 93.358 | 100,00% |

A barra de composição representa os dois grupos complementares e mostra contagens absolutas e percentuais. A frequência média de 1,0334 compra por cliente complementa a leitura. A recompra observada depende da janela selecionada; a ausência de nova compra durante essa janela permite apenas uma descrição da frequência observada.

## Concentração comercial

O módulo compacto utiliza a participação acumulada de `category_performance` em ordem decrescente de valor vendido. Os cinco primeiros grupos acumulam 39,83%, e os 18 primeiros, 81,29%. Os grupos de 6 a 18 representam 41,46%, e os demais, 18,71%, considerando o universo integral de 74 grupos de categoria.

A barra de 100% apresenta os três segmentos derivados desses acumulados, mantendo o denominador de todos os grupos. O recorte compacto preserva a leitura da concentração sem ocupar espaço com 74 rótulos. Uma futura análise detalhada pode utilizar Pareto nativo combinado de colunas e linha de participação acumulada.

## Perfil de compra

`customer_frequency` fornece a média de valor dos produtos acumulados por identidade, agrupada pelo número de compras entregues.

| Compras entregues | Identidades | Valor médio de produtos por cliente |
| ---: | ---: | ---: |
| 1 | 90.557 | R$ 137,96 |
| 2 | 2.573 | R$ 245,35 |
| 3 | 181 | R$ 364,50 |

As três barras usam a mesma escala monetária, iniciada em zero. A contagem de identidades acompanha cada grupo. O recorte de uma a três compras evita dar destaque aos grupos muito pequenos; o módulo de recorrência mantém a população completa. As diferenças são descritivas e incluem o efeito da quantidade de compras acumuladas.

## Filtros e compatibilidade

| Visual | Compra e UF | Categoria e vendedor |
| --- | --- | --- |
| C05 e ranking por itens, pedidos com categoria, valor da categoria | Recalcular no contexto selecionado | Aplicáveis localmente no grão de item, com pedidos distintos quando exigidos |
| P01, P04, P06, recorrência e perfil de compra | Recalcular identidades, frequências, numeradores e denominadores | Indisponíveis sem regra específica aprovada |
| Concentração P11 | Recalcular por valor no universo de comparação | Exibição de grupos selecionados exige preservar o denominador integral do contexto aprovado |

A seleção ou realce de categoria deve ficar restrita a visuais compatíveis de itens. No Power BI, usar **Editar interações** para impedir propagação indiscriminada para indicadores de cliente. Período e UF representam as dimensões da compra e do cadastro associado. O histórico inicial abrange set/2016–out/2018, com todas as UFs. A interface Figma é estática; os controles e a navegação funcional serão configurados durante a implantação do relatório.

## Preparação e atualização

O script local `tools/figma-plugin/prepare_executive_data.py` executa `run_analytics()` uma vez para ambas as telas. Seleciona somente os agregados necessários de `executive_totals`, `customer_summary`, `customer_frequency`, `category_performance` e os rótulos do período de compra. Valida as populações, a classificação integral e as reconciliações antes de incorporar `PRODUCTS_SNAPSHOT` à cópia local ignorada pelo Git. A Visão Executiva mantém sua própria fotografia.

O comando 04 cria uma seção específica na página Dashboard, com wireframe, estado compacto padrão, estado expandido e tooltip. Os dois estados compartilham um master de conteúdo. A atualização usa os mesmos metadados de campos agregados, verifica divergências manuais ao mudar a fotografia e reutiliza os identificadores.

A geração, o layout explícito e a preservação da Visão Executiva foram verificados na API simulada. A tela foi aprovada visualmente no Figma Desktop durante a validação do protótipo navegável. [Validação manual](prototype.md#validação-manual-aprovada)

[Contratos analíticos](../kpi_dictionary.md) · [Relatório de negócio](../../reports/business_analysis_report.md) · [Grid e coordenadas](wireframes.md) · [Especificação Power BI](powerbi_ui_spec.md)
