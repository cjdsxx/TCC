# Guia rápido: o seu trabalho em linguagem simples

Leia isto antes de qualquer outra coisa. São três páginas. Se você souber dizer com as suas palavras o que está aqui, consegue defender o artigo. Versão de 4 de dezembro de 2026, depois das correções.

## O trabalho em três frases

1. Os colegas fizeram programas que olham uma imagem de satélite e devolvem um número: o do Marcelo conta árvores de eucalipto, o do Gabriel estima o volume de água de um reservatório.
2. Um número sozinho não diz a quem cuida da fazenda se é preciso fazer alguma coisa.
3. O seu trabalho é o site que recebe esses números e mostra o que mudou desde o mês passado, para onde vai e o que fazer: o Talhão Vista.

## As três ideias que dão nome ao trabalho

- **Contrato de duas rotas.** Todo programa de análise fala com o site do mesmo jeito, por dois endereços: `GET /health` responde "quem é você?" e `POST /analyze` recebe uma imagem e devolve o resultado, sempre no mesmo formato. O pedaço que traduz cada programa para esse formato se chama adaptador.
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
| Etapas do trabalho (ciclos) | 5; a quinta corrigiu os 6 defeitos que tinham ficado em aberto |
| Testes automáticos | 89 pequenos e 9 que usam o site inteiro no navegador |
| Tempo de uma análise | de 0,7 a 2,0 s na mediana, conforme o tipo de área e o dia |
| Tempo para fazer cada tarefa na tela, pelo modelo de usuário | de 0 a 18 s |
| Contagem pela imagem enviada (imagem de teste) | 2.233 árvores contadas, para 2.280 de verdade |

## O que mudou na quinta etapa

Seis defeitos tinham ficado em aberto na avaliação, e todos foram corrigidos:

1. **Enviar imagem.** Antes, a imagem que a pessoa enviava era sempre recusada. Agora ela funciona, desde que venha recortada no retângulo da área.
2. **Referência.** Quando o programa do Marcelo não consegue contar, o adaptador devolve a densidade planejada vezes a área. Antes, o site mostrava isso como "Árvores contadas". Agora mostra "Referência (não é medida)" e deixa o número fora da leitura mensal.
3. **Projeção.** Um mês sem leitura agora fica como um buraco na reta, em vez de ser ignorado.
4. **Autonomia e meses até esvaziar.** Os dois usam o mesmo limite, e não divergem mais.
5. **Contrato.** A descrição passou a listar os dados que o site envia a cada programa.
6. **Aviso.** O formulário de desenho avisa que o contorno do reservatório deve seguir a borda.

## Como mostrar funcionando, em três minutos

1. Abra `http://localhost:5174`. A primeira tela já mostra os alertas do Talhão 7: falhas de plantio e queda de 3% no mês, cada um com a ação recomendada.
2. Clique na aba **Reservatórios**. O Reservatório Córrego Fundo aparece como crítico, com "esvazia em 0,9 mês".
3. Clique em **Ver área** na linha do **Reservatório Sede** e depois em **Nova leitura**. Em poucos segundos aparece o volume medido. Esse é o único reservatório de demonstração desenhado sobre um reservatório que existe de verdade.
4. Clique em **Análises**, no menu, e abra a análise que acabou de rodar. A imagem mostra a água marcada em azul, o volume, de onde veio o número e um aviso.
5. Se quiser mostrar a referência: volte ao **Painel**, abra o **Talhão 12** e clique em **Nova leitura**. A tela avisa que a análise devolveu uma referência, que não é medida.

Antes e depois de uma apresentação, rode este comando para deixar os dados iguais aos do artigo:

```
docker compose exec api npm run seed -- --reset --hoje=2026-11-25
```

## Onze perguntas prováveis, com resposta curta

**1. Qual é a sua contribuição, se os programas são dos colegas?**
O site. Ele recebe o resultado de qualquer programa pelo mesmo contrato e transforma em indicador, alerta e ação. Analisar a imagem é o trabalho deles.

**2. Por que um contrato, e não chamar o código de cada um direto?**
Cada programa é de uma pessoa, fica pronto em outra data e foi escrito em outra linguagem. Com o contrato, o site ficou pronto e testado antes, com simuladores no lugar dos programas. Depois, cada programa entrou com um adaptador de menos de 200 linhas.

**3. O que o seu trabalho tem de diferente dos sistemas que já existem?**
Sistemas como o Clipper, o DLHub e o openEO também põem programas de terceiros atrás de uma interface comum, mas devolvem o resultado a outro programa. Painéis como o TerraBrasilis mostram dados a quem não é técnico, mas só os do próprio projeto. O Talhão Vista junta as duas coisas e, em troca, faz uma operação só. Está na Tabela I do artigo.

**4. O site recebe mesmo qualquer programa?**
Até o histórico, sim, desde que o programa siga o contrato e não precise de dados além da imagem. Testei com um terceiro adaptador. Para ter indicadores e alertas, o programa precisa de um tipo de área, e hoje existem dois.

**5. Os dados são reais?**
As séries das seis áreas são geradas, para mostrar os cálculos. Reais são duas leituras: uma num reservatório que existe, que deu 28.416 m³, e uma num talhão, que não conseguiu contar. A contagem que chegou ao indicador de falhas veio de uma imagem de teste, enviada pelo caminho do usuário.

**6. Por que a contagem não funcionou na imagem de satélite?**
O programa do Marcelo precisa de imagem mais nítida, com pixel de 0,5 m ou menos. A imagem gratuita tem 0,57 m, e o serviço não tem imagem mais nítida para essa região. Nesse caso o adaptador devolve uma referência, e o site a mostra como referência, fora dos indicadores.

**7. O volume do reservatório está certo?**
É a conta do programa do Gabriel com uma profundidade de 3,5 m, que ninguém mediu em campo. O número serve para mostrar que o caminho funciona. A precisão é assunto do trabalho dele.

**8. De onde vêm os limites dos alertas, como 10% e 25% de falhas?**
São escolhas de projeto. Nenhum especialista calibrou, e o artigo diz isso nas limitações.

**9. Você testou com usuários?**
Não. Usei um modelo de usuário, o Keystroke-Level Model, que prevê o tempo de fazer cada tarefa a partir dos cliques e das teclas. Deu zero ou um clique para ver o que exige ação e até 18 s nas outras tarefas. Ele vale para quem já conhece a tela e tem margem de erro de 21%. O teste com pessoas ficou como trabalho futuro, com o roteiro das mesmas oito tarefas já escrito.

**10. O que ainda não funciona bem?**
Quatro coisas, todas escritas no artigo. A imagem enviada precisa vir recortada no retângulo da área. A imagem gratuita não tem data e não deixa contar árvores. Três dos quatro reservatórios de demonstração estão desenhados sobre terra. E a projeção, que é uma reta, foi contra o último mês em cinco das seis áreas.

**11. O que você faria em seguida?**
Testar com pessoas, de preferência com quem cuida de uma fazenda. Depois, aceitar imagem que já traga a própria posição no mapa, achar uma fonte de imagem com data e mais nítida, e criar um terceiro tipo de área.

## Como refazer uma conta do modelo de usuário, se pedirem

Cada clique num botão vale 2,65 s: 1,35 s para pensar, 1,10 s para levar o mouse até o botão e 0,20 s para apertar. Pedir uma leitura de um talhão são dois cliques, mais 1,7 s de espera pelo sistema: 2 × 2,65 + 1,7 = 7,0 s. É a terceira linha da Tabela XI.

Duas linhas têm uma regra a mais: escolher uma opção numa lista e escolher o arquivo não levam o 1,35 s de pensar, porque fazem parte do comando anterior. A opção vale 1,30 s (apontar e apertar) e o arquivo, 1,50 s (apontar e apertar duas vezes). Achar a análise mais antiga dá 2,65 + 2,65 + 1,30 = 6,6 s.

## Se perguntarem sobre inteligência artificial

Diga o que aconteceu, sem enfeitar e sem esconder: você usou um assistente de IA para escrever o código e o texto, sob a sua direção. Você definiu o que o sistema faz, acompanhou cada etapa e conferiu os resultados, e todo número do artigo sai de um comando que está no repositório. Negar o uso é o único jeito de transformar isso em problema.
