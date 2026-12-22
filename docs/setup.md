# Configuração e execução no Windows

Use o PowerShell na raiz do projeto e uma instalação de Python a partir da versão 3.11. A configuração local foi validada com Python 3.13.17 de 64 bits. Os comandos abaixo usam o executável de `.venv` diretamente. [Downloads oficiais do Python para Windows](https://www.python.org/downloads/windows/)

## 1. Criar o ambiente virtual

Se o comando `py` estiver disponível, confira a versão e crie o ambiente. Para selecionar o Python 3.13 quando houver várias versões instaladas, use `py -3.13` nos dois comandos.

```powershell
py -3 --version
py -3 -m venv .venv
```

Se a instalação disponibilizar o comando `python`, use `python --version` e `python -m venv .venv`. Se esta cópia já tiver o interpretador local em `.tools/`, use o comando abaixo para criar o ambiente com ele.

```powershell
.\.tools\python\tools\python.exe -m venv .venv
```

Instale e confira as dependências.

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m pip check
```

## 2. Preparar e conferir os CSVs

Baixe o conjunto de dados e extraia os nove CSVs diretamente em `data/raw/`, com os nomes originais. Os ambientes locais e os arquivos de dados em `raw/`, `interim/` e `processed/` ficam fora do Git. [Dataset da Olist no Kaggle](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce)

```powershell
.\.venv\Scripts\python.exe -m src.validation.check_raw_files
.\.venv\Scripts\python.exe -m src.ingestion.read_raw_headers
```

O primeiro comando confere a presença dos arquivos. O segundo lê os cabeçalhos com Pandas e exibe as colunas. Ambos retornam código 0 em caso de sucesso e 1 se a verificação falhar. Consulte `$LASTEXITCODE` logo após o comando. Os nomes dos nove arquivos e os campos esperados estão no [dicionário de dados](data_dictionary.md).

## 3. Reproduzir a análise exploratória

```powershell
.\.venv\Scripts\python.exe -m jupyterlab
```

No JupyterLab, abra o notebook e execute todas as células em ordem usando o ambiente do projeto. As saídas são tabelas e gráficos agregados. [Notebook de exploração](../notebooks/01_data_profiling.ipynb)

## 4. Gerar os arquivos modelados

```powershell
.\.venv\Scripts\python.exe -m src.modeling.build_model
```

O comando lê os CSVs e gera oito arquivos em `data/processed/model/`. O DuckDB roda em memória. A saída do comando mostra as contagens de cada tabela e os totais reconciliados de preço, frete e pagamentos. Uma falha de leitura ou validação preserva a publicação anterior.

A reexecução substitui os oito arquivos como conjunto. Mantenha essa pasta reservada aos Parquets gerados. Se houver interrupção do processo durante a publicação, verifique se nenhuma execução está ativa antes de liberar o bloqueio `data/processed/.model.lock`. Caso exista `.model.previous` e a pasta `model` esteja ausente, renomeie a cópia anterior para `model` antes de reexecutar. [Modelo dimensional](data_model.md)

## 5. Executar as consultas analíticas

Com os oito Parquets gerados em `data/processed/model/`, execute:

```powershell
.\.venv\Scripts\python.exe -m src.analytics.run_analytics
```

O comando usa o DuckDB em memória e cria tabelas temporárias para as agregações. Confere as chaves, os vínculos e as validações analíticas. Imprime cada resultado agregado em uma seção nomeada com cabeçalho CSV. Os arquivos de origem são consultados em modo de leitura. Para guardar a saída local, redirecione o comando para `data/interim/analytics_results.txt`, que fica ignorado pelo Git.

[Catálogo de indicadores](kpi_dictionary.md) · [Análise de negócio](../reports/business_analysis_report.md)

## 6. Executar os testes

```powershell
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

A suíte verifica os contratos de entrada, o modelo sobre a base original e os resultados analíticos. Os testes de modelagem geram Parquets em uma pasta temporária. Os analíticos usam tabelas em memória e os oito Parquets locais. [Guia de testes](../tests/README.md)
