# Questionário pós-sessão: SUS e perguntas complementares

Participante: ________ (código, ex.: P01)  Data: ___/___/2026

## Instruções para o participante

Você acabou de usar o sistema Talhão Vista. Abaixo há 10 afirmações sobre a sua experiência. Para cada uma, marque o número que melhor representa o quanto você concorda, de 1 (discordo totalmente) a 5 (concordo totalmente). Não há resposta certa ou errada: estamos avaliando o sistema, não você. Responda com a primeira impressão, sem pensar muito tempo em cada item. Se não souber responder a algum item, marque o ponto central (3). Não deixe item em branco.

## Escala de Usabilidade de Sistema, versão brasileira

Itens conforme a adaptação transcultural de Lourenço, Carmona e Lopes (2022), que traduziram e validaram o instrumento original de Brooke (1996) para o português do Brasil.

| # | Afirmação | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| 1 | Eu acho que gostaria de usar esse sistema frequentemente. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 2 | Eu achei esse sistema desnecessariamente complexo. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 3 | Eu achei esse sistema fácil de usar. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 4 | Eu achei que precisaria de ajuda de uma pessoa técnica para ser capaz de usar esse sistema. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 5 | Eu achei que as várias funções desse sistema foram bem integradas. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 6 | Eu acho que o sistema apresenta muita inconsistência. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 7 | Eu imagino que a maioria das pessoas pode aprender a usar esse sistema rapidamente. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 8 | Eu achei esse sistema muito pesado para usar. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 9 | Eu me senti muito seguro usando o sistema. | ☐ | ☐ | ☐ | ☐ | ☐ |
| 10 | Eu precisei aprender muitas coisas antes que pudesse utilizar esse sistema. | ☐ | ☐ | ☐ | ☐ | ☐ |

1 = discordo totalmente, 5 = concordo totalmente.

Nota para o autor: o texto dos itens foi transcrito da Tabela 1 do artigo (versão disponível em texto integral na Redalyc e no acervo do Distant Reader). Confira contra o PDF em português no site da revista antes de imprimir, pois a tabela aparece como imagem em algumas cópias.

## Perguntas abertas

Responda em uma ou duas frases.

1. O que mais ajudou você a realizar as tarefas?

   ______________________________________________________________

2. O que mais atrapalhou ou confundiu?

   ______________________________________________________________

3. O que faltou no sistema para você usá-lo de verdade numa propriedade?

   ______________________________________________________________

## Perfil

1. Curso ou ocupação: ______________________________________

2. Familiaridade com mapas digitais (Google Maps, GPS de celular, QGIS etc.):
   ☐ Nunca uso  ☐ Uso de vez em quando  ☐ Uso toda semana  ☐ Uso profissionalmente

3. Familiaridade com agricultura ou silvicultura:
   ☐ Nenhuma  ☐ Família ou conhecidos produzem  ☐ Já trabalhei ou estudei na área  ☐ Trabalho na área hoje

---

<div style="page-break-before: always"></div>

## Para o pesquisador: cálculo da pontuação

Procedimento de Brooke (1996):

1. Itens ímpares (1, 3, 5, 7, 9), formulados positivamente: contribuição = resposta − 1.
2. Itens pares (2, 4, 6, 8, 10), formulados negativamente: contribuição = 5 − resposta.
3. Cada contribuição fica entre 0 e 4. Soma-se as dez (0 a 40) e multiplica-se por 2,5.

O resultado é uma pontuação de 0 a 100 por participante. A pontuação do sistema é a média das pontuações individuais. Brooke avisa que o número não é percentual nem é interpretável item a item: o SUS é unidimensional e só a pontuação total tem significado.

Exemplo: respostas 4, 2, 4, 1, 4, 2, 5, 2, 4, 2 dão contribuições 3, 3, 3, 4, 3, 3, 4, 3, 3, 3 = 32, logo SUS = 80.

O script `calcular_sus.py` faz essa conta para o CSV `sus-respostas.csv`.

## Interpretação

O SUS não tem corte oficial. As faixas abaixo vêm de bases empíricas com milhares de respostas e servem de referência comparativa.

**Média de referência.** Sauro (2011) compilou cerca de 500 estudos e encontrou média 68, que corresponde ao percentil 50. Pontuação acima de 68 está acima da média da base; abaixo, abaixo da média.

**Faixas de aceitabilidade** (Bangor, Kortum e Miller, 2008, com base em quase dez anos de dados):

| Pontuação | Faixa |
|---|---|
| abaixo de 50 | Não aceitável |
| 50 a 70 | Marginal (os autores subdividem em marginal baixa e marginal alta) |
| acima de 70 | Aceitável |

**Escala de adjetivos** (Bangor, Kortum e Miller, 2009). Os autores acrescentaram uma 11ª pergunta com sete adjetivos a 964 questionários e calcularam a média SUS associada a cada adjetivo:

| Adjetivo | Média SUS observada |
|---|---|
| Pior imaginável | 12,5 |
| Péssimo | 20,3 |
| Ruim | 35,7 |
| OK | 50,9 |
| Bom | 71,4 |
| Excelente | 85,5 |
| Melhor imaginável | 90,9 |

Uso recomendado no texto: relatar média, desvio padrão, mediana e amplitude; posicionar a média em relação a 68 (Sauro) e à faixa de aceitabilidade (Bangor et al., 2008); usar o adjetivo mais próximo (Bangor et al., 2009) apenas como apoio à leitura. Com 5 a 8 participantes, não calcular intervalo de confiança como se fosse inferência populacional; tratar o resultado como indicativo (ver limitações no protocolo).

## Referências

- BANGOR, A.; KORTUM, P. T.; MILLER, J. T. An empirical evaluation of the System Usability Scale. International Journal of Human-Computer Interaction, v. 24, n. 6, p. 574-594, 2008. DOI: https://doi.org/10.1080/10447310802205776
- BANGOR, A.; KORTUM, P. T.; MILLER, J. T. Determining what individual SUS scores mean: adding an adjective rating scale. Journal of Usability Studies, v. 4, n. 3, p. 114-123, 2009. Disponível em: https://dl.acm.org/doi/10.5555/2835587.2835589
- BROOKE, J. SUS: a "quick and dirty" usability scale. In: JORDAN, P. W.; THOMAS, B.; WEERDMEESTER, B. A.; McCLELLAND, I. L. (ed.). Usability evaluation in industry. London: Taylor & Francis, 1996. p. 189-194. DOI: https://doi.org/10.1201/9781498710411-35
- LOURENÇO, D. F.; CARMONA, E. V.; LOPES, M. H. B. M. Tradução e adaptação transcultural da System Usability Scale para o português do Brasil. Aquichan, v. 22, n. 2, e2228, 2022. DOI: https://doi.org/10.5294/aqui.2022.22.2.8
- SAURO, J. A practical guide to the System Usability Scale: background, benchmarks & best practices. Denver: Measuring Usability LLC, 2011. ISBN 978-1461062707. Resumo do autor com a média 68: https://measuringu.com/10-things-sus/
