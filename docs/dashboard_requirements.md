# Requisitos analíticos do dashboard

As três páginas devem permitir responder às perguntas abaixo com os critérios de negócio aprovados. A prioridade indica o papel analítico de cada pergunta. Os IDs remetem ao catálogo de 41 indicadores e as descobertas numeradas ao relatório de negócio. [Catálogo de indicadores](kpi_dictionary.md) · [Relatório de negócio](../reports/business_analysis_report.md)

| Página | Pergunta de negócio | Indicadores | Dimensão e visual sugerido | Descoberta | Filtros compatíveis e limitação | Prioridade |
| --- | --- | --- | --- | --- | --- | --- |
| Visão Executiva | Quanto foi vendido e quantos pedidos foram realizados/entregues? | C01, C02, C04, C06 | Cartões com unidade e população | 1 | Compra, cliente/UF. status conforme indicador. Valor de produto distinto de pagamento | Principal |
| Visão Executiva | Como mudam volume, valor e ticket? | C10–C12 | Séries temporais alinhadas por mês. comparação jan-ago entre anos | 2 | Compra, cliente/UF. marcar meses de baixa cobertura e desabilitar variações sem base | Principal |
| Visão Executiva | O que explica aritmeticamente a variação de valor? | C02, C06, C04 | Comparação de períodos e decomposição de volume e ticket | 2 | Meses equivalentes e populações consistentes. interação atribuída ao efeito ticket pela ordem da decomposição | Complementar |
| Visão Executiva | Quais categorias e estados concentram valor? | P10, P12 | Barras horizontais e mapa por UF ou ranking com valor e volume | 3, 4 | Categoria só filtra linhas de item. mapa por UF de cadastro, sem coordenada arbitrária por CEP | Principal |
| Visão Executiva | Qual a composição de status e valores associados? | C03, C07–C09, L08 | Barras de status e tabela de conciliação | 1 | Compra/UF e população. pagamentos sem rateio por produto | Diagnóstico |
| Produtos e Clientes | Quais categorias lideram em valor e em itens? | C04, C05, P09–P11 | Barras por categoria e Pareto por valor | 3 | Compra, cliente/UF, categoria/vendedor. denominador da participação inclui universo comparável | Principal |
| Produtos e Clientes | Existem categorias de maior valor médio por compra? | P08, P09 | Dispersão valor por pedido × pedidos com categoria | 3 | Contexto de item. pedidos distintos por grupo e grupos sobrepostos | Complementar |
| Produtos e Clientes | Qual a frequência de recompra observada? | P01–P06 | Cartões de clientes únicos e recorrência, barras de pedidos por identidade | 5 | Compra, UF. recalcular recorrência dentro da janela, distintas por UF sobrepostas | Principal |
| Produtos e Clientes | Como variam volume, ticket e clientes por estado? | P12, P07 | Mapa por UF ou barras e tabela de aprofundamento | 4 | Compra, UF, população. contagem de cliente não aditiva | Complementar |
| Logística e Satisfação | Qual a pontualidade e prazo de entrega? | L01–L05, L15 | Cartões de atraso e prazo médio, histograma de dias de entrega e barras por classe | 6 | Compra, UF. mostrar elegíveis, excluídos e critério por dia | Principal |
| Logística e Satisfação | Como variam atraso e frete entre UFs? | L04, L06, L07, L15, P12 | Barras de taxa com volume e dispersão valor × taxa. tabela de frete | 4, 8 | Compra, UF. destacar somente grupos com >=100 elegíveis. frete por item | Principal |
| Logística e Satisfação | Quais categorias aparecem em pedidos com problemas operacionais? | L04, L12, L15, C04 | Dispersão valor × taxa, tabela com denominadores e notas | 8 | Categoria por presença. associação, múltiplas categorias e população de entregues válidos | Complementar |
| Logística e Satisfação | Como notas se distribuem e variam com dias de atraso? | L09–L14, L16–L17 | Barras de notas 1–5, comparação por faixa e cobertura | 7 | Compra, UF. status via conjunto de pedidos. faixas não somadas com o resumo sobreposto | Principal |

## Hierarquia de apresentação

| Papel dos indicadores | Visão Executiva | Produtos e Clientes | Logística e Satisfação |
| --- | --- | --- | --- |
| Destaque | C01, C02, C04, C06 | P01, P04 | L01, L04, L11 |
| Gráficos | C03, C10–C12, P10, P12 | C04, C05, P08–P12 | L03, L04, L12, L16, L17 |
| Complementares | C07, C09, L08 | P02, P03, P05–P07 | L02, L05–L07, L09, L10, L13 |
| Diagnóstico e validação | C08, conferência dos totais da base e sensibilidade de status | P11, cobertura de categoria e sobreposição de pedidos | L14, L15, P95 de L17 e sensibilidades de atraso/notas |

Os destaques são candidatos a cartões que respondam à pergunta central da página. Gráficos exploram tendências, composição e comparações. Complementares contextualizam o resultado quando necessário e diagnósticos sustentam a interpretação e a validação. Um indicador pode aparecer em destaque e em gráfico quando cumpre funções distintas. Os 41 contratos continuam disponíveis para consulta. A seleção definitiva de componentes e da quantidade de indicadores visíveis ocorrerá durante o design do dashboard.

## Compatibilidade dos filtros

A matriz usa cinco comportamentos.

- **Direta (D)**. O filtro atua no fato ou na dimensão relacionada à granularidade do indicador.
- **Conjunto elegível (E)**. Aplica explicitamente os IDs distintos de pedidos compatíveis, preservando a unidade de medida.
- **Presença de categoria (P)**. Seleciona pedidos que contêm a categoria e permite sobreposição de pedidos entre categorias.
- **Incompatível ou não aplicável (—)**. O filtro fica indisponível para esse indicador.
- **Regra adicional (R)**. Exige uma definição analítica própria antes de oferecer o filtro.

| Família de indicadores | Período de compra | UF do cadastro | Status do pedido | Categoria | Vendedor |
| --- | --- | --- | --- | --- | --- |
| Volume de pedidos (C01–C03) | D | D | D¹ | R | R |
| Taxa de cancelamento (L08) | D | D | —² | R | R |
| Valor, quantidade e frete de itens (C04, C05, C07, L06, L07) e métricas de categoria (P08–P11) | D | D | E¹ | D | D |
| Ticket médio e itens por pedido (C06, P07) | D | D | E¹ | D + E³ | D + E³ |
| Valor de produtos e frete por pedido (C08) | D | D | E¹ | R | R |
| Pagamentos registrados (C09) | D | D | E¹ | — | — |
| Identidades e recorrência (P01–P06) | D | D | E¹ | R | R |
| Prazo e atraso (L01–L05, L15, distribuição de prazo de L17) | D | D | E¹ | P | R |
| Satisfação geral (L09–L14, distribuição de notas de L17) | D | D | E | R⁴ | R |
| Satisfação por prazo e análise operacional por categoria (L16 e recortes E de L09–L13) | D | D | E¹ | P | R |
| Evolução temporal e distribuição geográfica (C10–C12, P12) | D | D | Por métrica | Por métrica | Por métrica |

1. Indicadores baseados em entregues preservam a restrição a `delivered`. A interface pode manter esse status fixo e informado ou aplicar a interseção com o conjunto selecionado, exibindo ausência de população quando a interseção for vazia.
2. L08 requer todos os status no denominador da população de compra e UF. O filtro de status fica desabilitado nesse contexto.
3. O recorte usa apenas os itens da categoria ou vendedor selecionado e os pedidos distintos que contêm esses itens. Para C06, o denominador inclui pedidos com preço conhecido nas linhas filtradas, conforme P08. Para P07, inclui pedidos com itens no recorte.
4. A associação por presença está aprovada para análises operacionais de entregas classificáveis. Aplicá-la à satisfação geral de todos os status exige definir separadamente a população, o denominador de cobertura e a leitura por resposta ou pedido.

Uma atribuição de pagamentos por categoria ou vendedor exigiria regra própria. A contagem de pedidos por categoria usa o indicador P09. As métricas temporais e geográficas compostas herdam a compatibilidade de cada indicador componente, respeitando também a janela comparável e o universo de participação. Para categorias em P10/P11, o denominador inclui o universo de comparação e não apenas os grupos exibidos.

## Comportamento dos filtros e informações contextuais

- Período, UF de cadastro e identidade podem ser compartilhados, respeitando a granularidade de cada indicador. Todas as páginas devem indicar a janela de compra selecionada.
- A interface deve aplicar apenas filtros com significado analítico para cada visual. Indicadores incompatíveis precisam ter o controle indisponível ou o escopo explicitamente identificado, de modo que o leitor saiba quais filtros afetam cada resultado. Controles específicos por página, configuração de interações entre visuais e informações contextuais poderão tornar essa compatibilidade visível.
- A legenda dos gráficos de prazo e satisfação deve indicar a unidade de contagem, a população elegível e a quantidade de observações. Nos grupos menores, manter os dados na tabela de diagnóstico, sem os destacar como prioridades robustas.
- Exibir valores monetários com formatação brasileira e percentuais com denominadores identificáveis. Ordenar meses por `year_month_key`, rótulos de mês por `month` e dias da semana por `iso_weekday`.
- Dados indisponíveis e períodos sem base para comparação devem aparecer como ausentes. Os meses de baixa cobertura permanecem identificados na série. A participação e as médias precisam recalcular numeradores e denominadores sob filtros.

[Modelo dimensional e relacionamentos](data_model.md) · [Regras de negócio](business_rules.md)
