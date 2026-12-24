# Visão Executiva

O protótipo utiliza agregados da amostra histórica de compras de setembro de 2016 a outubro de 2018. Os elementos nativos são editáveis e formam uma fotografia estática dos resultados. Os cartões utilizam as variantes aprovadas, e a navegação, os filtros, os cabeçalhos de gráficos e o exemplo de tooltip reutilizam componentes locais do design system.

## Hierarquia e indicadores

| Indicador | Valor | Fonte | Apresentação |
| --- | ---: | --- | --- |
| C04 – Valor vendido dos produtos | R$ 13.221.498,11 | `executive_totals.sold_value` | R$ 13,22 mi, gradiente violeta |
| C01 – Pedidos realizados | 99.441 | `executive_totals.orders_placed` | Todos os status |
| C02 – Pedidos entregues | 96.478 | `executive_totals.orders_delivered` | Status entregue |
| C06 – Ticket médio de produtos | R$ 137,04 | `executive_totals.average_ticket` | 96.478 entregues com preço |

As quatro instâncias responsivas de 318 × 128 px ocupam uma linha, com ícones no canto superior direito, valores em 32 px e contexto em 13 px. O valor vendido é a soma dos preços dos itens de pedidos entregues, e o ticket usa somente pedidos entregues com preço conhecido. Pagamentos e fretes têm contratos próprios.

## Evolução comercial

O gráfico de colunas utiliza `monthly_performance`, com 26 meses cronologicamente ordenados e eixo em R$ mil. As alturas são calculadas a partir do valor monetário efetivamente registrado, em escala linear com base zero e quatro intervalos. Valores positivos menores que um pixel recebem um traço mínimo para permanecer visíveis. Um travessão sinaliza valor ausente e um zero explícito sinaliza soma conhecida igual a zero.

Setembro a dezembro de 2016 e setembro a outubro de 2018 recebem faixas âmbar com 65% de opacidade porque concentram somente 349 pedidos. As colunas de 20 px, a grade suave e os eixos de 12 px reforçam a legibilidade. Novembro de 2016 não tem registros, e setembro/outubro de 2018 têm pedidos sem produtos entregues. Os três meses têm valor vendido nulo. As baixas coberturas limitam a interpretação de possíveis quedas.

Cada camada de coluna contém em seu nome o mês, valor exato, pedidos entregues, ticket e eventual sinal de baixa cobertura. Um exemplo editável de tooltip mostra o pico observado de novembro de 2017, R$ 987.765,37, 7.289 entregues e ticket de R$ 135,51. O gráfico principal mantém apenas o valor vendido para dar espaço aos rankings e ao comparativo. As séries de pedidos e ticket também integram a fotografia e servem ao contexto do tooltip e à futura seleção de métricas. O comparativo apresenta as mudanças de volume e ticket na janela comparável.

## Crescimento comercial

A consulta `comparable_years` fornece exclusivamente os meses equivalentes de janeiro a agosto de 2017 e 2018.

| Medida | 2017 | 2018 | Variação |
| --- | ---: | ---: | ---: |
| Produtos entregues | R$ 2.993.456,13 | R$ 7.218.125,12 | +141,13% |
| Pedidos entregues | 21.998 | 52.783 | +139,94% |
| Ticket médio | R$ 136,08 | R$ 136,75 | +0,49% |

A diferença de R$ 4.224.668,99 é decomposta em R$ 4.189.178,42 associados ao efeito volume (99,16%) e R$ 35.490,57 ao efeito ticket (0,84%). A composição mostra o crescimento de valor em destaque, as variações de volume e ticket e uma barra proporcional dos efeitos aritméticos. O ticket ficou relativamente estável, e a decomposição depende da ordem adotada. O comparativo é histórico fixo e não recebe a futura interação dos filtros globais.

## Concentração

| Categoria (P10/P11) | Valor de produtos entregues |
| --- | ---: |
| Beleza e saúde | R$ 1.233.131,72 |
| Relógios e presentes | R$ 1.166.176,98 |
| Cama, mesa e banho | R$ 1.023.434,76 |
| Esporte e lazer | R$ 954.852,55 |
| Informática e acessórios | R$ 888.724,61 |

Os cinco primeiros grupos acumulam 39,83% do valor total. A fonte é `category_performance`; a granularidade é a linha de item da categoria e o denominador inclui todas as categorias do universo.

| UF (P12) | Valor de produtos entregues |
| --- | ---: |
| SP | R$ 5.067.633,16 |
| RJ | R$ 1.759.651,13 |
| MG | R$ 1.552.481,83 |
| RS | R$ 728.897,47 |
| PR | R$ 666.063,51 |

O ranking por `state_performance` usa a UF do cadastro associada à compra. Ambos os rankings mostram os cinco maiores valores, em barras horizontais ordenadas de 12 px, com linhas espaçadas a cada 30 px e rótulos exatos em reais. As barras usam escala linear a partir de zero, proporcional ao maior valor de cada conjunto. A indicação de escala própria diferencia os dois rankings. Os valores monetários permitem comparação entre categorias e UFs, e os trilhos decorativos anteriores ficam ocultos.

## Filtros e contexto

O período padrão é set/2016–out/2018 e a UF representa todos os estados. Os controles de período e UF são os candidatos a segmentações globais. O botão de filtros apresenta o controle visual, e a limpeza está desabilitada enquanto o recorte padrão está aplicado. Não há categoria nem vendedor como filtro global, pois a compatibilidade depende da granularidade do indicador. O módulo de crescimento mantém sua janela fixa.

Os destinos das demais páginas de navegação, interações e tooltips dinâmicos serão implementados no relatório. A referência analítica é a data da compra, e os status são os encontrados na extração.

## Fotografia e atualização

A rotina `tools/figma-plugin/prepare_executive_data.py` chama `run_analytics()`, que carrega os Parquets em memória, executa os SQL aprovados e valida as 13 verificações existentes. A rotina seleciona cinco conjuntos de agregados, reconcilia os valores de mês, categoria e UF com o total e gera a cópia local do plugin em `.tools/figma-dashboard/`. Somas monetárias são representadas em centavos; razões monetárias são arredondadas apenas na precisão de exibição. A preparação não grava os dados originais nem os Parquets.

A atualização dos valores usa metadados de propriedade registrados em cada campo agregado. Os componentes, instâncias e seus IDs são reutilizados. Se houver alteração manual em um campo vinculado e uma nova fotografia exigir atualização, a operação preserva a fotografia anterior e identifica o campo para revisão. Ajustes de layout, cores e camadas não vinculados à atualização são mantidos. Reexecuções com a mesma fotografia reutilizam os elementos existentes.

A primeira versão foi gerada no Figma Desktop e conferida nas capturas de tela fornecidas na revisão. A atualização de tipografia, cartões, gráficos e navegação compacta padrão foi verificada na API simulada com a fotografia real, incluindo a migração da estrutura existente. O refinamento foi aprovado no Figma Desktop durante a validação do protótipo navegável. [Validação manual](prototype.md#validação-manual-aprovada)

[Regras de negócio](../business_rules.md) · [Catálogo de indicadores](../kpi_dictionary.md) · [Relatório de negócio](../../reports/business_analysis_report.md) · [Wireframe e coordenadas](wireframes.md)
