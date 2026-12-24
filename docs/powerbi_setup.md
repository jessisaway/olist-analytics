# Configuração local do Power BI

O projeto foi aberto no Power BI Desktop **2.161.851.0 x64**, instalado pela Microsoft Store. O executável fica em `<ProgramFiles>\WindowsApps\Microsoft.MicrosoftPowerBIDesktop_2.161.851.0_x64__8wekyb3d8bbwe\bin\PBIDesktop.exe`. A versão apresenta a Exibição de consultas DAX e abre o projeto PBIP 1.0 com referência relativa ao modelo. O relatório usa a referência PBIR 4.0, definição de relatório 3.5.0 e página 2.2.0. O modelo usa `definition.pbism` 4.2 e TMDL com nível de compatibilidade 1606. [Projetos Power BI Desktop](https://learn.microsoft.com/power-bi/developer/projects/projects-overview)

O MCP oficial da Microsoft v1.0.2, registrado como `powerbi-authoring-local`, disponibilizou 21 ferramentas com `--start --readonly`. O MCP descobriu o Desktop, conectou ao motor local e executou as consultas DAX. A autoria foi realizada em arquivos TMDL, PBIR e Power Query M. [MCP oficial da Microsoft](https://github.com/microsoft/powerbi-modeling-mcp)

## Origem dos dados

O projeto versionado define `PastaModelo` com o valor de referência `CONFIGURE_PASTA_MODELO`. O Power Query lê cada Parquet com `Parquet.Document(File.Contents(...))` e aplica tipos explícitos em `pt-BR`. O parâmetro aponta para a pasta que contém os oito Parquets. O script `python powerbi/preparar_local.py` copia as definições para `.tools/`, valida a presença dos arquivos e configura o caminho na cópia.

Uma origem também pode ser atualizada na cópia local em **Página Inicial → Transformar dados → Editar parâmetros**, selecionando `PastaModelo`. Em seguida, aplique a alteração e atualize o modelo. Mantenha o PBIP com origem configurada e o cache em `.tools/`. [Guia de execução](../powerbi/README.md) · [Pasta do modelo semântico](https://learn.microsoft.com/power-bi/developer/projects/projects-dataset)

## Tema e recursos

O Desktop confirmou a importação de `docs/figma/olist_theme.json` e exibiu **Olist Analytics** como tema atual. A definição PBIR incorpora a paleta, a tipografia Inter e os estilos do handoff.

No piloto local, `fundo-kpi.svg` e `nav-executiva.svg` foram incorporados como recursos do relatório e renderizaram juntos no canvas mesmo após salvar e reabrir o PBIP. Para reproduzir a composição, use **Inserir → Imagem**. No painel de formatação, abra **Estilo → Imagem → Carregar imagem** e sobreponha o ícone branco ao gradiente violeta. [Visual de imagem do Power BI](https://learn.microsoft.com/power-bi/visuals/power-bi-visualization-image-visual)

O Windows reconheceu a Inter 4.1 instalada no perfil local. Na versão 2.161.851.0 do Power BI Desktop, as caixas configuradas como Inter, Inter Regular e Inter Medium renderizaram com uma fonte substituta serifada após a reabertura. A caixa em Segoe UI exibiu a mesma frase e o mesmo valor em uma fonte sem serifa. Segoe UI é a alternativa técnica verificada para esse ambiente. O tema versionado mantém Inter como referência visual. [Inter 4.1](https://github.com/rsms/inter/releases/tag/v4.1) · [Orientação da Microsoft sobre fontes personalizadas](https://learn.microsoft.com/power-bi/visuals/power-bi-visualization-troubleshoot#custom-fonts)
