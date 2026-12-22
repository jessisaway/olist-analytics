# Testes automatizados

## Testes implementados

`CheckRawFilesTest.test_reports_missing_csvs` verifica o comportamento da checagem de presença quando nenhum dos nove CSVs está disponível. O teste simula a ausência dos arquivos e usa apenas a biblioteca padrão do Python. [Código do teste](test_check_raw_files.py)

O resultado esperado é que a função `main()` da checagem retorne `1` e exiba `[AUSENTE]` para cada CSV esperado.

`ModelBuildTest` usa a amostra original para conferir tipos, chaves, vínculos e linhas preservadas pelo fluxo. Compara valores até o centavo, reproduz a multiplicação em uma junção direta e comprova a conciliação ao agregar cada fato por pedido. Também testa a rejeição de chaves e referências inválidas, a igualdade dos hashes após reprocessar e a preservação da última saída quando uma entrada está indisponível. [Código dos testes de modelagem](test_build_model.py)

`ModelValidationTest` usa pequenas tabelas em memória para verificar os formatos numéricos aceitos, a rejeição de valores monetários fora da escala e a rejeição de chaves nulas ou duplicadas. A integração também confere os rótulos e a ordenação de todos os dias exportados. [Testes dos contratos](test_validate_model.py)

`AnalyticsRulesTest` verifica junções, recorrência, atrasos, notas, valores ausentes, períodos sem registros e denominadores zero com tabelas pequenas em memória. `AnalyticsIntegrationTest` compara referências reais da amostra e repete as consultas para verificar a consistência dos resultados. [Código dos testes analíticos](test_analytics.py)

## Como executar

No PowerShell, a partir da raiz do projeto, execute a suíte com o ambiente virtual configurado. [Guia de configuração](../docs/setup.md)

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Com os nove CSVs e os oito Parquets disponíveis, a suíte executa 16 testes. Se faltar entrada para uma das integrações, ela informa `skipped`. Os testes independentes da base são executados normalmente. Os testes de modelagem escrevem em diretório temporário e conferem os hashes dos arquivos de origem.

## Checagens com os arquivos reais

A verificação de presença e a leitura dos cabeçalhos são checagens executadas separadamente com os CSVs locais. Com a base disponível e legível, o resultado esperado é encontrar os nove arquivos e ler os nove cabeçalhos. [Comandos de checagem](../docs/setup.md#2-preparar-e-conferir-os-csvs)

## Extensão da suíte

O fluxo valida cada nova execução. Os números esperados nos testes de integração descrevem a amostra publicada da Olist. Uma troca de fonte exige revisar essas referências junto da nova amostra.

Adicione novos casos em arquivos `test_*.py` com `unittest.TestCase`.
