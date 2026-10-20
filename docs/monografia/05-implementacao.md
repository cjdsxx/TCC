# 5 Implementação

> Estado: rascunho. Versões extraídas dos `package.json`, `Dockerfile` e `requirements.txt` em 16 de outubro de 2026. Capturas de tela ainda não inseridas.

## 5.1 Stack e versões

A Tabela 5.1 lista as tecnologias com as versões declaradas nos manifestos do repositório. As faixas (`^`, `~`) são as do `package.json`; a versão exata instalada está no `package-lock.json`.

**Tabela 5.1 – Stack da plataforma**

| Camada | Tecnologia | Versão declarada | Papel |
|---|---|---|---|
| Runtime da API | Node.js | 24 (imagem `node:24-alpine`) | execução do núcleo |
| API | Fastify | ^5.12.7 | servidor HTTP |
| API | @fastify/multipart, @fastify/cors, @fastify/static | ^10.1.4, ^11.3.1, ^10.1.6 | upload, CORS, servir imagens |
| API | Zod | ^4.6.7 | validação de env, rotas e respostas dos adaptadores |
| API | pg | ^8.23.1 | cliente PostgreSQL |
| API | sharp | ^0.35.5 | mosaico e recorte de tiles |
| API | TypeScript, tsx | ^7.0.2, ^4.23.15 | tipagem estrita e execução direta de `.ts` |
| Banco | PostgreSQL + PostGIS | imagem `postgis/postgis:17-3.5` | persistência e geometria |
| Frontend | React, react-dom | ^19.2.8 | interface |
| Frontend | Vite | ^8.3.0 | dev server e build |
| Frontend | TanStack Query | ^5.104.3 | cache, polling e mutações |
| Frontend | Leaflet | ^1.9.4 | mapa e desenho de polígonos |
| Frontend | Recharts | ^3.10.1 | gráfico de série |
| Frontend | TypeScript | ~6.0.2 | tipagem |
| Frontend | Playwright | ^1.64.1 | testes de ponta a ponta |
| Frontend | oxlint | ^1.81.0 | lint |
| Adaptadores | Python | 3.12 (imagem `python:3.12-slim`) | runtime |
| Adaptadores | FastAPI, uvicorn, python-multipart | sem versão fixada em `requirements.txt` | servidor HTTP do contrato |
| Adaptador de eucalipto | opencv-python-headless, numpy | sem versão fixada | baseline de visão computacional |
| Orquestração | Docker Compose | versão do Docker Desktop do host | execução de todos os serviços |

O servidor HTTP do núcleo é o Fastify, framework de baixo overhead para Node.js mantido sob a OpenJS Foundation (THE FASTIFY TEAM, 2026). A API usa `strict`, `noUncheckedIndexedAccess` e `exactOptionalPropertyTypes` no `tsconfig.json`, e não há ocorrência de `any` no código do núcleo. `[RESULTADO PENDENTE: fixar versões em `requirements.txt` dos adaptadores e registrar as versões exatas do lockfile antes da entrega]`

## 5.2 Estrutura do repositório

```
contracts/                 OpenAPI: contrato dos adaptadores e da plataforma
  adapter.openapi.yaml     duas rotas que todo modelo implementa
  platform.openapi.yaml    rotas da API consumidas pelo frontend
apps/api/                  núcleo: Fastify + TypeScript
  src/env.ts               variáveis de ambiente validadas por Zod
  src/db.ts                pool, migração inline, DTO de análise
  src/adapters.ts          registro, descoberta por /health, chamada a /analyze
  src/worker.ts            fila na tabela, polling de 1 s
  src/tiles.ts             matemática de tiles, captura e recorte do bbox
  src/plots.ts             rotas de talhão, insights, análise por satélite
  src/insights.ts          regressão, projeção e indicadores por tipo
  src/server.ts            boot, rotas de análise, graceful shutdown
  src/seed.ts              dados de demonstração
  src/bench.ts             medição de latência por etapa
  src/*.test.ts            testes unitários (node:test)
apps/web/                  frontend: React + Vite
  src/views/               Painel, Mapa e talhões, Análises
  src/components/          Sidebar, SeriesChart, Sparkline, StatusBadge, EmptyState, DeletePlotButton
  src/MapView.tsx          Leaflet: satélite, polígonos, desenho, overlay
  src/PlotPanel.tsx        painel do talhão selecionado
  src/api.ts, http.ts, queries.ts, format.ts, overlay.ts
  src/index.css            direção visual e tokens
  e2e/                     seis testes Playwright
adapters/
  eucalyptus/main.py       baseline OpenCV (real)
  eucalyptus/test_count.py auto-verificação em imagem sintética
  stub/main.py             adaptador simulado (café e reservatório)
data/uploads/              imagens enviadas e capturadas (fora do git)
docker-compose.yml         db, três adaptadores, api, web
```

O núcleo tem 1.487 linhas de TypeScript em `apps/api/src`, incluindo testes, seed e bench. O frontend tem 1.544 linhas em `apps/web/src` (contagem por `wc -l` em 16 de outubro de 2026). Os dois adaptadores somam 150 linhas de Python.

## 5.3 O baseline de contagem de eucalipto

O adaptador `adapters/eucalyptus/main.py` implementa o contrato com um método clássico, sem aprendizado de máquina, construído sobre a biblioteca OpenCV (BRADSKI, 2000) e servido por FastAPI (RAMÍREZ, 2026), em cinco passos. A Figura 5.1 resume o pipeline. `[RESULTADO PENDENTE: figura com a imagem capturada, a máscara ExG+Otsu, a transformada de distância e o overlay final de um talhão real]`

**Passo 1: tamanho esperado da copa.** O adaptador lê `metersPerPixel` de `params`. Com o diâmetro de copa de referência `CROWN_DIAMETER_M = 5,0` m, calcula `crown_px = max(3, round(5,0 / metersPerPixel))`. Sem `params`, ou com valor inválido, usa `DEFAULT_CROWN_PX = 8`. Na captura padrão (zoom 18, latitude 21° sul, cerca de 0,556 m por pixel), `crown_px` vale 9. Esse é o único parâmetro que acopla o algoritmo à escala da imagem, e ele vem da plataforma, não de configuração manual.

**Passo 2: índice de vegetação e limiar.** A imagem é separada em canais B, G e R em ponto flutuante, e calcula-se o excesso de verde ExG = 2G − R − B (WOEBBECKE et al., 1995). O resultado é normalizado para o intervalo 0 a 255 e binarizado com o limiar de Otsu (OTSU, 1979), por `cv2.threshold` com `THRESH_BINARY + THRESH_OTSU`. A máscara resultante marca os pixels de vegetação.

**Passo 3: abertura morfológica.** Uma abertura com elemento estruturante 3 × 3 (`cv2.morphologyEx` com `MORPH_OPEN`) remove ruído de um ou dois pixels na máscara, sem alterar o contorno das copas.

**Passo 4: transformada de distância e máximos locais.** A transformada de distância euclidiana (`cv2.distanceTransform`, `DIST_L2`, máscara 5) atribui a cada pixel de copa a distância até o fundo mais próximo. O centro de cada copa é um máximo local dessa superfície, mesmo quando copas vizinhas se tocam. Os máximos são detectados comparando a transformada com a sua dilatação por um elemento elíptico de lado `k = crown_px | 1` (o ímpar mais próximo, 9 na captura padrão): um pixel é pico se for igual ao máximo da sua vizinhança e se a distância for pelo menos `0,25 × crown_px` (2,25 pixels na captura padrão), o que descarta picos de fragmentos finos.

**Passo 5: detecções.** Os pixels de pico são agrupados por `cv2.connectedComponentsWithStats` (conectividade 8), e o centroide de cada componente vira uma detecção com `x`, `y`, `w = h = crown_px`, `label = "tree"` e `score = min(1, raio / (crown_px / 2))`, em que o raio é o valor da transformada de distância no centroide. O `summary` é `{ metric: "tree_count", value: número de detecções, unit: "árvores" }`. O overlay desenha um círculo vermelho de raio `max(2, crown_px // 2)` em cada detecção sobre a imagem original e o devolve em PNG base64.

O método se apoia na revisão de Ke e Quackenbush (2011) e na combinação de máximos locais com segmentação de Wang, Gong e Biging (2004), em sua forma mais simples. Suas limitações conhecidas são: dependência da qualidade da separação verde/não verde (sub-bosque verde, gramíneas e sombras confundem o ExG), sensibilidade ao tamanho de copa assumido (plantios jovens, com copas menores que 5 m, serão subcontados ou fundidos) e ausência de tratamento de borda do talhão. A medição do erro contra contagem manual está prevista na Seção 6.4.

A auto-verificação em `adapters/eucalyptus/test_count.py` gera uma imagem sintética de 400 × 400 pixels com fundo marrom e 256 círculos verdes de raio 5 em grade de 25 pixels com jitter aleatório (semente 42), executa `count_trees` com `crown_px = 8` e exige que a contagem fique dentro de 10% do esperado.

## 5.4 Adaptadores simulados

O adaptador `adapters/stub/main.py` é um único programa que assume o tipo informado em `ADAPTER_TYPE`. Ele conhece três perfis, cada um com métrica, unidade, faixa de valores e número de detecções:

| `ADAPTER_TYPE` | `metric` | `unit` | faixa | detecções |
|---|---|---|---|---|
| `eucalyptus_count` | `tree_count` | árvores | 800 a 2500 | 30 |
| `coffee_ripeness` | `ripe_fraction` | % | 20 a 95 | 40 |
| `pool_capacity` | `volume_m3` | m³ | 500 a 20000 | 1 |

O determinismo é por hash: o gerador pseudoaleatório é semeado com o SHA-256 dos bytes da imagem, de forma que a mesma imagem produz sempre o mesmo resultado e imagens diferentes produzem resultados diferentes. O valor é sorteado uniformemente na faixa do perfil, o `error` é 10% do valor, e as detecções têm posições e dimensões aleatórias em um quadro de 1000 × 1000 pixels. Imagem vazia responde `422`. Um `ADAPTER_TYPE` fora dos perfis aborta o processo no boot.

O perfil `eucalyptus_count` existe no stub para que a plataforma possa ser demonstrada sem OpenCV, mas no Compose o tipo de eucalipto é servido pelo adaptador real. O Compose sobe duas instâncias da mesma imagem de stub, `adapter-coffee` e `adapter-pool`, com tipos diferentes.

## 5.5 Frontend

### 5.5.1 Vistas

A interface tem uma barra lateral fixa com três seções, e um estado mínimo em `App.tsx`: a vista ativa, o talhão selecionado e a análise selecionada.

**Painel** (`views/DashboardView.tsx`). Quatro tiles de resumo (talhões, análises concluídas, alertas ativos, hectares monitorados), uma lista de alertas agregada de todos os talhões e um cartão por talhão com, para cada tipo com dados, o último valor, o pior status entre os indicadores e um *sparkline* SVG dos últimos 12 pontos. O botão "Ver no mapa" abre o talhão na vista de mapa.

**Mapa e talhões** (`views/MapPlotsView.tsx`). O mapa Leaflet com a camada de satélite Esri, os polígonos dos talhões (o selecionado em amarelo), o botão "Novo talhão" que inicia o desenho por cliques sucessivos, e uma lista de *chips* com nome e área. Ao lado, o painel do talhão selecionado (`PlotPanel.tsx`): seletor de tipo e botão "Analisar pela imagem de satélite", as cinco últimas análises com status, a caixa "Mostrar detecções no mapa", as configurações do talhão em um `details` recolhido, e uma seção por tipo com a frase de projeção, o gráfico de série e os indicadores. Abaixo, o formulário "Enviar imagem própria" para análise avulsa, e o botão de exclusão com confirmação em dois passos.

**Análises** (`views/AnalysesView.tsx`). Tabela do histórico com filtros por talhão e por tipo, e, ao selecionar uma linha, o detalhe (`AnalysisDetail.tsx`) com a imagem (o overlay, quando existe, senão a imagem enviada), a métrica, o número de detecções e a confiança média.

### 5.5.2 Dados e polling

Todo acesso à API passa por `api.ts`, que tipa cada rota, e por `http.ts`, que converte respostas de erro em `ApiError` com status. As consultas são declaradas como `queryOptions` do TanStack Query em `queries.ts`. A lista de análises tem `refetchInterval` de 1 s enquanto existir análise `queued` ou `running`, e `false` caso contrário; os insights do talhão selecionado têm 2 s na mesma condição. As mutações (criar talhão, analisar, salvar configurações, excluir, enviar imagem) invalidam as chaves afetadas no sucesso. Não há `useEffect` para buscar dados; os efeitos existentes em `MapView.tsx` são para a API imperativa do Leaflet.

### 5.5.3 Gráfico e overlay

O gráfico (`components/SeriesChart.tsx`) é um `LineChart` do Recharts com eixo X numérico em milissegundos, pontos medidos em linha contínua e, quando a projeção tem data, um segundo traço tracejado do último ponto medido até o alvo, com uma linha de referência horizontal no valor do alvo. A cor da série vem de uma variável CSS por tipo (`--series`), e a legenda indica "Medido", "Projeção" e o rótulo do alvo.

O overlay das detecções usa o PNG base64 devolvido pelo adaptador e o `bbox` gravado nos parâmetros da análise. `overlay.ts` escolhe a análise clicada, se ela tiver overlay, ou a mais recente concluída com overlay. `MapView.tsx` o posiciona com `L.imageOverlay` nos limites geográficos do bbox, em um *pane* próprio com `z-index` 350, acima do satélite e abaixo dos polígonos, com opacidade 0,85. Como a captura é um recorte exato do bbox do polígono, o overlay se alinha ao talhão sem transformação adicional.

### 5.5.4 Direção visual

A direção visual está documentada no cabeçalho de `apps/web/src/index.css`, com as fontes consultadas. Em resumo: interface clara e plana ao redor de um mapa escuro; cores saturadas reservadas a dados e status; três níveis de leitura (tiles de resumo, gráficos de contexto, tabela de detalhe); status sempre com texto, nunca só com cor; cada métrica acompanhada de valor atual, alvo, tendência e uma frase de interpretação; estados vazio, carregando e erro escritos com instrução; tipografia única IBM Plex Sans com números tabulares em tabelas e eixos. As cores das três séries foram escolhidas de uma paleta validada para daltonismo. `[RESULTADO PENDENTE: capturas de tela das três vistas e do detalhe com overlay]`

## 5.6 Testes

### 5.6.1 Unitários

Os testes do núcleo usam `node:test` e rodam com `npx tsx --test src/*.test.ts` em `apps/api`:

- `tiles.test.ts` (5 testes): conversão de longitude e latitude em tile nos zooms 0 e 1; resolução de 0,597 m por pixel em zoom 18 no equador; captura de um bbox com um *fetcher* falso que devolve um tile cinza, verificando dimensões e escala; rejeição de área grande demais.
- `insights.test.ts` (12 testes): recuperação de inclinação e intercepto de pontos colineares; `null` com menos de dois pontos; projeção que cruza o alvo e casos em que não cruza; série vazia; série com um ponto; densidade, falha de plantio e sobrescrita do padrão em eucalipto; projeção de colheita e caso já colhido em café; nível, autonomia e esvaziamento em reservatório; capacidade padrão pelo máximo da série; tipo desconhecido.
- `bench.test.ts` (5 testes): mediana para listas ímpar, par e vazia; percentil por posto mais próximo; cálculo das etapas a partir das datas do DTO; `captureMs` zero sem parâmetros; resumo por etapa.

O adaptador de eucalipto tem a auto-verificação descrita na Seção 5.3, executada com `docker compose run --rm adapter-eucalyptus python test_count.py`.

### 5.6.2 Ponta a ponta

Os testes em `apps/web/e2e` usam Playwright contra a pilha completa, em Chromium, com `locale: pt-BR`, um único *worker* (porque a API tem um único trabalhador de análises e specs em paralelo disputariam a fila) e sem retentativas. Todos os localizadores são semânticos: `getByRole`, `getByLabel`, `getByText`, conforme recomendado pela documentação do Playwright (MICROSOFT, 2026). Cada teste cria seu próprio talhão pela API e o apaga ao final. São seis testes em cinco arquivos:

| Arquivo | Teste | O que verifica |
|---|---|---|
| `dashboard.spec.ts` | mostra os tiles de resumo e o card do talhão | quatro tiles e o cartão do talhão recém-criado com "Sem análises concluídas." |
| `dashboard.spec.ts` | Ver no mapa abre a vista do mapa com o talhão selecionado | navegação do cartão para o painel do talhão |
| `draw-plot.spec.ts` | desenha um talhão no mapa e o salva | quatro cliques no mapa, contador de vértices, nome, salvar; o talhão aparece na API |
| `plot-analysis.spec.ts` | roda Reservatório (simulado) e Eucalipto (OpenCV) e lista as duas no histórico | duas análises por satélite até "Concluída" e duas linhas na vista Análises filtrada pelo talhão |
| `plot-settings.spec.ts` | salva a densidade esperada e exibe o indicador de falhas de plantio | análise de eucalipto, `PATCH` de `expectedTreesPerHa = 1000` e o indicador "Falhas de plantio" |
| `upload.spec.ts` | envia uma imagem própria de Café e vê a análise concluída | PNG gerado em memória, upload, linha "Imagem avulsa" com "Concluída" |

O PNG do teste de upload é gerado em memória apenas com `zlib`, para não depender de arquivo binário no repositório. `[RESULTADO PENDENTE: saída de `npx playwright test` com os seis testes verdes e a duração]`

## 5.7 Execução

```bash
docker compose up --build
docker compose exec -T api npm run seed   # três talhões com oito semanas de histórico
```

O frontend fica em `http://localhost:5174`, a API em `http://localhost:3000` e os adaptadores em `8001`, `8002` e `8004`. O `docker-compose.yml` declara o banco com `healthcheck`, e a API depende dele com `condition: service_healthy`. A API, por sua vez, espera os adaptadores pelo mecanismo de descoberta com retentativas, sem `depends_on`. Os diretórios `src` da API e do frontend são montados nos contêineres para edição a quente; o Vite usa polling de arquivos porque o *bind mount* no Docker Desktop para Windows não dispara eventos.

## 5.8 Dados de demonstração

O `seed.ts` cria três talhões quadrados no Sul de Minas Gerais, região de café e eucalipto, cada um com uma série de análises `done` retrodatadas em semanas, com imagens de 256 × 256 pixels de cor sólida como marcador:

- **Eucalipto Norte**, cerca de 5,6 ha, `expectedTreesPerHa = 1667`, quatro pontos em 7, 5, 3 e 1 semanas atrás, em torno de 1450 árvores por hectare com variação de ±2%;
- **Café Serra**, cerca de 4,6 ha, oito pontos semanais de 22% a 76% de frutos maduros, que geram uma projeção de ponto de colheita;
- **Reservatório Sede**, cerca de 3,7 ha, capacidade 12.000 m³ e irrigação 150 m³ por dia, oito pontos semanais de 11.000 a 6.500 m³, que geram alerta de nível e projeção de esvaziamento.

O seed é idempotente: um talhão com o mesmo nome não é recriado. É sobre o talhão "Eucalipto Norte" que o bench do Capítulo 6 executa por padrão.
