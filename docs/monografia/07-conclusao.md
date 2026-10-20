# 7 Conclusão e trabalhos futuros

> Estado: rascunho. As afirmações sobre OE5 e sobre o erro do baseline dependem dos resultados pendentes do Capítulo 6 e devem ser reescritas após as medições.

## 7.1 Retomada da pergunta de pesquisa

A pergunta que orientou este trabalho foi: como projetar uma plataforma que acople modelos de análise de imagem desenvolvidos de forma independente a uma única interface de apoio à decisão, sem que cada modelo precise conhecer a plataforma?

A resposta construída e avaliada tem três partes. Primeiro, um contrato mínimo, com duas rotas HTTP, em que o modelo declara quem é e recebe uma imagem com parâmetros, devolvendo um resumo numérico genérico, detecções opcionais e uma sobreposição opcional. Segundo, um núcleo que descobre os modelos em tempo de execução, enfileira o trabalho em uma tabela do próprio banco, processa com um trabalhador que bloqueia linhas com `FOR UPDATE SKIP LOCKED` e trata qualquer tipo de análise como uma série temporal de um valor. Terceiro, uma interface que transforma a série em tendência, projeção e indicadores com limiares configurados pelo produtor, sobre um mapa em que o talhão é desenhado e a captura da imagem é automática.

Com esse arranjo, um modelo não conhece nada da plataforma além do contrato, e a plataforma não conhece nada do modelo além do contrato. A evidência é que os tipos café e reservatório foram adicionados sem nenhuma linha alterada no núcleo do pipeline, e que o adaptador real de eucalipto substituiu o simulado da mesma forma.

## 7.2 Síntese por objetivo

**OE1, contrato.** O contrato em `contracts/adapter.openapi.yaml` tem duas rotas e um esquema de resultado genérico. Três adaptadores o implementam, um em OpenCV e dois simulados, todos em menos de cem linhas de Python. O núcleo valida cada resposta contra o esquema, e uma resposta fora do contrato é registrada como falha, nunca como resultado.

**OE2, pipeline assíncrono.** A rota de análise responde `202` imediatamente, a tabela `analyses` guarda quatro estados e três marcos de tempo, o trabalhador consome a fila de forma atômica e o frontend acompanha por polling que se desliga em repouso. O bench mede cada etapa.

**OE3, interface.** Três vistas, mapa com desenho de polígono e overlay das detecções, gráfico de série com projeção tracejada até o alvo, painel com tiles, alertas e sparklines, e uma frase de interpretação por métrica.

**OE4, extensibilidade.** Zero linhas alteradas no núcleo para o pipeline de cada tipo novo. A interpretação de domínio, indicadores e rótulos, exige um `case` e duas entradas de dicionário, localizados em dois arquivos e sem efeito sobre os tipos existentes. Essa distinção entre dois níveis é, ela mesma, um resultado do trabalho: a extensibilidade por contrato cobre o transporte e o histórico, não o significado.

**OE5, usabilidade e desempenho.** `[RESULTADO PENDENTE: uma frase com a média do SUS e sua posição em relação a 68, e uma frase com a mediana do tempo total por tipo e o custo da fila]`

**Baseline de eucalipto.** `[RESULTADO PENDENTE: uma frase com o erro relativo medido e sua direção]`

## 7.3 Limitações

As limitações estão distribuídas pelo texto e são reunidas aqui.

- A plataforma roda com um único trabalhador no mesmo processo da API. Um job interrompido por queda do processo fica em `running` sem recuperação automática.
- A fonte de imagens padrão é um serviço comercial de tiles, com data e resolução não controláveis e licença restrita a uso não comercial. A integração da cena CBERS-4A como servidor de tiles não foi concluída.
- O baseline de eucalipto depende de um diâmetro de copa fixo de 5 m e de uma separação verde/não verde por índice de cor, e por isso é sensível a plantios jovens, sub-bosque e sombras.
- A projeção é uma reta ajustada por mínimos quadrados à série do talhão. Ela não considera sazonalidade, clima ou manejo, e deve ser lida como "no ritmo atual".
- Os tipos café e reservatório são simulados. Os limiares de seus indicadores são escolhas de demonstração, não critérios agronômicos validados.
- Não há autenticação. Qualquer pessoa com acesso à rede da máquina pode criar, analisar e excluir talhões.
- A avaliação de usabilidade usa uma amostra pequena de estudantes e professores, e o bench roda em uma única máquina.

## 7.4 Trabalhos futuros

**Modelo preditivo.** Substituir a projeção linear por um modelo que incorpore sazonalidade e variáveis climáticas, mantendo a projeção linear como referência de comparação. A série por talhão já está armazenada com data e valor, e a rota de insights é o ponto único de troca.

**Múltiplos trabalhadores e fila distribuída.** A instrução SQL do trabalhador já é segura para vários consumidores. O próximo passo é mover o trabalhador para um processo separado, adicionar recuperação de jobs presos em `running` por tempo limite e, se o volume justificar, migrar para BullMQ com Redis e as imagens para um serviço de objetos compatível com S3. O custo de cada etapa é incremental, e nenhuma delas altera o contrato.

**CBERS-4A como fonte.** Servir a cena do INPE como tiles XYZ, com `titiler` ou `gdal2tiles`, e apontar `TILE_URL_TEMPLATE` para ela. Isso daria data e licença conhecidas à imagem e permitiria usar a banda do infravermelho próximo em índices de vegetação mais robustos que o ExG. A resolução de 2 m exige rever o tamanho de copa em pixels no baseline.

**Integração dos modelos dos colegas.** Cada modelo entra como um contêiner que implementa o contrato. O trabalho de integração é escrever o adaptador, não alterar a plataforma. Se um modelo real de café ou de reservatório for entregue, ele substitui o stub da mesma forma que o OpenCV substituiu o stub de eucalipto.

**Interpretação configurável por dados.** Mover os limiares e rótulos do nível 2 para um arquivo de configuração por tipo, lido no boot, de modo que adicionar um tipo com indicadores também não exija código.

**Autenticação e multiusuário.** Associar talhões a usuários, proteger as rotas e isolar os dados. Isso é pré-requisito para qualquer implantação fora da máquina do produtor.

**Baseline mais forte.** Avaliar o DeepForest (WEINSTEIN et al., 2020) como segundo adaptador para o mesmo tipo `eucalyptus_count`, o que exigiria permitir mais de um adaptador por tipo, com seleção pelo usuário, uma extensão pequena do registro.

## 7.5 Considerações finais

O trabalho partiu de uma restrição, a possibilidade de que nenhum modelo dos colegas fosse entregue, e transformou essa restrição em critério de projeto. A plataforma ficou completa com um modelo real e dois simulados, e a arquitetura garante que a troca de um simulado por um real é uma operação de implantação, não de desenvolvimento. Esse é o resultado central: a separação entre quem produz o número e quem o interpreta, mediada por um contrato que cabe em uma página.
