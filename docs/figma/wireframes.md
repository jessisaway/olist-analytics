# Wireframes do dashboard

A Visão Executiva ocupa uma área de 1440 × 810 px, com a sidebar aprovada de 232 px no estado expandido. A área útil de conteúdo permanece em x=256, y=24, com 1160 × 762 px. A versão compacta utiliza 72 px e mantém as coordenadas de todos os visuais.

## Visão Executiva

| Bloco | x | y | Largura | Altura |
| --- | ---: | ---: | ---: | ---: |
| Sidebar expandida / compacta | 0 | 0 | 232 / 72 | 810 |
| Título e subtítulo | 256 | 24 | 1160 | 56 |
| Período | 256 | 88 | 278 | 40 |
| UF do cadastro | 550 | 88 | 180 | 40 |
| Abrir filtros | 746 | 88 | 128 | 40 |
| Limpar filtros | 890 | 88 | 120 | 40 |
| KPI C04 | 256 | 144 | 278 | 128 |
| KPI C01 | 550 | 144 | 278 | 128 |
| KPI C02 | 844 | 144 | 278 | 128 |
| KPI C06 | 1138 | 144 | 278 | 128 |
| Evolução mensal | 256 | 288 | 768 | 260 |
| Crescimento comercial | 1040 | 288 | 376 | 260 |
| Ranking de categorias | 256 | 564 | 572 | 222 |
| Ranking de UFs | 844 | 564 | 572 | 222 |

O espaço entre módulos é de 16 px. A hierarquia começa pelos quatro totais, segue com evolução e crescimento e termina com os recortes de concentração. O gráfico de evolução utiliza oito colunas do grid; o crescimento, quatro; cada ranking, seis.

Na página **03 — Dashboard**, a seção de wireframe contém um frame editável com esses blocos. A seção de alta fidelidade contém dois frames desktop e um exemplo de tooltip independente. O conteúdo da versão expandida é um componente nativo de 1160 × 762 px. A versão compacta utiliza uma instância desse componente e conserva a geometria dos dados. A faixa liberada pelo recolhimento permanece reservada, o que permite alternar visibilidade da navegação no Power BI sem mudar as posições dos visuais.

A hierarquia da primeira tela fundamentará a composição das demais páginas após aprovação visual.

[Especificação analítica e visual](visao_executiva.md) · [Implementação prevista no Power BI](powerbi_ui_spec.md)
