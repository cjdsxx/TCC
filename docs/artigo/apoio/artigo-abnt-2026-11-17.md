<h1 class="titulo">Talhão Vista: painel web de apoio à decisão para o monitoramento mensal de talhões de eucalipto e reservatórios de irrigação</h1>

<p class="titulo-en">Talhão Vista: a web decision-support dashboard for the monthly monitoring of eucalyptus stands and irrigation reservoirs</p>

<p class="autor">Joabe Soares<sup>1</sup></p>

<p class="resumo"><strong>Resumo:</strong> Modelos de análise de imagens de satélite devolvem números, como a quantidade de árvores de um talhão ou o volume de água de um reservatório, mas um número isolado não diz a quem administra a propriedade se é preciso agir. Este artigo apresenta o Talhão Vista, um painel web de apoio à decisão que reúne os resultados de modelos de análise de imagem desenvolvidos por outros integrantes de um grupo de pesquisa. O painel foi construído segundo a <em>Design Science Research</em>, em quatro ciclos. O sistema acompanha talhões de eucalipto e reservatórios de irrigação, com uma leitura por mês, e transforma a série de leituras em comparação com o mês anterior, projeção linear de três meses, indicadores com limiares e alertas com a ação recomendada. Os modelos se ligam ao painel por um contrato de duas rotas HTTP descrito em OpenAPI, o que permitiu construir e testar o painel com simuladores e, depois, ligar o modelo de contagem de árvores de um colega sem alterar o fluxo de análise. A verificação combinou 76 testes unitários, oito testes de ponta a ponta e medição de latência, com mediana de 1,2 s por análise de talhão. A imagem gratuita disponível, com 0,57 m por pixel, não permite ao modelo contar árvore por árvore, situação que o painel informa ao usuário em vez de exibir um número sem validade. A usabilidade foi avaliada com o questionário SUS <mark>[PREENCHER: número de participantes e pontuação média]</mark>.</p>

<p class="chaves"><strong>Palavras-chave:</strong> apoio à decisão; painel de monitoramento; sensoriamento remoto; integração de sistemas; usabilidade.</p>

<p class="resumo"><strong>Abstract:</strong> Satellite image analysis models return numbers, such as the number of trees in a stand or the water volume of a reservoir, but an isolated number does not tell whoever manages the property whether action is needed. This paper presents Talhão Vista, a web decision-support dashboard that brings together the results of image analysis models developed by other members of a research group. The dashboard was built following Design Science Research, in four cycles. The system tracks eucalyptus stands and irrigation reservoirs, with one reading per month, and turns the series of readings into a comparison with the previous month, a three-month linear projection, indicators with thresholds and alerts with a recommended action. Models are attached to the dashboard through a contract of two HTTP routes described in OpenAPI, which made it possible to build and test the dashboard with simulators and later attach a colleague's tree-counting model without changing the analysis flow. Verification combined 76 unit tests, eight end-to-end tests and latency measurement, with a median of 1.2 s per stand analysis. The freely available imagery, at 0.57 m per pixel, does not allow the model to count individual trees, a situation the dashboard reports to the user instead of showing a number with no validity. Usability was assessed with the SUS questionnaire <mark>[FILL IN: number of participants and mean score]</mark>.</p>

<p class="chaves"><strong>Keywords:</strong> decision support; monitoring dashboard; remote sensing; systems integration; usability.</p>

<p class="datas">Submetido em: <mark>[PREENCHER: data]</mark>. Aprovado em: <mark>[PREENCHER: data]</mark>.</p>

<div class="nota-autor"><sup>1</sup> Graduando em Engenharia de Sistemas, <mark>[PREENCHER: instituição, cidade]</mark>. Orientador: <mark>[PREENCHER: nome e titulação]</mark>. Contato: <mark>[PREENCHER: e-mail]</mark>.</div>

## 1 INTRODUÇÃO

A silvicultura de eucalipto ocupa 8,1 milhões de hectares no Brasil, com produtividade média de 34,4 m³ por hectare ao ano (IBÁ, 2026). O acompanhamento dessas áreas por imagem de satélite tornou-se acessível com a distribuição aberta de imagens orbitais, como as do satélite CBERS-4A, cuja câmera WPM produz imagens de 2 m na banda pancromática (INPE, 2026a), e com os mosaicos de alta resolução oferecidos por serviços de mapas na web.

A extração de informação dessas imagens depende de modelos de visão computacional. No grupo em que este trabalho se insere, cada modelo é desenvolvido por uma pessoa diferente: um conta as árvores de talhões de eucalipto, outro estima o volume de água de reservatórios de irrigação. Esses modelos recebem uma imagem e devolvem um número. A este trabalho coube o painel no qual esses números se tornam informação para quem decide.

Dois problemas motivam o trabalho. O primeiro é de comunicação. Saber que um talhão tem 18.415 árvores não diz se o plantio está dentro do planejado, se perdeu árvores desde o mês anterior, nem quanta madeira deve render. Saber que um reservatório tem 960 m³ não diz por quanto tempo ainda é possível irrigar, nem se a chuva prevista repõe o que foi consumido. O segundo problema é de integração. Os modelos são escritos por pessoas diferentes, em prazos diferentes, e podem não ficar prontos ao mesmo tempo. Se o painel dependesse dos detalhes de cada modelo, não poderia ser construído nem avaliado antes de os modelos existirem.

A pergunta que orienta o trabalho é: como apresentar, numa única interface, os resultados de análises de imagem feitas por modelos diferentes, de forma que um usuário não técnico entenda a situação de cada área e saiba quando agir, sem que o painel precise ser refeito para cada modelo novo?

O objetivo geral é projetar, implementar e avaliar um painel web de apoio à decisão que exiba, interprete e acompanhe no tempo os resultados de modelos de análise de imagem de satélite para talhões de eucalipto e reservatórios de irrigação. Os objetivos específicos são: (a) definir um contrato de integração que qualquer modelo implemente; (b) implementar o fluxo de análise, da captura da imagem ao histórico; (c) construir a interface com comparação mensal, projeção, indicadores e alertas; (d) demonstrar a integração com um modelo desenvolvido por outra pessoa; e (e) avaliar a usabilidade do painel.

A precisão dos modelos, isto é, se a contagem de árvores ou o volume estimado estão corretos, é objeto dos trabalhos dos demais integrantes e não é avaliada aqui. Este trabalho avalia se o painel comunica bem o que os modelos devolvem e se a integração por contrato funciona.

## 2 FUNDAMENTAÇÃO E TRABALHOS RELACIONADOS

### 2.1 Imagens orbitais e resolução espacial

A câmera WPM do CBERS-4A produz imagens pancromáticas de 2 m e multiespectrais de 8 m (INPE, 2026a), distribuídas sem custo por um catálogo que pode ser consultado por área e data (INPE, 2026b). Serviços de mapas na web distribuem mosaicos de satélite por níveis de aproximação; no nível 18, a resolução é de cerca de 0,6 m por pixel no equador (OpenStreetMap Wiki, 2026). O serviço Esri World Imagery, usado neste trabalho como fonte de imagem, exige atribuição e restringe o uso comercial (Esri, 2026).

A resolução define o que um modelo consegue extrair. Ke e Quackenbush (2011), ao revisarem os métodos de detecção de copas individuais, mostram que o resultado depende da relação entre o tamanho da copa e o tamanho do pixel. Em plantios de eucalipto com espaçamento de 3 × 2 m, o mais adotado no país (Embrapa Florestas, 2026), árvores vizinhas ficam a dois ou três metros uma da outra, de modo que a separação das copas exige pixel bem menor que essa distância.

### 2.2 Painéis de apoio à decisão

Sarikaya *et al.* (2019) mostram que o termo painel cobre práticas diversas, do monitoramento operacional ao apoio à decisão, e que o projeto de um painel depende de quem o lê e da decisão que ele deve sustentar. Na agricultura, Zhai *et al.* (2020) revisam os sistemas de apoio à decisão e os desafios para sua adoção. Rose *et al.* (2016), em estudo com produtores e consultores, identificam quinze fatores que influenciam o uso dessas ferramentas, entre eles a facilidade de uso e a relevância para o usuário. Esses trabalhos sustentam duas escolhas deste projeto: mostrar poucos números, cada um acompanhado de sua interpretação, e avaliar o painel pela usabilidade.

Plataformas públicas de monitoramento por satélite transformam séries de imagens em mapas e indicadores consultáveis na web, como o mapeamento global da água de superfície (Pekel *et al.*, 2016) e o do uso e cobertura da terra no Brasil (Souza Jr. *et al.*, 2020). Nelas, a interface é construída sobre os modelos da própria equipe. Este trabalho separa o painel dos modelos, por contrato, de modo que o painel exista e seja avaliado antes de os modelos ficarem prontos e aceite modelos de terceiros.

### 2.3 Integração por contrato

Parnas (1972) propôs que um sistema seja dividido em módulos que escondem uns dos outros as decisões de projeto com maior probabilidade de mudar. No painel, a decisão escondida é o funcionamento interno de cada modelo de análise. A OpenAPI Specification (OpenAPI Initiative, 2021) é um formato aberto para descrever interfaces HTTP de forma legível por pessoas e por ferramentas, o que permite que equipes independentes implementem e consumam a mesma interface sem compartilhar código. Para a fila de análises, o PostgreSQL oferece a cláusula `SKIP LOCKED`, indicada pela documentação para tabelas usadas como fila com vários consumidores (PostgreSQL Global Development Group, 2026).

### 2.4 Avaliação de usabilidade

A norma ISO 9241-11 define usabilidade como a medida em que um sistema pode ser usado por usuários específicos para atingir objetivos específicos com eficácia, eficiência e satisfação num contexto de uso (ISO, 2018). O *System Usability Scale* (SUS), proposto por Brooke (1996), é um questionário de dez itens que produz uma pontuação de 0 a 100. Sauro (2011) situa a média de referência em 68 pontos, e Bangor, Kortum e Miller (2008, 2009) propõem faixas de aceitabilidade e uma escala de adjetivos para interpretar a pontuação. Lourenço, Carmona e Lopes (2022) traduziram e adaptaram o SUS para o português do Brasil, versão adotada neste trabalho. Quanto à amostra, Nielsen (2000) estima que cinco participantes revelem a maior parte dos problemas de usabilidade de uma interface. Com amostras pequenas, os problemas observados são o resultado mais sólido, e a pontuação, um indicativo.

## 3 MÉTODO

O trabalho adota a *Design Science Research* (DSR), abordagem voltada à criação e à avaliação de artefatos que resolvem problemas relevantes (Hevner *et al.*, 2004), porque o resultado é um artefato, o painel, cuja utilidade precisa ser demonstrada. Seguiu-se o processo de Peffers *et al.* (2007): identificação do problema, definição dos objetivos, projeto e desenvolvimento, demonstração, avaliação e comunicação, com retorno da avaliação ao projeto. O Quadro 1 resume os quatro ciclos realizados entre outubro e novembro de 2026.

<p class="titulo-ilustracao">Quadro 1 – Ciclos de projeto e avaliação</p>

| Ciclo | O que foi construído | O que motivou o ciclo seguinte |
|---|---|---|
| 1 | Contrato de integração e simuladores no lugar dos modelos | Necessidade de um fluxo completo para demonstrar |
| 2 | Captura da imagem, fila de análises, mapa e primeiros indicadores | Reunião com o orientador: dois tipos de área, cadastro por planilha, madeira estimada e chuva |
| 3 | Talhões e reservatórios, importação de áreas por CSV, estimativa de madeira, cruzamento com a chuva | Revisão da interface: gráficos e números de difícil leitura |
| 4 | Leitura mensal, comparação com o mês anterior, projeção, alertas com ação, painel em abas e integração do modelo de contagem | Avaliação de usabilidade |

<p class="fonte">Fonte: elaborado pelo autor (2026).</p>

Os requisitos vieram de reuniões com o orientador, que representa o grupo de pesquisa. O sistema foi implementado com TypeScript, Fastify e PostgreSQL com PostGIS no servidor, React, Leaflet e Recharts na interface, e Python com FastAPI nos adaptadores dos modelos, todos executados em contêineres Docker.

A avaliação teve três partes. A verificação funcional usou testes automatizados unitários e de ponta a ponta. O desempenho foi medido por um roteiro que dispara dez análises de cada tipo e registra o tempo de cada etapa. A usabilidade foi avaliada em sessões individuais nas quais participantes sem contato prévio com o sistema cumpriram seis tarefas pensando em voz alta, sem ajuda do moderador, e depois responderam à versão brasileira do SUS (Lourenço; Carmona; Lopes, 2022). Registraram-se, por tarefa, a conclusão sem ajuda, o tempo e os erros.

## 4 DESENVOLVIMENTO DO SISTEMA

### 4.1 Arquitetura e contrato de integração

O sistema tem quatro partes, mostradas na Figura 1: a interface web, o servidor do painel, o banco de dados e os adaptadores, um para cada modelo de análise.

O servidor conhece apenas duas coisas sobre os modelos: o endereço de cada adaptador e o contrato. O contrato tem duas rotas. A primeira identifica o adaptador e o tipo de análise que ele faz. A segunda recebe a imagem e um conjunto de parâmetros que o painel conhece, como o contorno da área, a área em hectares e a resolução da imagem, e devolve um resultado com a métrica, o valor, a unidade e, opcionalmente, a margem de erro, os pontos detectados, uma imagem com as marcações, a origem do número e avisos do modelo. Como todo resultado tem a mesma forma, o servidor trata qualquer modelo da mesma maneira: a série histórica de uma área é a sequência de valores no tempo.

<figure>
<p class="titulo-ilustracao">Figura 1 – Componentes do sistema</p>
<img src="../img/arquitetura.svg" style="width: 80%">
<p class="fonte">Fonte: elaborada pelo autor (2026).</p>
</figure>

Quando o usuário pede uma nova leitura de uma área, o servidor baixa a imagem que cobre a área, monta o recorte e registra a análise na fila, que é uma tabela do próprio banco. Um trabalhador retira a análise mais antiga da fila, envia a imagem ao adaptador correspondente, valida a resposta contra o contrato e grava o resultado no histórico da área. A interface consulta o estado da análise até a conclusão. Usar uma tabela como fila dispensa um serviço adicional de mensagens, ao custo de não haver nova tentativa automática em caso de falha.

### 4.2 Leitura mensal, indicadores e alertas

O painel foi projetado para o modo como as áreas são de fato acompanhadas: as áreas são fixas e cada uma recebe uma leitura por mês, feita sobre a imagem mais recente. Se houver mais de uma análise no mês, vale a última. A partir da série mensal, o servidor calcula, para cada área, a comparação com o mês anterior, em valor e em percentual, a projeção dos três meses seguintes e os indicadores do Quadro 2. A projeção prolonga a reta ajustada às leituras por regressão linear simples (Montgomery; Runger, 2021) e nunca é negativa. É uma extrapolação, válida enquanto o ritmo recente se mantém, e por isso é apresentada como projeção, e não como previsão.

A densidade planejada, o volume de madeira por árvore, a capacidade do reservatório e o consumo diário de irrigação são configurados por área. O volume padrão de 0,14 m³ por árvore deriva da produtividade média de 34,4 m³ por hectare ao ano (IBÁ, 2026), num ciclo de sete anos e com 1.667 árvores por hectare, e é apresentado como estimativa ajustável. Os limiares do Quadro 2 são escolhas de projeto, a calibrar com um profissional da área.

Todo indicador em atenção ou crítico gera um alerta, escrito como uma frase com o nome da área, o fato e a ação recomendada, por exemplo: "Talhão 7 perdeu 3% das árvores desde outubro. Verificar em campo." Os alertas são ordenados pela gravidade.

<p class="titulo-ilustracao">Quadro 2 – Indicadores calculados e limiares de alerta</p>

| Área | Indicador | Cálculo | Atenção | Crítico |
|---|---|---|---|---|
| Talhão | Falhas de plantio | (planejado − contado) ÷ planejado | 10% ou mais | 25% ou mais |
| Talhão | Variação no mês | contagem atual ÷ contagem anterior | queda acima de 2% | queda acima de 5% |
| Talhão | Madeira estimada | árvores × volume por árvore | – | – |
| Reservatório | Nível | volume ÷ capacidade | abaixo de 50% | abaixo de 25% |
| Reservatório | Autonomia | volume ÷ consumo diário | menos de 30 dias | menos de 10 dias |
| Reservatório | Meses até esvaziar | autonomia em meses | menos de 3 | menos de 1 |

<p class="fonte">Fonte: elaborado pelo autor (2026).</p>

### 4.3 Reservatórios e chuva

Para os reservatórios, o painel cruza as leituras com a chuva da região, obtida de um serviço público de dados meteorológicos (Open-Meteo, 2026) para o ponto central de cada área. Cada aumento de volume entre duas leituras é tratado como uma recarga e comparado com a chuva acumulada no mesmo intervalo, o que produz uma razão de metros cúbicos ganhos por milímetro de chuva, própria de cada reservatório. Com essa razão e a previsão de chuva dos sete dias seguintes, o painel estima quanto cada dia de chuva deve repor e em quantos dias a data prevista de esvaziamento é adiada. Sem acesso à internet, essa seção informa a indisponibilidade e o restante do painel continua funcionando.

### 4.4 Interface

A interface tem três telas: o painel, o mapa com as áreas e o histórico de análises. O painel, mostrado na Figura 2, é dividido em duas abas, uma para os talhões e outra para os reservatórios, cada uma com seus alertas, três números principais com a variação em relação ao mês anterior, uma tabela por área e um gráfico com uma linha por área e a projeção tracejada dos três meses seguintes.

Três decisões de projeto orientaram a interface. A primeira é que todo número vem acompanhado de sua leitura: a variação desde o mês anterior, a situação em texto e não apenas em cor, e uma frase que explica o que o valor representa. A segunda é a ordem de leitura, do geral ao particular: primeiro o que exige ação, depois o conjunto, depois cada área. A terceira é que o usuário nunca escolhe o tipo de análise: cada tipo de área aceita uma única análise, e a tela oferece apenas o botão de nova leitura.

Na tela do mapa, as áreas podem ser desenhadas ou importadas de uma planilha CSV com as coordenadas dos vértices, no formato que os programas de planilha exportam no Brasil, com pré-visualização e indicação de erros antes do cadastro. Ao selecionar uma área, a tela mostra a comparação do mês, o gráfico da série com a projeção, a tabela mensal, os indicadores e as últimas análises. A Figura 3 mostra essa tela para um reservatório, com a previsão de chuva e de enchimento.

### 4.5 Integração do modelo de contagem de eucalipto

Durante os três primeiros ciclos, os dois tipos de análise foram atendidos por simuladores que seguem o contrato, o que permitiu desenvolver e testar o painel sem depender dos modelos. No quarto ciclo, outro integrante do grupo disponibilizou o seu modelo de contagem, um pacote em Python que localiza cada copa numa imagem de alta resolução, mede a direção e o espaçamento das linhas de plantio e marca as falhas. Para ligá-lo ao painel foi escrito um adaptador de cerca de duzentas linhas, que recebe a imagem e o contorno do talhão, chama a função de contagem do pacote e converte a resposta para o formato do contrato. A troca do simulador pelo adaptador exigiu apenas a alteração do endereço na configuração. Para aproveitar o que o modelo oferece, o contrato ganhou três campos opcionais: o contorno da área, entre os parâmetros, e a origem do número e os avisos do modelo, no resultado. O simulador de reservatório continuou funcionando sem alteração.

<figure>
<p class="titulo-ilustracao">Figura 2 – Painel, aba dos talhões de eucalipto, com dados de demonstração</p>
<img src="../img/painel-eucalipto.png" style="width: 82%">
<p class="fonte">Fonte: elaborada pelo autor (2026).</p>
</figure>

## 5 RESULTADOS E DISCUSSÃO

### 5.1 Verificação funcional

O sistema tem 76 testes unitários, que cobrem o cálculo dos indicadores, da projeção, das recargas, do cruzamento com a chuva e a leitura das planilhas, e oito testes de ponta a ponta, executados no navegador contra o sistema completo, que cobrem os fluxos principais, do desenho de uma área à nova leitura. Todos são aprovados na versão descrita neste artigo. O adaptador do modelo de contagem tem um teste próprio, que usa plantios simulados fornecidos pelo autor do modelo, nos quais o número de árvores é conhecido.

<figure>
<p class="titulo-ilustracao">Figura 3 – Área de um reservatório: comparação mensal, série com projeção e previsão de chuva e enchimento</p>
<img src="../img/area-reservatorio.png" style="width: 78%">
<p class="fonte">Fonte: elaborada pelo autor (2026).</p>
</figure>

### 5.2 Integração com o modelo de contagem

Num plantio simulado de 1,44 ha com espaçamento de 3 × 2 m e imagem de 0,3 m por pixel, o modelo, chamado pelo adaptador, contou 2.248 das 2.280 árvores existentes, diferença de 1,4%, e mediu o espaçamento em 3,01 × 2,01 m. O resultado chegou ao painel com a contagem, a margem de erro, as falhas localizadas e a imagem com as marcações.

Na imagem real que o painel captura, o resultado foi outro. A imagem gratuita disponível para a região de demonstração tem 0,57 m por pixel e não há nível de aproximação maior. Segundo a documentação do modelo, a contagem exige pixel de 0,5 m ou menos, e o erro médio medido pelo seu autor em simulação sobe de 12% com 0,3 m para 20% com 0,5 m. Num talhão de 9,9 ha, o modelo não encontrou as linhas de plantio, com índice de confiança de 0,06 para um mínimo de 0,15, e marcou 2.181 pontos onde a densidade planejada indica cerca de 16,5 mil árvores. Esse comportamento é coerente com a relação entre o tamanho da copa e o do pixel descrita por Ke e Quackenbush (2011).

Diante disso, o adaptador aplica uma regra: quando o pixel está acima do limite do modelo e as linhas de plantio não são encontradas, o número do modelo não é exibido. O painel mostra a densidade planejada multiplicada pela área, identificada como referência, e exibe logo abaixo o motivo informado pelo modelo. A decisão segue o princípio de que um painel de apoio à decisão não deve apresentar como leitura um número que o próprio modelo desautoriza.

A integração confirmou a utilidade do contrato em dois sentidos. O painel pôde ser construído e testado antes de o modelo existir, e o modelo foi ligado sem que o fluxo de análise mudasse. Mostrou também o seu limite: o contrato transporta números, mas a interpretação de quando um número merece confiança precisou ser tratada no adaptador e exposta na interface. O modelo de volume de reservatórios não foi entregue até a conclusão deste trabalho, e esse tipo de análise permanece atendido pelo simulador.

### 5.3 Desempenho

A Tabela 1 traz a latência de cada etapa, medida em 17 de novembro de 2026 num computador portátil com processador Intel Core i5-13420H e 32 GB de memória, com todo o sistema em contêineres na mesma máquina.

<p class="titulo-ilustracao">Tabela 1 – Latência por etapa de uma análise, em milissegundos (n = 10 por tipo)</p>

| Etapa | Talhão: mediana | Talhão: percentil 95 | Reservatório: mediana | Reservatório: percentil 95 |
|---|---:|---:|---:|---:|
| Captura da imagem | 174 | 410 | 78 | 340 |
| Espera na fila | 580 | 765 | 647 | 877 |
| Processamento pelo modelo | 396 | 472 | 19 | 55 |
| Total | 1.168 | 1.647 | 735 | 967 |

<p class="fonte">Fonte: elaborada pelo autor (2026).</p>

A espera na fila, de cerca de 0,6 s, decorre do intervalo de um segundo com que o trabalhador consulta a fila, e não da carga. A captura depende da rede e do serviço de imagens. O processamento do talhão é o do modelo real, e o do reservatório, o do simulador. Pelos limites de tempo de resposta de Nielsen (1993), operações entre um e dez segundos pedem indicação de andamento, o que a interface faz ao mostrar o estado de cada análise.

### 5.4 Usabilidade

<mark>[PREENCHER: número de participantes, perfil e período das sessões.]</mark> As tarefas foram: identificar no painel o talhão que exige atenção; ler a madeira estimada e as falhas de um talhão; alterar a densidade planejada de um talhão; importar um talhão por planilha e pedir uma leitura; localizar a análise mais antiga de um talhão; e excluir o talhão importado. A Tabela 2 resume o desempenho por tarefa.

<p class="titulo-ilustracao">Tabela 2 – Desempenho dos participantes por tarefa</p>

| Tarefa | Concluíram sem ajuda | Tempo mediano (s) |
|---|---:|---:|
| T1 Talhão em atenção | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |
| T2 Madeira e falhas | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |
| T3 Densidade planejada | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |
| T4 Importar e analisar | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |
| T5 Análise mais antiga | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |
| T6 Excluir o talhão | <mark>[PREENCHER]</mark> | <mark>[PREENCHER]</mark> |

<p class="fonte">Fonte: elaborada pelo autor (2026).</p>

<mark>[PREENCHER: pontuação SUS média, desvio padrão, mínima e máxima; comparação com a referência de 68 pontos (Sauro, 2011) e com as faixas de Bangor, Kortum e Miller (2008, 2009); principais problemas observados, com o número de participantes em que cada um apareceu; correções feitas a partir deles.]</mark>

### 5.5 Limitações

Os dados de demonstração são simulados: as séries mensais foram geradas para produzir casos dentro do esperado, em atenção e críticos, e servem para avaliar a interface, não a situação de uma propriedade real. A contagem de árvores sobre imagem real não pôde ser demonstrada com a imagem gratuita, e o modelo de reservatórios não foi integrado. A projeção é uma extrapolação linear e os limiares não foram calibrados por um especialista. A amostra da avaliação de usabilidade é pequena e de conveniência, e o moderador foi o próprio autor. O sistema atende a um único usuário, sem autenticação.

## 6 CONSIDERAÇÕES FINAIS

Este trabalho respondeu à pergunta proposta com um painel web que recebe, por um contrato de duas rotas, os números devolvidos por modelos de análise de imagem feitos por pessoas diferentes e os transforma em comparação mensal, projeção de três meses, indicadores e alertas acompanhados da ação recomendada. O contrato permitiu desenvolver e testar o painel antes de os modelos existirem e, depois, ligar o modelo de contagem de árvores de outro integrante do grupo sem alteração do fluxo de análise.

A integração trouxe o achado menos esperado do trabalho. O obstáculo para exibir uma contagem real não esteve no painel nem no modelo, mas na imagem: com 0,57 m por pixel, o modelo não separa as copas, e o painel passou a informar essa condição ao usuário em vez de exibir um número sem validade. O acompanhamento mensal por contagem direta depende, portanto, de imagens com pixel de 0,5 m ou menos. <mark>[PREENCHER: uma ou duas frases com a conclusão da avaliação de usabilidade.]</mark>

Como trabalhos futuros, registram-se: o envio, por área, de imagens de maior resolução, com a escala informada, para que o modelo de contagem opere em condições adequadas; a integração do modelo de reservatórios; a calibração dos limiares com um profissional da área; o controle de acesso por usuário; e a repetição da avaliação de usabilidade com produtores rurais.

<h2 class="centro">REFERÊNCIAS</h2>

<div class="referencias">

BANGOR, A.; KORTUM, P. T.; MILLER, J. T. An empirical evaluation of the System Usability Scale. **International Journal of Human-Computer Interaction**, v. 24, n. 6, p. 574-594, 2008. DOI: 10.1080/10447310802205776.

BANGOR, A.; KORTUM, P. T.; MILLER, J. T. Determining what individual SUS scores mean: adding an adjective rating scale. **Journal of Usability Studies**, v. 4, n. 3, p. 114-123, 2009.

BROOKE, J. SUS: a "quick and dirty" usability scale. *In*: JORDAN, P. W. *et al.* (ed.). **Usability evaluation in industry**. London: Taylor & Francis, 1996. p. 189-194.

EMBRAPA FLORESTAS. **Perguntas e respostas**: eucalipto. Colombo: Embrapa Florestas, 2026. Disponível em: https://www.embrapa.br/web/florestas/eucalipto/perguntas-e-respostas. Acesso em: 20 out. 2026.

ESRI. **World Imagery**. ArcGIS Hub, 2026. Disponível em: https://hub.arcgis.com/datasets/esri::world-imagery/about. Acesso em: 16 out. 2026.

HEVNER, A. R.; MARCH, S. T.; PARK, J.; RAM, S. Design science in information systems research. **MIS Quarterly**, v. 28, n. 1, p. 75-105, 2004. DOI: 10.2307/25148625.

IBÁ. **Setor de florestas plantadas fatura R$ 240 bilhões e bate recordes**. Indústria Brasileira de Árvores, 7 maio 2026. Disponível em: https://iba.org/comunicacao/iba-na-midia/noticias/setor-de-florestas-plantadas-fatura-r-240-bilhoes-e-bate-recordes/. Acesso em: 20 out. 2026.

INPE. **Câmeras imageadoras**: CBERS 04A. Instituto Nacional de Pesquisas Espaciais, 2026a. Disponível em: https://www.gov.br/inpe/pt-br/programas/cbers/sobre-o-cbers-1/cbers-04a/cameras-imageadoras. Acesso em: 16 out. 2026.

INPE. **INPE STAC Server**: catálogo do Brazil Data Cube. Instituto Nacional de Pesquisas Espaciais, 2026b. Disponível em: https://data.inpe.br/bdc/stac/v1. Acesso em: 20 out. 2026.

ISO. **ISO 9241-11:2018**: ergonomics of human-system interaction: part 11: usability: definitions and concepts. Geneva: International Organization for Standardization, 2018.

KE, Y.; QUACKENBUSH, L. J. A review of methods for automatic individual tree-crown detection and delineation from passive remote sensing. **International Journal of Remote Sensing**, v. 32, n. 17, p. 4725-4747, 2011. DOI: 10.1080/01431161.2010.494184.

LOURENÇO, D. F.; CARMONA, E. V.; LOPES, M. H. B. M. Tradução e adaptação transcultural da System Usability Scale para o português do Brasil. **Aquichan**, v. 22, n. 2, e2228, 2022. DOI: 10.5294/aqui.2022.22.2.8.

MONTGOMERY, D. C.; RUNGER, G. C. **Estatística aplicada e probabilidade para engenheiros**. 7. ed. Rio de Janeiro: LTC, 2021.

NIELSEN, J. **Usability engineering**. Boston: Academic Press, 1993.

NIELSEN, J. **Why you only need to test with 5 users**. Nielsen Norman Group, 18 mar. 2000. Disponível em: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/. Acesso em: 20 out. 2026.

OPEN-METEO. **Weather Forecast API**. 2026. Disponível em: https://open-meteo.com/en/docs. Acesso em: 20 out. 2026.

OPENAPI INITIATIVE. **OpenAPI Specification v3.1.0**. 15 fev. 2021. Disponível em: https://spec.openapis.org/oas/v3.1.0.html. Acesso em: 16 out. 2026.

OPENSTREETMAP WIKI. **Zoom levels**. 2026. Disponível em: https://wiki.openstreetmap.org/wiki/Zoom_levels. Acesso em: 16 out. 2026.

PARNAS, D. L. On the criteria to be used in decomposing systems into modules. **Communications of the ACM**, v. 15, n. 12, p. 1053-1058, 1972. DOI: 10.1145/361598.361623.

PEFFERS, K.; TUUNANEN, T.; ROTHENBERGER, M. A.; CHATTERJEE, S. A design science research methodology for information systems research. **Journal of Management Information Systems**, v. 24, n. 3, p. 45-77, 2007. DOI: 10.2753/MIS0742-1222240302.

PEKEL, J.-F.; COTTAM, A.; GORELICK, N.; BELWARD, A. S. High-resolution mapping of global surface water and its long-term changes. **Nature**, v. 540, n. 7633, p. 418-422, 2016. DOI: 10.1038/nature20584.

POSTGRESQL GLOBAL DEVELOPMENT GROUP. **SELECT**: the locking clause. PostgreSQL documentation, 2026. Disponível em: https://www.postgresql.org/docs/current/sql-select.html. Acesso em: 16 out. 2026.

ROSE, D. C. *et al.* Decision support tools for agriculture: towards effective design and delivery. **Agricultural Systems**, v. 149, p. 165-174, 2016. DOI: 10.1016/j.agsy.2016.09.009.

SARIKAYA, A.; CORRELL, M.; BARTRAM, L.; TORY, M.; FISHER, D. What do we talk about when we talk about dashboards? **IEEE Transactions on Visualization and Computer Graphics**, v. 25, n. 1, p. 682-692, 2019. DOI: 10.1109/TVCG.2018.2864903.

SAURO, J. **A practical guide to the System Usability Scale**: background, benchmarks & best practices. Denver: Measuring Usability LLC, 2011.

SOUZA JR., C. M. *et al.* Reconstructing three decades of land use and land cover changes in Brazilian biomes with Landsat archive and Earth Engine. **Remote Sensing**, v. 12, n. 17, 2735, 2020. DOI: 10.3390/rs12172735.

ZHAI, Z.; MARTÍNEZ, J. F.; BELTRAN, V.; MARTÍNEZ, N. L. Decision support systems for agriculture 4.0: survey and challenges. **Computers and Electronics in Agriculture**, v. 170, 105256, 2020. DOI: 10.1016/j.compag.2020.105256.

</div>
