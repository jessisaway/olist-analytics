# Projeto Power BI

O projeto contém o relatório PBIR de 1440 × 810 px, o tema Olist e o modelo semântico em modo Import. A página inicial serve de base para o relatório.

1. Gere os oito Parquets seguindo o [README do projeto](../README.md#6-como-configurar-e-executar).
2. Na raiz do repositório, execute `python powerbi/preparar_local.py`. Use `--origem "C:\caminho\para\model"` se os Parquets estiverem em outra pasta. Se a cópia padrão já existir, informe `--nome powerbi-local-novo` para criar outra.
3. Abra `.tools/powerbi-local/Olist Analytics.pbip` no Power BI Desktop e use **Página Inicial → Atualizar** ou **Atualizar agora**. Salve essa cópia para conservar o cache local.
4. Execute as consultas da pasta [validacao](validacao/) na **Exibição de consultas DAX** ou via MCP conectado à instância local. [Medidas de negócio](../docs/powerbi_dax_measures.md) · [Reconciliação dos 41 contratos](../reports/powerbi_dax_validation.md)

O PBIP versionado fica em [Olist Analytics.pbip](Olist%20Analytics.pbip). Faça as atualizações de dados e salve as configurações do Desktop na cópia em `.tools/`. [Configuração](../docs/powerbi_setup.md) · [Modelo semântico](../docs/powerbi_semantic_model.md) · [Resultados da validação](../reports/powerbi_model_validation.md)
