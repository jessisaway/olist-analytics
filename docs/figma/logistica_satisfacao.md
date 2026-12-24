# Logística e Satisfação

A página conecta a duração das entregas, a pontualidade e as avaliações em uma fotografia histórica de set/2016 a out/2018. O recorte inicial inclui todas as UFs de cadastro. O canvas de 1440 × 810 px reutiliza Inter, o grid de 1320 × 762 px, filtros, estilos, cartões e navegação das outras telas. A sidebar compacta ocupa 72 px. A expansão de 232 px sobrepõe o conteúdo compartilhado, sem alterar sua geometria. As coordenadas estão em [Wireframes](wireframes.md).

## Indicadores de referência

| Contrato | Indicador | Resultado | População |
| --- | --- | ---: | --- |
| L01 | Prazo médio de entrega | 12,50 dias | 96.447 entregas classificáveis |
| L04 | Taxa de atraso | 6,77% | 6.534 / 96.447 classificáveis |
| L11 | Nota média por avaliação | 4,09 / 5 | 99.224 respostas válidas, todos os status |
| L03 | Entregas no prazo ou antes | 93,23% | 89.913 / 96.447 classificáveis |

O gradiente violeta destaca o prazo médio. Os cartões de atraso e pontualidade apresentam os dois grupos operacionais complementares, incluindo os respectivos numeradores. A pontualidade permanece como quarto KPI para tornar visível a proporção de entregas no dia previsto ou antes. A distribuição de notas e a proporção geral de avaliações negativas ficam disponíveis no tooltip complementar. A nota é uma média por resposta.

## Atraso e avaliações

| Faixa exclusiva | Pedidos classificáveis | Respostas válidas | Notas 1 ou 2 |
| --- | ---: | ---: | ---: |
| No prazo ou antes | 89.913 | 89.921 | 9,27% |
| 1–3 dias | 1.870 | 1.856 | 32,17% |
| 4–7 dias | 1.802 | 1.756 | 67,65% |
| 8–14 dias | 1.478 | 1.452 | 80,03% |
| 15 dias ou mais | 1.384 | 1.345 | 78,29% |

As cinco colunas de `satisfaction_by_delay` seguem a ordem temporal e a escala de 0 a 100%. Os tooltips apresentam a população classificável e o número de respostas válidas. Uma resposta pode pertencer ao mesmo pedido que outra. A redução de 80,03% para 78,29% permanece visível e os grupos têm volumes distintos.

O módulo de associação compara entregas no prazo ou antes (9,27% negativas, nota média 4,29 e 89.921 respostas) e todos os atrasos (62,41% negativas, nota média 2,27 e 6.409 respostas). A diferença é de 53,14 pontos percentuais, e a razão das proporções é 6,73. Ambas são derivadas em Python dos resultados integrais de `satisfaction_by_delay` antes do arredondamento de apresentação. A associação observada não estabelece causalidade. O agregado de atrasos é usado exclusivamente na comparação e não integra as cinco faixas.

## Recortes regionais

| UF | Classificáveis | Atrasos | Taxa |
| --- | ---: | ---: | ---: |
| AL | 397 | 85 | 21,41% |
| MA | 717 | 125 | 17,43% |
| RJ | 12.349 | 1.495 | 12,11% |
| SP | 40.480 | 1.820 | 4,50% |

Os quatro recortes de interesse são apresentados em ordem decrescente de taxa dentro da seleção. As barras têm origem zero e escala comum de 25% no histórico inicial. O volume absoluto e o denominador ficam em colunas adjacentes. A participação no valor vendido é derivada de `state_performance` e `executive_totals` com denominador comercial integral. SP pede atenção pelo volume, RJ pela combinação de volume e taxa, AL e MA pelas taxas. RJ concentra 22,88% dos atrasos e 13,31% do valor vendido. A triagem de 100 entregas classificáveis de `operations_by_state` é descritiva. Das 27 UFs, 24 atendem ao limiar no histórico integral.

## Distribuição dos prazos

| Dias corridos | Pedidos classificáveis |
| --- | ---: |
| 0–7 | 30.677 |
| 8–14 | 37.975 |
| 15–21 | 16.168 |
| 22–29 | 6.898 |
| 30 ou mais | 4.729 |
| Total | 96.447 |

As contagens são somadas diretamente de `delivery_distribution`, com limites inclusivos e última faixa aberta. O gráfico de colunas apresenta frequência absoluta por faixa, sem interpretação de densidade. Mediana de 10 dias e P95 de 29 dias contextualizam a média. O tooltip metodológico mostra média de atraso de 10,62 dias e mediana de 7 dias entre os atrasados.

## Avaliações gerais e elegibilidade

| Nota | Respostas | Participação |
| --- | ---: | ---: |
| 1 | 11.424 | 11,51% |
| 2 | 3.151 | 3,18% |
| 3 | 8.179 | 8,24% |
| 4 | 19.142 | 19,29% |
| 5 | 57.328 | 57,78% |

O tooltip utiliza `review_distribution` e `satisfaction_summary`, com 99.224 respostas, 98.673 pedidos avaliados, 99,23% de cobertura e 14,69% de notas 1 ou 2. O universo geral inclui todos os status. A elegibilidade logística em `delivery_summary` divide 96.478 entregues em 96.447 classificáveis, 8 sem datas suficientes e 23 com inconsistências relevantes. Entre os classificáveis, 88.621 foram antecipados, 1.292 ocorreram no dia previsto e 6.534 foram atrasados. O atraso usa dias corridos de calendário. A triagem por categoria, frete e cancelamento permanece disponível nos resultados analíticos para investigações específicas.

## Cores semânticas

Os tokens existentes são reutilizados por estilo local. As instâncias dos cartões recebem ajustes específicos de ícone, fundo do ícone e valor, preservando os masters. O gráfico de faixas usa verde para o grupo pontual e vermelho para os atrasados. Na distribuição de notas, verde indica notas 4–5, âmbar nota 3 e vermelho notas 1–2. Violeta identifica prazos e elementos neutros, com superfícies brancas. Rótulos, valores, unidades e legenda identificam os grupos independentemente da cor. Os significados são descritivos, sem metas de desempenho.

| Token | Cor | Fundo suave |
| --- | --- | --- |
| success | #16734C | #E9F7EE |
| error | #B02F45 | #FCECEF |
| warning | #855300 | #FFF4DC |

O contraste dos três tokens sobre branco e sobre seus fundos suaves é verificado no teste automatizado (mínimo 4,5:1). A paleta compartilhada permanece intacta.

## Filtros e implementação

Período de compra e UF de cadastro recalculam os universos elegíveis. L01, L03, L04, a distribuição de prazos e o recorte de atraso exigem entregas classificáveis. L11 e as notas gerais consideram todos os status. Categoria e vendedor não filtram diretamente pedidos e avaliações. Uma eventual associação por presença de categoria requer pedidos distintos, denominadores próprios e triagem de 100 classificáveis, respeitando a sobreposição de grupos. No Power BI, configurar interações compatíveis e evitar propagação indiscriminada de realces. As estratégias nativas estão na [especificação visual](powerbi_ui_spec.md).

## Geração local

O preparador `tools/figma-plugin/prepare_executive_data.py` executa as consultas uma vez, valida reconciliações e inclui apenas agregados em `LOGISTICS_SNAPSHOT`. Execute o comando 05 no manifesto local gerado após preparar a biblioteca e as telas existentes. A seção contém wireframe, master compacto, estado expandido por instância e exemplos de tooltips. Os identificadores persistentes e o mecanismo conservador de atualização preservam ajustes manuais. A validação automatizada simula a API e estima os limites dos textos. A tela foi aprovada visualmente no Figma Desktop durante a validação do protótipo navegável. [Validação manual](prototype.md#validação-manual-aprovada)

[Contratos e populações](../kpi_dictionary.md) · [Regras de negócio](../business_rules.md) · [Análise de negócio](../../reports/business_analysis_report.md) · [Instruções de geração](plugin_setup.md)
