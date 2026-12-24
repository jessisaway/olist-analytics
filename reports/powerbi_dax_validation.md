# Reconciliação SQL × DAX no Power BI

Os 41 contratos foram executados em DAX no Power BI Desktop 2.161.851.0 pelo MCP oficial em modo somente leitura. O DuckDB executou as consultas SQL aprovadas sobre os mesmos Parquets. O modelo contém 120 medidas, sendo 86 vinculadas aos contratos e 34 de apoio. Após salvar e reabrir o PBIP, o Desktop executou novamente medidas de vendas, recorrência, logística e satisfação. A conferência confirmou as 120 medidas, as oito contagens Import e os dez relacionamentos ativos.

As sete consultas verificaram 307 linhas e 2.976 resultados. As contagens e os totais de origem em decimal fixo foram comparados exatamente. Razões, médias e efeitos aritméticos foram comparados antes da formatação, com tolerância relativa de `1e-10` e absoluta de `1e-11` para diferenças de ponto flutuante. Branco e zero foram verificados separadamente.

## Matriz de rastreabilidade

A matriz apresenta um resultado representativo de cada contrato. As consultas incluem os demais componentes dos contratos compostos. A diferença é DAX menos SQL antes da formatação e usa proporções para percentuais.

| ID | Medida ou família DAX | Referência SQL | Contexto | SQL | DAX | Diferença | Situação |
| --- | --- | --- | --- | ---: | ---: | ---: | --- |
| C01 | Pedidos realizados | `executive_totals.orders_placed` | Histórico completo | 99.441 | 99.441 | 0 | Conciliado |
| C02 | Pedidos entregues | `executive_totals.orders_delivered` | Histórico completo | 96.478 | 96.478 | 0 | Conciliado |
| C03 | Pedidos por status | `status_summary.orders` | Status cancelado | 625 | 625 | 0 | Conciliado |
| C04 | Valor vendido dos produtos | `executive_totals.sold_value`, `category_performance.sold_value` | Entregues | R$ 13.221.498,11 | R$ 13.221.498,11 | 0 | Conciliado |
| C05 | Itens vendidos | `executive_totals.items_sold` | Entregues | 110.197 | 110.197 | 0 | Conciliado |
| C06 | Ticket médio de produtos | `executive_totals.average_ticket` | Entregues com preço | R$ 137,04 | R$ 137,04 | 0 | Conciliado |
| C07 | Frete dos itens entregues | `executive_totals.sold_freight` | Entregues | R$ 2.198.275,64 | R$ 2.198.275,64 | 0 | Conciliado |
| C08 | Valor de produtos e frete | `executive_totals.sold_with_freight` | Entregues com os dois componentes | R$ 15.419.773,75 | R$ 15.419.773,75 | 0 | Conciliado |
| C09 | Pagamentos registrados | `executive_totals.payments_delivered` | Entregues | R$ 15.422.461,77 | R$ 15.422.461,77 | 0 | Conciliado |
| C10 | Pedidos realizados, Pedidos entregues, Valor vendido dos produtos, Ticket médio de produtos | `monthly_performance` | Novembro de 2017 | R$ 987.765,37 | R$ 987.765,37 | 0 | Conciliado |
| C11 | Variação mensal do valor vendido e Variação mensal de pedidos entregues | `monthly_performance.mom_sold_growth`, `mom_orders_growth` | Novembro × outubro de 2017 | 52,37469353% | 52,37469353% | 0 | Conciliado |
| C12 | Crescimento comparável do valor, volume e ticket; variações anuais mensais | `monthly_performance.yoy_sold_growth`, `yoy_orders_growth`, `comparable_years` | Jan–ago/2018 × jan–ago/2017 | 141,13014544% | 141,13014544% | -4,00E-16 | Conciliado |
| P01 | Clientes únicos | `customer_summary.unique_customers` | Histórico entregue | 93.358 | 93.358 | 0 | Conciliado |
| P02 | Clientes com uma compra | `customer_summary.single_purchase` | Histórico entregue | 90.557 | 90.557 | 0 | Conciliado |
| P03 | Clientes recorrentes | `customer_summary.recurring_customers` | Histórico entregue | 2.801 | 2.801 | 0 | Conciliado |
| P04 | Taxa de recorrência observada | `customer_summary.recurrence_rate` | Histórico entregue | 3,00027850% | 3,00027850% | 0 | Conciliado |
| P05 | Frequência média de compra | `customer_summary.purchase_frequency` | Histórico entregue | 1,03341974 | 1,03341974 | 0 | Conciliado |
| P06 | Valor de produtos por cliente | `customer_summary.value_per_customer` | Histórico entregue | R$ 141,62 | R$ 141,62 | 0 | Conciliado |
| P07 | Itens por pedido | `item_frequency.items_per_delivered_order` | Histórico entregue | 1,14219822 | 1,14219822 | 0 | Conciliado |
| P08 | Valor por pedido na categoria | `category_performance.category_value_per_order` | Categoria PCs | R$ 1.235,50 | R$ 1.235,50 | 0 | Conciliado |
| P09 | Pedidos com categoria | `category_performance.orders_with_category` | Categoria beleza e saúde | 8.647 | 8.647 | 0 | Conciliado |
| P10 | Participação no valor vendido | `category_performance.value_share` | Categoria beleza e saúde | 9,32671706% | 9,32671706% | 0 | Conciliado |
| P11 | Concentração acumulada e Participação das 5 maiores categorias | `category_performance.cumulative_share` | Cinco maiores categorias por valor | 39,83149698% | 39,83149698% | -1,00E-16 | Conciliado |
| P12 | C01, C02, C04, C06 e P01 por UF | `state_performance` | UF do cliente SP | R$ 5.067.633,16 | R$ 5.067.633,16 | 0 | Conciliado |
| L01 | Prazo médio de entrega | `delivery_summary.avg_delivery_days` | Entregues classificáveis | 12,49821145 | 12,49821145 | 0 | Conciliado |
| L02 | Prazo mediano | `delivery_summary.median_delivery_days` | Entregues classificáveis | 10,00000000 | 10,00000000 | 0 | Conciliado |
| L03 | Entregas no prazo | `delivery_summary.on_time_rate` | Entregues classificáveis | 93,22529472% | 93,22529472% | 0 | Conciliado |
| L04 | Taxa de atraso | `delivery_summary.late_rate` | Entregues classificáveis | 6,77470528% | 6,77470528% | 0 | Conciliado |
| L05 | Dias médios de atraso | `delivery_summary.avg_late_days` | Entregues atrasados | 10,62014080 | 10,62014080 | 0 | Conciliado |
| L06 | Frete médio por item | `executive_totals.freight_per_item`, `state_performance.freight_per_item` | Entregues, itens com frete conhecido | R$ 19,95 | R$ 19,95 | 0 | Conciliado |
| L07 | Relação frete/preço | `executive_totals.freight_ratio`, `state_performance.freight_ratio` | Entregues | 16,62652463% | 16,62652463% | -4,00E-17 | Conciliado |
| L08 | Taxa de cancelamento | `executive_totals.cancellation_rate` | Todos os status | 0,62851339% | 0,62851339% | 0 | Conciliado |
| L09 | Quantidade de avaliações | `satisfaction_summary.reviews` | Respostas com nota válida | 99.224 | 99.224 | 0 | Conciliado |
| L10 | Pedidos avaliados | `satisfaction_summary.reviewed_orders` | Pedidos com nota válida | 98.673 | 98.673 | 0 | Conciliado |
| L11 | Nota média por avaliação | `satisfaction_summary.avg_score` | Respostas com nota válida | 4,08642062 | 4,08642062 | 0 | Conciliado |
| L12 | Avaliações negativas | `satisfaction_summary.negative_rate` | Respostas com nota válida | 14,68898654% | 14,68898654% | 0 | Conciliado |
| L13 | Cobertura de avaliações | `satisfaction_summary.review_coverage` | Todos os pedidos | 99,22768275% | 99,22768275% | 0 | Conciliado |
| L14 | Nota média por pedido avaliado | `satisfaction_summary.avg_order_score` | Média por pedido avaliado | 4,08679342 | 4,08679342 | 5,00E-16 | Conciliado |
| L15 | Entregas classificáveis e Cobertura de classificação das entregas | `delivery_summary.eligible_orders`, `missing_dates`, `inconsistent_dates` | Entregues classificáveis | 96.447 | 96.447 | 0 | Conciliado |
| L16 | Avaliações negativas por faixa de atraso, nota e cobertura correspondentes | `satisfaction_by_delay` | Respostas de pedidos atrasados | 62,41223280% | 62,41223280% | 0 | Conciliado |
| L17 | Prazo P95, Entregas por dia de prazo e Participação por nota | `delivery_distribution`, `review_distribution`, `delivery_summary.p95_delivery_days` | Prazo das entregas classificáveis | 29,00000000 | 29,00000000 | 0 | Conciliado |

## Contextos e verificações adicionais

- **Tempo e status.** Os 26 meses de compra incluíram as lacunas com contagem zero e valores em branco, além de variações mensais e anuais condicionadas à cobertura. A comparação fixa jan–ago/2018 × jan–ago/2017 preservou as bases e a soma dos efeitos de volume e ticket. Os testes cobriram status isolado, status múltiplos com UF, um intervalo com oito meses e uma seleção de dois meses descontínuos em SP e RJ.
- **Produtos e clientes.** Foram comparadas as 74 categorias e as 27 UFs. Os rankings por valor e itens e as participações acumuladas fecharam com SQL. As seleções múltiplas de categorias e vendedores recalcularam pedidos distintos. Beleza e saúde mais relógios e presentes resultaram em 14.139 pedidos entregues distintos. Os dois grupos isolados somam 14.142. A recorrência também foi recalculada no recorte de UF e meses.
- **Logística e satisfação.** As distribuições por dia de prazo, cinco faixas de duração, cinco faixas de atraso e notas válidas de 1 a 5 fecharam com SQL. A conferência separou respostas e pedidos avaliados, peso por resposta e peso por pedido, e a associação por presença de categoria. As entregas no prazo ou antes tiveram 9,27% de respostas negativas e as atrasadas, 62,41%.
- **Contextos vazios.** Janeiro de 2019 retornou zero pedidos, itens, clientes e avaliações. Valores e taxas sem denominador retornaram branco. A seleção de cancelados retornou zero entregues e manteve a taxa de cancelamento ancorada em todos os status do recorte.
- **Precisão.** A primeira execução identificou perda de precisão nas divisões com numeradores monetários de tipo fixo. A conversão para dupla precisão antes da divisão corrigiu tickets, valor por cliente, frete por item e a decomposição histórica. Os totais permaneceram em decimal fixo.

As 13 verificações SQL foram aprovadas. Os testes anteriores de Python e JavaScript foram reaproveitados porque seus arquivos, as fontes SQL e o código de processamento foram preservados. As consultas versionadas e o comparador permitem repetir a reconciliação. [Medidas e reprodução](../docs/powerbi_dax_measures.md) · [Consultas DAX](../powerbi/validacao/) · [Validação SQL](kpi_validation_report.md)
