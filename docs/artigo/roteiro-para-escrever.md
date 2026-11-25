# Roteiro para escrever o seu artigo a partir do artigo-modelo

Este roteiro acompanha o `artigo.pdf` desta pasta, gerado de `artigo.tex` e `referencias.bib`. O artigo-modelo foi reescrito em 24/11/2026 pelo método da skill `paper-writing`, do laboratório SNL da Universidade da Califórnia em Santa Barbara. A skill está instalada em `~/.claude/skills/paper-writing`. O artigo-modelo é material de estudo. O seu artigo é outro texto: aquele que você escreve, com as suas frases, depois de entender cada parte do sistema e de conferir cada número.

Uma mudança em relação ao roteiro anterior: o artigo do colega do eucalipto deixou de ser a referência de qualidade. Dele ficou só a diagramação, que é a classe oficial do IEEE e não depende de quem escreveu o texto. A qualidade passa a vir de um método que você consegue conferir: cada afirmação presa a uma evidência, cada número com origem, e conferências que você mesmo roda.

## 0 A regra que sustenta tudo

O roteiro não ensina a disfarçar texto, e não precisa. O que sustenta a autoria de um trabalho são três coisas que nenhuma ferramenta mede e que qualquer banca percebe:

- você consegue explicar, sem ler, qualquer frase do texto;
- cada número do texto foi medido por você e você sabe refazer a medição;
- existe o histórico do processo: respostas, rascunhos, versões e commits.

A skill tem um modo que redige seções. Você não usa esse modo. Se a skill escrever, você fica no mesmo lugar de hoje: com um texto que não é seu. Neste roteiro ela faz três coisas: pergunta, critica e confere. Quem escreve é você.

Há um ponto que depende da sua faculdade e não de mim: a regra sobre o uso de inteligência artificial. Trate disso antes de escrever, no passo 1.

## 1 Antes de escrever: confirme as regras

Leve estas perguntas ao seu orientador e à coordenação do curso. As respostas mudam o que você vai produzir.

1. A faculdade tem modelo próprio de artigo? Se tiver, ele vale mais que a formatação do artigo-modelo.
2. O artigo precisa ter no mínimo 10 páginas sem contar as referências. Confirme duas coisas: se há um máximo e se os agradecimentos entram na conta. O artigo-modelo tem 12 páginas em duas colunas: o texto ocupa dez páginas inteiras, a conclusão começa na página 11 e as referências vêm depois dela. O passo 9 mostra como chegar às dez páginas com conteúdo.
3. O curso aceita o modelo do IEEE, em duas colunas e com citações numeradas? Ou exige a ABNT? A versão antiga no formato da ABNT está em `apoio/artigo-abnt-2026-11-17.pdf`.
4. O texto pode usar a primeira pessoa do plural, como em "medimos" e "adotamos"? O artigo-modelo usa. Se o orientador preferir a forma impessoal, troque o sujeito por "este trabalho" ou pelo nome da parte do sistema que faz a ação.
5. Os títulos das subseções podem ser afirmações, como "A imagem de 0,57 m por pixel impede a contagem"? O artigo-modelo faz assim. Os títulos das seções continuam convencionais.
6. Qual é a regra do curso sobre o uso de IA? Onde e como se declara?
7. Posso citar os números do modelo do colega, que ainda não foram publicados? Como?

Anote as respostas com a data. Elas entram no seu histórico.

## 2 Como usar a skill sem que ela escreva por você

Abra o Claude Code na pasta `docs/artigo` e digite `/paper-writing`. A skill tem um fluxo de cinco etapas: contexto do projeto, arquitetura, rascunho das seções, integração e compressão. Este roteiro segue as mesmas etapas, com você no lugar de quem redige.

| Uso | O que você pede | O que você faz com a resposta |
|---|---|---|
| Perguntas | "Faça as perguntas do brainstorming, uma por vez. Não sugira respostas." | Responde com as suas palavras, por escrito |
| Crítica | "Revise a seção V de `meu-artigo.tex`. Quero só a lista de achados, com a regra, a gravidade e a linha. Não reescreva nenhuma frase." | Lê cada achado, decide se concorda e corrige você mesmo |
| Conferência | "Rode a conferência mecânica de antes da entrega em `meu-artigo.tex`." | Corrige o que ela apontar |

O que você não pede: "escreva a seção", "reescreva este parágrafo", "melhore este texto". Se a resposta vier com uma frase pronta, use o diagnóstico e descarte a frase.

Tudo o que a skill fizer no seu texto entra na declaração do passo 12. Crítica e conferência são usos declaráveis sem problema. Redação é o uso que você evita.

## 3 Estude o artigo-modelo e o sistema

Reserve uma sessão só para isto. Não escreva nada do artigo ainda.

**Primeira leitura.** Leia o artigo-modelo inteiro, de uma vez, sem anotar.

**Segunda leitura, com o sistema aberto.** Suba o sistema e confira no painel cada afirmação das seções IV e V.

```
docker compose up -d
```

O painel abre em `http://localhost:5174`. Se a página não responder e o Docker mostrar os contêineres em pausa, rode `docker compose unpause`. Para cada figura do artigo, ache a tela correspondente. Para cada linha da tabela dos indicadores (Tabela III), ache o indicador no painel e mude uma configuração da área para ver o alerta aparecer e sumir. Confira se a ação do alerta é a da Tabela IV.

**Refaça as medições.** Os números do artigo-modelo foram medidos em 17/11/2026. Meça de novo e use os seus.

```
cd apps/api
npx tsx --test src/*.test.ts
cd ../web
find src -name "*.test.ts" | xargs npx tsx --test
npx playwright test
cd ../..
docker compose exec -e BENCH_RUNS=10 api npm run bench
docker compose exec api npm run seed -- --reset
docker compose run --rm --no-deps adapter-eucalyptus python test_adapter.py
MSYS_NO_PATHCONV=1 docker compose run --rm --no-deps -v "$(pwd -W)/docs/artigo/apoio:/exp" adapter-eucalyptus python /exp/experimento-pixel.py
python docs/artigo/apoio/caminho-completo.py
git show --numstat 6749ef8 577c248 -- apps contracts docker-compose.yml
```

Os três primeiros comandos dão o número de testes. Conte os testes por arquivo para montar a tabela dos testes por módulo (Tabela VI). O quarto dá a tabela da latência (Tabela VII) e grava um arquivo em `apps/api/bench/`. O quinto limpa as análises que a medição criou. O sexto confere o adaptador. O sétimo dá a tabela do tamanho do pixel (Tabela V), com o mesmo plantio sintético em sete tamanhos de pixel e cinco sementes de ruído, e grava o plantio de 0,3 m em `apoio/`. O oitavo envia esse plantio ao painel pelo caminho completo e apaga a análise no fim. O nono mostra o que a integração do modelo do colega alterou no painel e no contrato. O oitavo e o nono são a evidência da seção V-A. Os comandos são para o Git Bash, a partir da raiz do repositório.

**Leia nove arquivos do código.** Você não precisa decorar, precisa saber o que cada um faz. São arquivos curtos: o maior tem 453 linhas.

| Arquivo | O que procurar |
|---|---|
| `contracts/adapter.openapi.yaml` | As duas rotas e os campos do resultado, que viraram a Tabela II. Repare que os parâmetros do pedido não estão descritos |
| `apps/api/src/adapters.ts` | Os dois momentos em que o servidor confere o contrato: ao iniciar e a cada resposta da rota de análise, seja resultado ou recusa |
| `apps/api/src/tiles.ts` | Como a captura junta os ladrilhos e a conta do tamanho do pixel, que é a Equação 1. Ache o limite de 120 ladrilhos |
| `apps/api/src/db.ts` | As duas tabelas do banco e os quatro estados de uma análise |
| `apps/api/src/worker.ts` | O comando que retira a análise da fila, que é a Figura 2, e o que acontece quando dá erro |
| `apps/api/src/insights.ts` | Os dez indicadores, os cinco limiares da Tabela III, a conta da projeção (Equação 2) e as ações dos alertas da Tabela IV |
| `apps/api/src/weather.ts` | A razão entre recarga e chuva, que é a Equação 3, e os 90 dias de chuva |
| `adapters/eucalyptus-marcelo/main.py` | Quando o adaptador devolve a referência no lugar da contagem, e quem escreve o aviso |
| `apps/api/src/plots.ts` | Como a série mensal é montada e quais parâmetros a captura grava. Repare que a referência entra na série como qualquer análise |

Refaça à mão a conta da Equação 1 com o nível 18 e a latitude do seu talhão. Se você não chegar a 0,57 m, não escreva a equação no seu artigo antes de entender por quê.

**Prova dos cinco minutos.** Para cada seção do artigo-modelo, feche o arquivo e explique em voz alta, em cinco minutos, o que ela diz e por quê. Grave no celular. Onde você travar, volte ao sistema, não ao texto. Só passe ao passo 4 quando conseguir explicar todas.

## 4 Responda às perguntas do contexto do projeto

Esta é a etapa mais importante do método, e é a que mais prova autoria. Antes de qualquer seção, você fixa por escrito o que o artigo afirma, com que evidência e com que palavras. O resultado é um arquivo seu, `project_context.md`, nesta pasta. A skill lê esse arquivo toda vez que é chamada e cobra de você o que está nele.

O contexto que eu escrevi para o artigo-modelo está em `apoio/contexto-do-modelo.md`. Não leia antes de escrever o seu.

Peça à skill as perguntas, como mostra o passo 2, ou responda direto às que seguem. "Não sei" é resposta válida: anote como pergunta em aberto.

**Problema.**

1. Quem sofre com o problema? Dê o nome do tipo de pessoa, não "o usuário".
2. O que dá errado para essa pessoa hoje? Descreva uma situação concreta.
3. Por que dá errado? Procure a causa de estrutura, aquela que não se resolve só com mais esforço.
4. O que os sistemas existentes supõem que não vale no seu caso?

**Contribuição.**

5. Complete: "Este artigo mostra que ______." O verbo é mostrar, não propor.
6. O que o leitor deve lembrar depois de um minuto? Uma frase.
7. Qual é o nome da sua ideia, em duas a quatro palavras?
8. Para cada afirmação, qual é a evidência e qual é a situação dela: tenho, falta, incompleta? Afirmação sem evidência sai da lista.
9. Qual é o seu número principal?
10. O que o sistema não faz?

**Avaliação.**

11. Com o que você compara? Se não há comparação, diga isso no artigo.
12. O que cada medição prova? E se ela desse errado, o que você escreveria?
13. Onde o sistema funciona melhor e onde funciona pior?

**Posição.**

14. Quais são os dois ou três trabalhos mais próximos? Qual é a diferença de estrutura entre cada um e o seu?
15. Se a banca perguntar "em que isso difere de X?", qual é a sua resposta em uma frase?

**Projeto.**

16. Descreva o sistema como um caminho: entrada, etapas com nome, saída.
17. Para cada decisão de projeto, por que essa e não a alternativa óbvia?
18. O que o usuário ajusta no sistema?
19. O que já está decidido e não se discute mais? O que ainda está em aberto?

**História.**

20. Conte o artigo em três ou quatro frases: o problema, por que o que existe não basta, a sua ideia, o resultado.

Acrescente o que só você tem, porque é isso que torna o seu texto diferente do modelo:

- o que o orientador pediu em cada reunião e o que mudou no sistema por causa disso;
- a decisão mais difícil do projeto e as alternativas que você descartou;
- o que deu errado e como você descobriu;
- o que os participantes da avaliação disseram e fizeram.

Junte os dados da avaliação de usabilidade. Preencha `docs/avaliacao/sus-respostas.csv` com as respostas reais e rode:

```
python docs/avaliacao/calcular_sus.py docs/avaliacao/sus-respostas.csv
```

Quatro avisos sobre a avaliação.

- O roteiro das sessões está desatualizado. O arquivo `docs/avaliacao/02-roteiro-tarefas.md` manda clicar em "Analisar pela imagem de satélite", e o botão hoje se chama "Nova leitura". A tarefa 1 espera "falhas em 19%", e o painel mostra 20,7% e dois alertas. Se ainda houver sessão a fazer, corrija o roteiro antes. Se as sessões já ocorreram com ele assim, conte isso no artigo.
- O protocolo também tem um trecho desatualizado. O arquivo `docs/avaliacao/01-protocolo-avaliacao-usabilidade.md` fala em "10 semanas de histórico", e os dados de demonstração hoje têm oito leituras mensais por área.
- A seção V-E do artigo-modelo descreve a avaliação como está no protocolo: de cinco a oito participantes, sessões de 25 minutos, a ordem da sessão e o que o moderador pode fazer. Escreva o que de fato aconteceu: quantas pessoas, quem eram, quais tarefas, o que saiu diferente do planejado.
- Os campos em vermelho no artigo-modelo, marcados com [PENDENTE] ou [?], estão vazios porque eu não tenho os seus dados. Nunca preencha uma tabela com número que não foi medido. Se a avaliação não aconteceu, o artigo precisa dizer isso, e a quarta contribuição sai da lista.

Feche o seu contexto com um **mapa de termos**: uma tabela com cada conceito do artigo e o único nome que ele vai ter. No artigo-modelo, por exemplo, "leitura" só aparece como "leitura mensal", e o que acompanha o número na tela se chama "interpretação". Trocar de nome no meio do texto é o defeito mais comum depois de várias revisões.

Só agora abra `apoio/contexto-do-modelo.md` e compare os fatos. Corrija fato errado no seu. Não troque a sua frase pela minha. Diferentemente do que a skill sugere, guarde o seu contexto no Git: ele é prova do seu processo.

## 5 Monte a arquitetura e o esqueleto

**Arquitetura.** Preencha uma tabela com as seções, as páginas de cada uma, a afirmação central e as figuras e tabelas. Cada contribuição do passo 4 precisa de uma subseção na avaliação. Se uma subseção não sustenta nenhuma contribuição, ela não entra.

**Esqueleto.** Com o artigo-modelo fechado, escreva uma frase por parágrafo, dizendo o que aquele parágrafo afirma. Escreva essas frases como comentários no seu `.tex`, antes de qualquer texto:

```
\section{Introdução}
% Função: importância. Quem decide e o que está em jogo.
% Função: lacuna. As duas limitações do que existe.
% Função: os dois conceitos da solução.
```

Leia os comentários em sequência. Eles precisam contar o argumento inteiro sozinhos. Se não contam, os parágrafos também não vão contar. Só então compare com os comentários `% Função:` do `artigo.tex`. Se faltou um assunto, acrescente uma frase sua.

O que cada seção precisa entregar:

| Seção | Entregas, na ordem |
|---|---|
| Introdução | Importância, com quem decide. Lacuna de estrutura, numerada. Os conceitos com nome. O desenho geral. Contribuições como afirmações com número e seção. O que fica de fora |
| Fundamentação | Só o que o leitor precisa para acompanhar. Trabalhos próximos em duas a quatro categorias, o limite de cada uma e uma frase de posição: "Diferentemente de X, este trabalho..." |
| Método | A abordagem de pesquisa e o porquê. Os ciclos. A frente de avaliação de cada contribuição |
| Projeto | O conceito antes do detalhe. O porquê de cada decisão, diante da alternativa. As partes com nome. Cada conta que o painel faz, em equação, com os símbolos definidos. O que o usuário ajusta. O que ocorre quando algo falha |
| Avaliação | Ambiente, dados e métricas em um parágrafo. Uma subseção por afirmação. Cada subseção fecha com uma síntese. Uma discussão do que os resultados ensinam sobre a ideia central, antes das limitações |
| Conclusão | A resposta à pergunta. O limite encontrado. O que vem depois |

## 6 Escreva na ordem da skill, com o modelo fechado

**A introdução é escrita duas vezes.** A primeira versão sai em meia hora, antes de tudo, e serve para você decidir o que o artigo quer mostrar. Ela é descartável. A versão final é escrita do zero, depois da avaliação, e promete exatamente o que a avaliação entrega.

**Ordem.**

1. **Introdução, versão zero.** Importância, lacuna, conceitos e contribuições em rascunho. Sem números.
2. **Avaliação.** É onde o artigo ganha o direito de afirmar. Erro comum: repetir a tabela em prosa. Diga o que o leitor deve concluir dela.
3. **Projeto.** Erro comum: listar tecnologias em vez de explicar decisões. Para cada decisão, diga o que foi escolhido e o que se perdeu com a escolha.
4. **Fundamentação e trabalhos relacionados.** Só depois de ler as fontes, no passo 8. Erro comum: resumir autores sem dizer para que servem no trabalho.
5. **Método.** Conte os ciclos na ordem em que aconteceram. Erro comum: descrever um método ideal em vez do que foi feito.
6. **Introdução final.** Do zero. A versão zero fica de consulta.
7. **Conclusão.** Responda à pergunta da introdução. Não traga informação nova.
8. **Resumo e abstract.** Por último, em um parágrafo de até 250 palavras.

**Regras do método.**

- Uma seção por sessão de escrita. Antes de começar, releia só o seu contexto e o seu esqueleto.
- O artigo-modelo fica fechado enquanto você escreve. Se precisar de um fato, procure no sistema ou nas suas anotações.
- Diga a frase em voz alta, como explicaria a um colega, e escreva o que disse.
- Escreva em `meu-artigo.tex`, criado como explica o passo 10, e faça um commit ao fim de cada sessão.
- Não cole trechos do artigo-modelo para editar depois. Texto colado continua sendo texto de outra origem.

**Regras de frase.** São as da skill, adaptadas ao português.

- A primeira frase do parágrafo afirma. O contexto vem depois.
- Voz ativa: diga quem faz. "O servidor baixa a imagem", e não "a imagem é baixada".
- Número no lugar de adjetivo. "1,2 s na mediana", e não "desempenho satisfatório".
- Um nome por conceito, o do seu mapa de termos.
- Sem travessão. Use vírgula, dois-pontos ou ponto.
- Frases de cerca de vinte palavras, e nenhuma acima de quarenta.
- Parágrafos de quatro a seis frases, cada um com uma função: afirmar, mostrar a evidência ou sintetizar.
- Toda subseção de resultado termina com um parágrafo de síntese, que diz o que o resultado significa.
- Toda decisão vem com o motivo: "usamos X porque Y".
- Toda figura é interpretada: "A Figura 4 mostra que...", e não "ver Figura 4".

**Depois de cada seção, e só depois,** abra o artigo-modelo e compare os fatos: números, nomes, ordem dos passos. Corrija fato errado. Não troque a sua frase pela do modelo.

## 7 Números, figuras e tabelas

Cada número do seu artigo precisa ter origem que você saiba mostrar. Preencha, no seu `project_context.md`, uma tabela como a última de `apoio/contexto-do-modelo.md`: o número, o valor, o comando que o refaz e o arquivo bruto. Número sem origem sai do texto.

| Número no artigo | De onde vem |
|---|---|
| Quantidade de testes, no total e por módulo (Tabela VI) | Saída dos comandos de teste do passo 3, contada por arquivo |
| Latências da Tabela VII | Arquivo gerado em `apps/api/bench/`. O do modelo está em `apoio/medicao-latencia-2026-11-17.json` |
| Contagem por tamanho de pixel, Tabela V | Saída do sétimo comando do passo 3. A do modelo está em `apoio/experimento-pixel-2026-11-24.txt` |
| Tamanho do pixel da captura, limite de ladrilhos e área máxima | Equação 1 e as constantes de `apps/api/src/tiles.ts` e `apps/api/src/plots.ts` |
| Campos do contrato (Tabela II) e ações dos alertas (Tabela IV) | `contracts/adapter.openapi.yaml` e `apps/api/src/insights.ts` |
| Dias de chuva, previsão e tempo de reaproveitamento | Constantes no começo de `apps/api/src/weather.ts` |
| Participantes, duração e ordem das sessões | O que de fato ocorreu. O planejado está em `docs/avaliacao/01-protocolo-avaliacao-usabilidade.md` |
| Contagem pelo caminho completo | Saída do oitavo comando do passo 3 |
| Confiança e referência na imagem real | Aviso mostrado no detalhe de uma análise de talhão |
| Linhas do adaptador | `wc -l adapters/eucalyptus-marcelo/main.py` |
| Linhas alteradas na integração | Saída do nono comando do passo 3 |
| Pontuação SUS e desempenho por tarefa | Saída do cálculo do passo 4 |
| Área de eucalipto e produtividade | Página da IBÁ citada nas referências |

Faça as suas próprias capturas de tela, no dia em que fechar o texto, para que as datas e os valores das figuras batam com o que você descreve. Toda figura e toda tabela precisa ser citada no texto. No modelo do IEEE, a legenda da figura fica embaixo e o título da tabela fica em cima. Legenda curta: o que a figura mostra e, no máximo, uma oração a mais. As capturas vão em `img/`, em PNG.

## 8 Referências: só cite o que você abriu

O arquivo `referencias.bib` e o `apoio/referencias-verificadas.md` trazem referências que foram conferidas na fonte, com endereço ou DOI. Isso garante que elas existem. Não garante que você leu.

Para cada referência que for usar:

1. abra o endereço ou o DOI;
2. leia o resumo e a parte que interessa ao seu trabalho;
3. escreva, com as suas palavras, uma linha: "uso esta fonte para sustentar que...";
4. confira se a frase do seu artigo diz o mesmo que a fonte diz, e não mais.

Referência que você não conseguiu abrir ou não entendeu fica de fora. Um artigo com vinte referências lidas vale mais que um com trinta de enfeite. Toda afirmação técnica leva a citação junto, mesmo quando repete algo dito em outra seção.

Atenção ao modelo do colega. O artigo-modelo não cita os números de erro dele, que ainda não foram publicados. Usa só o limite de 0,5 m por pixel e o mínimo de confiança de 0,15, que aparecem no aviso mostrado ao usuário. O trabalho dele precisa de uma citação: combine com ele e com o orientador a forma, conforme a pergunta 7 do passo 1.

## 9 Confira o seu texto

Faça em dias diferentes da escrita. São quatro conferências, nesta ordem.

**Estilo, por máquina.** Rode a conferência mecânica no seu arquivo:

```
cd docs/artigo
python checar_estilo.py meu-artigo.tex
```

Ela aponta travessões, voz passiva, negações de efeito, adjetivos que elogiam sem medir, aberturas que adiam a afirmação, hesitações, frases acima de quarenta palavras e sinônimos fora do seu mapa de termos. Edite a lista `TERMOS_A_EVITAR`, no começo do arquivo, com os termos do seu mapa. A conferência erra para mais de propósito: você lê cada ocorrência e decide se corrige ou se mantém, sabendo dizer por quê. No artigo-modelo ela termina sem ocorrências.

Essa conferência melhora a clareza do texto. Ela não muda quem escreveu, e passar por ela não é o objetivo.

**Coerência, por você.**

- Cada contribuição da introdução tem uma subseção na avaliação, com o mesmo número?
- O resumo, a introdução, a avaliação e a conclusão dizem os mesmos números?
- Cada conceito tem um só nome no texto inteiro? As contagens batem: quantas rotas, quantas partes, quantos indicadores?
- Leia só a primeira frase de cada seção e de cada parágrafo. Elas contam a história?
- Leia a última frase de um parágrafo e a primeira do seguinte. A passagem faz sentido?
- Algum número ou argumento aparece em duas seções? Deixe em uma e aponte da outra.

**Crítica independente.** Peça à skill a revisão sem reescrita, como mostra o passo 2, uma seção por vez. Depois vêm os leitores humanos, um de cada vez, porque uma pessoa só lê um texto pela primeira vez uma vez:

1. alguém de fora da área, para saber se a introdução se entende;
2. o colega do modelo de contagem, para conferir o que você diz sobre o modelo dele;
3. o orientador, por último, com a versão mais forte.

Diga a cada leitor o que você quer saber. "A introdução deixa claro qual é o problema?" rende mais que "o que achou?".

Esta etapa não é enfeite. No artigo-modelo, dois revisores independentes conferiram o texto contra o código e o histórico do Git e acharam erros de fato que eu tinha escrito, e que soavam bem:

- o texto dizia que o modelo do colega entrou "com a troca de um endereço". O histórico mostra 47 linhas alteradas no painel e 10 no contrato;
- o texto dizia "seis indicadores". O servidor calcula dez, cinco com limiar;
- a tabela dos indicadores, hoje a Tabela III, trazia a fórmula errada da variação mensal;
- o texto dizia que a tela só oferece o botão "Nova leitura". A interface web também tem o envio de imagem, e dois dos oito testes de ponta a ponta cobrem esse envio;
- o texto comparava um plantio sintético de 0,3 m por pixel com a imagem real de 0,57 m e concluía que o pixel era a causa. Mudavam duas coisas ao mesmo tempo. O experimento da Tabela V nasceu dessa crítica;
- a latência do talhão foi medida num caso em que o modelo não conta, e o texto não dizia.

Na ampliação para dez páginas, em 25/11, um terceiro revisor conferiu cerca de 115 afirmações novas e achou mais dois erros de fato:

- o texto dizia que os tempos por etapa vêm dos três instantes gravados na tabela de análises. Só a espera na fila e o processamento vêm deles. O tempo de captura vem dos parâmetros, porque a captura termina antes de a análise entrar na tabela;
- o texto dizia que a recusa de uma imagem só apareceu na integração do modelo. O contrato já previa a recusa no primeiro registro do repositório, e os dois adaptadores anteriores já recusavam arquivo vazio ou ilegível. O que a integração trouxe foi a recusa de uma imagem legível, por falta de parâmetro.

A conferência também achou defeitos do próprio sistema, que estão listados em `apoio/contexto-do-modelo.md`. Um deles só apareceu quando repeti o experimento com cinco sementes de ruído: com pixel de 0,8 m, o adaptador deixa passar contagens com erro de até 33%.

A lição vale para o seu texto: peça ao revisor, humano ou não, que confira os fatos na fonte, e não só o estilo. E repita cada medição mais de uma vez antes de escrever o que ela mostra.

**Compressão.** Para cada parágrafo, pergunte: ele serve a uma das contribuições? Se não serve, saia com ele. Apague explicações que a banca já conhece.

**O mínimo de dez páginas.** O artigo precisa de dez páginas antes das referências. Confira no PDF: a palavra "Referências" tem de aparecer depois de dez páginas inteiras de texto. No artigo-modelo ela aparece na página 11, depois da conclusão e dos agradecimentos, e o PDF tem 12 páginas.

Se o seu texto ficar curto, o que falta é conteúdo, e o sistema tem conteúdo de sobra. O artigo-modelo tinha 8 páginas e meia de texto e chegou às dez com estas partes, todas tiradas do código e dos documentos do projeto:

| Parte | Onde está no artigo-modelo | De onde tirar |
|---|---|---|
| Campos do contrato, um por linha | Tabela II | `contracts/adapter.openapi.yaml` |
| Quando o servidor confere o contrato | Seção IV-A | `apps/api/src/adapters.ts` |
| Como a captura monta a imagem, com a conta do tamanho do pixel | Seção IV-B, Equação 1 | `apps/api/src/tiles.ts` |
| O que o banco guarda e os estados de uma análise | Seção IV-B, Figura 2 | `apps/api/src/db.ts` e `worker.ts` |
| A conta da projeção e o limite dela | Seção IV-C, Equação 2 | `apps/api/src/insights.ts` |
| A ação de cada alerta | Tabela IV | `apps/api/src/insights.ts` |
| A conta da razão entre recarga e chuva | Seção IV-D, Equação 3 | `apps/api/src/weather.ts` |
| O formato da planilha e os erros que a tela aponta | Seção IV-E | `apps/web/src/csv.ts` |
| A imagem com as marcações da contagem | Figura 5 | oitavo comando do passo 3 |
| Os testes por módulo e os fluxos de ponta a ponta | Tabela VI | comandos de teste do passo 3 |
| O protocolo das sessões: quem participa, a ordem, o que se mede | Seção V-E | o que de fato ocorreu nas suas sessões |
| A discussão: o que a integração ensinou sobre o contrato | Seção V-F | os seus resultados e as suas limitações |

Depois das sessões de usabilidade, os resultados ocupam mais um terço de página: a pontuação, o desempenho por tarefa, os problemas observados e as correções.

O que não fazer para ganhar página: aumentar a fonte, a margem ou o espaço entre linhas, que o modelo do IEEE fixa; esticar figura; repetir em prosa o que a tabela já mostra; explicar o que a banca conhece; citar referência que você não leu. Uma banca percebe enchimento na primeira página. Cada parte da tabela acima responde a uma pergunta que a banca faria sobre o sistema, e é por isso que ela cabe.

## 10 Formatação: o modelo do IEEE

O artigo-modelo usa a classe IEEEtran do LaTeX, no modo de conferência: papel A4, duas colunas, seções em algarismos romanos e citações numeradas entre colchetes. A classe cuida de quase toda a diagramação. Se o curso exigir outra norma, vale a do curso, conforme o passo 1.

**Crie o seu arquivo.** Copie `artigo.tex` para `meu-artigo.tex`. Mantenha o preâmbulo, que vai até `\maketitle`, e os moldes das tabelas e das figuras. Apague o texto corrido e os comentários `% Função:` de cada seção e escreva os seus, pelos passos 5 e 6. As referências continuam em `referencias.bib`.

**Gere o PDF.** Há dois caminhos.

- No Overleaf, sem instalar nada: envie a pasta `docs/artigo` compactada, escolha o compilador pdfLaTeX e o seu arquivo como documento principal.
- Nesta máquina, com o Docker ligado e o PDF fechado no leitor:

```
cd docs/artigo
sh compilar.sh meu-artigo.tex
```

**O pouco de LaTeX de que você precisa.**

| Para fazer | Escreva |
|---|---|
| Parágrafo novo | Uma linha em branco |
| Itálico, para termo estrangeiro | `\emph{Design Science Research}` |
| Citar uma fonte | `~\cite{brooke1996}`, com a chave que está em `referencias.bib` |
| Apontar figura, tabela ou seção | `Figura~\ref{fig:painel}`, nunca o número digitado |
| Porcentagem, e comercial e cifrão | `\%`, `\&` e `\$` |
| Número com unidade | `0,57~m`, em que o til impede a quebra de linha |
| Aspas | Duas crases para abrir e dois apóstrofos para fechar |
| Rótulo de parágrafo, como Síntese | `\rotulo{Síntese.}` |
| Anotação que não sai no PDF | Tudo o que vem depois de `%` na linha |

**Conferência antes de entregar.**

- **Título e autores.** Título específico e curto. Bloco de autores com nome, curso, instituição, cidade e e-mail. Confirme com o orientador se ele entra como segundo autor.
- **Resumo e abstract.** Um parágrafo de até 250 palavras, que se entenda sozinho: sem citações, sem fórmulas, sem notas e sem siglas. O abstract em inglês diz o mesmo que o resumo.
- **Títulos.** Subseções com título de uma linha. Seções com o nome convencional.
- **Citações.** O número entra na frase, como em "Brooke [17] propõe", ou fecha a afirmação, antes do ponto.
- **Referências.** Só entra na lista o que foi citado. Nome próprio ou sigla no título vai entre chaves, como em `{SUS}`. Página da web leva a data de acesso.
- **Figuras e tabelas.** Todas citadas no texto. Tela inteira do sistema em `figure*`. Tabela larga em `table*`. Confira no PDF em tamanho real se o texto dentro da figura dá para ler.
- **Números.** Vírgula decimal e ponto de milhar, como em 1.168 e 0,57.
- **Siglas.** Na primeira vez no corpo do texto, o nome completo seguido da sigla entre parênteses.
- **Avisos do compilador.** O comando não pode mostrar `undefined` nem `Overfull`.
- **Páginas.** No mínimo dez páginas antes das referências, como mostra o passo 9, com as figuras no tamanho final.
- **Equações.** Numeradas, citadas no texto como `Equação~\eqref{eq:pixel}`, com cada símbolo definido na frase que a apresenta.

As regras do resumo e da declaração de IA foram conferidas nas páginas do IEEE para autores, em 17/11/2026.

## 11 Revisão final

1. **Fatos.** Com o sistema aberto e o código ao lado, confira cada afirmação das seções de projeto e avaliação. Confira contra o código e o histórico do Git, não contra a memória.
2. **Voz alta.** Leia o texto inteiro em voz alta. Frase em que você tropeça precisa ser reescrita.
3. **Marcas pendentes.** Procure no PDF por texto em vermelho e em azul, e no `.tex` por `\pendente`, `\preencher` e `\vazio`. Nenhum pode sobrar.
4. **Orientador.** Envie com antecedência e registre o que ele pediu para mudar.

## 12 Declaração de uso de IA

Siga a regra do curso, levantada no passo 1. O modelo do IEEE tem regra própria: o uso de conteúdo gerado por IA é declarado nos agradecimentos, com o nome do sistema, as seções em que foi usado e uma explicação breve do grau de uso.

O parágrafo que está nos agradecimentos do artigo-modelo diz o que vale para aquela versão: o assistente escreveu grande parte do código sob a sua direção, buscou as referências e executou as medições. Na sua versão, ajuste cada frase ao que de fato ocorreu.

- Complete as versões do modelo e o período de uso. Estão nas linhas `Co-Authored-By` do histórico do repositório, que o comando `git log` mostra.
- Mantenha a frase sobre as referências só se você tiver lido cada uma, como pede o passo 8.
- Diga como o texto foi escrito. Se você seguiu este roteiro, uma redação possível é: "O autor redigiu o texto deste artigo. O assistente foi usado para criticar os rascunhos do autor e conferir o estilo, pela skill paper-writing, e para elaborar um texto de referência que serviu de material de estudo."

Só assine uma declaração que seja verdadeira, e não diga menos do que aconteceu. Se o seu texto final tiver trechos que não foram escritos por você, a declaração precisa identificar a seção, ou os trechos precisam ser reescritos.

Guarde as evidências do seu processo: o seu contexto do passo 4, o esqueleto do passo 5, a introdução versão zero, os rascunhos de cada seção, as listas de achados da crítica, o histórico de versões e as gravações da prova dos cinco minutos. Se alguém questionar a autoria, é isso que você mostra.

## 13 Preparação para a banca

Perguntas prováveis. Responda a cada uma por escrito, com as suas palavras, e ensaie em voz alta.

1. Qual é a contribuição do seu trabalho, se os modelos são dos colegas?
2. Por que um contrato de duas rotas, e não uma integração direta com o código de cada modelo?
3. O que acontece no painel quando um modelo falha ou demora?
4. Por que a contagem de árvores não funcionou na imagem gratuita? O que seria preciso para funcionar?
5. Por que o painel mostra a densidade planejada nesse caso, em vez de mostrar erro?
6. A projeção de três meses é uma previsão? Qual é o limite dela?
7. De onde vêm os limiares dos alertas? Quem deveria defini-los?
8. Os dados de demonstração são reais? O que isso limita nas conclusões?
9. Você comparou o painel com outro painel? Por que não?
10. O que mudou no painel para receber o modelo do colega? O contrato bastou?
11. Como você sabe que o limite é o tamanho do pixel, e não o fato de a imagem ser real?
12. O resumo mostra zero falhas de plantio num talhão que o modelo não contou. Por quê? O que falta corrigir?
13. A leitura mensal precisa de uma imagem nova por mês. O mosaico garante isso?
14. O que acontece quando o usuário envia a imagem do mês de um talhão?
15. Com pixel de 0,8 m o adaptador devolveu contagens com erro de até 33%. A regra dele está certa?
16. Por que o SUS? O que a pontuação diz com tão poucos participantes?
17. Como a IA foi usada no trabalho? E no texto?
18. O que você faria diferente se começasse hoje?
19. Mostre no sistema, ao vivo, um alerta sendo gerado.
20. De onde vem o 0,57 m por pixel? Refaça a conta da Equação 1 no quadro.
21. A projeção usa a ordem das leituras, e não as datas. O que acontece se o usuário pular um mês?
22. Por que a razão entre recarga e chuva divide a soma dos ganhos pela soma das chuvas, em vez de tirar a média das razões?
23. O que impede dois trabalhadores de pegar a mesma análise da fila?
24. Se o contrato escondeu o código do modelo, por que o envio de imagem de um talhão termina em erro?

## 14 Cronograma até a entrega em 1º de dezembro

Hoje é 25/11. São seis dias, e o prazo está apertado. O caminho abaixo cabe se as sessões de avaliação já aconteceram.

| Dia | O que fazer |
|---|---|
| 25/11 | Passo 1, com o orientador. Passos 2 e 3: skill, estudo e medições |
| 26/11 | Passo 4, contexto e dados de usabilidade. Passo 5, esqueleto. Leitura das referências do passo 8 |
| 27/11 | Passo 6: introdução versão zero, avaliação e projeto |
| 28/11 | Passo 6: fundamentação, método, introdução final, conclusão e resumo. Conferência das dez páginas do passo 9 |
| 29/11 | Passos 7, 9 e 10: figuras, conferências e formatação. Envio ao orientador |
| 30/11 | Correções do orientador. Passos 11 e 12. Passo 13, ensaio |
| 1º/12 | Conferência final e entrega |

## 15 O que só você pode resolver

- Os dados da avaliação de usabilidade e a descrição do que de fato ocorreu.
- O nome da instituição, do orientador e o seu contato, no bloco de autores.
- O modelo de artigo e a regra de IA do curso.
- A forma de citar o trabalho do colega.
- A decisão sobre as figuras: quais telas representam melhor o trabalho.
- A decisão sobre os sete defeitos do sistema que o artigo-modelo declara como limitação, listados em `apoio/contexto-do-modelo.md`. Os três que uma banca nota primeiro: o resumo trata o número de referência como contagem, o envio da imagem do mês de um talhão termina em erro, e o adaptador deixa passar contagens ruins com pixel de 0,8 m. Você pode corrigir o sistema antes da banca, e então o artigo descreve o sistema corrigido, ou manter a limitação escrita.
