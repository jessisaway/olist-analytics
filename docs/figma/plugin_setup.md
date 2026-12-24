# Preparação e validação do plugin Figma

O plugin clássico local foi desenvolvido para Figma Desktop com JavaScript puro. Não requer publicação, instalação de dependências, serviços externos ou credenciais. O arquivo utiliza o limite de três páginas do plano Starter, estilos locais, uma coleção com um modo quando disponível e componentes locais.

## Importar

1. Abra o Figma Desktop e entre na conta com acesso de edição ao arquivo de design.
2. Crie ou abra um arquivo Figma Design com o nome exato **Olist Analytics — Dashboard UI Design**.
3. Acesse o menu **Plugins → Development → Import plugin from manifest…** (em algumas versões, pelo menu de contexto do canvas ou pelo menu principal).
4. Selecione `tools/figma-plugin/manifest.json` na raiz deste repositório.
5. Se o editor exigir um identificador de desenvolvimento atribuído pelo Figma, use **Plugins → Development → New Plugin…**, escolha um plugin Figma Design, localize o `id` no manifesto gerado pelo editor e substitua apenas o campo `id` no manifesto deste plugin. O ID identifica o plugin, preservando os demais campos e o acesso à rede desabilitado. É possível usar uma cópia local dos dois arquivos para essa configuração.

O nome do arquivo é verificado antes de criar elementos. Páginas com os três nomes esperados serão reutilizadas; páginas sem conteúdo poderão ser renomeadas automaticamente. Páginas desconhecidas que contenham elementos exigem identificação manual, e a presença de uma quarta página interrompe a execução para evitar perda de conteúdo.

## Executar a validação

1. Com o arquivo aberto no editor, acesse **Plugins → Development → Olist Analytics — Design System → 01 · Validar elementos nativos**.
2. Aguarde a mensagem de conclusão do plugin.
3. Confirme a presença de exatamente três páginas: `01 — Referências`, `02 — Design System` e `03 — Dashboard`.
4. Na página de design system, localize **Validação · elementos nativos**. A seção deve conter um conjunto de duas variantes de botão, um frame com Auto Layout, textos editáveis, uma instância e um estilo local de cor.
5. Selecione a instância para conferir a possibilidade de alternar seu estado e editar texto. Confira também o estilo local `Olist Analytics/Cor/teste`.
6. Execute o mesmo comando novamente. A mensagem deve indicar zero novos objetos em uma segunda execução sem mudanças estruturais. Verifique que o conteúdo manual e a seção de validação permanecem únicos.

Registre a mensagem de conclusão e uma captura da seção com as camadas ou forneça o link de visualização do arquivo. A execução real e a inspeção visual são necessárias para confirmar a compatibilidade do ambiente.

## Gerar a biblioteca

Após a validação do teste, use **02 · Gerar ou completar Design System** dentro do mesmo arquivo. O plugin organiza os dez grupos de componentes em seções, reutiliza recursos existentes e mantém a página Dashboard disponível. A seção de validação pode permanecer ou ser removida manualmente quando a conferência terminar.

## Atualizar a navegação existente

Com o plugin já importado, abra o arquivo de design no Figma Desktop e execute novamente **02 · Gerar ou completar Design System**. Em uma biblioteca completa com a navegação original, espera-se a criação de um estilo de texto local dedicado à navegação ativa e a atualização de 26 variantes existentes, sem criação de novos componentes. A próxima execução deve reportar zero novos objetos e zero recursos atualizados.

Confira a seção **06 · Navegação**, incluindo as duas versões de sidebar, os estados dos itens e o controle integrado ao cabeçalho. Se houver um aviso de ajuste manual preservado, o componente indicado precisa de revisão pontual antes de ser atualizado. O plugin conserva sua identidade, e a biblioteca pode continuar a ser utilizada. A execução local do refinamento e a inspeção visual são necessárias para validar o resultado real.

## Gerar ou atualizar a Visão Executiva

Com o modelo dimensional disponível localmente, execute na raiz do repositório:

```sh
python tools/figma-plugin/prepare_executive_data.py
```

Use o mesmo ambiente Python do projeto, com Pandas, DuckDB e PyArrow disponíveis. A preparação executa as consultas aprovadas em memória, verifica as reconciliações e empacota as fotografias agregadas em `.tools/figma-dashboard/code.js` e `.tools/figma-dashboard/manifest.json`. Esses arquivos são locais e ignorados pelo Git. A cópia mantém o mesmo ID de desenvolvimento e os seis comandos do plugin, com rede desabilitada.

1. No Figma Desktop, abra o arquivo **Olist Analytics — Dashboard UI Design**.
2. Importe `.tools/figma-dashboard/manifest.json` pelo menu **Plugins → Development → Import plugin from manifest…**. Caso o editor mantenha o registro anterior, selecione novamente o manifesto gerado para atualizar o caminho do plugin.
3. Execute **03 · Gerar ou atualizar Visão Executiva**. Caso a navegação aprovada ainda não tenha sido atualizada, execute o comando 02 uma vez.
4. Na página **03 — Dashboard**, confira o wireframe, o estado compacto padrão de 1440 × 810 px, o estado expandido em sobreposição e a amostra de tooltip. A atualização reutiliza o master de conteúdo, os componentes KPI e as instâncias existentes.
5. Execute o comando 03 novamente. Com a fotografia e os componentes existentes, devem ser informados zero novos objetos e zero recursos atualizados.

Para aplicar o refinamento visual à biblioteca e à tela existentes, execute novamente o preparador Python, importe a cópia local atualizada se necessário e execute o comando 03. A revisão é registrada nos metadados `exec_visual_revision`, `kpi_visual_revision` e `grid_visual_revision`. O master de conteúdo passa ao menu compacto padrão, e a instância existente representa o menu expandido. A migração acrescenta apenas os fundos de ícones e as camadas de apresentação necessárias, preservando os IDs das telas, os componentes e a fotografia. Divergência de layout gerenciado é sinalizada e a migração é revertida para preservar ajustes manuais.

Ao atualizar os dados, execute novamente o preparador Python e o comando 03 no mesmo arquivo Figma. A preparação falha se os resultados não conciliarem. A atualização preserva os identificadores e somente reaplica os campos agregados quando a fotografia muda e os campos mantêm os valores registrados anteriormente. Divergência manual interrompe a atualização para evitar a mistura de fotografias. A geração não cria novas páginas nem recria os componentes aprovados.

[Wireframe e coordenadas](wireframes.md) · [Resultados e limitações](visao_executiva.md) · [Especificação Power BI](powerbi_ui_spec.md)

## Gerar ou atualizar Produtos e Clientes

Execute o mesmo preparador local `python tools/figma-plugin/prepare_executive_data.py` para empacotar as três fotografias agregadas. Importe novamente `.tools/figma-dashboard/manifest.json` no Figma Desktop para carregar o novo comando. Mantenha o arquivo de design existente e a Visão Executiva aprovada.

1. Execute **04 · Gerar ou atualizar Produtos e Clientes**.
2. Na página **03 — Dashboard**, confira a seção **Produtos e Clientes**, abaixo das seções existentes, com wireframe, estado compacto padrão, estado expandido por sobreposição e exemplo de tooltip.
3. Confira os quatro cartões, o ranking de itens, recorrência, concentração e perfil de compra. A página Produtos e Clientes deve aparecer selecionada no menu.
4. Execute novamente o comando 04. Com a mesma fotografia, devem ser reportados zero novos objetos e zero recursos atualizados.

O comando 04 usa estilos e componentes refinados existentes e mantém os frames da Visão Executiva. A fotografia utiliza o mesmo mecanismo de atualização conservadora dos campos agregados. Se o plugin sinalizar um recurso refinado ausente, revise a preparação do design system e da Visão Executiva antes de continuar.

[Resultados e limitações](produtos_clientes.md) · [Wireframe e coordenadas](wireframes.md)


## Gerar ou atualizar Logística e Satisfação

Execute na raiz do projeto `python tools/figma-plugin/prepare_executive_data.py` com o modelo local disponível e importe novamente `.tools/figma-dashboard/manifest.json` no Figma Desktop.

1. Abra o arquivo existente com as duas telas aprovadas e execute **05 · Gerar ou atualizar Logística e Satisfação**.
2. Confira a nova seção na página **03 — Dashboard**, incluindo wireframe, estado compacto, estado expandido e área de tooltips.
3. Verifique os quatro KPIs, as cinco faixas de atraso, os recortes de UF, as faixas de prazo e a distribuição de notas. Confira a seleção correta da página e os tokens de cor semânticos.
4. Execute novamente o comando 05. Com a mesma fotografia, espere zero novos objetos e zero recursos atualizados. As seções anteriores devem permanecer intactas.

A atualização utiliza a mesma estratégia conservadora de metadados das outras telas. Uma fotografia divergente exige que os campos vinculados mantenham os valores anteriormente aplicados. [Resultados e critérios](logistica_satisfacao.md) · [Coordenadas](wireframes.md)


## Configurar o protótipo navegável

Prepare a cópia local com `python tools/figma-plugin/prepare_executive_data.py` e importe novamente `.tools/figma-dashboard/manifest.json`. No arquivo com as três telas aprovadas, execute **06 · Configurar protótipo navegável**. O comando valida IDs, dimensões, masters e fotografias antes de conectar os estados, acrescenta a seção complementar de filtros e seleciona a Visão Executiva compacta.

Na aba Prototype, defina a Visão Executiva selecionada como ponto inicial do fluxo. Abra **Present / Apresentar** para conferir a navegação, os filtros demonstrativos e os tooltips. Os pontos iniciais e as propriedades de overlay são somente de leitura na API clássica. As instruções específicas, a estratégia de recuperação de conflitos e o checklist estão em [Protótipo navegável](prototype.md). Reexecute o comando 06 com as mesmas telas. Espera-se zero objetos criados e zero recursos atualizados. A validação manual do fluxo e a reexecução sem recriação de elementos foram confirmadas no Figma Desktop.

## Estratégia de reexecução e atualização

O plugin identifica os elementos gerados por uma chave estável em metadados compartilhados do documento (`olistanalyticsui/stable_id`). Utiliza esses metadados para seções, frames de amostra, conjuntos, variantes, estilos e variáveis. A identificação independe dos nomes de camada e do ID de desenvolvimento do manifesto.

- Elementos gerados com a chave e tipo esperados são reutilizados. Textos, nomes, posições, componentes e propriedades ajustadas manualmente são preservados.
- Componentes ou variantes ausentes são gerados com as definições atuais. Novas amostras são colocadas após o conteúdo existente; a ampliação que colidir com outra seção ou conjunto interrompe o processo.
- Alterações de definição de estilo ou variável são aplicadas somente quando o recurso mantém o valor registrado na última aplicação. Se houve edição manual, ela é preservada e uma divergência pode ser informada na mensagem.
- Recursos e nós manuais sem identificador são mantidos. Cópias com identificadores repetidos ou elementos gerados movidos para local incompatível exigem resolução manual antes da atualização.
- Uma falha tenta restaurar nomes e ordem das páginas e valores alterados, removendo apenas os objetos criados pela execução corrente. O Figma também oferece seu histórico de desfazer.

O modo de atualização é conservador. Mudanças em construtores exigem revisão deliberada do master ou uma atualização específica. Para a navegação, a revisão visual é registrada no metadado `nav_visual_revision` e aplicada uma vez aos 26 componentes cujas propriedades correspondam à estrutura anterior. A operação altera somente as propriedades de navegação envolvidas no refinamento e move a instância existente do controle para o cabeçalho. O texto anterior do controle de recolhimento é ocultado, preservando sua camada. Divergências nas propriedades gerenciadas são sinalizadas e preservadas. Os IDs estáveis, variantes, instâncias, nomes e demais elementos existentes continuam disponíveis. Recursos vinculados a estilos ou variáveis acompanham as mudanças nesses recursos.

## Limitações e validação

O MCP conectado permite consulta conforme as permissões da conta, mas a escrita no canvas não foi disponibilizada para a sessão Starter. A alternativa é a execução local do plugin com acesso de edição ao arquivo. O plugin verifica o editor, modo, nome, páginas e fontes antes de gerar. Se o acesso a variáveis locais falhar, utiliza estilos locais.

Os testes automatizados do plugin usam uma simulação da API para verificar fluxos, idempotência, preservação e recuperação de erros. O manifesto foi importado no Figma Desktop e ambos os comandos foram executados com sucesso no plano Starter. A inspeção por MCP confirmou três páginas, uma seção de teste com variantes e instância, dez seções de design system, 101 componentes mestres, estilos locais, variáveis e fonte Inter. A segunda execução do gerador reportou zero novos objetos, conforme confirmado pela usuária. A inspeção posterior encontrou as mesmas seções e os identificadores dos componentes de referência.

Documentação oficial: [Manifesto](https://developers.figma.com/docs/plugins/manifest/) · [Plugin clássico de desenvolvimento](https://help.figma.com/hc/en-us/articles/360042786733-Create-a-classic-plugin-for-development) · [Páginas do Figma](https://help.figma.com/hc/en-us/articles/360038511293-Create-and-manage-pages) · [Variáveis](https://developers.figma.com/docs/plugins/working-with-variables/) · [Metadados compartilhados](https://developers.figma.com/docs/plugins/api/properties/nodes-setsharedplugindata/).
