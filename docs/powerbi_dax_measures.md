# Medidas DAX do Olist Analytics

O projeto Power BI contém os 41 contratos comerciais, de produtos e clientes e de logística e satisfação. As medidas usam as oito tabelas Import e os dez relacionamentos do modelo dimensional. Cada medida de contrato contém uma descrição, formato, pasta de exibição e a anotação TMDL `ContratosOlist` para localizar os IDs correspondentes. A correspondência entre medida, SQL e resultado está no [relatório de reconciliação](../reports/powerbi_dax_validation.md). [Catálogo de indicadores](kpi_dictionary.md) · [Modelo semântico](powerbi_semantic_model.md)

## Contexto e populações

- **Vendas e pagamentos.** `KEEPFILTERS` preserva a seleção de status e `TREATAS` aplica os pedidos elegíveis a cada fato. Preço, frete e pagamento são somados em seus grãos. C08 agrega primeiro por pedido e exige preço e frete conhecidos. Os totais monetários mantêm decimal fixo. As razões monetárias convertem o numerador para dupla precisão antes da divisão, para preservar o cálculo antes da formatação.
- **Clientes e categorias.** A recorrência recalcula a frequência por `customer_unique_id` no conjunto de compras elegíveis. P07 troca o denominador para pedidos distintos com itens selecionados sob categoria ou vendedor. P10 e P11 retiram o filtro do rótulo da categoria no denominador e mantêm os demais filtros compatíveis. Empates de posição usam o rótulo ou a sigla da UF.
- **Tempo.** As medidas C01, C02, C04 e C06 compõem C10 no eixo de compra. As variações mensais usam meses completos comparáveis e retornam branco quando falta base. O bloco histórico de C12 usa janeiro a agosto de 2017 e 2018, com suas próprias bases de valor e pedidos entregues com preço. A decomposição é aritmética.
- **Logística e satisfação.** As colunas semânticas `delivery_class`, `delivery_days` e `days_vs_estimate` reproduzem a classificação por dia do SQL. As medidas gerais de satisfação usam respostas válidas de 1 a 5 e conjuntos distintos de pedidos. A análise operacional por categoria usa medidas explícitas de presença no pedido. L08 usa todos os status no denominador.
- **Eixos.** `Frequência de compra`, `Faixa de atraso` e `Faixa de prazo` contêm somente limites e rótulos das classes aprovadas. São tabelas desconectadas. As medidas aplicam o conjunto de faixas selecionadas, inclusive multisseleções, sem acrescentar vínculos entre os fatos.

## Medidas por módulo do handoff

| Módulo | Medidas e campos |
| --- | --- |
| VE01–VE04 | C04, C01, C02 e C06. Tooltips podem usar `Pedidos entregues com preço`. |
| VE05 | C10 no eixo `dim_date[year_month_label]`. Use `purchase_coverage` para marcar baixa cobertura e C11/C12 para variações comparáveis. |
| VE06 | C12 nas medidas de base, atual, efeitos volume e ticket e suas participações. |
| VE07–VE08 | C04, P09–P12 e as posições por valor da categoria e da UF. A posição da UF respeita o conjunto de UFs selecionadas. |
| PC01–PC04 | P01, C05, P04 e P06. Identidade persistente por `customer_unique_id`. |
| PC05 | C05, C04, P09 e as posições por itens e por valor. |
| PC06 | P02–P05 e `Parcela de clientes com uma compra`. |
| PC07 | P10/P11 e participações das posições 1–5, 6–18 e 19 em diante. Denominador integral no recorte de compra, UF e vendedor. |
| PC08 | `Frequência de compra[rótulo]` com clientes, frequência e valor por faixa. Exiba 1, 2 e 3 compras e mantenha 4 ou mais no universo. |
| LS01–LS04 | L01, L04, L11 e L03. Tooltips com L02, L05, L09–L10, L13, L15 e P95. |
| LS05 | `Faixa de atraso[rótulo]` e L16. Cinco faixas exclusivas com número de respostas e de pedidos do denominador. |
| LS06 | Comparação entre no prazo e atrasadas, com nota, respostas, cobertura, diferença em pontos percentuais e razão. |
| LS07 | L04, L15 e C04, participações de UF e triagem de pelo menos 100 classificáveis. UFs prioritárias AL, MA, RJ e SP. |
| LS08 | `Faixa de prazo[rótulo]`, `Entregas por faixa de prazo`, mediana e P95. `delivery_days` mantém a granularidade diária. |

As [consultas DAX de validação](../powerbi/validacao/) foram executadas no modelo real por MCP. Para reproduzir a comparação, execute os arquivos `05_` a `11_` no modelo carregado, reúna as linhas de cada resposta MCP num JSON indexado pelo nome do arquivo e execute `python -m powerbi.validacao.reconciliar_dax .tools/dax-medidas/resultados.json` na raiz com as dependências Python do projeto. [Handoff](figma/handoff.md)
