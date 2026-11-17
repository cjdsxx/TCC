# Roteiro para escrever o seu artigo a partir do artigo-modelo

Este roteiro acompanha o arquivo `artigo.pdf` desta pasta, gerado de `artigo.tex` e `referencias.bib`. Ele está no modelo do IEEE, em duas colunas, o mesmo do artigo do colega do eucalipto. O artigo-modelo mostra o tamanho, a estrutura e o nível de detalhe esperados. O seu artigo é outro texto: aquele que você escreve, com as suas frases, depois de entender cada parte do sistema e de conferir cada número.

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
2. O limite é de 10 ou de 12 páginas? As referências contam? O artigo-modelo tem 8 páginas em duas colunas.
3. O curso aceita o modelo do IEEE, em duas colunas e com citações numeradas, que é o do artigo-modelo e o do artigo do colega do eucalipto? Ou exige a ABNT? Se exigir, a estrutura do seu texto não muda: mudam a diagramação e o estilo de citação. A versão anterior do artigo-modelo, no formato da ABNT, está em `apoio/artigo-abnt-2026-11-17.pdf`.
4. Qual é a regra do curso sobre o uso de IA? Onde e como se declara?
5. O artigo do colega do eucalipto, do mesmo grupo, declara o uso de IA nos agradecimentos. O orientador quer o mesmo padrão nos dois trabalhos?
6. Posso citar os números do modelo do colega, que ainda não foram publicados? Como?

Anote as respostas com a data. Elas entram no seu histórico.

## 2 Estude o artigo-modelo até não precisar dele

Reserve duas sessões só para isto. Não escreva nada do artigo ainda.

**Primeira leitura.** Leia o artigo-modelo inteiro, de uma vez, sem anotar.

**Segunda leitura, com o sistema aberto.** Suba o sistema e confira no painel cada afirmação das seções IV e V.

```
docker compose up -d
```

O painel abre em `http://localhost:5174`. Para cada figura do artigo, ache a tela correspondente. Para cada linha da Tabela II, ache o indicador no painel e mude uma configuração da área para ver o alerta aparecer e sumir.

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

Os três primeiros comandos dão o número de testes. O quarto dá a Tabela III. O quinto limpa as análises que a medição criou. O sexto dá os números da seção V-B.

**Leia cinco arquivos do código.** Você não precisa decorar, precisa saber o que cada um faz.

| Arquivo | O que procurar |
|---|---|
| `contracts/adapter.openapi.yaml` | As duas rotas e os campos do resultado |
| `apps/api/src/insights.ts` | Os limiares da Tabela II e as frases dos alertas |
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

- As seções III e V-D do artigo-modelo descrevem a avaliação como está no protocolo. Escreva o que de fato aconteceu: quantas pessoas, quem eram, quais tarefas, o que saiu diferente do planejado.
- Os campos em vermelho no artigo-modelo, marcados com [PENDENTE] ou [?], estão vazios porque eu não tenho os seus dados. Nunca preencha uma tabela com número que não foi medido. Se a avaliação não acontecer, o artigo precisa dizer isso.

## 4 Monte o esqueleto de memória

Com o artigo-modelo fechado, escreva o seu esqueleto: uma frase por parágrafo, dizendo o que aquele parágrafo precisa informar. Use o mapa abaixo como lista de conferência depois, não como ponto de partida. Ele descreve a função de cada parte, não as palavras.

| Seção | O que cada parte precisa responder |
|---|---|
| Introdução | Qual é o contexto? Quais são os dois problemas? Qual é a pergunta? Qual é o objetivo? O que o trabalho não avalia? |
| Fundamentação | O que a resolução da imagem permite contar? O que a literatura diz sobre painéis de apoio à decisão? Por que integrar por contrato? Como se mede usabilidade? |
| Método | Por que essa abordagem de pesquisa? Quais foram os ciclos? Como cada objetivo foi avaliado? |
| Desenvolvimento | Quais são as partes do sistema? O que o contrato exige? O que o painel calcula todo mês? Como a chuva entra? Como é a tela? Como o modelo do colega foi ligado? |
| Resultados | Os testes passam? O que a integração mostrou? Quanto tempo leva uma análise? O que os participantes conseguiram fazer? O que o trabalho não cobre? |
| Conclusão | A pergunta foi respondida? Qual foi o achado? O que vem depois? |

Compare o seu esqueleto com o artigo-modelo. Se faltou um assunto, acrescente uma frase sua. Se você incluiu algo que o modelo não tem, ótimo: provavelmente veio do passo 3.

## 5 Escreva seção por seção, com o modelo fechado

**Regras do método.**

- Uma seção por sessão de escrita. Antes de começar, releia só o seu esqueleto e as suas anotações.
- O artigo-modelo fica fechado enquanto você escreve. Se precisar de um fato, procure no sistema ou nas suas anotações.
- Diga a frase em voz alta, como explicaria a um colega, e escreva o que disse. Depois ajuste para a linguagem formal.
- Escreva no seu arquivo `meu-artigo.tex`, criado como explica o passo 8, e faça um commit ao fim de cada sessão. No Overleaf, o histórico de versões cumpre o mesmo papel.
- Não cole trechos do artigo-modelo para editar depois. Texto colado continua sendo texto de outra origem.

**Ordem sugerida.** Comece pelo que você conhece melhor e deixe por último o que resume o resto.

1. **Desenvolvimento.** É o que você construiu. Descreva o sistema como ele está hoje. Erro comum: listar tecnologias em vez de explicar decisões. Para cada decisão, diga o que foi escolhido e o que se perdeu com a escolha.
2. **Método.** Conte os ciclos na ordem em que aconteceram, com as datas das reuniões. Erro comum: descrever um método ideal em vez do que foi feito.
3. **Resultados.** Um resultado por subseção: o número, como foi medido e o que ele significa. Erro comum: repetir a tabela em prosa. Diga só o que o leitor deve concluir dela.
4. **Fundamentação.** Só depois de ler as fontes, no passo 7. Cada parágrafo liga uma fonte a uma escolha do seu projeto. Erro comum: resumir autores sem dizer para que servem no trabalho.
5. **Introdução.** Agora você sabe o que o artigo entrega, então consegue prometer exatamente isso.
6. **Conclusão.** Responda à pergunta da introdução. Não traga informação nova.
7. **Resumo e abstract.** Por último, em um parágrafo de até 250 palavras: problema, o que foi feito, como foi avaliado, resultado principal.

**Depois de cada seção, e só depois,** abra o artigo-modelo e compare os fatos: números, nomes, ordem dos passos. Corrija fato errado. Não troque a sua frase pela do modelo.

## 6 Números, figuras e tabelas

Cada número do seu artigo precisa ter origem que você saiba mostrar. Preencha esta tabela para o seu texto.

| Número no artigo | De onde vem |
|---|---|
| Quantidade de testes | Saída dos comandos de teste do passo 2 |
| Latências da Tabela III | Saída do comando de medição e o arquivo gerado em `apps/api/bench/` |
| Árvores contadas no plantio simulado | Saída do teste do adaptador |
| Resolução da imagem e confiança do modelo | Avisos mostrados no detalhe de uma análise de talhão |
| Árvores, madeira e falhas das figuras | Painel com os dados de demonstração |
| Pontuação SUS e desempenho por tarefa | Saída do cálculo do passo 3 |
| Área de eucalipto e produtividade | Página da IBÁ citada nas referências |

Faça as suas próprias capturas de tela, no dia em que fechar o texto, para que as datas e os valores das figuras batam com o que você descreve. Toda figura e toda tabela precisa ser citada no texto. No modelo do IEEE, a legenda da figura fica embaixo e o título da tabela fica em cima. As capturas vão em `img/`, em PNG, com o mesmo nome das atuais ou com o nome novo trocado no `\includegraphics`.

## 7 Referências: só cite o que você abriu

O arquivo `referencias.bib`, que gera a lista do artigo-modelo, e o `apoio/referencias-verificadas.md` trazem referências que foram conferidas na fonte, com endereço ou DOI. Isso garante que elas existem. Não garante que você leu.

Para cada referência que for usar:

1. abra o endereço ou o DOI;
2. leia o resumo e a parte que interessa ao seu trabalho;
3. escreva, com as suas palavras, uma linha: "uso esta fonte para sustentar que...";
4. confira se a frase do seu artigo diz o mesmo que a fonte diz, e não mais.

Referência que você não conseguiu abrir ou não entendeu fica de fora. Um artigo com vinte referências lidas vale mais que um com trinta de enfeite. Se achar uma fonte melhor em português, use.

Atenção ao modelo do colega. Os números de erro citados na seção V-B vêm da documentação do repositório dele e não foram publicados. Combine com ele e com o orientador a forma de citar, conforme a pergunta 6 do passo 1.

## 8 Formatação: o modelo do IEEE

O artigo-modelo usa a classe IEEEtran do LaTeX, no modo de conferência: papel A4, duas colunas, seções em algarismos romanos e citações numeradas entre colchetes. É o mesmo modelo do artigo do colega do eucalipto. A classe cuida de quase toda a diagramação, e você cuida do conteúdo. Se o curso exigir outra norma, vale a do curso, conforme o passo 1.

**Crie o seu arquivo.** Copie `artigo.tex` para `meu-artigo.tex`. Mantenha o preâmbulo, que vai até `\maketitle`, os títulos das seções e os moldes das tabelas e das figuras. Apague o texto corrido de cada seção e escreva o seu, pelo método do passo 5. As referências continuam em `referencias.bib`.

**Gere o PDF.** Há dois caminhos.

- No Overleaf, sem instalar nada: envie a pasta `docs/artigo` compactada, escolha o compilador pdfLaTeX e o seu arquivo como documento principal.
- Nesta máquina, com o Docker ligado e o PDF fechado no leitor:

```
cd docs/artigo
sh compilar.sh meu-artigo.tex
```

Na primeira vez o comando monta o compilador, o que leva alguns minutos. Se houver erro, ele mostra a linha do `.tex` em que parou.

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
| Anotação que não sai no PDF | Tudo o que vem depois de `%` na linha |

**Conferência antes de entregar.**

- **Título e autores.** Título específico e curto, sem fórmulas. Bloco de autores com nome, curso, instituição, cidade e e-mail. Confirme com o orientador se ele entra como segundo autor, como está no modelo.
- **Resumo e abstract.** Um parágrafo de até 250 palavras, que se entenda sozinho: sem citações, sem fórmulas, sem notas e sem siglas. Depois dele, as palavras-chave, separadas por vírgula. O abstract em inglês diz o mesmo que o resumo.
- **Seções.** A classe numera sozinha: I, II, III para as seções e A, B, C para as subseções. Agradecimentos e referências não levam número.
- **Citações.** O número entra na frase, como em "Brooke [17] propõe", ou fecha a afirmação, antes do ponto. A lista sai na ordem em que as fontes aparecem no texto.
- **Referências.** Só entra na lista o que foi citado. Para acrescentar uma fonte, copie em `referencias.bib` uma entrada do mesmo tipo e troque os campos. Nome próprio ou sigla no título vai entre chaves, como em `{SUS}`, para não virar minúscula. Página da web leva a data de acesso.
- **Figuras.** Legenda embaixo, escrita como frase. A tela inteira do sistema ocupa as duas colunas, com o ambiente `figure*`. Confira, no PDF em tamanho real, se o texto dentro da figura dá para ler.
- **Tabelas.** Título em cima. Sem linhas verticais. Tabela larga usa `table*`. Nota de tabela fica logo abaixo dela, em letra menor.
- **Números.** Vírgula decimal e ponto de milhar, como em 1.168 e 0,57. Unidade separada do número por espaço.
- **Siglas.** Na primeira vez no corpo do texto, o nome completo seguido da sigla entre parênteses.
- **Agradecimentos.** Ficam antes das referências. A declaração de uso de IA fica neles, conforme o passo 10.
- **Avisos do compilador.** O comando não pode mostrar `undefined` nem `Overfull`. O primeiro indica citação ou referência cruzada sem destino. O segundo, texto ou figura que passou da margem.

As regras do resumo e da declaração de IA foram conferidas nas páginas do IEEE para autores, em 17/11/2026. O restante vem do próprio modelo IEEEtran.

## 9 Revisão

Faça em dias diferentes da escrita.

1. **Fatos.** Com o sistema aberto, confira cada afirmação das seções de desenvolvimento e resultados.
2. **Voz alta.** Leia o texto inteiro em voz alta. Frase em que você tropeça precisa ser reescrita.
3. **Promessa e entrega.** Cada objetivo da introdução tem um resultado correspondente? A conclusão responde à pergunta?
4. **Marcas pendentes.** Procure no PDF por texto em vermelho e em azul, e no `.tex` por `\pendente`, `\preencher` e `\vazio`. Nenhum pode sobrar.
5. **Tamanho.** Confira o limite de páginas com as figuras no tamanho final.
6. **Orientador.** Envie com antecedência e registre o que ele pediu para mudar.

## 10 Declaração de uso de IA

Siga a regra do curso, levantada no passo 1. O modelo do IEEE tem regra própria: o uso de conteúdo gerado por IA é declarado nos agradecimentos, com o nome do sistema, as seções em que foi usado e uma explicação breve do grau de uso. O artigo do colega do eucalipto segue essa regra, e o artigo-modelo também.

O parágrafo que está nos agradecimentos do artigo-modelo diz o que vale para aquela versão: o assistente escreveu grande parte do código sob a sua direção, buscou as referências e executou as medições. Na sua versão, ajuste cada frase ao que de fato ocorreu.

- Complete as versões do modelo e o período de uso. Estão nas linhas `Co-Authored-By` do histórico do repositório, que o comando `git log` mostra.
- Mantenha a frase sobre as referências só se você tiver lido cada uma, como pede o passo 7.
- Diga como o texto foi escrito. Se você o redigiu pelo método deste roteiro, uma redação possível é: "O texto deste artigo foi redigido pelo autor, que usou como material de estudo um texto de referência elaborado com o assistente."

Só assine uma declaração que seja verdadeira, e não diga menos do que aconteceu. Se o seu texto final tiver trechos que não foram escritos por você, a declaração precisa identificar a seção, ou os trechos precisam ser reescritos.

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
- O nome da instituição, do orientador e o seu contato, no bloco de autores.
- O modelo de artigo e a regra de IA do curso.
- A forma de citar os números do modelo do colega.
- A decisão sobre as figuras: quais telas representam melhor o trabalho.
