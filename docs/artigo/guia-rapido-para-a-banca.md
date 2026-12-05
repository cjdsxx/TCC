# Guia rápido: o seu trabalho em linguagem simples

Leia isto antes de qualquer outra coisa. Se você souber dizer com as suas palavras o que está aqui, consegue defender o artigo. Versão de 5 de dezembro de 2026, depois da sexta etapa.

## O trabalho em três frases

1. Os colegas fizeram programas que olham uma imagem e devolvem um número bruto: o do Marcelo conta árvores de eucalipto, o do Orlando estima o volume de água de um reservatório.
2. Um número bruto não diz a quem cuida da fazenda se é preciso fazer alguma coisa, nem se o número está certo.
3. O seu trabalho é a plataforma web que recebe esses números, confere se fazem sentido e mostra o que mudou desde o mês passado, para onde vai e o que fazer.

## As quatro ideias que dão nome ao trabalho

- **Contrato de duas rotas.** Todo programa fala com a plataforma do mesmo jeito: `GET /health` responde "quem é você?" e `POST /analyze` recebe uma imagem e devolve o resultado, sempre no mesmo formato. O pedaço que traduz cada programa para esse formato é o adaptador.
- **Leitura mensal.** Vale uma leitura por área por mês. O mês é o da data da imagem, que a pessoa informa ao enviar.
- **Sanidade mensal.** Antes de virar indicador, a leitura é conferida. Volume acima da capacidade do reservatório, contagem acima do que foi plantado, ou contagem que sobe de um mês para o outro (árvore não brota sozinha) ficam de fora, com o motivo na tela. Queda nunca é barrada, porque é justamente o que o alerta precisa mostrar.
- **Tipo de área.** Toda área é um talhão ou um reservatório. O tipo decide qual programa analisa e quais indicadores aparecem.

## Como você provou que funciona, sem testar com pessoas

Você criou imagens de teste em que já se sabe a resposta certa e passou cada uma pelo programa de verdade do colega, mês a mês, como um usuário faria. Depois comparou o que a plataforma mostrou com a verdade.

1. **Talhão desfalcado.** Cinco talhões de teste, oito meses cada. Em junho, agosto e outubro, um pedaço do talhão perdeu 2%, 5% e 10% das árvores. Resultado: nos 20 meses sem perda, nenhum alerta falso; nas perdas de 5% e 10%, alerta em todos os 10 meses; a perda de 2% fica no limite e só deu alerta uma vez. Em 94% das árvores perdidas, o programa marcou a falha no lugar certo.
2. **Reservatório secando.** Quatro reservatórios de teste; dois só secam, dois recebem chuva em outubro. Resultado: a data em que a água acaba, calculada pelo consumo, errou 22 dias na mediana; a reta de todos os meses errou 262 dias depois da chuva. Por isso a reta é a parte mais fraca da tela.
3. **Erros de propósito.** Você colocou erros nos números reais: contagem dobrada, unidade trocada (litros no lugar de m³), número negativo. A conferência barrou todos eles (a unidade trocada, quando a capacidade do reservatório está configurada) e não barrou nenhuma perda verdadeira.

Dois achados que vale contar na banca:

- O programa de volume deu sempre um volume maior que o real nas imagens de teste (13,8% na mediana). Por isso a data prevista saiu sempre um pouco depois da real, e uma vez a plataforma mostrou "em dia" um reservatório que estava em atenção. A plataforma não corrige o programa: ela só barra o que passa do possível, como as três leituras acima da capacidade.
- O programa de contagem conta um pouco a menos no talhão fechado e um pouco a mais depois que abre clareira. Por isso a perda de 10% apareceu como 7,7%. O alerta saiu no mês certo, mas o tamanho da perda ficou menor.

## Os números que você precisa saber de cor

| O que | Número |
|---|---|
| Tamanho dos dois adaptadores | 190 linhas (contagem) e 181 linhas (volume) |
| O que mudou na plataforma para receber cada programa | 47 linhas no primeiro, 7 no segundo |
| Terceiro programa, de um tipo desconhecido | entrou sem mudar o código, mas ficou sem indicadores |
| Talhões de teste | 0 alertas falsos em 20 meses; alerta em 10 de 10 meses com perda de 5% ou mais; 94% das árvores perdidas marcadas |
| Reservatórios de teste | data pelo consumo: 22 dias de erro; reta depois da chuva: 262 dias |
| Conferência de sanidade | barrou 100% das contagens dobradas e das trocas de unidade (com capacidade); 0 perdas verdadeiras barradas |
| Etapas do trabalho (ciclos) | 6 |
| Testes automáticos | 108 pequenos e 9 que usam o site inteiro no navegador |
| Tempo de uma análise | de 0,7 a 2,0 s na mediana |

## Como mostrar funcionando, em três minutos

1. Abra `http://localhost:5174`. A primeira tela já mostra os alertas do Talhão 7: falhas de plantio e queda de 3% no mês, cada um com a ação recomendada.
2. Clique na aba **Reservatórios**. O Reservatório Córrego Fundo aparece como crítico, com "esvazia em 0,9 mês".
3. Para mostrar a sanidade: clique em **Ver área** no Córrego Fundo, abra **Configurações da área** e ponha uma capacidade bem pequena, como 100 m³. Salve. A tela passa a avisar que as leituras não passaram na conferência e por quê. Depois volte a capacidade para 6.000.
4. Para mostrar o envio de imagem com data: na tela de uma área, use **Imagem do mês** e preencha **Data da imagem**.

Antes e depois de uma apresentação, rode este comando para deixar os dados iguais aos do artigo:

```
docker compose exec api npm run seed -- --reset --hoje=2026-11-25
```

## Dez perguntas prováveis, com resposta curta

**1. Qual é a sua contribuição, se os programas são dos colegas?**
A plataforma. Ela recebe o número bruto de qualquer programa pelo mesmo contrato, confere se faz sentido e transforma em indicador, alerta e ação. Analisar a imagem é o trabalho deles.

**2. Como você sabe que os alertas estão certos?**
Pelos experimentos com imagens de teste, em que a resposta certa é conhecida. Nenhum alarme falso em 20 meses sem perda, alerta em todos os meses com perda de 5% ou mais.

**3. As imagens são de teste. Isso vale para a vida real?**
Mostra o que a plataforma faz com o número que recebe. O que o programa faria numa imagem real é assunto do trabalho de cada colega. O artigo diz isso nas limitações.

**4. Por que um contrato, e não chamar o código de cada um direto?**
Cada programa é de uma pessoa, fica pronto em outra data e foi escrito em outra linguagem. Com o contrato, a plataforma ficou pronta e testada antes. Depois, cada programa entrou com um adaptador de menos de 200 linhas.

**5. O que tem de diferente dos sistemas que já existem?**
Clipper, DLHub e openEO põem programas de terceiros atrás de uma interface comum, mas devolvem o resultado a outro programa. Painéis como o TerraBrasilis mostram dados só do próprio projeto. A plataforma junta as duas coisas e ainda confere o número antes de mostrar.

**6. Por que a projeção erra tanto depois da chuva?**
Porque é uma reta que usa todos os meses, inclusive a seca de antes. Quando o reservatório enche, a reta continua descendo. Calcular pelo consumo deu certo; trocar a reta é o próximo passo.

**7. De onde vêm os limites, como 10% de falhas ou 110% da capacidade?**
São escolhas de projeto. Os da sanidade são folgados de propósito, para não barrar leitura boa. Nenhum especialista calibrou, e o artigo diz isso.

**8. Você testou com usuários?**
Não. A avaliação mostra que os alertas estão certos, não que as pessoas os entendem. O teste com pessoas é o trabalho futuro mais urgente, e o roteiro e o questionário já estão escritos.

**9. A imagem de satélite serve?**
Para a demonstração. Ela não tem data, não é nítida o bastante para contar árvores e os termos da Esri pedem assinatura. Por isso a leitura mensal de verdade depende de a pessoa enviar a imagem com a data.

**10. Onde está o código?**
O artigo não traz o endereço do código. Se a banca quiser ver, mostre no seu computador: a plataforma rodando e os roteiros, em `docs/artigo/apoio`, que geram cada número.

## Se perguntarem sobre inteligência artificial

Diga o que aconteceu, sem enfeitar e sem esconder: você usou um assistente de IA para escrever o código e o texto, sob a sua direção. Você definiu o que o sistema faz, acompanhou cada etapa e conferiu os resultados, e todo número do artigo sai de um roteiro que você pode rodar. Negar o uso é o único jeito de transformar isso em problema.
