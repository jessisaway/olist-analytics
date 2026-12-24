# Validação do modelo semântico Power BI

As oito tabelas foram importadas no Power BI Desktop 2.161.851.0 x64. O MCP v1.0.2, em modo somente leitura, executou as quatro [consultas DAX](../powerbi/validacao/) sobre o modelo local. O DuckDB leu os mesmos Parquets em memória e forneceu a referência independente. O projeto foi salvo e reaberto no Desktop, com as mesmas contagens, valores monetários, verificações de integridade e dez relações.

## Reconciliação monetária

| População | Valor | SQL | DAX |
| --- | --- | ---: | ---: |
| Base completa | Preço | R$ 13.591.643,70 | R$ 13.591.643,70 |
| Base completa | Frete | R$ 2.251.909,54 | R$ 2.251.909,54 |
| Base completa | Pagamentos | R$ 16.008.872,12 | R$ 16.008.872,12 |
| Pedidos entregues | Preço | R$ 13.221.498,11 | R$ 13.221.498,11 |
| Pedidos entregues | Frete | R$ 2.198.275,64 | R$ 2.198.275,64 |
| Pedidos entregues | Pagamentos | R$ 15.422.461,77 | R$ 15.422.461,77 |

A reconciliação dos pedidos entregues usa `TREATAS` com um conjunto distinto de `order_id` para aplicar o status aos itens e pagamentos.

## Integridade e propagação

As oito contagens coincidiram com o SQL e as 30 verificações DAX de granularidade, chaves nulas, referências e continuidade do calendário retornaram zero ocorrências. O MCP confirmou dez relacionamentos ativos de muitos para um com filtro unidirecional da dimensão para o fato.

A conferência de nulos estritos com `ISBLANK` coincidiu com o SQL nas 91 colunas. `COUNTBLANK` contabilizou também valores de texto que o motor comparou como vazios em dois títulos e 27 mensagens de avaliação. A conferência de nulos usa `ISBLANK` para preservar a distinção entre nulo e texto.

| Recorte | Itens | Pagamentos | Avaliações | Pedidos |
| --- | ---: | ---: | ---: | ---: |
| Base | 112.650 | 103.886 | 99.224 | 99.441 |
| Compra em 24/11/2017 | 1.366 | 1.214 | 1.175 | 1.176 |
| Primeiro cliente por identificador | 1 | 1 | 1 | 1 |
| UF do cliente SP | 47.449 | 43.622 | 41.690 | 41.746 |
| Primeiro produto por identificador | 1 | 103.886 | 99.224 | 99.441 |
| Primeiro vendedor por identificador | 3 | 103.886 | 99.224 | 99.441 |
| Status entregue no fato de pedidos | 112.650 | 103.886 | 99.224 | 96.478 |

## Compatibilidade do piloto

O piloto foi salvo em PBIP com definições PBIR e TMDL. O Desktop importou `dim_date` e `fct_order_items` dos Parquets reais e preservou a relação ativa de muitos para um, com filtro da dimensão para o fato. Após salvar e reabrir, o DAX pelo MCP retornou 1.827 datas, 112.650 itens, 1.366 itens para 24/11/2017, R$ 13.591.643,70 de preço e R$ 2.251.909,54 de frete.

O tema Olist foi importado e aplicado. O canvas renderizou o ícone `nav-executiva.svg` sobre `fundo-kpi.svg`, com os dois arquivos idênticos aos recursos do handoff. Três pontos da captura registraram a transição de cor `#4E3BC8`, `#5B45D1` e `#674FDA`. A captura foi obtida no Power BI Desktop Bridge. [Documentação do Desktop Bridge](https://learn.microsoft.com/power-bi/developer/agentic/power-bi-desktop-bridge-overview)

Com Inter 4.1 instalada no perfil Windows, o Desktop continuou usando uma fonte serifada nas três amostras da família Inter. Segoe UI renderizou como fonte sem serifa na amostra de controle. O resultado se aplica ao cenário testado no Desktop 2.161.851.0. [Configuração e reprodução](../docs/powerbi_setup.md#tema-e-recursos)

## Verificações complementares

Passaram 20 testes Python, 19 grupos de testes JavaScript com API simulada do Figma e 13 verificações SQL. Os nove CSVs e os oito Parquets conservaram o SHA-256. As definições SQL e os 41 contratos analíticos foram preservados.
