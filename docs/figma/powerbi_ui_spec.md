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

## Produtos e Clientes

A tela segue as coordenadas em [Wireframes](wireframes.md), com o mesmo padrão de menu compacto e expansão por sobreposição.

| Elemento | Implementação prevista | Regras de leitura |
| --- | --- | --- |
| P01, C05, P04, P06 | Cartões nativos com texto de contexto e fundo decorativo para P01 | Identidades, linhas de item, recorrência e valor por cliente, em suas respectivas unidades |
| Categorias por itens | Barras horizontais nativas ordenadas por C05 e tooltip | Top 5 por quantidade, classificação por valor como informação contextual; respeitar grão item |
| Seleção de métrica futura | Parâmetro de campos com medidas definidas pelos contratos | Alternativa nativa para C04, C05, P09 e P08; seleção única, ordem e unidade da métrica aplicada |
| Recorrência | Barra 100% empilhada ou gráfico de composição, cartões de contagem e taxa | P02 e P03 complementares, P01 como denominador, P05 como contexto |
| Concentração | Cartões de participação e barra 100% empilhada | Top 5, top 18 e demais grupos; considerar universo integral, Pareto combinado nativo em eventual detalhamento |
| Perfil por frequência | Barras nativas por grupo de compras, contagens no tooltip ou rótulo auxiliar | Valor médio acumulado por cliente e número de identidades por grupo |
| Filtros e navegação | Segmentações de compra e UF, botões e bookmarks de visibilidade | Mesmos estados e estratégias da Visão Executiva |

A quantidade de itens é a métrica inicial. Os parâmetros de campos, se adotados posteriormente, exigem medidas explícitas e ordenação pelo indicador ativo. Filtros locais de categoria e vendedor atuam apenas nos indicadores de item compatíveis; configurar **Editar interações** para impedir que a seleção do ranking altere P01–P06, recorrência ou perfil sem regra analítica aprovada. A participação acumulada conserva o universo de comparação, mesmo quando somente alguns grupos aparecem.

[Parâmetros de campos](https://learn.microsoft.com/pt-br/power-bi/create-reports/power-bi-field-parameters) · [Interações entre visuais](https://learn.microsoft.com/pt-br/power-bi/create-reports/service-reports-visual-interactions) · [Regras de filtros e resultados](produtos_clientes.md)


## Logística e Satisfação

A página segue [Wireframes](wireframes.md) e a navegação aprovada.

| Elemento | Implementação prevista | Observações |
| --- | --- | --- |
| L01, L04, L11 e L03 | Cartões nativos, ícones e contexto | Gradiente decorativo para L01; vermelho e verde semânticos para atraso e pontualidade; L11 por resposta |
| Avaliações negativas por atraso | Colunas nativas com eixo 0–100% e formatação condicional | Cinco faixas ordenadas, notas 1–2, pedidos classificáveis e respostas no tooltip |
| Pontualidade e satisfação | Cartões nativos agrupados ou matriz | Comparação dos dois grupos, razão e diferença em p.p. derivadas das medidas aprovadas |
| UFs prioritárias | Tabela/matriz nativa com barras de dados e colunas numéricas | Taxa, volume, elegíveis e participação comercial; triagem descritiva de 100 elegíveis |
| Distribuição dos prazos | Colunas nativas por cinco faixas ordenadas | Contagens absolutas, última faixa aberta; mediana e P95 em texto ou cartão |
| Tooltips | Tooltip nativo com campos ou página de tooltip | Distribuição de notas 1–5, cobertura, elegibilidade e dias de atraso |
| Filtros e navegação | Segmentações de compra e UF, botões e bookmarks | Captura de dados desabilitada nos bookmarks de navegação; interações conforme cada contrato |

Em recortes dinâmicos, a escala regional deve abranger todas as taxas exibidas. A distribuição por faixa de atraso exige o denominador de respostas válidas associadas às entregas classificáveis. A distribuição geral de avaliações mantém todos os status. A formatação condicional comunica grupos sem pressupor metas. Configurar **Editar interações** para impedir que seleções por categoria ou vendedor afetem os fatos de pedido e avaliação sem uma associação explícita aprovada. [Resultados, denominadores e limites](logistica_satisfacao.md)

## Navegação padrão das três telas

1. Manter uma única camada de visuais analíticos em suas coordenadas fixas. Criar dois grupos no painel de seleção: menu compacto e menu expandido com a área de fechamento, que fica acima do conteúdo e abaixo dos botões do menu.
2. Criar os bookmarks **Menu fechado** e **Menu aberto**, com as respectivas visibilidades. Habilitar **Display**, desabilitar **Data** e **Current page** e utilizar **Selected visuals** apenas com os objetos dos dois grupos de navegação e da área de fechamento.
3. Vincular os botões de expansão e recolhimento aos bookmarks correspondentes. Uma forma/botão semitransparente de x=232 a x=1440 permite fechar o menu ao clicar fora dele.
4. Manter as segmentações e os gráficos fora da seleção de objetos dos bookmarks de navegação. Assim, a troca de estado preserva período, UF e demais seleções compatíveis. Se for necessário compartilhar filtros entre páginas, usar segmentações sincronizadas das dimensões adequadas.
5. Usar o menu compacto como estado inicial. Os destinos das três páginas serão conectados por botões de navegação nativos durante a implementação funcional. Na implementação do relatório, verificar expansão, recolhimento, manutenção dos filtros e retorno ao menu compacto em cada página.

A ação de bookmark altera visibilidade, sem alterar as coordenadas dos objetos. A estratégia reproduz o protótipo com um conjunto único de visuais por página. [Documentação oficial de bookmarks do Power BI](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-bookmarks)

O protótipo navegável utiliza os resultados históricos das consultas aprovadas. Medidas dinâmicas, recálculo por filtro e navegação nativa serão implementados no relatório. As interações globais planejadas são compra e UF, com os universos definidos por indicador. As categorias e vendedores têm regras de compatibilidade próprias, e o comparativo fixo conserva a população e os períodos definidos. A implantação deve manter os valores de produtos separados de fretes e pagamentos.

[Compatibilidade com Power BI](powerbi_compatibility.md) · [Requisitos analíticos e matriz de filtros](../dashboard_requirements.md)

## Configuração reproduzível e inventário de visuais

Usar tamanho personalizado de 1440 × 810 px. Origem do conteúdo (96, 24), largura 1320 e altura 762. Margens externas de 24, 12 colunas nominais de 95,33 e intervalos de 16. O canvas usa #F5F4FA. Os módulos têm superfície #FFFFFF, contorno #E7E4EF de 1 px, raio 12 e sombra #201D2B a 6,5%, deslocamento vertical 2 px e desfoque 8 px. Controles usam raio 8, sidebar compacta raio 16 (72 px), expandida raio 20 (232 px). A paleta completa, pesos, linhas e espaçamentos estão no [design system](design_system.md). A fonte principal é Inter, e Segoe UI é a alternativa preferencial. O tamanho mostrado em pontos no Power BI pode exigir conversão de px para pt (0,75 em escala nominal de 96 DPI) e revisão em tamanho real. Ajustar rótulos sem reduzir a hierarquia aprovada.

O tema preliminar [olist_theme.json](olist_theme.json) prepara as cores e classes de texto. Aplicar a formatação fina de cada visual manualmente, inclusive gradiente, raios e tamanhos. Usar os recursos decorativos em [assets](assets/) para símbolo, ícones e fundo do KPI principal, mantendo valores e gráficos nativos. A paleta semântica #16734C (positivo/pontual), #B02F45 (atraso/negativo) e #855300 (intermediário/atenção) segue o significado da página de logística, sem metas implícitas.

As coordenadas a seguir foram extraídas das camadas de conteúdo geradas pelos construtores aprovados (mesmo grid nos seis frames); X e Y medem a posição absoluta no canvas. A legibilidade, a consistência visual e a posição fixa dos gráficos foram confirmadas na apresentação do protótipo. Cada linha identifica um visual ou módulo funcional. Os campos de cada medida e os casos de verificação estão detalhados no [handoff](handoff.md#mapa-de-medidas-e-validação). Para módulos compostos, as coordenadas indicam o contêiner, com padding interno de 16 px e títulos alinhados. Posicionar os visuais nativos dentro desse contêiner, sem encobrir títulos ou rodapés.

### Elementos comuns às três páginas

| ID | Elemento | X | Y | L | A | Camada e configuração |
| --- | --- | ---: | ---: | ---: | ---: | --- |
| UI01 | Canvas | 0 | 0 | 1440 | 810 | Fundo #F5F4FA, camada 0 |
| UI02 | Sidebar compacta | 0 | 0 | 72 | 810 | Camada 4, forma violeta, três botões de página, item ativo #6C5DD1 |
| UI03 | Título | 96 | 24 | 650 | 38 | Camada 2, texto 32 px bold, #201D2B |
| UI04 | Subtítulo | 96 | 64 | 760 | 20 | Camada 2, 15 px regular, #6B677C |
| UI05 | Contexto histórico | 1016 | 32 | 400 | 18 | Camada 2, 13 px, alinhado à direita |
| UI06 | Período de compra | 96 | 92 | 278 | 40 | Camada 3, segmentação `dim_date.date_key`/rótulo mensal; seleção inicial histórico integral |
| UI07 | UF do cadastro | 390 | 92 | 180 | 40 | Camada 3, segmentação `dim_customer.customer_state`, seleção múltipla; todas inicialmente |
| UI08 | Abrir filtros | 586 | 92 | 128 | 40 | Camada 3, botão com ícone e bookmark |
| UI09 | Limpar filtros | 730 | 92 | 120 | 40 | Camada 3, botão de redefinição do recorte inicial; estado indisponível quando sem seleção adicional |
| UI10 | Contexto de filtros | 1026 | 104 | 390 | 18 | Camada 2, texto 12 px; particularidade da página |
| UI11 | Camada de fechamento do menu | 232 | 0 | 1208 | 810 | Camada 5, botão com fill #201D2B a 10%, somente menu aberto |
| UI12 | Menu expandido | 0 | 0 | 232 | 810 | Camada 6, forma + botões de página e recolhimento |
| UI13 | Fechamento do painel de filtros | 0 | 0 | 1440 | 810 | Camada 7, botão de fechamento externo a 10% |
| UI14 | Painel de filtros | 1016 | 24 | 400 | 762 | Camada 8, superfície com controles e fechamento acima; estados em [Protótipo](prototype.md) |

Na sidebar, usar margens verticais 24, horizontais 12/16 (compacta/expandida), cabeçalho 96/64, rodapé 48/44, itens 48/200 × 44 e espaçamento 8. Ícone de 24 e toggle 32. O título das páginas permanece fixo na camada de conteúdo.

### Visuais analíticos

Convenções de estilo e interação válidas para as três tabelas:

- K: cartão branco, rótulo 13/18, valor 32/38, contexto 13/18, badge de ícone 32 × 32 no canto superior direito. K★ usa gradiente violeta e texto branco. K+ e K− usam fundo branco, badge e valor semânticos.
- G: contêiner branco, título 18/24, subtítulo 13/18, eixo/nota 12/18, valores 13/18; linhas de grade #E7E4EF e escala iniciada em zero quando há barras ou colunas. Comparações auxiliares 20/26 e destaque 32/38.
- D: segmentações de compra e UF recalculam a métrica. F: comparação fixa, sem interação das segmentações. I: contexto de itens, permite categoria/vendedor apenas em visuais locais explicitamente compatíveis. Em toda página os gráficos começam sem realces cruzados; habilitar somente as interações autorizadas na matriz do [handoff](handoff.md).
- Sem dados: quantidade zero se universo sem registros, valores e razões sem observações ou sem denominador exibem traço e mensagem. Gráficos mantêm lacunas e texto de ausência. Estado de comparação indisponível quando a base for nula/zero ou não comparável.

#### Visão Executiva

| ID | Visual (finalidade) | X | Y | L | A | Tipo/estilo, contratos, campos e formatação | Contexto, ordenação e tooltip |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| VE01 | Valor vendido (escala comercial) | 96 | 148 | 318 | 128 | Cartão K★, C04, soma `fct_order_items.price`, R$ mi, 2 decimais | D; entregues, valor exato e população no tooltip |
| VE02 | Pedidos realizados (volume) | 430 | 148 | 318 | 128 | Cartão K, C01, `fct_orders.order_id`, inteiro | D; todos os status, cobertura |
| VE03 | Pedidos entregues (volume entregue) | 764 | 148 | 318 | 128 | Cartão K, C02, `fct_orders.order_status`/ID, inteiro | D; delivered, C02/C01 em contexto se necessário |
| VE04 | Ticket médio (valor por pedido) | 1098 | 148 | 318 | 128 | Cartão K, C06 = C04 / pedidos com preço, R$ 2 decimais | D; quantidade de pedidos com preço |
| VE05 | Evolução mensal (tendência) | 96 | 292 | 875 | 248 | Colunas G, C10/C04, `dim_date.year_month_label`, R$ mil, violeta, faixa âmbar clara de baixa cobertura | D; ordem `year_month_key`, 26 meses; tooltip C01/C02/C04/C06, cobertura e C11 quando válido |
| VE06 | Crescimento e decomposição (variação) | 987 | 292 | 429 | 248 | Cartões + barra 100% G, C12/C04/C06, efeitos de volume e ticket, % com sinal, participação do efeito | F; jan–ago/2018 vs 2017, efeitos aritméticos, bases e referência; sem variação sem base |
| VE07 | Categorias por valor (concentração) | 96 | 556 | 652 | 230 | Barras G, C04/P10/P11, `dim_product.category_label_pt`, R$ com 2 decimais, violeta, escala própria | D/I; top 5 por valor decrescente, empate por rótulo; participação do universo integral, valor e pedidos distintos |
| VE08 | UFs por valor (concentração regional) | 764 | 556 | 652 | 230 | Barras G, C04/P12, `dim_customer.customer_state`, R$ com 2 decimais, violeta | D; top 5 por valor decrescente, empate UF; volume, ticket e valor no tooltip |

#### Produtos e Clientes

| ID | Visual (finalidade) | X | Y | L | A | Tipo/estilo, contratos, campos e formatação | Contexto, ordenação e tooltip |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| PC01 | Clientes únicos (alcance) | 96 | 148 | 318 | 128 | Cartão K★, P01, `dim_customer.customer_unique_id` por entregues, inteiro | D; identidades, janela |
| PC02 | Itens vendidos (volume) | 430 | 148 | 318 | 128 | Cartão K, C05, linhas de `fct_order_items` em pedidos delivered, inteiro | D/I; linhas, pedidos distintos |
| PC03 | Taxa de recorrência (recompra) | 764 | 148 | 318 | 128 | Cartão K, P04 = P03/P01, % 2 decimais | D; numerador, denominador, janela |
| PC04 | Valor de produtos por cliente | 1098 | 148 | 318 | 128 | Cartão K, P06, `price` agregado por identidade, R$ 2 decimais | D; identidades com valor conhecido |
| PC05 | Categorias por itens (volume e posição) | 96 | 292 | 875 | 248 | Barras G e coluna de posição, C05/C04/P09, categoria, itens inteiros e rank de valor | D/I; top 5 por itens, desempate por rótulo; tooltip valor, linhas, pedidos, posição e comparação de relógios |
| PC06 | Recorrência (composição) | 987 | 292 | 429 | 248 | Cartão e barra 100% G, P02–P05, `order_id` por identidade; % e contagens | D; uma compra e 2+, frequência média 4 decimais |
| PC07 | Concentração comercial (participação) | 96 | 556 | 652 | 230 | Cartões e barra segmentada G, P10/P11 e C04, 1–5/6–18/19–N; % 2 decimais | D; ordem decrescente de valor, empates por rótulo, universo completo |
| PC08 | Perfil por frequência (valor médio) | 764 | 556 | 652 | 230 | Barras G, P05/P06, grupos de 1, 2, 3 compras por identidade, R$ e clientes | D; ordem crescente de compras, escala zero; os demais grupos permanecem no universo |

#### Logística e Satisfação

| ID | Visual (finalidade) | X | Y | L | A | Tipo/estilo, contratos, campos e formatação | Contexto, ordenação e tooltip |
| --- | --- | ---: | ---: | ---: | ---: | --- | --- |
| LS01 | Prazo médio (duração) | 96 | 148 | 318 | 128 | Cartão K★, L01, diferença `delivery_date - purchase_date` em dias | D; E, elegíveis, mediana, P95 e excluídos |
| LS02 | Taxa de atraso (pontualidade) | 430 | 148 | 318 | 128 | Cartão K−, L04, diferença entrega–previsão positiva, % | D; E, 6.534/96.447, média de dias atrasados |
| LS03 | Nota média por avaliação (satisfação) | 764 | 148 | 318 | 128 | Cartão K, L11, `fct_order_reviews.review_score`, nota /5, 2 decimais | D; Rv todos os status, respostas, cobertura, notas 1–5 |
| LS04 | Entregas no prazo (pontualidade) | 1098 | 148 | 318 | 128 | Cartão K+, L03, diferença entrega–previsão ≤0, % | D; E, 89.913/96.447, antecipadas e no dia |
| LS05 | Avaliações negativas por atraso (associação) | 96 | 292 | 875 | 248 | Colunas G, L16/L12, faixa de dias vs previsão, % 0–100; verde e vermelho | D; E+Rv, 5 faixas exclusivas em ordem lógica, tooltip elegíveis, respostas e notas |
| LS06 | Pontualidade e satisfação (comparação) | 987 | 292 | 429 | 248 | Cartões/matriz G, L16/L11/L12/L09, razão e diferença p.p., notas médias e respostas | D; duas classes exclusivas, comparação observacional, nenhum denominador zero |
| LS07 | UFs prioritárias (investigação) | 96 | 556 | 652 | 230 | Matriz G, L04/L15/P12/C04, UF, taxa com barras de dados, atrasos, elegíveis e % valor | D; AL/MA/RJ/SP, taxa decrescente no recorte, ≥100 classificáveis para destaque, participação integral |
| LS08 | Distribuição dos prazos (variabilidade) | 764 | 556 | 652 | 230 | Colunas G, L17/L02, entrega–compra agrupada 0–7/8–14/15–21/22–29/30+, pedidos inteiros | D; E, ordem crescente, mediana e P95, tooltip total e cada faixa |

As cores de barras logísticas seguem a classe descrita (prazo pontual/atrasado, notas positivas/intermediárias/negativas), acompanhadas de rótulos. Em LS07 as barras de taxa compartilham a escala no contexto exibido. O recorte regional representa prioridades, e não um top 4 geral. Os tooltips do Power BI podem usar páginas auxiliares ocultas, sem aparecer no menu das três páginas analíticas. O editor permite criar páginas de tooltip com medidas no contexto do ponto. [Documentação de tooltips](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-tooltips)

### Camadas e bookmarks de interface

No painel Seleção, nomear cada objeto com seu ID. Manter um grupo `Conteúdo` com os 8 módulos e cabeçalho em cada página; `Navegação compacta`, `Navegação expandida`, `Fechamento menu`, `Painel filtros` e `Fechamento filtros` ficam acima. O fundo é camada 0, os fundos de cartões camada 1, os visuais e títulos camada 2 e os filtros de cabeçalho camada 3. As camadas superiores seguem UI02 e UI11–UI14. A área de fechamento é um botão habilitado, preenchido com transparência de 90%, acima de todos os gráficos cobertos e abaixo dos controles do menu/painel.

Criar um conjunto por página: **Menu fechado**, **Menu aberto**, **Filtros abertos**. Cada bookmark captura apenas os grupos de interface, com Display ativo, Data e Current page desativados e Selected visuals (selecionar os grupos, inclusive ocultos). **Menu fechado** mostra compacta; **Menu aberto** mostra expandida e área externa; **Filtros abertos** mostra compacta, painel e área externa dos filtros. Ações de expansão, recolhimento e fechamento alternam esses estados. Para reproduzir o cabeçalho e o painel, usar segmentações espelhadas de compra e UF sincronizadas pelos mesmos campos e grupos, sempre com a mesma seleção. Manter apenas uma representação interativa de cada campo visível no estado de painel aberto, sob a camada externa e acima dela no painel. A limpeza atua sobre os dois grupos sincronizados. As segmentações aplicam mudanças imediatamente; o botão Aplicar confirma e fecha o painel de interface. Testar que a seleção é consistente entre painel, cabeçalho e páginas. Usar ação de navegação de página ou bookmark de destino com Current page ativo, Data desativado, Display ativo apenas para a interface de destino fechada; validar que sempre abre a sidebar compacta. Se a ação simples de página conservar o último menu aberto, utilizar o bookmark de destino. A página ativa recebe fundo e peso aprovados por configuração do navegador ou botão.

Criar um bookmark de limpeza separado com Data ativo e seleção restrita às segmentações de compra e UF, salvando o histórico integral e todas as UFs. Sem Data nos bookmarks de interface, abrir e fechar controles preserva o contexto. Não aplicar filtros de categoria, vendedor ou status globalmente. Definir **Editar interações** por visual, inclusive as segmentações sobre VE06, e testar as seleções múltiplas. [Bookmarks](https://learn.microsoft.com/pt-br/power-bi/create-reports/desktop-bookmarks) · [Interações](https://learn.microsoft.com/pt-br/power-bi/create-reports/service-reports-visual-interactions)

O tema e as especificações constituem o handoff de design. A importação, os controles de visibilidade, as medidas e as interações reais no Power BI serão verificados durante a implementação funcional.
