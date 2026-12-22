# Requisitos analíticos do dashboard

As três páginas devem permitir responder às perguntas abaixo com critérios explícitos. A prioridade indica o papel analítico do visual. Os IDs remetem ao [catálogo de indicadores](kpi_dictionary.md) e as descobertas numeradas ao [relatório de negócio](../reports/business_analysis_report.md). As regras aguardam aprovação antes das medidas finais.

| Página | Pergunta de negócio | Indicadores | Dimensão e visual sugerido | Descoberta | Filtros compatíveis e limitação | Prioridade |
| --- | --- | --- | --- | --- | --- | --- |
| Visão Executiva | Quanto foi vendido e quantos pedidos foram realizados/entregues? | C01, C02, C04, C06 | Cartões com unidade e população | 1 | Compra, cliente/UF. status conforme indicador. Valor de produto distinto de pagamento | Principal |
| Visão Executiva | Como mudam volume, valor e ticket? | C10–C12 | Séries temporais alinhadas por mês. comparação jan-ago entre anos | 2 | Compra, cliente/UF. marcar meses de baixa cobertura e desabilitar variações sem base | Principal |
| Visão Executiva | O que explica aritmeticamente a variação de valor? | C02, C06, C04 | Comparação de períodos e decomposição de volume e ticket | 2 | Meses equivalentes e populações consistentes. interação atribuída ao efeito ticket pela ordem da decomposição | Complementar |
| Visão Executiva | Quais categorias e estados concentram valor? | P10, P12 | Barras horizontais e mapa por UF ou ranking com valor e volume | 3, 4 | Categoria só filtra linhas de item. mapa por UF de cadastro, sem coordenada arbitrária por CEP | Principal |
| Visão Executiva | Qual a composição de status e valores associados? | C03, C07–C09, L08 | Barras de status e tabela de conciliação | 1 | Compra/UF e população. pagamentos sem rateio por produto | Diagnóstico |
| Produtos e Clientes | Quais categorias lideram em valor e em itens? | C04, C05, P09–P11 | Barras por categoria e Pareto por valor | 3 | Compra, cliente/UF, categoria/vendedor. denominador da participação inclui universo comparável | Principal |
| Produtos e Clientes | Existem categorias de maior valor médio por compra? | P08, P09 | Dispersão valor por pedido × pedidos com categoria | 3 | Contexto de item. pedidos distintos por grupo e grupos sobrepostos | Complementar |
| Produtos e Clientes | Qual a frequência de recompra observada? | P01–P06 | Cartões e barras de pedidos por identidade | 5 | Compra, UF. recalcular recorrência dentro da janela, distintas por UF sobrepostas | Principal |
| Produtos e Clientes | Como variam volume, ticket e clientes por estado? | P12, P07 | Mapa por UF ou barras e tabela de aprofundamento | 4 | Compra, UF, população. contagem de cliente não aditiva | Complementar |
| Logística e Satisfação | Qual a pontualidade e prazo de entrega? | L01–L05, L15 | Cartões, histograma de dias de entrega e barras por classe | 6 | Compra, UF. mostrar elegíveis, excluídos e critério por dia | Principal |
| Logística e Satisfação | Como variam atraso e frete entre UFs? | L04, L06, L07, L15, P12 | Barras de taxa com volume e dispersão valor × taxa. tabela de frete | 4, 8 | Compra, UF. destacar somente grupos com >=100 elegíveis. frete por item | Principal |
| Logística e Satisfação | Quais categorias aparecem em pedidos com problemas operacionais? | L04, L12, L15, C04 | Dispersão valor × taxa, tabela com denominadores e notas | 8 | Categoria por presença. associação, múltiplas categorias e população de entregues válidos | Complementar |
| Logística e Satisfação | Como notas se distribuem e variam com dias de atraso? | L09–L14, L16–L17 | Barras de notas 1–5, comparação por faixa e cobertura | 7 | Compra, UF. status via conjunto de pedidos. faixas não somadas com o resumo sobreposto | Principal |

## Comportamento dos filtros e informações contextuais

- Período, UF de cadastro e identidade podem ser compartilhados, respeitando a granularidade de cada indicador. Todas as páginas devem indicar a janela de compra selecionada.
- Os filtros de categoria e vendedor devem estar nos recortes de itens. Para os visuais operacionais por categoria, aplicar explicitamente a associação de pedidos que contêm a categoria. O filtro de status precisa usar a população de pedidos e ser propagado por regra analítica onde for compatível.
- A legenda dos gráficos de prazo e satisfação deve indicar a unidade de contagem, a população elegível e a quantidade de observações. Nos grupos menores, manter os dados na tabela de diagnóstico, sem os destacar como prioridades robustas.
- Exibir valores monetários com formatação brasileira e percentuais com denominadores identificáveis. Ordenar meses por `year_month_key`, rótulos de mês por `month` e dias da semana por `iso_weekday`.
- Dados indisponíveis e períodos sem base para comparação devem aparecer como ausentes. Os meses de baixa cobertura permanecem identificados na série. A participação e as médias precisam recalcular numeradores e denominadores sob filtros.

[Modelo dimensional e relacionamentos](data_model.md) · [Regras de negócio](business_rules.md)
