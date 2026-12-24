# Modelo semântico Power BI

O modelo importa os quatro fatos e as quatro dimensões dos Parquets, preservando as granularidades do [modelo dimensional](data_model.md). O relatório aponta para o modelo por caminho relativo. Os nomes técnicos permitem comparar resultados do Power BI com SQL e com os Parquets.

| Tabela | Granularidade | Registros |
| --- | --- | ---: |
| `dim_customer` | `customer_id` | 99.441 |
| `dim_date` | `date_key` | 1.827 |
| `dim_product` | `product_id` | 32.951 |
| `dim_seller` | `seller_id` | 3.095 |
| `fct_orders` | `order_id` | 99.441 |
| `fct_order_items` | `order_id`, `order_item_id` | 112.650 |
| `fct_order_payments` | `order_id`, `payment_sequential` | 103.886 |
| `fct_order_reviews` | `order_id`, `review_id` | 99.224 |

## Tipos e calendário

As partições carregam os Parquets em Import. Identificadores e CEPs usam texto, contagens e ordinais usam inteiros de 64 bits, indicadores usam booleanos, e datas civis e timestamps recebem a tipagem correspondente no Power Query. O TMDL usa `dateTime` para ambos e registra a granularidade de data civil na anotação das colunas de data. Valores monetários e dimensões físicas decimais usam decimal fixo. Os valores monetários são exibidos em reais, com duas casas. As colunas têm sumarização padrão desativada, e sinais técnicos booleanos ficam ocultos no relatório.

`dim_date` é categorizada como tabela de datas, com `date_key` definida como chave. Data/hora automática está desativada neste projeto. A cultura é `pt-BR` no modelo e nas consultas da origem. Os 1.827 dias formam um calendário contínuo. Os nomes de mês são ordenados por `month`, os rótulos de ano e mês por `year_month_key` e os dias da semana por `iso_weekday`. Os atributos de cobertura e os períodos sem observações seguem disponíveis.

## Relacionamentos e filtros

| Lado um | Lado muitos | Vínculos |
| --- | --- | ---: |
| `dim_customer[customer_id]` | `customer_id` nos quatro fatos | 4 |
| `dim_date[date_key]` | `purchase_date` nos quatro fatos | 4 |
| `dim_product[product_id]` | `fct_order_items[product_id]` | 1 |
| `dim_seller[seller_id]` | `fct_order_items[seller_id]` | 1 |

Os dez vínculos são ativos e filtram em direção única, da dimensão ao fato. A UF do cliente filtra os quatro fatos. Produto e vendedor filtram diretamente os itens. O status do pedido é um campo de `fct_orders`, com efeito direto nesse fato. Quando um cálculo exigir cruzamento, o conjunto de pedidos elegíveis pode ser aplicado explicitamente aos fatos envolvidos, como na [consulta de reconciliação](../powerbi/validacao/01_contagens_e_valores.dax).

## Organização das medidas

Os 41 contratos estão implementados em medidas DAX organizadas por Comercial, Produtos, Clientes, Logística, Satisfação, Comparações temporais e Diagnósticos. Três eixos de apresentação desconectados fornecem as faixas de compras, atraso e prazo. O fato de pedidos tem três colunas semânticas que apoiam a distribuição logística por dia. [Medidas DAX](powerbi_dax_measures.md) · [Reconciliação](../reports/powerbi_dax_validation.md)
