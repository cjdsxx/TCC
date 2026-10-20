# 6 Avaliação

> Estado: template. Métodos descritos; números a preencher em novembro de 2026 conforme o protocolo em `docs/avaliacao/`. Cada `[RESULTADO PENDENTE]` indica uma medição a fazer.

## 6.1 Extensibilidade (OE4)

### 6.1.1 Método

A extensibilidade é medida pela quantidade de código do núcleo alterada para adicionar cada tipo de análise. Define-se núcleo como o diretório `apps/api/src`. Para cada tipo, compara-se o estado do repositório imediatamente antes e imediatamente depois da adição, e conta-se, com `git diff --stat`, as linhas adicionadas e removidas em cada diretório. Também se registra o que foi alterado fora do núcleo, para deixar explícito o custo real de cada adição.

Os três tipos foram adicionados na seguinte ordem: `eucalyptus_count` (primeiro pelo stub, depois substituído pelo adaptador OpenCV), `coffee_ripeness` e `pool_capacity`.

### 6.1.2 Evidência

**Tabela 6.1 – Linhas alteradas por tipo adicionado**

| Tipo | `apps/api/src` (núcleo) | `adapters/` | `docker-compose.yml` | `apps/web/src` | Observação |
|---|---|---|---|---|---|
| `coffee_ripeness` | 0 | 0 (mesma imagem de stub) | +6 (bloco `adapter-coffee`) e URL em `ADAPTER_URLS` | 0 para o pipeline | rótulo "Café" em `format.ts` e indicador em `insights.ts` são nível 2 |
| `pool_capacity` | 0 | 0 (mesma imagem de stub) | +6 (bloco `adapter-pool`) e URL em `ADAPTER_URLS` | 0 para o pipeline | rótulo "Reservatório" e indicadores são nível 2 |
| `eucalyptus_count` (troca de stub por OpenCV) | 0 | +89 (`adapters/eucalyptus/main.py`) e Dockerfile | `build` apontado para `./adapters/eucalyptus` | 0 | o núcleo não distingue stub de real |

`[RESULTADO PENDENTE: confirmar a tabela com git diff --stat entre os commits em que cada adaptador entrou, e anexar a saída]`

A contagem de zero linhas no núcleo vale para o nível 1 de extensibilidade definido na Seção 4.8: descoberta, enfileiramento, processamento, histórico, série e tendência. O nível 2, indicadores com limiar e rótulos em português, exigiu as alterações listadas na Tabela 6.2, que não são no pipeline mas são código.

**Tabela 6.2 – Alterações de nível 2 por tipo**

| Tipo | `apps/api/src/insights.ts` | `apps/web/src/format.ts` |
|---|---|---|
| `coffee_ripeness` | `case` com `coffeeIndicator` e `coffeeProjection` | duas entradas (`TYPE_LABEL`, `METRIC_LABEL`) |
| `pool_capacity` | `case` com `poolIndicators` e `poolProjection` | duas entradas |

`[RESULTADO PENDENTE: número de linhas de cada case, com git blame ou diff]`

### 6.1.3 Discussão prevista

O resultado esperado é que OE4 seja atingido no nível 1 e parcialmente no nível 2. A discussão deve tratar de duas questões: se a interpretação de domínio deveria migrar para o adaptador (contra: tornaria o contrato maior e daria ao modelo uma decisão que é do produtor) e se ela poderia ser configurada por dados em vez de código (por exemplo, um arquivo de limiares por tipo lido no boot), o que é apontado como trabalho futuro.

## 6.2 Desempenho (OE5)

### 6.2.1 Método

O script `npm run bench` (`apps/api/src/bench.ts`) executa `BENCH_RUNS` análises de cada tipo registrado sobre o talhão "Eucalipto Norte" dos dados de demonstração. Para cada execução, registra cinco medidas em milissegundos:

| Medida | Definição | Origem |
|---|---|---|
| `captureMs` | download dos tiles e montagem do mosaico | gravado pela rota em `params.captureMs` |
| `queueMs` | espera na fila: `startedAt − createdAt` | marcos da tabela `analyses` |
| `processMs` | chamada ao adaptador: `finishedAt − startedAt` | marcos da tabela `analyses` |
| `totalMs` | `captureMs + queueMs + processMs` | calculado |
| `wallMs` | tempo observado pelo cliente, da requisição até ver `done` | medido pelo script, inclui o polling de 500 ms |

O resumo por etapa é a mediana e o percentil 95 por posto mais próximo. Com n = 5, o p95 coincide com o máximo, e deve ser lido como tal. Para um p95 informativo, recomenda-se `BENCH_RUNS=20`. A captura é a mesma para os três tipos, porque o talhão é o mesmo; a diferença entre tipos está em `processMs`.

Ambiente: `[RESULTADO PENDENTE: CPU, memória, versão do Docker Desktop, data e hora da execução, e se os tiles estavam em cache do serviço Esri]`

### 6.2.2 Resultados

**Tabela 6.3 – Latência por etapa e por tipo (ms), n = [RESULTADO PENDENTE]**

| Tipo | Etapa | Mediana (ms) | p95 (ms) |
|---|---|---:|---:|
| `eucalyptus_count` | captureMs | | |
| `eucalyptus_count` | queueMs | | |
| `eucalyptus_count` | processMs | | |
| `eucalyptus_count` | totalMs | | |
| `eucalyptus_count` | wallMs | | |
| `coffee_ripeness` | captureMs | | |
| `coffee_ripeness` | queueMs | | |
| `coffee_ripeness` | processMs | | |
| `coffee_ripeness` | totalMs | | |
| `coffee_ripeness` | wallMs | | |
| `pool_capacity` | captureMs | | |
| `pool_capacity` | queueMs | | |
| `pool_capacity` | processMs | | |
| `pool_capacity` | totalMs | | |
| `pool_capacity` | wallMs | | |

`[RESULTADO PENDENTE: preencher com a saída de npm run bench e anexar o JSON de apps/api/bench/]`

### 6.2.3 Interpretação prevista

Três leituras devem ser feitas sobre a tabela.

**Fila.** O `queueMs` esperado é de 0 a 1000 ms, uniforme, porque o trabalhador faz polling a cada 1 s e a fila está vazia durante o bench. A mediana deve ficar perto de 500 ms. Esse é o custo direto da decisão de polling (Seção 4.7.2). Se a mediana ficar muito acima de 1 s, há contenção ou o trabalhador está ocupado com a execução anterior, o que o bench sequencial deveria evitar.

**Captura.** O `captureMs` depende da rede e do serviço de tiles. Para o talhão de 5,6 ha em zoom 18, são poucos tiles (cerca de 3 × 3), baixados em paralelo. Variações grandes entre execuções indicam cache do serviço remoto.

**Processamento.** O `processMs` dos stubs mede o custo mínimo do contrato: transferência da imagem por HTTP, hash SHA-256 e resposta. O `processMs` do adaptador OpenCV mede o baseline de fato. A diferença entre os dois é o custo do modelo.

**Em relação ao usuário.** Pelos limites de Nielsen (1993), um `wallMs` abaixo de 1 s manteria o fluxo sem indicação de progresso; entre 1 e 10 s, a interface deve mostrar status, o que ela faz com os rótulos "Na fila" e "Processando"; acima de 10 s, o usuário tende a mudar de tarefa, e a interface permite isso porque o polling continua em segundo plano e o histórico atualiza sozinho.

## 6.3 Usabilidade (OE5)

### 6.3.1 Método

Participantes: 5 a 8 pessoas, colegas de curso e professores, sem contato prévio com a plataforma. Cada sessão é individual, com a plataforma rodando localmente com os dados de demonstração. O participante executa um roteiro de tarefas sem ajuda, e ao final responde ao SUS (BROOKE, 1996) em português. O protocolo completo, com termo de consentimento, roteiro e planilha, está em `docs/avaliacao/`.

Tarefas previstas (roteiro completo, com critérios de sucesso e tempos, em `docs/avaliacao/02-roteiro-tarefas.md`):

1. No painel, identificar qual talhão está em situação mais crítica e justificar.
2. Abrir o talhão "Café Serra" no mapa e dizer em que data a projeção indica o ponto de colheita.
3. Alterar a densidade esperada do "Eucalipto Norte" para 1.500 árvores/ha e dizer o que mudou no indicador de falhas de plantio.
4. Desenhar um novo talhão no mapa, salvá-lo e rodar uma análise de eucalipto pela imagem de satélite.
5. Na vista Análises, encontrar a análise mais antiga do "Reservatório Sede" e informar o volume.
6. Excluir o talhão criado na tarefa 4.

Para cada tarefa, registra-se sucesso, tempo e observações. A pontuação SUS é calculada por participante conforme Brooke (1996) e interpretada com a média de referência de 68 e a escala de notas de Sauro e Lewis (2016), e com os adjetivos de Bangor, Kortum e Miller (2009).

### 6.3.2 Resultados

**Tabela 6.4 – Pontuação SUS por participante**

| Participante | Perfil | Tarefas concluídas (de 7) | SUS | Adjetivo (Bangor et al., 2009) |
|---|---|---:|---:|---|
| P1 | | | | |
| P2 | | | | |
| P3 | | | | |
| P4 | | | | |
| P5 | | | | |
| P6 | | | | |
| P7 | | | | |
| P8 | | | | |
| **Média** | | | | |
| **Desvio padrão** | | | | |

`[RESULTADO PENDENTE: pontuações SUS, média, desvio padrão e mediana]`

**Tabela 6.5 – Sucesso e tempo por tarefa**

| Tarefa | Sucesso (n) | Tempo mediano (s) | Observações recorrentes |
|---|---:|---:|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |
| 6 | | | |
| 7 | | | |

`[RESULTADO PENDENTE: preencher com as sessões]`

### 6.3.3 Discussão prevista

A discussão deve comparar a média obtida com 68 (SAURO; LEWIS, 2016), listar os itens do SUS com pior pontuação média e relacioná-los às observações das tarefas. Problemas recorrentes de interface identificados nas sessões devem ser corrigidos na semana de correções prevista no plano e registrados aqui, com a versão em que entraram.

## 6.4 Erro do baseline de eucalipto

### 6.4.1 Método

Seleciona-se ao menos um talhão real de eucalipto, em região com cobertura de imagem de boa resolução, e executa-se a análise por satélite na plataforma. Sobre a mesma imagem capturada (disponível em `data/uploads/` e na vista Análises), faz-se a contagem manual das copas, de preferência por duas pessoas, com a média como referência. Compara-se com a contagem do adaptador. O protocolo, incluindo a regra para copas na borda do talhão, está em `docs/avaliacao/`.

### 6.4.2 Resultados

**Tabela 6.6 – Erro do baseline contra contagem manual**

| Talhão | Área (ha) | m/px | Contagem manual | Contagem do sistema | Erro absoluto | Erro relativo (%) |
|---|---:|---:|---:|---:|---:|---:|
| | | | | | | |
| | | | | | | |
| | | | | | | |

`[RESULTADO PENDENTE: pelo menos um talhão real contado; idealmente três, com densidades diferentes]`

### 6.4.3 Discussão prevista

A discussão deve relacionar o erro às limitações listadas na Seção 5.3: sub-bosque, sombras, copas menores que 5 m e borda. Deve também indicar se o erro é sistemático (sempre subcontagem ou sempre sobrecontagem), o que orientaria uma correção simples do parâmetro `CROWN_DIAMETER_M` ou do fator `0,25` do limiar de pico. Se for possível executar o DeepForest (WEINSTEIN et al., 2020) sobre a mesma imagem, a comparação deve entrar aqui como referência de um método aprendido.

## 6.5 Síntese por objetivo

**Tabela 6.7 – Resultado por objetivo específico**

| Objetivo | Critério | Resultado | Situação |
|---|---|---|---|
| OE1 | contrato com duas rotas e três adaptadores conformes | duas rotas; três adaptadores sobem e respondem `/health`; respostas validadas por Zod | atingido |
| OE2 | pipeline assíncrono com fila, status e histórico | tabela `analyses` com quatro estados, trabalhador com `SKIP LOCKED`, histórico com filtros | atingido |
| OE3 | mapa, gráficos e série por talhão | vista de mapa com desenho e overlay, gráfico com projeção, painel com sparklines | atingido; `[RESULTADO PENDENTE: capturas de tela]` |
| OE4 | zero linhas no núcleo por tipo | zero no nível 1; nível 2 em dois arquivos | atingido no nível 1; `[RESULTADO PENDENTE: diff]` |
| OE5 desempenho | tabela de latência por etapa | `[RESULTADO PENDENTE]` | pendente |
| OE5 usabilidade | SUS com 5 a 8 participantes | `[RESULTADO PENDENTE]` | pendente |

## 6.6 Ameaças à validade

**Validade de construto.** A contagem de linhas alteradas mede uma forma estreita de extensibilidade; ela não captura o esforço de escrever o adaptador nem o de calibrar os indicadores. O SUS mede usabilidade percebida, não eficácia ou eficiência objetivas, embora o registro de sucesso e tempo por tarefa mitigue isso em parte.

**Validade interna.** No bench, a fonte de tiles é um serviço externo com cache próprio; execuções consecutivas sobre o mesmo talhão tendem a ser mais rápidas que a primeira, o que subestima o `captureMs` de uso real. Os stubs não representam o custo de um modelo real de café ou de reservatório. A contagem manual é feita sobre a mesma imagem que o sistema analisa, portanto mede o erro do algoritmo, não o erro em relação ao número real de árvores no campo.

**Validade externa.** Os participantes do SUS são estudantes e professores, não produtores rurais. O bench roda em uma máquina de desenvolvimento, com um único trabalhador e sem concorrência. Um único talhão de eucalipto, ou poucos, não permite generalizar o erro do baseline para outras regiões, idades de plantio ou condições de imagem.

**Confiabilidade.** Os stubs são determinísticos por hash e os testes unitários cobrem a matemática de tiles e dos indicadores, o que torna as medições reproduzíveis. A latência da rede não é.
