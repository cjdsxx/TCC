# Protocolo de medição do erro do contador de eucalipto

> **Nota (20/10/2026):** este protocolo é trabalho do TCC do colega responsável pelo modelo de contagem de eucalipto, não do TCC do painel (Talhão Vista). Foi escrito quando o painel ainda previa medir o erro do contador e ficou aqui como material de apoio para o colega. Onde o texto diz "capítulo de avaliação" ou "monografia", leia-se o trabalho do colega. Os rótulos da interface citados na seção 4 são os atuais do painel.

Objetivo: medir o erro do adaptador baseline de contagem de árvores (OpenCV: índice ExG, limiar de Otsu e transformada de distância) contra uma contagem manual de referência em 3 a 5 talhões reais, usando a mesma imagem que o sistema usa. O resultado entra no capítulo de avaliação como "erro do modelo de eucalipto". Independe das sessões com participantes.

Tempo estimado: 1 a 2 horas por talhão (seleção, contagem manual, análise, registro). Reservar uma tarde para 3 talhões; 5 talhões se sobrar tempo.

## 1. O que está sendo medido e o que não está

Está: a diferença entre o número de copas que o adaptador detecta e o número de copas que uma pessoa conta na mesma imagem (tiles do Esri World Imagery, zoom 18, cerca de 0,6 m/px).

Não está: a diferença entre a contagem do sistema e o número real de árvores em pé no campo. Não há inventário de campo. A referência manual também vem da imagem e herda as limitações dela (seção 7). No texto, chamar de "erro em relação à contagem manual na imagem", nunca de "acurácia em campo".

## 2. Seleção dos talhões

Critérios para um talhão entrar na medição:

| Critério | Por quê |
|---|---|
| Plantio comercial de eucalipto, visível como bloco retangular ou trapezoidal com linhas de plantio regulares e aceiros (faixas sem vegetação) nas bordas | É o alvo do adaptador e o padrão da silvicultura brasileira |
| Copas individualizáveis na imagem: dá para ver o solo ou sombra entre copas vizinhas na maior parte do talhão | Com dossel fechado, nem a pessoa nem o algoritmo separam copas; a medição perde sentido |
| Área entre 1 e 5 ha | Pequeno o bastante para contar à mão em tempo razoável; grande o bastante para ter centenas de árvores e reduzir o efeito de uma copa a mais ou a menos |
| Bordas claras na imagem | O polígono desenhado no sistema precisa cobrir a mesma área contada à mão |
| Imagem sem nuvem, sem costura visível entre tiles de datas diferentes, sem sombra de relevo forte | Costura de datas muda a aparência no meio do talhão |

Buscar variedade: pelo menos um talhão jovem (copas pequenas, muito solo visível), um intermediário (copas se tocando em partes) e, se existir, um com espaçamento diferente. Isso mostra em que condição o baseline funciona e em qual falha.

### Onde procurar

Minas Gerais tem a maior área de eucalipto do país (cerca de 2,1 milhões de hectares pela PEVS 2023 do IBGE). Municípios com as maiores áreas plantadas na PEVS 2024: Buritizeiro (MG), João Pinheiro (MG) e Itamarandiba (MG), todos no top 10 nacional. Em São Paulo, Itararé foi o município de maior valor de produção da silvicultura na PEVS 2023. Esses municípios têm talhões grandes e contíguos, fáceis de achar na imagem.

Procedimento:

1. Abrir a vista Mapa do sistema (ou o Google Earth, que usa imagem semelhante) e navegar até o município.
2. Em zoom baixo, procurar mosaicos de blocos verde-escuros uniformes, separados por aceiros retos, geralmente ao lado de estradas vicinais. Pivôs de irrigação (círculos) e lavouras anuais (textura lisa, cor variável com a estação) não servem.
3. Em zoom 17 ou 18, confirmar: linhas de plantio paralelas e equidistantes (3 m entre linhas é o padrão: Embrapa descreve espaçamentos de 3×2 m e 3×3 m como os mais comuns, o que dá 1.667 e 1.111 árvores por hectare), copas arredondadas de tamanho parecido, sombras pequenas e na mesma direção. Pinus aparece mais escuro e com copa cônica; café tem linhas mais estreitas e porte arbustivo; citros tem copas menores e espaçamento largo entre linhas. Na dúvida, descartar o talhão.
4. Para confirmar o uso do solo sem ir a campo, cruzar com a tabela 5930 do SIDRA (área de silvicultura por município e espécie) ou com o mapa de uso da terra do MapBiomas (classe "silvicultura"). Registrar a fonte usada na tabela.
5. Anotar o centroide (latitude, longitude com 5 casas decimais) e a área aproximada.

## 3. Contagem manual de referência

Fazer a contagem antes de rodar o sistema, para não ser influenciado pelo overlay das detecções.

### Método A: talhão inteiro (até cerca de 2 ha)

1. Abrir a mesma área no QGIS com a camada XYZ do Esri World Imagery (mesma URL de tiles configurada em `TILE_URL_TEMPLATE`), ou no Google Earth Pro. Zoom 18 ou superior.
2. Criar uma camada de pontos e marcar um ponto por copa, varrendo linha de plantio por linha, da esquerda para a direita. Marcar o ponto evita contar duas vezes.
3. Quando duas copas estão encostadas, decidir pelo padrão da linha: se a distância ao longo da linha comporta duas árvores no espaçamento observado, contar duas. Registrar quantas vezes essa decisão foi tomada (coluna "copas ambíguas").
4. Uma segunda pessoa repete a contagem às cegas, sem ver os pontos da primeira. Registrar as duas contagens; a referência é a média, e a diferença entre contadores é relatada como incerteza da referência.

### Método B: amostragem em grade (talhões maiores)

1. No QGIS, criar uma grade de células de 50 × 50 m (0,25 ha) sobre o talhão (Vetor > Pesquisa > Criar grade, em CRS métrico, por exemplo SIRGAS 2000 / UTM da zona).
2. Escolher 3 células inteiramente dentro do talhão, afastadas das bordas, distribuídas de forma sistemática (uma perto de cada extremo e uma no centro). Não escolher as células "mais bonitas".
3. Contar as copas de cada célula com o mesmo procedimento do método A (ponto por copa, duas pessoas se possível). Com espaçamento 3×2 m, esperar por volta de 400 copas por célula.
4. Densidade de referência = média das contagens / 0,25 ha. Contagem de referência do talhão = densidade × área do polígono desenhado no sistema (usar a área em hectares que o sistema mostra, para que sistema e referência usem a mesma área).
5. Relatar a dispersão entre células (mínimo e máximo) como incerteza da referência.

Preferir o método A sempre que o tempo permitir. O método B introduz erro de extrapolação, em especial nas bordas e em falhas de plantio concentradas.

## 4. Rodar a análise no sistema

1. Na vista "Mapa e áreas", "Desenhar área", desenhar o polígono seguindo exatamente o limite usado na contagem manual (aceiros). Dar nome identificável, por exemplo "ERRO-01 Buritizeiro".
2. Anotar a área em hectares mostrada pelo sistema.
3. Com a área selecionada, clicar "Analisar pela imagem de satélite" (o tipo eucalipto vem do tipo da área). Esperar o status concluído.
4. Registrar: contagem de árvores, árvores por hectare, e o tempo total da análise.
5. Abrir o detalhe da análise e inspecionar o overlay das detecções. Anotar qualitativamente onde o algoritmo erra: copas encostadas contadas como uma, sombra contada como copa, aceiro ou vegetação de borda contados, área de solo exposto sem detecção.
6. Repetir a análise mais duas vezes no mesmo talhão para confirmar que o resultado é determinístico (mesma imagem, mesmo número). Se variar, relatar a variação; a causa provável é mudança nos tiles baixados.
7. Capturar a tela do overlay para a monografia.

## 5. Métricas

Para cada talhão i, com contagem manual M_i e contagem do sistema S_i:

| Métrica | Fórmula | Lê-se |
|---|---|---|
| Erro absoluto | E_i = S_i − M_i | Positivo = o sistema superestima; negativo = subestima. Manter o sinal |
| Erro relativo (%) | e_i = 100 × (S_i − M_i) / M_i | Mesma leitura, em escala comparável entre talhões |
| Erro absoluto percentual | abs(e_i) | Magnitude do erro, sem sinal |
| MAPE entre talhões | média de abs(e_i) para i = 1..n | Erro percentual médio do baseline no conjunto |
| Viés médio | média de e_i (com sinal) | Se o baseline erra sistematicamente para um lado |
| Erro em densidade | (S_i − M_i) / área_i, em árvores/ha | Mesmo erro na unidade que o painel mostra ao usuário |

O MAPE é adequado aqui porque M_i nunca é zero e as grandezas são todas positivas; Hyndman e Koehler (2006) descrevem as situações em que a medida degenera (valor real zero ou próximo de zero), que não ocorrem neste caso. Com 3 a 5 talhões, relatar o MAPE junto com os erros individuais, não só a média.

Para ligar ao indicador de falha de plantio do painel: o sistema compara árvores/ha detectadas com a densidade esperada (padrão 1667, espaçamento 3×2 m). Relatar se, com o erro medido, o indicador de falha de plantio mudaria de faixa num talhão saudável. Isso traduz o erro numérico em consequência para a decisão do usuário.

## 6. Tabela de registro

Uma linha por talhão. Manter também as capturas de tela e o projeto QGIS com os pontos da contagem manual.

| Campo | Talhão 1 | Talhão 2 | Talhão 3 | Talhão 4 | Talhão 5 |
|---|---|---|---|---|---|
| Nome no sistema | | | | | |
| Município / UF | | | | | |
| Centroide (lat, lon) | | | | | |
| Fonte de confirmação do uso (SIDRA, MapBiomas, visual) | | | | | |
| Área do polígono no sistema (ha) | | | | | |
| Estágio aparente (jovem / intermediário / dossel fechado) | | | | | |
| Espaçamento aparente (m × m) | | | | | |
| Método manual (A inteiro / B grade) | | | | | |
| Contagem manual, contador 1 | | | | | |
| Contagem manual, contador 2 | | | | | |
| Contagem manual de referência (média) | | | | | |
| Copas ambíguas (quantidade) | | | | | |
| Incerteza da referência (diferença entre contadores ou entre células) | | | | | |
| Contagem do sistema (execução 1 / 2 / 3) | | | | | |
| Árvores/ha manual | | | | | |
| Árvores/ha sistema | | | | | |
| Erro absoluto (S − M) | | | | | |
| Erro relativo (%) | | | | | |
| Tempo da análise (s) | | | | | |
| Observações do overlay | | | | | |

Resumo final: n talhões, MAPE, viés médio, menor e maior erro relativo, e em qual estágio o erro foi maior.

## 7. Limitações a relatar

**Resolução da imagem.** O Esri World Imagery informa, na descrição oficial do serviço, resolução de 0,3 m em áreas metropolitanas selecionadas, 0,5 m nos Estados Unidos e partes da Europa, e 0,6 a 1,2 m no resto do mundo, com imagens tipicamente de 3 a 5 anos de idade. No zoom 18 que o sistema usa, o pixel representa cerca de 0,6 m no solo, mas a resolução efetiva na zona rural brasileira pode ser pior que isso (imagem reamostrada). Uma copa jovem de 2 a 3 m de diâmetro ocupa 3 a 5 pixels de largura; o algoritmo tem pouca margem para separar vizinhas. A câmera WPM do CBERS-4A tem 2 m na banda pancromática e 8 m nas multiespectrais (INPE): uma copa de 2 a 3 m vira 1 pixel na pancromática e some nas multiespectrais. Com CBERS-4A, a contagem individual de copas não é viável com este baseline; o que se pode estimar é cobertura ou densidade por textura, o que fica como trabalho futuro. O texto precisa deixar claro que a medição de erro foi feita na imagem Esri e que o resultado não se transfere para o CBERS-4A.

**Data da imagem.** A data do mosaico Esri não é exposta pela API de tiles e varia por região. O talhão pode ter sido cortado ou replantado depois. Para esta medição isso não importa, pois a referência manual usa a mesma imagem, mas deve ser dito que a contagem não representa o estado atual do talhão.

**Copas encostadas.** O baseline separa copas pela transformada de distância sobre a máscara de vegetação. Quando o dossel fecha, a máscara vira uma mancha contínua e a separação depende de mínimos locais que não correspondem a árvores. Esperar subestimação crescente com a idade do plantio. Por isso o protocolo pede talhões em estágios diferentes.

**Referência também vem da imagem.** Não há contagem de campo. Duas pessoas contando a mesma imagem reduzem o erro de atenção, mas não o erro de interpretação (copa dupla, sombra, falha). A incerteza entre contadores é o limite inferior do erro que se pode atribuir ao algoritmo.

**Amostra pequena.** 3 a 5 talhões escolhidos pelo autor. O MAPE descreve esses talhões, não o desempenho geral do baseline. Não usar o resultado para afirmar "o sistema tem x% de erro" sem o qualificador.

**Vegetação de borda e aceiros.** Se o polígono incluir vegetação nativa ou mato alto na borda, o ExG classifica como vegetação e o algoritmo pode contar copas inexistentes. Desenhar o polígono por dentro do aceiro.

## Referências

- EMPRESA BRASILEIRA DE PESQUISA AGROPECUÁRIA. Agência Embrapa de Informação Tecnológica: eucalipto: plantios puros. Disponível em: https://www.agencia.cnptia.embrapa.br/gestor/eucalipto/arvore/CONT000h0181hfe02wx7ha07d3364o9z0ed1.html
- ESRI. World Imagery (item do ArcGIS Online, descrição do serviço). Disponível em: https://www.arcgis.com/home/item.html?id=91def562c21442429343bc3b7c72566f
- HYNDMAN, R. J.; KOEHLER, A. B. Another look at measures of forecast accuracy. International Journal of Forecasting, v. 22, n. 4, p. 679-688, 2006. DOI: https://doi.org/10.1016/j.ijforecast.2006.03.001
- INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA. Produção da Extração Vegetal e da Silvicultura 2023. Rio de Janeiro: IBGE, 2024. Disponível em: https://biblioteca.ibge.gov.br/visualizacao/periodicos/74/pevs_2023_v38_informativo.pdf
- INSTITUTO BRASILEIRO DE GEOGRAFIA E ESTATÍSTICA. Produção da Extração Vegetal e da Silvicultura 2024. Rio de Janeiro: IBGE, 2025. `[VERIFICAR REFERÊNCIA: ranking municipal (Buritizeiro, João Pinheiro, Itamarandiba) lido de cópia do informativo hospedada em site de terceiros; localizar o PDF na biblioteca do IBGE]`
- INSTITUTO NACIONAL DE PESQUISAS ESPACIAIS. CBERS 04A: câmeras imageadoras. Disponível em: https://www.gov.br/inpe/pt-br/programas/cbers/sobre-o-cbers-1/cbers-04a/cameras-imageadoras
- INSTITUTO NACIONAL DE PESQUISAS ESPACIAIS. Satélite CBERS-4A. Portal de dados. Disponível em: https://data.inpe.br/dados/satelite-cbers-4a/
