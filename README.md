# Olist Analytics — E-commerce Performance & Customer Experience

Acompanhar o desempenho do e-commerce exige saber como os pedidos evoluem, com que frequência as entregas atrasam e como as notas variam nesses casos. A análise precisa considerar datas ausentes e as diferentes granularidades de pedidos, itens, pagamentos e avaliações.

Olist Analytics é um projeto de portfólio em Análise de Dados e BI cujo objetivo é construir uma base confiável para indicadores de desempenho comercial e experiência de compra. A análise explora a cobertura dos dados e compara critérios de atraso. O modelo dimensional mantém pedidos, itens, pagamentos e avaliações em tabelas separadas. A camada analítica em SQL define populações, compara critérios de negócio e reconcilia os indicadores antes de interpretar os resultados.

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

| Tema | Evidência da análise de negócio |
| --- | --- |
| Desempenho comercial | 96.478 dos 99.441 pedidos registrados constam como entregues. Os produtos desses pedidos somam R$ 13,22 milhões, com ticket médio de R$ 137,04. |
| Crescimento | De jan a ago/2018, o valor de produtos entregues cresceu 141,13% frente aos mesmos meses de 2017. O ticket variou 0,49%, e o crescimento observado se concentrou no volume. |
| Categorias | Beleza e saúde liderou em valor (R$ 1,23 milhão), e cama, mesa e banho em itens entregues (10.953). Os cinco primeiros grupos de categoria concentram 39,83% do valor. |
| Recorrência | Dos 93.358 clientes com pedidos entregues, 2.801 realizaram duas ou mais compras (3,00%). A janela histórica limita a recorrência observada. |
| Atraso | Entre 96.447 pedidos classificados por dia de calendário e sem os sinais temporais de entrega selecionados, 6.534 atrasaram (6,77%). O prazo mediano foi de 10 dias. |
| Avaliações | Notas 1 ou 2 representaram 62,41% das respostas associadas a entregas atrasadas e 9,27% das ligadas a entregas no prazo ou antes. A diferença descreve uma associação na amostra. |
| Granularidade | A junção direta por pedido inflou em 28,55% a soma dos pagamentos. No modelo dimensional, preço, frete e pagamentos foram reconciliados com a origem até o centavo. |

Os critérios de negócio estão aprovados. A comparação temporal usa a janela de janeiro de 2017 a agosto de 2018 e o histórico completo permanece disponível, incluindo os períodos de baixa cobertura. Os valores registrados carecem de componentes contábeis de receita líquida ou margem. [Análise de negócio](reports/business_analysis_report.md) · [Regras e critérios](docs/business_rules.md) · [Validação dos indicadores](reports/kpi_validation_report.md)

## 3. Dashboard

**Protótipo navegável aprovado no Figma.** A Visão Executiva acompanha pedidos e vendas, Produtos e Clientes explora categorias e recorrência, e Logística e Satisfação investiga prazos, atrasos e avaliações. A navegação, o painel de filtros e os tooltips foram validados no modo de apresentação. Os indicadores exibem os resultados históricos das consultas SQL, e os filtros demonstram a interface com valores fixos. O modelo semântico do Power BI Desktop importa as oito tabelas e reconcilia os seis valores monetários com o SQL. Os 41 contratos de negócio foram implementados em DAX e reconciliados com as consultas SQL. A Visão Executiva está disponível no PBIP com indicadores e segmentações nativos.

[Arquivo no Figma](https://www.figma.com/design/in9duTugQkJkSduHMgbB4y/Olist-Analytics-Dashboard-UI-Design) · [Como abrir a apresentação](docs/figma/prototype.md#configuração-no-editor-e-apresentação) · [Handoff para Power BI](docs/figma/handoff.md)

## 4. Arquitetura e metodologia

O fluxo local cobre exploração, preparação, modelagem e consultas analíticas.

```mermaid
flowchart LR
    A["CSVs originais em data/raw/"] --> B["Checagem de arquivos e cabeçalhos"]
    B --> C["Notebook de exploração e qualidade"]
    B --> D["Tipagem e modelagem em DuckDB/SQL"]
    D --> E["Validação e reconciliação"]
    E --> F["Fatos e dimensões em Parquet"]
    F --> G["Consultas de negócio e validação dos KPIs"]
```

O notebook mede a qualidade e a cobertura da origem. O fluxo de modelagem valida as chaves e os valores, mantém os quatro fatos separados e relê os Parquets antes da publicação local. As dimensões compartilhadas de cliente e calendário permitem comparar os fatos por recortes comuns. Produto e vendedor descrevem os itens. As análises cruzam fatos por agregados únicos de pedido e usam contagens distintas nas associações de categorias. [Modelo dimensional](docs/data_model.md) · [Catálogo de indicadores](docs/kpi_dictionary.md)

## 5. Tecnologias

| Tecnologia | Uso no projeto | Status |
| --- | --- | --- |
| Python 3.11+, Pandas, JupyterLab e Matplotlib | Leitura, análise exploratória e visualizações | Em uso |
| DuckDB e SQL | Tipagem, modelagem local, indicadores e reconciliação | Em uso |
| Git e GitHub | Versionamento e revisão das entregas | Em uso |
| Parquet | Armazenamento local das tabelas fato e dimensão | Em uso |
| Figma | Design system e protótipo navegável do dashboard | Em uso |
| Power BI Desktop e DAX | Modelo semântico e indicadores validados | Em uso |

## 6. Como configurar e executar

No PowerShell, a partir da raiz do projeto, prepare o ambiente virtual com Python 3.11 ou superior, instale `requirements.txt` e extraia os nove CSVs em `data/raw/`. Gere os oito Parquets validados em `data/processed/model/`.

```powershell
.\.venv\Scripts\python.exe -m src.modeling.build_model
.\.venv\Scripts\python.exe -m src.analytics.run_analytics
```

[Configuração, execução e reprodução do notebook](docs/setup.md) · [Testes automatizados](tests/README.md) · [Execução do projeto Power BI](powerbi/README.md)

## 7. Status da implementação

| Área | Status | Entrega |
| --- | --- | --- |
| Estrutura e ambiente | Concluída | Dependências, diretórios, checagem dos CSVs e teste automatizado |
| Exploração e qualidade | Concluída | Notebook executado, dicionário de dados, relacionamentos e relatórios |
| Preparação e modelagem dimensional | Concluída | Fluxo reproduzível, oito Parquets e reconciliação dos totais |
| Indicadores e análises de negócio | Concluída | Consultas SQL, catálogo, análises e requisitos do dashboard |
| Design e prototipação | Concluída | Três telas aprovadas no Figma, design system e handoff para Power BI |
| Modelo semântico no Power BI | Concluída | Projeto PBIP, oito tabelas Import, dez relacionamentos e reconciliação SQL × DAX |
| Medidas DAX | Concluída | 41 contratos reconciliados com SQL e testados com filtros no Desktop |
| Visão Executiva no Power BI | Concluída | Oito módulos nativos e segmentações de mês de compra e UF |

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
| [Catálogo de indicadores](docs/kpi_dictionary.md) | Definições, fórmulas e contratos analíticos |
| [Regras de negócio](docs/business_rules.md) | Elegibilidade, alternativas e filtros |
| [Análise de negócio](reports/business_analysis_report.md) | Descobertas quantitativas e recomendações |
| [Validação de indicadores](reports/kpi_validation_report.md) | Reconciliação e evidências de consistência |
| [Requisitos do dashboard](docs/dashboard_requirements.md) | Perguntas de negócio, visuais e limitações |
| [Protótipo navegável](docs/figma/prototype.md) | Interações, instruções de apresentação e validação manual |
| [Handoff para Power BI](docs/figma/handoff.md) | Especificação visual, filtros e mapeamento dos 41 indicadores |
| [Modelo semântico Power BI](docs/powerbi_semantic_model.md) | Tipagem, calendário, filtros e relacionamentos |
| [Validação do modelo Power BI](reports/powerbi_model_validation.md) | Evidências de importação e conferência SQL × DAX |
| [Medidas DAX](docs/powerbi_dax_measures.md) | Populações, filtros e mapeamento dos módulos |
| [Reconciliação DAX](reports/powerbi_dax_validation.md) | Rastreabilidade e validação dos 41 contratos |
| [Guia de testes](tests/README.md) | Execução e inclusão de testes automatizados |

## Estrutura do repositório

```text
olist-analytics/
├── data/              # CSVs locais em raw/ e Parquets em processed/model/
├── notebooks/         # Notebook de exploração e qualidade
├── src/               # Leitura, execução e validação do processamento
├── sql/               # Tipagem, modelagem e consultas de negócio
├── tests/             # Testes automatizados e guia
├── docs/              # Configuração, dicionário e relacionamentos
│   └── figma/         # Design system, protótipo e handoff
├── powerbi/           # Área reservada para o relatório
├── reports/           # Relatórios de qualidade e descobertas
├── .gitignore
├── requirements.txt
└── README.md
```
