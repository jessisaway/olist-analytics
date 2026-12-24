# Handoff para Power BI

O design aprovado contém três páginas analíticas de 1440 × 810 px, com indicadores calculados a partir do modelo dimensional local. A especificação visual identifica as coordenadas, a origem dos dados e o comportamento de cada módulo e controle. A navegação e os estados demonstrativos foram aprovados no modo Apresentar do Figma. O projeto PBIP contém o tema e as medidas DAX validadas. A montagem e as interações das páginas no Power BI permanecem planejadas. [Especificação visual](powerbi_ui_spec.md#configuração-reproduzível-e-inventário-de-visuais) · [Validação manual](prototype.md#validação-manual-aprovada)

## Preparação do relatório

1. Abrir um relatório no Power BI Desktop e importar os oito Parquets da pasta `data/processed/model/`, com os tipos e chaves do [modelo dimensional](../data_model.md). Usar as relações de compra e cadastro e a direção única aprovada. Produto e vendedor se relacionam exclusivamente com o fato de itens. Conferir a cardinalidade e os tipos de cada relação.
2. Configurar cultura de apresentação PT-BR, ordenação de `year_month_label` por `year_month_key`, dos nomes de mês por `month` e dia por `iso_weekday`. Manter compra como data ativa. Para o histórico comercial, limitar a seleção inicial a set/2016–out/2018.
3. Configurar tamanho personalizado de página, tema preliminar, guias e grupos conforme a especificação visual. Importar os SVGs decorativos quando necessários. Priorizar cartões, segmentações, barras/colunas, matrizes e botões nativos. O gradiente decorativo fica atrás do cartão dinâmico e as formas de contêiner ficam atrás dos visuais. Conferir a legibilidade em tamanho real.
4. Configurar individualmente as interações dos visuais e os bookmarks de interface antes de sincronizar as segmentações. Criar o bookmark de limpeza separado. Os parâmetros de campos, ordenações de faixas e formatações condicionais dependem das medidas aprovadas, não de imagens.
5. Vincular os visuais às medidas DAX já reconciliadas. Conferir os contextos e as populações conforme o [mapa de implementação](../powerbi_dax_measures.md) e o [relatório de validação](../../reports/powerbi_dax_validation.md).

## Matriz de filtros e interações por visual

Os IDs correspondem à [especificação visual](powerbi_ui_spec.md#visuais-analíticos). D indica relação direta de dimensão ao fato, E conjunto de pedidos elegíveis aplicado explicitamente, P associação distinta por presença de categoria e R regra adicional necessária. Os filtros de status, categoria e vendedor não são globais. O contexto inicial dos cartões e gráficos permanece o histórico integral.

| Página e visuais | Período e UF | Status | Categoria e vendedor | Interação entre visuais |
| --- | --- | --- | --- | --- |
| VE01, VE04 | D nos fatos, E para entregues | E, delivered fixo | D itens + E no ticket por pedidos com preço do recorte | Nenhuma do ranking ou da série inicialmente |
| VE02, VE03 | D em pedidos | D, delivered fixo em VE03 | R para ambos | Nenhuma seleção de ranking ou mês altera os cartões inicialmente |
| VE05 | D por medida, E conforme entregue | Por C01/C02/C04/C06 | R para C01/C02; D/E para itens/ticket em visual local | Sem realce cruzado inicial, seleção de período pelo controle |
| VE06 | Desabilitado para ambas | Fixo delivered com preço | Indisponível | Sem interações de outros visuais; comparativo jan–ago histórico fixo |
| VE07 | D/E | E, delivered fixo | D itens; P10/P11 preservam denominador integral | Categoria selecionada permanece local; sem filtro em outros módulos |
| VE08 | D/E | E, delivered fixo | D somente para a métrica de itens, indisponível como filtro global | Seleção de UF pelo controle sincronizado; sem realce cruzado inicial |
| PC01, PC03, PC04, PC06, PC08 | D + E, recalcular identidades dentro da janela | E, delivered fixo | R em ambos | Desabilitar realce do ranking de categorias e perfis sobre demais módulos |
| PC02, PC05 | D/E | E, delivered fixo | D itens, E para pedidos distintos do recorte | PC05 → PC02 pode ser habilitada por filtro (não realce), se a legenda do recorte ficar explícita |
| PC07 | D/E; universo integral do recorte | E, delivered fixo | Exibição local; conservar denominador de todas as categorias do universo | Desabilitar seleção de PC05 sobre PC07 para manter concentração interpretável |
| LS01, LS02, LS04, LS08 | D em pedidos, E classificáveis | E, delivered fixo | P para categoria em investigação específica; vendedor R | Sem realce cruzado inicial, denominadores estáveis dentro do recorte |
| LS03 | D em avaliações e pedidos associados | E quando explicitamente recortado; geral = todos os status | R em ambos | Nenhuma seleção de classe/faixa logísticas sobre a satisfação geral |
| LS05, LS06 | D/E + respostas válidas dos pedidos classificáveis | E, delivered fixo | P somente em recorte operacional por categoria; vendedor R | Sem realce cruzado inicial; comparação conserva os dois grupos |
| LS07 | D/E; participação comercial por itens entregues | E por população | P no atraso e D no valor, somente análise específica; vendedor R para atraso | Sem realce cruzado inicial; as quatro UFs prioritárias permanecem identificadas |

| Controle | Origem | Sincronização e seleção múltipla | Limpeza |
| --- | --- | --- | --- |
| Período | `dim_date.date_key` ou `year_month_key` ordenando rótulo mensal | Sincronizar nas três páginas; intervalo ou conjunto de meses, recalcular distintos e razões no conjunto, manter VE06 independente | Restaurar histórico de compras; manter marcação de baixa cobertura |
| UF | `dim_customer.customer_state` | Sincronizar nas três páginas; múltiplas UFs formam união dos registros de cadastro, sem somar clientes distintos por UF | Restaurar todas as UFs |
| Categoria (local) | `dim_product.category_label_pt` | Somente em análise de itens compatível e investigação P explicitamente definida; seleção múltipla de categorias por união de pedidos distintos | Retirar seleção do controle local, resguardar universo de participação |
| Vendedor (local) | `dim_seller.seller_id` | Somente I ou regra adicional aprovada; no contexto I múltiplos vendedores formam união de itens | Retirar seleção local |
| Status (local) | `fct_orders.order_status` | D em O; para os demais, E quando aplicável. Entregues é fixo nos indicadores correspondentes. L08 mantém todos os status. | Restaurar contexto da análise específica |

Na versão inicial, oferecer apenas os dois filtros globais aprovados. Controles adicionais poderão ser adicionados em contexto específico se exigidos pela investigação. Os filtros de interface jamais devem depender de relacionamento bidirecional ou direto entre fatos. Testar seleções com zero observações, uma UF, múltiplas UFs, período parcial e retorno ao recorte inicial. Verificar sem alteração do comparativo fixo VE06. [Matriz de requisitos](../dashboard_requirements.md#compatibilidade-dos-filtros)

## Mapa de medidas e validação

Os 41 contratos aprovados permanecem disponíveis, inclusive os diagnósticos que não aparecem nos módulos principais. Os nomes sugeridos correspondem ao catálogo. As colunas da tabela indicam a fonte, as dependências e um caso de referência para a implementação futura. Os indicadores compostos indicam famílias de medidas (por exemplo, evolução mensal, distribuição e composição). As fórmulas completas constam do [catálogo](../kpi_dictionary.md) e das consultas SQL.

Abreviações de tabelas: O = `fct_orders`; I = `fct_order_items`; Pg = `fct_order_payments`; R = `fct_order_reviews`; U = `dim_customer`; P = `dim_product`; D (quando prefixo de campo) = `dim_date`. Vendedor local corresponde a `dim_seller.seller_id`; os fatos contêm `purchase_date` e `customer_id` associados. Populações: T todos os status, Econ entregues, E entregues classificáveis, Rv respostas válidas. Na coluna de recorte, D indica compra e UF (com relação direta), I filtro local de item, E após barra indica conjunto elegível, P indica associação por presença de categoria, F módulo fixo. Status preserva as restrições do contrato. Os casos sem denominador resultam em branco, distintas são recalculados e médias nunca são somadas entre grupos.

A regra E utiliza O.order_status = delivered, datas de compra, entrega e previsão disponíveis e exclusão de sinais O.delivery_before_purchase, O.delivery_before_carrier e O.estimate_before_purchase_day. Sinais nulos não excluem por si mesmos. Os dias são diferenças entre as chaves de calendário, e dias de atraso são computados apenas para E. As notas válidas são 1–5. Em recortes de satisfação condicional a E, aplicar IDs distintos de pedidos ao fato R e contar respostas, preservando múltiplas respostas legítimas. Os agrupamentos e as categorias operacionais derivam dos campos dos fatos; nenhuma nova dimensão está sendo implementada.

| ID | Nome sugerido da medida | Origem (campos) | População e recorte | Dependência / agregação | Referência SQL | Caso de validação histórica |
| --- | --- | --- | --- | --- | --- | --- |
| C01 | Pedidos realizados | O.order_id | T; D | Contar IDs únicos de pedido | `executive_totals.orders_placed` | Total 99.441; conferir ausência de duplicação por itens |
| C02 | Pedidos entregues | O.order_id, O.order_status | Econ; D | C01 restrito a delivered | `executive_totals.orders_delivered` | 96.478; interseção com status incompatível vazia |
| C03 | Pedidos por status | O.order_id, O.order_status | T; D | C01 agrupado por status | `status_summary.orders` | 625 cancelados + 609 indisponíveis + 1.729 outros + entregues |
| C04 | Valor vendido dos produtos | I.price, I.order_id; O.order_status | Econ; D/I | Conjunto Econ; soma de preços conhecidos | `executive_totals.sold_value`, `category_performance.sold_value` | R$ 13.221.498,11; categoria soma no grão item |
| C05 | Itens vendidos | I.order_id, I.order_item_id; O.order_status | Econ; D/I | Conjunto Econ; contagem de linhas | `executive_totals.items_sold` | 110.197; pedido multi-item conta linhas |
| C06 | Ticket médio de produtos | I.price, I.order_id; O.order_status | Econ; D/I+E | C04 / IDs com preço conhecido | `executive_totals.average_ticket` | R$ 137,04 (96.478); recorte categoria usa P08 |
| C07 | Frete dos itens entregues | I.freight_value, I.order_id; O.order_status | Econ; D/I | Conjunto Econ; soma de fretes conhecidos | `executive_totals.sold_freight` | R$ 2.198.275,64; ausência de frete não vira zero |
| C08 | Valor de produtos e frete | I.price, I.freight_value, I.order_id; O.order_status | Econ; D | Agregados únicos por pedido com ambas as somas | `executive_totals.sold_with_freight` | R$ 15.419.773,75; excluir pedido sem uma parcela |
| C09 | Pagamentos registrados | Pg.payment_value, Pg.order_id; O.order_status | Econ; D | Conjunto Econ; soma independente de pagamentos | `executive_totals.payments_delivered` | R$ 15.422.461,77; 96.477 com valor; sem rateio |
| C10 | Evolução mensal | D.month_start, D.year_month_key, D.purchase_coverage; O/I | D; T/Econ por medida | C01/C02/C04/C06 por mês | `monthly_performance` | 26 meses; nov/2017 7.544, 7.289, R$ 987.765,37, R$ 135,51; lacunas |
| C11 | Variação mensal | D.month_start, D.purchase_coverage; O/I | D; Econ comparável | C10 atual / mês anterior − 1 | `monthly_performance.mom_sold_growth`, `mom_orders_growth` | nov/2017 +52,37% valor, +62,77% entregues; base zero → branco |
| C12 | Variação anual comparável | D.month_start, D.purchase_coverage; O/I | Econ; D por mês, F no VE06 | C04/C02 com preço/C06 em meses equivalentes | `monthly_performance.yoy_sold_growth`, `yoy_orders_growth`, `comparable_years` | +141,13%, +139,94%, +0,49%; jan–ago/2018 × 2017 |
| P01 | Clientes únicos | O.order_id, O.order_status, U.customer_unique_id | Econ; D | Conjunto Econ; identidade não nula distinta | `customer_summary.unique_customers` | 93.358; multisseleção de UF recalcula distintos |
| P02 | Clientes com uma compra | O.order_id, O.order_status, U.customer_unique_id | Econ; D | P01; identidade com 1 pedido distinto | `customer_summary.single_purchase` | 90.557; janela recortada altera frequência |
| P03 | Clientes recorrentes | O.order_id, O.order_status, U.customer_unique_id | Econ; D | P01; identidade com ≥2 pedidos distintos | `customer_summary.recurring_customers` | 2.801; P02 + P03 = P01 |
| P04 | Taxa de recorrência observada | O; U.customer_unique_id | Econ; D | P03 / P01 | `customer_summary.recurrence_rate` | 3,00%; nenhum cliente → branco |
| P05 | Frequência média de compra | O.order_id, O.order_status; U.customer_unique_id | Econ; D | Pedidos entregues com identidade / P01 | `customer_summary.purchase_frequency` | 1,0334 compra/cliente; recalcular com período |
| P06 | Valor de produtos por cliente | I.price, I.order_id; O; U.customer_unique_id | Econ; D | C04 por identidade / clientes com valor conhecido | `customer_summary.value_per_customer` | R$ 141,62; perfil 1 compra R$ 137,96 |
| P07 | Itens por pedido | I.order_id, I.order_item_id; O | Econ; D/I+E | C05 / C02; recorte item usa IDs distintos | `item_frequency.items_per_delivered_order` | 1,14; entregues sem item no denominador geral |
| P08 | Valor por pedido na categoria | I.price, I.order_id; P.category_label_pt; O | Econ; D/I | Preços do recorte / IDs distintos com preço | `category_performance.category_value_per_order` | PCs R$ 1.235,50, 177 pedidos; pedido multi-categoria |
| P09 | Pedidos com categoria | I.order_id; P.category_label_pt; O | Econ; D/I | IDs distintos de pedidos com item na categoria | `category_performance.orders_with_category` | Beleza e saúde 8.647; não somar grupos sobrepostos |
| P10 | Participação no valor vendido | I.price; P.category_label_pt; O | Econ; D/I | C04 categoria / C04 todas categorias do contexto | `category_performance.value_share` | Beleza e saúde 9,33%; denominador integral |
| P11 | Concentração acumulada | I.price; P.category_label_pt; O | Econ; D/I | P10 acumulado por valor decrescente, empate rótulo | `category_performance.cumulative_share` | Top 5 39,83%, top 18 81,29%; total 100% |
| P12 | Distribuição geográfica | U.customer_state; O/I | D; população de cada indicador | C01/C02/C04/C06/P01 por UF | `state_performance` | SP 41.746 realizados, R$ 5.067.633,16, R$ 125,12 |
| L01 | Prazo médio de entrega | O.purchase_date, O.delivery_date, O.estimated_delivery_date, O.order_status, O.carrier_date | E; D/P | População E; média de diferenças em dias | `delivery_summary.avg_delivery_days` | 12,50 dias; 96.447 elegíveis |
| L02 | Prazo mediano | O.purchase_date, O.delivery_date; regra E | E; D/P | Mediana de prazo por pedido | `delivery_summary.median_delivery_days` | 10 dias; recorte recalcula mediana |
| L03 | Entregas no prazo | O.delivery_date, O.estimated_delivery_date; regra E | E; D/P | Pedidos até dia previsto / L15 elegíveis | `delivery_summary.on_time_rate` | 89.913/96.447 = 93,23%; dia previsto conta no prazo |
| L04 | Taxa de atraso | O.delivery_date, O.estimated_delivery_date; regra E | E; D/P | Pedidos após o dia previsto / L15 elegíveis | `delivery_summary.late_rate` | 6.534/96.447 = 6,77%; complementar a L03 |
| L05 | Dias médios de atraso | O.delivery_date, O.estimated_delivery_date; regra E | E; D/P | Média das diferenças positivas em dias | `delivery_summary.avg_late_days` | 10,62; apenas atrasados, sem atrasados → branco |
| L06 | Frete médio por item | I.freight_value, I.order_item_id; O | Econ; D/I | C07 / linhas com frete conhecido | `executive_totals.freight_per_item`, `state_performance.freight_per_item` | R$ 19,95; nulos excluídos |
| L07 | Relação frete/preço | I.freight_value, I.price; O | Econ; D/I | C07 / C04 | `executive_totals.freight_ratio`, `state_performance.freight_ratio` | 16,63%; denominador zero → branco |
| L08 | Taxa de cancelamento | O.order_status, O.order_id | T; D | Cancelados / C01 todos status | `executive_totals.cancellation_rate` | 625/99.441 = 0,63%; status indisponível |
| L09 | Quantidade de avaliações | R.order_id, R.review_id, R.review_score; O | Rv/T; D/E | Contar respostas válidas 1–5 | `satisfaction_summary.reviews` | 99.224; várias respostas mesmo pedido |
| L10 | Pedidos avaliados | R.order_id, R.review_score; O | Rv/T; D/E | IDs distintos com pelo menos uma nota válida | `satisfaction_summary.reviewed_orders` | 98.673; distinto ≤ total respostas |
| L11 | Nota média por avaliação | R.review_score; O | Rv/T; D/E | Soma de notas válidas / L09 | `satisfaction_summary.avg_score` | 4,0864; peso por resposta |
| L12 | Avaliações negativas | R.review_score; O | Rv/T; D/E | Respostas 1 ou 2 / L09 | `satisfaction_summary.negative_rate` | 14,69%; distinguir nota baixa por pedido |
| L13 | Cobertura de avaliações | R.order_id, R.review_score; O.order_id | Rv/T; D/E | L10 / C01 da população | `satisfaction_summary.review_coverage` | 99,23%; cobertura usa pedidos |
| L14 | Nota média por pedido avaliado | R.order_id, R.review_score; O | Rv/T; D/E | Média da média das notas por pedido avaliado | `satisfaction_summary.avg_order_score` | 4,0868; peso igual por pedido |
| L15 | Cobertura e volume de entrega classificável | O.order_status, O.purchase_date, O.delivery_date, O.estimated_delivery_date, O.carrier_date; sinais temporais | E/Econ; D/P | Contagem E, excluídos por motivo, E/C02 | `delivery_summary.eligible_orders`, `missing_dates`, `inconsistent_dates` | 96.447 de 96.478; 8 sem datas, 23 inconsistentes |
| L16 | Satisfação por prazo | O.delivery_date, O.estimated_delivery_date; R.order_id, R.review_score | E+Rv; D/P | L09–L13 por classe/faixa com conjunto E; IDs distintos | `satisfaction_by_delay` | 9,27% vs 62,41%, 53,14 p.p., 6,73×; cinco faixas sem resumo sobreposto |
| L17 | Distribuição do prazo e das notas | O.purchase_date, O.delivery_date; R.review_score | E ou Rv/T; D por população | Contagens por dia/nota e P95 de prazo | `delivery_distribution`, `review_distribution`, `delivery_summary.p95_delivery_days` | P95 29, nota 5 = 57.328; grupos somam os universos |

### Medidas auxiliares de apresentação

- VE06: base jan–ago/2017 e atual jan–ago/2018, pedidos entregues com preço conhecido nos mesmos oito meses. Diferença de valor decomposta pela metodologia de `comparable_years`, com efeito volume calculado usando ticket anterior e efeito ticket no volume atual. Verificar soma dos efeitos igual à diferença de valor e participações 99,16% e 0,84%.
- VE05: sinalizar set–dez/2016 e set–out/2018 por `purchase_coverage`; meses sem observações mantêm quantidade zero e C04/C06 nulos. Comparação ausente quando o mês não for comparável.
- PC07: calcular top 5, top 18 e complementos com ranking sobre universo integral, com desempate por rótulo. PC08 classifica cada identidade pelo número de compras elegíveis e recalcula P06 dentro do grupo.
- LS05: classificar em no prazo ou antes, 1–3, 4–7, 8–14 e ≥15 dias. LS06 considera no prazo e todos os atrasados como grupos de comparação separados. Razão = proporção atrasados / proporção pontuais. Diferença = proporção atrasados menos pontuais, apresentada em pontos percentuais. LS07 divide atrasos da UF pelo total de atrasos e valor vendido da UF pelo total comercial no contexto, com denominadores integrais. LS08 agrupa prazo em 0–7, 8–14, 15–21, 22–29 e ≥30 dias, sem alterar a distribuição original. P95 aplica percentil contínuo aos prazos individuais. Notas 1–5 usam as respostas válidas, todos os status no recorte geral.
- Reconciliar quantidades, numeradores e denominadores antes de formatar. Verificar 96.447 entregas classificáveis em cinco faixas exclusivas, 99.224 respostas gerais e 98.673 pedidos avaliados. A razão das proporções é descritiva, e os grupos regionais com menos de 100 elegíveis ficam fora do destaque.

## Critérios de aceite funcional

- Relações e granularidade das oito tabelas validadas, com os mesmos totais e 13 verificações SQL aprovadas.
- Comparação dos 41 contratos com o [relatório de validação](../../reports/kpi_validation_report.md), incluindo ausência de dados, filtros incompatíveis e recálculo de proporções.
- Layout, unidades de medidas, ordenações, ocultação de páginas auxiliares de tooltip e contraste inspecionados em Power BI Desktop.
- Abrir/recolher menu e painel, navegar e limpar filtros sem deslocar ou duplicar os visuais. Confirmar persistência dos filtros por página e retorno ao menu compacto.
- Os gráficos reagem apenas a recortes compatíveis; a imagem decorativa não contém textos numéricos, valores ou gráficos funcionais.

[Modelo dimensional](../data_model.md) · [Regras de negócio](../business_rules.md) · [Configuração do protótipo](prototype.md) · [Especificação visual](powerbi_ui_spec.md)
