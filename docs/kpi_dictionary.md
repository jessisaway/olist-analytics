# Catálogo de indicadores

Os contratos abaixo usam a janela histórica de compras de 04/09/2016 a 17/10/2018 e as populações explicitadas em cada domínio. Os resultados são referências calculadas sobre os Parquets atuais. Todos passaram pela validação técnica da camada analítica. Os critérios de negócio aprovados orientam as definições e os recortes. [Regras de negócio](business_rules.md)

## Convenções compartilhadas

- Identificadores **C**, **P** e **L** correspondem a desempenho comercial, produtos/clientes e logística/satisfação. Prioridades P (principal), C (complementar), D (diagnóstico).
- As unidades monetárias são reais. Percentuais são razões multiplicadas por 100 na apresentação. Quantidades contam registros ou chaves distintas conforme a fórmula.
- A = aditiva no nível declarado, R = razão/estatística recalculada no contexto, Dst = contagem distinta (não aditiva entre grupos sobrepostos). Para médias, taxas e participação, o numerador e denominador são recalculados sobre o universo filtrado. Denominador zero ou ausente resulta em nulo.
- Todos os recortes temporais usam o dia da compra, inclusive pagamentos e avaliações associados. As comparações mensais usam apenas pares comparáveis. Contagens em meses sem registro são zero. valores e taxas sem observações ficam nulos.
- **Escopo O** = pedido único em `order_analytics` (pedido + cliente + calendário + agregados independentes de itens, pagamentos e avaliações). Filtros de compra, cliente/UF e status funcionam conforme elegibilidade.
- **Escopo I** = item em `item_context` (produto, categoria, vendedor, pedido e cadastro). Admite compra, cliente/UF, status, produto e vendedor. Cada pedido conta uma vez para o denominador distinto da categoria. Ausência de preço/frete permanece nula.
- **Escopo U** = identidade `customer_unique_id` em pedidos elegíveis. Filtros de compra e cliente/UF recalculam a população. Status entregues é fixo no indicador principal. Identidades ausentes são excluídas. Distintos entre UFs e períodos são sobrepostos.
- **Escopo E** = pedido entregue classificável por dia, em `order_analytics`. Compra, cliente/UF e categoria por associação distinta de pedidos. Exclui falta de compra, entrega ou previsão e os três sinais de inconsistência. Não classifica datas ausentes como no prazo.
- **Escopo Rv** = respostas com nota de 1 a 5, ou pedidos com nota válida conforme contrato. Todos os status, salvo recorte de prazo (E). Admite data da compra, cliente/UF e status por conjunto de pedidos. O recorte operacional por categoria usa a presença no pedido. A satisfação geral exige regra adicional para receber esse filtro. Avaliações e pagamentos carecem de atribuição direta por produto ou vendedor.

As fórmulas indicam as colunas reais ou os agregados definidos em [business_rules.sql](../sql/analytics/business_rules.sql). O nome em código na última coluna identifica a tabela temporária e sua coluna no SQL correspondente. Os indicadores de entregues preservam a restrição a `delivered` e usam a interseção com filtros de status compatíveis. O filtro de status fica indisponível para a taxa de cancelamento, cujo denominador abrange todos os status. A matriz de compatibilidade descreve o comportamento de cada família de indicadores. As medidas monetárias preservam valores conhecidos e ignoram nulos na soma, podendo representar totais parciais se houver ausências. Distintos excluem chave nula. A média de notas exclui notas inválidas. Contagens de registros sem observações retornam zero. [Requisitos do dashboard](dashboard_requirements.md)

## Desempenho comercial

População entregue (Econ) significa status `delivered`, sem restrição de datas logísticas. Todos os status (T) incluem cancelados e indisponíveis. As definições usam compra e os filtros do escopo indicado acima. Valor dos produtos e pagamentos representam conceitos monetários próprios da origem, sem apuração contábil. Consultas em [executive_overview.sql](../sql/analytics/executive_overview.sql).

| ID / nome | Prioridade / tipo | Pergunta e finalidade | Fórmula, grão e população | Unidade / referência | Consulta SQL |
| --- | --- | --- | --- | --- | --- |
| C01 Pedidos realizados | P / A | Qual volume foi registrado? | Contagem de `order_id`, O/T | pedidos / 99.441 | `executive_totals.orders_placed` |
| C02 Pedidos entregues | P / A | Qual volume chegou ao status entregue? | Contagem de `order_id`, O/Econ | pedidos / 96.478 | `executive_totals.orders_delivered` |
| C03 Pedidos por status | C / A | Qual é a composição operacional? | Contagem por `order_status`, O/T | pedidos / cancelados 625, indisponíveis 609, outros 1.729 | `status_summary.orders` |
| C04 Valor vendido dos produtos | P / A | Qual preço total dos produtos entregues? | Soma `fct_order_items.price`, I/Econ | R$ / 13.221.498,11 | `executive_totals.sold_value`, `category_performance.sold_value` |
| C05 Itens vendidos | C / A | Qual volume de itens entregues? | Contagem de linhas de itens, I/Econ | itens / 110.197 | `executive_totals.items_sold` |
| C06 Ticket médio de produtos | P / R | Qual valor médio de produtos por pedido entregue? | C04 / pedidos com preço conhecido, O/Econ (96.478) | R$/pedido / 137,04 | `executive_totals.average_ticket` |
| C07 Frete dos itens entregues | C / A | Qual valor de frete registrado? | Soma `freight_value`, I/Econ | R$ / 2.198.275,64 | `executive_totals.sold_freight` |
| C08 Valor de produtos e frete | D / A | Qual a soma dos dois componentes quando presentes? | Soma `product_value + freight_value` por pedido com ambas as somas conhecidas, O/Econ | R$ / 15.419.773,75 | `executive_totals.sold_with_freight` |
| C09 Pagamentos registrados | C / A | Quanto foi registrado em pagamentos dos entregues? | Soma de `fct_order_payments.payment_value` por conjunto de pedidos Econ, O. 96.477 pedidos com valor | R$ / 15.422.461,77 | `executive_totals.payments_delivered` |
| C10 Evolução mensal | P / A e R | Como variam volumes e valor por compra? | C01, C02, C04 agrupados por `dim_date.month_start`. C06 recalculado | pedidos, R$, R$/pedido / nov/2017: 7.544, 7.289, 987.765,37 e 135,51 | `monthly_performance` |
| C11 Variação mensal | C / R | Qual mudança frente ao mês imediatamente anterior? | Valor ou volume entregue atual / anterior − 1, ambos comparáveis | % / nov/2017 valor +52,37%, entregues +62,77% | `monthly_performance.mom_sold_growth`, `mom_orders_growth` |
| C12 Variação anual comparável | C / R | Como mudaram volume, valor e ticket em meses equivalentes? | Atual/anterior − 1. por mês ou interseção de meses comparáveis, Econ | % / jan-ago 2018 vs 2017: valor +141,13%, entregues com preço +139,94%, ticket +0,49% | `monthly_performance.yoy_sold_growth`, `yoy_orders_growth`, `comparable_years` |

C06 sob produto/vendedor exige restringir seu numerador aos itens selecionados e o denominador aos pedidos distintos com preço nesses itens, conforme P08. C09 não tem rateio direto por categoria/vendedor. C08 usa grão pedido para assegurar disponibilidade dos dois componentes. Não agregar C10 por soma do ticket. C11 e C12 ficam ausentes quando a janela carece de base comparável. `commercial_sensitivity` documenta o impacto do status e `all_product_value`, `all_freight`, `all_payments` são diagnósticos de base completa.

## Produtos e clientes

População Econ e unidade I ou U, salvo indicação explícita. As consultas estão em [products_customers.sql](../sql/analytics/products_customers.sql).

| ID / nome | Prioridade / tipo | Pergunta e finalidade | Fórmula, grão e população | Unidade / referência | Consulta SQL |
| --- | --- | --- | --- | --- | --- |
| P01 Clientes únicos | P / Dst | Quantas identidades compraram? | Distintos `customer_unique_id`, U/Econ | clientes / 93.358 | `customer_summary.unique_customers` |
| P02 Clientes com uma compra | C / Dst | Quantos compraram uma vez? | Contar identidades com exatamente 1 pedido, U/Econ | clientes / 90.557 | `customer_summary.single_purchase` |
| P03 Clientes recorrentes | C / Dst | Quantos fizeram ao menos duas compras? | Contar identidades com >=2 pedidos, U/Econ | clientes / 2.801 | `customer_summary.recurring_customers` |
| P04 Taxa de recorrência observada | P / R | Qual parcela comprou novamente na janela? | P03 / P01 (2.801 / 93.358) | % / 3,00% | `customer_summary.recurrence_rate` |
| P05 Frequência média de compra | C / R | Quantos pedidos por identidade? | Pedidos entregues com identidade / P01 | compras/cliente / 1,0334 | `customer_summary.purchase_frequency` |
| P06 Valor de produtos por cliente | C / R | Quanto foi comprado em média por identidade? | Soma produto por cliente / clientes com valor conhecido, U/Econ | R$/cliente / 141,62 | `customer_summary.value_per_customer` |
| P07 Itens por pedido | C / R | Qual volume de itens por compra entregue? | C05 / C02, incluindo entregues sem itens | itens/pedido / 1,14 | `item_frequency.items_per_delivered_order` |
| P08 Valor por pedido na categoria | D / R | Qual valor dos itens da categoria por pedido que a contém? | Soma de preço na categoria / pedidos distintos com preço na categoria, I/Econ | R$/pedido / PCs 1.235,50 (177 pedidos) | `category_performance.category_value_per_order` |
| P09 Pedidos com categoria | C / Dst | Quantas compras incluem essa categoria? | Distintos `order_id` das linhas da categoria, I/Econ | pedidos / beleza saúde 8.647 | `category_performance.orders_with_category` |
| P10 Participação no valor vendido | C / R | Qual a fatia comercial de cada categoria? | Preço dos itens da categoria / preço dos itens entregues de todas as categorias no universo de comparação | % / beleza saúde 9,33% | `category_performance.value_share` |
| P11 Concentração acumulada | D / R | Quanto as categorias de maior valor representam juntas? | Soma acumulada do valor em ordem decrescente de preço agregado, desempate pelo rótulo / C04 | % / top 5: 39,83%. top 18: 81,29% | `category_performance.cumulative_share` |
| P12 Distribuição geográfica | P / A, R ou Dst | Onde estão pedidos, valores e tickets? | C01, C02, C04, C06, P01 por `dim_customer.customer_state`, recalculando distintos e razões | pedidos, R$, clientes / SP: 41.746 realizados. R$ 5.067.633,16. ticket R$ 125,12 | `state_performance` |

P01–P06 exigem uma regra adicional de população por presença de item para receber filtros de categoria ou vendedor. Cadastros são contagem distinta de `customer_id` (96.478 no grupo entregue, `customer_summary.registrations`). P07 com recorte de categoria deve usar pedidos distintos daquele recorte e itens correspondentes. P10/P11 têm denominador de todas as categorias no universo de comparação, ainda que apenas algumas sejam exibidas. P09 e P01–P03 não somam corretamente entre grupos sobrepostos. A recorrência depende da janela, e localização de compra não equivale a uma localização permanente da identidade.

## Logística e satisfação

A data de compra define o período. Entregas elegíveis (E) e respostas válidas (Rv) seguem as convenções e regras aprovadas acima. Consultas em [logistics_satisfaction.sql](../sql/analytics/logistics_satisfaction.sql) e [executive_overview.sql](../sql/analytics/executive_overview.sql).

| ID / nome | Prioridade / tipo | Pergunta e finalidade | Fórmula, grão e população | Unidade / referência | Consulta SQL |
| --- | --- | --- | --- | --- | --- |
| L01 Prazo médio de entrega | P / R | Quantos dias em média da compra à entrega? | AVG `delivery_days = delivery_date - purchase_date`, E | dias / 12,50 (96.447) | `delivery_summary.avg_delivery_days` |
| L02 Prazo mediano | C / R | Qual o centro da distribuição de prazo? | MEDIAN de `delivery_days`, E | dias / 10 | `delivery_summary.median_delivery_days` |
| L03 Entregas no prazo | P / R | Qual parcela chega até a data prevista? | Contagem `days_vs_estimate <= 0` / elegíveis, E (89.913/96.447) | % / 93,23% | `delivery_summary.on_time_rate` |
| L04 Taxa de atraso | P / R | Qual parcela passa do dia previsto? | Contagem `days_vs_estimate > 0` / elegíveis, E (6.534/96.447) | % / 6,77% | `delivery_summary.late_rate` |
| L05 Dias médios de atraso | C / R | Qual a extensão dos atrasos? | AVG `days_vs_estimate` somente positivos, E | dias / 10,62 | `delivery_summary.avg_late_days` |
| L06 Frete médio por item | C / R | Quanto de frete é registrado por item? | C07 / itens com frete conhecido, I/Econ (110.197) | R$/item / 19,95 | `executive_totals.freight_per_item`, `state_performance.freight_per_item` |
| L07 Relação frete/preço | C / R | Qual a proporção do frete sobre os produtos? | C07 / C04, I/Econ | % / 16,63% | `executive_totals.freight_ratio`, `state_performance.freight_ratio` |
| L08 Taxa de cancelamento | C / R | Qual parcela dos pedidos está cancelada? | Contagem status canceled / C01, O/T (625/99.441) | % / 0,63% | `executive_totals.cancellation_rate` |
| L09 Quantidade de avaliações | C / A | Quantas respostas válidas sustentam a nota? | Contagem de respostas válidas, Rv/T | respostas / 99.224 | `satisfaction_summary.reviews` |
| L10 Pedidos avaliados | C / Dst | Quantos pedidos têm nota? | Distintos `order_id` com nota válida, Rv/T | pedidos / 98.673 | `satisfaction_summary.reviewed_orders` |
| L11 Nota média por avaliação | P / R | Qual a satisfação nas respostas registradas? | SUM `review_score` / L09, Rv/T | nota 1–5 / 4,0864 | `satisfaction_summary.avg_score` |
| L12 Avaliações negativas | P / R | Qual proporção de respostas é 1 ou 2? | Contagem de notas <=2 / L09, Rv/T | % / 14,69% | `satisfaction_summary.negative_rate` |
| L13 Cobertura de avaliações | C / R | Que parcela dos pedidos tem nota? | L10 / pedidos da população, O/Rv/T | % / 99,23% | `satisfaction_summary.review_coverage` |
| L14 Nota média por pedido avaliado | D / R | O resultado muda com peso igual por pedido? | Média de `mean_score` por pedido com nota válida, O/Rv/T | nota 1–5 / 4,0868 | `satisfaction_summary.avg_order_score` |
| L15 Cobertura e volume de entrega classificável | C / A, R | Quantas entregas sustentam os índices de prazo? | Contagem E e não classificáveis entre C02, relação E/C02 | pedidos e % / 96.447 de 96.478 (99,97%), 31 excluídos | `delivery_summary.eligible_orders`, `missing_dates`, `inconsistent_dates` |
| L16 Satisfação por prazo | P / R | Como notas variam com atraso? | L11, L12 e L13 por classe/faixa de atraso, somente E, Rv vinculado por pedido | notas/% / negativas 9,27% no prazo ou antes e 62,41% atrasados | `satisfaction_by_delay` |
| L17 Distribuição do prazo e das notas | C / A, R (P95) | Como se distribuem prazos e notas? | Contagens por `delivery_days` (E) e `review_score` (Rv/T), P95 de prazo recalculado para o contexto | dias, pedidos, notas e respostas / P95 29 dias. Nota 5 com 57.328 respostas | `delivery_distribution`, `review_distribution`, `delivery_summary.p95_delivery_days` |

L01–L05 e L16 usam a população classificável descrita em E. L15 compara essa população com todos os entregues. L06/L07 são valores registrados, sem pressupor custos de transporte. L09 e L10 contam respostas válidas e pedidos avaliados, respectivamente. L11 e L14 usam notas de 1 a 5. L12 é a proporção de respostas com nota 1 ou 2, e L13 mede cobertura por pedido. `negative_mean_order_rate` usa a proporção de pedidos avaliados com média de até 2, e `negative_latest_rate` usa a última resposta confiável. Para satisfação, o papel temporal padrão é a compra associada. Em L16, a nota média e a proporção de avaliações negativas usam respostas válidas vinculadas a pedidos classificáveis. A cobertura divide os pedidos com resposta válida pelos pedidos elegíveis do grupo. A comparação com peso igual por pedido usa somente pedidos avaliados. A linha `todos_atrasados` é um resumo sobreposto às faixas de atraso. Produto/vendedor não filtram prazo ou nota de forma direta. As consultas `operations_by_state` e `operations_by_category` exibem elegibilidade e contagens de respostas, com grupos de categoria por presença no pedido. A triagem de 100 pedidos não substitui o denominador de avaliação.

[Resultados e interpretações](../reports/business_analysis_report.md) · [Validação](../reports/kpi_validation_report.md)
