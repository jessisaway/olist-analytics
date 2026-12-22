# Análise de negócio da Olist

Os resultados usam os oito Parquets do modelo dimensional, com compras entre 04/09/2016 e 17/10/2018. Valor vendido, recorrência, atraso e satisfação seguem os critérios de negócio aprovados. Os recortes temporais e universos de cálculo são indicados abaixo. [Regras de negócio](../docs/business_rules.md)

## Visão executiva

### 1. Qual volume comercial corresponde a pedidos entregues?

Dos 99.441 pedidos registrados, 96.478 (97,02%) constam como entregues. A distribuição completa preserva os demais status.

| Status na extração | Pedidos | Preço dos produtos |
| --- | ---: | ---: |
| Entregue | 96.478 | R$ 13.221.498,11 |
| Enviado | 1.107 | R$ 150.727,44 |
| Cancelado | 625 | R$ 95.235,27 |
| Indisponível | 609 | R$ 2.007,69 |
| Faturado | 314 | R$ 61.526,37 |
| Em processamento | 301 | R$ 60.439,22 |
| Criado | 5 | Ausente |
| Aprovado | 2 | R$ 209,60 |

Os itens entregues somam 110.197 linhas e R$ 13,22 milhões em produtos. O ticket médio é de R$ 137,04 por pedido entregue com preço. O recorte de entregues reduz a soma de preços da base completa em R$ 370.145,59 (2,72%). Produtos mais frete totalizam R$ 15.419.773,75, enquanto os pagamentos associados ao grupo entregue chegam a R$ 15.422.461,77. Há um pedido entregue sem pagamento associado.

**Interpretação e recomendação.** Exibir volume realizado junto do entregue permite distinguir a população comercial da operacional. Investigar a diferença de R$ 2.688,02 entre parcelas de itens e pagamentos por pedido, começando pelo vínculo ausente e pelos pedidos com diferenças. A soma do pagamento carece de informações de repasse, custos e reembolsos. Os status refletem a extração, sem reconstrução de todas as transições.

Consultas de referência. [executive_totals, status_summary, commercial_sensitivity](../sql/analytics/executive_overview.sql).

### 2. O crescimento observado veio do volume ou do ticket?

| Jan a ago | Pedidos entregues | Valor vendido dos produtos | Ticket de produtos |
| --- | ---: | ---: | ---: |
| 2017 | 21.998 | R$ 2.993.456,13 | R$ 136,08 |
| 2018 | 52.783 | R$ 7.218.125,12 | R$ 136,75 |
| Variação | +139,94% | +141,13% | +0,49% |

Decompondo a diferença de R$ 4.224.668,99, a mudança de quantidade de pedidos multiplicada pelo ticket anterior explica R$ 4.189.178,42 (99,16%). A mudança de ticket aplicada ao volume atual contribui com R$ 35.490,57. A decomposição é aritmética e depende da ordem escolhida para separar a interação entre volume e ticket.

Novembro/2017 foi o pico observado de pedidos (7.544 realizados, 7.289 entregues), com R$ 987.765,37 em produtos entregues, +52,37% frente a outubro. Dezembro caiu 26,50% em valor. Entre maio e junho/2018, o valor caiu 12,43%, e entre julho e agosto caiu 3,38%, apesar de entregas crescerem 3,12% neste último intervalo.

**Implicação e recomendação.** A escala operacional merece atenção quando o volume cresce e o ticket fica próximo do período anterior. Investigar composição de categorias, capacidade de atendimento e número de itens por pedido nos meses de variação. A série não identifica causas externas nem comprova sazonalidade. As extremidades de set-dez/2016 e set-out/2018 têm baixa cobertura (349 pedidos), e novembro/2016 carece de registros. O histórico é preservado, e as variações exigem meses comparáveis. A comparação anual usa apenas janeiro a agosto.

Consultas de referência. [monthly_performance e comparable_years](../sql/analytics/executive_overview.sql).

## Produtos e clientes

### 3. As categorias líderes em valor e quantidade coincidem?

| Categoria | Valor dos itens entregues | Itens | Pedidos com a categoria | Valor por pedido na categoria |
| --- | ---: | ---: | ---: | ---: |
| Beleza e saúde | R$ 1.233.131,72 | 9.465 | 8.647 | R$ 142,61 |
| Relógios e presentes | R$ 1.166.176,98 | 5.859 | 5.495 | R$ 212,23 |
| Cama, mesa e banho | R$ 1.023.434,76 | 10.953 | 9.272 | R$ 110,38 |
| Esporte e lazer | R$ 954.852,55 | 8.431 | 7.530 | R$ 126,81 |
| Informática e acessórios | R$ 888.724,61 | 7.644 | 6.530 | R$ 136,10 |

Os cinco primeiros grupos representam 39,83% do valor vendido. Dezoito dos 74 grupos de categoria acumulam 81,29% do valor. Relógios e presentes ocupa o segundo lugar em valor e o sétimo em itens. A categoria PCs tem 199 itens e R$ 218.684,14 em preços, com R$ 1.235,50 por pedido que contém a categoria (177 pedidos). O grupo sem categoria representa 1.537 itens entregues e R$ 170.726,63 (1,29%).

**Implicação e recomendação.** Rankings por valor, itens e valor por pedido orientam perguntas diferentes. Investigar composição de preços e volume em relógios e PCs, considerando o volume amostral, e priorizar a melhoria do cadastro de produtos sem categoria. Os 786 pedidos de todos os status com mais de uma categoria exemplificam a sobreposição da contagem de pedidos. Valores por categoria incluem somente as linhas daquela categoria, e pedidos distintos por grupo não podem ser somados para obter pedidos totais.

Consultas de referência. [category_performance e item_frequency](../sql/analytics/products_customers.sql).

### 4. Como volume, valor e ticket variam por região?

| UF | Pedidos realizados | Entregues | Valor vendido | Ticket de produtos |
| --- | ---: | ---: | ---: | ---: |
| SP | 41.746 | 40.501 | R$ 5.067.633,16 | R$ 125,12 |
| RJ | 12.852 | 12.350 | R$ 1.759.651,13 | R$ 142,48 |
| MG | 11.635 | 11.354 | R$ 1.552.481,83 | R$ 136,73 |
| PB | 536 | 517 | R$ 112.586,82 | R$ 217,77 |

São Paulo reúne 41,98% dos pedidos realizados e 38,33% do valor dos produtos entregues. Na Paraíba, o ticket é maior em uma população bem menor. O frete médio por item entregue é de R$ 15,12 em SP, R$ 20,91 no RJ e R$ 43,09 na PB. A proporção frete/preço é de 13,85%, 16,81% e 22,43%, respectivamente.

**Implicação e recomendação.** Comparar a composição dos pedidos, categorias, dimensões dos produtos e rotas antes de atribuir diferenças de ticket ou frete a características da região. Priorizar a investigação do RJ pelo volume comercial e desempenho operacional discutido adiante. A UF representa o cadastro vinculado à compra, não a localização permanente da identidade do cliente. Os valores de frete registrados não identificam os custos efetivos da operação.

Consultas de referência. [state_performance](../sql/analytics/products_customers.sql).

### 5. Qual é a recorrência observada na base?

Dos 93.358 clientes distintos com compra entregue, 90.557 (97,00%) aparecem com um pedido e 2.801 (3,00%) com pelo menos dois. A frequência média é de 1,0334 compra entregue por cliente, e o valor médio de produtos por cliente é R$ 141,62. Os clientes com duas compras (2.573) concentram a maior parte das identidades recorrentes. O grupo de compra única registra R$ 137,96 por cliente, frente a R$ 245,35 no grupo de duas compras.

**Interpretação e recomendação.** Comparar coortes de primeira compra com a mesma janela de acompanhamento antes de propor ações de recompra. O recorte de jan a ago/2018 tem 1.086 recorrentes entre 51.612 identidades (2,10%), e todos os status no histórico têm 3,12%. A janela influencia as oportunidades de observar uma nova compra. Identificador persistente permite contar pessoas anonimizadas na amostra, sem inferir churn.

Consultas de referência. [customer_summary e customer_frequency](../sql/analytics/products_customers.sql).

## Logística e satisfação

### 6. Qual é a frequência de atrasos e a distribuição de prazos?

Entre 96.478 entregues, 96.447 são classificáveis segundo a regra aprovada (8 sem datas suficientes e 23 com inconsistência temporal). Dos classificáveis, 88.621 chegaram antes do dia previsto, 1.292 no dia e 6.534 depois. Assim, 93,23% chegaram no prazo ou antes e 6,77% atrasaram. O prazo médio é de 12,50 dias, a mediana é 10 e o P95 é 29. Entre atrasados, a média de atraso é 10,62 dias e a mediana é 7.

Comparar timestamps na mesma população amplia os atrasos para 7.826 (8,11%), diferença de 1,34 ponto percentual. O cenário que exclui os seis sinais temporais dos pedidos produz 6.510 atrasos em 95.097 elegíveis (6,85%).

**Implicação e recomendação.** Usar o dia previsto como referência principal, acompanhar cobertura de classificação e investigar o grupo de entregas com data inconsistente. A data prevista é gravada habitualmente à meia-noite. O cálculo mede dias corridos de calendário e a base carece de fuso informado. A distribuição completa preserva os prazos extremos para inspeção.

Consultas de referência. [delivery_summary, delay_sensitivity e delivery_distribution](../sql/analytics/logistics_satisfaction.sql).

### 7. A pontualidade está associada às avaliações?

A base tem 99.224 respostas válidas, média de 4,0864, 14,69% de notas 1 ou 2 e 98.673 pedidos avaliados (99,23% de cobertura geral). A comparação abaixo tem como população os pedidos com entrega classificável, com notas ponderadas igualmente por resposta.

| Grupo de prazo | Pedidos elegíveis | Avaliações válidas | Nota média | Notas 1 ou 2 |
| --- | ---: | ---: | ---: | ---: |
| No prazo ou antes | 89.913 | 89.921 | 4,29 | 9,27% |
| 1 a 3 dias de atraso | 1.870 | 1.856 | 3,29 | 32,17% |
| 4 a 7 dias | 1.802 | 1.756 | 2,10 | 67,65% |
| 8 a 14 dias | 1.478 | 1.452 | 1,68 | 80,03% |
| 15 dias ou mais | 1.384 | 1.345 | 1,72 | 78,29% |
| Todos os atrasados | 6.534 | 6.409 | 2,27 | 62,41% |

A proporção negativa cresce fortemente nos grupos com atrasos de até 14 dias, mas o grupo de 15 ou mais fica abaixo do de 8 a 14 dias. A cobertura de pedidos avaliados é 99,45% no prazo ou antes e 97,66% nos atrasados. Quando cada pedido avaliado recebe peso igual, as notas médias ficam em 4,29 e 2,27, com 9,22% e 62,36% dos pedidos apresentando média de até 2.

**Implicação e recomendação.** Investigar reclamações e possíveis pontos de falha dos pedidos que ultrapassaram quatro dias de atraso, comparando UF, categoria e período. A associação permanece na comparação por pedido, mas pode refletir também qualidade do produto, comunicação, seleção de respondentes e composição dos grupos. A comparação observa satisfação registrada em notas de 1 a 5 e não estabelece causalidade.

Consultas de referência. [satisfaction_summary, review_distribution e satisfaction_by_delay](../sql/analytics/logistics_satisfaction.sql).

### 8. Onde há volume comercial relevante e problemas operacionais?

| UF | Entregas classificáveis | Atrasos | Taxa |
| --- | ---: | ---: | ---: |
| AL | 397 | 85 | 21,41% |
| MA | 717 | 125 | 17,43% |
| RJ | 12.349 | 1.495 | 12,11% |
| SP | 40.480 | 1.820 | 4,50% |

AL tem a maior taxa entre estados com pelo menos 100 elegíveis. RJ concentra 22,88% dos atrasos e 13,31% do valor vendido dos produtos. SP reúne 1.820 atrasos, o maior volume absoluto, e taxa de 4,50%. Entre categorias, beleza e saúde (9,33% do valor vendido) apresenta 649 atrasos em 8.645 pedidos classificáveis que contêm a categoria (7,51%). Cama, mesa e banho tem 689 em 9.269 (7,43%), e móveis de escritório apresenta 101 em 1.253 (8,06%) e 22,04% de respostas negativas nos pedidos classificáveis.

**Implicação e recomendação.** As prioridades operacionais respondem a perguntas distintas.

- **São Paulo.** Investigar a capacidade operacional e a distribuição dos 1.820 atrasos por rotas e períodos, considerando a escala de 40.480 entregas classificáveis.
- **Rio de Janeiro.** Examinar a combinação de relevância comercial, volume de 1.495 atrasos e taxa de 12,11%, superior à taxa geral de 6,77%. Comparar composição dos pedidos, prazos e rotas.
- **Alagoas e Maranhão.** Investigar as taxas relativas de 21,41% e 17,43%, respectivamente, considerando os denominadores de 397 e 717 entregas classificáveis e a composição dos grupos.

Na análise de categorias, começar pelos volumes de beleza e saúde e cama, mesa e banho e aprofundar móveis de escritório pela combinação de prazo e notas. Uma associação por presença de categoria não responsabiliza um item ou vendedor pela entrega ou nota do pedido.

O limite descritivo de 100 elegíveis mantém 24 de 27 UFs e 52 de 74 grupos de categoria para destaque. Os demais continuam disponíveis, representando 188 pedidos por UF e 837 associações por categoria. A amostra, denominação dos grupos, sobreposição por categoria e falta de controles causais limitam a interpretação.

Consultas de referência. [operations_by_state, operations_by_category e operational_coverage](../sql/analytics/logistics_satisfaction.sql), [category_performance e state_performance](../sql/analytics/products_customers.sql).
