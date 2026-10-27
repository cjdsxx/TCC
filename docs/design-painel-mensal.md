# Painel mensal: especificação (27/10/2026)

## O que o aluno pediu

> Vai servir como dashboard para previsão. Os números mostrados têm que ser fáceis de visualizar. Talhões e piscinas já estão escolhidos (os colegas passam quais). Serão atualizados com as fotos atuais uma vez por mês. Tem que ir fazendo comparativo, tendência, alertas.

## Modelo de operação

- As **áreas são fixas** (cadastradas uma vez, por CSV ou desenho). Não é um sistema de "desenhar e analisar na hora"; isso continua existindo, mas é secundário.
- **Uma leitura por área por mês.** A leitura é a análise feita sobre a imagem mais recente (captura de satélite pelo sistema ou imagem enviada pelo colega). Se houver mais de uma análise no mês, vale a **última** do mês.
- O painel responde, para cada área e para o conjunto, três perguntas: **como está este mês**, **o que mudou em relação ao mês anterior** e **para onde vai** (próximos 3 meses).

## Contrato (servidor → telas)

`GET /api/plots/:id/insights` continua com o shape atual e ganha, em cada `TypeInsight`:

```ts
monthly: { month: "YYYY-MM"; at: string; value: number; analysisId: string }[]; // última leitura de cada mês, asc
comparison: {
  current: { month: string; value: number };
  previous: { month: string; value: number } | null;   // mês imediatamente anterior com leitura, ou null
  delta: number | null;        // current − previous, na unidade
  deltaPct: number | null;     // em %, null se previous ausente ou previous.value = 0
} | null;                      // null sem leituras
forecast: { month: string; value: number }[];   // próximos 3 meses por regressão linear sobre `monthly` (≥ 2 meses), nunca negativo; [] se não há base
```

Indicadores (chaves novas ou alteradas; manter as existentes):

- Eucalipto: `treeChangePct` = variação de árvores vs mês anterior, em %. Status `ok` se ≥ −2, `warn` se < −2, `bad` se < −5. Hint: "Variação de árvores detectadas em relação ao mês anterior; queda pode indicar mortalidade, corte ou falha de detecção". Sem mês anterior: não emitir. `plantingGapPct`, `treesPerHa`, `woodVolumeM3`, `woodVolumePerHa` continuam.
- Reservatório: a data de esvaziamento (`projection.reachesAt`) passa a usar o **consumo configurado** (`settings.irrigationM3PerDay`) quando existir: `reachesAt = latest.at + latest.value / irrigationM3PerDay` dias; sem consumo configurado, mantém a tendência. Novo indicador `monthsToEmpty` (meses, 1 decimal) com status `ok` ≥ 3, `warn` ≥ 1, `bad` < 1. `fillPct` e `autonomyDays` continuam. `levelChangePct` = variação do volume vs mês anterior (%), status `info`.
- Alertas (`PlotInsights.alerts`): continuam gerados a partir de todo indicador `warn`/`bad`, agora com **frase de ação** no `message`: ex. "Talhão 7: perdeu 4,1% das árvores desde setembro. Verificar em campo." / "Reservatório Córrego Fundo: 16% da capacidade, esvazia em 0,4 mês no consumo atual. Reduzir irrigação ou planejar captação." Formato `"<nome>: <fato>. <ação>."`. Tabela de ações por indicador fica no código, uma frase por (indicador, status).

Chuva: sem mudança de contrato. A tela já cruza previsão com m³/mm.

Seed (`npm run seed`, `--reset`): **leituras mensais**, 8 meses (março a outubro de 2026, datas relativas: último dia útil de cada mês até o mês atual), 2 talhões e 4 reservatórios ao norte de Itamarandiba. Eucalipto: contagem quase estável com leve queda em um talhão (−3% num mês, para gerar alerta) e leve ganho no outro. Reservatórios: queda de abril a setembro (seca), recarga em outubro; um crítico, um atenção, dois ok. Reservatórios com `irrigationM3PerDay` configurado nos quatro.

## Telas

Princípios (skill `dataviz` + direção visual já existente em `index.css`):

- **Número grande primeiro, contexto depois.** Cada card: valor principal em destaque (inteiro para árvores e m³, 0 ou 1 decimal para %), unidade visível, embaixo a variação vs mês anterior com seta e sinal ("▲ +2,1% vs set.", "▼ −310 m³ vs set."), e o status com texto.
- **Mês como eixo.** Todos os gráficos têm o eixo X por mês ("mar", "abr", … "out"), ponto do mês atual destacado, projeção dos próximos 3 meses tracejada e em cor neutra, linhas de limiar/meta quando existirem.
- **Cores só para status e séries.** Verde/âmbar/vermelho exclusivamente para estado, sempre com texto. Séries: eucalipto e reservatório com as cores já definidas; várias séries no mesmo gráfico usam a paleta categórica de `MultiLineChart`.
- **Sem decimais inúteis, sem jargão.** "árvores", "m³", "%", "meses". Nada de `treesPerHa` na tela.

### Painel (vista inicial)

1. **Cabeçalho**: "Resumo de outubro de 2026" (mês da leitura mais recente entre as áreas) + "próxima leitura prevista: novembro".
2. **Alertas** (topo): lista com frase de ação, ordenada por gravidade; cada um com botão "Ver área".
3. **Eucalipto**: tiles grandes do conjunto (árvores totais com Δ vs mês anterior; madeira estimada total com Δ; falhas médias) + tabela por talhão: nome, árvores (Δ), falhas (status), madeira, minigráfico mensal, "Ver área". Abaixo, gráfico mensal de árvores por talhão (uma linha por talhão) com projeção tracejada.
4. **Reservatórios**: tile de nível total (Δ), tabela por reservatório: nível % (barra + Δ), "esvazia em ~N meses" (status), chuva prevista 7 dias (mm e +m³ se houver base); gráfico mensal de nível % por reservatório (uma linha cada), com limiares 50/25 e projeção tracejada.

### Página da área (ao selecionar no mapa)

1. **Este mês vs mês anterior**: dois números grandes lado a lado (ex.: "set. 15.415 árvores" → "out. 14.900 árvores"), Δ absoluto e % com seta, status.
2. **Gráfico mensal** com projeção de 3 meses (tracejada) e, para reservatório, barras de chuva por mês ao fundo (soma mensal da chuva medida) e limiares.
3. **Indicadores** como hoje, mas em grade de cards com valor grande, status com texto e a frase de interpretação.
4. **Tabela mensal**: mês, valor, Δ vs anterior, observação (recarga/queda).
5. **Reservatório**: previsão de chuva 7 dias (já existe) e a frase "sem chuva esvazia em X; com a chuva prevista, Y".
6. Ações: "Nova leitura" (captura de satélite) e "Enviar imagem do mês" (upload vinculado à área, não avulso). O upload passa a aceitar `plotId` para registrar a leitura mensal com a imagem do colega.

### Mapa

Mantém. Cor do polígono reflete o status da área (ok/atenção/crítico), com legenda.

## Fora de escopo agora

Sazonalidade/anos anteriores (só há 2026), modelo preditivo treinado, notificações por e-mail.
