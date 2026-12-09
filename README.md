# Olist Analytics — E-commerce Performance & Customer Experience

Acompanhar o desempenho do e-commerce exige saber como os pedidos evoluem, com que frequência as entregas atrasam e como as notas variam nesses casos. A análise precisa considerar datas ausentes e as diferentes granularidades de pedidos, itens, pagamentos e avaliações.

Olist Analytics é um projeto de portfólio em Análise de Dados e BI cujo objetivo é construir uma base confiável para indicadores de desempenho comercial e experiência de compra. A análise explora a cobertura dos dados e compara critérios de atraso. O modelo dimensional mantém pedidos, itens, pagamentos e avaliações em tabelas separadas, permitindo analisar os totais na granularidade em que foram registrados.

## Sumário

1. [Visão geral da análise](#1-visão-geral-da-análise)
2. [Principais descobertas](#2-principais-descobertas)
3. [Dashboard](#3-dashboard)
4. [Arquitetura e metodologia](#4-arquitetura-e-metodologia)
5. [Tecnologias](#5-tecnologias)
6. [Como configurar e executar](#6-como-configurar-e-executar)
7. [Status da implementação](#7-status-da-implementação)
8. [Documentação](#8-documentação)

## 1. Visão geral da análise

O recorte contém 99.441 pedidos com compras entre setembro de 2016 e outubro de 2018. Os nove arquivos reúnem pedidos, itens, pagamentos, avaliações, clientes, vendedores, produtos, geolocalização e tradução de categorias. [Dataset público da Olist no Kaggle](https://www.kaggle.com/datasets/olistbr/brazilian-ecommerce)

- **Desempenho comercial.** Como o volume de pedidos evoluiu no período e quais categorias concentram mais itens?
- **Entrega e experiência.** Qual é a frequência de atraso e como as notas variam entre entregas no prazo e atrasadas?
- **Confiabilidade dos indicadores.** Quais datas ausentes, diferenças de granularidade e lacunas de cobertura podem alterar a leitura dos resultados?

## 2. Principais descobertas

| Tema | Evidência da análise exploratória |
| --- | --- |
| Volume de pedidos | Novembro de 2017 teve o maior volume observado, com 7.544 pedidos. Os meses no fim da série têm poucos registros e exigem cautela na comparação. |
| Categorias | Cama, mesa e banho liderou em volume, com 11.115 dos 112.650 itens (9,87%). |
| Atraso | Entre 96.470 pedidos entregues com datas válidas, 6.534 chegaram após o dia previsto (6,77%). Pelo horário gravado, foram 7.826 atrasos (8,11%) no mesmo grupo. |
| Avaliações | Notas 1 ou 2 representaram 62,41% das 6.409 linhas de avaliação com nota ligadas a pedidos elegíveis atrasados e 9,28% das 89.944 ligadas a entregas elegíveis no prazo ou antes. A diferença descreve uma associação na amostra. |
| Granularidade | A junção direta por pedido inflou em 28,55% a soma dos pagamentos. No modelo dimensional, preço, frete e pagamentos foram reconciliados com a origem até o centavo. |

[Descobertas da exploração](reports/eda_findings.md) · [Validação do modelo](reports/model_validation_report.md)

## 3. Dashboard

**Planejado.** O protótipo será desenvolvido no Figma e o relatório no Power BI Desktop. A proposta é acompanhar o volume e o status dos pedidos, comparar categorias e regiões e explorar a relação entre pontualidade e notas. O modelo dimensional em Parquet fornece as tabelas para a futura configuração do modelo semântico e das medidas DAX.

## 4. Arquitetura e metodologia

A exploração e a geração do modelo rodam localmente a partir dos nove CSVs originais.

```mermaid
flowchart LR
    A["CSVs originais em data/raw/"] --> B["Checagem de arquivos e cabeçalhos"]
    B --> C["Notebook de exploração e qualidade"]
    B --> D["Tipagem e modelagem em DuckDB/SQL"]
    D --> E["Validação e reconciliação"]
    E --> F["Fatos e dimensões em Parquet"]
```

O notebook mede a qualidade e a cobertura da origem. O fluxo de modelagem valida as chaves e os valores, mantém os quatro fatos separados e relê os Parquets antes da publicação local. As dimensões compartilhadas de cliente e calendário permitem comparar os fatos por recortes comuns. Produto e vendedor descrevem os itens. [Modelo dimensional](docs/data_model.md)

## 5. Tecnologias

| Tecnologia | Uso no projeto | Status |
| --- | --- | --- |
| Python 3.11+, Pandas, JupyterLab e Matplotlib | Leitura, análise exploratória e visualizações | Em uso |
| DuckDB e SQL | Tipagem, modelagem local e reconciliação | Em uso |
| Git e GitHub | Versionamento e revisão das entregas | Em uso |
| Parquet | Armazenamento local das tabelas fato e dimensão | Em uso |
| Figma | Prototipação visual do dashboard | Planejado |
| Power BI Desktop e DAX | Modelo semântico, indicadores e dashboard | Planejado |

## 6. Como configurar e executar

No PowerShell, a partir da raiz do projeto, prepare o ambiente virtual com Python 3.11 ou superior, instale `requirements.txt` e extraia os nove CSVs em `data/raw/`. Gere os oito Parquets validados em `data/processed/model/`.

```powershell
.\.venv\Scripts\python.exe -m src.modeling.build_model
```

[Configuração, execução e reprodução do notebook](docs/setup.md) · [Testes automatizados](tests/README.md)

## 7. Status da implementação

| Área | Status | Entrega |
| --- | --- | --- |
| Estrutura e ambiente | Concluída | Dependências, diretórios, checagem dos CSVs e teste automatizado |
| Exploração e qualidade | Concluída | Notebook executado, dicionário de dados, relacionamentos e relatórios |
| Preparação e modelagem dimensional | Concluída | Fluxo reproduzível, oito Parquets e reconciliação dos totais |
| Dashboard e comunicação dos resultados | Planejada | Protótipo no Figma, medidas DAX e relatório no Power BI |

## 8. Documentação

| Documento ou módulo | Conteúdo |
| --- | --- |
| [Guia de configuração e execução](docs/setup.md) | Ambiente Python, CSVs, notebook e testes no PowerShell |
| [Verificação dos arquivos](src/validation/check_raw_files.py) | Presença dos nove CSVs esperados |
| [Leitura dos cabeçalhos](src/ingestion/read_raw_headers.py) | Leitura com Pandas e listagem das colunas por arquivo |
| [Notebook de exploração](notebooks/01_data_profiling.ipynb) | Código, tabelas e gráficos da análise exploratória |
| [Dicionário de dados](docs/data_dictionary.md) | Campos, tipos lógicos e significado das colunas |
| [Relacionamentos e granularidade](docs/source_relationships.md) | Chaves, cardinalidades, cobertura e riscos em junções |
| [Relatório de qualidade](reports/data_quality_report.md) | Ocorrências verificadas e alternativas de tratamento |
| [Relatório de descobertas](reports/eda_findings.md) | Perguntas de negócio, evidências, interpretações e limitações |
| [Modelo dimensional](docs/data_model.md) | Fatos, dimensões, relacionamentos e papéis de data |
| [Regras de transformação](docs/transformation_rules.md) | Tipagem, sinais de qualidade e decisões de tratamento |
| [Validação do modelo](reports/model_validation_report.md) | Cobertura, integridade e reconciliação monetária |
| [Guia de testes](tests/README.md) | Execução e inclusão de testes automatizados |

## Estrutura do repositório

```text
olist-analytics/
├── data/              # CSVs locais em raw/ e Parquets em processed/model/
├── notebooks/         # Notebook de exploração e qualidade
├── src/               # Leitura, execução e validação do processamento
├── sql/               # Tipagem e modelagem dimensional
├── tests/             # Testes automatizados e guia
├── docs/              # Configuração, dicionário e relacionamentos
│   └── figma/         # Área reservada para o protótipo
├── powerbi/           # Área reservada para o relatório
├── reports/           # Relatórios de qualidade e descobertas
├── .gitignore
├── requirements.txt
└── README.md
```
