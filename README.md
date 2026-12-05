# Plataforma de Análise de Imagens para Monitoramento Rural

TCC de Engenharia de Sistemas. Plano completo em [PLANO.md](PLANO.md).

## Estrutura

```
contracts/   OpenAPI: contrato dos adaptadores e da plataforma
apps/api/    BFF em Fastify + TypeScript. Fila, worker, histórico
apps/web/    Frontend React + Vite
adapters/    Modelos de análise. Cada um é um processo HTTP que implementa contracts/adapter.openapi.yaml
  eucalyptus-marcelo/  Em uso: modelo de contagem do colega (pacote contagem_eucalipto, repositório dele clonado em ../externos/marcelo-tcc)
  eucalyptus/          Baseline OpenCV antigo (ExG + Otsu + transformada de distância), mantido como alternativa
  reservoir-gabriel/   Em uso: algoritmo de volume do colega (AçudeVisão, repositório dele clonado em ../externos/gabriel-acudevisao)
  stub/                Simulador que ocupou o lugar de cada algoritmo antes de ele existir; fora do compose desde 25/11/2026
data/        Imagens enviadas (ignorado no git)
```

## Rodar tudo

```bash
docker compose up --build
```

- Frontend: http://localhost:5174
- API: http://localhost:3000/api/analysis-types
- Adaptadores: http://localhost:8001/health (eucalipto), 8004 (reservatório)

Dados de demonstração (2 talhões de eucalipto e 4 reservatórios ao norte de Itamarandiba, MG, ao longo da MG-214, com 8 leituras mensais: os 8 meses até o mês atual, cada leitura no último dia útil do mês às 10h locais, e o mês atual em "hoje" se o último dia útil ainda não chegou; hoje isso dá março a outubro de 2026). Os reservatórios caem de abril a setembro (seca) e recarregam em outubro, terminando em dois ok, um em atenção e um crítico; o Talhão 7 perde 3% das árvores no último mês e gera alerta. O Reservatório Sede tem o contorno de um reservatório escavado que existe (17,8000° S, 42,8658° W), traçado na borda; os outros três reservatórios são retângulos sobre terra.

```bash
docker compose exec -T api npm run seed             # idempotente: cria o que falta e restaura as configurações padrão
docker compose exec -T api npm run seed -- --reset  # apaga todas as análises, áreas e imagens e recria (use antes de cada sessão de avaliação)
docker compose exec -T api npm run seed -- --reset --hoje=2026-11-25  # o mesmo, com as leituras de abril a novembro de 2026: é o estado que o artigo descreve
```

O seed sem `--reset` restaura as configurações, mas não o contorno nem as leituras. Depois de atualizar o repositório para uma versão que mudou os dados de demonstração (como a de 25/11/2026, que pôs o Reservatório Sede sobre um reservatório real), rode com `--reset`.

`apps/api/src` e `apps/web/src` são montados nos containers. O Vite usa polling e recarrega sozinho; o `tsx watch` da API não detecta edição vinda do Windows, então após mudar a API rode `docker compose restart api`. Mudou `package.json` ou Dockerfile, rode `docker compose up -d --build`.

## Modelo de eucalipto do colega

O adaptador `adapters/eucalyptus-marcelo` instala o pacote `contagem_eucalipto` do repositório do Marcelo (`git clone https://github.com/Marcelo-Henrique-12/tcc.git ../externos/marcelo-tcc`, ao lado desta pasta; nunca commitar lá). O repositório dele é privado, e o clone pede acesso do autor; os experimentos do artigo usam a versão 0.1.0 do pacote, do commit `820e228` (`git -C ../externos/marcelo-tcc checkout 820e228` antes de construir o adaptador). Desde 15/11/2026 o foco do trabalho dele é a contagem direta: achar cada copa numa imagem de alta resolução, medir o plantio e localizar as falhas. O adaptador chama `contagem_direta.contar.contar_zona` na imagem do mês enviada para o talhão, dentro do contorno dele (`params.polygon`), e devolve: árvores contadas, margem de erro (a que ele mediu em simulação para o tamanho do pixel), as falhas como detecções, a imagem com as marcas desenhadas, a fonte (`source`, com o espaçamento medido) e os avisos do modelo (`warnings`). Com a "Distância entre árvores na linha" configurada na área (`treeSpacingM`), o valor é repassado ao modelo, o que reduz o erro. Se a imagem não deixar contar (pixel acima de 0,5 m e linhas de plantio não encontradas), o número do modelo não é usado: sai a densidade de plantio de referência (`expectedTreesPerHa`, padrão 1667) com erro de 25%, e o motivo aparece nos avisos. A contagem de fato exige imagem de 0,5 m/px ou menos, e ele mediu ~12% de erro por talhão a 0,3 m/px em simulação. A estimativa a 2 m sobre a cena CBERS, linha de base do artigo dele, não é usada: depende do MySQL e do modelo treinado na máquina dele. Para atualizar o código dele: `git -C ../externos/marcelo-tcc pull && docker compose build adapter-eucalyptus && docker compose up -d adapter-eucalyptus && docker compose restart api`.

## Algoritmo de reservatório do colega

O adaptador `adapters/reservoir-gabriel` copia para a imagem o módulo `reservoir_cv.py` do repositório do Gabriel (`git clone https://github.com/gabrielborem-source/TCC-acudeVis-o.git ../externos/gabriel-acudevisao`, ao lado desta pasta; nunca commitar lá) e chama só o cálculo dele; a tela Streamlit (`app.py`) fica de fora. O algoritmo separa a lâmina d'água pela cor, mede a área e estima profundidade e volume por tronco de pirâmide. Ele pede quatro dados além da imagem, e a plataforma tem todos: o tamanho do pixel sai das dimensões da imagem enviada; o contorno desenhado vira a região de interesse dele; a área na borda é a área desse contorno medida nos pixels da imagem, a mesma base em que ele mede a lâmina; e a profundidade máxima e o talude são dois campos na configuração do reservatório (`poolMaxDepthM`, `poolSlopeHV`; sem eles valem 3,5 m e 1,0, com aviso). O adaptador devolve o volume, a imagem com a máscara e a origem (`source`), com a área da lâmina, a fração do contorno que ela ocupa, a profundidade estimada e o índice de confiabilidade dele. Quando o algoritmo não chega a um volume (sem lâmina no contorno, geometria incompatível) ou a imagem chega sem tamanho de pixel ou sem contorno, a análise é recusada com o motivo; não há número substituto. Para atualizar o código dele: `git -C ../externos/gabriel-acudevisao pull && docker compose build adapter-pool && docker compose up -d adapter-pool && docker compose restart api` (e atualize `ACUDEVISAO_COMMIT` em `main.py`). Os experimentos do artigo usam o commit `ec1f24e` (`git -C ../externos/gabriel-acudevisao checkout ec1f24e` antes de construir o adaptador).

O adaptador envolve a imagem numa moldura de 8 px, cópia da borda, antes de chamar o algoritmo: a limpeza da máscara dele alcança 4 px e enchia de água a faixa de solo junto à borda da imagem.

Três cuidados com o resultado:

- **O contorno precisa seguir a borda do reservatório.** Grama ou mata dentro do contorno entram na lâmina e o algoritmo recusa o cálculo. Contorno traçado por dentro da água dá sempre "cheio": quando a lâmina ocupa 98% do contorno ou mais, o resultado leva um aviso.
- **A medida de nível é grossa.** Na conta dele, a profundidade sai da diferença entre a borda e a lâmina. Com pixel de 0,5 m e talude 1, um pixel de recuo da linha d'água equivale a cerca de 0,5 m de nível.
- **O talude só entra em metade da conta.** `frustum_volume`, no código dele, calcula o fundo sempre com talude 1 (√A − 2d no lugar de √A − 2·talude·d); o talude configurado afeta só a profundidade. Com talude 3, o volume sai de cerca de 1% (pouca água) a 18% (tanque cheio) acima do verdadeiro (Seção V-D do artigo). É assunto para o autor do algoritmo.

Não ligado: a leitura da barra de escala do Google Earth, que depende do Tesseract.

A imagem enviada a uma área ("Enviar imagem do mês") chega ao adaptador com o contorno, a área e o tamanho do pixel, e a data da imagem é obrigatória (desde 5/12/2026): ela decide o mês da leitura. A imagem precisa cobrir o retângulo envolvente da área, com o norte em cima: o servidor deduz o tamanho do pixel das dimensões dela e recusa, com o motivo, a imagem de outra proporção, com rotação nos metadados ou com mais de cem milhões de pixels. O servidor confere só a proporção: uma imagem de mesma proporção e outro enquadramento passa com a escala errada. A imagem avulsa ("Enviar imagem própria"), sem área, continua recusada pelos dois algoritmos reais.

Também desde 4/12/2026, o resultado do adaptador pode trazer `summary.basis`: `measured` (o padrão) ou `reference`. O adaptador de contagem marca como `reference` a densidade planejada × área que devolve quando o algoritmo não conta. A referência fica no histórico, com o rótulo "Referência (não é medida)", fora da leitura mensal e dos indicadores, e a tela da área avisa. O contrato (`contracts/adapter.openapi.yaml`) descreve esse campo e os parâmetros do pedido (`AnalyzeParams`).

## Fluxo principal

Há dois tipos de área: talhão de eucalipto (análise `eucalyptus_count`) e reservatório de irrigação (`pool_capacity`). A API recusa com 400 uma análise incompatível com o tipo da área, e o envio com `plotId` sem a data da imagem.

As áreas são fixas e a cadência é mensal: uma leitura por área por mês, feita sobre a imagem enviada, no mês da data dela. Se houver mais de uma análise no mês, vale a última. `GET /api/plots/:id/insights` devolve, por tipo de análise, `monthly` (última leitura de cada mês, chave `YYYY-MM` no fuso America/Sao_Paulo), `comparison` (mês atual contra o mês lido antes dele, com delta absoluto e em %), `forecast` (3 meses à frente, a partir da última leitura, no ritmo dos três últimos meses lidos, ou no consumo configurado do reservatório enquanto não há duas leituras mensais; nunca negativo, e a contagem nunca para cima) e os indicadores, mais `alerts` com frase de ação ("Talhão 7: perdeu 3% das árvores desde set. Verificar em campo.") ordenados por gravidade. Antes de entrar na série, cada leitura passa pela verificação de plausibilidade: valor negativo, volume acima de 110% da capacidade e contagem acima de 120% do plantio ficam de fora; a subida de mais de 5% espera uma segunda leitura no mesmo nível; e a queda de mais de 5% fica "a confirmar" (alerta de atenção) até a leitura seguinte desmenti-la ou confirmá-la (`pending` e `confirmedDrop` na resposta).

1. Desenhar uma área no mapa (cliques nos vértices, nome, tipo, salvar) ou importar um CSV `nome;tipo;latitude;longitude`, uma linha por vértice na ordem do contorno, mínimo 3 por área, separador `;` ou `,` e decimal com vírgula ou ponto (exemplo em `docs/exemplo-areas.csv`).
2. Selecionar a área e enviar a imagem do mês com a data dela (`POST /api/analyses` multipart com `type`, `image`, `plotId` e `takenAt`; a análise entra no histórico mensal da área).
3. A API enfileira a análise, e o processo de análises (`worker.ts`) chama o adaptador.
4. O histórico atualiza sozinho; o detalhe mostra o overlay das detecções.

Meses até esvaziar e projeção do reservatório seguem o ritmo dos três últimos meses lidos, que já inclui consumo, evaporação e chuva; o `irrigationM3PerDay` configurado só entra enquanto não há duas leituras mensais. A tela mostra a faixa dos meses até esvaziar (menos de 1, de 1 a 3, mais de 3), e não a data, porque nos experimentos a data errou por meses com qualquer método (nono ciclo); pelo mesmo motivo saiu o adiamento da data pela chuva prevista, que contava duas vezes a chuva recente. Com o consumo configurado, a autonomia em dias divide o volume pelo consumo e só informa, e o ganho de cada recarga soma o consumo do intervalo. A primeira leitura de um talhão com falhas acima de 25% fica a confirmar até a segunda, como uma queda. Os limiares de queda mensal do talhão (`dropWarnPct` e `dropBadPct`, 2 e 5% por padrão) se ajustam por talhão, para seguir o erro do algoritmo na fonte de imagem. Um adaptador que não responde no início não derruba a API: ela sobe com os outros e o procura a cada 30 s.

Reservatórios mostram a chuva (`GET /api/plots/:id/weather`): precipitação diária da [Open-Meteo](https://open-meteo.com/en/docs) no centroide da área, 90 dias passados e 7 de previsão, cruzada com as recargas para estimar m³ ganhos por mm. Sem chave de API; a resposta fica 6 h em cache na memória da API. Sem internet a rota responde 503 e o resto do painel continua funcionando.

O mapa usa o OpenStreetMap de fundo. A captura do mosaico Esri World Imagery saiu em 5/12/2026: os termos da Esri pedem conta ArcGIS até para exibir o mosaico.

## Cena CBERS-4A no mapa

O mapa abre com a cena CBERS-4A WPM de 22/06/2026 (2 m, INPE) sobre a região da fazenda, por cima do OpenStreetMap. Os tiles vêm de `data/cbers/tiles` (fora do git) e são servidos em `/api/cbers-tiles/`. Para gerar de novo, ou trocar a cena, edite `CENA`/`BASE`/janela em `data/cbers/extrair.sh` e rode na raiz:

```bash
MSYS_NO_PATHCONV=1 docker run --rm -v "$PWD/data/cbers:/work" -w /work ghcr.io/osgeo/gdal:ubuntu-small-latest sh extrair.sh
docker compose restart api   # remonta a pasta de tiles
```

O script lê pela rede só o recorte da cena no catálogo aberto do INPE (STAC em https://data.inpe.br/bdc/stac/v1, coleção `CB4A-WPM-L4-DN-1`, sem login), faz a fusão pancromática e gera tiles XYZ dos zooms 12 a 17. A busca de cenas por área e data: `POST /search` nesse STAC com `bbox` e `datetime`.

## Testes

```bash
cd apps/api && npx tsx --test src/*.test.ts            # leituras mensais, plausibilidade, projeção, indicadores, alertas, contrato com os adaptadores, imagem enviada, recargas e chuva
cd apps/web && npx tsx --test src/*.test.ts src/components/*.test.ts src/dashboard/*.test.ts   # planilha, resumo, formatação, previsão, tabela mensal
docker compose run --rm --no-deps adapter-eucalyptus python test_adapter.py   # contagem em imagem sintética
docker compose run --rm --no-deps adapter-pool python test_adapter.py         # volume em imagem sintética, conferido à mão, e as recusas
cd apps/web && npx playwright test                     # E2E com a stack no ar; cada spec apaga o que cria (talhão ou análise avulsa)
```

A API e a interface rodam em contêineres que, no Windows, não percebem a mudança de arquivo: depois de editar o código, `docker compose restart api web`.

## Experimentos do artigo

Imagens sintéticas de desfecho conhecido, enviadas mês a mês pela plataforma aos algoritmos reais (roteiros e resultados brutos em `docs/artigo/apoio/`; as imagens ficam fora do Git e saem iguais das mesmas sementes). Os do sétimo ciclo seguem o pré-registro `docs/artigo/apoio/preregistro-setimo-ciclo.md`, gravado antes de rodar:

```bash
# sétimo ciclo: gera os talhões (E2) e os reservatórios (E3), envia tudo e faz as contas (E1 a E5)
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/desfalque2-gerar.py
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-pool python /exp/secagem2-gerar.py
python docs/artigo/apoio/setimo-rodar.py
cd apps/api && npx tsx ../../docs/artigo/apoio/setimo-analisar.ts AAAA-MM-DD   # data dos registros gravados
```

A plataforma mudou no oitavo ciclo: o reservatório passou a ser projetado pelo ritmo das três últimas leituras. As contas do sétimo ciclo usam a cópia da versão avaliada (`docs/artigo/apoio/insights-setimo-ciclo.ts`) e saem iguais; se os envios forem refeitos, a conferência pela API do E3, que compara a data pelo consumo, só bate com a plataforma do commit `454e1c1`. A reanálise pedida pela revisão simulada por IA de 5/12/2026, feita depois dos resultados e fora do pré-registro:

```bash
cd apps/api && npx tsx ../../docs/artigo/apoio/reanalise-pos-parecer.ts 2026-12-05
```

O nono ciclo, também fora do pré-registro, tem dois experimentos novos (E7: 40 talhões e 100 reservatórios de sementes novas; E6: os talhões de E7 com cada imagem alterada), as linhas de base do reservatório (classe majoritária, reta de todas as leituras do sexto ciclo, ritmo das seis últimas leituras, balanço hídrico e oráculo sem a chuva), uma variante da confirmação da queda avaliada só na análise e o reenvio das imagens de E2 e E3 (fase `conferencia` de `nono-rodar.py`), que confere se a versão final dá as mesmas leituras dos registros do sétimo ciclo. Tudo com a plataforma do nono ciclo:

```bash
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/nono-talhoes-gerar.py
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-pool python /exp/nono-reservatorios-gerar.py
python docs/artigo/apoio/nono-rodar.py
cd apps/api && npx tsx ../../docs/artigo/apoio/nono-analisar.ts AAAA-MM-DD   # data dos registros gravados
```

Os do sexto ciclo, registrados em 4/12/2026 (a regra de plausibilidade mudou depois; o resultado gravado é o daquela versão):

```bash
# talhão desfalcado (algoritmo de contagem)
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/desfalque-gerar.py
python docs/artigo/apoio/desfalque-rodar.py
# reservatório secando (algoritmo de volume)
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-pool python /exp/secagem-gerar.py
python docs/artigo/apoio/secagem-rodar.py
# erros injetados nas leituras dos dois anteriores
cd apps/api && npx tsx ../../docs/artigo/apoio/sanidade-injetar.ts
```

O tempo de cada análise no servidor (pedido → conclusão) sai dos registros de `setimo-rodar.py` (campo `msServidor`) e entra na saída de `setimo-analisar.ts`.

## Desenvolver a API ou o frontend fora do Docker

```bash
docker compose up db adapter-eucalyptus adapter-pool
cp .env.example apps/api/.env   # e carregue no shell, ou exporte as variáveis
cd apps/api && npm run dev
cd apps/web && npm run dev
```

## Adicionar um tipo de análise

1. Suba um serviço HTTP que responda `GET /health` e `POST /analyze` conforme `contracts/adapter.openapi.yaml`.
2. Adicione a URL dele em `ADAPTER_URLS`.
3. Nada no núcleo muda. Esse é o ponto do trabalho.
