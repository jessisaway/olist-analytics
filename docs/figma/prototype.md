# Protótipo navegável do Olist Analytics

O arquivo [Olist Analytics — Dashboard UI Design](https://www.figma.com/design/in9duTugQkJkSduHMgbB4y/Olist-Analytics-Dashboard-UI-Design) conserva as três páginas do plano Starter. O comando 06 do plugin clássico local acrescenta as interações e o painel de filtros na página Dashboard.

| Página Figma | Conteúdo |
| --- | --- |
| 01 — Referências | Referências manuais |
| 02 — Design System | Biblioteca aprovada, estilos, ícones e estados |
| 03 — Dashboard | Wireframes, três telas compactas, três estados expandidos, exemplos de tooltip e seção complementar Protótipo · painel de filtros |

## Navegação

| Origem | Ação | Destino |
| --- | --- | --- |
| Sidebar compacta de cada tela | Expandir | Estado expandido daquela tela |
| Sidebar compacta | Selecionar outra página | Estado compacto da página selecionada |
| Sidebar expandida | Selecionar qualquer página | Estado compacto da página selecionada, inclusive a atual |
| Sidebar expandida | Recolher ou clicar na área externa | Estado compacto da mesma página |
| Cabeçalho compacto | Filtros | Overlay compartilhado |
| Overlay de filtros | Fechar, Aplicar ou clicar fora do painel | Fechar overlay e retornar à tela compacta |
| Tooltip de exemplo | Clicar sobre o próprio tooltip | Fechar overlay |

O item ativo no menu compacto permanece selecionado. Cada estado expandido utiliza uma instância do master de conteúdo, com a mesma posição x=96, y=24 e área 1320 × 762. Uma camada de fechamento de 1208 × 810 px cobre os visuais de x=232 em diante, com 10% de opacidade. O menu de 232 px aparece acima dessa camada. As conexões usam transição instantânea para manter a interação breve.

O plugin local usa a API clássica `setReactionsAsync` para configurar cliques. Áreas transparentes no frame, dimensionadas pelas posições dos controles existentes, permitem conectar os itens sem editar internamente as instâncias. O programa reutiliza os IDs persistentes das seis telas, verifica os masters, dimensões, ordem de camadas e fotografia, e conserva outros gatilhos. Conflitos com cliques manuais ou campos vinculados interrompem a alteração e preservam a configuração anterior. As camadas de clique possuem chaves próprias, permitindo reexecução sem duplicações. A seção do painel é única.

A alternativa de overlay nativo para a sidebar foi avaliada. A API clássica expõe as propriedades de posição, fundo e interação externa do overlay apenas para leitura. Por isso, são reutilizados os dois estados desktop já aprovados. São frames de apresentação com um master de conteúdo compartilhado. No Power BI, a mesma aparência será reproduzida por visibilidade de grupos e bookmarks, sobre uma única camada de gráficos.

## Filtros

A lateral direita de 400 × 762 px fica em x=1016, y=24 sobre um overlay de 1440 × 810 px. A superfície branca, o escurecimento de 10% e o botão de fechamento cobrem toda a interação com o conteúdo subjacente. O painel reúne o período aplicado de set/2016–out/2018, UF padrão com todas as UFs, indicação da incompatibilidade de categoria, vendedor e status como filtros globais, contexto do comparativo fixo e botão de limpeza desabilitado no recorte inicial. Aplicar e fechar encerram a demonstração. Os seletores são exemplos visuais, e nenhum valor dos gráficos é recalculado.

As futuras segmentações devem seguir a [matriz analítica](../dashboard_requirements.md#compatibilidade-dos-filtros) e o [handoff](handoff.md).

## Tooltips representativos

| Tela | Ponto de acesso configurado | Conteúdo histórico |
| --- | --- | --- |
| Visão Executiva | Coluna de nov/2017, maior valor mensal | R$ 987.765,37, 7.289 entregues e ticket R$ 135,51 |
| Produtos e Clientes | Barra líder de itens, Cama, mesa e banho | Quantidade de itens, pedidos distintos e posição em valor |
| Logística e Satisfação | Coluna 8–14 dias, cartão de nota e cartão de prazo | 80,03% negativas, 1.478 classificáveis, 1.452 respostas, notas gerais e critérios de entrega |

Os tooltips existentes são abertos como overlays por clique, com retorno ao clicar no tooltip. No relatório funcional, as informações serão vinculadas ao ponto ou contexto via tooltip nativo ou página de tooltip. O tooltip de evolução deve também incluir cobertura, C01/C02, C04/C06 e indicação de comparação indisponível. Crescimento utiliza o comparativo fixo, efeitos de volume e ticket e suas bases. Os dados de concentração devem apresentar o denominador integral e a posição; recorrência e perfil mostram clientes elegíveis, frequência e valor por identidade. A distribuição logística mantém pedidos e respostas como unidades distintas. Os detalhes de cada módulo estão em [Visão Executiva](visao_executiva.md), [Produtos e Clientes](produtos_clientes.md) e [Logística e Satisfação](logistica_satisfacao.md).

## Configuração no editor e apresentação

1. Gere a cópia local com `python tools/figma-plugin/prepare_executive_data.py` no ambiente do projeto.
2. No Figma Desktop, abra o arquivo existente, importe novamente `.tools/figma-dashboard/manifest.json` e execute **06 · Configurar protótipo navegável**. O comando valida as três telas e seleciona a Visão Executiva compacta.
3. Com esse frame selecionado, abra a aba **Prototype**. Em **Flow starting point**, adicione um ponto inicial nomeado **Olist Analytics**. Se já existir um fluxo com esse início, reutilize-o. O plugin apenas lê os pontos de início.
4. Se desejar fechar as amostras pelo clique externo, selecione a conexão de cada tooltip na aba Prototype e marque **Close when clicking outside**. Mantenha a ação **Open overlay** e transição **Instant**. A posição **Center** é adequada ao exemplo. No overlay de filtros de tamanho integral, mantenha o centro e use a camada externa de fechamento existente.
5. Selecione a Visão Executiva compacta ou o fluxo criado e pressione **Present / Apresentar**. Retorne ao editor para reexecutar o comando; o plug-in deve informar zero novos objetos e zero recursos atualizados.

Caso o editor não aceite uma conexão, selecione o controle correspondente na aba Prototype, adicione **On click** e escolha **Navigate to** ou **Open overlay**, com o destino da tabela de navegação e transição **Instant**. O retorno de overlays usa **Close overlay**. Preserve os frames, os componentes e as conexões já válidas.

Em caso de aviso de conflito, inspecione apenas a conexão ou camada indicada. Preserve as interações manuais pertinentes e revise o conflito antes de tentar novamente. A API clássica não permite configurar por código o ponto inicial, a posição ou a opção externa do overlay. A configuração manual é suficiente para essas propriedades. [API de reações](https://developers.figma.com/docs/plugins/api/properties/nodes-reactions/) · [Pontos iniciais](https://developers.figma.com/docs/plugins/api/properties/PageNode-flowstartingpoints/) · [Propriedades de overlay](https://developers.figma.com/docs/plugins/api/node-properties/)

## Checklist de conferência no Figma Desktop

- [ ] Três páginas existentes e seis frames de alta fidelidade com 1440 × 810 px, preservados.
- [ ] Visão Executiva compacta como início, ícones e página ativa corretos.
- [ ] Cada menu expande, recolhe e fecha ao clicar fora. Selecionar qualquer outra tela abre seu estado compacto.
- [ ] O conteúdo coberto não recebe cliques; nenhuma posição de gráfico muda.
- [ ] Filtros abre nas três telas; Fechar, Aplicar e clique externo retornam à origem, sem alteração dos números.
- [ ] Os três exemplos de tooltip abrem pelos pontos indicados e fecham ao clicar no tooltip.
- [ ] Sem truncamentos, alterações indevidas na biblioteca ou duplicação após repetir o comando.

## Validação manual aprovada

A validação no modo **Apresentar** do Figma Desktop confirmou a expansão e o recolhimento da sidebar, o fechamento externo do menu, a navegação entre as três telas e o destaque da página selecionada. O painel de filtros abriu e fechou corretamente, incluindo os botões de aplicação e fechamento. Os tooltips representativos funcionaram, os gráficos mantiveram suas posições e as telas permaneceram legíveis e consistentes.

A demonstração foi aprovada com filtros ilustrativos e valores históricos fixos. A reexecução do comando 06 no Figma Desktop foi confirmada sem recriar elementos. Em separado, os testes JavaScript com API simulada verificaram que a reexecução com a mesma estrutura registra zero objetos criados e zero recursos atualizados, preservando os identificadores, componentes e conexões.

[Arquivo aprovado no Figma](https://www.figma.com/design/in9duTugQkJkSduHMgbB4y/Olist-Analytics-Dashboard-UI-Design) · [Handoff para Power BI](handoff.md)
