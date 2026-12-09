# Validação do modelo dimensional

A execução sobre os nove CSVs reconciliou preço, frete e pagamentos com a origem até o centavo. O modelo conserva pedidos, itens, pagamentos e avaliações no detalhe original. Cliente e calendário permitem comparar os fatos em recortes compartilhados.

## Granularidade, cobertura e integridade

| Tabela | Linhas de origem | Linhas modeladas | Chave |
| --- | ---: | ---: | --- |
| `fct_orders` | 99.441 | 99.441 | `order_id` |
| `fct_order_items` | 112.650 | 112.650 | `order_id` + `order_item_id` |
| `fct_order_payments` | 103.886 | 103.886 | `order_id` + `payment_sequential` |
| `fct_order_reviews` | 99.224 | 99.224 | `order_id` + `review_id` |
| `dim_customer` | 99.441 | 99.441 | `customer_id` |
| `dim_product` | 32.951 | 32.951 | `product_id` |
| `dim_seller` | 3.095 | 3.095 | `seller_id` |
| `dim_date` | Calendário gerado | 1.827 | `date_key` |

O calendário vai de 01/01/2016 a 31/12/2020. Ele abrange os anos completos dos eventos registrados, inclusive quatro linhas de itens de três pedidos com prazos de envio posteriores a 2018. A janela de compras conserva os 349 pedidos dos meses de baixa cobertura e o mês de novembro de 2016, com zero pedidos observados.

As oito chaves são únicas e preenchidas. Todas as chaves estrangeiras obrigatórias têm par. Os papéis opcionais de data têm cobertura integral dos valores preenchidos. As quatro tabelas fato preservam os atributos tipados e a multiplicidade da origem, incluindo os 625 cancelamentos e os 609 pedidos indisponíveis. Os oito Parquets foram relidos e comparados com as tabelas validadas.

## Conciliação monetária

| Medida | CSV | Fato com suas dimensões | Diferença | Junção direta entre fatos |
| --- | ---: | ---: | ---: | ---: |
| Preço dos itens | R$ 13.591.643,70 | R$ 13.591.643,70 | R$ 0,00 | R$ 14.273.699,65 |
| Frete dos itens | R$ 2.251.909,54 | R$ 2.251.909,54 | R$ 0,00 | R$ 2.370.031,65 |
| Valor dos pagamentos | R$ 16.008.872,12 | R$ 16.008.872,12 | R$ 0,00 | R$ 20.579.664,01 |

A junção direta dos quatro fatos por pedido produziu **119.143 linhas** e inflou o total dos pagamentos em **28,55%**. No teste que agregou itens, pagamentos e avaliações separadamente por `order_id` antes da junção, o resultado teve **99.441 linhas** e preservou os três totais monetários e as **99.224 avaliações**. No modelo dimensional, cada fato também manteve sua contagem e seus valores ao receber os filtros de suas dimensões.

Os **103.886 pagamentos** correspondem a **99.440 pedidos**. Um pedido marcado como entregue está sem pagamento registrado. A soma dos pagamentos descreve os valores da fonte. A fonte carece dos componentes necessários para apurar receita líquida, margem ou reembolso.

## Sinalizações e limites

| Situação da origem | Resultado no modelo e efeito analítico |
| --- | --- |
| Datas ausentes e ordem de eventos | Oito pedidos entregues estão sem data real. Há 166 postagens anteriores à compra, 1.359 anteriores à aprovação e 23 entregas anteriores à postagem. As comparações ficam nulas quando falta uma das duas datas. Os indicadores de prazo precisam de elegibilidade explícita |
| Categorias ausentes ou sem tradução | 610 produtos, com 1.603 itens, aparecem no grupo de exibição `Sem categoria`. Outros 13 produtos, com 24 itens, preservam duas categorias preenchidas que carecem de tradução oficial |
| Cobertura geográfica | Há 278 clientes e sete vendedores sem par de prefixo. Entre os vendedores com par, 35 carecem de correspondência de UF. Os recortes usam a localização do cadastro. Uma atribuição de coordenadas exige validação adicional |
| Respostas repetidas por pedido | O fato conserva as 814 ocorrências excedentes de `review_id` e as 99.224 linhas de avaliação. A chave composta diferencia as respostas. Um indicador por pedido exige regra de consolidação |
| Cobertura temporal | Os períodos de baixa cobertura permanecem disponíveis para inspeção. O volume observado nas extremidades é evidência insuficiente para inferir queda real nas vendas |

Os testes verificaram os rótulos em português e a chave de ordenação mensal dos 1.827 dias. Os arquivos são reproduzíveis com a mesma entrada. Na suíte local, uma nova execução produziu os mesmos SHA-256 dos oito Parquets dentro do ambiente testado. Uma tentativa com os CSVs ausentes preservou a publicação anterior, e os hashes dos nove CSVs permaneceram iguais. [Como executar e reproduzir](../docs/setup.md)

[Modelo dimensional](../docs/data_model.md) · [Regras de transformação](../docs/transformation_rules.md)
