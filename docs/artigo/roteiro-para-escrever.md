# Roteiro para escrever o seu artigo a partir do artigo-modelo

Este roteiro acompanha o `artigo.pdf` desta pasta, gerado de `artigo.tex` e `referencias.bib`. O artigo-modelo segue o método da skill `paper-writing`, do laboratório SNL da Universidade da Califórnia em Santa Barbara. A skill está instalada em `~/.claude/skills/paper-writing`. O artigo-modelo é material de estudo. O seu artigo é outro texto: aquele que você escreve, com as suas frases, depois de entender cada parte do sistema e de conferir cada número.

**O que mudou em 25/11/2026.** Você leu a versão anterior e apontou três problemas: o texto falava demais do eucalipto e quase nada dos reservatórios, fugia do foco, que é a plataforma web, e as referências eram de floresta. No mesmo dia o colega do reservatório entregou o algoritmo dele. A versão atual foi reescrita com três mudanças:

- o assunto é a plataforma: o que ela faz por qualquer algoritmo e o que ela define por tipo de área. Talhão e reservatório são os dois casos que a demonstram e aparecem na mesma medida;
- os dois algoritmos dos colegas estão ligados, cada um por um adaptador. O simulador do reservatório saiu de cena;
- saíram a seção sobre o tamanho do pixel, a tabela do plantio sintético e cinco referências de silvicultura e de imagem. Entraram cinco referências de painéis e de integração de software.

O passo 9 tem um teste para você conferir, no seu texto, se o foco e o equilíbrio se mantêm.

**Decisão sua em 25/11/2026, à tarde.** Você não vai reescrever o artigo: o `artigo.pdf` desta pasta é o texto que você entrega. O curso permite o uso de IA e não fixa máximo de páginas; você fixou 14. O bloco de autores está preenchido, os trabalhos dos dois colegas estão citados e a declaração de uso de IA saiu do texto. À noite, no mesmo dia, você aceitou recolocar uma declaração de duas frases nos agradecimentos, e é ela que está no artigo.

Com essa decisão, os passos 4 a 6 deste roteiro, que ensinam a escrever o seu próprio texto, deixam de valer. Continuam valendo, e não dá para pular:

- o passo 3: estudar o artigo com o sistema aberto até conseguir explicar cada seção sem ler. A banca pergunta sobre o texto, quem quer que o tenha redigido;
- o passo 8: abrir e ler as referências citadas;
- o passo 11: revisão final. Não há mais marcas pendentes no PDF;
- o passo 13: as perguntas da banca.

**A avaliação da interface.** Você decidiu não fazer as sessões de usabilidade com pessoas e pediu dados gerados. Dado de participante que não existiu eu não escrevo: é inventar resultado de pesquisa, e a banca pode pedir os termos de consentimento. No lugar, o artigo traz uma avaliação que não precisa de pessoas e é um método reconhecido, o Keystroke-Level Model: um roteiro executa oito tarefas na interface de verdade, conta cliques, teclas e rolagens, mede a espera do sistema e soma os tempos padrão do modelo. O resultado vai de zero a 18 s por tarefa. O artigo diz que é previsão do tempo de execução para um usuário treinado, sem participantes, que o modelo não prevê o tempo de ler a tela e que o teste com pessoas fica como trabalho futuro. Para refazer:

```
docker compose exec api npm run seed -- --reset
cd apps/web
node ../../docs/artigo/apoio/tarefas-klm.mjs
cd ../..
docker compose exec api npm run seed -- --reset
```

Leia o começo de `apoio/tarefas-klm.mjs`: ele explica os cinco operadores e como cada clique vira tempo. Você precisa saber refazer uma linha da Tabela X à mão.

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
2. O artigo precisa ter no mínimo 10 páginas sem contar as referências. Confirme duas coisas: se há um máximo e se os agradecimentos entram na conta. O artigo-modelo tem 14 páginas em duas colunas: o texto ocupa as doze primeiras, a conclusão fica na página 13 e os agradecimentos e as referências, na 14. Há folga de duas páginas e meia sobre o mínimo. Se houver máximo, o passo 9 diz o que encolher primeiro.
3. O curso aceita o modelo do IEEE, em duas colunas e com citações numeradas? Ou exige a ABNT? A versão antiga no formato da ABNT está em `apoio/artigo-abnt-2026-11-17.pdf`.
4. O texto pode usar a primeira pessoa do plural, como em "medimos" e "adotamos"? O artigo-modelo usa. Se o orientador preferir a forma impessoal, troque o sujeito por "este trabalho" ou pelo nome da parte do sistema que faz a ação.
5. Os títulos das subseções podem ser afirmações, como "Um terceiro tipo percorre a plataforma sem alteração no código"? O artigo-modelo faz assim. Os títulos das seções continuam convencionais.
6. Qual é a regra do curso sobre o uso de IA? Onde e como se declara?
7. Como citar os trabalhos dos dois colegas, o da contagem e o do volume, que ainda não foram publicados?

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

**Segunda leitura, com o sistema aberto.** Suba o sistema e confira na plataforma cada afirmação das seções IV e V.

```
docker compose up -d
```

A plataforma abre em `http://localhost:5174`. Se a página não responder e o Docker mostrar os contêineres em pausa, rode `docker compose unpause`. Para cada figura do artigo, ache a tela correspondente. Abra as duas abas do resumo. Para cada linha da tabela dos indicadores (Tabela IV), ache o indicador na tela e mude uma configuração da área para ver o alerta aparecer e sumir, uma vez num talhão e uma vez num reservatório. Confira se a ação do alerta é a da Tabela V. Depois clique em "Nova leitura" no Reservatório Sede: é o único reservatório de demonstração desenhado sobre um reservatório que existe, e a análise mostra a lâmina d'água marcada.

**Refaça as medições.** Os números do artigo-modelo foram medidos em 25/11/2026. Meça de novo e use os seus.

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
docker compose run --rm --no-deps adapter-pool python test_adapter.py
python docs/artigo/apoio/leitura-real-reservatorio.py
python docs/artigo/apoio/reservatorios-de-demonstracao.py
python docs/artigo/apoio/caminho-completo.py
git show --numstat 6749ef8 577c248 -- apps contracts docker-compose.yml
git show --numstat 09f586f -- apps/api/src/insights.ts apps/web/src contracts docker-compose.yml
```

Os três primeiros comandos dão o número de testes. Conte os testes por arquivo para montar a tabela dos testes por módulo (Tabela VIII). O quarto dá a tabela da latência (Tabela IX) e grava um arquivo em `apps/api/bench/`. O quinto limpa as análises que a medição criou. O sexto e o sétimo conferem os dois adaptadores. O oitavo pede a leitura real do reservatório, com o contorno justo e com o contorno largo, e é a evidência da seção V-C. O nono mostra o que uma leitura real devolve em cada reservatório de demonstração. O décimo envia uma imagem sintética ao servidor para a contagem. Os dois últimos mostram o que cada integração alterou na plataforma e no contrato, e são a evidência da seção V-A: some as inserções e as remoções. Os comandos são para o Git Bash, a partir da raiz do repositório.

O experimento do terceiro tipo de análise (seção V-B) tem três comandos, que estão no começo de `docs/artigo/apoio/terceiro-tipo/compose.yml`: o primeiro sobe um terceiro adaptador sem alterar a plataforma, o segundo envia a análise e o terceiro volta aos dois adaptadores. Rode os três e veja na interface web o tipo novo aparecer no formulário de análise avulsa.

**Leia onze arquivos do código.** Você não precisa decorar, precisa saber o que cada um faz. São arquivos curtos: o maior tem 456 linhas.

| Arquivo | O que procurar |
|---|---|
| `contracts/adapter.openapi.yaml` | As duas rotas e os campos do resultado, que viraram a Tabela II. Repare que os parâmetros do pedido não estão descritos |
| `apps/api/src/adapters.ts` | Os dois momentos em que o servidor confere o contrato. Repare que o adaptador entra no registro pelo tipo que ele declara, qualquer que seja |
| `apps/api/src/plots.ts` | A lista dos tipos de área, o tipo de análise que cada um aceita e os parâmetros que a captura grava. É aqui que a plataforma deixa de ser geral |
| `apps/web/src/kinds.ts` e `format.ts` | A mesma lista do lado da interface web e a tabela dos nomes em português |
| `apps/api/src/tiles.ts` | Como a captura junta os ladrilhos e a conta do tamanho do pixel, que é a Equação 1. Ache o limite de 120 ladrilhos |
| `apps/api/src/db.ts` | As duas tabelas do banco e os quatro estados de uma análise |
| `apps/api/src/worker.ts` | O comando que retira a análise da fila, que é a Figura 2, e o que acontece quando dá erro |
| `apps/api/src/insights.ts` | A parte geral (leitura mensal, comparação, projeção da Equação 2) e a parte de cada tipo: os seis indicadores do talhão, os quatro do reservatório e as ações dos alertas da Tabela V |
| `apps/api/src/weather.ts` | A razão entre recarga e chuva, que é a Equação 3, e os 90 dias de chuva |
| `adapters/eucalyptus-marcelo/main.py` | Quando o adaptador devolve a referência no lugar da contagem, e quem escreve o aviso |
| `adapters/reservoir-gabriel/main.py` | De onde vem cada um dos quatro dados que o algoritmo de volume pede, e quando o adaptador recusa a análise |

Com esses arquivos abertos, refaça a Tabela III do artigo-modelo: para cada linha, ache no código o trecho que a sustenta. Essa tabela é o centro do argumento, e a banca vai perguntar sobre ela.

Refaça à mão a conta da Equação 1 com o nível 18 e a latitude das suas áreas. Se você não chegar a 0,57 m, não escreva a equação no seu artigo antes de entender por quê.

**Prova dos cinco minutos.** Para cada seção do artigo-modelo, feche o arquivo e explique em voz alta, em cinco minutos, o que ela diz e por quê. Grave no celular. Onde você travar, volte ao sistema, não ao texto. Só passe ao passo 4 quando conseguir explicar todas.

## 4 Responda às perguntas do contexto do projeto

Esta é a etapa mais importante do método, e é a que mais prova autoria. Antes de qualquer seção, você fixa por escrito o que o artigo afirma, com que evidência e com que palavras. O resultado é um arquivo seu, `project_context.md`, nesta pasta. A skill lê esse arquivo toda vez que é chamada e cobra de você o que está nele.

O contexto que eu escrevi para o artigo-modelo está em `apoio/contexto-do-modelo.md`. Não leia antes de escrever o seu.

Peça à skill as perguntas, como mostra o passo 2, ou responda direto às que seguem. "Não sei" é resposta válida: anote como pergunta em aberto.

**Problema.**

1. Quem sofre com o problema? Dê o nome do tipo de pessoa, não "o usuário".
2. O que dá errado para essa pessoa hoje? Descreva uma situação concreta, uma com talhão e uma com reservatório.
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
18. O que o usuário ajusta no sistema, em cada tipo de área?
19. O que na plataforma vale para qualquer algoritmo, e o que depende do tipo de área?
20. O que já está decidido e não se discute mais? O que ainda está em aberto?

**História.**

21. Conte o artigo em três ou quatro frases: o problema, por que o que existe não basta, a sua ideia, o resultado.

Acrescente o que só você tem, porque é isso que torna o seu texto diferente do modelo:

- o que o orientador pediu em cada reunião e o que mudou no sistema por causa disso;
- a decisão mais difícil do projeto e as alternativas que você descartou;
- o que deu errado e como você descobriu;
- como foi receber o algoritmo de cada colega: o que ele entregou, o que você precisou perguntar, o que não funcionou de primeira;
- o que os participantes da avaliação disseram e fizeram.

Junte os dados da avaliação de usabilidade. Preencha `docs/avaliacao/sus-respostas.csv` com as respostas reais e rode:

```
python docs/avaliacao/calcular_sus.py docs/avaliacao/sus-respostas.csv
```

Cinco avisos sobre a avaliação.

- As seis tarefas usam só talhões. Nenhuma pede ao participante que abra a aba dos reservatórios. É o mesmo desequilíbrio que você apontou no artigo. Se ainda houver sessão a fazer, considere trocar duas tarefas, com a concordância do orientador. Duas sugestões: no lugar da T2, "Descubra em quanto tempo o Reservatório Córrego Fundo esvazia e o que a plataforma recomenda fazer"; no lugar da T5, "Veja quanta chuva está prevista para os próximos sete dias no Reservatório Baixada e quanto ele deve encher". Se as sessões já ocorreram, o artigo declara o limite, como o artigo-modelo faz na seção V-I.
- O roteiro das sessões está desatualizado. O arquivo `docs/avaliacao/02-roteiro-tarefas.md` manda clicar em "Analisar pela imagem de satélite", e o botão hoje se chama "Nova leitura". A tarefa 1 espera "falhas em 19%", e a plataforma mostra 20,7% e dois alertas. Se ainda houver sessão a fazer, corrija o roteiro antes. Se as sessões já ocorreram com ele assim, conte isso no artigo.
- O protocolo também tem um trecho desatualizado. O arquivo `docs/avaliacao/01-protocolo-avaliacao-usabilidade.md` fala em "10 semanas de histórico", e os dados de demonstração hoje têm oito leituras mensais por área.
- A seção V-G do artigo-modelo descreve a avaliação como está no protocolo: de cinco a oito participantes, sessões de 25 minutos, a ordem da sessão e o que o moderador pode fazer. Escreva o que de fato aconteceu: quantas pessoas, quem eram, quais tarefas, o que saiu diferente do planejado.
- Os campos em vermelho no artigo-modelo, marcados com [PENDENTE] ou [?], estão vazios porque eu não tenho os seus dados. Nunca preencha uma tabela com número que não foi medido. Se a avaliação não aconteceu, o artigo precisa dizer isso, e a quinta contribuição sai da lista.

Feche o seu contexto com um **mapa de termos**: uma tabela com cada conceito do artigo e o único nome que ele vai ter. No artigo-modelo, por exemplo, o sistema é sempre "a plataforma", o que os colegas entregam é sempre "o algoritmo", e "painel" só aparece no sentido da literatura. Trocar de nome no meio do texto é o defeito mais comum depois de várias revisões.

Só agora abra `apoio/contexto-do-modelo.md` e compare os fatos. Corrija fato errado no seu. Não troque a sua frase pela minha. Diferentemente do que a skill sugere, guarde o seu contexto no Git: ele é prova do seu processo.

## 5 Monte a arquitetura e o esqueleto

**Arquitetura.** Preencha uma tabela com as seções, as páginas de cada uma, a afirmação central e as figuras e tabelas. Cada contribuição do passo 4 precisa de uma subseção na avaliação. Se uma subseção não sustenta nenhuma contribuição, ela não entra.

**Esqueleto.** Com o artigo-modelo fechado, escreva uma frase por parágrafo, dizendo o que aquele parágrafo afirma. Escreva essas frases como comentários no seu `.tex`, antes de qualquer texto:

```
\section{Introdução}
% Função: importância. O algoritmo é uma parte pequena; falta o caminho até quem decide.
% Função: lacuna. As duas limitações, com um exemplo de cada tipo de área.
% Função: os três conceitos da solução.
```

Leia os comentários em sequência. Eles precisam contar o argumento inteiro sozinhos. Se não contam, os parágrafos também não vão contar. Só então compare com os comentários `% Função:` do `artigo.tex`. Se faltou um assunto, acrescente uma frase sua.

O que cada seção precisa entregar:

| Seção | Entregas, na ordem |
|---|---|
| Introdução | Importância, com quem decide. Lacuna de estrutura, numerada, com um exemplo de cada tipo de área. Os conceitos com nome. O desenho geral. Contribuições como afirmações com número e seção. O que fica de fora |
| Fundamentação | Só o que o leitor precisa para acompanhar. Trabalhos próximos em duas a quatro categorias, o limite de cada uma e uma frase de posição: "Diferentemente de X, este trabalho..." |
| Método | A abordagem de pesquisa e o porquê. Os ciclos. A frente de avaliação de cada contribuição |
| Projeto | O conceito antes do detalhe. O que é geral e o que é de cada tipo de área. O porquê de cada decisão, diante da alternativa. Cada conta que a plataforma faz, em equação, com os símbolos definidos. O que o usuário ajusta. O que ocorre quando algo falha |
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
- Número no lugar de adjetivo. "1,3 s na mediana", e não "desempenho satisfatório".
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
| Quantidade de testes, no total e por módulo (Tabela VIII) | Saída dos comandos de teste do passo 3, contada por arquivo. Guarde a saída: a do modelo está em `apoio/testes-2026-11-25.txt` |
| Latências da Tabela IX | Arquivo gerado em `apps/api/bench/`. O do modelo está em `apoio/medicao-latencia-2026-11-25.json`. Rode mais de uma vez: no modelo, a mediana do talhão variou de 1,2 a 1,7 s entre rodadas |
| Linhas de cada adaptador | `wc -l` no `main.py` de cada um |
| Linhas alteradas em cada integração (Tabela VI) | Saída dos dois últimos comandos do passo 3. Diga no texto o que você chama de plataforma e conte à parte o resto: `git show --numstat 09f586f` mostra as 111 linhas de dados de demonstração, roteiro de medição e testes |
| Terceiro tipo de análise | Saída do roteiro em `apoio/terceiro-tipo/`. A do modelo está em `saida-2026-11-25.txt` |
| Leitura real do reservatório: volume, lâmina, índice e a recusa | Saída do oitavo comando do passo 3 |
| Referência na imagem real do talhão | O detalhe de uma análise do Talhão 12 depois de "Nova leitura" |
| As seis áreas de demonstração (Tabela VII) e os totais das abas | As duas abas do resumo, com os dados de demonstração recém-carregados |
| O que é geral e o que é de cada tipo de área (Tabela III) | Os arquivos do passo 3, linha por linha |
| Tamanho do pixel da captura, limite de ladrilhos e área máxima | Equação 1 e as constantes de `apps/api/src/tiles.ts` e `apps/api/src/plots.ts` |
| Campos do contrato (Tabela II) e ações dos alertas (Tabela V) | `contracts/adapter.openapi.yaml` e `apps/api/src/insights.ts` |
| Dias de chuva, previsão e tempo de reaproveitamento | Constantes no começo de `apps/api/src/weather.ts` |
| Participantes, duração e ordem das sessões | O que de fato ocorreu. O planejado está em `docs/avaliacao/01-protocolo-avaliacao-usabilidade.md` |
| Pontuação SUS e desempenho por tarefa | Saída do cálculo do passo 4 |

Faça as suas próprias capturas de tela, no dia em que fechar o texto, para que as datas e os valores das figuras batam com o que você descreve. Para cada tela de talhão, uma de reservatório: o artigo-modelo tem as duas abas do resumo (Figuras 3 e 4) e o detalhe de uma análise de cada tipo (Figura 6). Toda figura e toda tabela precisa ser citada no texto. No modelo do IEEE, a legenda da figura fica embaixo e o título da tabela fica em cima. Legenda curta: o que a figura mostra e, no máximo, uma oração a mais. As capturas vão em `img/`, em PNG.

## 8 Referências: só cite o que você abriu

O arquivo `referencias.bib` e o `apoio/referencias-verificadas.md` trazem referências que foram conferidas na fonte, com endereço ou DOI. Isso garante que elas existem. Não garante que você leu.

As cinco que entraram em 25/11 são as que sustentam o foco na plataforma: Few (a definição de painel), Shneiderman (a ordem da visão geral ao detalhe), Sculley e outros (o algoritmo é uma parte pequena do sistema; envolver o pacote numa interface comum), Gamma e outros (o padrão Adaptador) e o Open Inference Protocol (uma interface padronizada que termina na saída do algoritmo). O arquivo `referencias-verificadas.md` diz, para cada uma, o que foi conferido e onde. Uma delas eu não li por inteiro: o capítulo do padrão Adaptador. Leia num exemplar do livro antes de citar.

Para cada referência que for usar:

1. abra o endereço ou o DOI;
2. leia o resumo e a parte que interessa ao seu trabalho;
3. escreva, com as suas palavras, uma linha: "uso esta fonte para sustentar que...";
4. confira se a frase do seu artigo diz o mesmo que a fonte diz, e não mais.

Referência que você não conseguiu abrir ou não entendeu fica de fora. Um artigo com vinte referências lidas vale mais que um com trinta de enfeite. Toda afirmação técnica leva a citação junto, mesmo quando repete algo dito em outra seção.

Faça o teste que você mesmo aplicou ao artigo-modelo: leia só a lista de referências e pergunte de que assunto é o artigo. A resposta tem de ser "uma plataforma web", e não "eucalipto".

Atenção aos algoritmos dos colegas. O artigo-modelo não cita números de erro deles, que ainda não foram publicados. Usa só o que a plataforma mostra ao usuário. Os dois trabalhos precisam de citação: combine com eles e com o orientador a forma, conforme a pergunta 7 do passo 1.

## 9 Confira o seu texto

Faça em dias diferentes da escrita. São cinco conferências, nesta ordem.

**Estilo, por máquina.** Rode a conferência mecânica no seu arquivo:

```
cd docs/artigo
python checar_estilo.py meu-artigo.tex
```

Ela aponta travessões, voz passiva, negações de efeito, adjetivos que elogiam sem medir, aberturas que adiam a afirmação, hesitações, frases acima de quarenta palavras e sinônimos fora do seu mapa de termos. Edite a lista `TERMOS_A_EVITAR`, no começo do arquivo, com os termos do seu mapa. A conferência erra para mais de propósito: você lê cada ocorrência e decide se corrige ou se mantém, sabendo dizer por quê. No artigo-modelo ela termina sem ocorrências.

Essa conferência melhora a clareza do texto. Ela não muda quem escreveu, e passar por ela não é o objetivo.

**Foco e equilíbrio, por você.** Foi o defeito que você encontrou na versão anterior, e nenhuma ferramenta o aponta.

- Para cada parágrafo, pergunte: o sujeito das frases é a plataforma, ou é o eucalipto, o reservatório, o algoritmo de um colega? Parágrafo cujo sujeito não é a plataforma precisa de um motivo para existir.
- Conte os exemplos. Para cada exemplo com talhão, há um com reservatório? O artigo-modelo faz isso na lacuna da introdução, no exemplo de alerta, nas figuras e na tabela das seis áreas.
- Olhe o resumo e as contribuições. Algum tipo de área aparece sozinho?
- Releia a lista de referências, como pede o passo 8.
- Procure no texto as palavras "copa", "espaçamento", "pixel" e "plantio". Cada ocorrência explica a plataforma, ou explica silvicultura?

**Coerência, por você.**

- Cada contribuição da introdução tem uma subseção na avaliação, com o mesmo número?
- O resumo, a introdução, a avaliação e a conclusão dizem os mesmos números?
- Cada conceito tem um só nome no texto inteiro? As contagens batem: quantas rotas, quantos tipos de área, quantos indicadores?
- Leia só a primeira frase de cada seção e de cada parágrafo. Elas contam a história?
- Leia a última frase de um parágrafo e a primeira do seguinte. A passagem faz sentido?
- Algum número ou argumento aparece em duas seções? Deixe em uma e aponte da outra.

**Crítica independente.** Peça à skill a revisão sem reescrita, como mostra o passo 2, uma seção por vez. Depois vêm os leitores humanos, um de cada vez, porque uma pessoa só lê um texto pela primeira vez uma vez:

1. alguém de fora da área, para saber se a introdução se entende;
2. os dois colegas, cada um para conferir o que você diz sobre o algoritmo dele;
3. o orientador, por último, com a versão mais forte.

Diga a cada leitor o que você quer saber. "A introdução deixa claro qual é o problema?" rende mais que "o que achou?".

Esta etapa não é enfeite. No artigo-modelo, revisores independentes conferiram o texto contra o código e o histórico do Git e acharam erros de fato que eu tinha escrito, e que soavam bem. Alguns deles:

- o texto dizia que o algoritmo do colega entrou "com a troca de um endereço". O histórico mostra 47 linhas alteradas na plataforma e 10 no contrato;
- o texto dizia "seis indicadores". O servidor calcula dez, cinco com limiar;
- a tabela dos indicadores trazia a fórmula errada da variação mensal;
- o texto dizia que os tempos por etapa vêm dos três instantes gravados na tabela de análises. Só a espera na fila e o processamento vêm deles. O tempo de captura vem dos parâmetros;
- o texto dizia que a recusa de uma imagem só apareceu na integração. O contrato já previa a recusa, e os adaptadores anteriores já recusavam arquivo vazio ou ilegível.

Na reescrita de 25/11, com o foco na plataforma, dois revisores conferiram o trabalho de novo: um leu o código do adaptador de volume, e o outro conferiu cerca de 200 afirmações do texto contra o código, os registros de experimento e as fontes. Nenhum achou erro que derrubasse uma contribuição, e os dois acharam erros que uma banca pegaria:

- o adaptador de volume comparava a área geográfica do contorno com a lâmina contada em pixels. A diferença de 2% fazia o algoritmo responder sempre "cheio", e o texto relatava 32.303 m³. Com as duas áreas na mesma base, a leitura real passou a 28.416 m³;
- o texto dizia que a reta de projeção do Talhão 7 "ainda sobe". Ela desce 16 árvores por mês. A projeção fica acima de novembro porque a última leitura caiu abaixo da reta;
- o texto dizia que o terceiro algoritmo entrou "sem alteração alguma". A configuração ganhou um serviço e um endereço, e o servidor reiniciou. O certo é "sem alteração no código da plataforma";
- o texto contava "7 linhas alteradas na plataforma" sem dizer que deixava de fora 111 linhas de dados de demonstração, roteiro de medição e testes;
- a conclusão dizia "recebe qualquer algoritmo", sem as ressalvas que a avaliação tem: que cumpra o contrato e dispense parâmetros;
- a tabela do que é geral punha a captura da imagem como válida para qualquer algoritmo. O código dela não consulta o tipo, mas um algoritmo de tipo novo não a alcança;
- o texto dizia que os dois padrões citados não trazem métrica nem unidade. Um deles comporta as duas; o que nenhum faz é fixar onde elas ficam;
- o texto citava o índice de confiabilidade de 85 em 100 sem dizer que 85 é o valor máximo do algoritmo;
- a latência de 1,3 s era uma rodada de dez. Em três rodadas a mediana do talhão foi de 1,2, 1,7 e 1,3 s.

O revisor de fatos apontou também textos da própria plataforma que ainda falavam só em talhão, como "Talhão não encontrado" para qualquer área. Foram corrigidos no código.

Depois das correções, o mesmo revisor fez a rodada de fechamento: zero erros críticos, zero maiores e sete menores, que também entraram. Um deles só apareceu ao refazer uma figura: a seção do reservatório mostrava +20 m³ de recarga prevista, e o resumo, +21 m³, para a mesma chuva. Era arredondamento em dois lugares, e foi corrigido no código.

A conferência também achou defeitos do próprio sistema, que estão listados em `apoio/contexto-do-modelo.md`. Dois deles só apareceram quando um algoritmo real entrou no lugar de um simulador: o envio de imagem termina recusado nos dois tipos de área, e dois testes de ponta a ponta passavam só porque o simulador respondia a qualquer arquivo.

A lição vale para o seu texto: peça ao revisor, humano ou não, que confira os fatos na fonte, e não só o estilo. E repita cada medição mais de uma vez antes de escrever o que ela mostra.

**Compressão.** Para cada parágrafo, pergunte: ele serve a uma das contribuições? Se não serve, saia com ele. Apague explicações que a banca já conhece.

**O mínimo de dez páginas.** O artigo precisa de dez páginas antes das referências. Confira no PDF: a palavra "Referências" tem de aparecer depois de dez páginas inteiras de texto. No artigo-modelo ela aparece na página 14, depois de doze páginas de texto, da conclusão e dos agradecimentos, e o PDF tem 14 páginas.

Se o seu texto ficar curto, o que falta é conteúdo, e a plataforma tem conteúdo de sobra. Estas são as partes do artigo-modelo, todas tiradas do código e dos experimentos:

| Parte | Onde está no artigo-modelo | De onde tirar |
|---|---|---|
| Campos do contrato, um por linha | Tabela II | `contracts/adapter.openapi.yaml` |
| Quando o servidor confere o contrato | Seção IV-A | `apps/api/src/adapters.ts` |
| O que vale para qualquer algoritmo e o que é de cada tipo de área | Seção IV-B, Tabela III | `plots.ts`, `insights.ts`, `kinds.ts` |
| Como a captura monta a imagem, com a conta do tamanho do pixel | Seção IV-C, Equação 1 | `apps/api/src/tiles.ts` |
| O que o banco guarda e os estados de uma análise | Seção IV-C, Figura 2 | `apps/api/src/db.ts` e `worker.ts` |
| A conta da projeção e o limite dela | Seção IV-D, Equação 2 | `apps/api/src/insights.ts` |
| Os indicadores e a ação de cada alerta, dos dois tipos de área | Tabelas IV e V | `apps/api/src/insights.ts` |
| A conta da razão entre recarga e chuva | Seção IV-E, Equação 3 | `apps/api/src/weather.ts` |
| As duas abas do resumo e a seção de cada tipo de área | Seção IV-F, Figuras 3 a 5 | as suas capturas de tela |
| O formato da planilha e os erros que a tela aponta | Seção IV-F | `apps/web/src/csv.ts` |
| O que cada algoritmo pede e o que cada adaptador devolve | Seção IV-G, Tabela VI | os dois `main.py` e o histórico do Git |
| O terceiro tipo de análise | Seção V-B | `apoio/terceiro-tipo/` |
| A leitura real em cada tipo de área | Seção V-C, Figura 6 | oitavo comando do passo 3 |
| As seis áreas de demonstração e os alertas | Seção V-D, Tabela VII | as duas abas do resumo |
| Os testes por módulo e os fluxos de ponta a ponta | Tabela VIII | comandos de teste do passo 3 |
| O protocolo das sessões: quem participa, a ordem, o que se mede | Seção V-G | o que de fato ocorreu nas suas sessões |
| A discussão: o que as integrações ensinaram sobre o contrato | Seção V-H | os seus resultados e as suas limitações |

Depois das sessões de usabilidade, os resultados ocupam mais um terço de página: a pontuação, o desempenho por tarefa, os problemas observados e as correções.

Se o curso tiver um máximo e você precisar encolher, comece pelas figuras, nesta ordem: junte as duas abas do resumo numa só figura, reduza a Figura 5 e, se ainda faltar, passe a tabela dos testes por módulo para uma frase. Não corte a Tabela III nem a Tabela VI, que sustentam o argumento.

O que não fazer para ganhar página: aumentar a fonte, a margem ou o espaço entre linhas, que o modelo do IEEE fixa; esticar figura; repetir em prosa o que a tabela já mostra; explicar o que a banca conhece; citar referência que você não leu; voltar a explicar silvicultura. Uma banca percebe enchimento na primeira página.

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
| Apontar figura, tabela ou seção | `Figura~\ref{fig:painel-talhoes}`, nunca o número digitado |
| Porcentagem, e comercial e cifrão | `\%`, `\&` e `\$` |
| Número com unidade | `0,57~m`, em que o til impede a quebra de linha |
| Metro cúbico e metro quadrado | `\mcub{}` e `\mquad{}`, definidos no preâmbulo |
| Aspas | Duas crases para abrir e dois apóstrofos para fechar |
| Rótulo de parágrafo, como Síntese | `\rotulo{Síntese.}` |
| Anotação que não sai no PDF | Tudo o que vem depois de `%` na linha |

**Conferência antes de entregar.**

- **Título e autores.** Título específico e curto, que diga "plataforma". Bloco de autores com nome, curso, instituição, cidade e e-mail. Confirme com o orientador se ele entra como segundo autor.
- **Resumo e abstract.** Um parágrafo de até 250 palavras, que se entenda sozinho: sem citações, sem fórmulas, sem notas e sem siglas. O abstract em inglês diz o mesmo que o resumo.
- **Títulos.** Subseções com título de uma linha. Seções com o nome convencional.
- **Citações.** O número entra na frase, como em "Brooke [15] propõe", ou fecha a afirmação, antes do ponto.
- **Referências.** Só entra na lista o que foi citado. Nome próprio ou sigla no título vai entre chaves, como em `{SUS}`. Página da web leva a data de acesso.
- **Figuras e tabelas.** Todas citadas no texto. Tela inteira do sistema em `figure*`. Tabela larga em `table*`. Confira no PDF em tamanho real se o texto dentro da figura dá para ler.
- **Números.** Vírgula decimal e ponto de milhar, como em 1.316 e 0,57.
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

O artigo traz uma declaração de duas frases nos agradecimentos. Você tirou a declaração em 25/11/2026, à tarde, e aceitou recolocá-la à noite, nesta forma curta. Confirme com o orientador se o curso pede mais detalhe, como o nome do sistema e as seções em que foi usado. Se pedir, o parágrafo mais longo da versão anterior está guardado no histórico do repositório e aparece com este comando:

```
git show b97a16e:docs/artigo/artigo.tex
```

Procure nela a seção de agradecimentos. Se a banca perguntar como a IA foi usada, responda o que aconteceu: o assistente escreveu grande parte do código e do texto sob a sua direção, você definiu os requisitos, acompanhou cada etapa e conferiu os números. O que segue é o texto original deste passo.

Siga a regra do curso, levantada no passo 1. O modelo do IEEE tem regra própria: o uso de conteúdo gerado por IA é declarado nos agradecimentos, com o nome do sistema, as seções em que foi usado e uma explicação breve do grau de uso.

O parágrafo que está nos agradecimentos do artigo-modelo diz o que vale para aquela versão: o assistente escreveu grande parte do código sob a sua direção, buscou as referências e executou as medições. Na sua versão, ajuste cada frase ao que de fato ocorreu.

- Complete as versões do modelo e o período de uso. Estão nas linhas `Co-Authored-By` do histórico do repositório, que o comando `git log` mostra.
- Mantenha a frase sobre as referências só se você tiver lido cada uma, como pede o passo 8.
- Diga como o texto foi escrito. Se você seguiu este roteiro, uma redação possível é: "O autor redigiu o texto deste artigo. O assistente foi usado para criticar os rascunhos do autor e conferir o estilo, pela skill paper-writing, e para elaborar um texto de referência que serviu de material de estudo."

Só assine uma declaração que seja verdadeira, e não diga menos do que aconteceu. Se o seu texto final tiver trechos que não foram escritos por você, a declaração precisa identificar a seção, ou os trechos precisam ser reescritos.

Guarde as evidências do seu processo: o seu contexto do passo 4, o esqueleto do passo 5, a introdução versão zero, os rascunhos de cada seção, as listas de achados da crítica, o histórico de versões e as gravações da prova dos cinco minutos. Se alguém questionar a autoria, é isso que você mostra.

## 13 Preparação para a banca

Perguntas prováveis. Responda a cada uma por escrito, com as suas palavras, e ensaie em voz alta.

1. Qual é a contribuição do seu trabalho, se os algoritmos são dos colegas?
2. Por que um contrato de duas rotas, e não uma integração direta com o código de cada algoritmo?
3. A plataforma recebe mesmo qualquer algoritmo? Até onde, e com que ressalvas? Mostre na Tabela III.
4. O que eu preciso fazer para ligar um terceiro algoritmo, por exemplo um que avalie café? E para ele ter indicadores e alertas?
5. O segundo algoritmo custou 7 linhas na plataforma, e o primeiro, 47. Por quê? O que ficou fora dessa conta?
6. O que acontece na plataforma quando um algoritmo falha, recusa ou demora?
7. Por que o adaptador de contagem devolve a densidade planejada, e o de volume recusa? Qual dos dois está certo?
8. O resumo mostra zero falhas de plantio num talhão que o algoritmo não contou. Por quê? O que falta corrigir?
9. O volume de 28.416 m³ do reservatório está certo? De onde vêm a profundidade e o talude? Quanto muda se a linha d'água recuar um pixel?
10. O que acontece se o usuário desenhar o contorno do reservatório mais largo que a borda?
11. Três dos quatro reservatórios de demonstração não são reservatórios. O que isso limita?
12. O que acontece quando o usuário envia a imagem do mês? Se o contrato escondeu o código do algoritmo, por que o envio termina recusado?
13. A projeção de três meses é uma previsão? Qual é o limite dela? Por que a do Talhão 7 fica acima da leitura de novembro?
14. De onde vêm os limiares dos alertas? Quem deveria defini-los?
15. Os dados de demonstração são reais? O que isso limita nas conclusões?
16. Você comparou a plataforma com outra? Por que não?
17. A leitura mensal precisa de uma imagem nova por mês. O mosaico garante isso?
18. Por que você não testou a interface com pessoas? O que é o Keystroke-Level Model e o que ele não mede? Refaça no quadro a conta de uma linha da Tabela X.
19. Como a IA foi usada no trabalho? E no texto?
20. O que você faria diferente se começasse hoje?
21. Mostre no sistema, ao vivo, um alerta sendo gerado num talhão e outro num reservatório.
22. De onde vem o 0,57 m por pixel? Refaça a conta da Equação 1 no quadro.
23. A projeção usa a ordem das leituras, e não as datas. O que acontece se o usuário pular um mês?
24. Por que a razão entre recarga e chuva divide a soma dos ganhos pela soma das chuvas, em vez de tirar a média das razões?
25. O que impede dois trabalhadores de pegar a mesma análise da fila?
26. Dois testes de ponta a ponta mudaram quando o algoritmo de volume entrou. O que eles testavam antes, e o que testam agora?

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

- O teste da interface com pessoas, que o artigo deixa como trabalho futuro. O material está pronto em `docs/avaliacao/`, se sobrar tempo antes da banca.
- O nome completo do Gabriel, que aparece nos agradecimentos e nas referências, e o título final do trabalho do Marcelo, nas referências. Os dois estão marcados em azul no PDF.
- O modelo de artigo: confirme com o orientador se o do IEEE serve.
- A decisão sobre as figuras: quais telas representam melhor o trabalho.
- A profundidade e o talude do reservatório real, se alguém puder medir em campo. Sem isso, o volume continua servindo só para conferir o caminho da análise.
- A decisão sobre os nove defeitos do sistema que o artigo-modelo declara como limitação, listados em `apoio/contexto-do-modelo.md`. Os três que uma banca nota primeiro: o envio de imagem termina recusado nos dois tipos de área; o resumo trata o número de referência como contagem; e três dos quatro reservatórios de demonstração estão desenhados sobre terra, onde uma leitura real falha. Você pode corrigir o sistema antes da banca, e então o artigo descreve o sistema corrigido, ou manter a limitação escrita.
