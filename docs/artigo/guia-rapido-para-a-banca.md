# Guia rápido: o seu trabalho em linguagem simples

Leia isto antes de qualquer outra coisa. Se você souber dizer com as suas palavras o que está aqui, consegue defender o artigo. Versão de 5 de dezembro de 2026, depois do oitavo ciclo.

## O trabalho em três frases

1. Os colegas fizeram programas que olham uma imagem e devolvem um número bruto: o do Marcelo conta árvores de eucalipto, o do Orlando estima o volume de água de um reservatório.
2. Um número bruto não diz a quem cuida da fazenda se é preciso fazer alguma coisa, nem se o número está certo.
3. O seu trabalho é a plataforma web que recebe esses números, confere se fazem sentido e mostra o que mudou desde o mês passado, para onde vai e o que fazer.

## As quatro ideias que dão nome ao trabalho

- **Contrato de duas operações.** Todo programa fala com a plataforma do mesmo jeito. `GET /health` responde "quem é você?", e `POST /analyze` recebe uma imagem e devolve o resultado, sempre no mesmo formato. O pedaço que traduz cada programa para esse formato é o adaptador.
- **Leitura mensal.** Vale uma leitura por área por mês. O mês é o da data da imagem, e essa data agora é obrigatória no envio.
- **Verificação de plausibilidade.** É o novo nome da antiga "sanidade mensal": a revisão simulada por IA apontou que "sanidade" é tradução ao pé da letra do inglês. Antes de virar indicador, a leitura é conferida:
  - volume acima de 110% da capacidade fica de fora;
  - contagem acima de 120% do plantado também;
  - contagem que sobe mais de 5% de um mês para o outro também, porque árvore não brota sozinha.
- **Tipo de área.** Toda área é um talhão ou um reservatório. O tipo decide qual programa analisa e quais indicadores aparecem.

## A regra nova da queda: "a confirmar"

Uma queda de mais de 5% na contagem pode ser perda de verdade ou uma nuvem que escondeu árvores. Agora a plataforma faz assim:

- No mês da queda, ela mostra um aviso amarelo: "a contagem caiu X% e aguarda confirmação; envie nova imagem ou verifique em campo".
- No mês seguinte, ela decide pela leitura nova:
  - se a leitura nova ficar mais perto do nível de antes, foi a nuvem, e a queda sai da série;
  - se ficar mais perto do nível da queda, a perda é verdadeira, e sai o alerta vermelho.

Antes, uma nuvem dava alerta vermelho na hora e ainda "prendia" a leitura certa do mês seguinte. Resultado novo: nuvem de um mês gerou 0 alertas vermelhos de queda em 80 testes, contra 64 com a regra antiga. Mas, se a nuvem cair na primeira imagem de uma área, não há mês anterior para comparar: em 10 de 80 testes, saiu alerta vermelho de falhas de plantio por dois meses.

## O que mudou depois da revisão simulada por IA (sétimo ciclo)

- **Projeção.** Usa o ritmo dos três últimos meses. Antes era uma reta de todos os meses, que continuava descendo depois da chuva.
- **Recarga.** A conta da chuva agora soma o consumo do intervalo. O erro dessa conta caiu de 60% para 5%.
- **Imagem.** A plataforma não baixa mais imagem da Esri, porque os termos pedem conta paga até para exibir. O mapa de fundo é o OpenStreetMap, com uma imagem CBERS-4A do INPE.
- **Falhas de plantio.** A ação do alerta mudou para "verificar em campo". Segundo a Embrapa, replantio só vale até uns 30 dias depois de plantar.
- **Painel.** A média das falhas agora pondera cada talhão pelo tamanho dele.
- **Critérios.** Os critérios dos experimentos novos foram gravados no Git antes de rodar, no commit `5597ef3`, para ninguém dizer que você escolheu a régua depois de ver o resultado. Os critérios antigos tinham sido escritos depois, e o artigo diz isso.

## O que mudou no oitavo ciclo (5/dez, à noite)

- **Reservatório.** A data e a projeção agora seguem o ritmo das três últimas leituras, mesmo com o consumo configurado. O consumo só entra quando ainda não há duas leituras. Motivo: nas previsões que se cumpriram, o consumo errou mais a data (84 dias contra 33), e o ritmo errou menos a projeção.
- **Autonomia.** Continua na tela, em dias, mas não gera alerta.
- **Reanálise, feita depois da revisão simulada por IA e fora do pré-registro.** Contando as previsões que não se cumpriram, a data erra por meses nos dois cálculos. E o C7, contado como está escrito, não foi atendido.
- **Demonstração.** O Córrego Fundo continua crítico pelo nível (16%) e agora "esvazia em 2,9 meses". Os outros três reservatórios ficaram sem data, porque o volume subiu em novembro.

## Como você provou que funciona, sem testar com pessoas

Você criou imagens e séries de teste em que já se sabe a resposta certa e comparou com o que a plataforma mostrou.

1. **As regras sozinhas (E1).** Você deu à plataforma a contagem certa.
   - Ela avisou toda perda de 5% e de 10% no mês certo, e nenhum alarme falso em 20 meses sem perda.
   - Depois você pôs erro de propósito na contagem. Com erro de 0,5% por mês, quase nenhum alarme falso (0,1%); com 1%, 7,5% de alarme falso.
   - O programa do Marcelo erra só 0,3 ponto de um mês para o outro, porque o erro dele se repete. Por isso a regra funciona com ele.
2. **Com o programa do Marcelo de verdade (E2).** Perdas espalhadas: alerta em todas as de 5% e 10%, nenhum alarme falso. Perda lenta, de 1,5% ao mês: o alerta de queda nunca dispara, porque fica abaixo de 2%, e quem avisa é o indicador de falhas, em julho ou agosto.
3. **Reservatórios num mundo realista (E3).** Doze reservatórios com consumo que muda, evaporação e chuva depois da previsão.
   - A data de esvaziamento pelo consumo errou 84 dias na mediana, e o critério era 30. **Não passou, e o artigo diz isso.** Pelo ritmo das três últimas leituras, errou 33, e por isso a plataforma passou a usar o ritmo.
   - Contando as previsões que não se cumpriram, os dois cálculos erram por meses: a data é só uma indicação.
   - Mas nenhum reservatório crítico apareceu como "em dia".
4. **Erros de propósito (E5).** Contagem dobrada, número negativo, litros no lugar de m³ (quando a capacidade está configurada): todos barrados. Nenhuma perda verdadeira barrada. **Não passou** a nuvem na primeira imagem de uma área: em 10 de 80 testes, ela segurou a leitura certa seguinte e deu alerta vermelho de falhas por dois meses.

## O achado sobre o programa do Orlando

O volume saiu sempre maior que o real: cerca de 1% a mais com pouca água e até 18% com o tanque cheio. A causa está no cálculo dele: a profundidade usa o talude certo, mas o fundo do tanque é calculado como se o talude fosse 1. Com talude 1 o erro some.

**Você já avisou o Orlando.** A correção é no código dele, e não na plataforma. Dois erros pequenos eram seus, do gerador de imagens e do adaptador, e já foram corrigidos.

## Os números que você precisa saber de cor

| O que | Número |
|---|---|
| Tamanho dos adaptadores | 190 linhas (contagem) e 181 (volume) |
| O que mudou na plataforma por programa | 47 e 7 linhas na primeira vez; até 377 contando as correções depois |
| Alerta com a contagem certa | toda perda de 5% e 10% no mês certo; 0 alarmes falsos em 20 meses |
| Erro do Marcelo de um mês para o outro | 0,3 ponto percentual |
| Nuvem de um mês | 0 alertas vermelhos de queda em 80 (antes: 64); na 1ª imagem, 10 de 80 com alerta vermelho de falhas |
| Data de esvaziamento | 84 dias de erro pelo consumo e 33 pelo ritmo (critério: 30) |
| Reservatório crítico mostrado "em dia" | nenhum |
| Critérios | 8 gravados antes; o C1 só confere o código; dos outros 7, 4 atendidos e 3 não (a data e duas vezes a nuvem na 1ª imagem) |
| Testes automáticos | 104 pequenos e 10 que usam o site inteiro |
| Ciclos | 8 |

## Como mostrar funcionando, em três minutos

1. Rode o comando abaixo para deixar os dados iguais aos do artigo.
2. Abra `http://localhost:5174`. A primeira tela já mostra os alertas do Talhão 7.
3. Clique na aba **Reservatórios**. O Córrego Fundo aparece como crítico, pelo nível de 16%.
4. **Verificação:** clique em **Ver área** no Córrego Fundo, abra **Configurações da área** e ponha capacidade de 100 m³. A tela passa a avisar que as leituras não passaram na verificação e por quê. Depois volte a capacidade para 6.000.
5. **Envio:** na tela de uma área, use **Imagem do mês** e preencha a **Data da imagem**; sem a data, o envio não sai.

```
docker compose exec api npm run seed -- --reset --hoje=2026-11-25
```

## Perguntas prováveis, com resposta curta

**1. Qual é a sua contribuição, se os programas são dos colegas?**
A plataforma. Ela recebe o número de qualquer programa pelo mesmo contrato, confere se faz sentido e transforma em indicador, alerta e ação.

**2. Quando você escreveu os critérios?**
Os do sexto ciclo, depois dos experimentos, e o artigo diz isso. Os do sétimo, antes: estão no commit `5597ef3`, feito antes de rodar. A reanálise do oitavo ciclo veio depois de uma revisão simulada por IA, e o artigo diz que ela não estava no pré-registro.

**3. O que é da plataforma e o que é do programa?**
O experimento E1 testa só as regras, com a contagem certa. O E2 testa com o programa real. As regras acertam sozinhas; com o programa, acertam porque o erro dele se repete de um mês para o outro.

**4. Uma nuvem derruba 30% da contagem. O que o gestor vê?**
Um aviso amarelo, "a confirmar". No mês seguinte, se a contagem voltar, a queda some; se não voltar, vira alerta vermelho.

**5. Por que a data de esvaziamento erra tanto?**
Porque a conta não sabe o futuro: o consumo muda, a água evapora e a chuva pode vir. O artigo mostra que a data não passou no critério, e que a situação (em dia, atenção, crítico) é mais confiável que a data.

**5b. Por que a plataforma usa o ritmo, e não o consumo?**
No experimento, nas previsões que se cumpriram, o ritmo das três últimas leituras errou menos a data (33 dias contra 84). Também errou menos a projeção e mostrou como crítico todo reservatório crítico. O consumo não vê a evaporação nem a chuva. O ritmo também tem defeito: contando as previsões que não se cumpriram, os dois erram por meses, e a mediana do ritmo fica até um pouco maior; e, depois de uma chuva, ele não dá data.

**6. Por que o volume do Orlando sai maior?**
Por um cálculo do fundo do tanque no programa dele. O artigo explica onde está e quanto dá, e a correção é do autor, que você já avisou.

**7. De onde vêm os limites?**
- 10% de falhas: Embrapa.
- 50% de nível: COGERH (Ceará).
- 25% de nível: fica na faixa de restrição da ANA.
- Os outros (25% de falhas, 3 e 1 mês): escolha de projeto, e a Tabela VI diz quais não têm fonte.

**8. Você testou com usuários?**
Não. A avaliação mostra que os alertas estão certos, não que as pessoas os entendem. É o trabalho futuro mais urgente, e o protocolo está escrito.

**9. Por que não usar a imagem da Esri?**
Os termos da Esri pedem conta até para exibir. A plataforma recebe a imagem que o usuário envia: drone (cerca de R$ 35 por hectare) ou satélite comercial de 0,5 m (US$ 12 a 40 por km² sob encomenda, pedido mínimo de 25 km²).

**10. Onde está o código?**
No GitHub (github.com/cjdsxx/TCC), na versão `artigo-2026-12-v2`, com o pré-registro, os geradores, a reanálise e os dados brutos de cada tabela.

## Se perguntarem sobre inteligência artificial

Diga o que aconteceu, sem enfeitar e sem esconder. Você usou um assistente de IA para escrever o código e o texto, sob a sua direção. Você definiu o que o sistema faz, acompanhou cada etapa e conferiu os resultados, e todo número do artigo sai de um comando que está no repositório. A declaração está numa seção própria, no fim do artigo. Negar o uso é o único jeito de transformar isso em problema.
