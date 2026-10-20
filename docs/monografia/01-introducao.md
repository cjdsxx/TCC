# 1 Introdução

> Estado: rascunho. Revisar e assumir cada frase antes de incorporar ao texto final.

## 1.1 Contexto

O monitoramento de propriedades rurais por imagem deixou de depender exclusivamente de visitas a campo. Satélites de observação da Terra com distribuição aberta, como o CBERS-4A, operado pelo Instituto Nacional de Pesquisas Espaciais (INPE) em parceria com a China, oferecem imagens com resolução espacial de 2 m na banda pancromática e 8 m nas bandas multiespectrais da câmera WPM, com revisita de 31 dias (INPE, 2026b). Serviços de mapas comerciais, por sua vez, disponibilizam mosaicos de imagens de satélite em esquema de tiles com resolução submétrica em grande parte do território, ainda que sem controle sobre a data de aquisição. Com essa oferta, tornou-se viável que um produtor observe, a partir de um navegador, a evolução de um talhão de eucalipto, de uma lavoura de café ou de um reservatório de irrigação ao longo das semanas.

A extração de informação útil dessas imagens, contudo, depende de modelos de visão computacional que são, por natureza, especializados. Contar árvores em um plantio florestal, estimar a fração de frutos maduros em uma lavoura ou medir o volume de um reservatório são problemas distintos, com técnicas, conjuntos de dados e equipes diferentes. Em um contexto acadêmico, é comum que cada modelo seja desenvolvido de forma independente, em Python, com bibliotecas como OpenCV ou redes neurais treinadas, e que os integrantes de cada frente conheçam pouco ou nada do sistema que vai consumir o resultado.

Esse cenário caracteriza o trabalho aqui relatado. Um grupo de estudantes desenvolve, em paralelo, modelos de análise de imagem para três cultivos ou ativos rurais. A este trabalho coube a plataforma que recebe as imagens, aciona os modelos, guarda o histórico e apresenta os resultados a quem toma decisão na propriedade. A premissa de projeto, registrada desde o planejamento, é que a plataforma deve ficar completa mesmo que nenhum dos modelos dos colegas seja entregue no prazo. Por isso, apenas o modelo de contagem de eucalipto é esperado como real, e, ainda assim, a plataforma traz um baseline próprio para esse tipo de análise. Os tipos de café e reservatório entram como adaptadores simulados, cuja função é demonstrar a extensibilidade da arquitetura.

## 1.2 Problema

Integrar modelos heterogêneos a uma única interface costuma gerar acoplamento. Quando o núcleo do sistema conhece os detalhes de cada modelo, seja o formato do resultado, seja a biblioteca usada, seja a linguagem, cada novo modelo exige alteração do núcleo, e cada alteração do núcleo arrisca quebrar os modelos já integrados. Em equipes independentes, com prazos descasados, esse acoplamento se traduz em bloqueio mútuo: a plataforma não avança sem o modelo, e o modelo não é testado sem a plataforma.

O problema tratado neste trabalho é, portanto, o seguinte: como projetar uma plataforma que acople modelos de análise de imagem desenvolvidos de forma independente a uma única interface de apoio à decisão, sem que cada modelo precise conhecer a plataforma e sem que a plataforma precise ser alterada para cada modelo novo?

## 1.3 Pergunta de pesquisa

Como projetar uma plataforma que acople modelos de análise de imagem desenvolvidos de forma independente a uma única interface de apoio à decisão, sem que cada modelo precise conhecer a plataforma?

## 1.4 Objetivos

### 1.4.1 Objetivo geral

Projetar, implementar e avaliar uma plataforma web extensível para análise de imagens orbitais no monitoramento de propriedades rurais, com estudo de caso em contagem de árvores de eucalipto.

### 1.4.2 Objetivos específicos

| Código | Objetivo | Evidência prevista |
|---|---|---|
| OE1 | Definir um contrato de integração, descrito em OpenAPI, que qualquer modelo de análise implementa | Arquivo `contracts/adapter.openapi.yaml` e Capítulo 4 |
| OE2 | Implementar um pipeline assíncrono de análise com fila, acompanhamento de status e histórico | API, tabela de jobs e medições do Capítulo 6 |
| OE3 | Construir uma interface com mapa georreferenciado, gráficos e série histórica por talhão | Frontend e capturas de tela do Capítulo 5 |
| OE4 | Validar a extensibilidade plugando três tipos de análise, um real e dois simulados | Contagem de linhas alteradas no núcleo para adicionar cada tipo, com meta igual a zero |
| OE5 | Avaliar usabilidade, com o questionário SUS, e desempenho, com latência por etapa | Capítulo 6 |

## 1.5 Justificativa

A relevância prática está no monitoramento rural de baixo custo. Imagens públicas ou de uso gratuito, somadas a modelos clássicos de visão computacional, permitem que uma pequena propriedade acompanhe indicadores como densidade de árvores por hectare, falhas de plantio, ponto de colheita e autonomia de um reservatório sem equipamento próprio de sensoriamento. A plataforma transforma uma contagem bruta em indicador interpretado, com limiar configurado pelo próprio produtor, e em uma projeção de tendência calculada sobre a série histórica.

A relevância técnica está na separação entre a plataforma e os modelos. O contrato de adaptador, com apenas duas rotas HTTP, aplica o princípio de ocultação de informação de Parnas (1972): o núcleo conhece a interface, nunca a implementação. A escolha de uma fila implementada sobre a própria tabela de análises no PostgreSQL, com a cláusula `FOR UPDATE SKIP LOCKED`, evita dois serviços de infraestrutura adicionais e documenta o caminho de evolução quando houver múltiplos trabalhadores. Essas decisões são discutidas com seus trade-offs no Capítulo 4.

A relevância metodológica está no uso de Design Science Research (DSR) conforme Hevner et al. (2004) e Peffers et al. (2007): o artefato é a plataforma, e o rigor vem de uma avaliação que mede extensibilidade por contagem de linhas alteradas, desempenho por latência em cada etapa do pipeline, usabilidade pelo SUS e erro do baseline por comparação com contagem manual.

## 1.6 Delimitação

Este trabalho delimita-se ao seguinte:

- A plataforma é executada localmente, por Docker Compose, com um único usuário e um único trabalhador de análises. Autenticação multiusuário, implantação em nuvem e fila distribuída estão fora de escopo e são registradas como trabalhos futuros.
- A fonte de imagens em uso é um serviço de tiles de satélite (Esri World Imagery), configurável por variável de ambiente. A cena CBERS-4A é tratada como fonte científica de referência no texto, mas a integração do GeoTIFF do INPE como servidor de tiles não foi concluída até a data deste rascunho.
- O modelo de eucalipto é um baseline clássico, sem aprendizado de máquina, baseado em índice de vegetação, limiar de Otsu e transformada de distância. Treinamento de modelo próprio está fora de escopo.
- A projeção apresentada ao usuário é uma extrapolação linear da série histórica de cada talhão. Não se trata de modelo preditivo, e o texto evita esse termo.
- Os tipos café e reservatório são adaptadores simulados, que devolvem resultados sintéticos determinísticos. Eles existem para validar o contrato e a extensibilidade, não para produzir medidas reais.

## 1.7 Organização do texto

O Capítulo 2 apresenta o referencial teórico: sensoriamento remoto e imagens orbitais públicas, visão computacional aplicada ao rural, arquitetura de integração, Design Science Research e avaliação de usabilidade. O Capítulo 3 descreve a metodologia, com as etapas de DSR aplicadas ao projeto e os instrumentos de avaliação. O Capítulo 4 detalha a arquitetura proposta: o contrato de adaptador, a descoberta de modelos, o fluxo de uma análise, o modelo de dados, o cálculo de indicadores e as decisões de projeto. O Capítulo 5 descreve a implementação: stack, estrutura do repositório, o baseline de eucalipto, os adaptadores simulados, o frontend e os testes. O Capítulo 6 apresenta a avaliação de extensibilidade, desempenho, usabilidade e erro do baseline. O Capítulo 7 retoma a pergunta de pesquisa, sintetiza os resultados por objetivo, discute limitações e aponta trabalhos futuros.
