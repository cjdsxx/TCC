# Contexto do artigo-modelo: Talhão Vista

Este é o contexto do projeto que a skill `paper-writing` exige antes de qualquer seção. Ele fixa o que o artigo-modelo afirma, com que evidência e com que palavras. A primeira seção abaixo descreve o `artigo.tex` de 5/12/2026 à noite, do oitavo ciclo. As seguintes descrevem as versões anteriores e valem como histórico onde divergirem.

## O que mudou em 5/12/2026 à noite (oitavo ciclo) e por quê

Uma segunda revisão simulada por IA (no papel de banca), sobre a versão do sétimo ciclo, deu 77 em 100 (`C:\Projetos Joabe\TCC2\parecer-banca-v2.md`, fora do repositório). O oitavo ciclo responde aos itens que não pediam pessoas:

- **Projeção do reservatório (N3).** O ritmo das três últimas leituras passou à frente do consumo configurado, que só entra com menos de duas leituras mensais. Motivo: no E3, o consumo foi o pior cálculo da data (84 contra 33 dias nas previsões que se cumpriram) e da projeção. A autonomia em dias continua pelo consumo e não gera alerta.
- **Reanálise fora do pré-registro (N4 e N5).** Está em `reanalise-pos-parecer.ts`, que grava `reanalise-pos-parecer-2026-12-05.txt`.
  - Contando as previsões censuradas, o erro da data passa de 30 dias em 81% pelo consumo e em 66% pelo ritmo.
  - Contando todo alerta crítico, como diz o C7, a subcontagem da primeira leitura gera alerta crítico de falhas em 10 de 80 casos, por dois meses: o C7 não foi atendido.
  - Placar: o C1 só confere a implementação; dos outros sete critérios, quatro foram atendidos e três não (C3, C6 e C7).
- **Reprodutibilidade.** `setimo-analisar.ts` importa `insights-setimo-ciclo.ts`, a cópia da versão avaliada, e reproduz os registros byte a byte. A tag nova é `artigo-2026-12-v2`.
- **Texto.**
  - Resumo com até 250 palavras.
  - Frases corrigidas sobre o OpenET, El Hachem e o levantamento da Maps4me.
  - Uma frase por limiar transposto (COGERH, Cantareira, Embrapa).
  - A anterioridade do pré-registro se apoia só nas datas do autor.
  - A recarga simulada tem a forma da Eq. 3.
  - O apêndice de parâmetros saiu para o pré-registro.
  - Endereços sem quebra no hífen.

## O que mudou em 5/12/2026 (sétimo ciclo) e por quê

Um parecer de banca sobre a versão de 12 páginas deu 56 em 100. O texto está em `C:\Projetos Joabe\TCC2\parecer-banca.md`, fora do repositório. A versão de 5/12 responde a ele:

- **Critérios.** Os da Tabela III de 4/12 tinham sido escritos depois dos experimentos: o registro da sessão mostra os experimentos das 22h22 às 22h37 e a tabela às 22h43. O artigo diz isso. Os experimentos do sétimo ciclo seguem `preregistro-setimo-ciclo.md`, gravado no commit `5597ef3` antes de rodar, com os desvios anotados no fim.
- **Sistema.**
  - queda de contagem acima de 5% fica "a confirmar";
  - projeção e dias até esvaziar no ritmo dos três últimos meses, ou no consumo;
  - recarga somando o consumo;
  - data da imagem obrigatória;
  - captura da Esri retirada e mapa no OpenStreetMap + CBERS-4A;
  - moldura de 8 px no adaptador de volume;
  - média ponderada das falhas;
  - adiamento pela chuva em dias inteiros;
  - ação do alerta de falhas segundo a Embrapa (replantio só até 30 dias do plantio).
- **Experimentos E1 a E5.**
  - E1: regras sobre a contagem verdadeira e com ruído;
  - E2: dez talhões com o algoritmo real, perdas espalhadas e graduais;
  - E3: doze reservatórios num mundo diário com consumo variável, evaporação e chuva;
  - E4: projeção em 1, 2 e 3 meses;
  - E5: erros injetados, comparando com a regra antiga (`insights-sexto-ciclo.ts`).
- **Diagnóstico do volume.** O excesso vem do algoritmo de volume: o fundo do tronco é calculado sem o talude. Duas contribuições pequenas eram nossas e foram corrigidas: o gerador desenhava a lâmina com 0,3 m numa imagem lida com 0,3003 m, e o adaptador deixava a morfologia encher a faixa junto à borda.
- **Fundamentação.** Entraram:
  - controle de qualidade de dados: QARTOD e El Hachem et al.;
  - os comparáveis IPM Decisions, OpenET e AgroDSS, na Tabela I nova;
  - o erro dos algoritmos: Li et al., Fantinel et al., Zhang et al. e Teixeira et al.;
  - as fontes dos limiares (Embrapa, COGERH, ANA/DAEE) e da madeira (Ibá 2026);
  - a frase da OGC corrigida.
- **Referências.** O estilo passou a ser `IEEEtran-pt.bst`, uma cópia do IEEEtran com "e", "em", "n." e "ed." em português.
- **Saíram:**
  - a latência como seção, que virou uma frase;
  - a tabela de testes e a do geral contra específico, que viraram texto;
  - a tabela da demonstração;
  - a leitura sobre imagem real da Esri;
  - a Equação do tamanho do pixel pelo nível de aproximação.

Numeração de 5/12/2026:
- **Tabelas:** I comparáveis; II ciclos; III objetivos e critérios; IV campos do contrato; V regras de plausibilidade; VI indicadores, ações e fontes dos limiares; VII integrações; VIII alertas com ruído (E1 e E2); IX reservatórios (E3); X erros injetados (E5); XI parâmetros (apêndice).
- **Figuras:** 1 partes do sistema; 2 topo do painel; 3 gráfico de um reservatório; 4 detalhe de uma contagem.
- **Equações:** 1 projeção; 2 dias até esvaziar; 3 razão entre recarga e chuva.

Origem dos números novos: `setimo-resultado-2026-12-05.txt` e `setimo-numeros-2026-12-05.json` (saída de `setimo-analisar.ts`), com os brutos em `setimo-talhoes-2026-12-05.json` e `setimo-reservatorios-2026-12-05.json`. A conta do custo total das integrações (54 a 377 linhas) soma as 47 + 7 linhas da primeira passagem e as 323 do quinto ciclo (`git show --numstat edd9133`).

No passo 4 do roteiro você escreve o seu, em `docs/artigo/project_context.md`, com as suas palavras. Leia este arquivo só depois, para comparar os fatos.

## O que mudou em 4/12/2026 e por quê

O autor pediu uma avaliação do artigo como se fosse uma banca. O parecer deu 72 em 100 e apontou erros de texto e fraquezas de avaliação. A versão de 4/12/2026 responde assim:

- **Quinto ciclo.** Os seis defeitos que tinham ficado em aberto na avaliação foram corrigidos no código: envio de imagem a uma área, referência tomada por contagem, projeção pela ordem das leituras, limiares divergentes da autonomia, parâmetros do pedido fora do contrato e falta de aviso do contorno do reservatório. O artigo ganhou a sexta contribuição ("Retorno da avaliação ao projeto"), a Seção V-I e a Tabela XII.
- **Trabalhos relacionados.** Entraram nove referências conferidas na fonte (registro em `referencias-verificadas.md`) e a Tabela I, que põe o Talhão Vista ao lado do Clipper, do DLHub, do openEO e da TerraBrasilis.
- **Objetivos.** A introdução passou a trazer o objetivo geral e os três específicos.
- **Rotas nomeadas.** O texto diz `GET /health` e `POST /analyze`.
- **Modelo de usuário.** O texto passou a dizer a regra da opção de lista e do arquivo (sem preparação mental), a margem de erro de 21% do modelo e que não há outro desenho para comparar. O valor de 0,20 s do botão do mouse estava certo: está na Figura 1 de Card, Moran e Newell, na nota do operador de apontar.
- **Figuras.** Refeitas em janela mais estreita, com o dobro de pixels por pixel de tela, para o texto da tela ficar legível: o topo das duas abas do resumo lado a lado (Figura 3), três trechos da seção de um reservatório (Figura 4) e três detalhes de análise (Figura 5). Roteiro: `apps/web/e2e/_figuras.ts`.
- **Tamanho: 15 páginas.** Uma primeira versão do dia cortou, para caber em 14, a figura do comando SQL, a tabela das ações dos alertas, o mapa do artigo no fim da introdução e o parágrafo de abertura da Seção IV. O autor aceitou 15 páginas no mesmo dia, e os quatro voltaram. Seguem fora só frases repetidas. O Word sai com 14 páginas, porque pagina de outro modo.

Numeração de 4/12/2026. Tabelas: I sistemas comparados, II ciclos, III campos do contrato, IV geral e por tipo de área, V indicadores com limiar, VI ações dos alertas, VII as duas integrações, VIII as seis áreas de demonstração, IX testes por módulo, X latência, XI modelo de usuário, XII correções do quinto ciclo. Figuras: 1 blocos do sistema, 2 comando da fila, 3 topo do resumo, 4 seção de um reservatório, 5 detalhes de três análises. Subseções da Seção V: A integrações, B terceiro tipo, C leitura real, D demonstração, E testes, F latência, G modelo de usuário, H discussão, I correções, J limitações.

Números novos e de onde vêm:

| Número no artigo | Valor | Como refazer | Arquivo bruto |
|---|---|---|---|
| Testes unitários | 89 (58 no servidor: 37 `insights`, 10 `tiles`, 6 `weather`, 5 `bench`; 31 na interface web: 10 `csv`, 6 `summary`, 5 `forecast`, 4 `monthlyRows`, 6 `format`); treze entraram no quinto ciclo | os comandos no começo de cada bloco do arquivo bruto | `apoio/testes-2026-12-04.txt` |
| Testes de ponta a ponta | 9, em sete arquivos de `apps/web/e2e`; um novo e três alterados no quinto ciclo | `npx playwright test` em `apps/web` | `apoio/testes-2026-12-04.txt` |
| Linhas alteradas no quinto ciclo | 323 em 14 arquivos da plataforma (servidor e interface web, sem testes); 99 no contrato; 1 de código no adaptador de contagem; 11 em `seed.ts`; um comentário no adaptador de volume | `git diff --numstat -- apps adapters contracts`, somando inserções e remoções, enquanto as mudanças não forem commitadas; depois, `git show --numstat` do commit | histórico do Git |
| Contagem pela imagem enviada | talhão de 1,43 ha; 400 x 400 px; 0,30 m por pixel deduzido; 2.233 árvores para 2.280 do gerador (2,1% abaixo); 134 falhas; indicador de 6,5% para 5,1% no gerador; recusa da imagem de 440 x 220 | `python docs/artigo/apoio/envio-de-imagem-talhao.py` | `apoio/envio-de-imagem-talhao-2026-12-04.txt` |
| Leitura real do reservatório, repetida | os mesmos 28.416 m³, 9.910 m², 98%, 3,05 m e 85 em 100 | "Nova leitura" num reservatório com o contorno do Reservatório Sede, 3,5 m e talude 1 | Figura 5, à esquerda |
| Nível 19 sem imagem | o serviço devolve um ladrilho com o aviso "Map data not yet available" | `python docs/artigo/apoio/niveis-de-aproximacao.py` | `apoio/niveis-de-aproximacao-2026-11-24.txt` |
| Quarta rodada de latência | medianas no servidor de 2,0 s (talhão) e 0,8 s (reservatório); adaptador de contagem em 1,2 s; a mais lenta chegou ao roteiro em 4,2 s; computador na bateria e contêineres de outros projetos em execução | `docker compose exec -T -e BENCH_RUNS=10 api npm run bench` | `apoio/medicao-latencia-2026-12-04.json` |
| Modelo de usuário, repetido | as mesmas ações nas oito tarefas; esperas de 5,2 s e 4,0 s | `node ../../docs/artigo/apoio/tarefas-klm.mjs`, a partir de `apps/web` | `apoio/tarefas-klm-2026-12-04.txt` |
| Espera na tela, decomposta | três leituras de reservatório chegaram à tela em 2,1 a 4,4 s; a captura levou de 0,5 a 1,8 s | `npx tsx e2e/_espera.ts`, a partir de `apps/web` | `apoio/espera-na-tela-2026-12-04.txt` |
| Sétimo defeito | a previsão de chuva mostrava cada dia com a data da véspera; achado na conferência das figuras, corrigido em `RainForecast.tsx` com um teste em `format.test.ts` | abrir a seção de um reservatório e comparar os dias com `GET /api/plots/:id/weather` | Figura 4, ao centro |
| Projeção contra o último mês | cinco das seis áreas: os quatro reservatórios subiram em novembro e a projeção de dezembro fica abaixo da leitura; o Talhão 7 caiu e a projeção fica acima | `GET /api/plots/:id/insights`, campo `forecast`, com os dados de demonstração | resposta da API |
| Limiares da autonomia | 91 e 30 dias, que são 3 e 1 mês de 30,44 dias | `emptyingStatus` em `apps/api/src/insights.ts` | o próprio arquivo |
| Parâmetros do pedido | catorze campos: seis da imagem e da área, o tempo da captura e sete configurações | `AnalyzeParams` em `contracts/adapter.openapi.yaml` e `analyzeParamsSchema` em `apps/api/src/plots.ts` | os próprios arquivos |

Para repor os dados de demonstração do artigo em qualquer dia: `docker compose exec api npm run seed -- --reset --hoje=2026-11-25`.

Defeitos que continuam declarados como limitação: a imagem enviada precisa vir recortada no retângulo da área, e o servidor confere só a proporção; a análise avulsa, sem área, continua recusada pelos dois adaptadores; o mosaico não tem data e tem 0,57 m por pixel; a regra do adaptador de contagem deixou passar 3 de 20 contagens com erro de até 33%; três dos quatro reservatórios de demonstração são retângulos sobre terra; a razão entre recarga e chuva ignora o consumo; a data de esvaziamento e o adiamento pela chuva vêm de contas diferentes; não há usuário nem autenticação. As seções abaixo descrevem a versão de 25/11/2026 e valem como histórico onde divergirem desta.

## O que mudou em 25/11/2026 e por quê

O autor leu a versão anterior e apontou três problemas: o texto falava demais do eucalipto e quase nada dos reservatórios; fugia do foco, que é a plataforma web; e as referências eram de floresta. Na mesma data, o colega do reservatório entregou o algoritmo dele. A versão atual responde assim:

- o eixo passou a ser a plataforma: o que ela faz por qualquer algoritmo e o que ela define por tipo de área (Seção IV-B, Tabela III);
- talhão e reservatório aparecem lado a lado em exemplos, figuras, tabelas e avaliação;
- saíram a subseção sobre o tamanho do pixel, a tabela do plantio sintético e a figura das marcações da contagem; do limite do pixel ficaram duas frases, como limite da demonstração;
- saíram cinco referências de silvicultura e de fontes de imagem, e entraram cinco de painéis e de integração de software;
- entraram a integração do algoritmo de volume, o experimento do terceiro tipo de análise, a leitura real do reservatório e a tabela das seis áreas de demonstração.

## Identidade

**Frase de identidade.** Este artigo mostra que uma plataforma web recebe, por um contrato de duas rotas, o resultado de algoritmos de análise de imagem feitos por outras pessoas e o converte em leituras mensais com comparação, projeção e alerta. Dois algoritmos, de dois autores, entraram por adaptadores de menos de 200 linhas, com 47 e 7 linhas alteradas na plataforma, sem mudança na fila nem no fluxo de análise.

**Problema e quem é afetado.** Quem administra uma propriedade rural recebe de um algoritmo um número isolado, que não diz se é preciso agir. Quem constrói a plataforma depende de algoritmos escritos por outras pessoas, em outros prazos.

**O que o leitor guarda depois de 60 segundos.** A plataforma recebe todo algoritmo pela mesma forma de resultado e acompanha cada área por uma leitura mensal. O que é geral vale para qualquer algoritmo; os indicadores são definidos por tipo de área.

**Ideia central em poucas palavras.** Contrato de duas rotas, tipo de área e leitura mensal.

## Destino

- **Onde:** artigo de TCC de Engenharia de Sistemas, Universidade Estadual de Montes Claros, do tipo desenvolvimento de sistema. Orientador: Allysson Steve Mota Lacerda, o mesmo dos dois colegas, que apresentam os trabalhos deles na mesma ocasião.
- **Prazo:** 1º/12/2026.
- **Limite:** no mínimo 10 páginas sem contar as referências (informado pelo autor em 25/11/2026). O curso não fixa máximo; o autor fixou 14 páginas em 25/11/2026 e aceitou 15 em 4/12/2026. O artigo-modelo tem 15 páginas: a conclusão começa na página 13 e termina na 14, os agradecimentos e o começo das referências ficam na 14 e o resto das referências, na 15.
- **Formato:** IEEEtran, conferência, A4, duas colunas, em português, com resumo e abstract.
- **Tipo de artigo:** construção de um sistema. A avaliação precisa mostrar que o sistema funciona, quanto custa e onde para de funcionar.

## Contribuições, como afirmações com evidência

### C1 Integração por contrato (seção V-A)
Dois algoritmos de dois integrantes do grupo entraram cada um por um adaptador, de 190 e de 181 linhas, com 47 e 7 linhas alteradas na plataforma. A fila, o trabalhador e a sequência de etapas de uma análise permaneceram os mesmos; na primeira integração mudaram o conteúdo do pedido e o tratamento da recusa. "Linhas da plataforma" são as do código que roda no servidor e na interface web; dados de demonstração, roteiro de medição e testes contam à parte (nenhuma na primeira integração, 111 na segunda).
- **Evidência:** commits `6749ef8` e `577c248` (contagem) e `09f586f` (volume); `adapters/eucalyptus-marcelo/main.py`; `adapters/reservoir-gabriel/main.py`; `contracts/adapter.openapi.yaml`; Tabela VI.
- **Situação:** FORTE para dois algoritmos do mesmo grupo, em tipos de análise que a plataforma já atendia com simulador.

### C2 Alcance do contrato (seção V-B)
Um terceiro adaptador, de demonstração e de um tipo de análise desconhecido, percorreu a fila e chegou ao histórico sem alteração no código da plataforma (a configuração ganhou um serviço e um endereço, e o servidor reiniciou). Ficou fora do acompanhamento mensal, porque os indicadores são definidos por tipo de área.
- **Evidência:** `apoio/terceiro-tipo/` (adaptador de 30 linhas, arquivo de contêineres, roteiro e saída de 25/11/2026).
- **Situação:** FORTE, com o limite dito: a evidência é um adaptador de demonstração, nosso, que dispensa parâmetros. Não escrever "qualquer algoritmo" sem "que cumpra o contrato e dispense parâmetros": os dois algoritmos dos colegas pedem parâmetros, e uma análise avulsa deles pela interface web termina recusada. O custo de um terceiro tipo de área não foi medido.

### C3 Indicadores (seção V-D)
De uma leitura mensal por área, a plataforma calcula dez indicadores, cinco com limiar, e alertas com a ação recomendada. Nas seis áreas de demonstração, ela emitiu cinco alertas, dois num talhão e três em dois reservatórios.
- **Evidência:** `GET /api/plots/:id/insights` de cada área com os dados de demonstração; Tabela VII; Figuras 3 e 4; os 31 testes de `insights.test.ts`.
- **Situação:** FORTE como demonstração do cálculo. As séries são geradas e não dizem se os limiares servem a uma propriedade real.

### C4 Verificação e custo (seções V-E e V-F)
Os cálculos e os fluxos passam em 76 testes unitários e oito de ponta a ponta, e uma análise levou, na mediana de dez medições, 1,3 s num talhão e 0,7 s num reservatório.
- **Evidência:** saída dos comandos de teste em 25/11/2026; `apoio/medicao-latencia-2026-11-25.json`.
- **Situação:** FORTE, com ressalva. Uma só máquina, uma análise por vez. No talhão, o adaptador devolve a referência; no reservatório, o volume com a lâmina marcada. A Tabela IX é uma rodada de dez; em três rodadas a mediana do talhão foi de 1,2, 1,7 e 1,3 s, e nas duas com o algoritmo de volume a do reservatório foi de 0,8 e 0,7 s.

### C5 Custo de interação (seção V-G)
Pelo Keystroke-Level Model, um usuário treinado executa cada uma de oito tarefas da interface web em até 18 s; as duas tarefas de consulta pedem zero e um clique.
- **Evidência:** `apoio/tarefas-klm.mjs`, que executa as tarefas na interface real, e a saída `apoio/tarefas-klm-2026-11-25.txt`; Figuras 1 e 2 de Card, Moran e Newell (1980) para os tempos e as regras.
- **Situação:** FORTE como previsão por modelo. Não houve sessão com pessoas: o autor decidiu não fazer. O modelo prevê só o tempo de execução de quem conhece o caminho e não erra; o tempo de ler a tela, o caminho de um usuário novo e a satisfação ficam fora. Conta-se uma rolagem por alvo, qualquer que seja a distância, com o custo de um clique (M P K), como no exemplo da fonte; três das oito tarefas pedem uma. Essa é uma suposição: a fonte conta M P K por salto de página, e os botões de configuração ficam a dois e três saltos, o que levaria as duas tarefas a 18,4 e 23,1 s. A suposição se sustenta porque um usuário treinado chega ao fim da página com uma ação só (a tecla End custa 2,4 s) e o modelo supõe o método mais eficiente. Se a banca perguntar pelo "até 18 s", a resposta é essa. A pergunta de pesquisa fala em usuário não técnico, e essa parte segue sem teste. Nenhum dado de participante existe nem pode ser escrito.

### Leitura sobre imagem real (seção V-C), que sustenta C1
Uma leitura real atravessou a plataforma nos dois tipos de área: no reservatório, um volume com a lâmina marcada e um aviso e, num contorno largo, uma recusa com o motivo; no talhão, a referência com o aviso.
- **Evidência:** `apoio/leitura-real-reservatorio-2026-11-25.txt`; `apoio/contorno-largo-perfis-2026-11-25.txt`; `apoio/analise-real-talhao-12-2026-11-24.txt`; `apoio/caminho-completo-2026-11-24.txt`; Figura 6.
- **Situação:** mostra o caminho, não a medida. O volume depende de uma profundidade que ninguém mediu em campo e do contorno traçado à mão, e a referência não é contagem.

## Enquadramento

- **Trabalhos mais próximos:**
  1. Literatura de painéis (Few, Sarikaya et al., Shneiderman): o que um painel mostra e em que ordem. O trabalho tira dela três escolhas de projeto.
  2. Plataformas públicas de monitoramento por satélite (Global Surface Water Explorer, MapBiomas). Nelas a tela de consulta acompanha os resultados do próprio projeto. Aqui os algoritmos são de outras pessoas e chegam em prazos diferentes.
  3. Interfaces padronizadas para executar algoritmos (OGC API - Processes, Open Inference Protocol). A resposta delas é a saída do algoritmo. O contrato deste trabalho é menor e o resultado dele traz métrica, valor e unidade.
- **Frase de posição:** o Talhão Vista recebe os algoritmos por um contrato de duas rotas; em troca, não produz análise de imagem própria e depende da qualidade de cada algoritmo que recebe.
- **O que o trabalho não faz:** não avalia a precisão dos algoritmos, não compara a plataforma com outra, não usa dados de uma propriedade real, não mede o custo de um terceiro tipo de área.

## Mapa de termos (um nome por conceito)

| Termo | Significado | Não usar como sinônimo |
|---|---|---|
| plataforma, Talhão Vista | a interface web e o servidor juntos | painel, dashboard, sistema |
| sistema | a plataforma mais os adaptadores | Talhão Vista |
| painel | só no sentido da literatura: tela que resume o que importa | a plataforma; o resumo |
| resumo | a primeira tela, que a interface web chama de Painel | painel (como tela) |
| interface web | o que o usuário vê; tem três telas | interface (sozinho), front-end |
| interface HTTP | o que a OpenAPI e os padrões descrevem | interface (sozinho) |
| servidor | a API, o banco de dados e o trabalhador | back-end |
| trabalhador | rotina que executa as análises, no mesmo processo da API | worker, processo |
| algoritmo | o que um colega entrega: recebe uma imagem e devolve um número | modelo, rede |
| modelo | só para "modelos de aprendizado de máquina", no nome do Open Inference Protocol | algoritmo |
| adaptador | serviço que traduz um algoritmo para o contrato | conector, módulo, wrapper |
| simulador | adaptador que segue o contrato sem ter um algoritmo | stub, mock |
| contrato | as duas rotas e a forma do resultado | API, protocolo |
| área | porção de terra de contorno cadastrado | parcela, polígono |
| tipo de área | talhão de eucalipto ou reservatório de irrigação; diz qual algoritmo analisa a área e quais indicadores valem | categoria |
| tipo de análise | o que um adaptador declara fazer: contagem de árvores, estimativa de volume | tipo de algoritmo |
| análise | uma execução do algoritmo sobre a imagem de uma área | processamento, tarefa |
| análise avulsa | análise de uma imagem sem área | upload |
| leitura mensal | a última análise concluída de uma área em um mês | medição, registro |
| interpretação | o que acompanha o número na tela: variação, situação, frase | leitura |
| indicador | valor calculado a partir da série de leituras mensais | métrica, índice |
| métrica | o nome do número que o adaptador devolve | indicador |
| alerta | frase com a área, o fato e a ação recomendada | aviso |
| aviso | texto que o adaptador devolve sobre o resultado | alerta |
| recusa | resposta do adaptador que não traz resultado; vem com o motivo | erro (para o adaptador) |
| origem | texto em que o adaptador diz de onde veio o número | fonte |
| referência | densidade planejada vezes a área, devolvida no lugar da contagem | estimativa |
| medida | número que o algoritmo mediu na imagem, em oposição à referência | contagem (para o volume) |
| lâmina d'água, lâmina | a superfície de água que o algoritmo de volume marca | espelho d'água |
| borda | o contorno do reservatório cheio; a área na borda é a medida do contorno | margem |
| talude | a inclinação da parede do reservatório, horizontal por vertical | declive |
| tamanho do pixel | metros por pixel da imagem | resolução, escala |
| imagem real | a imagem de satélite que a plataforma captura | imagem gratuita |
| ladrilho | cada pedaço quadrado do mosaico do serviço de imagens | bloco |
| nível de aproximação | o nível do mosaico; cada nível dobra o número de ladrilhos por lado | zoom |
| retângulo envolvente | o menor retângulo de lados norte-sul e leste-oeste que contém o contorno | caixa, bbox |
| recorte | a imagem que a captura monta para uma área | captura (como imagem) |
| estado | situação de uma análise: na fila, em processamento, concluída, com erro | status |
| situação | classificação de um indicador: dentro do esperado, atenção, crítico | estado |
| recarga | aumento de volume entre duas análises consecutivas | reposição (esta é a estimativa pela chuva prevista) |
| bloco | parte da arquitetura: interface web, servidor, adaptadores | ladrilho |
| imagem sintética | imagem gerada, com resposta conhecida | plantio simulado |
| séries de demonstração geradas | os dados das áreas de demonstração | dados simulados |
| falha de plantio | posição de plantio sem árvore | falha (para análise, usar erro) |

Contagens fixas: duas rotas; três blocos e dois serviços externos; três conceitos; quatro ciclos; cinco contribuições; dois tipos de área; dois algoritmos ligados e um terceiro adaptador de demonstração; dez indicadores (seis do talhão, quatro do reservatório), cinco com limiar, quatro que geram alerta, oito ações; seis áreas de demonstração (dois talhões, quatro reservatórios) e cinco alertas; três telas e duas abas no resumo; oito tarefas na avaliação por modelo de usuário; duas tabelas no banco; quatro estados de uma análise; dois momentos em que o servidor confere o contrato; três equações; 76 testes unitários (47 e 29) e oito de ponta a ponta.

## Arquitetura das seções

| Seção | Páginas | Afirmação central | Figuras e tabelas |
|---|---|---|---|
| I Introdução | 1,5 | A plataforma recebe todo algoritmo pela mesma forma de resultado e acompanha cada área por uma leitura mensal | Figura 1 |
| II Fundamentação e trabalhos relacionados | 1 | Um painel mostra primeiro o que exige atenção; plataformas publicam os resultados do próprio projeto; interfaces padronizadas param na saída do algoritmo | nenhuma |
| III Método | 0,5 | Quatro ciclos; uma frente de avaliação por contribuição | Tabela I |
| IV Projeto do sistema | 5 | Duas rotas, tipo de área, fila, leitura mensal, interpretação junto do número, um adaptador por algoritmo | Figuras 2 a 5, Tabelas II a V, Equações 1 a 3 |
| V Avaliação | 4,5 | C1 a C5, uma subseção por afirmação, cada uma com síntese (a V-G é a avaliação por modelo de usuário); uma discussão (V-H) e as limitações (V-I) | Figura 6, Tabelas VI a X |
| VI Conclusão | 0,5 | Retoma os conceitos, o limite do contrato e os trabalhos futuros | nenhuma |

Numeração atual. Tabelas: I ciclos, II campos do contrato, III o que é geral e o que é de cada tipo de área, IV indicadores com limiar, V ação de cada alerta, VI as duas integrações, VII as seis áreas de demonstração, VIII testes por módulo, IX latência, X ações e tempo previsto pelo modelo de usuário. Figuras: 1 blocos do sistema, 2 comando da fila, 3 resumo na aba dos talhões, 4 resumo na aba dos reservatórios, 5 seção de um reservatório, 6 detalhe de duas análises sobre imagem real (reservatório à esquerda, talhão à direita). Equações: 1 tamanho do pixel, 2 projeção, 3 razão entre recarga e chuva.

Subseções. IV: A duas rotas, B tipo de área, C fila, D leitura mensal, E chuva, F interface, G adaptadores. V: A integrações, B terceiro tipo, C leitura real, D demonstração, E testes, F latência, G usabilidade, H discussão, I limitações.

## Decisões fechadas

1. Modelo IEEEtran.
2. O foco é a plataforma. Talhão e reservatório são os dois tipos de área que a demonstram e aparecem na mesma medida. Domínio florestal e precisão de algoritmo ficam fora.
3. A precisão dos algoritmos fica fora do artigo. As imagens sintéticas servem para conferir os adaptadores.
4. Não houve sessões de usabilidade com pessoas. A avaliação da interface é analítica, pelo Keystroke-Level Model, e o texto diz isso em todos os pontos. Dado de participante não entra.
5. Seções de primeiro nível com nome convencional (Introdução, Método, Conclusão), que a banca espera. Subseções com título que afirma.
6. Fundamentação antes do sistema, com os trabalhos relacionados dentro dela.
7. Primeira pessoa do plural.
8. Os números de erro dos algoritmos dos colegas, ainda não publicados, ficam fora do texto. Do algoritmo de contagem o artigo usa o limite de 0,5 m, que aparece no aviso mostrado ao usuário. Do de volume, o que a tela mostra: a área da lâmina, a profundidade estimada e o índice de confiabilidade.
9. O adaptador de volume não devolve número substituto: quando o algoritmo não mede, a análise é recusada. Foi a lição do adaptador de contagem, que devolve a referência.
10. Decisão do autor em 25/11/2026: este é o artigo que ele entrega, sem reescrita. O curso permite o uso de IA. À tarde o autor pediu o texto sem declaração de uso de IA; à noite, no mesmo dia, aceitou recolocar uma declaração de duas frases nos agradecimentos, que é a que está no artigo. O parágrafo mais longo, da versão anterior, está no commit `b97a16e`, se o curso pedir mais detalhe (nome do sistema, seções).
11. Teto de 15 páginas (era 14 até 4/12/2026).

## Perguntas em aberto

1. O teste da interface com pessoas, que o artigo deixa como trabalho futuro (material em `docs/avaliacao/`).
2. O curso aceita o modelo do IEEE e a primeira pessoa do plural?
3. O título final do trabalho do Marcelo e o nome completo do Gabriel, para as duas referências e os agradecimentos. O repositório do Marcelo é privado e não entra como endereço; o do Gabriel é público e é o que o artigo cita.
4. A permissão de uso de IA do curso vem com exigência de declarar?
5. Os termos de uso do serviço de imagens permitem baixar e analisar os ladrilhos do mosaico por programa? O artigo diz só que o serviço exige atribuição e restringe o uso comercial.
6. As seis tarefas de usabilidade usam só talhões. Trocar duas por tarefas de reservatório antes das sessões?
7. A profundidade e o talude do reservatório real: alguém mede em campo, ou o volume continua servindo só para conferir o caminho?

## Defeitos do sistema que o artigo declara como limitação

Conferidos no código ou com o sistema no ar em 24 e 25/11/2026.

1. O resumo não distingue a referência de uma contagem. A leitura mensal e os indicadores usam a referência, e o indicador de falhas de plantio fica em zero num talhão que o algoritmo não contou. O detalhe da análise chama o número de "Árvores contadas".
2. A imagem que o usuário envia ("Enviar imagem do mês" e "Enviar imagem própria") chega ao adaptador sem a medida da área, o contorno e o tamanho do pixel, e a análise termina recusada nos dois tipos de área. Até 24/11 isso só aparecia no talhão, porque o simulador do reservatório respondia a qualquer arquivo. Dois testes de ponta a ponta passavam por causa disso e agora verificam a recusa.
3. Acima do limite de pixel do algoritmo de contagem, a regra do adaptador só devolve a referência se a confiança ficar abaixo do mínimo. Em 3 das 20 execuções com imagens sintéticas acima do limite (as três com pixel de 0,8 m), saíram contagens com erro de 7,1%, 7,5% e 33,3%.
4. Autonomia e meses até esvaziar medem o mesmo fato com limiares que não coincidem: 25 dias é atenção na primeira e crítico na segunda. A plataforma emite só o alerta de meses. Nos dados de demonstração isso aparece no Reservatório Córrego Fundo: 27,4 dias em atenção e 0,9 mês crítico.
5. O contrato não descreve os parâmetros do pedido.
6. A plataforma não obtém a data da imagem do mosaico.
7. Com o consumo diário configurado, a data de esvaziamento usa o consumo (`apps/api/src/insights.ts`, `daysToEmpty`), e os dias que a chuva adia essa data usam a queda diária da tendência de todas as análises (`apps/web/src/forecast.ts`). Numa propriedade real os dois valores podem divergir.
8. O adaptador de volume chama o algoritmo com o perfil de cor inicial ("verde"), e o volume depende do contorno desenhado e da profundidade e do talude configurados. Num contorno que inclui o talude gramado, o algoritmo marca a grama como lâmina e recusa o cálculo. Num contorno traçado por dentro da água, a resposta é sempre "cheio"; o adaptador avisa quando a lâmina ocupa 98% do contorno ou mais, mas a plataforma não orienta o usuário ao cadastrar o reservatório. A medida de nível é grossa: com pixel de 0,57 m e talude 1, um pixel de recuo da linha d'água equivale a 0,57 m de nível. E a conta de volume do algoritmo (`frustum_volume`) usa o talude configurado só na folga até a borda; o fundo sai sempre com talude 1.
9. Três dos quatro reservatórios de demonstração são retângulos sobre terra. Uma leitura real neles termina recusada (Córrego Fundo e Baixada) ou devolve um volume sem sentido (Pivô 2: 26.295 m³ para uma capacidade configurada de 8.000 m³). Só o Reservatório Sede fica sobre um reservatório que existe.

A revisão independente do código do adaptador de volume, em 25/11/2026, achou um defeito que mudou um número do artigo: a primeira versão comparava a área geográfica do contorno (9.869 m²) com a lâmina contada em pixels (9.910 m²), e a diferença de 2% fazia o algoritmo responder sempre "cheio" (32.303 m³). Com as duas áreas na mesma base, a leitura real passou a 28.416 m³. A seção V-H do artigo conta isso como exemplo do que o contrato não descreve.

Achados menores, que o artigo não declara: o servidor limita o texto da origem a 200 caracteres (`apps/api/src/adapters.ts`), limite que a descrição do contrato não traz; as duas ações de alerta da autonomia em `ALERT_ACTIONS` nunca aparecem; a leitura da barra de escala do Google Earth, que o algoritmo de volume tem, não foi ligada, porque depende de um programa de reconhecimento de texto e de uma imagem de exemplo.

Fora do artigo, mas importante para as sessões de usabilidade: `docs/avaliacao/02-roteiro-tarefas.md` manda clicar em "Analisar pela imagem de satélite", botão que hoje se chama "Nova leitura"; a tarefa 1 espera "falhas em 19%" quando a plataforma mostra 20,7% e dois alertas; as seis tarefas usam só talhões. O protocolo (`01-protocolo-avaliacao-usabilidade.md`) fala em "10 semanas de histórico", e os dados de demonstração têm oito leituras mensais por área.

Um comportamento que o artigo descreve como é, sem chamar de defeito: a projeção usa a ordem das leituras mensais como eixo, e não as datas. Um mês sem leitura não abre intervalo na reta (seção IV-D). No Talhão 7 dos dados de demonstração, a projeção de dezembro supera a leitura de novembro, porque a reta ajustada às oito leituras cai só 16 árvores por mês e passa acima da última leitura.

Dois achados da revisão de fatos de 25/11/2026 que entraram no texto: a interface web trata como falha de plantio toda detecção rotulada de "falha", convenção de um adaptador que o contrato não traz (seção V-H); e o índice de confiabilidade de 85 em 100 do algoritmo de volume é o valor máximo dele, reduzido só quando falta um dado ou há aviso (seção V-C). Os textos da plataforma que falavam só em talhão ("Talhão não encontrado", "Divida o talhão", "conta de novo") foram corrigidos no código no mesmo dia.

## De onde vem cada número

| Número no artigo | Valor | Como refazer | Arquivo bruto |
|---|---|---|---|
| Testes unitários | 76 (47 no servidor, 29 na interface web); rodados em 25/11/2026 | comandos de teste do passo 3 do roteiro | `apoio/testes-2026-11-25.txt` |
| Testes por módulo (Tabela VIII) | servidor: 31 `insights`, 6 `weather`, 5 `tiles`, 5 `bench`; interface web: 10 `csv`, 6 `summary`, 5 `forecast`, 4 `monthlyRows`, 4 `format` | contar os `test(` de cada arquivo `*.test.ts` | os próprios arquivos |
| Testes de ponta a ponta | 8, em sete arquivos de `apps/web/e2e`; rodados em 25/11/2026 | `npx playwright test` em `apps/web` | `apoio/testes-2026-11-25.txt` |
| Latência por etapa e até o resultado (Tabela IX) | talhão: 1.316 ms na mediana, 1.640 no máximo; reservatório: 707 e 994. Segunda rodada do dia, com a versão final do adaptador de volume; a primeira deu 1.704 e 799 (`apoio/medicao-latencia-2026-11-25-primeira-rodada.json`), e a de 17/11, com o simulador no reservatório, 1.168 e 735 | `docker compose exec -e BENCH_RUNS=10 api npm run bench` | `apoio/medicao-latencia-2026-11-25.json` |
| Linhas dos adaptadores | 190 (contagem), 181 (volume), 30 (terceiro tipo) | `wc -l` em cada `main.py` e em `apoio/terceiro-tipo/adaptador.py` | os próprios arquivos |
| Linhas alteradas na integração da contagem | 47 em seis arquivos da plataforma; 10 no contrato; 13 no arquivo dos contêineres | `git show --numstat 6749ef8 577c248 -- apps contracts docker-compose.yml`, somando inserções e remoções | histórico do Git |
| Linhas alteradas na integração do volume | 7 em três arquivos da plataforma (`insights.ts`, `api.ts`, `PlotSettingsForm.tsx`); nenhuma no contrato; 9 no arquivo dos contêineres; fora da plataforma, 111: 42 em `seed.ts` e `bench.ts` e 69 nos testes de ponta a ponta | `git show --numstat 09f586f -- apps/api/src/insights.ts apps/web/src contracts docker-compose.yml`, somando inserções e remoções | histórico do Git |
| Terceiro tipo de análise | registro, análise avulsa em 0,9 s, histórico; duas recusas ligadas ao tipo de área | três comandos no começo de `apoio/terceiro-tipo/compose.yml` | `apoio/terceiro-tipo/saida-2026-11-25.txt` |
| Leitura real do reservatório | 0,99 ha na medida geográfica e 1,01 ha nos pixels do recorte; contorno largo de 1,89 ha; recorte de 280 × 128 px; 28.416 m³; lâmina de 9.910 m², 98% do contorno; profundidade estimada de 3,05 m; índice de 85 em 100; aviso do adaptador; recusa no contorno largo | `python docs/artigo/apoio/leitura-real-reservatorio.py` | `apoio/leitura-real-reservatorio-2026-11-25.txt` e Figura 6 |
| Grama marcada como lâmina no contorno largo | 77% do retângulo no perfil inicial | comando no começo de `apoio/contorno-largo-perfis.py` | `apoio/contorno-largo-perfis-2026-11-25.txt` e `.png` |
| Leitura real nos reservatórios de demonstração | duas recusas (Córrego Fundo e Baixada), um volume sem sentido (Pivô 2: 26.295 m³), um volume no reservatório real (Sede: 28.416 m³) | `python docs/artigo/apoio/reservatorios-de-demonstracao.py` | `apoio/reservatorios-de-demonstracao-2026-11-25.txt` |
| Referência na imagem real do talhão | 16.579 árvores; 9,9 ha | botão "Nova leitura" no Talhão 12 | `apoio/analise-real-talhao-12-2026-11-24.txt` e Figura 6 |
| Contagem pelo servidor com imagem sintética | o artigo diz só que o resultado trouxe uma contagem; o registro tem 2.249 de 2.280 | `python docs/artigo/apoio/caminho-completo.py` | `apoio/caminho-completo-2026-11-24.txt` |
| Resolução de nível do algoritmo de volume | 0,57 m por pixel de recuo, com talude 1 | folga = diferença dos lados ÷ (2 × talude), em `estimate_depth_from_geometry` de `reservoir_cv.py` | repositório do colega |
| Regra do adaptador de contagem | 3 das 20 execuções acima do limite de pixel, com erro de até 33% | `apoio/experimento-pixel.py`, dentro do contêiner do adaptador | `apoio/experimento-pixel-2026-11-24.txt` |
| Seis áreas de demonstração (Tabela VII) | leitura do mês, variação, indicadores, situação e alertas de cada área | `GET /api/plots` e `GET /api/plots/:id/insights`, com os dados de demonstração | resposta da API |
| Totais das abas do resumo | talhões: 33.954 árvores, 4.754 m³, 13,5%; reservatórios: 59%, 36.530 de 61.900 m³, 2 de 4 | abrir o resumo com os dados de demonstração | Figuras 3 e 4 |
| Indicadores | dez: seis do talhão, quatro do reservatório; cinco com limiar | `apps/api/src/insights.ts` | o próprio arquivo |
| O que é geral e o que é de cada tipo de área (Tabela III) | seis linhas | `server.ts`, `plots.ts`, `adapters.ts`, `insights.ts`, `kinds.ts`, `format.ts`, `dashboard/` | os próprios arquivos |
| Tamanho do pixel da captura | 0,57 m = 40.075.017 × cos(17,8°) ÷ (256 × 2^18) | Equação 1; `metersPerPixel` em `apps/api/src/tiles.ts` e `CAPTURE_ZOOM` em `plots.ts` | não se aplica |
| Limite do recorte | 120 ladrilhos; cerca de 250 ha = 120 × (256 × 0,5686 m)² | `MAX_TILES` em `apps/api/src/tiles.ts` | não se aplica |
| Chuva | 90 dias anteriores, sete dias de previsão, resposta reaproveitada por seis horas | constantes de `apps/api/src/weather.ts` | o próprio arquivo |
| Campos do contrato (Tabela II) | três na identificação, dois no pedido, oito no resultado, um na recusa | `contracts/adapter.openapi.yaml` | o próprio arquivo |
| Ações dos alertas (Tabela V) | oito, para os quatro indicadores que geram alerta | `ALERT_ACTIONS` em `apps/api/src/insights.ts` | o próprio arquivo |
| Ações e tempo de execução previsto por tarefa (Tabela X) | oito tarefas; 0 a 6 cliques; 0 a 17,8 s; espera medida uma vez, de 1,7 s (talhão) e 1,3 s (reservatório); uma rolagem em três tarefas, contada como um clique | `node ../../docs/artigo/apoio/tarefas-klm.mjs`, a partir de `apps/web`, com os dados de demonstração recém-carregados | `apoio/tarefas-klm-2026-11-25.txt` |
| Tempos dos operadores do modelo | tecla 0,28 s; botão do mouse 0,20 s; apontar 1,10 s; mão ao teclado 0,40 s; preparação mental 1,35 s | Figura 1 de Card, Moran e Newell (1980) | `apoio/referencias-verificadas.md` |
