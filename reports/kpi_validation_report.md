# Validação dos indicadores

As consultas foram executadas em DuckDB sobre os oito Parquets, com chaves e vínculos conferidos antes das junções. A validade técnica dos cálculos foi verificada na amostra histórica completa. As populações e os critérios de negócio estão aprovados. [Regras de negócio](../docs/business_rules.md)

## Base completa e população entregue

| Medida | Base completa | Pedidos entregues | Diferença |
| --- | ---: | ---: | ---: |
| Pedidos | 99.441 | 96.478 | 2.963 |
| Itens | 112.650 | 110.197 | 2.453 |
| Preço dos produtos | R$ 13.591.643,70 | R$ 13.221.498,11 | R$ 370.145,59 |
| Frete dos itens | R$ 2.251.909,54 | R$ 2.198.275,64 | R$ 53.633,90 |
| Pagamentos | R$ 16.008.872,12 | R$ 15.422.461,77 | R$ 586.410,35 |

Os três totais da base completa batem até o centavo com a origem reconciliada. A diferença monetária decorre da seleção de status entregue, e é conferida também por semijunção independente entre a origem de cada medida e os pedidos elegíveis. [Validação dimensional](model_validation_report.md) · [Consultas de validação](../sql/analytics/kpi_validation.sql)

## Granularidade e segmentações

| Verificação | Evidência |
| --- | --- |
| Pedidos | `order_analytics` tem 99.441 linhas e 99.441 IDs distintos, após agregar cada fato filho e juntar por pedido |
| Itens | `item_context` conserva as 112.650 linhas e as somas de preço e frete |
| Valores por status | Soma dos grupos preserva as três medidas da base completa |
| Valores por categoria | Soma das linhas elegíveis por categoria preserva valor vendido, frete e itens (110.197). contagem de pedidos por categoria é distinta e pode se sobrepor |
| Valores por UF e mês | Somas de valor vendido preservam R$ 13.221.498,11. Contagem de pedidos por UF e mês preserva os 99.441 pedidos |
| Entrega | 96.478 entregues = 96.447 classificáveis + 8 sem datas + 23 inconsistentes. 96.447 = 88.621 antecipadas + 1.292 no dia + 6.534 atrasadas |
| Avaliações | 99.224 respostas válidas vinculadas a 98.673 pedidos. 547 pedidos têm mais de uma resposta |
| Recorrência | 90.557 clientes de uma compra + 2.801 recorrentes = 93.358 identidades com compra entregue |
| Categoria e operação | Associação por par distinto de pedido e categoria. um pedido com mais de uma linha da mesma categoria contribui uma vez para a taxa |
| Taxas | Taxas calculadas verificadas no intervalo [0,1]. divisão por zero retorna nulo. Variações temporais têm definição própria e podem exceder 100% |

As 13 verificações retornaram verdadeiro em `kpi_validation`. A junção direta entre fatos já havia produzido 119.143 linhas e inflação de 28,55% no pagamento. As agregações em `business_rules.sql` preservam a base de 99.441 pedidos e as somas de cada fato. Os indicadores de categoria monetários permanecem no grão item.

## Testes e reprodução

Os testes unitários usam pequenas tabelas em memória para testar categorias sobrepostas, itens e pagamentos repetidos em valor, avaliações múltiplas e empate temporal, recompra, data real ausente, atraso por timestamp no mesmo dia, período sem registros e denominador zero. As verificações de integração conferem os resultados reais e a consistência de reexecução das consultas (tolerância numérica para razões em ponto flutuante. somas monetárias exatas).

Os 16 testes (seis analíticos e dez da camada dimensional e de entrada) passaram. A execução completa preservou os hashes SHA-256 dos nove CSVs e dos oito Parquets modelados. A execução com os critérios aprovados confirmou os resultados das 20 seções, as 13 verificações SQL e as referências de negócio na precisão definida pelos testes. Os 41 contratos foram conferidos quanto à identificação e às referências da documentação. Os dados analíticos da documentação são sustentados pelas consultas reais. O comando de execução imprime os resultados agregados por seção e valida os contratos antes de apresentar a saída. [Guia de execução](../docs/setup.md) · [Testes](../tests/README.md)

As limitações de cobertura temporal, elegibilidade, notas e filtros estão documentadas no [catálogo](../docs/kpi_dictionary.md) e nas [regras](../docs/business_rules.md). Os contratos aprovados fundamentam a futura definição das medidas no Power BI.
