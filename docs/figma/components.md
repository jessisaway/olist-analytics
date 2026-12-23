# Biblioteca de componentes

Os componentes são destinados às três páginas analíticas descritas em [Requisitos do dashboard](../dashboard_requirements.md). O design preserva os [41 contratos de indicadores](../kpi_dictionary.md), seus denominadores e a matriz de compatibilidade de filtros.

## Identidade, ícones e navegação

- Símbolo original de três barras e assinatura tipográfica.
- 18 ícones vetoriais editáveis de 24 px para navegação, indicadores e controles.
- Conjunto de item com 18 variantes (três páginas × dois tamanhos × três estados).
- Controle de menu com duas variantes (expandir e recolher).
- Sidebar com seis variantes (expandida/compacta × página selecionada), identidade e identificação do estudo de caso.

As três opções são Visão Executiva, Produtos e Clientes e Logística e Satisfação. O item ativo usa uma sobreposição branca de 18% sobre o violeta da sidebar, com texto semibold e sem contorno. Os estados padrão e hover usam texto regular. A navegação compacta utiliza os mesmos ícones, fundos e estados, com identificação por tooltip na implementação.

O controle de expansão/recolhimento mede 32 × 32 px, com ícone de 24 px e fundo `hover`. Ele fica no cabeçalho junto ao símbolo e nome do estudo na versão expandida, e abaixo do símbolo na versão compacta. A sidebar mantém 232/72 × 810 px, com raios de 20/16 px, margens verticais de 24 px, margens horizontais de 16/12 px e intervalo de 8 px entre itens. Os cabeçalhos medem 64/96 px, e os rodapés, 44/48 px, respectivamente. Os estados e o contexto de estudo de caso permanecem disponíveis. No dashboard, a sidebar compacta é o estado padrão, e a variante expandida aparece em sobreposição temporária ao conteúdo fixo. A implementação utiliza controle de visibilidade dos elementos de navegação.

## Cartões de KPI

O conjunto possui oito variantes mestres de 278 × 128 px, com Auto Layout horizontal responsivo para instâncias de 318 × 128 px no dashboard. O destaque utiliza gradiente e os demais, superfície branca. O rótulo de 13 px fica à esquerda e o ícone de 24 px ocupa um fundo arredondado de 32 × 32 px à direita. O valor usa 32 px e o contexto 13 px. Os campos permanecem editáveis, e a unidade fica junto ao valor ou no formato do próprio indicador. A descrição do componente registra a referência metodológica.

| Variante | Exemplo real ou estado | Contexto |
| --- | --- | --- |
| Principal | R$ 13,22 mi | C04, R$ 13.221.498,11 de produtos entregues |
| Secundário | 99.441 pedidos | C01, todos os status |
| Monetário | R$ 137,04 | C06, 96.478 pedidos entregues com preço |
| Numérico | 96.478 pedidos | C02, status entregue |
| Percentual | 6,77% | L04, 6.534 de 96.447 classificáveis |
| Avaliação | 4,09 / 5 | L11, 99.224 respostas válidas |
| Variação válida | +141,13% | C12, valor jan–ago/2018 vs. jan–ago/2017 |
| Sem dados | — | Sem observações no recorte |

Os valores representam a amostra histórica e são referências para os componentes. A comparação temporal utiliza meses equivalentes e denominador válido. [Relatório de negócio](../../reports/business_analysis_report.md)

## Botões e filtros

Cada uma das cinco famílias de botão (primário, secundário, ícone, abrir filtros, limpar filtros) possui estados padrão, hover e desabilitado. Os seletores de período (278 × 40), UF (180 × 40) e categoria (256 × 40) possuem estados padrão, aplicado e desabilitado. Os estados aplicados exibem a seleção e um ícone de confirmação; os desabilitados indicam indisponibilidade.

Período se refere à compra e UF ao cadastro do cliente. A categoria só filtra diretamente itens. O cruzamento com pedidos e logística usa as regras aprovadas de conjuntos elegíveis ou presença de categoria. Pagamentos não recebem filtro de categoria ou vendedor. Recorrência exige cálculo dentro da janela. A taxa de cancelamento utiliza todos os status. [Matriz de compatibilidade](../dashboard_requirements.md#compatibilidade-dos-filtros)

## Gráficos e tabelas

| Componente | Representação |
| --- | --- |
| Contêiner, cabeçalho e subtítulo | Área branca modular, título e população/unidade |
| Legenda, eixos e tooltip | Exemplos editáveis de contexto, referência e unidade |
| Linha | Traçado vetorial ilustrativo, sem série numérica atribuída |
| Colunas, barras horizontais, distribuição | Retângulos editáveis, estrutura ilustrativa |
| Pareto | Barras e linha de participação acumulada, estrutura ilustrativa |
| Tabela analítica | Exemplo real SP: 40.480 classificáveis, 1.820 atrasos, 4,50% |
| Participação | 39,83% do valor vendido nos cinco primeiros grupos |
| Concentração | 81,29% do valor vendido nas 18 categorias líderes |

Os contêineres principais têm 572 px de largura. Linha, colunas, barras e distribuição usam 288 px de altura, Pareto 312, tabela 252 e indicadores de participação 176. Os gráficos ilustrativos possuem identificação explícita. As amostras quantitativas vêm do relatório aprovado.

## Estados e informações contextuais

| Estado | Contexto |
| --- | --- |
| Ausência de dados | Indicar ausência de observações |
| Baixa cobertura | Sinalizar set–dez/2016 e set–out/2018; a cobertura limita a interpretação da série |
| Comparação indisponível | Ausência de base válida ou base zero |
| Amostra insuficiente | Menos de 100 entregas classificáveis para destaque |
| Filtro incompatível | Informar a limitação por granularidade e contrato |
| Tooltip metodológico | Explicar atraso por dia de calendário e população |
| Nota de contexto | Explicar valor vendido de produtos entregues |
| Insight | 62,41% de respostas negativas entre atrasados e 9,27% no prazo ou antes, como associação observada |

Os estados usam cor semântica, título, ícone e detalhe textual. Tooltips, filtros e comparações são representações de interface; o comportamento analítico será reproduzido com recursos do Power BI.

[Regras de negócio](../business_rules.md) · [Relatório de validação](../../reports/kpi_validation_report.md)
