# Design system

Olist Analytics é um estudo de caso de Análise de Dados e Business Intelligence. A identidade possui assinatura tipográfica própria, símbolo de três barras ascendentes, navegação violeta, superfície branca, fundo lilás suave e uma composição modular. O nome e o símbolo identificam o projeto de portfólio.

Referências de direção visual: [Sales Analytics Dashboard](https://www.figma.com/pt-br/comunidade/file/1482986452302040195/sales-analytics-dashboard) · [E-commerce Dashboard Web App](https://www.figma.com/pt-br/comunidade/file/1540047489264957554/e-commerce-dashboard-web-app).

## Organização do arquivo

| Página | Conteúdo |
| --- | --- |
| 01 — Referências | Inspirações e imagens adicionadas manualmente |
| 02 — Design System | Identidade visual, cores e tokens, tipografia, grid e espaçamento, ícones, navegação, cartões de KPI, botões e filtros, gráficos e tabelas, estados e informações contextuais |
| 03 — Dashboard | Wireframes, três telas analíticas com dois estados de navegação, tooltips e painel complementar de filtros |

O plugin possui um comando de validação separado para verificar a criação nativa em uma seção temporária na página de design system. O gerador prepara a biblioteca de componentes e o exemplo de grid.

## Cores

| Token | HEX | Uso |
| --- | --- | --- |
| sidebar | #4C3AC7 | Navegação, início do gradiente |
| primary | #6950DB | Destaques e fim do gradiente |
| secondary | #A69AF5 | Apoio visual |
| primarySubtle | #EFEBFC | Seleção de filtro e fundos suaves |
| background | #F5F4FA | Fundo |
| surface | #FFFFFF | Cartões e texto sobre violeta |
| textPrimary | #201D2B | Texto principal |
| textSecondary | #6B677C | Texto secundário, escurecido para legibilidade |
| border | #E7E4EF | Bordas e linhas auxiliares |
| selected | #3826A5 | Violeta escuro de apoio (paleta preservada) |
| hover | #5846CD | Navegação em hover |
| disabledSurface | #EFEDF5 | Controle indisponível |
| disabledText | #6B677C | Texto de controle indisponível |
| success / successSubtle | #16734C / #E9F7EE | Sucesso |
| warning / warningSubtle | #855300 / #FFF4DC | Atenção |
| error / errorSubtle | #B02F45 / #FCECEF | Erro |
| info / infoSubtle | #235C9F / #EAF2FC | Informação |
| logisticsAdverse | #B02F45 | Desempenho logístico desfavorável |
| chart1 a chart6 | #6950DB, #087D77, #996000, #2D67A6, #A54172, #70697E | Séries categóricas |

Estilos locais documentam cada cor, o gradiente linear e a sombra. Quando a API permite, uma coleção de variáveis possui um modo, com tokens de cor e espaçamento. Os estilos oferecem a alternativa nativa se as variáveis estiverem indisponíveis.

O contraste foi calculado pela luminância relativa sRGB. Valores de referência na paleta implementada:

| Combinação | Razão |
| --- | ---: |
| Branco / sidebar | 7,67:1 |
| Branco / primary | 5,57:1 |
| Branco / hover | 6,62:1 |
| Branco / selected | 10,56:1 |
| Branco / seleção translúcida (#6C5DD1) | 5,09:1 |
| Texto secundário / branco | 5,45:1 |
| Texto secundário / background | 4,98:1 |
| Sucesso / fundo semântico | 5,29:1 |
| Atenção / fundo semântico | 5,94:1 |
| Erro / fundo semântico | 5,51:1 |
| Informação / fundo semântico | 6,00:1 |
| Texto desabilitado / fundo desabilitado | 4,69:1 |

O gradiente do KPI vai de sidebar a primary e utiliza texto branco. O item de navegação selecionado possui uma base `sidebar` e uma camada `surface` com 18% de opacidade, sem contorno. Estados incluem rótulos, ícones ou contornos. Gráficos devem ter legenda e contexto legíveis.

## Tipografia

Inter é a fonte principal. O plugin verifica as fontes disponíveis e carrega as necessárias antes de alterar textos. Segoe UI, Roboto e Arial são alternativas locais. Para Power BI, Segoe UI é a principal alternativa de reprodução.

| Estilo | Tamanho / linha (px) | Peso |
| --- | --- | --- |
| Título de página | 26 / 32 | Bold |
| Subtítulo | 14 / 20 | Regular |
| Título de seção | 20 / 26 | Semibold |
| Título de gráfico | 16 / 22 | Semibold |
| Valor de KPI | 28 / 34 | Bold |
| Rótulo de KPI | 12 / 16 | Medium |
| Texto padrão | 14 / 20 | Regular |
| Texto secundário | 12 / 18 | Regular |
| Eixos e legendas | 11 / 16 | Regular |
| Tooltip | 12 / 18 | Medium |
| Nota metodológica | 11 / 16 | Regular |
| Controle | 12 / 16 | Semibold |
| Navegação padrão e hover | 12 / 18 | Regular |
| Navegação ativa | 12 / 16 | Semibold |

A navegação ativa usa um estilo local próprio (`Olist Analytics/Texto/Navegação ativa`), com prioridade para a disponibilidade do peso semibold. Isso permite preservar os estilos de botões e os demais componentes.

### Estilos refinados do dashboard e dos cartões

| Aplicação | Tamanho / linha (px) | Peso |
| --- | --- | --- |
| Título de página | 32 / 38 | Bold |
| Subtítulo de página | 15 / 20 | Regular |
| Título de gráfico | 18 / 24 | Semibold |
| Texto e rótulos de gráficos | 13 / 18 | Regular |
| Eixos e notas | 12 / 18 | Regular |
| Valor principal e destaque de crescimento | 32 / 38 | Bold |
| Rótulo de KPI | 13 / 18 | Medium |
| Contexto de KPI | 13 / 18 | Regular |
| Indicador auxiliar | 20 / 26 | Semibold |
| Valor de ranking | 13 / 18 | Semibold |

Os estilos dedicados preservam os estilos locais existentes.

## Grid e dimensões

| Elemento | Medida (px) |
| --- | --- |
| Canvas desktop | 1440 × 810 |
| Sidebar expandida / compacta | 232 / 72 × 810 |
| Área nominal sem sidebar compacta | 1368 |
| Área útil (x=96 até x=1416) | 1320 |
| Margens do conteúdo | 24 horizontal e vertical |
| Altura útil (y=24 até y=786) | 762 |
| Colunas | 12 × 95,33 (nominal) |
| Espaçamento entre colunas/cartões | 16 |
| Módulos de 3 / 4 / 6 / 8 / 12 colunas | 318 / 429 / 652 / 875 / 1320 |
| Padding de cartão | 16 |
| Escala de espaçamento | 4, 8, 16, 24, 32, 48, 64 |
| Rádio de cartão / controle | 12 / 8 |
| Raio de sidebar expandida / compacta | 20 / 16 |
| Controle de menu | 32 × 32 |
| Margens verticais da sidebar | 24 |
| Cabeçalho e rodapé da sidebar expandida / compacta | 64 / 96 e 44 / 48 |
| Borda | 1 |
| Cabeçalho / filtro / KPI | 60 / 40 / 128 |
| Item de navegação / ícone | 44 / 24 |
| Sombra | x=0, y=2, desfoque 8, opacidade 6,5% |

O estado padrão usa a navegação compacta. A abertura expande o menu de 72 para 232 px, cobrindo temporariamente 136 px da área útil. O conteúdo mantém a origem x=96 e as mesmas dimensões nos dois estados. A área de fechamento de x=232 a x=1440 fica na camada superior do conteúdo apenas quando o menu está aberto. A biblioteca mantém o exemplar de KPI mestre de 278 px, com Auto Layout responsivo para 318 px no grid do relatório. Esse padrão está presente nas três telas aprovadas. O painel de filtros e as conexões utilizam os mesmos tokens e controles e foram aprovados no modo de apresentação. [Protótipo](prototype.md)

## Validação

As definições de cores, dimensões e componentes estão implementadas em JavaScript. As razões de contraste, o grid e a lógica de geração e reexecução foram verificados no ambiente local. A execução no Figma Desktop foi confirmada e a inspeção por MCP identificou as dez seções da biblioteca, 101 componentes mestres (incluindo os dois de validação), estilos locais, variáveis e Inter. As amostras de navegação, KPIs, controles, gráficos e estados contextuais foram inspecionadas visualmente. A reexecução reportou zero novos objetos. O refinamento de navegação foi verificado na simulação da API, incluindo a migração de 26 componentes mestres, com preservação dos IDs e das instâncias. O refinamento da navegação foi aprovado na revisão do projeto.

[Componentes](components.md) · [Compatibilidade Power BI](powerbi_compatibility.md) · [Guia do plugin](plugin_setup.md)
