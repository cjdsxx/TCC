# Roteiro para escrever o seu artigo a partir do artigo-modelo

Este roteiro acompanha o arquivo `artigo.pdf` desta pasta. O artigo-modelo mostra o tamanho, a estrutura e o nível de detalhe esperados. O seu artigo é outro texto: aquele que você escreve, com as suas frases, depois de entender cada parte do sistema e de conferir cada número.

## 0 A regra que sustenta tudo

O roteiro não ensina a disfarçar texto, e não precisa. O que sustenta a autoria de um trabalho são três coisas que nenhuma ferramenta mede e que qualquer banca percebe:

- você consegue explicar, sem ler, qualquer frase do texto;
- cada número do texto foi medido por você e você sabe refazer a medição;
- existe o histórico do processo: rascunhos, anotações, versões e commits.

Trocar palavras do artigo-modelo por sinônimos não cumpre nenhuma das três. Por isso o método abaixo é outro: estudar, fechar o modelo, escrever do zero e só então comparar os fatos.

Há um ponto que depende da sua faculdade e não de mim: a regra sobre o uso de inteligência artificial. Trate disso antes de escrever, no passo 1.

## 1 Antes de escrever: confirme as regras

Leve estas perguntas ao seu orientador e à coordenação do curso. As respostas mudam o que você vai produzir.

1. A faculdade tem modelo próprio de artigo? Se tiver, ele vale mais que a formatação do artigo-modelo.
2. O limite é de 10 ou de 12 páginas? As referências contam?
3. A norma é a ABNT ou a de um evento, como a da SBC ou a do IEEE? O artigo do colega do eucalipto está no formato do IEEE, em duas colunas e com citações numeradas, e o artigo-modelo está no da ABNT. Se o orientador quiser os dois iguais, a estrutura do seu texto não muda: mudam a diagramação e o estilo de citação.
4. Qual é a regra do curso sobre o uso de IA? Onde e como se declara?
5. O artigo do colega do eucalipto, do mesmo grupo, declara o uso de IA nos agradecimentos. O orientador quer o mesmo padrão nos dois trabalhos?
6. Posso citar os números do modelo do colega, que ainda não foram publicados? Como?

Anote as respostas com a data. Elas entram no seu histórico.

## 2 Estude o artigo-modelo até não precisar dele

Reserve duas sessões só para isto. Não escreva nada do artigo ainda.

**Primeira leitura.** Leia o artigo-modelo inteiro, de uma vez, sem anotar.

**Segunda leitura, com o sistema aberto.** Suba o sistema e confira no painel cada afirmação das seções 4 e 5.

```
docker compose up -d
```

O painel abre em `http://localhost:5174`. Para cada figura do artigo, ache a tela correspondente. Para cada linha do Quadro 2, ache o indicador no painel e mude uma configuração da área para ver o alerta aparecer e sumir.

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
```

Os três primeiros comandos dão o número de testes. O quarto dá a Tabela 1. O quinto limpa as análises que a medição criou. O sexto dá os números da seção 5.2.

**Leia cinco arquivos do código.** Você não precisa decorar, precisa saber o que cada um faz.

| Arquivo | O que procurar |
|---|---|
| `contracts/adapter.openapi.yaml` | As duas rotas e os campos do resultado |
| `apps/api/src/insights.ts` | Os limiares do Quadro 2 e as frases dos alertas |
| `apps/api/src/worker.ts` | Como a análise sai da fila |
| `adapters/eucalyptus-marcelo/main.py` | A regra de recusar o número do modelo |
| `apps/web/src/dashboard/` | Como o painel monta as abas |

**Prova dos cinco minutos.** Para cada seção do artigo-modelo, feche o arquivo e explique em voz alta, em cinco minutos, o que ela diz e por quê. Grave no celular. Onde você travar, volte ao sistema, não ao texto. Só passe ao passo 3 quando conseguir explicar todas.

## 3 Junte o material que só você tem

O artigo-modelo não tem, e não pode ter, o que só você viveu. É isso que torna o seu texto diferente. Escreva, em tópicos soltos, num arquivo seu:

- o que o orientador pediu em cada reunião e o que mudou no sistema por causa disso;
- a decisão mais difícil do projeto e as alternativas que você descartou;
- o que deu errado e como você descobriu;
- o que você faria diferente;
- o que os participantes da avaliação disseram e fizeram, com as suas palavras.

Junte também os dados da avaliação de usabilidade. Preencha `docs/avaliacao/sus-respostas.csv` com as respostas reais e rode:

```
python docs/avaliacao/calcular_sus.py docs/avaliacao/sus-respostas.csv
```

Dois avisos sobre a avaliação.

- As seções 3 e 5.4 do artigo-modelo descrevem a avaliação como está no protocolo. Escreva o que de fato aconteceu: quantas pessoas, quem eram, quais tarefas, o que saiu diferente do planejado.
- Os campos marcados em amarelo no artigo-modelo estão vazios porque eu não tenho os seus dados. Nunca preencha uma tabela com número que não foi medido. Se a avaliação não acontecer, o artigo precisa dizer isso.

## 4 Monte o esqueleto de memória

Com o artigo-modelo fechado, escreva o seu esqueleto: uma frase por parágrafo, dizendo o que aquele parágrafo precisa informar. Use o mapa abaixo como lista de conferência depois, não como ponto de partida. Ele descreve a função de cada parte, não as palavras.

| Seção | O que cada parte precisa responder |
|---|---|
| Introdução | Qual é o contexto? Quais são os dois problemas? Qual é a pergunta? Qual é o objetivo? O que o trabalho não avalia? |
| Fundamentação | O que a resolução da imagem permite contar? O que a literatura diz sobre painéis de apoio à decisão? Por que integrar por contrato? Como se mede usabilidade? |
| Método | Por que essa abordagem de pesquisa? Quais foram os ciclos? Como cada objetivo foi avaliado? |
| Desenvolvimento | Quais são as partes do sistema? O que o contrato exige? O que o painel calcula todo mês? Como a chuva entra? Como é a tela? Como o modelo do colega foi ligado? |
| Resultados | Os testes passam? O que a integração mostrou? Quanto tempo leva uma análise? O que os participantes conseguiram fazer? O que o trabalho não cobre? |
| Considerações finais | A pergunta foi respondida? Qual foi o achado? O que vem depois? |

Compare o seu esqueleto com o artigo-modelo. Se faltou um assunto, acrescente uma frase sua. Se você incluiu algo que o modelo não tem, ótimo: provavelmente veio do passo 3.

## 5 Escreva seção por seção, com o modelo fechado

**Regras do método.**

- Uma seção por sessão de escrita. Antes de começar, releia só o seu esqueleto e as suas anotações.
- O artigo-modelo fica fechado enquanto você escreve. Se precisar de um fato, procure no sistema ou nas suas anotações.
- Diga a frase em voz alta, como explicaria a um colega, e escreva o que disse. Depois ajuste para a linguagem formal.
- Escreva no editor em que vai entregar, com o histórico de versões ligado, ou faça um commit ao fim de cada sessão.
- Não cole trechos do artigo-modelo para editar depois. Texto colado continua sendo texto de outra origem.

**Ordem sugerida.** Comece pelo que você conhece melhor e deixe por último o que resume o resto.

1. **Desenvolvimento.** É o que você construiu. Descreva o sistema como ele está hoje. Erro comum: listar tecnologias em vez de explicar decisões. Para cada decisão, diga o que foi escolhido e o que se perdeu com a escolha.
2. **Método.** Conte os ciclos na ordem em que aconteceram, com as datas das reuniões. Erro comum: descrever um método ideal em vez do que foi feito.
3. **Resultados.** Um resultado por subseção: o número, como foi medido e o que ele significa. Erro comum: repetir a tabela em prosa. Diga só o que o leitor deve concluir dela.
4. **Fundamentação.** Só depois de ler as fontes, no passo 7. Cada parágrafo liga uma fonte a uma escolha do seu projeto. Erro comum: resumir autores sem dizer para que servem no trabalho.
5. **Introdução.** Agora você sabe o que o artigo entrega, então consegue prometer exatamente isso.
6. **Considerações finais.** Responda à pergunta da introdução. Não traga informação nova.
7. **Resumo e abstract.** Por último, em um parágrafo, de 100 a 250 palavras: problema, o que foi feito, como foi avaliado, resultado principal.

**Depois de cada seção, e só depois,** abra o artigo-modelo e compare os fatos: números, nomes, ordem dos passos. Corrija fato errado. Não troque a sua frase pela do modelo.

## 6 Números, figuras e tabelas

Cada número do seu artigo precisa ter origem que você saiba mostrar. Preencha esta tabela para o seu texto.

| Número no artigo | De onde vem |
|---|---|
| Quantidade de testes | Saída dos comandos de teste do passo 2 |
| Latências da Tabela 1 | Saída do comando de medição e o arquivo gerado em `apps/api/bench/` |
| Árvores contadas no plantio simulado | Saída do teste do adaptador |
| Resolução da imagem e confiança do modelo | Avisos mostrados no detalhe de uma análise de talhão |
| Árvores, madeira e falhas das figuras | Painel com os dados de demonstração |
| Pontuação SUS e desempenho por tarefa | Saída do cálculo do passo 3 |
| Área de eucalipto e produtividade | Página da IBÁ citada nas referências |

Faça as suas próprias capturas de tela, no dia em que fechar o texto, para que as datas e os valores das figuras batam com o que você descreve. Toda figura e toda tabela precisa ser citada no texto, ter o título em cima e a fonte embaixo.

## 7 Referências: só cite o que você abriu

O arquivo `apoio/referencias-verificadas.md` e a lista do artigo-modelo trazem referências que foram conferidas na fonte, com endereço ou DOI. Isso garante que elas existem. Não garante que você leu.

Para cada referência que for usar:

1. abra o endereço ou o DOI;
2. leia o resumo e a parte que interessa ao seu trabalho;
3. escreva, com as suas palavras, uma linha: "uso esta fonte para sustentar que...";
4. confira se a frase do seu artigo diz o mesmo que a fonte diz, e não mais.

Referência que você não conseguiu abrir ou não entendeu fica de fora. Um artigo com vinte referências lidas vale mais que um com trinta de enfeite. Se achar uma fonte melhor em português, use.

Atenção ao modelo do colega. Os números de erro citados na seção 5.2 vêm da documentação do repositório dele e não foram publicados. Combine com ele e com o orientador a forma de citar, conforme a pergunta 6 do passo 1.

## 8 Formatação: conferência pela norma

Se a faculdade tiver modelo próprio, siga o modelo. Se não tiver, a referência é a ABNT NBR 6022:2018, que eu conferi no texto da própria norma. As regras de resumo, citação e referências, das normas NBR 6028:2021, NBR 10520:2023 e NBR 6023:2018, vêm de fontes secundárias: confirme com a biblioteca da faculdade.

- **Ordem dos elementos.** Título; título em outro idioma, opcional; autor, com nota de vínculo e contato; resumo; resumo em outro idioma, opcional; datas de submissão e aprovação; introdução; desenvolvimento; considerações finais; referências. Agradecimentos são opcionais e ficam por último.
- **Fonte e espaçamento.** A norma recomenda tamanho 12 e espaçamento simples em todo o artigo, com tamanho menor e uniforme em citações longas, notas, paginação, legendas e fontes de figuras e tabelas. Muitos cursos pedem espaçamento de 1,5: vale a regra do curso.
- **Resumo.** De 100 a 250 palavras, em parágrafo único, seguido das palavras-chave separadas por ponto e vírgula.
- **Seções.** Numeradas, com os títulos dos elementos textuais à sua escolha.
- **Figuras e quadros.** Em cima, o tipo, o número e o título. Embaixo, a fonte, obrigatória mesmo quando a figura é sua. Devem ser citados no texto e ficar perto do trecho que os menciona.
- **Tabelas.** Para dados numéricos, no padrão do IBGE: sem linhas verticais nas laterais, com a fonte embaixo. Conteúdo em texto vai em quadro.
- **Siglas.** Na primeira vez, o nome completo seguido da sigla entre parênteses.
- **Citações.** Desde 2023, o sobrenome dentro dos parênteses vai só com a inicial maiúscula: (Brooke, 1996). Com quatro autores ou mais, pode-se usar o primeiro seguido de *et al.*, sempre do mesmo jeito no texto inteiro.
- **Referências.** Em ordem alfabética, alinhadas à esquerda, em espaço simples, separadas por uma linha em branco. Só entra na lista o que foi citado no texto, e tudo o que foi citado entra na lista.

Para gerar o PDF do seu texto com a mesma formatação do artigo-modelo, se você escrever em markdown nesta pasta:

```
cd apps/web
node ../../docs/artigo/gerar-pdf.mjs ../../docs/artigo/meu-artigo.md
```

## 9 Revisão

Faça em dias diferentes da escrita.

1. **Fatos.** Com o sistema aberto, confira cada afirmação das seções de desenvolvimento e resultados.
2. **Voz alta.** Leia o texto inteiro em voz alta. Frase em que você tropeça precisa ser reescrita.
3. **Promessa e entrega.** Cada objetivo da introdução tem um resultado correspondente? A conclusão responde à pergunta?
4. **Marcas pendentes.** Procure por colchetes e por texto em amarelo. Nenhum pode sobrar.
5. **Tamanho.** Confira o limite de páginas com as figuras no tamanho final.
6. **Orientador.** Envie com antecedência e registre o que ele pediu para mudar.

## 10 Declaração de uso de IA

Siga a regra do curso, levantada no passo 1. Se a regra pedir declaração, ou se não houver regra e o orientador concordar, declare de forma específica: qual ferramenta, em quais partes e para quê. Um exemplo de redação para adaptar ao que de fato ocorreu:

> O autor utilizou um assistente de inteligência artificial como apoio no desenvolvimento do código, na organização da documentação técnica e na elaboração de um texto de referência usado para estudo da estrutura do artigo. A redação deste artigo, a conferência dos dados e as conclusões são de responsabilidade do autor.

Só assine uma declaração que seja verdadeira. Se o seu texto final tiver trechos que não foram escritos por você, a declaração precisa dizer isso, ou os trechos precisam ser reescritos.

Guarde as evidências do seu processo: as anotações do passo 3, o esqueleto do passo 4, os rascunhos de cada seção, o histórico de versões e as gravações da prova dos cinco minutos. Se alguém questionar a autoria, é isso que você mostra.

## 11 Preparação para a banca

Perguntas prováveis. Responda a cada uma por escrito, com as suas palavras, e ensaie em voz alta.

1. Qual é a contribuição do seu trabalho, se os modelos são dos colegas?
2. Por que um contrato de duas rotas, e não uma integração direta com o código de cada modelo?
3. O que acontece no painel quando um modelo falha ou demora?
4. Por que a contagem de árvores não funcionou na imagem gratuita? O que seria preciso para funcionar?
5. Por que o painel mostra a densidade planejada nesse caso, em vez de mostrar erro?
6. A projeção de três meses é uma previsão? Qual é o limite dela?
7. De onde vêm os limiares dos alertas? Quem deveria defini-los?
8. Os dados de demonstração são reais? O que isso limita nas conclusões?
9. Por que o SUS? O que a pontuação diz com tão poucos participantes?
10. Como a IA foi usada no trabalho?
11. O que você faria diferente se começasse hoje?
12. Mostre no sistema, ao vivo, um alerta sendo gerado.

## 12 Cronograma sugerido até a entrega em 1º de dezembro

| Dias | O que fazer |
|---|---|
| 17 e 18/11 | Passo 1, com o orientador. Passo 2, estudo e medições |
| 19/11 | Fim das sessões de avaliação. Passo 3, material e cálculo do SUS |
| 20/11 | Passo 4, esqueleto. Leitura das referências do passo 7 |
| 21 a 24/11 | Passo 5, uma ou duas seções por dia |
| 25/11 | Passos 6 e 8, figuras, tabelas e formatação |
| 26/11 | Passo 9, revisão. Envio ao orientador |
| 27 a 29/11 | Correções do orientador. Passo 10 |
| 30/11 | Passo 11, ensaio. Conferência final e entrega |

## 13 O que só você pode resolver

- Os dados da avaliação de usabilidade e a descrição do que de fato ocorreu.
- O nome da instituição, do orientador e o seu contato, na nota de autor.
- O modelo de artigo e a regra de IA do curso.
- A forma de citar os números do modelo do colega.
- A decisão sobre as figuras: quais telas representam melhor o trabalho.
