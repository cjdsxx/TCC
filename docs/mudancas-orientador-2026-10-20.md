# Mudanças pedidas pelo orientador (reunião de 20/10/2026)

Anotação do aluno:

> gráfico de evolução durante o tempo
> cadastrar novo talhão, subindo csv com coordenadas do talhão.
> qual a produção estimada de madeira
> os talhões já são predefinidos, serve para as piscinas
> Reservatório: percentual de todos reservatórios; tendência de esvaziamento; tendência de chuva, quanto encheu naquela chuva
> retirar o café do software pois não ta muito conexo com o tema

## Enquadramento

O TCC é o painel web (telas + servidor do painel) que exibe os resultados dos modelos dos colegas. O sistema passa a ter **dois tipos de área**: talhão de eucalipto e reservatório de irrigação. Café sai por completo.

## Contrato entre servidor (apps/api) e telas (apps/web)

### Áreas (`plots`)

- Nova coluna `kind text NOT NULL` com `CHECK (kind IN ('eucalyptus','reservoir'))`. Migração: linhas existentes recebem `'eucalyptus'`.
- `Plot` ganha `kind: "eucalyptus" | "reservoir"`.
- `POST /api/plots` body: `{ name, kind, geometry }`.
- Tipo de análise por tipo de área: `eucalyptus` → `eucalyptus_count`; `reservoir` → `pool_capacity`. `POST /api/plots/:id/analyses` com `type` incompatível com `kind` → 400. O corpo continua aceitando `{ type }`, e as telas sempre mandam o tipo correto (sem seletor de tipo na tela).
- `PlotSettings`:
  - eucalipto: `expectedTreesPerHa?`, `woodVolumePerTreeM3?` (novo)
  - reservatório: `poolCapacityM3?`, `irrigationM3PerDay?`

### Insights (`GET /api/plots/:id/insights`)

Mesmo shape de hoje, mais:

- Eucalipto, novos indicadores:
  - `woodVolumeM3`: produção estimada de madeira no talhão = árvores × volume por árvore. Rótulo "Produção estimada de madeira", unidade `m³`, status `info`.
  - `woodVolumePerHa`: `m³/ha`, status `info`.
  - Volume por árvore = `settings.woodVolumePerTreeM3 ?? DEFAULT_WOOD_VOLUME_PER_TREE_M3`. O padrão deve vir de referência verificada (Embrapa ou literatura florestal brasileira) para eucalipto em idade de corte; o `hint` deve dizer que é estimativa configurável.
- Reservatório, novo campo opcional em `TypeInsight`:
  - `events?: { from: string; to: string; gainedM3: number }[]` — cada intervalo entre duas análises consecutivas em que o volume subiu (recarga). ISO strings.
- Café: removido de `insights.ts` (tipo desconhecido continua genérico).

### Chuva (`GET /api/plots/:id/weather`) — novo, só para `kind = reservoir` (400 para eucalipto)

Fonte: Open-Meteo (gratuita, sem chave), precipitação diária no centroide da área, últimos ~90 dias + próximos 7 dias de previsão. Cache em memória por área por 6 h. Timeout 10 s. Sem internet ou falha da fonte → 503 `{ error }`.

```ts
{
  daily: { date: string /* YYYY-MM-DD */; precipitationMm: number; forecast: boolean }[];
  past30Mm: number;          // chuva acumulada nos últimos 30 dias
  next7Mm: number;           // chuva prevista nos próximos 7 dias
  events: { from: string; to: string; gainedM3: number; rainMm: number }[]; // recargas cruzadas com a chuva do intervalo
  m3PerMm: number | null;    // média de m³ ganhos por mm de chuva nas recargas com chuva > 0
  expectedGainNext7M3: number | null; // next7Mm × m3PerMm
}
```

### Simuladores e compose

- `adapter-coffee` sai do `docker-compose.yml` e de `ADAPTER_URLS`. Perfil de café sai de `adapters/stub/main.py`.

### Seed (`npm run seed`)

- Opção `--reset`: apaga tudo e recria com datas relativas ao dia em que roda (resolve datas vencidas antes das sessões de avaliação).
- 2 talhões de eucalipto e 4 reservatórios, em área rural perto de [-21.30, -45.10]. Nomes no estilo de cadastro real ("Talhão 12", "Reservatório Sede").
- Reservatórios: 10 semanas com esvaziamento pela irrigação e 2 a 3 recargas (chuvas), percentuais diferentes entre eles (um crítico, um em atenção, dois ok).
- Eucalipto: 4 a 6 análises.

### CSV de cadastro (telas fazem o parse e chamam `POST /api/plots` por área)

```
nome;tipo;latitude;longitude
Talhão 12;eucalipto;-21,3012;-45,1034
Talhão 12;eucalipto;-21,3012;-45,1001
...
```

- Uma linha por vértice, na ordem do contorno; linhas com o mesmo `nome` formam uma área; mínimo 3 vértices.
- `tipo`: `eucalipto` ou `reservatorio` (aceitar com ou sem acento, maiúsculas).
- Separador `;` ou `,`; decimal com vírgula ou ponto (formato do Excel brasileiro). Cabeçalho obrigatório.
- Pré-visualização antes de salvar (áreas, vértices, erros por linha); resultado por área (criada / erro).
- Exemplo em `docs/exemplo-areas.csv`.
