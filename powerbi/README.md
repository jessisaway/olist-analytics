# Projeto Power BI

O projeto contém o relatório PBIR de 1440 × 810 px, o tema Olist e o modelo semântico em modo Import. A página inicial é a Visão Executiva.

1. Gere os oito Parquets seguindo o [README do projeto](../README.md#6-como-configurar-e-executar).
2. Na raiz do repositório, execute `python powerbi/preparar_local.py`. Use `--origem "C:\caminho\para\model"` se os Parquets estiverem em outra pasta. Se a cópia padrão já existir, informe `--nome powerbi-local-novo` para criar outra.
3. Abra `.tools/powerbi-local/Olist Analytics.pbip` no Power BI Desktop e use **Página Inicial → Atualizar** ou **Atualizar agora**. Salve essa cópia para conservar o cache local.
4. Execute as consultas da pasta [validacao](validacao/) na **Exibição de consultas DAX** ou via MCP conectado à instância local. [Medidas de negócio](../docs/powerbi_dax_measures.md) · [Reconciliação dos 41 contratos](../reports/powerbi_dax_validation.md)

O PBIP versionado fica em [Olist Analytics.pbip](Olist%20Analytics.pbip). Faça as atualizações de dados e salve as configurações do Desktop na cópia em `.tools/`. [Configuração](../docs/powerbi_setup.md) · [Modelo semântico](../docs/powerbi_semantic_model.md) · [Resultados da validação](../reports/powerbi_model_validation.md)

## Visão Executiva

O relatório abre na Visão Executiva, com quatro cartões, evolução mensal, crescimento e decomposição, ranking de categorias e ranking de UFs. Os visuais usam as medidas DAX do modelo e as segmentações nativas para mês de compra e UF. O comparativo de janeiro a agosto de 2018 e 2017 mantém a janela histórica fixa.

O Power BI usa Segoe UI. A baixa cobertura aparece nas colunas em âmbar e os meses sem valor ficam como lacunas. Os rankings conservam os rótulos da origem. A sidebar compacta e os botões de expansão, filtros e limpeza já estão no layout. Ações de navegação, bookmarks e tooltips personalizados ficam para a integração das páginas. Use a limpeza nativa da própria segmentação para restaurar o recorte.

No Desktop, a página apresentou R$ 13.221.498,11 em produtos entregues, 99.441 pedidos realizados, 96.478 entregues, ticket médio de R$ 137,04 e crescimento de 141,13%. As consultas DAX de novembro de 2017 e SP coincidiram com as referências SQL e mantiveram o crescimento da janela fixa. [Handoff visual](../docs/figma/visao_executiva.md)

Para regenerar as definições com os mesmos identificadores, execute `python powerbi/gerar_visao_executiva.py` na raiz. O gerador usa as medidas versionadas e os recursos decorativos de `docs/figma/`.
