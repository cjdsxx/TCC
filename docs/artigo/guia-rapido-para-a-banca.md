# Guia rápido: o seu trabalho em linguagem simples

Leia isto antes de qualquer outra coisa. São duas páginas. Se você souber dizer com as suas palavras o que está aqui, consegue defender o artigo.

## O trabalho em três frases

1. Os colegas fizeram programas que olham uma imagem de satélite e devolvem um número: o do Marcelo conta árvores de eucalipto, o do Gabriel estima o volume de água de um reservatório.
2. Um número sozinho não diz a quem cuida da fazenda se é preciso fazer alguma coisa.
3. O seu trabalho é o site que recebe esses números e mostra o que mudou desde o mês passado, para onde vai e o que fazer: o Talhão Vista.

## As três ideias que dão nome ao trabalho

- **Contrato de duas rotas.** Todo programa de análise fala com o site do mesmo jeito, por dois endereços: um responde "quem é você?" e o outro recebe uma imagem e devolve o resultado, sempre no mesmo formato. O pedaço que traduz cada programa para esse formato se chama adaptador.
- **Tipo de área.** Toda área cadastrada é um talhão ou um reservatório. O tipo decide qual programa analisa a área e quais indicadores aparecem.
- **Leitura mensal.** Vale uma leitura por área por mês: a última análise concluída. Dela saem a comparação com o mês anterior, a projeção de três meses e os alertas.

## Os números que você precisa saber de cor

| O que | Número |
|---|---|
| Tamanho dos dois adaptadores | 190 linhas (contagem) e 181 linhas (volume) |
| O que mudou no site para receber cada programa | 47 linhas no primeiro, 7 no segundo |
| Terceiro programa, de um tipo que o site não conhecia | entrou sem mudar o código do site, mas ficou sem indicadores |
| Indicadores | 10; 5 deles têm limite de atenção e de crítico |
| Áreas de demonstração | 6 (2 talhões, 4 reservatórios), que geram 5 alertas |
| Testes automáticos | 76 pequenos e 8 que usam o site inteiro no navegador |
| Tempo de uma análise | 1,3 s no talhão e 0,7 s no reservatório |
| Tempo para fazer cada tarefa na tela, pelo modelo de usuário | de 0 a 18 s |

## Como mostrar funcionando, em três minutos

1. Abra `http://localhost:5174`. A primeira tela já mostra os alertas do Talhão 7: falhas de plantio e queda de 3% no mês, cada um com a ação recomendada.
2. Clique na aba **Reservatórios**. O Reservatório Córrego Fundo aparece como crítico, com "esvazia em menos de 1 mês".
3. Clique em **Ver área** na linha do **Reservatório Sede** e depois em **Nova leitura**. Em cerca de um segundo aparece o volume medido. Esse é o único reservatório de demonstração desenhado sobre um reservatório que existe de verdade.
4. Clique em **Análises**, no menu, e abra a análise que acabou de rodar. A imagem mostra a água marcada em azul, o volume, de onde veio o número e um aviso.

Antes de uma apresentação, rode este comando para deixar os dados como estavam:

```
docker compose exec api npm run seed -- --reset
```

## Dez perguntas prováveis, com resposta curta

**1. Qual é a sua contribuição, se os programas são dos colegas?**
O site. Ele recebe o resultado de qualquer programa pelo mesmo contrato e transforma em indicador, alerta e ação. Analisar a imagem é o trabalho deles.

**2. Por que um contrato, e não chamar o código de cada um direto?**
Cada programa é de uma pessoa, fica pronto em outra data e foi escrito em outra linguagem. Com o contrato, o site ficou pronto e testado antes, com simuladores no lugar dos programas. Depois, cada programa entrou com um adaptador de menos de 200 linhas.

**3. O site recebe mesmo qualquer programa?**
Até o histórico, sim, desde que o programa siga o contrato e não precise de dados além da imagem. Testei com um terceiro adaptador. Para ter indicadores e alertas, o programa precisa de um tipo de área, e hoje existem dois.

**4. Os dados são reais?**
As séries das seis áreas são geradas, para mostrar os cálculos. Reais são duas leituras: uma num reservatório que existe, que deu 28.416 m³, e uma num talhão, que não conseguiu contar.

**5. Por que a contagem não funcionou na imagem de satélite?**
O programa do Marcelo precisa de imagem mais nítida, com pixel de 0,5 m ou menos. A imagem gratuita tem 0,57 m. Nesse caso o adaptador devolve a densidade planejada vezes a área e avisa que o número não é uma contagem.

**6. O volume do reservatório está certo?**
É a conta do programa do Gabriel com uma profundidade de 3,5 m, que ninguém mediu em campo. O número serve para mostrar que o caminho funciona. A precisão é assunto do trabalho dele.

**7. De onde vêm os limites dos alertas, como 10% e 25% de falhas?**
São escolhas de projeto. Nenhum especialista calibrou, e o artigo diz isso nas limitações.

**8. Você testou com usuários?**
Não. Usei um modelo de usuário, o Keystroke-Level Model, que prevê o tempo de fazer cada tarefa a partir dos cliques e das teclas. Deu zero ou um clique para ver o que exige ação e até 18 s nas outras tarefas. Ele vale para quem já conhece a tela. O teste com pessoas ficou como trabalho futuro.

**9. O que não funciona?**
Três coisas, todas escritas no artigo. Enviar uma imagem própria termina recusado, porque a imagem chega sem tamanho de pixel e sem contorno. O resumo trata a densidade planejada como se fosse contagem. E três dos quatro reservatórios de demonstração estão desenhados sobre terra.

**10. O que você faria em seguida?**
Corrigir o envio de imagem, descrever no contrato os dados que cada programa pede, testar com pessoas e criar um terceiro tipo de área.

## Como refazer uma conta do modelo de usuário, se pedirem

Cada clique num botão vale 2,65 s: 1,35 s para pensar, 1,10 s para levar o mouse até o botão e 0,20 s para apertar. Pedir uma leitura de um talhão são dois cliques, mais 1,7 s de espera pelo sistema: 2 × 2,65 + 1,7 = 7,0 s. É a terceira linha da Tabela X.

## Se perguntarem sobre inteligência artificial

Diga o que aconteceu, sem enfeitar e sem esconder: você usou um assistente de IA para escrever o código e o texto, sob a sua direção. Você definiu o que o sistema faz, acompanhou cada etapa e conferiu os resultados, e todo número do artigo sai de um comando que está no repositório. Negar o uso é o único jeito de transformar isso em problema.
