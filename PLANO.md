# Plano do TCC

**Título do artigo:** Talhão Vista: painel web de apoio à decisão para o monitoramento de talhões de eucalipto e reservatórios por imagens de satélite

**Formato final:** artigo de desenvolvimento de sistema, em `docs/artigo/`. Os rascunhos de monografia em `docs/monografia/` são material de apoio no enquadramento antigo e não serão entregues.

**Prazo:** entrega em 1º de dezembro de 2026. Este plano foi reescrito em 20 de outubro de 2026, após a reunião com o orientador, que confirmou o enquadramento abaixo.

**Enquadramento confirmado:** os colegas do grupo constroem modelos que olham uma imagem e devolvem um número (árvores num talhão, água num reservatório). Este TCC constrói o painel onde esses números viram informação para quem decide: no mapa, ao longo do tempo, com explicação, alerta e tendência. Medir o erro do contador de eucalipto é objeto do TCC do colega, não deste.

**Premissa de risco:** o TCC fica completo com zero entrega dos colegas. Cada tipo de análise é atendido por um simulador que segue o contrato combinado. Modelo de colega não integrado até **12 de novembro de 2026** entra no texto como simulado, declarado como limitação. Sem exceção.

---

## 1. Pergunta de pesquisa e objetivos

**Pergunta:** como apresentar, numa única interface, os resultados de modelos diferentes de análise de imagens, de forma que um usuário não técnico entenda a situação de cada área e saiba quando agir?

**Objetivo geral:** projetar, implementar e avaliar um painel web de apoio à decisão que integre, numa só interface, os resultados de modelos independentes de análise de imagens de satélite para talhões de eucalipto e reservatórios de irrigação.

**Objetivos específicos:**

| # | Objetivo | Evidência no artigo |
|---|---|---|
| OE1 | Definir um contrato de integração (OpenAPI) que qualquer modelo implementa sem conhecer o painel | `contracts/adapter.openapi.yaml`, guia de uma página para os colegas (`docs/integracao-colegas.md`), seção de arquitetura |
| OE2 | Implementar o pipeline assíncrono de análise: captura da imagem da área, fila, worker, status e histórico | API, tabela `analyses`, medições de latência por etapa (`npm run bench`) |
| OE3 | Construir a interface com mapa georreferenciado, gráficos de evolução, histórico e interpretação dos números (indicadores com faixa, alerta, projeção de tendência) | Frontend, capturas de tela, tabela "número do modelo → o que o painel mostra" |
| OE4 | Demonstrar a extensibilidade com dois tipos de área (eucalipto e reservatório) atendidos por adaptadores intercambiáveis (simulador ou modelo real) | Zero linhas alteradas no núcleo para trocar o simulador pelo modelo do colega; só a URL em `ADAPTER_URLS` |
| OE5 | Avaliar a usabilidade do painel com usuários (SUS, taxa de conclusão e tempo por tarefa) | Kit em `docs/avaliacao/`, sessões de 13 a 19 de novembro, seção de avaliação |

**Sobre "previsão":** o painel faz projeção linear sobre a série histórica de cada área (`apps/api/src/insights.ts`): regressão simples extrapolada até um alvo (reservatório vazio, por exemplo). No texto chamar de "projeção de tendência", nunca de modelo preditivo.

**Metodologia:** Design Science Research. Artefato = o painel. Ciclos: contrato de integração, construção, avaliação com usuários.

---

## 2. Arquitetura resumida

```
[web: React + Vite]  --HTTP-->  [api: Fastify/TS]  --SQL-->  [PostgreSQL + PostGIS]
                                     |  worker (polling da tabela analyses)
                                     +--HTTP--> [adapter-eucalyptus: Python]  contador baseline (OpenCV) até o modelo do colega chegar
                                     +--HTTP--> [adapter-stub: Python]        reservatório simulado
                                     +--HTTP--> Open-Meteo (chuva no centroide do reservatório, cache de 6 h)
                                     +--tiles-> Esri World Imagery (captura e mapa) e cena CBERS-4A servida em /api/cbers-tiles/
```

Dois tipos de área (`plots.kind`): `eucalyptus` (análise `eucalyptus_count`) e `reservoir` (análise `pool_capacity`). A API recusa com 400 uma análise incompatível com o tipo da área. As telas nunca pedem para escolher o tipo de análise.

**Decisões e trade-offs que continuam valendo:**

- **Sem Redis, sem MinIO.** A fila é a tabela `analyses` com coluna `status` e um worker que faz polling com `FOR UPDATE SKIP LOCKED`. Imagens ficam em disco num volume. Para um usuário e um worker isso basta e são dois serviços a menos. Evolução documentada: BullMQ e S3 se houver múltiplos workers.
- **Adaptadores são processos HTTP separados.** O núcleo descobre os adaptadores por `ADAPTER_URLS`. Trocar o simulador pelo modelo do colega é trocar uma URL. Nenhuma tela muda. Isso é o OE4.
- **Contrato mínimo.** `GET /health` e `POST /analyze`. Recebe imagem e parâmetros (coordenadas da área incluídas), devolve resumo numérico, detecções opcionais e sobreposição opcional. Simples o bastante para um colega implementar numa tarde. Se o modelo preferir outra imagem (CBERS-4A, por exemplo), recorta pelas coordenadas.
- **Imagem vem de tiles XYZ.** A área é um polígono; a API baixa os tiles que cobrem o bbox (zoom 18, cerca de 0,6 m/px) e monta a imagem. Esri World Imagery é a demonstração; a cena CBERS-4A (INPE, 2 m) entra como camada do mapa. Trade-off: resolução e data da imagem Esri não são controláveis.
- **BFF em Node, adaptadores em Python.** Node porque o frontend já é TypeScript; Python porque é o ecossistema dos colegas.
- **Interpretação no servidor, não no modelo.** O modelo devolve um número; o painel calcula árvores por hectare, falhas de plantio, produção estimada de madeira, nível do reservatório, autonomia, recargas e projeção, a partir de referências configuradas por área (densidade planejada, volume por árvore, capacidade, consumo). Mantém o contrato do modelo mínimo e concentra a lógica de decisão num lugar testável.
- **Cadastro por CSV no cliente.** O parse do CSV (separador `;` ou `,`, decimal com vírgula) acontece no navegador, com pré-visualização e erro por linha; a API só recebe `POST /api/plots` por área. O servidor não precisa de endpoint de upload de arquivo.

---

## 3. Estado em 20 de outubro de 2026

| Frente | Situação |
|---|---|
| Painel (mapa, painel geral, gráficos, indicadores, alertas, projeção, histórico, configurações por área, CSV, camada CBERS-4A) | Pronto |
| Eucalipto (contagem, árvores/ha, falhas de plantio, produção estimada de madeira) | Pronto, com contador baseline próprio enquanto o modelo do colega não chega |
| Reservatórios (nível, autonomia, recargas, chuva via Open-Meteo) | Básico. Aguarda detalhes do aluno responsável para fechar os indicadores |
| Contrato com os colegas | Escrito, com guia e exemplo. Falta apresentar ao grupo |
| Testes | Testes de unidade da API, teste do contador, 6 E2E com Playwright, script `bench` |
| Kit de avaliação (`docs/avaliacao/`) | Pronto para o sistema atual: protocolo, roteiro de 6 tarefas, SUS em português, termo, CSV de teste, script de cálculo |
| Artigo (`docs/artigo/`) | Em redação |

---

## 4. Cronograma de 20 de outubro a 1º de dezembro

| Semana | Datas | Entrega | Verificação |
|---|---|---|---|
| 1 | 20 a 26 out | Plano e kit de avaliação no enquadramento confirmado. Apresentar o contrato aos colegas e formalizar o corte de 12/11. Artigo: introdução, método e arquitetura a partir dos rascunhos | Colegas com o guia em mãos; seções 1 a 4 do artigo rascunhadas |
| 2 | 27 out a 2 nov | Reservatórios: fechar indicadores quando o aluno mandar os detalhes (se não mandar, ficam como estão e o texto declara). Artigo: implementação e figuras (capturas das telas, diagramas exportados) | Capturas finais salvas em `docs/artigo/img/` |
| 3 | 3 a 9 nov | Integrar o modelo de cada colega que entregar (trocar a URL, rodar os E2E). Piloto da avaliação com uma pessoa de confiança; ajustar enunciados e tempos esperados. Rodar o `bench` final | E2E verdes com o modelo integrado; piloto feito; tabela de latências gerada |
| 4 | 10 a 19 nov | **12/11: corte para modelos dos colegas.** Congelar funcionalidades. Sessões de avaliação com 5 a 8 pessoas de 13 a 19/11, com `seed -- --reset` antes de cada uma | `sus-respostas.csv` preenchido; `calcular_sus.py` rodado |
| 5 | 20 a 26 nov | Só correção de bug. Artigo: resultados, discussão, limitações, conclusão, resumo | Artigo completo em revisão do orientador |
| 6 | 27 nov a 1º dez | Revisão final, formatação, slides | Entrega |

Escrita corre em paralelo desde a semana 1. Orientador recebe uma seção por semana.

---

## 5. Estrutura do artigo

Artigo de desenvolvimento de sistema, em `docs/artigo/`. Estrutura de referência (a redação final é do artigo, não deste plano):

1. **Introdução:** contexto do monitoramento rural por imagem; o problema do número solto e das ferramentas separadas; pergunta de pesquisa; objetivos; organização do texto.
2. **Fundamentação e trabalhos relacionados:** imagens de satélite (CBERS-4A, tiles XYZ); integração por contrato (OpenAPI, adaptadores como processos); apoio à decisão e visualização; usabilidade (ISO 9241-11, SUS).
3. **Método:** Design Science Research resumido; ciclos executados; instrumentos de avaliação por objetivo.
4. **O sistema Talhão Vista:** visão de quem usa (painel, área no mapa, histórico); arquitetura e contrato (OE1); pipeline de análise (OE2); interface e interpretação dos números (OE3); extensibilidade e o que muda quando um colega entrega (OE4); tecnologias.
5. **Avaliação:** protocolo de usabilidade (OE5); extensibilidade (diff ao trocar o adaptador); desempenho (latência por etapa).
6. **Resultados e discussão:** SUS, tarefas, problemas observados e correções; limitações.
7. **Conclusão e trabalhos futuros.**

Referências e, como apêndices, o roteiro de tarefas e o questionário SUS.

---

## 6. Riscos

| Risco | Probabilidade | Mitigação |
|---|---|---|
| Colegas não entregam os modelos | Alta | Já assumido. Simuladores desde o início; eucalipto tem contador baseline próprio para o painel ter um exemplo real |
| Aluno dos reservatórios não manda os detalhes | Média | Reservatórios ficam básicos (nível, autonomia, recargas, chuva) e o texto declara |
| Sem usuários para o SUS | Média | Colegas de curso e professores servem. Mínimo 5. Piloto na semana 3 |
| Internet ou tiles Esri fora do ar durante uma sessão | Baixa | Testar a conexão antes de cada sessão; a T4 depende da captura. Se cair, anotar e repetir a T4 no fim |
| Escrita atrasa | Alta | Uma seção por semana ao orientador desde a semana 1 |
| Escopo cresce | Alta | Congelamento em 12 de novembro. Ideia nova vai para "trabalhos futuros" |

---

## 7. Fora de escopo (vai para trabalhos futuros ou é de outro TCC)

- Medir o erro do contador de eucalipto contra contagem manual: TCC do colega. O protocolo que havia aqui foi movido para `docs/para-colega-eucalipto/protocolo-erro.md`.
- Modelo preditivo de nível de água ou de crescimento (hoje é projeção linear)
- Autenticação multiusuário
- Deploy em nuvem e aplicativo de celular
- Múltiplos workers e fila distribuída
- Treinamento de modelo próprio
