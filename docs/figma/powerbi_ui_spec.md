# Especificação visual para Power BI

## Visão Executiva

A tela tem canvas de 1440 × 810 px e segue as coordenadas em [Wireframes](wireframes.md). O conteúdo ocupa x=96 a x=1416 e y=24 a y=786. O menu compacto de 72 px é o padrão, e o menu expandido de 232 px é uma sobreposição temporária sobre a mesma área de dados.

| Elemento | Implementação prevista | Observações |
| --- | --- | --- |
| Fundo e módulos | Formas e tema de relatório | Fundo lilás, superfícies brancas, bordas discretas e raios aprovados |
| Sidebar | Forma arredondada, imagem/ícones e botões de navegação de páginas | Destinos das outras telas dependem da construção delas |
| Controle compacto | Botão de ícone, bookmarks e painel de seleção | Alternar apenas a visibilidade dos grupos de navegação e fechamento, mantendo os filtros e as posições |
| Título, contexto | Texto e formatação nativos | Informar fotografia histórica e critérios da população |
| Período de compra | Segmentação da dimensão calendário | Seleção inicial set/2016–out/2018, ordenação por `year_month_key` |
| UF do cadastro | Segmentação da dimensão cliente | Todos os estados na seleção inicial |
| Abrir e limpar filtros | Botões, painel de seleção e bookmarks | Definir interações e limpar para o recorte inicial; controlar estado indisponível |
| Cartões C04, C01, C02, C06 | Cartões dinâmicos nativos | Formatação PT-BR, valor compacto, texto da população; gradiente decorativo atrás de C04 |
| Evolução mensal | Gráfico nativo de colunas | Calendário no eixo, R$ mil, base zero, lacunas para nulos; classificação de cobertura via séries ou formatação condicional |
| Volume e ticket mensais | Tooltip contextual e possível parâmetro de campos | Cada métrica com unidade e escala próprias; o parâmetro ainda depende da implementação analítica |
| Crescimento comercial | Cartões e barra de participação nativa | Comparação fixa jan–ago/2018 e jan–ago/2017; desabilitar interação de período/UF com este módulo |
| Ranking de categorias | Barras horizontais nativas e cartão de participação acumulada | Top 5 por valor no contexto aplicável; denominador do universo completo |
| Ranking de UFs | Barras horizontais nativas | Top 5 por valor no contexto aplicável; significado de UF de cadastro |
| Tooltip mensal | Tooltip nativo ou página de tooltip | Mês, valor vendido, volume entregue, ticket médio e sinal de cobertura |

O gradiente, raios e sombras dependem da formatação dos visuais. A faixa de baixa cobertura pode ser reproduzida por uma série com cor condicional e nota explícita. As ausências devem manter valores em branco no visual. Barras de ranking têm escalas próprias a partir de zero, sem trilhos de fundo, e rótulos monetários exatos. A comparação de comprimentos é válida dentro de cada ranking.

## Navegação padrão das três telas

1. Manter uma única camada de visuais analíticos em suas coordenadas fixas. Criar dois grupos no painel de seleção: menu compacto e menu expandido com a área de fechamento, que fica acima do conteúdo e abaixo dos botões do menu.
2. Criar os bookmarks **Menu fechado** e **Menu aberto**, com as respectivas visibilidades. Habilitar **Display**, desabilitar **Data** e **Current page** e utilizar **Selected visuals** apenas com os objetos dos dois grupos de navegação e da área de fechamento.
3. Vincular os botões de expansão e recolhimento aos bookmarks correspondentes. Uma forma/botão semitransparente de x=232 a x=1440 permite fechar o menu ao clicar fora dele.
4. Manter as segmentações e os gráficos fora da seleção de objetos dos bookmarks de navegação. Assim, a troca de estado preserva período, UF e demais seleções compatíveis. Se for necessário compartilhar filtros entre páginas, usar segmentações sincronizadas das dimensões adequadas.
5. Usar o menu compacto como estado inicial. Os destinos das demais páginas serão conectados por botões de navegação nativos quando existirem. Na implementação do relatório, verificar expansão, recolhimento, manutenção dos filtros e retorno ao menu compacto em cada página.

A ação de bookmark altera visibilidade, sem alterar as coordenadas dos objetos. A estratégia reproduz o protótipo com um conjunto único de visuais por página. [Documentação oficial de bookmarks do Power BI](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-bookmarks)

O protótipo estático utiliza as cinco consultas aprovadas e não implementa medidas, filtros ou navegação funcional. As interações globais planejadas são compra e UF, com os universos definidos por indicador. As categorias e vendedores têm regras de compatibilidade próprias, e o comparativo fixo conserva a população e os períodos definidos. A implantação deve manter os valores de produtos separados de fretes e pagamentos.

[Compatibilidade com Power BI](powerbi_compatibility.md) · [Requisitos analíticos e matriz de filtros](../dashboard_requirements.md)
