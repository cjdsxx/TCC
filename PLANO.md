# Plano de Desenvolvimento do TCC

**Título provisório:** Plataforma extensível para análise de imagens orbitais no monitoramento rural: arquitetura de integração e estudo de caso em contagem de árvores de eucalipto

**Prazo:** entrega em 1º de dezembro de 2026. Início em 16 de outubro de 2026. Seis semanas e meia.

**Premissa de risco:** o TCC fica completo com zero entrega dos colegas. Só o adaptador de eucalipto é esperado como real. Café e piscinas entram como adaptadores simulados que provam a extensibilidade da arquitetura.

---

## 1. Pergunta de pesquisa e objetivos

**Pergunta:** como projetar uma plataforma que acople modelos de análise de imagem desenvolvidos de forma independente a uma única interface de apoio à decisão, sem que cada modelo precise conhecer a plataforma?

**Objetivo geral:** projetar, implementar e avaliar uma plataforma web extensível para análise de imagens no monitoramento de propriedades rurais.

**Objetivos específicos:**

| # | Objetivo | Evidência no texto |
|---|---|---|
| OE1 | Definir um contrato de integração (OpenAPI) que qualquer modelo implementa | `contracts/adapter.openapi.yaml` + capítulo de arquitetura |
| OE2 | Implementar pipeline assíncrono de análise com fila, status e histórico | API + tabela de jobs + medições |
| OE3 | Construir interface com mapa georreferenciado, gráficos e série histórica por talhão | Frontend + capturas de tela |
| OE4 | Validar extensibilidade plugando três tipos de análise (um real, dois simulados) | Contagem de linhas alteradas no núcleo para adicionar cada tipo (meta: zero) |
| OE5 | Avaliar usabilidade (SUS) e desempenho (latência por etapa) | Capítulo de avaliação |

**Sobre "previsão":** o sistema faz projeção linear sobre a série histórica de cada talhão (`apps/api/src/insights.ts`): regressão simples, extrapolada até um alvo (80% maduro, reservatório vazio). No texto chamar de "projeção de tendência", nunca de modelo preditivo. Modelo treinado fica em trabalhos futuros.

**Metodologia:** Design Science Research (Hevner). Artefato = a plataforma. Ciclos: projeto do contrato, construção, avaliação.

---

## 2. Arquitetura

```
[web: React]  --HTTP-->  [api: Fastify/TS]  --SQL-->  [PostgreSQL + PostGIS]
                              |  worker (polling da tabela jobs)
                              +--HTTP--> [adapter-eucalyptus: Python, real]
                              +--HTTP--> [adapter-stub: Python, café simulado]
                              +--HTTP--> [adapter-stub: Python, piscina simulada]
```

**Decisões e trade-offs:**

- **Sem Redis, sem MinIO.** A fila é uma tabela `analyses` com coluna `status` e um worker que faz polling com `FOR UPDATE SKIP LOCKED`. Imagens ficam em disco num volume. Para um usuário e um worker isso basta, e são dois serviços a menos para manter. Caminho de evolução documentado no texto: BullMQ e S3 se houver múltiplos workers.
- **Adaptadores são processos HTTP separados.** O núcleo descobre os adaptadores por variável de ambiente. Adicionar um tipo de análise = subir um container novo e adicionar uma linha no `.env`. Zero alteração no núcleo. Isso é o OE4.
- **Imagem vem de tiles XYZ.** O talhão é um polígono; a API baixa os tiles que cobrem o bbox e monta a imagem. A fonte é configurável: hoje Esri World Imagery, porque é pública e não exige download; CBERS-4A entra servindo o GeoTIFF do INPE como XYZ. Trade-off: resolução e data da imagem Esri variam por região e não são controláveis; para o texto, a cena CBERS-4A é a fonte científica, a Esri é a demonstração.
- **Contrato mínimo.** Cada adaptador expõe `GET /health` e `POST /analyze`. Recebe imagem e parâmetros, devolve um resumo numérico, detecções opcionais e uma imagem de sobreposição opcional. Simples o bastante para um colega implementar em uma tarde.
- **BFF em Node, adaptadores em Python.** Node porque é a sua especialidade e o frontend já é TypeScript. Python porque é o ecossistema de visão computacional e é o que os colegas usarão.

---

## 3. Cronograma semanal

Escrita da monografia corre em paralelo desde a semana 1: uma hora por dia, começando por introdução e referencial. Não deixar para o fim.

| Semana | Datas | Entrega de código | Entrega de texto | Verificação |
|---|---|---|---|---|
| 1 | 16–22 out | Contrato OpenAPI, esqueleto (compose, api, web), adaptador simulado, upload → job → resultado ponta a ponta | Introdução, objetivos, cronograma aprovado pelo orientador | `docker compose up` e um upload retorna resultado simulado na tela |
| 2 | 23–29 out | **Código entregue em 16/out, adiantado.** Mapa com satélite (Esri), cadastro de talhão (polígono), captura da imagem do talhão por tiles, análise vinculada a talhão, adaptador de eucalipto baseline (OpenCV). **Pendente:** cena CBERS-4A real servida como tiles, e medir o erro do baseline contra contagem manual num talhão de eucalipto de verdade | Referencial teórico: sensoriamento remoto, CV, integração, DSR | Contagem real numa cena de eucalipto, com erro medido contra contagem manual |
| 3 | 30 out–5 nov | **Código entregue em 16/out, adiantado.** Painel com tiles, alertas e cards por talhão; gráficos de série por tipo com projeção linear e alvo; indicadores interpretados (árvores/ha, falha de plantio, ponto de colheita, autonomia do reservatório); configurações por talhão; seed de demonstração com 8 semanas. Redesign visual com pesquisa documentada em `apps/web/src/index.css`. **Pendente:** overlay das detecções sobre o mapa (hoje só no detalhe da análise) | Capítulo de arquitetura | Três tipos de análise funcionando sem alterar o núcleo |
| 4 | 6–12 nov | **Código entregue em 16/out, adiantado.** 6 testes Playwright E2E (`apps/web`, `npm run test:e2e`): painel, desenho de talhão, análise por satélite, configurações, upload. Script `npm run bench` em `apps/api` gera a tabela de latências por etapa (captura, fila, processamento, total) com mediana e p95. Overlay das detecções sobre o mapa e exclusão de talhão. **Data de corte continua 12 de novembro** para o backend real do colega | Capítulo de implementação | Playwright verde; tabela de latências gerada |
| 5 | 13–19 nov | Correções da avaliação. Congelar funcionalidades | Avaliação de usabilidade com 5 a 8 pessoas (SUS) e análise dos dados. **Kit pronto em `docs/avaliacao/`** (protocolo, roteiro de 6 tarefas, SUS em português validado, termo, CSV + `calcular_sus.py`, protocolo de erro do eucalipto) | Pontuação SUS calculada; relatório de desempenho pronto |
| 6 | 20–26 nov | Só correção de bug | Resultados, discussão, conclusão, resumo. **Rascunhos dos capítulos 1 a 7 e referências já em `docs/monografia/`** (16/out); o capítulo 6 tem tabelas vazias aguardando SUS, bench final e erro do baseline; `00-estrutura-e-orientacoes.md` lista os marcadores pendentes | Texto completo em revisão do orientador |
| 7 | 27 nov–1 dez | Nada | Revisão final, formatação ABNT, slides | Entrega |

**Regra de corte:** adaptador de colega não integrado até 12 de novembro entra no texto como simulado. Sem exceção.

---

## 4. Estrutura da monografia

1. Introdução: contexto, problema, pergunta, objetivos, justificativa
2. Referencial teórico: sensoriamento remoto e CBERS-4A, visão computacional aplicada ao rural, arquitetura de integração (contratos, adaptadores, mensageria), usabilidade e SUS
3. Metodologia: DSR, etapas, instrumentos de avaliação
4. Arquitetura proposta: contrato, componentes, fluxo de uma análise, decisões e trade-offs
5. Implementação: stack, estrutura do repositório, o adaptador de eucalipto, os adaptadores simulados
6. Avaliação: extensibilidade (OE4), desempenho (OE5), usabilidade (OE5), erro do modelo de eucalipto
7. Conclusão e trabalhos futuros: predição temporal, múltiplos workers, integração dos modelos dos colegas

---

## 5. Riscos

| Risco | Probabilidade | Mitigação |
|---|---|---|
| Colegas não entregam | Alta | Já assumido. Simulados desde a semana 1 |
| Colega do eucalipto não entrega | Média | Baseline próprio (OpenCV) na semana 2. DeepForest como alternativa |
| Sem usuários para o SUS | Média | Colegas de curso e professores servem. Mínimo 5 |
| Escrita atrasa | Alta | Uma hora por dia desde a semana 1. Orientador recebe capítulo por semana |
| Escopo cresce | Alta | Congelamento em 13 de novembro. Ideia nova vai para "trabalhos futuros" |

---

## 6. Fora de escopo (vai para trabalhos futuros)

- Modelo preditivo de colheita ou de nível de água
- Autenticação multiusuário
- Deploy em nuvem
- Múltiplos workers e fila distribuída
- Treinamento de modelo próprio
