# Modelo dimensional da Olist

O modelo mantém quatro fatos independentes para preservar as unidades de contagem e os valores da origem. Cliente e calendário de compra são compartilhados. Produto e vendedor descrevem os itens, que são o nível em que essas associações existem.

## Relacionamentos

```mermaid
erDiagram
    DIM_DATE ||--o{ FCT_ORDERS : purchase_date
    DIM_DATE ||--o{ FCT_ORDER_ITEMS : purchase_date
    DIM_DATE ||--o{ FCT_ORDER_PAYMENTS : purchase_date
    DIM_DATE ||--o{ FCT_ORDER_REVIEWS : purchase_date
    DIM_CUSTOMER ||--o{ FCT_ORDERS : customer_id
    DIM_CUSTOMER ||--o{ FCT_ORDER_ITEMS : customer_id
    DIM_CUSTOMER ||--o{ FCT_ORDER_PAYMENTS : customer_id
    DIM_CUSTOMER ||--o{ FCT_ORDER_REVIEWS : customer_id
    DIM_PRODUCT ||--o{ FCT_ORDER_ITEMS : product_id
    DIM_SELLER ||--o{ FCT_ORDER_ITEMS : seller_id
```

O lado único é a chave da dimensão. Use filtro unidirecional da dimensão para o fato. A amostra tem um pedido por `customer_id`. O desenho aceita um ou mais pedidos por registro de cliente e preserva o mesmo sentido de filtro nos quatro fatos. O `order_id` é uma chave degenerada para contagem, inspeção e reconciliação. Os vínculos de linhagem entre os fatos e os pedidos são verificados na geração dos arquivos.

### Alcance dos filtros

- Produto e vendedor filtram diretamente apenas `fct_order_items`.
- Um filtro em `fct_orders.order_status` fica restrito ao fato de pedidos. Ele não é propagado automaticamente para itens, pagamentos ou avaliações.
- Indicadores que cruzam fatos precisam de regras explícitas na camada analítica. Por exemplo, calcular pagamentos de pedidos entregues exige definir a população pelo status e aplicar o conjunto de `order_id` elegíveis ao fato de pagamentos.

## Dimensões

| Tabela | Granularidade e chave | Atributos e finalidade | Limitações |
| --- | --- | --- | --- |
| `dim_date` | Um dia por `date_key` | Ano, trimestre, mês, dia do mês, dia ISO da semana, início do mês, rótulos em português, chave de ordenação mensal e marcador de cobertura da amostra. Calendário contínuo pelos anos completos dos eventos exportados | A presença do dia no calendário indica disponibilidade para relacionamento. A cobertura de compras é descrita em campo próprio |
| `dim_customer` | Um registro de cadastro por `customer_id` | `customer_unique_id` para recorrência. Cidade, UF e prefixo de CEP do cadastro associado à compra, com sinalizações de cobertura geográfica | A mesma identidade persistente pode aparecer em vários registros e UFs |
| `dim_product` | Um produto por `product_id` | Categoria original, rótulo em português, tradução disponível, estado da tradução, comprimentos dos textos, fotos, peso e dimensões | Categoria e atributos físicos podem faltar. Parte das categorias preenchidas carece de tradução oficial |
| `dim_seller` | Um vendedor por `seller_id` | Cidade, UF e prefixo do cadastro, com sinalizações de cobertura geográfica | O endereço registrado descreve o vendedor. A localização de cada expedição exigiria outro dado |

## Fatos

| Tabela | Granularidade e chave | Chaves estrangeiras de análise | Atributos, medidas de origem e limites |
| --- | --- | --- | --- |
| `fct_orders` | Um pedido por `order_id` | `customer_id`, `purchase_date` e datas opcionais de eventos | Status da extração, cinco timestamps e indicadores de qualidade temporal e de presença de itens, pagamentos e avaliações. Contém todos os status |
| `fct_order_items` | Um item por `(order_id, order_item_id)` | `customer_id`, `purchase_date`, `product_id`, `seller_id` e `shipping_limit_day` | Preço e frete de cada linha, prazo de envio e sinalizações de inconsistência do prazo. Recortes por categoria e vendedor valem para esse nível |
| `fct_order_payments` | Uma sequência por `(order_id, payment_sequential)` | `customer_id`, `purchase_date` | Modalidade, parcelas e valor registrado por sequência. O valor pode incluir componentes do pedido, e a fonte carece de dados de receita líquida, margem ou reembolso |
| `fct_order_reviews` | Uma resposta por `(order_id, review_id)` | `customer_id`, `purchase_date`, `review_creation_day`, `review_answer_day` | Nota, título, mensagem e datas da resposta, com sinalização da ordem dos eventos. Pedidos com várias respostas contribuem com várias linhas |

As tabelas filho recebem do pedido apenas `customer_id` e o dia da compra. O contexto de produto e vendedor fica no fato de itens. Atribuir pagamentos ou avaliações por categoria ou vendedor exigiria regras adicionais de atribuição, especialmente para pedidos com múltiplos itens e vendedores. Para conciliar fatos em SQL no nível do pedido, agregue cada origem por `order_id` antes de juntar.

## Papéis do calendário

Os rótulos usam grafias fixas em português brasileiro, independentes da configuração regional. Ordene `month_name_pt` (`março`) e `month_short_pt` (`mar`) por `month`, `year_month_label` (`mar/2018`) pela chave inteira `year_month_key` (`201803`) e `weekday_name_pt` (`segunda-feira`) por `iso_weekday`.

A relação principal compartilhada usa `purchase_date` → `dim_date.date_key`. Nos pagamentos, é a data da compra associada. O CSV de pagamentos carece de timestamp da transação.

| Fato | Chaves de data alternativas |
| --- | --- |
| Pedidos | `approval_date`, `carrier_date`, `delivery_date`, `estimated_delivery_date` |
| Itens | `shipping_limit_day` |
| Avaliações | `review_creation_day`, `review_answer_day` |

As chaves alternativas preenchidas apontam ao mesmo calendário físico. No modelo semântico, mantenha a compra como relacionamento ativo padrão. Para recortes simultâneos por eventos diferentes, use cópias do calendário com papéis explícitos. Para um cálculo pontual, pode-se avaliar um relacionamento inativo. [Orientação da Microsoft sobre papéis de dimensão](https://learn.microsoft.com/en-us/power-bi/guidance/relationships-active-inactive)

Os arquivos ficam em `data/processed/model/`, com um Parquet por tabela. Para importar, selecione o conector Parquet e informe o caminho local do arquivo. A definição dessas relações no Power BI será feita no modelo semântico. [Conector Parquet no Power Query](https://learn.microsoft.com/en-us/power-query/connectors/parquet)

[Regras de transformação](transformation_rules.md) · [Validação do modelo](../reports/model_validation_report.md)
