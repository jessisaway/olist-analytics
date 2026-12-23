# Wireframes do dashboard

A Visão Executiva ocupa uma área de 1440 × 810 px. A sidebar compacta de 72 px é o estado padrão. O conteúdo ocupa x=96, y=24, com 1320 × 762 px. A sidebar expandida de 232 px sobrepõe temporariamente 136 px do conteúdo, sem mudar as coordenadas dos visuais.

## Visão Executiva

| Bloco | x | y | Largura | Altura |
| --- | ---: | ---: | ---: | ---: |
| Sidebar compacta / expandida | 0 | 0 | 72 / 232 | 810 |
| Título e subtítulo | 96 | 24 | 1320 | 60 |
| Período | 96 | 92 | 278 | 40 |
| UF do cadastro | 390 | 92 | 180 | 40 |
| Abrir filtros | 586 | 92 | 128 | 40 |
| Limpar filtros | 730 | 92 | 120 | 40 |
| KPI C04 | 96 | 148 | 318 | 128 |
| KPI C01 | 430 | 148 | 318 | 128 |
| KPI C02 | 764 | 148 | 318 | 128 |
| KPI C06 | 1098 | 148 | 318 | 128 |
| Evolução mensal | 96 | 292 | 875 | 248 |
| Crescimento comercial | 987 | 292 | 429 | 248 |
| Ranking de categorias | 96 | 556 | 652 | 230 |
| Ranking de UFs | 764 | 556 | 652 | 230 |
| Área de fechamento no menu aberto | 232 | 0 | 1208 | 810 |

O espaço entre módulos é de 16 px. O grid de 12 colunas tem largura nominal de 95,33 px por coluna. As larguras são arredondadas de forma complementar para conservar os 1320 px úteis. A hierarquia começa pelos quatro totais, segue com evolução e crescimento e termina com os recortes de concentração.

Na página **03 — Dashboard**, a seção de wireframe representa o estado compacto padrão. A seção de alta fidelidade contém os dois frames desktop e o exemplo de tooltip. O master compartilhado de 1320 × 762 px está no estado compacto, e sua instância existente está no estado expandido. O menu aberto ocupa a camada superior, e a área restante recebe a indicação visual de fechamento com 10% de opacidade. Esse arranjo permite alternar a visibilidade do menu com bookmarks sem duplicar gráficos ou mudar sua geometria.

A mesma estratégia de navegação orientará as outras duas telas. [Especificação analítica e visual](visao_executiva.md) · [Implementação prevista no Power BI](powerbi_ui_spec.md)
