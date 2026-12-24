# Configuração local do Power BI

O projeto foi aberto no Power BI Desktop **2.161.851.0 x64**, instalado pela Microsoft Store. O executável fica em `<ProgramFiles>\WindowsApps\Microsoft.MicrosoftPowerBIDesktop_2.161.851.0_x64__8wekyb3d8bbwe\bin\PBIDesktop.exe`. A versão apresenta a Exibição de consultas DAX e abre o projeto PBIP 1.0 com referência relativa ao modelo. O relatório usa a referência PBIR 4.0, definição de relatório 3.5.0 e página 2.2.0. O modelo usa `definition.pbism` 4.2 e TMDL com nível de compatibilidade 1606. [Projetos Power BI Desktop](https://learn.microsoft.com/power-bi/developer/projects/projects-overview)

O MCP oficial da Microsoft v1.0.2, registrado como `powerbi-authoring-local`, disponibilizou 21 ferramentas com `--start --readonly`. O MCP descobriu o Desktop, conectou ao motor local e executou as consultas DAX. A autoria foi realizada em arquivos TMDL, PBIR e Power Query M. [MCP oficial da Microsoft](https://github.com/microsoft/powerbi-modeling-mcp)

## Origem dos dados

O projeto versionado define `PastaModelo` com o valor de referência `CONFIGURE_PASTA_MODELO`. O Power Query lê cada Parquet com `Parquet.Document(File.Contents(...))` e aplica tipos explícitos em `pt-BR`. O parâmetro aponta para a pasta que contém os oito Parquets. O script `python powerbi/preparar_local.py` copia as definições para `.tools/`, valida a presença dos arquivos e configura o caminho na cópia.

Uma origem também pode ser atualizada na cópia local em **Página Inicial → Transformar dados → Editar parâmetros**, selecionando `PastaModelo`. Em seguida, aplique a alteração e atualize o modelo. Mantenha o PBIP com origem configurada e o cache em `.tools/`. [Guia de execução](../powerbi/README.md) · [Pasta do modelo semântico](https://learn.microsoft.com/power-bi/developer/projects/projects-dataset)

## Tema e recursos

O Desktop confirmou a importação de `docs/figma/olist_theme.json` e exibiu **Olist Analytics** como tema atual. A definição PBIR inclui o tema com a paleta, a tipografia Inter e os estilos do handoff. A fonte Inter não estava registrada no Windows de validação. Segoe UI estava disponível como alternativa local e o tema versionado preserva Inter.

O acervo decorativo permanece em `docs/figma/assets/`. Para conferir os recursos no canvas, use uma cópia local separada. Insira uma imagem pelo menu **Inserir → Imagem** e configure a origem na formatação do visual. Teste `nav-executiva.svg` e `fundo-kpi.svg` em dois visuais. Para conferir a fonte, insira também uma caixa de texto, selecione Inter se estiver disponível e compare com Segoe UI. Essa conferência visual permanece pendente. [Tema e recursos](figma/handoff.md)
