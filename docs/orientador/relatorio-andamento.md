**Painel web de apoio à decisão para o monitoramento rural: visualização integrada dos resultados de análises de imagens**

Curso de Engenharia de Sistemas. Situação em 19 de outubro de 2026. Entrega prevista: 1º de dezembro de 2026.

## 1. O tema em uma frase

Os três colegas do grupo constroem programas que **olham uma imagem e devolvem um número**: quantas árvores há num talhão de eucalipto, quanto do café está maduro, quanta água há num reservatório de irrigação. Este TCC constrói **o painel onde esses números viram informação para o produtor**: no mapa, ao longo do tempo, com explicação, alerta e tendência.

Uma comparação: os colegas fazem os sensores, este TCC faz o painel do carro.

## 2. O problema

Um número solto não ajuda quem decide. "1.480 árvores" não diz se o plantio está bom. "76% maduro" não diz quando colher. "6.500 m³" não diz por quantos dias ainda dá para irrigar.

Além disso, cada colega entrega o resultado de um jeito, e o produtor teria de abrir três ferramentas diferentes.

**Pergunta de pesquisa:** como apresentar, numa única interface, os resultados de análises de imagens feitas por modelos diferentes, de forma que um usuário não técnico entenda a situação de cada área e saiba quando agir?

## 3. O que o sistema faz, do ponto de vista de quem usa

### 3.1 Painel geral: como está a propriedade

![Painel com resumo, alertas e cartões por talhão](img/01-painel.png){width=full}

Ao abrir o sistema, o usuário vê quantas áreas monitora, quais estão com alerta e um cartão por área com o último valor e um minigráfico da evolução. As cores indicam a situação e sempre vêm acompanhadas de texto: "Atenção", "Crítico", "Dentro do esperado".

### 3.2 Uma área no mapa: o número explicado

![Área de café com histórico, projeção e explicação](img/02-cafe-projecao.png){width=full}

O usuário desenha a área no mapa de satélite e pede uma análise. O sistema mostra o histórico em gráfico e transforma o número em informação:

| Análise | Número que o modelo devolve | O que o painel mostra |
|---|---|---|
| Eucalipto | quantidade de árvores | árvores por hectare e percentual de falhas em relação ao plantio planejado |
| Café | percentual de frutos maduros | faixa de maturação e a data prevista para o ponto de colheita |
| Reservatório | volume de água | percentual cheio, dias de autonomia de irrigação e a data prevista para esvaziar |

Cada indicador traz uma frase curta explicando o que o número significa. As referências, como a densidade de plantio planejada, a capacidade do reservatório e o consumo diário, são configuradas pelo próprio usuário em cada área.

**Sobre a previsão.** A data prevista é uma projeção de tendência: uma reta ajustada sobre o histórico da área e prolongada até o alvo. É simples e explicável, e o texto não a apresenta como modelo de previsão.

### 3.3 Reservatório: quanto tempo a água dura

![Área de reservatório com autonomia e projeção de esvaziamento](img/03-reservatorio.png){width=full}

### 3.4 O que o modelo encontrou, sobre o mapa

![Detecções desenhadas sobre a área no mapa](img/04-eucalipto-overlay.png){width=65%}

Quando o modelo devolve as posições do que encontrou, como cada árvore, o painel as desenha sobre a área no mapa. O usuário pode ligar e desligar essa camada.

### 3.5 Histórico de todas as análises

![Lista de análises com filtros](img/05-analises.png){width=full}

## 4. De onde vêm os números

```mermaid title="Hoje os simuladores respondem; amanhã, os modelos dos colegas"
flowchart LR
  U[Usuário no navegador] --> P[Painel<br/>este TCC]
  P -->|imagem da área| E[Eucalipto<br/>modelo do colega]
  P -->|imagem da área| C[Café<br/>modelo do colega]
  P -->|imagem da área| R[Reservatório<br/>modelo do colega]
  E -->|número| P
  C -->|número| P
  R -->|número| P
```

O painel combinou com os colegas um formato único de conversa: o painel envia a imagem e as coordenadas da área, e o modelo devolve o número no mesmo formato para os três casos. O formato está descrito num guia de uma página para os colegas, com exemplo pronto.

**Enquanto os modelos não ficam prontos**, cada tipo de análise é atendido por um simulador que segue exatamente esse formato e devolve números plausíveis. É isso que permite construir e avaliar o painel agora, sem esperar ninguém.

## 5. O que acontece quando cada colega entregar

| Situação | O que muda no painel |
|---|---|
| O colega entrega o modelo no formato combinado | Troca-se o endereço do simulador pelo do modelo numa linha de configuração. Nenhuma tela muda. O painel passa a mostrar números reais. |
| O modelo usa outra imagem, como a do satélite CBERS-4A de 2 m | Sem problema. O painel envia as coordenadas da área e o modelo pode recortar a imagem que preferir. |
| O modelo informa a margem de erro | O painel mostra o valor com a margem, por exemplo "1.480 ± 120 árvores". |
| O colega não entrega até 12 de novembro | Aquele tipo continua com o simulador, e o TCC registra isso como limitação. O painel e a avaliação não dependem disso. |

A precisão de cada modelo, ou seja, se a contagem de árvores está certa, é objeto do TCC de cada colega. Este TCC avalia se o painel comunica bem o que os modelos devolvem.

## 6. Em que fase estamos

| Frente | Situação |
|---|---|
| Painel funcionando | Pronto: mapa, painel geral, gráficos, explicações, alertas, projeção, histórico e configurações por área |
| Simuladores dos três tipos | Prontos. O de eucalipto já analisa a imagem de verdade, de forma simples, só para o painel ter um exemplo real até o modelo do colega chegar. |
| Formato combinado com os colegas | Escrito, com guia e exemplo. Falta apresentar ao grupo. |
| Testes automatizados | 23 testes do servidor e 6 testes que usam o painel no navegador como um usuário faria, todos passando |
| Avaliação com usuários | Material pronto: roteiro de 6 tarefas, questionário SUS em português e termo de consentimento. Sessões previstas para 13 a 19 de novembro. |
| Texto do TCC | Rascunho existente, que será revisado para este enquadramento |

## 7. Como o trabalho será avaliado

A contribuição é a interface, então a avaliação é de usabilidade. De 5 a 8 pessoas usam o painel sozinhas, cumprindo 6 tarefas, por exemplo: "qual área está em situação mais crítica e por quê?" e "quando o café atinge o ponto de colheita?". Mede-se se a pessoa conseguiu, quanto tempo levou e onde errou. No fim ela responde ao questionário SUS, um instrumento padrão de usabilidade, com 10 perguntas e nota de 0 a 100.

## 8. Próximos passos

| Período | Atividade |
|---|---|
| Até 26 de outubro | Apresentar o formato combinado aos colegas. Revisar o texto do TCC para este enquadramento. |
| Até 12 de novembro | Ligar o modelo de cada colega que entregar. Preparar os dados de demonstração das sessões. |
| 13 a 19 de novembro | Sessões de avaliação com usuários. |
| 20 a 26 de novembro | Escrever resultados e conclusão. |
| 27 de novembro a 1º de dezembro | Revisão final, formatação ABNT e slides. |

**Fora do escopo, registrado como trabalho futuro:** modelo de previsão treinado, login de usuários, publicação na internet e aplicativo de celular.

## 9. Perguntas para o orientador

1. O enquadramento como **painel de apoio à decisão**, com avaliação de usabilidade, é adequado para o TCC?
2. Usar **simuladores** para os tipos cujos modelos não forem entregues é aceitável, desde que declarado como limitação?
3. A **data de 12 de novembro** para os colegas entregarem pode ser formalizada com o grupo?
4. É possível incluir **um produtor, agrônomo ou professor da área** entre os participantes da avaliação?
5. O **termo de consentimento** precisa passar por algum comitê, ou basta a sua revisão?
