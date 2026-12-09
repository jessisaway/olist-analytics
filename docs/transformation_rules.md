# Regras de transformação

O Python coordena a leitura, o SQL executa a tipagem e a modelagem no DuckDB em memória e os arquivos finais são gravados em Parquet. O fluxo lê os nove CSVs de `data/raw/` em modo de leitura, preserva o detalhe das origens transacionais e confere novamente os dados depois de exportar.

## Tipagem e integridade

- IDs e prefixos de CEP entram como texto, preservando os zeros iniciais. Campos vazios permanecem nulos. Textos de cadastro, status e comentários são preservados; a categoria original acompanha o rótulo de exibição.
- Datas são interpretadas com o formato `AAAA-MM-DD HH:MM:SS`, sem atribuir fuso. Os timestamps de origem acompanham as chaves por dia de calendário. Um valor preenchido inválido interrompe o processamento.
- Quantidades e sequências inteiras são verificadas antes da conversão. Preço, frete e pagamento usam `DECIMAL(18,2)`. Peso e dimensões usam `DECIMAL(18,4)`. O fluxo verifica a escala antes do cast para impedir arredondamento silencioso. Zeros, extremos e valores ausentes são preservados.
- Chaves primárias simples e compostas precisam estar preenchidas e ser únicas. Chaves estrangeiras obrigatórias precisam ter par. Datas opcionais podem ser nulas; quando preenchidas, precisam estar no calendário. Perda de detalhe, duplicação ou diferenças de valores interrompem a publicação.

## Escolhas por domínio

| Domínio | Regra aplicada e justificativa | Alternativas para avaliar |
| --- | --- | --- |
| Clientes e recorrência | Vincular cada compra ao cadastro por `customer_id` e manter `customer_unique_id` como identidade persistente. Isso preserva a localização observada na compra | Uma localização principal por identidade exigiria janela e regra de escolha. A amostra tem identidades associadas a mais de uma UF |
| Categorias | Manter a categoria de origem. Usar o nome em português com espaços no rótulo e `Sem categoria` para ausência. Consultar a tradução oficial por chave com espaços laterais aparados. As traduções ausentes ficam nulas e o estado da cobertura distingue ausência de categoria e ausência de tradução | Uma tradução manual exigiria mapeamento aprovado e versionado. Juntar categorias sem tradução àquelas ausentes esconderia dados já preenchidos |
| Geografia | Usar cidade e UF do cadastro. Agrupar a referência em uma linha por prefixo com o conjunto de UFs observadas. Informar presença do prefixo e correspondência de UF. A checagem de UF fica nula quando falta referência para comparar | Escolher coordenada por frequência ou ponto representativo exigiria critérios e validação territorial. A referência tem duplicatas, prefixos com múltiplas coordenadas e divergências entre UFs |
| Pedidos e valores | Manter todos os status. Sinalizar ausência de itens, pagamentos ou avaliações por pedido. Preservar cada valor monetário apenas no fato de origem | Definir uma população financeira exige regras de realização, cancelamento e conciliação. Um eventual rateio por item ou categoria exige metodologia explícita |
| Avaliações | Preservar todas as respostas com chave `(order_id, review_id)`, incluindo título e texto opcionais. Isso mantém a distribuição das respostas e permite investigar a cobertura por pedido | Primeira resposta, última resposta e agregação por pedido tratam perguntas diferentes e exigem critérios de desempate. O fato conserva a unidade de análise por resposta |
| Logística | Preservar timestamps, status e sinalizações de ordem dos eventos. Comparações com data ausente retornam nulo. Atraso e elegibilidade para métricas serão definidos no modelo semântico | Para uma previsão expressa como dia, recomenda-se avaliar atraso por dia de calendário entre pedidos entregues com data real e prevista. A comparação por timestamp é uma análise de sensibilidade. A janela e o denominador precisam acompanhar a escolha |
| Cobertura temporal | Conservar todos os meses, inclusive as extremidades com baixa cobertura. `purchase_coverage` marca setembro a dezembro de 2016 e setembro a outubro de 2018 como `baixa_cobertura_observada`. Meses anteriores ou posteriores à janela de compra são `fora_da_janela_de_compras`; os demais são `na_janela_observada` | Comparações mensais podem selecionar janelas equivalentes de forma explícita. Os rótulos descrevem esta amostra histórica e a cobertura disponível não permite inferir queda real nas vendas |

### Sinalizações temporais

- **Pedidos.** Aprovação ou postagem antes da compra, postagem antes da aprovação, entrega antes da compra ou da postagem e dia previsto anterior ao dia da compra.
- **Itens.** Prazo de envio anterior à compra ou posterior ao dia previsto de entrega.
- **Avaliações.** Resposta anterior à criação.

Cada sinalização usa apenas o par de datas correspondente. A ausência de postagem, por exemplo, deixa a comparação entrega × postagem nula. As demais comparações só dependem de seus próprios campos. Uma sinalização descreve o registro observado e pode refletir a forma como os eventos foram gravados.

[Qualidade da origem](../reports/data_quality_report.md) · [Modelo dimensional](data_model.md)
