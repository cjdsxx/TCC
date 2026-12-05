# Pré-registro dos experimentos do sétimo ciclo

Escrito em 5 de dezembro de 2026 e gravado no Git **antes** de rodar os experimentos. O commit que traz este arquivo fixa a versão da plataforma avaliada, os parâmetros e os critérios. Toda mudança feita depois de ver resultados fica na seção "Desvios", com o motivo.

## Por que este arquivo existe

Um parecer de banca (5/dez) mostrou que os critérios da Tabela III do artigo foram escritos depois dos experimentos do sexto ciclo. Conferido no registro da sessão de 4/dez: os experimentos rodaram das 22h22 às 22h37, e a tabela dos critérios foi escrita às 22h43. Os experimentos abaixo têm critérios fixados antes, cada um com uma justificativa que não depende do resultado.

## O que mudou na plataforma antes destes experimentos

- **Verificação de plausibilidade.** Uma queda de mais de 5% na contagem fica "a confirmar": gera alerta de atenção, pede nova imagem e fica fora da série. A leitura seguinte decide. Se ela ficar mais perto do nível anterior à queda, a queda foi subcontagem e sai da série. Se ficar mais perto do nível da queda, ou no meio, a queda se confirma, com alerta crítico. A leitura correta depois de uma subcontagem passa a ser comparada com o nível anterior à queda, e não fica mais retida.
- **Projeção.** Parte da última leitura, no ritmo dos três últimos meses lidos. No reservatório com consumo configurado, o ritmo é o consumo. A contagem de árvores nunca é projetada para cima, e o volume nunca passa da capacidade configurada.
- **Meses até esvaziar sem consumo configurado.** Usam o mesmo ritmo dos três últimos meses. Antes usavam a reta de todas as análises.
- **Recarga.** Com consumo configurado, o ganho de cada recarga soma o consumo do intervalo.
- **Envio.** A data da imagem passa a ser obrigatória no envio para uma área.
- **Captura.** A captura do mosaico da Esri saiu da plataforma.
- **Adaptador de volume.** Ganhou uma moldura de 8 px em volta da imagem antes de chamar o algoritmo, para a faixa de solo junto à borda não virar água.
- **Resumo.** A média das falhas de plantio passa a ser ponderada pelo plantio planejado.

## Os critérios do sexto ciclo, como o artigo passa a tratá-los

| Critério da Tabela III | Justificativa independente do resultado? | No artigo |
|---|---|---|
| Data de esvaziamento com erro mediano abaixo de 30 dias | Sim: a decisão é mensal, e errar mais de um mês muda o mês em que se age | critério |
| Adaptador com menos de 200 linhas e plataforma com menos de 50 | Não | resultado descritivo |
| Alerta em toda perda de 5% ou mais | Não | resultado descritivo; a perda de 2% vira limite de detecção medido |
| Erros grosseiros sempre barrados, nenhuma perda verdadeira barrada | Sim: é o requisito que a regra atende | critério, com a condição da capacidade configurada declarada |

## E1. As regras da plataforma sem o algoritmo (talhão)

**Pergunta.** O que as regras de alerta fazem com a contagem certa, e com contagens de erro conhecido?

- **Séries.** A contagem verdadeira dos dez talhões de E2.
- **Ruído.** Multiplicativo, independente entre meses, normal, com desvio σ de 0; 0,5; 1; 2; 3 e 5%. São 2.000 réplicas por talhão e por σ, com o gerador pseudoaleatório mulberry32 e semente 7.
- **Funções.** `buildTypeInsight` e `buildAlerts` de `apps/api/src/insights.ts`, na versão deste commit.
- **Métricas por comparação mensal.**
  - Alerta de queda no mês da perda. Conta qualquer alerta de variação: atenção, crítico, a confirmar ou confirmada.
  - Alarme falso em mês sem perda.
  - Intervalo de 95% de Wilson para as duas.
- **Critério C1 (σ = 0).** Nenhum alarme falso, e alerta no mês de toda perda acima de 2%, isto é, nas de 5% e de 10%. A perda de exatamente 2% não gera alerta, porque a regra é "queda acima de 2%". Justificativa: com a contagem certa, a plataforma tem de reproduzir a própria regra, e isso não depende de resultado.
- **Descritivo.**
  - A curva de detecção e de alarme falso por σ.
  - O maior σ em que o alarme falso fica em até 5% e a detecção da perda de 5% em 95% ou mais.
  - Na perda gradual: se algum alerta de variação dispara, e em que mês o indicador de falhas passa de 10%.

## E2. Talhão com o algoritmo real, em perdas de outro formato

**Pergunta.** Com o algoritmo real, a plataforma alerta perdas espalhadas e graduais?

- **Gerador.** O do algoritmo de contagem (`contagem_eucalipto.sintetico`), como no sexto ciclo:
  - talhão de 120 × 120 m, espaçamento de 3 × 2 m e 5% de falhas de plantio;
  - pixel de 0,3 m, imagem recortada no retângulo do talhão;
  - oito meses, de abril a novembro de 2026.
- **Cenário espalhado** (sementes 23, 29, 31, 37 e 41). Em junho, agosto e outubro morrem 2%, 5% e 10% das árvores vivas, sorteadas em todo o talhão.
- **Cenário gradual** (sementes 43, 47, 53, 59 e 61). De maio a novembro morre 1,5% das árvores vivas por mês, sorteadas.
- **Caminho.** O mesmo pedido do formulário de envio, com a data do dia 15. Os indicadores e os alertas são lidos depois de cada mês.
- **Previsão feita antes de rodar**, a partir da variação do sexto ciclo entre meses sem perda (de −0,9 a +1,5%):
  - no cenário espalhado, alerta no mês das perdas de 5% e de 10%, nenhum em mês sem perda, e a perda de 2% no limite;
  - no cenário gradual, nenhum alerta de variação, porque 1,5% fica abaixo de 2%; o indicador de falhas dispara quando passar de 10%.
- **Critério C2.** Nenhum alarme falso em mês sem perda. Justificativa: alarme falso manda alguém a campo sem motivo, e o limiar de 2% foi posto acima da variação sem perda medida no ciclo anterior.
- **Descritivo.** O resto.

## E3. Reservatório: a data de esvaziamento num mundo que o método não conhece

- **Tanque.** 100 × 100 m na borda, 4 m de profundidade e talude 3, o tronco de pirâmide que o algoritmo supõe. Capacidade de 31.168 m³.
- **Reservatórios.** Doze, com sementes de 101 a 112.
- **Simulação diária**, de 1/4/2026 a 31/12/2027:
  - **consumo de irrigação:** c₀ sorteado entre 70 e 110 m³/dia, com fator mensal de 1,2 (mai.–set.), 1,0 (abr. e out.) e 0,6 (nov.–mar.) e ruído diário lognormal com σ de 0,15;
  - **evaporação:** área da lâmina × 4 mm/dia (mai.–out.) e × 3 mm/dia (nov.–abr.);
  - **chuva:** dia chuvoso com probabilidade de 0,35 (out.–mar.), 0,12 (abr. e set.) e 0,02 (mai.–ago.), altura exponencial de média 12 mm, entrada = altura × (área da lâmina + 30.000 m² de contribuição efetiva da bacia);
  - o volume fica entre 0 e a capacidade, e o excesso verte;
  - o volume em 1/4/2026 é sorteado entre 60% e 95% da capacidade.
- **Imagens.** Uma no dia 15 de cada mês, de abril a novembro de 2026, com 0,3 m por pixel. A lâmina é desenhada no tamanho de pixel que a plataforma deduz das dimensões da imagem.
- **Verdade de cada leitura.** O primeiro dia, depois dela, em que o volume simulado chega a zero. Se não chegar até 31/12/2027, a leitura conta como "não esvazia no horizonte".
- **Métodos comparados.**
  - (a) Consumo configurado igual a c₀ × (1 + δ), com δ de −25, −10, 0, +10 e +25%.
  - (b) Sem consumo configurado, o ritmo dos três últimos meses (sétimo ciclo).
  - (c) Sem consumo configurado, a reta de todas as análises (sexto ciclo, função do commit `70bccb2`), como linha de base.
- **Volumes.**
  - Os lidos pelo algoritmo real, com um envio por imagem.
  - À parte, o volume verdadeiro, como se o algoritmo fosse perfeito.
  - As duas séries passam pelas mesmas funções da plataforma. A área com δ = 0 é conferida também pela API.
- **Métricas.**
  - Erro absoluto da data, em dias, com o n de cada célula: mediana, intervalo de 95% por bootstrap com 2.000 reamostragens, e máximo.
  - Situação dos meses até esvaziar contra a verdadeira: em dia com 3 meses ou mais, atenção entre 1 e 3, crítico com menos de 1.
  - Matriz 3 × 3 por método e acerto com intervalo de Wilson.
- **Critério C3.** No método (a) com δ = 0, a mediana do erro fica abaixo de 30 dias. Justificativa: a decisão é mensal, e errar a data em mais de um mês muda o mês em que se age.
- **Critério C4.** Nenhum mês crítico verdadeiro aparece como em dia, em cada método. Justificativa: deixar de avisar um reservatório que esvazia em menos de um mês custa mais que um aviso a mais.
- **Descritivo.** O resto, inclusive os resultados com o volume verdadeiro.

## E4. A projeção dos três meses

O erro absoluto relativo da projeção em k = 1, 2 e 3 meses, contra o valor verdadeiro daquele mês, comparando o método do sétimo ciclo com o do sexto (a reta de todas as leituras). Entram os reservatórios de E3 (sem consumo e com δ = 0) e os talhões de E2. Descritivo, com o n de cada célula.

## E5. A verificação de plausibilidade com erros injetados

- **Séries.** As leituras do algoritmo em E2 (dez talhões) e em E3 (doze reservatórios).
- **Erros**, um de cada vez, em cada mês de cada série:
  - na contagem: ×2, +20%, +10%, +4%, subcontagem de 30% num mês só, e valor negativo;
  - no volume: ×1.000 (litros no lugar de m³), +50% e valor negativo.
- **Controles**, que são verdadeiros e persistem nos meses seguintes: perda de 5%, 10% e 30% no talhão; queda de 50% e reservatório vazio.
- **Regras avaliadas.** A deste commit; a do sexto ciclo (`70bccb2`) entra como comparação.
- **Desfecho de cada leitura injetada.** Barrada, a confirmar no fim da série, ou aceita. Matriz de confusão: erro barrado, erro aceito, verdadeira barrada, verdadeira aceita.
- **Critérios.**
  - **C5.** Nenhuma perda verdadeira barrada (controles de 5%, 10% e 30%). Justificativa: a regra existe para nunca esconder uma perda.
  - **C6.** Nenhuma leitura correta retida depois de uma subcontagem de um mês. Justificativa: foi o defeito que o sexto ciclo mostrou (23 de 40 séries).
  - **C7.** A subcontagem de um mês não gera alerta crítico no mês dela. Justificativa: um alerta crítico manda alguém a campo com urgência.
  - **C8.** Contagem dobrada e valor negativo sempre barrados, e volume ×1.000 barrado com a capacidade configurada. Justificativa: são os erros grosseiros que a regra existe para barrar.
- **Descritivo.** O resto.

## A razão entre recarga e chuva

Com a chuva e as leituras de E3, a razão que a plataforma estima, com e sem o consumo somado, contra a razão verdadeira da simulação. Descritivo.

## Latência

O tempo no servidor, do pedido à conclusão, de cada análise de E2 e E3, por tipo: mediana e máximo, com n de pelo menos 40. Descritivo.

## Desvios

Registrados depois de rodar, em 5/dez, com o motivo. Nenhum muda parâmetro, critério ou dado; os três primeiros corrigem ou completam a contagem feita em `setimo-analisar.ts`.

1. **Alarme falso (E1 e E2).** O alerta de queda confirmada sai, por desenho, no mês seguinte à perda, e esse mês não tem perda. A primeira versão da análise contou esse alerta como alarme falso: deu 7 de 20 com a contagem verdadeira, e os 7 eram confirmações de perdas verdadeiras. Na versão corrigida, conta como alarme falso o alerta de variação do próprio mês, a queda do próprio mês a confirmar, e a confirmação de uma queda num mês em que não houve perda.
2. **Alerta crítico no mês da subcontagem (E5, C7).** A primeira versão contou também os alertas críticos que já existiam sem a injeção, isto é, perdas verdadeiras confirmadas naquele mês. A versão corrigida conta só os alertas que a injeção criou.
3. **Números descritivos acrescentados**, que o pré-registro não previa:
   - o ruído do algoritmo entre meses em E2, para situá-lo na curva de E1;
   - as leituras retidas no E5, separadas pelo mês em que o erro foi injetado.
4. **Resultado contra os critérios.**
   - **Atendidos:** C1, C2, C4, C5, C7 e C8.
   - **C3 não atendido:** com o consumo certo, a mediana do erro da data foi de 84 dias com o volume lido, e de 48 dias com o volume verdadeiro.
   - **C6 não atendido em 10 de 80 casos:** em todos eles o erro foi injetado na primeira leitura, que não tem leitura anterior com que comparar. Com a regra do sexto ciclo foram 37 casos.

## Depois da revisão simulada de 5/dez (oitavo ciclo)

Registrado em 5/dez, à tarde (14h54), depois de uma revisão crítica simulada por um assistente de IA, no papel de examinador, que leu os resultados. Nada desta seção estava previsto, e nada muda os registros brutos. As contas novas estão em `reanalise-pos-parecer.ts`, com a saída em `reanalise-pos-parecer-2026-12-05.txt`.

5. **C7 contado como o critério diz.** O roteiro `setimo-analisar.ts` contava só os alertas críticos de queda, e o critério fala de qualquer alerta crítico. Contando todos, a subcontagem gera alerta crítico de falhas de plantio em 10 de 80 casos, todos na primeira leitura da série, e o alerta dura dois meses. O C7 passa a não atendido.
6. **Erro da data com as previsões censuradas.** A mediana do E3 deixava de fora as previsões de esvaziamento que não se cumpriram até 31/12/2027. Contando as 79, com o volume lido, o erro passa de 30 dias em 64 pelo consumo certo e em 52 pelos três últimos meses.
7. **A plataforma mudou depois destes experimentos.** Por causa do C3, o oitavo ciclo passou a projetar o reservatório pelo ritmo das três últimas leituras. Para as contas deste pré-registro continuarem as mesmas, `setimo-analisar.ts` passou a importar `insights-setimo-ciclo.ts`, a cópia da versão avaliada, e reproduz os registros byte a byte.
8. **Resultado contra os critérios, revisto.** O C1 só confere a implementação da regra. Atendidos: C2, C4, C5 e C8. Não atendidos: C3, C6 e C7.

## Depois da revisão de 5/dez à noite (nono ciclo)

Registrado em 5/dez, à noite, depois de outra revisão crítica do artigo simulada por um assistente de IA, que leu o PDF e o repositório público. Nada desta seção estava no plano, e os registros brutos do sétimo ciclo não mudaram.

9. **Esclarecimento sobre a abertura deste arquivo.** O "parecer de banca (5/dez)" citado em "Por que este arquivo existe" foi uma revisão crítica do artigo simulada por um assistente de IA no papel de examinador, e não o parecer de uma banca. O texto acima fica como foi gravado.
10. **A plataforma mudou de novo.**
    - A primeira leitura de um talhão com falhas acima de 25% fica a confirmar, como a queda, com o plantio planejado no lugar do nível anterior.
    - O servidor sobe sem o adaptador que não responde e o procura a cada 30 s.
    - A autonomia em dias só informa.
    - O alerta de meses até esvaziar diz a faixa.
    - A tela não mostra a data de esvaziamento nem o adiamento pela chuva.
    - Os limiares de queda mensal do talhão, de 2 e 5% por padrão, passam a ser configuráveis por talhão. Os experimentos usam o padrão.
11. **Experimentos novos, fora do plano.** Os roteiros são `nono-talhoes-gerar.py`, `nono-reservatorios-gerar.py`, `nono-rodar.py` e `nono-analisar.ts`, e a saída está em `nono-resultado-2026-12-05.txt`.
    - **E6:** os talhões de E2 com cada imagem mensal alterada. Na condição radiométrica, mudam o contraste, o brilho, a iluminação e o desfoque. Na condição completa, também o recorte, deslocado de 1 a 3 px, e o pixel, de 0,3 a 0,5 m.
    - **E7:** dez talhões (sementes 67 a 107) e doze reservatórios (sementes 201 a 212) que nenhum experimento anterior usou.
    - **Linhas de base no E3 e no E7:**
      - a classe majoritária;
      - um balanço hídrico com a climatologia do simulador;
      - um oráculo que conhece o volume, o consumo e a evaporação reais, mas não a chuva futura.
    - **E5 refeito com a regra do nono ciclo,** nas séries de E2 e nas de E7.
12. **Resultados.**
    - **E6:**
      - A variação radiométrica levou o σ entre meses a 0,5% e deu 1 alarme falso em 20.
      - A completa levou o σ a 2,3%, com 5 alarmes falsos em 20, nenhum crítico, e o alerta no mês da perda de 5% em 3 de 5.
    - **E7, talhões:** σ de 0,2% e 0 alarme falso em 20.
    - **E5 com a regra nova:** a subcontagem da primeira leitura não reteve leitura correta nem gerou alerta crítico, nas séries de E2 e nas de E7.
    - **Reservatórios:**
      - O ritmo mostrou como críticos 8 de 8 meses críticos no E3 e 5 de 5 no E7.
      - Errou a data em 33 dias na mediana no E3 e em 230 no E7.
      - O oráculo sem a chuva ficou em 35 e 22 dias e mostrou em dia 6 dos 8 críticos do E3.
13. **Resultado contra os critérios: o mesmo do item 8.** A regra da primeira leitura elimina as falhas do C6 e do C7, mas foi avaliada fora do plano.
14. **Achados da revisão de fatos de 5/dez à noite.**
    - No E6 completo, a confirmação pela leitura seguinte descartou como subcontagem 2 das 5 perdas verdadeiras de 10%: a leitura do mês seguinte saiu perto do nível anterior. Em um terceiro talhão, a perda só apareceu um mês depois.
    - O `setimo-rodar.py` conferia se havia código alterado com `git status -- apps adapters` a partir da pasta `apoio`, onde esses caminhos não existem. Por isso o campo `codigoAlterado` saiu sempre falso, e os registros do sétimo ciclo não garantem que o código estava igual ao do commit anotado. O arquivo fica como foi gravado.
    - No `nono-rodar.py`, a conferência passou a usar caminhos a partir da raiz. Os envios de E6 e E7 foram refeitos depois do commit `b9d30cd`, que tem o código do nono ciclo.

## Segunda rodada do nono ciclo (5/dez, noite)

Registrado em 5/dez, à noite, depois de mais uma revisão crítica do artigo simulada por um assistente de IA, e escrito junto com os resultados desta rodada. Nada desta seção estava no plano, e os registros brutos do sétimo ciclo não mudaram.

15. **A plataforma mudou (commit `bf28b58`).** Nos tipos que têm tipo de área, o servidor compara a métrica e a unidade do resultado com as esperadas (`tree_count` em `árvores`; `volume_m3` em `m³`) e encerra com erro a análise que traz outra. Um teste cobre a recusa.
16. **Experimentos ampliados e contas novas, fora do plano.**
    - E7 passou a 40 talhões (os dez da primeira rodada e as sementes 1101 a 1115 e 1201 a 1215) e 100 reservatórios (sementes 201 a 300). O E6 passou a alterar as imagens dos talhões de E7, e não mais as de E2.
    - No E3 e no E7, a tabela de reservatórios traz todos os métodos do plano do E3: o consumo configurado, o ritmo das três últimas leituras e a reta de todas as leituras (método c, do sexto ciclo), que a primeira rodada deixou fora da tabela do artigo. Os três também rodam com o volume verdadeiro. O ritmo das seis últimas leituras entra como exploração.
    - O E4 foi repetido no E7.
    - Os intervalos passaram a reamostrar unidades (talhão ou reservatório), porque os meses de uma unidade não são independentes.
    - No E5, a análise conta também a perda verdadeira da série-base que cada erro injetado apaga, e injeta quedas espúrias de 30 e 50% no reservatório.
    - Uma variante da confirmação, avaliada só na análise e ausente da plataforma: desmentir a queda só quando as duas leituras seguintes ficam mais perto do nível anterior.
    - A fase `conferencia` de `nono-rodar.py` reenviou as imagens de E2 e E3 à versão final e comparou as leituras com as dos registros do sétimo ciclo.
17. **Resultados da segunda rodada** (saída em `nono-resultado-2026-12-05.txt`; registros do commit `bf28b58`, sem código alterado).
    - **Conferência:** reenviadas nas mesmas coordenadas, as imagens de E2 e E3 deram as mesmas leituras dos registros do sétimo ciclo em 176 de 176. Num primeiro reenvio, em áreas de mesmo tamanho a 4 km de distância (latitude -17,75 em vez de -17,79), as contagens de E2 saíram de 0,5 a 1,0% maiores, quase o mesmo em todos os meses de cada talhão (`nono-conferencia-outra-latitude-2026-12-05.json`); o volume não mudou. A contagem depende da posição da área, mas a variação entre meses mudou só 0,08 ponto percentual de desvio-padrão.
    - **E7, talhões (40):** σ de 0,19% e nenhum alarme falso em 80 comparações; alerta no mês em 20 de 20 perdas de 5% e de 10%.
    - **E6 (40 talhões):** radiométrica, σ de 0,49% e 1 alarme falso em 80; completa, σ de 1,96%, 9 alarmes falsos em 80 (intervalo por talhão de 4 a 19%), nenhum crítico, alerta no mês em 18 de 20 perdas de 5% e de 10%, e 2 de 20 perdas de 10% descartadas como subcontagem.
    - **E5 com a regra nova:** os controles não foram barrados. Fora deles, a contagem 10 ou 20% maior no mês seguinte a uma perda verdadeira a apagou em 6 de 80 injeções nas séries de E2 e em 25 de 320 nas de E7; a 4% maior, em 1 e 5. A variante da confirmação salvou as perdas de agosto (3 e 15) e deixaria as de outubro a confirmar, porque a série acaba em novembro. No reservatório, quedas espúrias de 30 e 50% passaram todas e criaram alerta crítico novo em 22 e 64% dos casos no E3 e em 24 e 59% no E7.
    - **Reservatórios:** no E7 (100 reservatórios, 681 previsões), o consumo, o ritmo e a reta erraram a data em 210, 247 e 245 dias na mediana; o balanço hídrico e o oráculo, em 28 e 21. O ritmo e a reta mostraram como críticos 28 de 28 meses críticos, com alarme em 41 e 53% dos meses sem risco; o consumo, 24 de 28, com 35%. No E3, a reta do sexto ciclo, que a tabela da primeira rodada deixou de fora, errou 31 dias, mostrou 8 de 8 críticos e deu alarme em 48% dos meses sem risco.
    - **E4 no E7:** a projeção pelo ritmo errou 5,6, 9,8 e 16,1% da capacidade em um, dois e três meses, contra 7,7, 12,2 e 18,6% da reta e 9,5, 15,1 e 20,1% do consumo.
18. **Resultado contra os critérios: o mesmo do item 8**, com o C5 lido como o plano o mede, nos controles.
