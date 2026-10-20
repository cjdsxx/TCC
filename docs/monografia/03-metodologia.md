# 3 Metodologia

> Estado: rascunho. Instrumentos de avaliação descritos; protocolo detalhado em `docs/avaliacao/`.

## 3.1 Caracterização da pesquisa

Este trabalho adota a Design Science Research (DSR) como método. A escolha decorre da natureza do problema: não se busca explicar um fenômeno, mas construir e avaliar um artefato que resolva um problema prático, a integração de modelos de análise de imagem desenvolvidos de forma independente a uma única interface de apoio à decisão. Segundo Hevner et al. (2004), o conhecimento em DSR é obtido na construção e na aplicação do artefato, e o rigor vem da avaliação de sua utilidade com métodos adequados.

O artefato é a plataforma descrita nos Capítulos 4 e 5. Ela é composta pelo contrato de adaptador, pela API com fila e trabalhador, pelo frontend com mapa e gráficos, pelo baseline de contagem de eucalipto e pelos adaptadores simulados.

## 3.2 Etapas da DSR aplicadas ao projeto

A Tabela 3.1 mapeia as seis atividades do processo de Peffers et al. (2007) ao que foi executado.

**Tabela 3.1 – Atividades de DSR e sua execução neste trabalho**

| Atividade (Peffers et al., 2007) | Execução neste trabalho | Produto |
|---|---|---|
| 1. Identificação do problema e motivação | Levantamento do cenário de equipes independentes desenvolvendo modelos em paralelo, com risco de não entrega | Seções 1.1 e 1.2 |
| 2. Definição dos objetivos da solução | Pergunta de pesquisa e objetivos OE1 a OE5, cada um com evidência observável | Seção 1.4 |
| 3. Projeto e desenvolvimento | Ciclo 1: contrato de adaptador. Ciclo 2: construção do pipeline, do mapa, dos indicadores e do baseline. Ciclo 3: testes e instrumentação de desempenho | Capítulos 4 e 5 |
| 4. Demonstração | Execução local por Docker Compose com três adaptadores e dados de demonstração de oito semanas | Seção 5.8 |
| 5. Avaliação | Extensibilidade, desempenho, usabilidade e erro do baseline | Capítulo 6 |
| 6. Comunicação | Esta monografia e o repositório | Todo o texto |

Os três ciclos de projeto e desenvolvimento foram sequenciais, mas com retorno: a construção do baseline de eucalipto, no ciclo 2, levou à inclusão do parâmetro `metersPerPixel` no contrato, definido no ciclo 1, para que o adaptador calculasse o tamanho esperado da copa em pixels. Esse retorno é previsto por Peffers et al. (2007) como iteração entre as atividades 3 e 5.

## 3.3 Ciclo 1: projeto do contrato

O contrato foi projetado antes de qualquer código de modelo, com dois critérios. O primeiro foi minimalismo: o contrato contém apenas o que o núcleo precisa para descobrir o adaptador, enviar uma imagem e guardar o resultado. O segundo foi facilidade de implementação por terceiros: um colega deve conseguir implementá-lo em uma tarde, em Python, sem conhecer a plataforma. O resultado é o arquivo `contracts/adapter.openapi.yaml`, com duas rotas, descrito na Seção 4.2.

A verificação desse ciclo foi a implementação do adaptador simulado (`adapters/stub/main.py`), que exercita o contrato de ponta a ponta antes de existir qualquer modelo real.

## 3.4 Ciclo 2: construção

O ciclo 2 produziu o pipeline assíncrono (OE2), a interface com mapa, gráficos e série histórica (OE3) e o baseline de eucalipto. A verificação de cada entrega foi observável: um upload retorna um resultado na tela; um talhão desenhado no mapa gera uma captura de tiles e uma análise vinculada; três tipos de análise aparecem na interface sem alteração do núcleo.

## 3.5 Ciclo 3: instrumentação e testes

O ciclo 3 adicionou os instrumentos que sustentam a avaliação: testes unitários da matemática de tiles e dos indicadores, seis testes de ponta a ponta com Playwright, um script de bench que mede a latência por etapa e o registro de `captureMs`, `startedAt` e `finishedAt` em cada análise.

## 3.6 Instrumentos de avaliação

Cada objetivo específico tem um instrumento e um critério, resumidos na Tabela 3.2.

**Tabela 3.2 – Critérios de avaliação por objetivo**

| Objetivo | Instrumento | Métrica | Critério de sucesso |
|---|---|---|---|
| OE1 | Inspeção do contrato e dos adaptadores | Número de rotas; conformidade dos três adaptadores | Três adaptadores conformes com duas rotas |
| OE2 | Script de bench (`apps/api/src/bench.ts`) | Latência de captura, fila, processamento e total, mediana e p95 | Tabela gerada com n ≥ 5 por tipo |
| OE3 | Testes E2E e capturas de tela | Seis fluxos verdes | `npx playwright test` sem falha |
| OE4 | Diff do repositório ao adicionar cada tipo | Linhas alteradas no núcleo (`apps/api/src`) | Zero linhas para o pipeline |
| OE5 (usabilidade) | Questionário SUS após tarefas guiadas | Pontuação SUS média e por participante | Reportar a média com comparação à referência de 68 (SAURO; LEWIS, 2016) |
| OE5 (desempenho) | Mesmo bench de OE2 | Mediana total por tipo | Reportar e interpretar à luz dos limites de Nielsen (1993) |
| Baseline | Contagem manual em talhão real | Erro absoluto e relativo | Reportar; não há meta prévia |

### 3.6.1 SUS

O SUS (BROOKE, 1996) será aplicado a 5 a 8 participantes, colegas de curso e professores, após a execução de um roteiro de tarefas na plataforma. As tarefas, o termo de consentimento e a planilha de cálculo estão em `docs/avaliacao/`. A pontuação é calculada conforme Brooke (1996): para itens ímpares, subtrai-se 1 da resposta; para itens pares, subtrai-se a resposta de 5; a soma é multiplicada por 2,5. A interpretação usa a média de referência de 68 (SAURO; LEWIS, 2016) e a escala de adjetivos de Bangor, Kortum e Miller (2009).

### 3.6.2 Bench de latência

O script `npm run bench`, executado em `apps/api`, dispara `BENCH_RUNS` análises (padrão 5) de cada tipo registrado no talhão `BENCH_PLOT_NAME` (padrão "Eucalipto Norte", dos dados de demonstração) e calcula, para cada execução, cinco medidas: `captureMs` (download e montagem dos tiles, registrado pela API nos parâmetros da análise), `queueMs` (de `createdAt` a `startedAt`), `processMs` (de `startedAt` a `finishedAt`), `totalMs` (soma de captura, fila e processamento) e `wallMs` (tempo observado pelo cliente, incluindo o polling de 500 ms do próprio script). O resumo usa mediana e percentil 95 por posto mais próximo. Os dados brutos ficam em `apps/api/bench/<timestamp>.json`.

### 3.6.3 Contagem manual

Para medir o erro do baseline, um talhão real de eucalipto será contado manualmente sobre a mesma imagem capturada pela plataforma, e o resultado será comparado ao valor devolvido pelo adaptador. O erro absoluto é a diferença entre as contagens; o erro relativo é essa diferença dividida pela contagem manual. O protocolo da contagem manual está em `docs/avaliacao/`.

### 3.6.4 Contagem de linhas alteradas

Para OE4, a evidência é a diferença no repositório entre o estado anterior e o posterior à adição de cada tipo de análise, restrita a `apps/api/src`. O método e o resultado estão na Seção 6.1.

## 3.7 Ambiente

O ambiente de desenvolvimento e avaliação é uma estação Windows 11 com Docker Desktop. Todos os serviços rodam em contêineres definidos em `docker-compose.yml`: PostgreSQL 17 com PostGIS 3.5, a API em Node.js 24, o frontend em Vite, e três adaptadores em Python 3.12. As versões das bibliotecas estão na Seção 5.1. Os testes de ponta a ponta rodam em Chromium, via Playwright, contra a pilha completa no ar. `[RESULTADO PENDENTE: especificação da máquina usada no bench, com CPU, memória e versão do Docker Desktop]`

## 3.8 Limitações metodológicas

Três limitações são reconhecidas desde já. A amostra do SUS, de 5 a 8 pessoas, fica abaixo da faixa de 8 a 12 na qual Tullis e Stetson (2004) observaram convergência. Os participantes serão colegas e professores, não produtores rurais, o que afeta a validade externa da medida de usabilidade. O bench mede uma única máquina, com um único trabalhador e sem concorrência, e a fonte de tiles é um serviço externo cuja latência varia. Essas limitações são retomadas na Seção 6.6.
