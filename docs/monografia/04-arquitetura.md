# 4 Arquitetura proposta

> Estado: rascunho. Descreve o sistema como está no código em 16 de outubro de 2026. Caminhos de arquivo são relativos à raiz do repositório.

## 4.1 Visão geral

A plataforma é composta por cinco tipos de componente, todos executados como serviços de um único `docker-compose.yml`: o frontend web, a API (que inclui o trabalhador de análises), o banco de dados e os adaptadores de análise. A Figura 4.1 mostra os componentes e as direções de comunicação.

**Figura 4.1 – Componentes da plataforma**

```mermaid
flowchart LR
  subgraph browser[Navegador]
    web[web: React + Vite + Leaflet]
  end
  subgraph core[Núcleo]
    api[api: Fastify + TypeScript]
    worker[worker: polling 1 s]
    db[(PostgreSQL 17 + PostGIS 3.5)]
    fs[/volume data/uploads/]
  end
  subgraph adapters[Adaptadores, contrato adapter.openapi.yaml]
    euc[adapter-eucalyptus: Python, OpenCV, real]
    cof[adapter-coffee: Python, stub]
    pool[adapter-pool: Python, stub]
  end
  tiles[(Serviço de tiles XYZ: Esri World Imagery)]

  web -- HTTP /api --> api
  api -- SQL --> db
  api -- PNG --> fs
  api -- GET tiles --> tiles
  api -. mesmo processo .-> worker
  worker -- SQL FOR UPDATE SKIP LOCKED --> db
  worker -- POST /analyze --> euc
  worker -- POST /analyze --> cof
  worker -- POST /analyze --> pool
  api -- GET /health no boot --> euc
  api -- GET /health no boot --> cof
  api -- GET /health no boot --> pool
```

O núcleo é o par API e trabalhador, em `apps/api/src`. Ele conhece apenas duas coisas sobre os modelos: a lista de URLs em que eles respondem, fornecida pela variável de ambiente `ADAPTER_URLS`, e o contrato descrito em `contracts/adapter.openapi.yaml`. Tudo o mais, linguagem, biblioteca, algoritmo e parâmetros internos, é decisão escondida de cada adaptador, no sentido de Parnas (1972).

## 4.2 O contrato de adaptador (OE1)

O contrato tem exatamente duas rotas.

**`GET /health`** identifica o adaptador. A resposta é um objeto `AdapterInfo` com três campos obrigatórios: `type`, identificador único do tipo de análise (por exemplo `eucalyptus_count`), `name` e `version`. Essa rota tem dupla função: verificação de disponibilidade e registro do tipo de análise que o adaptador oferece.

**`POST /analyze`** recebe `multipart/form-data` com um campo obrigatório `image` (binário) e um campo opcional `params`, que é uma string JSON com parâmetros específicos. A resposta de sucesso é um `AnalysisResult`:

- `summary`, obrigatório, com `metric` (nome da métrica, por exemplo `tree_count`), `value` (número), `unit` (texto) e `error` opcional (incerteza na mesma unidade do valor);
- `detections`, opcional, lista de objetos com `x` e `y` obrigatórios, em pixels da imagem enviada, e `w`, `h`, `label` e `score` opcionais;
- `overlay_png_base64`, opcional, uma imagem PNG com as detecções desenhadas.

Uma resposta `422` indica que a imagem é inválida para aquele adaptador.

O contrato é mínimo por decisão. Três alternativas foram descartadas. A primeira era um esquema de resultado por tipo, com campos específicos para árvores, café e reservatório; ela faria o núcleo conhecer cada tipo e exigiria alteração do contrato a cada tipo novo. A segunda era transportar a imagem por referência, com uma URL, em vez de por valor; ela exigiria que os adaptadores tivessem acesso ao sistema de arquivos ou a um serviço de objetos, acoplando-os à infraestrutura. A terceira era um canal de mensagens em vez de HTTP; ela exigiria que cada colega instalasse um cliente de fila em Python. Com HTTP e `multipart`, um adaptador em FastAPI cabe em menos de cem linhas, como mostram `adapters/stub/main.py` (61 linhas) e `adapters/eucalyptus/main.py` (89 linhas).

A generalidade do `summary` é o que permite ao núcleo tratar qualquer tipo da mesma maneira: a série histórica de um talhão é a sequência de `summary.value` ao longo do tempo, qualquer que seja a métrica. O campo `params` é o único canal pelo qual a plataforma passa contexto ao modelo; hoje ele carrega os metadados da captura de tiles (escala em metros por pixel, dimensões, área e bbox), e o adaptador de eucalipto usa `metersPerPixel` para dimensionar a copa esperada.

## 4.3 Descoberta por `/health`

No boot, antes de abrir a porta HTTP, a API chama `AdapterRegistry.discover(urls)` (`apps/api/src/adapters.ts`). Para cada URL de `ADAPTER_URLS`, ela faz `GET /health` com tempo limite de 2 s, em até 30 tentativas com 1 s de espera entre elas, para tolerar adaptadores que ainda estão subindo no Compose. A resposta é validada por um esquema Zod. Se um adaptador não responder após as 30 tentativas, o processo falha no boot com mensagem explícita; se dois adaptadores declararem o mesmo `type`, o boot também falha. Essa é uma escolha de *fail fast*: é preferível que a plataforma não suba a que suba com um tipo de análise que ninguém atende.

O registro resultante é um mapa de `type` para `{ url, info }`. A rota `GET /api/analysis-types` devolve a lista de `AdapterInfo`, e é dela que o frontend popula os seletores de tipo. Nenhum tipo é codificado no núcleo da API: a lista existe apenas em tempo de execução.

## 4.4 Fluxo de uma análise (OE2)

Há duas portas de entrada: o envio de uma imagem própria (`POST /api/analyses`) e a análise de um talhão pela imagem de satélite (`POST /api/plots/:id/analyses`). Ambas terminam na mesma tabela, e o trabalhador não as distingue. A Figura 4.2 mostra o fluxo do talhão, que é o principal.

**Figura 4.2 – Sequência de uma análise de talhão**

```mermaid
sequenceDiagram
  autonumber
  participant W as web
  participant A as api (rota)
  participant T as tiles XYZ
  participant FS as disco
  participant DB as PostgreSQL
  participant K as worker
  participant AD as adaptador

  W->>A: POST /api/plots/:id/analyses { type }
  A->>DB: SELECT bbox e área do talhão (ST_XMin.., ST_Area(geography))
  A->>T: GET tiles z=18 que cobrem o bbox (paralelo, máx. 120)
  T-->>A: PNGs 256x256
  A->>A: mosaico + recorte exato do bbox (sharp), metersPerPixel
  A->>FS: grava <uuid>.png
  A->>DB: INSERT analyses (status='queued', params={metersPerPixel, width, height, areaHa, captureMs, bbox})
  A-->>W: 202 Accepted { id, status: 'queued' }
  loop a cada 1 s enquanto houver análise pendente
    W->>A: GET /api/analyses?plotId=..
    A-->>W: lista com status
  end
  loop a cada 1 s
    K->>DB: UPDATE .. SET status='running', started_at=now() WHERE id = (SELECT id .. status='queued' ORDER BY created_at LIMIT 1 FOR UPDATE SKIP LOCKED) RETURNING *
  end
  DB-->>K: job (ou nenhum)
  K->>FS: lê a imagem
  K->>AD: POST /analyze (multipart: image, params) timeout 5 min
  AD-->>K: AnalysisResult
  K->>K: valida com Zod contra o contrato
  K->>DB: UPDATE status='done', result, finished_at=now()
  W->>A: GET /api/plots/:id/insights
  A-->>W: série, tendência, projeção, indicadores
```

Os passos relevantes são os seguintes.

**Captura de tiles.** A rota lê o bbox do polígono com `ST_XMin`, `ST_YMin`, `ST_XMax` e `ST_YMax` e a área com `ST_Area(geom::geography) / 10000`, em hectares. A função `captureBbox` (`apps/api/src/tiles.ts`) converte os cantos do bbox em coordenadas de tile fracionárias no zoom 18, baixa todos os tiles do retângulo em paralelo com `Promise.all` e tempo limite de 15 s por tile, monta um mosaico com `sharp` e recorta exatamente o retângulo do bbox. Se o retângulo exigir mais de 120 tiles, a rota responde `400` com a mensagem "Área grande demais", pedindo que o talhão seja dividido. O tempo gasto é medido com `performance.now()` e gravado como `captureMs`.

**Enfileiramento.** A imagem é gravada em disco com nome UUID e uma linha é inserida em `analyses` com `status = 'queued'`. A rota responde `202 Accepted` com o DTO da análise. A resposta não espera o modelo.

**Trabalhador.** `startWorker` (`apps/api/src/worker.ts`) agenda um `tick` a cada 1 s com `setTimeout`. Cada `tick` executa uma única instrução SQL que seleciona a análise mais antiga com `status = 'queued'`, bloqueia a linha com `FOR UPDATE SKIP LOCKED`, muda o status para `running`, registra `started_at` e devolve a linha. A instrução é atômica: dois trabalhadores concorrentes nunca pegariam o mesmo job, porque o segundo pularia a linha bloqueada pelo primeiro (POSTGRESQL GLOBAL DEVELOPMENT GROUP, 2026). Hoje há um único trabalhador, no mesmo processo da API, mas a instrução já está correta para vários.

**Chamada ao adaptador.** O trabalhador lê a imagem do disco e chama `registry.analyze`, que monta o `multipart`, faz `POST /analyze` com tempo limite de 5 min e valida a resposta com o esquema Zod derivado do contrato. Resposta fora do contrato ou status HTTP de erro viram `AdapterError`, com o tipo e o status no contexto.

**Persistência do resultado.** Em sucesso, a linha recebe `status = 'done'`, `result` (JSONB) e `finished_at`. Em falha, `status = 'failed'`, `error` com a mensagem e `finished_at`. O erro nunca é silenciado: ele aparece na tabela de análises da interface.

**Acompanhamento.** O frontend consulta `GET /api/analyses` a cada 1 s enquanto houver análise com status `queued` ou `running` (`apps/web/src/queries.ts`), e interrompe o polling quando não houver. Os insights do talhão são reconsultados a cada 2 s na mesma condição.

## 4.5 Modelo de dados

O esquema é criado por `migrate()` em `apps/api/src/db.ts`, com instruções `CREATE ... IF NOT EXISTS` executadas no boot. Há duas tabelas.

**Tabela 4.1 – Tabela `plots`**

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `uuid` | chave primária, `gen_random_uuid()` |
| `name` | `text` | nome do talhão |
| `geom` | `geometry(Polygon, 4326)` | polígono em WGS 84, via PostGIS |
| `settings` | `jsonb` | configurações do produtor; padrão `{}` |
| `created_at` | `timestamptz` | |

**Tabela 4.2 – Tabela `analyses`**

| Coluna | Tipo | Observação |
|---|---|---|
| `id` | `uuid` | chave primária |
| `type` | `text` | tipo de análise, igual ao `type` do adaptador |
| `status` | `text` | `queued`, `running`, `done` ou `failed` |
| `plot_id` | `uuid` | FK para `plots`, `ON DELETE CASCADE`; nulo em upload avulso |
| `image_path` | `text` | caminho da imagem em disco |
| `params` | `text` | JSON com metadados da captura ou parâmetros livres do upload |
| `result` | `jsonb` | `AnalysisResult` devolvido pelo adaptador |
| `error` | `text` | mensagem em caso de falha |
| `created_at`, `started_at`, `finished_at` | `timestamptz` | marcos usados pelo bench |

Há um índice composto em `(status, created_at)`, que atende a consulta do trabalhador. A tabela `analyses` é, ao mesmo tempo, a fila e o histórico: a fila é o subconjunto com `status = 'queued'`, ordenado por `created_at`.

As configurações por talhão (`settings`) têm três chaves opcionais, validadas por Zod: `expectedTreesPerHa`, `irrigationM3PerDay` e `poolCapacityM3`. O `PATCH /api/plots/:id` faz um *merge* parcial com o operador `||` do JSONB, de modo que salvar uma chave não apaga as demais.

A área do talhão não é armazenada: ela é calculada em cada consulta com `ST_Area(geom::geography) / 10000`, que usa o modelo elipsoidal e retorna metros quadrados (POSTGIS PROJECT, 2026). A exclusão de um talhão apaga as análises em cascata, pela chave estrangeira, e os arquivos de imagem, pela rota.

## 4.6 Insights: série, tendência, projeção e indicadores

A rota `GET /api/plots/:id/insights` (`apps/api/src/plots.ts`) lê todas as análises concluídas do talhão em ordem cronológica, agrupa por `type` e, para cada tipo, chama `buildTypeInsight` (`apps/api/src/insights.ts`). O resultado por tipo tem cinco partes: `series`, `latest`, `trend`, `projection` e `indicators`.

**Série e tendência.** A série é a lista de `(at, value, unit)`. A tendência é uma regressão linear simples por mínimos quadrados, com *x* em dias desde o primeiro ponto e *y* igual a `summary.value`. A função `linearTrend` devolve a inclinação `perDay` e o intercepto, ou `null` quando há menos de dois pontos ou quando todos os pontos têm o mesmo instante. A inclinação é o único dado da tendência exposto na API.

**Projeção.** A função `projectWhen(trend, lastPoint, target)` extrapola a reta a partir do último ponto observado, não do intercepto, e devolve a data em que o valor atinge `target`. Ela devolve `null` se a inclinação é zero, se o número de dias não é finito ou se é menor ou igual a zero (alvo já ultrapassado ou reta se afastando do alvo). É uma projeção de tendência, não um modelo preditivo, e o texto da interface a apresenta como "no ritmo atual".

**Indicadores por tipo.** Esta é a única parte do núcleo que conhece os tipos de análise. A Tabela 4.3 reproduz os limiares exatos do código.

**Tabela 4.3 – Indicadores e limiares em `apps/api/src/insights.ts`**

| Tipo | Indicador (`key`) | Cálculo | Status |
|---|---|---|---|
| `eucalyptus_count` | `treesPerHa` | `trees / areaHa` | `info` |
| `eucalyptus_count` | `expectedTreesPerHa` | `settings.expectedTreesPerHa`, padrão 1667 (espaçamento 3 × 2 m) | `info` |
| `eucalyptus_count` | `plantingGapPct` | `(expected − treesPerHa) / expected × 100` | `< 10` → `ok`; `< 25` → `warn`; senão `bad` |
| `coffee_ripeness` | `ripePct` | último valor | `≥ 80` → `ok`; `≥ 60` → `warn`; senão `info` |
| `coffee_ripeness` | projeção | alvo 80% ("Ponto de colheita"), só se `perDay > 0` e último `< 80` | |
| `pool_capacity` | `fillPct` | `volume / capacity × 100`, com `capacity = settings.poolCapacityM3` ou o maior valor da série | `≥ 50` → `ok`; `≥ 25` → `warn`; senão `bad` |
| `pool_capacity` | `autonomyDays` | `volume / settings.irrigationM3PerDay`, só se configurado | `≥ 30` → `ok`; `≥ 10` → `warn`; senão `bad` |
| `pool_capacity` | projeção | alvo 0 ("Reservatório vazio"), só se `perDay < 0` | |
| qualquer outro | nenhum | série, `latest` e `trend` apenas | |

O valor padrão de 1667 árvores por hectare corresponde ao espaçamento 3 × 2 m, usual em plantios comerciais de eucalipto para celulose (RODIGHERI; GRAÇA; LIMA, 2005; HIGA; MORA; HIGA, 2006). O limiar de 80% de frutos maduros como ponto de colheita e os limiares de nível e autonomia do reservatório são escolhas de projeto para demonstração e devem ser calibrados com um agrônomo. `[REF NECESSÁRIA: critério agronômico para o ponto de colheita do café por fração de frutos maduros]`

**Alertas.** Todo indicador com status `warn` ou `bad` gera um alerta com a mensagem `"<talhão>: <rótulo> em <valor> <unidade>"`. O painel agrega os alertas de todos os talhões.

## 4.7 Decisões de projeto e trade-offs

### 4.7.1 Fila na tabela, sem Redis nem MinIO

A alternativa canônica seria um *broker* (Redis com BullMQ) para a fila e um serviço de objetos (MinIO ou S3) para as imagens. A decisão foi não ter nenhum dos dois. A fila é a tabela `analyses` com `FOR UPDATE SKIP LOCKED`; as imagens ficam em um volume de disco. Para um usuário e um trabalhador, são dois serviços a menos para operar, e a semântica de bloqueio do PostgreSQL já garante que cada job seja processado uma vez. O custo é a ausência de recursos de um *broker*: sem retentativas automáticas com *backoff*, sem prioridade, sem métricas de fila prontas, e com um trabalhador que, se morrer no meio de um job, deixa a linha em `running` até intervenção manual. O caminho de evolução está documentado no código (`// ponytail: um worker, polling de 1s na tabela; trocar por BullMQ se precisar de vários workers`) e na Seção 7.4.

### 4.7.2 Polling de 1 s

Tanto o trabalhador quanto o frontend usam polling de 1 s, em vez de `LISTEN/NOTIFY` do PostgreSQL ou de WebSocket. O custo é um atraso médio de 0,5 s e máximo de 1 s entre o enfileiramento e o início do processamento, somado ao atraso equivalente entre a conclusão e a atualização da tela. Esse atraso é inferior ao limite de 1 s que Nielsen (1993) associa à manutenção do fluxo de pensamento, e é desprezível frente ao tempo de processamento do adaptador. O benefício é a simplicidade: nenhuma conexão persistente, nenhum estado no servidor além da tabela. O frontend desliga o polling quando não há análise pendente, o que elimina tráfego em repouso. O bench do Capítulo 6 mede esse atraso de fila diretamente, como `queueMs`.

### 4.7.3 BFF em Node e adaptadores em Python

O núcleo é escrito em TypeScript com Fastify, e os adaptadores em Python com FastAPI. A escolha segue a competência de cada parte: o frontend já é TypeScript e o ecossistema de visão computacional é Python. Como a fronteira entre os dois é HTTP, a diferença de linguagem não custa nada em integração. O custo está no *build*: duas cadeias de ferramentas e dois tipos de imagem Docker.

### 4.7.4 Tiles Esri versus cena CBERS-4A

A fonte de imagens é o template de URL em `TILE_URL_TEMPLATE`, com padrão Esri World Imagery. A vantagem é que não há download prévio nem processamento: qualquer polígono em qualquer lugar do país pode ser analisado imediatamente. As desvantagens são três. A resolução e a data da imagem variam por região e não são controláveis. A licença restringe o uso comercial e exige atribuição (ESRI, 2026a; 2026b). E as imagens são mosaicos processados, não cenas radiométricas. A cena CBERS-4A, por outro lado, tem data conhecida, licença aberta e bandas calibradas, mas exige servir o GeoTIFF como tiles XYZ, por exemplo com `titiler` ou `gdal2tiles`, e sua resolução de 2 m é um fator 3 a 4 vezes pior que a dos tiles comerciais para a contagem de copas. Para este trabalho, os tiles Esri são a demonstração e a cena CBERS-4A é a referência científica. A troca é uma variável de ambiente.

### 4.7.5 Limite de tamanho de área

Dois limites protegem a plataforma. A captura rejeita áreas que exijam mais de 120 tiles, o que em zoom 18, com tiles de cerca de 142 m de lado na latitude dos dados de demonstração, corresponde a um retângulo de no máximo 12 × 10 tiles, cerca de 1,7 km × 1,4 km. O upload rejeita arquivos acima de 50 MB. O primeiro limite evita que uma única análise dispare centenas de requisições ao serviço de tiles e monte um mosaico de dezenas de megapixels em memória; o segundo evita esgotar o disco e a memória com um único arquivo. Ambos respondem `400` com mensagem explicativa.

### 4.7.6 Validação nas fronteiras

Toda entrada externa passa por um esquema Zod antes de virar tipo: variáveis de ambiente no boot (`apps/api/src/env.ts`), corpo e parâmetros das rotas, resposta de `/health` e resposta de `/analyze`. Um adaptador que devolva um `summary` sem `unit`, por exemplo, não corrompe o histórico: a análise fica `failed` com a mensagem "Resposta fora do contrato".

## 4.8 Como adicionar um tipo de análise sem tocar no núcleo (OE4)

O procedimento para um tipo novo é:

1. subir um serviço HTTP que responda `GET /health` com um `type` inédito e `POST /analyze` conforme o contrato;
2. acrescentar a URL dele em `ADAPTER_URLS` e, no Compose, um bloco de serviço.

Nada em `apps/api/src` muda. A API descobre o tipo no boot, lista-o em `/api/analysis-types`, aceita análises para ele, enfileira, processa, guarda o resultado, calcula série e tendência e expõe tudo nas mesmas rotas. O frontend lista o tipo no seletor, mostra a série e o gráfico, e exibe o identificador do tipo como rótulo quando não há tradução cadastrada.

A evidência para OE4 é o diff do repositório ao adicionar os adaptadores de café e de reservatório: ambos são o mesmo contêiner (`adapters/stub`) com um `ADAPTER_TYPE` diferente, e as únicas alterações foram em `docker-compose.yml` e na variável `ADAPTER_URLS`. A contagem de linhas alteradas em `apps/api/src` para cada um é zero. A Seção 6.1 apresenta o método e a tabela.

É preciso delimitar o que "sem tocar no núcleo" cobre. Há dois níveis de extensibilidade:

- **Nível 1, pipeline genérico.** Descoberta, enfileiramento, processamento, persistência, histórico, série e tendência. Zero linhas no núcleo. Esse nível é o que o contrato garante.
- **Nível 2, interpretação de domínio.** Indicadores com limiar, projeção com alvo e rótulos em português. Esses exigem um `case` novo em `buildTypeInsight` (`apps/api/src/insights.ts`) e entradas em `TYPE_LABEL` e `METRIC_LABEL` (`apps/web/src/format.ts`). Um tipo sem essas entradas funciona, mas aparece com o identificador cru e sem indicadores.

Essa separação é deliberada: a interpretação de domínio é conhecimento da plataforma, não do modelo, e um adaptador não deveria decidir qual limiar de falha de plantio é aceitável para o produtor. Mover a interpretação para o adaptador tornaria o contrato maior e devolveria ao modelo uma responsabilidade de apoio à decisão. O custo é que o nível 2 continua sendo alteração de código, embora localizada em dois arquivos e sem efeito sobre os tipos já existentes, o que preserva o princípio aberto-fechado de Meyer (1988) no que diz respeito ao pipeline.
