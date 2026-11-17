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
  stub/                Simulado: resultado sintético determinístico (reservatório)
data/        Imagens enviadas (ignorado no git)
```

## Rodar tudo

```bash
docker compose up --build
```

- Frontend: http://localhost:5174
- API: http://localhost:3000/api/analysis-types
- Adaptadores: http://localhost:8001/health (eucalipto), 8004 (reservatório)

Dados de demonstração (2 talhões de eucalipto e 4 reservatórios ao norte de Itamarandiba, MG, ao longo da MG-214, com 8 leituras mensais: os 8 meses até o mês atual, cada leitura no último dia útil do mês às 10h locais, e o mês atual em "hoje" se o último dia útil ainda não chegou; hoje isso dá março a outubro de 2026). Os reservatórios caem de abril a setembro (seca) e recarregam em outubro, terminando em dois ok, um em atenção e um crítico; o Talhão 7 perde 3% das árvores no último mês e gera alerta.

```bash
docker compose exec -T api npm run seed             # idempotente: cria o que falta e restaura as configurações padrão
docker compose exec -T api npm run seed -- --reset  # apaga todas as análises, áreas e imagens e recria (use antes de cada sessão de avaliação)
```

`apps/api/src` e `apps/web/src` são montados nos containers. O Vite usa polling e recarrega sozinho; o `tsx watch` da API não detecta edição vinda do Windows, então após mudar a API rode `docker compose restart api`. Mudou `package.json` ou Dockerfile, rode `docker compose up -d --build`.

## Modelo de eucalipto do colega

O adaptador `adapters/eucalyptus-marcelo` instala o pacote `contagem_eucalipto` do repositório do Marcelo (`git clone https://github.com/Marcelo-Henrique-12/tcc.git ../externos/marcelo-tcc`, ao lado desta pasta; nunca commitar lá). Desde 15/11/2026 o foco do trabalho dele é a contagem direta: achar cada copa numa imagem de alta resolução, medir o plantio e localizar as falhas. O adaptador chama `contagem_direta.contar.contar_zona` na captura que o painel já faz (Esri, zoom 18, ~0,6 m/px), dentro do contorno do talhão (`params.polygon`), e devolve: árvores contadas, margem de erro (a que ele mediu em simulação para o tamanho do pixel), as falhas como detecções, a captura com as marcas desenhadas, a fonte (`source`, com o espaçamento medido) e os avisos do modelo (`warnings`). Com a "Distância entre árvores na linha" configurada na área (`treeSpacingM`), o valor é repassado ao modelo, o que reduz o erro. Se a imagem não deixar contar (pixel acima de 0,5 m e linhas de plantio não encontradas), o número do modelo não é usado: sai a densidade de plantio de referência (`expectedTreesPerHa`, padrão 1667) com erro de 25%, e o motivo aparece nos avisos. É o que acontece hoje com a imagem gratuita da Esri sobre Itamarandiba (~0,57 m/px; não há zoom 19 na região): a contagem de fato exige imagem de 0,5 m/px ou menos, e ele mediu ~12% de erro por talhão a 0,3 m/px em simulação. A estimativa a 2 m sobre a cena CBERS, linha de base do artigo dele, não é usada: depende do MySQL e do modelo treinado na máquina dele. Para atualizar o código dele: `git -C ../externos/marcelo-tcc pull && docker compose build adapter-eucalyptus && docker compose up -d adapter-eucalyptus && docker compose restart api`.

## Fluxo principal

Há dois tipos de área: talhão de eucalipto (análise `eucalyptus_count`) e reservatório de irrigação (`pool_capacity`). A API recusa com 400 uma análise incompatível com o tipo da área, tanto na captura por satélite quanto no upload com `plotId`.

As áreas são fixas e a cadência é mensal: uma leitura por área por mês, feita sobre a imagem mais recente (captura de satélite ou imagem enviada pelo colega). Se houver mais de uma análise no mês, vale a última. `GET /api/plots/:id/insights` devolve, por tipo de análise, `monthly` (última leitura de cada mês, chave `YYYY-MM` no fuso America/Sao_Paulo), `comparison` (mês atual contra o mês lido antes dele, com delta absoluto e em %), `forecast` (3 meses à frente por regressão linear sobre as leituras mensais, nunca negativo) e os indicadores, mais `alerts` com frase de ação ("Talhão 7: perdeu 3% das árvores desde set. Verificar em campo.") ordenados por gravidade.

1. Desenhar uma área no mapa (cliques nos vértices, nome, tipo, salvar) ou importar um CSV `nome;tipo;latitude;longitude`, uma linha por vértice na ordem do contorno, mínimo 3 por área, separador `;` ou `,` e decimal com vírgula ou ponto (exemplo em `docs/exemplo-areas.csv`).
2. Selecionar o talhão e clicar "Analisar talhão pela imagem de satélite", ou enviar a imagem do mês (`POST /api/analyses` multipart com `type`, `image` e `plotId`; a análise entra no histórico mensal da área).
3. Na captura, a API baixa os tiles da área (zoom 18, ~0,6 m/px), monta a imagem, enfileira e o worker chama o adaptador.
4. O histórico atualiza sozinho; o detalhe mostra o overlay das detecções.

Reservatórios com `irrigationM3PerDay` configurado têm autonomia (dias), meses até esvaziar e data de esvaziamento calculados pelo consumo, todos na mesma base; sem consumo configurado, os dois últimos seguem a tendência de queda das leituras.

Reservatórios mostram a chuva (`GET /api/plots/:id/weather`): precipitação diária da [Open-Meteo](https://open-meteo.com/en/docs) no centroide da área, 90 dias passados e 7 de previsão, cruzada com as recargas para estimar m³ ganhos por mm. Sem chave de API; a resposta fica 6 h em cache na memória da API. Sem internet a rota responde 503 e o resto do painel continua funcionando.

Fonte dos tiles para a captura é `TILE_URL_TEMPLATE` (padrão Esri World Imagery, que exige atribuição e restringe uso comercial; aqui o uso é acadêmico).

## Cena CBERS-4A no mapa

O mapa tem um seletor de camadas com a cena CBERS-4A WPM de 22/06/2026 (2 m, INPE) sobre a região da fazenda. Os tiles vêm de `data/cbers/tiles` (fora do git) e são servidos em `/api/cbers-tiles/`. Para gerar de novo, ou trocar a cena, edite `CENA`/`BASE`/janela em `data/cbers/extrair.sh` e rode na raiz:

```bash
MSYS_NO_PATHCONV=1 docker run --rm -v "$PWD/data/cbers:/work" -w /work ghcr.io/osgeo/gdal:ubuntu-small-latest sh extrair.sh
docker compose restart api   # remonta a pasta de tiles
```

O script lê pela rede só o recorte da cena no catálogo aberto do INPE (STAC em https://data.inpe.br/bdc/stac/v1, coleção `CB4A-WPM-L4-DN-1`, sem login), faz a fusão pancromática e gera tiles XYZ dos zooms 12 a 17. A busca de cenas por área e data: `POST /search` nesse STAC com `bbox` e `datetime`.

## Testes

```bash
cd apps/api && npx tsx --test src/*.test.ts            # tiles, leituras mensais, comparação, projeção, indicadores, alertas, recargas e chuva
docker compose run --rm adapter-eucalyptus python test_count.py   # contagem em imagem sintética
cd apps/web && npx playwright test                     # E2E com a stack no ar; cada spec apaga o que cria (talhão ou análise avulsa)
```

Desempenho (latência por etapa, para o capítulo de avaliação): `docker compose exec -T api npm run bench` dispara `BENCH_RUNS` análises (padrão 5) de cada tipo numa área compatível (a de nome `BENCH_PLOT_NAME`, padrão "Talhão 12", se for do tipo certo; senão a primeira do tipo) e mede captura, fila, processamento e tempo total. A tabela markdown sai no stdout e os dados brutos em `apps/api/bench/<timestamp>.json` (dentro do container o JSON fica em `/app/bench`; rode `cd apps/api && npm run bench` no host para gravar na pasta do repositório).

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
