# Talhão Vista: painel web de apoio à decisão para o monitoramento de talhões de eucalipto e reservatórios de irrigação por imagens de satélite

> Artigo de desenvolvimento de sistema. Trabalho de Conclusão de Curso, Engenharia de Sistemas. Versão de 20 de outubro de 2026. O texto descreve o sistema como está no repositório nessa data; caminhos de arquivo são relativos à raiz do repositório. Marcadores `[REF NECESSÁRIA]` e `[RESULTADO PENDENTE]` indicam o que falta antes da versão final e estão listados na seção "Pendências do autor".

## Resumo

Modelos de análise de imagens de satélite devolvem números, como a quantidade de árvores de um talhão ou o volume de água de um reservatório, mas um número isolado não apoia a decisão de quem administra a propriedade. Este trabalho apresenta o Talhão Vista, um painel web de apoio à decisão que integra, numa única interface, os resultados de modelos de análise de imagem desenvolvidos de forma independente por outros integrantes de um grupo de pesquisa. O painel foi construído com Design Science Research, em ciclos de projeto, demonstração e avaliação, com requisitos levantados junto ao orientador. A contribuição está em duas frentes. A primeira é um contrato de integração mínimo, descrito em OpenAPI, com duas rotas HTTP, que permite acoplar qualquer modelo ao painel por uma linha de configuração, sem alterar o núcleo. A segunda é a interface, que transforma a série histórica de cada área em indicadores interpretados, com alertas, projeção linear de tendência, estimativa de produção de madeira, cruzamento das recargas de reservatório com a chuva da região e cadastro de áreas por desenho no mapa ou importação de CSV. O sistema opera dois tipos de área, talhão de eucalipto e reservatório de irrigação, exibe uma cena CBERS-4A de 2 m do catálogo aberto do INPE e é executado por Docker Compose. A avaliação prevista combina medição de latência por etapa do pipeline e teste de usabilidade com 5 a 8 participantes usando o questionário SUS, em novembro de 2026; seus resultados ainda não foram coletados e estão marcados como pendentes.

**Palavras-chave:** apoio à decisão; sensoriamento remoto; CBERS-4A; integração de sistemas; eucalipto; usabilidade.

## Abstract

Satellite image analysis models return numbers, such as the number of trees in a stand or the water volume of a reservoir, but an isolated number does not support the decisions of whoever manages the property. This paper presents Talhão Vista, a web decision-support dashboard that integrates, in a single interface, the results of image analysis models developed independently by other members of a research group. The dashboard was built with Design Science Research, in cycles of design, demonstration and evaluation, with requirements elicited from the advisor. The contribution is twofold. The first is a minimal integration contract, described in OpenAPI, with two HTTP routes, which allows any model to be attached to the dashboard through one configuration line, without changing the core. The second is the interface, which turns the historical series of each area into interpreted indicators, with configurable thresholds, alerts, linear trend projection, estimated wood production, cross-referencing of reservoir refills with regional rainfall, and area registration by drawing on the map or importing a CSV file. The system handles two kinds of area, eucalyptus stands and irrigation reservoirs, displays a 2 m CBERS-4A scene obtained from INPE's open catalog, and runs under Docker Compose. The planned evaluation combines per-stage latency measurement of the pipeline and a usability test with 5 to 8 participants using the SUS questionnaire, in November 2026. Evaluation results have not yet been collected and are marked as pending.

**Keywords:** decision support; remote sensing; CBERS-4A; systems integration; eucalyptus; usability.

## 1 Introdução

### 1.1 Contexto

A silvicultura de eucalipto é uma das principais atividades florestais do Brasil: 8,1 milhões de hectares plantados em 2024, com produtividade média de 34,4 m³ por hectare ao ano (IBÁ, 2026). Minas Gerais concentra parcela expressiva dessa área, em regiões como o Vale do Jequitinhonha, onde se situa a propriedade de referência dos dados de demonstração deste trabalho. `[REF NECESSÁRIA: fonte com a área plantada de eucalipto em Minas Gerais, por exemplo o relatório anual da IBÁ ou a AMIF]`

O acompanhamento dessas áreas por imagem de satélite tornou-se viável com a distribuição aberta de imagens orbitais. O CBERS-4A, operado pelo Instituto Nacional de Pesquisas Espaciais (INPE), produz imagens com 2 m de resolução na banda pancromática e 8 m nas multiespectrais da câmera WPM (INPE, 2026b), acessíveis sem custo por um catálogo STAC (INPE, 2026c). Serviços comerciais de mapas oferecem, em paralelo, mosaicos de satélite em tiles com resolução submétrica.

A extração de informação dessas imagens depende de modelos de visão computacional especializados. No grupo em que este trabalho se insere, cada modelo é desenvolvido por uma pessoa diferente, em seu próprio Trabalho de Conclusão de Curso: um conta árvores em talhões de eucalipto, outro estima o volume de água em reservatórios de irrigação. Esses modelos recebem uma imagem e devolvem um número. A este trabalho coube o painel no qual esses números se tornam informação para quem decide.

### 1.2 Problema

Dois problemas motivam o trabalho. O primeiro é de comunicação: um número solto não apoia decisão. Saber que um talhão tem 1.480 árvores não diz se o plantio está dentro do esperado, nem quanta madeira ele deve render. Saber que um reservatório tem 6.500 m³ não diz por quantos dias ainda é possível irrigar, nem quando ele esvazia no ritmo atual, nem se a chuva prevista repõe o que foi consumido.

O segundo problema é de integração: os modelos são heterogêneos, escritos por pessoas diferentes, em prazos descasados, e podem não ficar prontos ao mesmo tempo. Se o painel conhecesse os detalhes de cada modelo, cada modelo novo exigiria alteração do painel, e o painel não poderia ser construído nem avaliado antes de os modelos existirem.

A pergunta de pesquisa é, portanto: como apresentar, numa única interface, os resultados de análises de imagens feitas por modelos diferentes, de forma que um usuário não técnico entenda a situação de cada área e saiba quando agir, sem que o painel precise ser alterado para cada modelo novo?

### 1.3 Objetivos

O objetivo geral é projetar, implementar e avaliar um painel web de apoio à decisão que exiba, interprete e acompanhe no tempo os resultados de modelos de análise de imagem de satélite para talhões de eucalipto e reservatórios de irrigação.

Os objetivos específicos, com a evidência prevista para cada um, são:

| Código | Objetivo específico | Evidência |
|---|---|---|
| OE1 | Definir um contrato de integração, em OpenAPI, que qualquer modelo de análise implementa com duas rotas HTTP | `contracts/adapter.openapi.yaml`; guia `docs/integracao-colegas.md`; Seção 4.3 |
| OE2 | Implementar um pipeline assíncrono de análise, com captura da imagem da área, fila, acompanhamento de status e histórico | `apps/api/src`; medição de latência por etapa (Seção 5.3) |
| OE3 | Construir uma interface com mapa georreferenciado, gráficos de evolução, indicadores interpretados, alertas e projeção de tendência por área | `apps/web/src`; figuras da Seção 5.1 |
| OE4 | Demonstrar a extensibilidade do núcleo com dois tipos de área e dois tipos de análise, um deles substituível pelo modelo de um colega sem alterar o núcleo | Seção 5.2 |
| OE5 | Avaliar a usabilidade do painel com o questionário SUS e tarefas observadas | Protocolo em `docs/avaliacao/`; Seção 5.4 |

### 1.4 Delimitação

A precisão dos modelos de análise, isto é, se a contagem de árvores ou o volume estimado estão corretos, é objeto dos trabalhos dos colegas e não é avaliada aqui. Este trabalho avalia se o painel comunica bem o que os modelos devolvem e se a integração funciona por contrato. O sistema é executado localmente, com um único usuário e sem autenticação. A projeção exibida é uma extrapolação linear da série histórica de cada área, não um modelo preditivo, e o texto evita esse termo.

### 1.5 Organização

A Seção 2 apresenta a fundamentação e os trabalhos relacionados. A Seção 3 descreve o método. A Seção 4 descreve o desenvolvimento do sistema: requisitos, arquitetura, contrato, modelo de dados, servidor do painel, interface, camada CBERS-4A, simuladores, testes e execução. A Seção 5 apresenta os resultados, incluindo o sistema em funcionamento, a extensibilidade, o desempenho preliminar, o plano de avaliação de usabilidade e as limitações. A Seção 6 conclui e aponta trabalhos futuros.

## 2 Fundamentação e trabalhos relacionados

### 2.1 Sensoriamento remoto e o CBERS-4A

Sensoriamento remoto é a obtenção de informação sobre a superfície terrestre por sensores embarcados em plataformas orbitais ou aéreas. Para o monitoramento agrícola e florestal, duas propriedades do sensor são determinantes: a resolução espacial, que define o menor objeto distinguível, e a resolução temporal, que define a frequência de revisita. `[REF NECESSÁRIA: livro-texto de sensoriamento remoto em português para a definição das resoluções, por exemplo Jensen ou Novo]`

O programa CBERS (China-Brazil Earth Resources Satellite) é a principal fonte brasileira de imagens orbitais de distribuição aberta. O CBERS-4A, lançado em dezembro de 2019, carrega a câmera WPM, que produz imagens pancromáticas com 2 m de resolução e multiespectrais com 8 m em quatro bandas, com faixa de 92 km e revisita de 31 dias (INPE, 2026a; 2026b). Os produtos são distribuídos pelo INPE em níveis de processamento 2 e 4, e podem ser consultados por um serviço STAC (INPE, 2026c). A especificação STAC (SpatioTemporal Asset Catalog) define uma estrutura comum para descrever e catalogar ativos espaço-temporais, isto é, arquivos com informação sobre a Terra num lugar e instante determinados (STAC, 2026). Com ela, uma cena pode ser localizada por área e data e lida parcialmente pela rede, sem download do arquivo inteiro, usando leitura por intervalos HTTP do GDAL (GDAL, 2026a).

Serviços de mapas na web distribuem imagens no esquema de tiles conhecido como *slippy map*: a superfície é projetada em Web Mercator e dividida, em cada nível de zoom *z*, em 2^z × 2^z tiles de 256 × 256 pixels. A resolução no equador é 40.075.016,686 / (256 × 2^z) metros por pixel, multiplicada pelo cosseno da latitude em outras posições (OPENSTREETMAP WIKI, 2026a; 2026b). Em zoom 18, isso resulta em cerca de 0,57 m por pixel na latitude dos dados de demonstração. O serviço Esri World Imagery, usado como fonte padrão de captura, exige atribuição e restringe o uso comercial (ESRI, 2026a; 2026b); o uso neste trabalho é acadêmico.

### 2.2 Painéis de apoio à decisão agrícola

Um painel de apoio à decisão apresenta, de forma consolidada, os indicadores de que o gestor precisa para agir. No contexto agrícola, isso envolve mapa com as áreas monitoradas, série temporal por área e alertas por limiar. Princípios de projeto para esse tipo de interface foram levantados durante o trabalho em páginas de produtos e guias de design, documentados no cabeçalho de `apps/web/src/index.css`, e orientaram decisões como três níveis de leitura (resumo, contexto, detalhe), status sempre com texto e não só cor, e frase de interpretação para cada métrica. `[REF NECESSÁRIA: artigo acadêmico sobre painéis de apoio à decisão na agricultura ou silvicultura, de preferência com avaliação de usabilidade, para sustentar esta seção com fonte revisada por pares]`

### 2.3 Integração por contratos de API e adaptadores

Parnas (1972) propôs que a decomposição de um sistema em módulos deve esconder as decisões de projeto com maior probabilidade de mudar, de forma que cada módulo conheça apenas a interface dos demais. Meyer (1988) formulou o princípio aberto-fechado: um módulo deve estar aberto para extensão e fechado para modificação. No painel, a decisão escondida é a implementação de cada modelo de análise, e o módulo fechado é o núcleo do servidor, que só conhece o contrato.

Fielding (2000) definiu o estilo arquitetural REST, que orienta a construção de serviços sobre HTTP. A OpenAPI Specification 3.1.0 é um formato aberto para descrever interfaces HTTP de forma legível por pessoas e ferramentas (OPENAPI INITIATIVE, 2021). Um contrato OpenAPI permite que equipes independentes implementem e consumam a mesma interface sem compartilhar código. Hohpe e Woolf (2003) catalogaram padrões de integração por mensagens; dois deles sustentam o pipeline deste trabalho: o canal ponto a ponto, em que cada mensagem é consumida por exatamente um receptor, e os consumidores concorrentes. O PostgreSQL oferece a cláusula `SKIP LOCKED`, que faz uma consulta pular linhas bloqueadas em vez de esperar, semântica indicada pela documentação para tabelas usadas como fila (POSTGRESQL GLOBAL DEVELOPMENT GROUP, 2026).

### 2.4 Projeção de tendência por regressão linear

A regressão linear simples por mínimos quadrados ajusta uma reta *y = a + bx* a um conjunto de pontos, minimizando a soma dos quadrados dos resíduos. A inclinação *b* é a razão entre a covariância de *x* e *y* e a variância de *x*. Prolongar a reta além do último ponto observado produz uma projeção de tendência: a data em que o valor atingiria um alvo, se o ritmo recente se mantivesse. Trata-se de uma extrapolação, válida apenas enquanto a hipótese de ritmo constante se sustenta, e não de um modelo preditivo. `[REF NECESSÁRIA: livro de estatística básica para a regressão linear simples, por exemplo Montgomery e Runger ou Bussab e Morettin]`

### 2.5 Avaliação de usabilidade com o SUS

A norma ISO 9241-11:2018 define usabilidade como a medida em que um sistema pode ser usado por usuários específicos para atingir objetivos específicos com eficácia, eficiência e satisfação num contexto de uso (ISO, 2018). O System Usability Scale (SUS), proposto por Brooke (1996), é um questionário de dez itens em escala de cinco pontos, alternadamente positivos e negativos, que produz uma pontuação de 0 a 100. Lewis (2018) revisa três décadas de uso do instrumento e confirma sua confiabilidade. Sauro (2011) situa a média de referência em 68 pontos; Bangor, Kortum e Miller (2008) propõem faixas de aceitabilidade e, em 2009, uma escala de adjetivos correlacionada à pontuação. Lourenço, Carmona e Lopes (2022) traduziram e adaptaram o SUS para o português do Brasil, versão adotada neste trabalho.

Quanto à amostra, Nielsen (2000) estima que cinco participantes revelem cerca de 85% dos problemas de usabilidade de um projeto, e Tullis e Stetson (2004) observaram que a conclusão de um estudo com o SUS se estabiliza por volta de 12 participantes. Com 5 a 8 participantes, a parte qualitativa, os problemas observados, é o resultado mais sólido; a pontuação SUS é um indicativo. Nielsen (1993) estabelece limites de tempo de resposta de 0,1 s, 1 s e 10 s, usados aqui para interpretar as latências do pipeline.

### 2.6 Design Science Research

Hevner et al. (2004) caracterizam a ciência do projeto como a criação e avaliação de artefatos que resolvem problemas relevantes, e propõem diretrizes entre as quais a avaliação rigorosa da utilidade do artefato. Peffers et al. (2007) operacionalizam a DSR em seis atividades: identificação do problema, definição dos objetivos, projeto e desenvolvimento, demonstração, avaliação e comunicação, com iteração entre avaliação e projeto. Gregor e Hevner (2013) situam as contribuições numa matriz de maturidade do problema e da solução; este trabalho se posiciona como melhoria: um problema conhecido, a integração de modelos heterogêneos a uma interface de decisão, resolvido com técnicas conhecidas num arranjo específico.

### 2.7 Trabalhos relacionados

Painéis comerciais de monitoramento agrícola por satélite oferecem mapa, índices por talhão e série temporal, mas acoplam a interface aos próprios modelos e imagens do fornecedor. O diferencial deste trabalho é a separação entre o painel e os modelos, por contrato, de modo que o painel exista e seja avaliado antes de os modelos ficarem prontos e aceite modelos de terceiros sem alteração. `[REF NECESSÁRIA: dois ou três trabalhos acadêmicos de monitoramento florestal ou de reservatórios por sensoriamento remoto com interface web, para comparação direta]`

## 3 Método

### 3.1 Design Science Research aplicada

O trabalho adota a DSR porque o resultado é um artefato, o painel, cuja utilidade deve ser avaliada. A Tabela 1 mapeia as atividades de Peffers et al. (2007) ao que foi executado.

**Tabela 1. Atividades de DSR e sua execução**

| Atividade | Execução | Produto |
|---|---|---|
| Identificação do problema | Cenário do grupo: modelos de pessoas diferentes, prazos descasados, número solto não apoia decisão | Seção 1.2 |
| Objetivos da solução | OE1 a OE5, cada um com evidência observável | Seção 1.3 |
| Projeto e desenvolvimento | Ciclo 1: contrato e simuladores. Ciclo 2: pipeline, mapa, indicadores, projeção. Ciclo 3: revisão com o orientador em 20/10/2026, dois tipos de área, CSV, madeira, chuva, cena CBERS-4A | Seção 4 |
| Demonstração | Execução por Docker Compose com dados de demonstração de 10 semanas | Seções 4.11 e 5.1 |
| Avaliação | Extensibilidade, latência por etapa e usabilidade com SUS | Seção 5 |
| Comunicação | Este artigo e o repositório | |

Os ciclos tiveram retorno entre avaliação e projeto. O ciclo 3 é o exemplo mais claro: a reunião com o orientador em 20 de outubro de 2026 alterou o escopo do artefato depois de o ciclo 2 estar demonstrável.

### 3.2 Requisitos levantados com o orientador

Na reunião de 20 de outubro de 2026, o orientador pediu seis mudanças, registradas em `docs/mudancas-orientador-2026-10-20.md`: gráfico de evolução ao longo do tempo; cadastro de talhão por envio de CSV com as coordenadas; estimativa da produção de madeira; talhões predefinidos, válido também para os reservatórios; para reservatórios, percentual do conjunto, tendência de esvaziamento, tendência de chuva e quanto cada chuva encheu; e remoção do tipo café, por não ser conexo ao tema. Todas foram implementadas e aparecem nos requisitos funcionais da Seção 4.1. A remoção do café reduziu o sistema a dois tipos de área, o que simplificou a interface: cada tipo de área tem um único tipo de análise, e a tela nunca pede ao usuário que escolha o tipo.

### 3.3 Ferramentas

O servidor do painel é escrito em TypeScript com Fastify 5, validação por Zod 4, cliente PostgreSQL `pg` e processamento de imagem com `sharp`. O banco é PostgreSQL 17 com PostGIS 3.5. A interface é React 19 com Vite 8, TanStack Query 5, Leaflet 1.9 e Recharts 3. Os simuladores e o adaptador de referência são Python 3.12 com FastAPI. A camada CBERS-4A usa o GDAL em contêiner. Os testes usam o executor nativo do Node (`node:test`) e o Playwright 1.64. Tudo é executado por Docker Compose. As versões declaradas estão em `apps/api/package.json` e `apps/web/package.json`.

### 3.4 Critérios de avaliação por objetivo

**Tabela 2. Instrumento e critério por objetivo**

| Objetivo | Instrumento | Métrica | Critério |
|---|---|---|---|
| OE1 | Inspeção do contrato e dos adaptadores | Rotas do contrato; conformidade dos adaptadores | Dois adaptadores conformes com duas rotas |
| OE2 | Script `npm run bench` | Latência de captura, fila, processamento e total; mediana e p95 | Tabela com n ≥ 5 por tipo |
| OE3 | Testes E2E e capturas de tela | Fluxos verdes | `npx playwright test` sem falha |
| OE4 | Diff do repositório ao trocar ou acrescentar adaptador | Linhas alteradas em `apps/api/src` | Zero para o pipeline (nível 1) |
| OE5 | SUS e tarefas observadas | Pontuação SUS; taxa de conclusão, tempo e erros por tarefa | Relatar frente à referência de 68 e às faixas de Bangor, Kortum e Miller (2008) |

## 4 Desenvolvimento do sistema

### 4.1 Requisitos funcionais

**Tabela 3. Requisitos funcionais**

| Código | Requisito | Origem | Onde está |
|---|---|---|---|
| RF01 | Cadastrar área desenhando o polígono no mapa, com nome e tipo (eucalipto ou reservatório) | Ciclo 2 | `apps/web/src/DrawPlotForm.tsx`, `MapView.tsx` |
| RF02 | Cadastrar várias áreas por importação de CSV no formato do Excel brasileiro, com pré-visualização e resultado por área | Orientador, 20/10 | `apps/web/src/csv.ts`, `CsvImport.tsx` |
| RF03 | Disparar a análise de uma área pela imagem de satélite, sem seletor de tipo | Ciclo 2; simplificado no ciclo 3 | `POST /api/plots/:id/analyses` |
| RF04 | Enviar uma imagem própria para análise avulsa | Ciclo 1 | `POST /api/analyses` |
| RF05 | Acompanhar o status da análise (na fila, processando, concluída, falhou) e consultar o histórico com filtros | Ciclo 2 | `apps/web/src/views/AnalysesView.tsx` |
| RF06 | Exibir a série histórica de cada área em gráfico, com tendência e projeção | Orientador, 20/10 | `GET /api/plots/:id/insights`, `SeriesChart.tsx` |
| RF07 | Calcular indicadores interpretados com limiares e frase explicativa; gerar alertas | Ciclo 2 | `apps/api/src/insights.ts` |
| RF08 | Estimar a produção de madeira do talhão com fator configurável | Orientador, 20/10 | `insights.ts` |
| RF09 | Para reservatórios: percentual do conjunto, autonomia, data de esvaziamento, recargas e chuva da região | Orientador, 20/10 | `insights.ts`, `weather.ts`, `ReservoirSection.tsx` |
| RF10 | Configurar por área a densidade planejada, o volume por árvore, a capacidade e o consumo diário | Ciclo 2 e 3 | `PATCH /api/plots/:id` |
| RF11 | Desenhar as detecções do modelo sobre a área no mapa, com liga/desliga | Ciclo 2 | `apps/web/src/overlay.ts` |
| RF12 | Exibir a cena CBERS-4A da região como camada do mapa | Ciclo 3 | `data/cbers/extrair.sh`, `mapLayers.ts` |
| RF13 | Excluir área com confirmação, apagando análises e imagens | Ciclo 2 | `DELETE /api/plots/:id` |
| RF14 | Descobrir os modelos disponíveis no boot e recusar análise incompatível com o tipo da área | Ciclo 1 e 3 | `adapters.ts`, `plots.ts` |

### 4.2 Arquitetura

O sistema é composto por quatro tipos de serviço num único `docker-compose.yml`: a interface web, o servidor do painel (que inclui o trabalhador de análises), o banco de dados e os adaptadores de análise. A Figura 1 mostra os componentes.

**Figura 1. Componentes do sistema**

```mermaid
flowchart LR
  subgraph browser[Navegador]
    web[web: React + Leaflet + Recharts]
  end
  subgraph core[Servidor do painel, apps/api]
    api[api: Fastify + TypeScript]
    worker[worker: polling 1 s]
    db[(PostgreSQL 17 + PostGIS 3.5)]
    fs[/data/uploads e data/cbers/tiles/]
  end
  subgraph adapters[Adaptadores, contrato adapter.openapi.yaml]
    euc[adapter-eucalyptus: Python, hoje baseline OpenCV, amanhã modelo do colega]
    pool[adapter-pool: Python, simulador]
  end
  tiles[(Tiles XYZ: Esri World Imagery)]
  meteo[(Open-Meteo)]

  web -- HTTP /api --> api
  api -- SQL --> db
  api -- PNG e tiles --> fs
  api -- GET tiles --> tiles
  api -- GET precipitação --> meteo
  api -. mesmo processo .-> worker
  worker -- UPDATE ... FOR UPDATE SKIP LOCKED --> db
  worker -- POST /analyze --> euc
  worker -- POST /analyze --> pool
  api -- GET /health no boot --> euc
  api -- GET /health no boot --> pool
```

O servidor do painel conhece apenas duas coisas sobre os modelos: a lista de URLs em `ADAPTER_URLS` e o contrato. Linguagem, biblioteca, algoritmo e imagem usada são decisões escondidas de cada adaptador, no sentido de Parnas (1972). A Figura 2 mostra a sequência de uma análise de área, que é o fluxo principal.

**Figura 2. Sequência de uma análise de área**

```mermaid
sequenceDiagram
  autonumber
  participant W as web
  participant A as api (rota)
  participant T as tiles XYZ
  participant DB as PostgreSQL
  participant K as worker
  participant AD as adaptador

  W->>A: POST /api/plots/:id/analyses { type }
  A->>DB: SELECT bbox, área e kind da área
  A->>A: recusa 400 se type não corresponde ao kind
  A->>T: GET tiles z=18 que cobrem o bbox (paralelo, máx. 120)
  T-->>A: PNGs 256x256
  A->>A: mosaico + recorte do bbox (sharp), metersPerPixel, captureMs
  A->>DB: INSERT analyses (status='queued', params)
  A-->>W: 202 { id, status: 'queued' }
  loop a cada 1 s enquanto houver análise pendente
    W->>A: GET /api/analyses?plotId=...
  end
  loop a cada 1 s
    K->>DB: UPDATE ... SET status='running' WHERE id = (SELECT ... 'queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *
  end
  K->>AD: POST /analyze (multipart: image, params), timeout 5 min
  AD-->>K: AnalysisResult
  K->>K: valida com Zod contra o contrato
  K->>DB: UPDATE status='done', result, finished_at
  W->>A: GET /api/plots/:id/insights
  A-->>W: série, tendência, projeção, indicadores, recargas
```

### 4.3 Contrato de adaptador (OE1)

O contrato, em `contracts/adapter.openapi.yaml`, tem exatamente duas rotas. `GET /health` identifica o adaptador com `type` (identificador do tipo de análise, `eucalyptus_count` ou `pool_capacity`), `name` e `version`. `POST /analyze` recebe `multipart/form-data` com a imagem e um campo opcional `params`, string JSON com o contexto que o painel conhece: a caixa envolvente da área (`bbox`), a área em hectares e a resolução em metros por pixel. A resposta é um `AnalysisResult` com `summary` obrigatório (`metric`, `value`, `unit` e `error` opcional, a margem de erro na mesma unidade), `detections` opcionais em pixels da imagem enviada e `overlay_png_base64` opcional.

Três decisões caracterizam o contrato. A generalidade do `summary` permite ao núcleo tratar qualquer tipo da mesma maneira: a série histórica de uma área é a sequência de `summary.value` no tempo. O envio da imagem por valor, e não por referência, evita que o adaptador precise de acesso ao disco ou a um serviço de objetos. E o `bbox` em `params` permite que um modelo ignore a imagem enviada e recorte a própria cena, por exemplo uma cena CBERS-4A, o que foi combinado com os colegas no guia `docs/integracao-colegas.md`. Um adaptador em FastAPI cabe em poucas dezenas de linhas; `adapters/stub/main.py` é o exemplo funcional.

### 4.4 Modelo de dados

O esquema é criado por `migrate()` em `apps/api/src/db.ts` no boot, com instruções idempotentes. Há duas tabelas.

**Tabela 4. Tabelas `plots` e `analyses`**

| Tabela | Coluna | Tipo | Observação |
|---|---|---|---|
| `plots` | `id` | `uuid` | chave primária |
| `plots` | `name` | `text` | nome da área |
| `plots` | `kind` | `text` | `CHECK (kind IN ('eucalyptus', 'reservoir'))`; linhas anteriores à migração recebem `eucalyptus` |
| `plots` | `geom` | `geometry(Polygon, 4326)` | polígono em WGS 84, via PostGIS |
| `plots` | `settings` | `jsonb` | configurações do produtor, padrão `{}` |
| `analyses` | `id`, `type`, `status` | `uuid`, `text`, `text` | status `queued`, `running`, `done` ou `failed` |
| `analyses` | `plot_id` | `uuid` | FK para `plots` com `ON DELETE CASCADE`; nulo em análise avulsa |
| `analyses` | `image_path`, `params` | `text` | imagem em disco e metadados da captura |
| `analyses` | `result`, `error` | `jsonb`, `text` | resultado conforme o contrato, ou mensagem de falha |
| `analyses` | `created_at`, `started_at`, `finished_at` | `timestamptz` | marcos usados pelo bench |

Há um índice em `(status, created_at)` para a consulta do trabalhador. A tabela `analyses` é ao mesmo tempo a fila e o histórico. A área em hectares não é armazenada: é calculada em cada consulta com `ST_Area(geom::geography) / 10000` (POSTGIS PROJECT, 2026). As configurações têm quatro chaves opcionais validadas por Zod: `expectedTreesPerHa` e `woodVolumePerTreeM3` para eucalipto; `poolCapacityM3` e `irrigationM3PerDay` para reservatório. O `PATCH` faz *merge* parcial com o operador `||` do JSONB. Cada tipo de área aceita um único tipo de análise, e a rota de análise responde 400 quando o tipo pedido não corresponde ao `kind` da área.

### 4.5 Servidor do painel (OE2)

**Descoberta.** No boot, `AdapterRegistry.discover` (`apps/api/src/adapters.ts`) chama `GET /health` de cada URL de `ADAPTER_URLS`, com tempo limite de 2 s e até 30 tentativas com 1 s de espera, para tolerar adaptadores que ainda estão subindo. Se um adaptador não responder ou se dois declararem o mesmo `type`, o processo falha no boot. A rota `GET /api/analysis-types` devolve a lista descoberta.

**Captura de tiles.** A função `captureBbox` (`apps/api/src/tiles.ts`) converte os cantos do bbox em coordenadas de tile no zoom 18, baixa os tiles em paralelo com tempo limite de 15 s cada, monta o mosaico com `sharp` e recorta exatamente o bbox. Áreas que exigem mais de 120 tiles são recusadas com 400. O zoom 18 foi escolhido porque, a cerca de 0,6 m por pixel, uma copa de eucalipto de 4 a 6 m ocupa de 7 a 10 pixels. O tempo de captura é gravado em `params.captureMs`.

**Fila e trabalhador.** A rota grava a imagem em disco, insere a análise com `status = 'queued'` e responde 202 sem esperar o modelo. `startWorker` (`apps/api/src/worker.ts`) executa a cada 1 s uma única instrução SQL que seleciona a análise mais antiga em fila, bloqueia a linha com `FOR UPDATE SKIP LOCKED`, muda o status para `running` e a devolve. A instrução é atômica, de modo que vários trabalhadores nunca pegariam o mesmo job (POSTGRESQL GLOBAL DEVELOPMENT GROUP, 2026), embora hoje haja um único trabalhador no processo do servidor. O trabalhador chama o adaptador com tempo limite de 5 min e valida a resposta com um esquema Zod derivado do contrato; resposta fora do contrato ou erro HTTP tornam a análise `failed` com a mensagem gravada. Usar a tabela como fila, em vez de um *broker* como Redis, dispensa um serviço de infraestrutura ao custo de não haver retentativa automática nem métricas de fila.

**Insights.** A rota `GET /api/plots/:id/insights` (`apps/api/src/plots.ts`) lê as análises concluídas da área em ordem cronológica e chama `buildTypeInsight` (`apps/api/src/insights.ts`), que devolve série, último valor, tendência, projeção, indicadores e, para reservatórios, recargas. A tendência é uma regressão linear simples com *x* em dias desde o primeiro ponto; `linearTrend` devolve `null` com menos de dois pontos. A projeção, em `projectWhen`, prolonga a reta a partir do último ponto observado até o alvo, e devolve `null` se a inclinação é zero ou se o alvo não está no futuro. Para reservatórios, o alvo é 0 m³, rotulado "Reservatório vazio", calculado só quando a inclinação é negativa. A Tabela 5 reproduz os indicadores e os limiares exatos do código.

**Tabela 5. Indicadores e limiares em `apps/api/src/insights.ts`**

| Tipo | Indicador | Cálculo | Status |
|---|---|---|---|
| eucalipto | Árvores por hectare | árvores / área | informativo |
| eucalipto | Densidade planejada | `expectedTreesPerHa`, padrão 1667 (espaçamento 3 × 2 m) | informativo |
| eucalipto | Falhas de plantio (%) | (planejada − observada) / planejada × 100 | < 10 ok; < 25 atenção; senão crítico |
| eucalipto | Produção estimada de madeira (m³) | árvores × `woodVolumePerTreeM3`, padrão 0,14 | informativo |
| eucalipto | Madeira por hectare (m³/ha) | madeira / área | informativo |
| reservatório | Nível (%) | volume / capacidade × 100; capacidade = `poolCapacityM3` ou o maior volume já medido | ≥ 50 ok; ≥ 25 atenção; senão crítico |
| reservatório | Autonomia de irrigação (dias) | volume / `irrigationM3PerDay`, só se configurado | ≥ 30 ok; ≥ 10 atenção; senão crítico |

Cada indicador carrega uma frase de interpretação (`hint`) e todo indicador em atenção ou crítico gera um alerta agregado no painel. Os limiares de falha, nível e autonomia são escolhas de projeto para demonstração, configuráveis apenas em parte (as referências, não os cortes), e devem ser calibrados com um agrônomo. `[REF NECESSÁRIA: critério técnico para faixas aceitáveis de falha de plantio em eucalipto]`

**Produção de madeira.** O fator padrão de 0,14 m³ por árvore está documentado no código como derivação: a produtividade média das florestas plantadas de eucalipto no Brasil é de 34,4 m³ por hectare por ano (IBÁ, 2026); em um ciclo de corte de aproximadamente sete anos, isso dá cerca de 241 m³/ha, que divididos por 1667 árvores por hectare (espaçamento 3 × 2 m, o mais adotado segundo a Embrapa Florestas, 2026) resultam em 0,14 m³ por árvore. O valor é uma ordem de grandeza, apresentado na interface como "estimativa configurável" e ajustável por talhão. A estimativa é por árvore contada, e não por hectare, para que as falhas de plantio reduzam a madeira esperada.

**Chuva e recargas.** `refillEvents` identifica cada intervalo entre duas análises consecutivas em que o volume subiu, com o ganho em m³. A rota `GET /api/plots/:id/weather`, só para reservatórios, consulta a Open-Meteo (OPEN-METEO, 2026), API gratuita e sem chave para uso não comercial, pedindo a precipitação diária no centroide da área para os últimos 90 dias e os próximos 7 dias de previsão. A resposta é validada por Zod, fica 6 h em cache de memória por área, com tempo limite de 10 s, e, sem rede, a rota responde 503 enquanto o restante do painel continua funcionando. `buildWeather` (`apps/api/src/weather.ts`) cruza cada recarga com a chuva dos dias do intervalo, calcula a razão m³ ganhos por mm (soma dos ganhos dividida pela soma das chuvas das recargas com chuva, uma média ponderada que não deixa uma recarga com pouca chuva distorcer o resultado), a chuva acumulada em 30 dias, a prevista em 7 dias e o ganho esperado nos próximos 7 dias como produto da previsão pela razão.

**Validação nas fronteiras.** Toda entrada externa passa por um esquema Zod antes de virar tipo: variáveis de ambiente no boot (`apps/api/src/env.ts`), corpo e parâmetros das rotas, resposta de `/health`, de `/analyze` e da Open-Meteo.

### 4.6 Interface (OE3)

A interface tem três vistas, acessíveis por uma barra lateral: Painel, Mapa e áreas, e Análises.

**Painel** (`apps/web/src/views/DashboardView.tsx`) abre com os alertas de todas as áreas e dois blocos. O de eucalipto mostra três cartões (madeira estimada somada, árvores por hectare como média ponderada pela área, falhas de plantio sobre o planejado total), uma tabela por talhão com minigráfico e um gráfico da madeira estimada no tempo. O de reservatórios mostra o volume e o percentual do conjunto, o percentual do conjunto no tempo e uma tabela por reservatório com nível, status e data projetada de esvaziamento. As agregações (`apps/web/src/dashboard/summary.ts`) somam séries de áreas diferentes dia a dia, usando para cada área o último valor medido até aquele dia e começando no primeiro dia em que todas têm medida, para que o total não suba só porque uma área entrou.

**Mapa e áreas** (`apps/web/src/views/MapPlotsView.tsx`) mostra o mapa Leaflet com os polígonos, um seletor de camadas e, ao selecionar uma área, o painel da área: botão "Analisar pela imagem de satélite", a seção do tipo com a frase de situação, gráficos, recargas e indicadores, as últimas análises com o controle do overlay de detecções, as configurações e a exclusão com confirmação. Para reservatórios, há dois gráficos alinhados no mesmo eixo de tempo, volume em cima e chuva diária embaixo com a previsão hachurada e a linha "hoje"; dois gráficos em vez de um eixo duplo, porque m³ e mm não têm escala comum. A frase de situação diz, por exemplo, "No ritmo atual de consumo, o reservatório esvazia por volta de <data>" e "Previsão de <mm> mm nos próximos 7 dias, o que deve repor cerca de <m³> m³". O gráfico de série desenha a projeção tracejada do último ponto medido até o alvo, com legenda.

**Importação por CSV** (`apps/web/src/csv.ts`, `CsvImport.tsx`) aceita o formato que o Excel brasileiro exporta: cabeçalho `nome;tipo;latitude;longitude`, separador `;` ou `,`, decimal com vírgula ou ponto, BOM removido, tipo com ou sem acento e em qualquer caixa. Uma linha por vértice, na ordem do contorno; linhas com o mesmo nome formam uma área; contorno fechado é aceito; mínimo de três vértices. O parser é puro e devolve, por área, os vértices, a área estimada em hectares e os erros por linha, mostrados numa pré-visualização antes do cadastro. As áreas válidas são enviadas em paralelo e o resultado é mostrado por área. O exemplo está em `docs/exemplo-areas.csv`.

**Dados e polling.** O frontend usa TanStack Query (`apps/web/src/queries.ts`). A lista de análises é reconsultada a cada 1 s enquanto houver análise pendente, e o polling é desligado quando não há. A chuva fica 30 min em cache e não é tentada de novo após 503.

**Direção visual e acessibilidade.** As decisões visuais estão documentadas no cabeçalho de `apps/web/src/index.css`: interface plana e calma em volta de um mapa escuro, cores saturadas reservadas a dados e status, três níveis de leitura, status sempre com texto e não só cor, cada métrica com valor, alvo, tendência e frase de interpretação, estados vazio, carregando e erro escritos com instrução, tipografia única com algarismos tabulares em tabelas e eixos. As cores das séries foram validadas para deficiência de visão de cores. Em acessibilidade, as vistas usam elementos semânticos, `aria-current` na navegação, `aria-expanded` nas seções recolhíveis, `role="alert"` e `role="status"` para erros e confirmações, rótulo em todo campo e foco visível.

### 4.7 Camada CBERS-4A

O mapa oferece, além do Esri World Imagery, a camada "CBERS-4A 22/06/2026 (INPE)", com a cena WPM sobre a região da fazenda. O script `data/cbers/extrair.sh`, executado no contêiner oficial do GDAL, lê pela rede apenas o recorte da cena `CBERS_4A_WPM_20260622_200_135_L4`, da coleção `CB4A-WPM-L4-DN-1` do catálogo STAC aberto do INPE (INPE, 2026c), com `gdal_translate` sobre `/vsicurl` e uma janela em graus, sem baixar a cena inteira nem exigir login. Em seguida faz a fusão pancromática da banda 0 (2 m) com as bandas 3, 2 e 1 (vermelho, verde e azul, 8 m) com `gdal_pansharpen` (GDAL, 2026b), converte os valores digitais de 10 bits para 8 bits com ganhos escolhidos visualmente para a cena e gera tiles XYZ dos zooms 12 a 17 com `gdal2tiles`. Os tiles são servidos pelo servidor do painel em `/api/cbers-tiles/` e a camada, em `apps/web/src/mapLayers.ts`, sobrepõe o CBERS ao Esri dentro dos limites do recorte, para o mapa não ficar vazio fora deles. A busca de outras cenas usa `POST /search` do mesmo STAC com `bbox` e `datetime`. Hoje a camada serve à visualização; a captura para análise continua usando os tiles comerciais, porque a 2 m uma copa de eucalipto ocupa de 2 a 3 pixels, o que dificulta a separação de copas (KE; QUACKENBUSH, 2011). Um modelo de colega que use a cena CBERS-4A pode recortá-la diretamente a partir do `bbox` recebido.

### 4.8 Simuladores e como o modelo de um colega entra

Enquanto os modelos dos colegas não ficam prontos, cada tipo de análise é atendido por um adaptador que segue o contrato. O reservatório usa o simulador `adapters/stub/main.py`, que devolve um volume determinístico a partir do hash SHA-256 da imagem, com margem de erro de 10% e uma detecção; a mesma imagem produz sempre o mesmo número, o que facilita testes e demonstrações. O eucalipto usa `adapters/eucalyptus/main.py`, um baseline clássico com OpenCV (índice de excesso de verde, limiar de Otsu e máximos locais da transformada de distância) que conta copas na imagem capturada e devolve as detecções e um overlay. Esse baseline existe apenas para que o painel tenha um exemplo com análise real da imagem até o modelo do colega chegar; a sua precisão não é avaliada neste trabalho.

Quando um colega entrega o modelo, ele sobe como um serviço HTTP que responde `GET /health` e `POST /analyze`, e a sua URL substitui a do simulador em `ADAPTER_URLS` no `docker-compose.yml`. Nenhuma tela, rota ou tabela muda. Se o modelo informar `error`, o painel mostra o valor com a margem; se devolver `detections`, o painel as desenha sobre o mapa. O guia de uma página para os colegas, com exemplo de `curl`, está em `docs/integracao-colegas.md`, e o prazo combinado para a integração é 12 de novembro de 2026.

### 4.9 Testes

Os testes unitários usam o executor nativo do Node e cobrem a lógica pura: a matemática de tiles (`tiles.test.ts`), os indicadores, a regressão, a projeção e as recargas (`insights.test.ts`), o cruzamento com a chuva (`weather.test.ts`), as estatísticas do bench (`bench.test.ts`), o parser de CSV (`csv.test.ts`) e as agregações do painel (`summary.test.ts`), somando 46 casos. Os testes de ponta a ponta, com Playwright contra a pilha completa no ar, cobrem sete fluxos: o painel separa reservatórios e eucalipto com alertas no topo; "Ver no mapa" abre a vista do mapa com a área selecionada; desenhar um reservatório e salvá-lo com o tipo; importar CSV com pré-visualização, cadastro das válidas e resultado por área; cada área roda a análise do seu tipo e ela aparece no histórico; o talhão mostra só os campos de eucalipto e salva a densidade planejada; e o upload de imagem própria chega a análise concluída. Os seletores são semânticos (`getByRole`, `getByLabel`), conforme a documentação do Playwright (MICROSOFT, 2026), e cada teste apaga o que cria.

### 4.10 Desempenho instrumentado

O script `npm run bench` (`apps/api/src/bench.ts`) dispara `BENCH_RUNS` análises (padrão 5) de cada tipo numa área compatível e calcula, por execução, cinco medidas em milissegundos: captura (`captureMs`, gravado pela rota), fila (`started_at − created_at`), processamento (`finished_at − started_at`), total e tempo observado pelo cliente. O resumo é a mediana e o percentil 95 por posto mais próximo; com n = 5 o p95 coincide com o máximo. Os dados brutos ficam em `apps/api/bench/<timestamp>.json`.

### 4.11 Execução

`docker compose up --build` sobe o banco, os dois adaptadores, o servidor do painel e a interface, com a interface em `http://localhost:5174` e o servidor em `http://localhost:3000`. `npm run seed` cria os dados de demonstração: dois talhões de eucalipto e quatro reservatórios numa fazenda ao norte de Itamarandiba (MG), ao longo da MG-214, com 10 semanas de histórico e datas relativas ao dia da execução. Os talhões têm 10 ha e 14 ha, com densidades em torno de 1550 e 1350 árvores por hectare, o que produz um caso "dentro do esperado" e um "em atenção"; os reservatórios têm capacidades de 6.000 a 15.000 m³, consumo diário configurado, esvaziamento semanal pela irrigação e duas ou três recargas, com níveis finais que produzem dois casos ok, um em atenção e um crítico. A opção `--reset` apaga tudo e recria, para uso antes de cada sessão de avaliação.

## 5 Resultados

### 5.1 Sistema em funcionamento

As figuras a seguir mostram o sistema com os dados de demonstração.

![Painel geral](img/painel.png)

**Figura 3. Vista Painel.** No topo, os alertas das áreas fora dos limites configurados. Abaixo, o bloco de eucalipto com os cartões de produção estimada de madeira, árvores por hectare e falhas de plantio, a tabela por talhão com status e minigráfico, e o gráfico da madeira estimada ao longo do tempo; em seguida, o bloco de reservatórios com o percentual do conjunto e a tabela por reservatório com a data projetada de esvaziamento.

![Painel de uma área](img/talhao.png)

**Figura 4. Painel de uma área na vista Mapa e áreas.** À esquerda, o mapa com os polígonos; à direita, a área selecionada com o botão de análise, a frase de situação, o gráfico da série com a projeção tracejada até o alvo, os indicadores com status em texto e cor, as últimas análises e o acesso às configurações.

![Importação por CSV](img/importar-csv.png)

**Figura 5. Importação de áreas por CSV.** Instruções com o formato esperado e um exemplo, o campo de arquivo e a pré-visualização com nome, tipo, número de vértices, área estimada e erros por linha, antes do cadastro.

![Cena CBERS-4A no mapa](img/cbers.png)

**Figura 6. Camada CBERS-4A no mapa.** A cena WPM de 22 de junho de 2026, com fusão pancromática a 2 m, sobre a região da fazenda, selecionada pelo seletor de camadas; fora dos limites do recorte, o mapa mostra o Esri World Imagery.

### 5.2 Extensibilidade (OE4)

Há dois níveis de extensibilidade, e a distinção é deliberada.

**Nível 1, pipeline genérico.** Descoberta, enfileiramento, captura, processamento, persistência, histórico, série e tendência. Trocar o simulador de reservatório pelo modelo do colega, ou o baseline de eucalipto pelo modelo do outro colega, altera apenas `ADAPTER_URLS` e o bloco de serviço no `docker-compose.yml`: zero linhas em `apps/api/src` e em `apps/web/src`. A evidência está no histórico do repositório: o adaptador de reservatório é o mesmo contêiner do simulador com uma variável de ambiente diferente.

**Nível 2, interpretação de domínio.** Um tipo de área novo, com indicadores, limiares e rótulos próprios, exige um `case` em `buildTypeInsight` (`apps/api/src/insights.ts`) e as entradas de rótulo em `apps/web/src/kinds.ts` e `format.ts`, além do valor novo na restrição `CHECK` da coluna `kind`. Essa separação é intencional: a interpretação de domínio, como qual percentual de falhas é aceitável, é conhecimento do painel e do produtor, não do modelo; movê-la para o adaptador tornaria o contrato maior e devolveria ao modelo uma responsabilidade de apoio à decisão. A remoção do café no ciclo 3 confirmou a localização: saíram um `case`, um perfil de simulador e um bloco do Compose, sem efeito nos tipos restantes.

### 5.3 Desempenho (OE2)

Medição feita em 20 de outubro de 2026 com `BENCH_RUNS=10`, em um notebook com processador Intel Core i5-13420H, 32 GB de memória, Windows 11 Pro e Docker 29.6.2, com toda a pilha em contêineres na mesma máquina, rede doméstica e o serviço de tiles da Esri como fonte das imagens. O arquivo bruto é `apps/api/bench/2026-10-20T18-28-40-135Z.json`. A captura inclui o download dos tiles; a fila é o tempo entre a criação da análise e o início do processamento; o processamento é a chamada ao adaptador; o total soma captura, fila e processamento.

**Tabela 6. Latência por etapa e por tipo (ms), n = 10 por tipo**

| Tipo | Etapa | Mediana (ms) | p95 (ms) |
|---|---|---:|---:|
| `eucalyptus_count` | captura | 183 | 1.240 |
| `eucalyptus_count` | fila | 616 | 903 |
| `eucalyptus_count` | processamento | 61 | 113 |
| `eucalyptus_count` | total | 854 | 2.211 |
| `pool_capacity` | captura | 74 | 436 |
| `pool_capacity` | fila | 617 | 927 |
| `pool_capacity` | processamento | 22 | 26 |
| `pool_capacity` | total | 706 | 1.007 |

Três leituras decorrem da tabela. A fila ficou entre 0 e 1.000 ms, com mediana em torno de 600 ms, custo direto do polling de 1 s do trabalhador, e não da carga. A captura depende da rede e do serviço de tiles: a primeira execução sobre a área levou 1.240 ms e as seguintes, com os tiles em cache do serviço, cerca de 180 ms, o que explica o p95 alto com a mediana baixa. O processamento do simulador mede o custo mínimo do contrato (transferência da imagem, hash e resposta); o do baseline de eucalipto mede um modelo de fato. Pelos limites de Nielsen (1993), um total abaixo de 1 s manteria o fluxo sem indicação de progresso; entre 1 e 10 s a interface deve mostrar status, o que ela faz com "Na fila" e "Processando"; acima de 10 s o usuário tende a mudar de tarefa, e a interface permite isso porque o histórico atualiza sozinho.

### 5.4 Avaliação de usabilidade (OE5)

**Método.** O protocolo completo está em `docs/avaliacao/01-protocolo-avaliacao-usabilidade.md`. De 5 a 8 participantes, sem contato prévio com o sistema, cumprem seis tarefas no notebook do autor, com os dados de demonstração, pensando em voz alta, sem ajuda do moderador. Mede-se, por tarefa, a conclusão sem ajuda, o tempo e os erros codificados (navegação, clique, leitura, vocabulário, desenho, estado). Ao final, cada participante responde à versão brasileira do SUS (LOURENÇO; CARMONA; LOPES, 2022) em papel, sem o moderador olhar, e a três perguntas abertas. A pontuação é calculada conforme Brooke (1996) e interpretada frente à média de referência de 68 (SAURO, 2011), às faixas de aceitabilidade (BANGOR; KORTUM; MILLER, 2008) e à escala de adjetivos (BANGOR; KORTUM; MILLER, 2009). As sessões estão previstas para 13 a 19 de novembro de 2026. `[RESULTADO PENDENTE: o roteiro de tarefas em docs/avaliacao/02-roteiro-tarefas.md ainda cita o talhão de café e três áreas; deve ser atualizado para os dois talhões e quatro reservatórios do seed atual antes da sessão piloto]`

**Tarefas.** Em linhas gerais: identificar no painel a área em situação mais crítica e justificar; abrir um reservatório e ler quando ele esvazia no ritmo atual; alterar a densidade planejada de um talhão e descrever o que mudou; cadastrar uma área e rodar uma análise; localizar no histórico a análise mais antiga de um reservatório e ler o volume; excluir a área criada.

**Tabela 7. Pontuação SUS por participante** `[RESULTADO PENDENTE]`

| Participante | Perfil | SUS |
|---|---|---:|
| P01 | | |
| P02 | | |
| ... | | |
| Média (desvio padrão) | | |
| Mediana (mín.–máx.) | | |

**Tabela 8. Desempenho por tarefa** `[RESULTADO PENDENTE]`

| Tarefa | Conclusão sem ajuda (n/N) | Tempo mediano (s) | Erros mais frequentes |
|---|---|---:|---|
| T1 Situação mais crítica | | | |
| T2 Esvaziamento do reservatório | | | |
| T3 Densidade planejada | | | |
| T4 Nova área e análise | | | |
| T5 Análise mais antiga | | | |
| T6 Excluir área | | | |

`[RESULTADO PENDENTE: achados qualitativos agrupados por tema, com a contagem de participantes em que cada um apareceu, e as correções feitas a partir deles]`

### 5.5 Limitações

- **Dados de demonstração simulados.** O volume dos reservatórios vem de um simulador determinístico e as séries do seed são sintéticas; só a contagem de eucalipto analisa de fato a imagem, por um baseline simples. Os participantes avaliam a interface e o fluxo, não a qualidade das análises, e o texto não sugere validação agronômica.
- **Modelos dos colegas ainda não integrados.** Até a data deste texto, nenhum modelo de colega foi ligado ao painel. Se algum não for entregue até 12 de novembro de 2026, o tipo correspondente permanece simulado e isso será registrado.
- **Amostra pequena e de conveniência.** De 5 a 8 participantes do círculo do autor, em sua maioria estudantes e professores de computação, não produtores. A pontuação SUS é indicativa; os achados qualitativos são o resultado principal.
- **Moderador é o autor.** Risco de viés de cortesia e de observação, mitigado pelo SUS respondido em papel sem o moderador olhar e pelas regras de intervenção do protocolo.
- **Ambiente controlado e sessão única.** Mede primeira impressão e aprendizado inicial, não uso continuado nem uso em campo.
- **Imagem de demonstração.** A captura para análise usa tiles comerciais com data e resolução não controladas; a cena CBERS-4A é exibida como camada, mas não é a usada na captura.
- **Um usuário, um trabalhador.** Sem autenticação, sem fila distribuída e com cache de chuva em memória; adequado ao escopo, não a produção.

## 6 Conclusão e trabalhos futuros

Este trabalho respondeu à pergunta de pesquisa com um artefato: um painel web que recebe, por um contrato mínimo de duas rotas, os números devolvidos por modelos de análise de imagem feitos por pessoas diferentes, e os transforma em informação para quem decide, com indicadores interpretados, alertas, série histórica, projeção linear de tendência, estimativa de produção de madeira e cruzamento de recargas com a chuva. Os objetivos OE1 a OE4 estão atendidos e evidenciados no repositório: o contrato existe e é exercitado por dois adaptadores; o pipeline assíncrono funciona com fila na própria tabela e acompanhamento de status; a interface tem mapa, gráficos, histórico, importação por CSV e cena CBERS-4A; e a extensibilidade de nível 1 é demonstrada pela troca de adaptador sem alterar o núcleo. O objetivo OE5, a avaliação de usabilidade, tem protocolo, roteiro, questionário e termo prontos, com sessões previstas para novembro de 2026, e seus resultados serão incorporados a este texto.

A contribuição não está na precisão de nenhum modelo, que pertence aos trabalhos dos colegas, mas na interface de apoio à decisão e na integração por contrato, que permitiram construir e avaliar o painel antes de os modelos existirem.

Como trabalhos futuros, registram-se: ligar os modelos dos colegas e, se houver margem de erro informada, exibi-la em todas as vistas; usar a cena CBERS-4A, ou outra cena de data controlada, também na captura para análise, com busca automática da cena mais recente no STAC do INPE; autenticação e múltiplos usuários; fila com retentativa e vários trabalhadores; calibração dos limiares dos indicadores com um agrônomo; repetir a avaliação de usabilidade após as correções e com produtores rurais; e um modelo de previsão treinado, que substitua a projeção linear onde houver dados suficientes.

## Referências

A lista completa, em formato ABNT aproximado com URL ou DOI e data de acesso, está em `docs/artigo/referencias.md` e deve ser incorporada a esta seção na formatação final.

## Pendências do autor

Marcadores de referência:

| Seção | Marcador |
|---|---|
| 1.1 | `[REF NECESSÁRIA: fonte com a área plantada de eucalipto em Minas Gerais]` |
| 2.1 | `[REF NECESSÁRIA: livro-texto de sensoriamento remoto em português para a definição das resoluções]` |
| 2.2 | `[REF NECESSÁRIA: artigo acadêmico sobre painéis de apoio à decisão na agricultura ou silvicultura]` |
| 2.4 | `[REF NECESSÁRIA: livro de estatística básica para a regressão linear simples]` |
| 2.7 | `[REF NECESSÁRIA: dois ou três trabalhos acadêmicos de monitoramento florestal ou de reservatórios com interface web]` |
| 4.5 | `[REF NECESSÁRIA: critério técnico para faixas aceitáveis de falha de plantio em eucalipto]` |

Marcadores de resultado:

| Seção | Marcador |
|---|---|
| 5.4 | `[RESULTADO PENDENTE: Tabela 7, pontuação SUS por participante]` |
| 5.4 | `[RESULTADO PENDENTE: Tabela 8, desempenho por tarefa]` |
| 5.4 | `[RESULTADO PENDENTE: achados qualitativos e correções]` |

Outras observações:

- **Fator de madeira.** Padrão de 0,14 m³ por árvore, derivado da produtividade média da IBÁ (2026), fonte que explicita "por ano". A página da Embrapa citada no código informa 41 m³ por hectare em ciclos de cerca de sete anos sem explicitar a base anual, por isso ficou apenas como fonte do espaçamento. Conferir com o orientador se a ordem de grandeza é aceitável.
- **Template da faculdade.** Este texto deve ser adaptado ao template da instituição (fonte, número de colunas, limite de páginas, formato das figuras e das referências) quando ele for informado. As figuras em `docs/artigo/img/` devem ser conferidas quanto à resolução mínima exigida.
- **Diagramas.** As Figuras 1 e 2 estão em Mermaid; exportar para imagem antes da formatação final.

## Referências
> Formato ABNT NBR 6023 aproximado; o aluno deve conferir pontuação, destaque do título do veículo e as exigências da instituição quanto a DOI e data de acesso. Entradas marcadas com (*) são documentação de software ou páginas institucionais sem autoria pessoal. As entradas reaproveitadas de `docs/monografia/referencias.md` foram verificadas em 16 de outubro de 2026; as novas (IBÁ, Embrapa Florestas, Open-Meteo, STAC, GDAL, INPE STAC, Lourenço et al., Nielsen 2000, Bangor et al. 2008, Sauro 2011) foram verificadas em 20 de outubro de 2026.

BANGOR, A.; KORTUM, P. T.; MILLER, J. T. An empirical evaluation of the System Usability Scale. **International Journal of Human-Computer Interaction**, v. 24, n. 6, p. 574-594, 2008. DOI: 10.1080/10447310802205776. Acesso em: 20 out. 2026.

BANGOR, A.; KORTUM, P. T.; MILLER, J. T. Determining what individual SUS scores mean: adding an adjective rating scale. **Journal of Usability Studies**, v. 4, n. 3, p. 114-123, 2009. Disponível em: https://dl.acm.org/doi/10.5555/2835587.2835589. Acesso em: 16 out. 2026.

BROOKE, J. SUS: a "quick and dirty" usability scale. In: JORDAN, P. W.; THOMAS, B.; WEERDMEESTER, B. A.; McCLELLAND, I. L. (ed.). **Usability evaluation in industry**. London: Taylor & Francis, 1996. p. 189-194. DOI: 10.1201/9781498710411-35. Acesso em: 16 out. 2026.

EMBRAPA FLORESTAS. **Perguntas e respostas**: eucalipto. Colombo: Embrapa Florestas, 2026. (*) Disponível em: https://www.embrapa.br/web/florestas/eucalipto/perguntas-e-respostas. Acesso em: 20 out. 2026.

ESRI. **Esri and data attribution**. ArcGIS Developers documentation, 2026a. (*) Disponível em: https://developers.arcgis.com/documentation/esri-and-data-attribution/. Acesso em: 16 out. 2026.

ESRI. **World Imagery**. ArcGIS Hub, 2026b. (*) Disponível em: https://hub.arcgis.com/datasets/esri::world-imagery/about. Acesso em: 16 out. 2026.

FIELDING, R. T. **Architectural styles and the design of network-based software architectures**. 2000. Tese (Doutorado em Information and Computer Science) – University of California, Irvine, 2000. Disponível em: https://ics.uci.edu/~fielding/pubs/dissertation/fielding_dissertation.pdf. Acesso em: 16 out. 2026.

GDAL. **GDAL Virtual File Systems**: /vsimem, /vsizip, /vsitar, /vsicurl. GDAL documentation, 2026a. (*) Disponível em: https://gdal.org/en/stable/user/virtual_file_systems.html. Acesso em: 20 out. 2026.

GDAL. **gdal_pansharpen**. GDAL documentation, 2026b. (*) Disponível em: https://gdal.org/en/stable/programs/gdal_pansharpen.html. Acesso em: 20 out. 2026.

GREGOR, S.; HEVNER, A. R. Positioning and presenting design science research for maximum impact. **MIS Quarterly**, v. 37, n. 2, p. 337-355, 2013. DOI: 10.25300/MISQ/2013/37.2.01. Disponível em: https://aisel.aisnet.org/misq/vol37/iss2/3/. Acesso em: 16 out. 2026.

HEVNER, A. R.; MARCH, S. T.; PARK, J.; RAM, S. Design science in information systems research. **MIS Quarterly**, v. 28, n. 1, p. 75-105, 2004. DOI: 10.2307/25148625. Disponível em: https://aisel.aisnet.org/misq/vol28/iss1/6/. Acesso em: 16 out. 2026.

HOHPE, G.; WOOLF, B. **Enterprise integration patterns**: designing, building, and deploying messaging solutions. Boston: Addison-Wesley, 2003. ISBN 978-0-321-20068-6. Disponível em: https://www.enterpriseintegrationpatterns.com/. Acesso em: 16 out. 2026.

IBÁ. **Setor de florestas plantadas fatura R$ 240 bilhões e bate recordes**. Indústria Brasileira de Árvores, 7 maio 2026. (*) Disponível em: https://iba.org/comunicacao/iba-na-midia/noticias/setor-de-florestas-plantadas-fatura-r-240-bilhoes-e-bate-recordes/. Acesso em: 20 out. 2026.

INPE. **Satélite CBERS-4A**. Portal de Dados Geoespaciais, Instituto Nacional de Pesquisas Espaciais, 2026a. (*) Disponível em: https://data.inpe.br/dados/satelite-cbers-4a/. Acesso em: 16 out. 2026.

INPE. **Câmeras imageadoras – CBERS 04A**. Instituto Nacional de Pesquisas Espaciais, 2026b. (*) Disponível em: https://www.gov.br/inpe/pt-br/programas/cbers/sobre-o-cbers-1/cbers-04a/cameras-imageadoras. Acesso em: 16 out. 2026.

INPE. **INPE STAC Server**: catálogo STAC 1.0.0 do Brazil Data Cube, coleção CB4A-WPM-L4-DN-1. Instituto Nacional de Pesquisas Espaciais, 2026c. (*) Disponível em: https://data.inpe.br/bdc/stac/v1. Acesso em: 20 out. 2026.

ISO. **ISO 9241-11:2018**: Ergonomics of human-system interaction – Part 11: Usability: definitions and concepts. Geneva: International Organization for Standardization, 2018. Disponível em: https://www.iso.org/standard/63500.html. Acesso em: 16 out. 2026.

KE, Y.; QUACKENBUSH, L. J. A review of methods for automatic individual tree-crown detection and delineation from passive remote sensing. **International Journal of Remote Sensing**, v. 32, n. 17, p. 4725-4747, 2011. DOI: 10.1080/01431161.2010.494184. Acesso em: 16 out. 2026.

LEWIS, J. R. The System Usability Scale: past, present, and future. **International Journal of Human-Computer Interaction**, v. 34, n. 7, p. 577-590, 2018. DOI: 10.1080/10447318.2018.1455307. Acesso em: 16 out. 2026.

LOURENÇO, D. F.; CARMONA, E. V.; LOPES, M. H. B. M. Tradução e adaptação transcultural da System Usability Scale para o português do Brasil. **Aquichan**, v. 22, n. 2, e2228, 2022. DOI: 10.5294/aqui.2022.22.2.8. Acesso em: 20 out. 2026.

MEYER, B. **Object-oriented software construction**. Englewood Cliffs: Prentice Hall, 1988.

MICROSOFT. **Locators**. Playwright documentation, 2026. (*) Disponível em: https://playwright.dev/docs/locators. Acesso em: 16 out. 2026.

NIELSEN, J. **Usability engineering**. Boston: Academic Press, 1993. ISBN 0-12-518405-0. Limites de tempo de resposta disponíveis em: https://www.nngroup.com/articles/response-times-3-important-limits/. Acesso em: 16 out. 2026.

NIELSEN, J. **Why you only need to test with 5 users**. Nielsen Norman Group, 18 mar. 2000. Disponível em: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/. Acesso em: 20 out. 2026.

OPEN-METEO. **Weather Forecast API**. Open-Meteo documentation, 2026. (*) Disponível em: https://open-meteo.com/en/docs. Acesso em: 20 out. 2026.

OPENAPI INITIATIVE. **OpenAPI Specification v3.1.0**. 15 fev. 2021. (*) Disponível em: https://spec.openapis.org/oas/v3.1.0.html. Acesso em: 16 out. 2026.

OPENSTREETMAP WIKI. **Slippy map tilenames**. 2026a. (*) Disponível em: https://wiki.openstreetmap.org/wiki/Slippy_map_tilenames. Acesso em: 16 out. 2026.

OPENSTREETMAP WIKI. **Zoom levels**. 2026b. (*) Disponível em: https://wiki.openstreetmap.org/wiki/Zoom_levels. Acesso em: 16 out. 2026.

PARNAS, D. L. On the criteria to be used in decomposing systems into modules. **Communications of the ACM**, v. 15, n. 12, p. 1053-1058, 1972. DOI: 10.1145/361598.361623. Acesso em: 16 out. 2026.

PEFFERS, K.; TUUNANEN, T.; ROTHENBERGER, M. A.; CHATTERJEE, S. A design science research methodology for information systems research. **Journal of Management Information Systems**, v. 24, n. 3, p. 45-77, 2007. DOI: 10.2753/MIS0742-1222240302. Acesso em: 16 out. 2026.

POSTGIS PROJECT. **ST_Area**. PostGIS documentation, 2026. (*) Disponível em: https://postgis.net/docs/ST_Area.html. Acesso em: 16 out. 2026.

POSTGRESQL GLOBAL DEVELOPMENT GROUP. **SELECT**: the locking clause. PostgreSQL documentation, 2026. (*) Disponível em: https://www.postgresql.org/docs/current/sql-select.html. Acesso em: 16 out. 2026.

SAURO, J. **A practical guide to the System Usability Scale**: background, benchmarks & best practices. Denver: Measuring Usability LLC, 2011. ISBN 978-1461062707. Resumo do autor disponível em: https://measuringu.com/10-things-sus/. Acesso em: 20 out. 2026.

STAC. **STAC: SpatioTemporal Asset Catalogs**. STAC specification, 2026. (*) Disponível em: https://stacspec.org/en. Acesso em: 20 out. 2026.

TULLIS, T. S.; STETSON, J. N. A comparison of questionnaires for assessing website usability. In: USABILITY PROFESSIONALS ASSOCIATION CONFERENCE, 2004, Minneapolis. **Proceedings** [...]. Minneapolis: UPA, 2004. Disponível em: https://www.researchgate.net/publication/228609327_A_Comparison_of_Questionnaires_for_Assessing_Website_Usability. Acesso em: 16 out. 2026.

## Software citado sem entrada própria

Citado no texto pela versão do `package.json` ou da imagem Docker: Fastify (https://fastify.dev), Zod (https://zod.dev), node-postgres (https://node-postgres.com), sharp (https://sharp.pixelplumbing.com), React (https://react.dev), Vite (https://vite.dev), TanStack Query (https://tanstack.com/query), Leaflet (https://leafletjs.com), Recharts (https://recharts.org), Playwright (https://playwright.dev), FastAPI (https://fastapi.tiangolo.com), OpenCV (https://opencv.org), PostGIS (https://postgis.net), Docker Compose (https://docs.docker.com/compose/). Se a instituição exigir, cada um pode receber entrada própria pela página oficial com data de acesso.
