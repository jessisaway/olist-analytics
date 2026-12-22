# Regras de negócio e critérios analíticos

As consultas usam os oito Parquets do [modelo dimensional](data_model.md), com referência à data da compra. Os critérios de negócio abaixo estão aprovados e têm validação técnica na amostra histórica. As análises de sensibilidade permitem avaliar os efeitos das alternativas metodológicas.

## Populações, valores e tempo

| Decisão | Critério aprovado | Alternativas e impacto observado |
| --- | --- | --- |
| Volume | Pedidos realizados são todos os 99.441 registros de pedido. Entregues têm status `delivered` (96.478). Cancelados (625), indisponíveis (609) e outros (1.729) mantêm suas contagens | Usar apenas entregues em volume geral excluiria 2.963 compras registradas. Status representa a situação na extração |
| Valor vendido dos produtos | Somar `price` dos itens de pedidos entregues, com o conjunto elegível definido por `order_id`. Resultado R$ 13.221.498,11 | Todos os status somam R$ 13.591.643,70. Excluir apenas cancelados e indisponíveis resulta em R$ 13.494.400,74 e incorpora pedidos ainda em outros status. A comparação está em `commercial_sensitivity` |
| Frete, valor combinado e pagamentos | Somar `freight_value` dos itens entregues. Somar os totais de produto e frete dos pedidos com ambas as parcelas disponíveis. Pagamentos são a soma independente de `payment_value` para os pedidos elegíveis. | No grupo entregue, produtos mais frete somam R$ 15.419.773,75 e pagamentos somam R$ 15.422.461,77. Há 1 entregue sem pagamento. A diferença exige conciliação por pedido antes de inferir seus motivos. A fonte carece de custos, repasses e reembolsos para indicadores contábeis |
| Ticket médio | Valor dos produtos de pedidos entregues dividido pela quantidade desses pedidos com algum preço conhecido. R$ 137,04 (96.478 pedidos). | Incluir frete elevaria o ticket para R$ 159,83. Usar todos os status e somente pedidos com preço dá R$ 137,75 (98.666 pedidos). O ticket por categoria usa somente itens daquela categoria e pedidos distintos com preço nela |
| Comparabilidade | Compras de 04/09/2016 a 17/10/2018. Jan/2017 a ago/2018 é a janela aprovada para comparações, seguindo `purchase_coverage` e presença de registros | Set-dez/2016 e set-out/2018 têm baixa cobertura, com 349 pedidos ao todo. Nenhum pedido em nov/2016. As consultas preservam esses meses, com zero pedidos observados e valores/ticket nulos se ausentes. A dimensão de datas alcança 2020 por outros eventos, fora da janela de compras |
| Crescimento | MoM e YoY com mês anterior ou mesmo mês do ano anterior, ambos comparáveis. Variação = valor atual / valor anterior − 1, nula quando faltar base ou esta for zero. | Comparação anual usa os meses comuns de jan a ago/2017 e jan a ago/2018. Não há evidência de completude da operação nesses meses, apenas cobertura mais comparável na amostra. O crescimento não pode ser atribuído a campanhas ou sazonalidade |

O valor vendido é uma definição operacional sobre preços registrados de itens entregues. Os valores monetários são somados em decimal e as razões são calculadas sobre os agregados. Valores nulos deixam de contribuir à soma. Se não houver preço ou frete conhecido, a respectiva soma fica nula. O valor combinado usa pedidos com as duas somas preenchidas. Ticket médio usa pedidos com preço conhecido, e frete médio por item usa itens com frete conhecido. Totais podem ser parciais se houver ausência de valores em parte de um pedido. Na amostra, preços, fretes e pagamentos das linhas de origem estão preenchidos.

## Clientes e recorrência

A recorrência usa compras entregues por `customer_unique_id`, preservando `customer_id` como cadastro da compra. Cliente único é a identidade com ao menos um pedido elegível. Uma compra significa exatamente um pedido, recorrência significa dois ou mais. Frequência é pedidos elegíveis / clientes únicos. O valor médio por cliente divide a soma dos preços dos itens elegíveis pela quantidade de identidades com valor conhecido.

| População | Clientes únicos | Recorrentes | Taxa |
| --- | ---: | ---: | ---: |
| Entregues no histórico | 93.358 | 2.801 | 3,00% |
| Todos os status no histórico | 96.096 | 2.997 | 3,12% |
| Entregues de jan a ago/2018 | 51.612 | 1.086 | 2,10% |

A recorrência no intervalo selecionado é recalculada apenas sobre as compras daquele intervalo. Uma identidade pode aparecer em várias UFs, portanto as contagens distintas por estado podem se sobrepor. A janela de observação limita a identificação de novas compras. A taxa descreve recorrência observada e não mede abandono definitivo. [Consultas de clientes](../sql/analytics/products_customers.sql)

## Prazo, atraso e satisfação

O critério aprovado de entrega exige status entregue, compra, entrega e previsão disponíveis, sem sinal de entrega anterior à compra ou postagem nem previsão de dia anterior à compra. Comparações que dependem de postagem ausente ficam indisponíveis e não excluem por si mesmas. A análise de atraso usa diferença em dias de calendário (entrega menos previsão) e prazo usa entrega menos compra. Antecipada tem diferença negativa, no dia previsto tem zero e atrasada tem diferença positiva. Entrega no prazo agrupa as antecipadas e no dia previsto. Pedidos inelegíveis têm prazo e atraso nulos. Dias médios de atraso usam somente atrasados.

| Cenário | Elegíveis | Atrasos | Taxa |
| --- | ---: | ---: | ---: |
| Dia, datas disponíveis | 96.470 | 6.534 | 6,77% |
| Timestamp, datas disponíveis | 96.470 | 7.826 | 8,11% |
| Dia, sem os três sinais de inconsistência de entrega | 96.447 | 6.534 | 6,77% |
| Timestamp, mesma elegibilidade | 96.447 | 7.826 | 8,11% |
| Dia, excluindo também aprovação antes da compra e postagem antes da compra ou aprovação | 95.097 | 6.510 | 6,85% |

O terceiro cenário é o critério aprovado, pois identifica inconsistências diretamente ligadas ao prazo ou à previsão e evita classificar como atraso uma entrega no próprio dia previsto, quando a previsão está à meia-noite. O último cenário testa o impacto de sinais adicionais em eventos anteriores. Oito dos 96.478 entregues estão sem datas suficientes e 23 têm inconsistência de entrega. Os 2.963 pedidos em outros status permanecem não entregues para esta análise. Uma das entregas classificáveis está sem postagem. Os timestamps não têm fuso declarado.

A satisfação usa notas válidas de 1 a 5. Nota 1 ou 2 é negativa. Para distribuição e comparação por resposta, todas as 99.224 avaliações válidas contribuem uma vez. Para comparar uma observação por pedido, usa-se a média das notas válidas de cada pedido, atribuindo peso igual aos pedidos com nota. Uma média por pedido de até 2 representa pedido com nota média baixa, um conceito diferente de resposta negativa.

| Representação | Observações | Nota média | Até 2 |
| --- | ---: | ---: | ---: |
| Respostas válidas | 99.224 | 4,0864 | 14,69% |
| Média por pedido | 98.673 | 4,0868 | 14,64% |
| Resposta mais recente confiável | 98.673 | 4,0864 | 14,69% |

A alternativa mais recente exige timestamp de resposta preenchido, resposta posterior ou igual à criação em todas as respostas válidas daquele pedido e um único máximo temporal. Pedidos com empate ou datas insuficientes ficam sem nota nessa alternativa. Há 547 pedidos com múltiplas avaliações. A escolha do estimando deve acompanhar a pergunta. A nota média por resposta descreve respostas registradas, e a média por pedido descreve pedidos avaliados. Ambas são escalas de avaliação de 1 a 5. A cobertura usa pedidos com ao menos uma nota válida / pedidos da população. O modelo não contém pergunta de recomendação para NPS. [Consultas de logística e satisfação](../sql/analytics/logistics_satisfaction.sql)

## Filtros e cruzamentos

| Recorte | Comportamento aprovado e condições de aplicação |
| --- | --- |
| Compra e cliente/UF | Dimensões compartilhadas permitem filtrar os fatos. Recalcular métricas distintas e razões sobre o universo filtrado. O estado é o cadastro associado à compra |
| Status | Filtrar diretamente o fato de pedidos quando compatível. Aplicar o conjunto de `order_id` elegíveis a itens, pagamentos e avaliações com semijunção ou agregados únicos por pedido. Os KPIs de entregues usam a interseção com `delivered`. A taxa de cancelamento tem como referência pedidos de todos os status |
| Produto/categoria e vendedor | Valores, fretes e quantidade de itens vêm apenas das linhas compatíveis. Contagem de pedidos com categoria usa IDs distintos. Ticket de categoria = preço dos itens da categoria / pedidos distintos com preço na categoria |
| Pagamento sob filtro de categoria/vendedor | Atribuição monetária por produto/vendedor carece de metodologia de rateio. Um recorte por pedidos que contêm o produto pode ser definido separadamente, com valor integral por pedido e grupos sobrepostos. Não é uma medida de valor atribuído à categoria |
| Logística e satisfação por categoria | Associar `DISTINCT(order_id, category_label_pt)` ao agregado por pedido. Um pedido pode aparecer em várias categorias. Taxas descrevem pedidos que contêm itens da categoria, sem atribuir responsabilidade ao produto. Uma análise por vendedor exigiria a mesma decisão de associação |
| Amostra pequena | Usar 100 entregas classificáveis como triagem descritiva para destacar taxas de atraso. Preservar todos os grupos e mostrar denominadores. Isso mantém 24 de 27 UFs e 52 de 74 grupos de categoria. 188 pedidos de UFs e 837 associações de categoria ficam abaixo do limite. Para notas, também exibir o número de respostas e a cobertura. O limite não garante significância estatística |

Os fatos permanecem independentes no modelo. Em SQL, `items_by_order`, `payments_by_order` e `reviews_by_order` são agregados antes da junção com pedidos. A associação de categoria de origem é distinta por pedido, para análises operacionais. Valores de categoria continuam no nível de item. Razões, contagens distintas e participação acumulada devem ser recalculadas no contexto adequado.

## Decisões aprovadas

- Valor vendido e ticket baseados em produtos de pedidos entregues, com frete e pagamentos apresentados como medidas próprias.
- Janela comparativa de jan/2017 a ago/2018, mantendo a série histórica integral.
- Recorrência por identidade persistente e pedidos entregues dentro do intervalo.
- Atraso por dia e exclusão das três inconsistências de entrega observáveis, preservando os demais sinais de qualidade.
- Respostas como unidade da distribuição de satisfação e média por pedido em análises de peso igual por pedido. Nota 1 ou 2 como negativa.
- Associação por presença de categoria e destaque de taxas com pelo menos 100 entregas classificáveis.

As alternativas permanecem disponíveis nas consultas para análise de sensibilidade e investigação. [Catálogo dos indicadores](kpi_dictionary.md) · [Compatibilidade dos filtros](dashboard_requirements.md)
