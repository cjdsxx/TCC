# Contexto do artigo-modelo: Talhão Vista

Este é o contexto do projeto que a skill `paper-writing` exige antes de qualquer seção. Ele fixa o que o artigo-modelo afirma, com que evidência e com que palavras. Vale para o `artigo.tex` de 24/11/2026.

No passo 4 do roteiro você escreve o seu, em `docs/artigo/project_context.md`, com as suas palavras. Leia este arquivo só depois, para comparar os fatos.

## Identidade

**Frase de identidade.** Este artigo mostra que um painel recebe, por um contrato de duas rotas, o resultado de um modelo de análise de imagem feito por outra pessoa e o converte em leituras mensais com comparação, projeção e alerta. Ligar o primeiro modelo custou um adaptador de 190 linhas e 47 linhas alteradas no painel, sem mudança na fila nem no fluxo de análise.

**Problema e quem é afetado.** Quem administra uma propriedade com talhões de eucalipto e reservatórios de irrigação recebe de um modelo um número isolado, que não diz se é preciso agir. Quem constrói o painel depende de modelos escritos por outras pessoas, em outros prazos.

**O que o leitor guarda depois de 60 segundos.** O painel recebe todo modelo pela mesma forma de resultado e acompanha cada área por uma leitura mensal. O que é próprio de cada modelo fica no adaptador.

**Ideia central em poucas palavras.** Contrato de duas rotas e leitura mensal.

## Destino

- **Onde:** artigo de TCC de Engenharia de Sistemas, do tipo desenvolvimento de sistema.
- **Prazo:** 1º/12/2026.
- **Limite:** 10 a 12 páginas (confirmar com o orientador se as referências contam). O artigo-modelo tem 9.
- **Formato:** IEEEtran, conferência, A4, duas colunas, em português, com resumo e abstract.
- **Tipo de artigo:** construção de um sistema. A avaliação precisa mostrar que o sistema funciona, quanto custa e onde para de funcionar.

## Contribuições, como afirmações com evidência

### C1 Integração (seção V-A)
Ligamos ao painel o modelo de contagem de outro integrante do grupo com um adaptador de 190 linhas, dois campos opcionais novos no contrato e 47 linhas alteradas no painel. A fila e o fluxo de análise permaneceram iguais.
- **Evidência:** commits `6749ef8` e `577c248`; `adapters/eucalyptus-marcelo/main.py`; `contracts/adapter.openapi.yaml`.
- **Situação:** FORTE para um modelo. Não generalizar para "qualquer modelo".

### C2 Limite do pixel (seção V-B)
Num plantio sintético, o modelo conta com pixel de até 0,5 m e deixa de encontrar as linhas de plantio a partir de 0,6 m. Na imagem real que o painel captura, de 0,57 m por pixel, o modelo também não as encontra, e o adaptador devolve um número de referência.
- **Evidência:** `apoio/experimento-pixel-2026-11-24.txt`; Figura 4; `apoio/niveis-de-aproximacao-2026-11-24.txt`.
- **Situação:** FORTE no plantio sintético. Na imagem real, um talhão de 9,9 ha. O artigo não separa o efeito do pixel do efeito de a imagem ser real.

### C3 Verificação e custo (seções V-C e V-D)
Os cálculos e os fluxos passam em 76 testes unitários e oito de ponta a ponta, e uma análise de talhão leva 1,2 s na mediana de dez medições.
- **Evidência:** saída dos comandos de teste; `apoio/medicao-latencia-2026-11-17.json`.
- **Situação:** FORTE, com ressalva. A latência do talhão foi medida no caso em que o adaptador devolve a referência, numa só máquina, uma análise por vez.

### C4 Usabilidade (seção V-E)
- **Evidência:** sessões de avaliação.
- **Situação:** FALTANDO. Sem os dados reais, a afirmação não entra no texto.

## Enquadramento

- **Trabalhos mais próximos:**
  1. Plataformas públicas de monitoramento por satélite (Global Surface Water Explorer, MapBiomas). Nelas a interface de consulta acompanha os mapas do próprio projeto. Aqui os modelos são de outras pessoas e chegam em prazos diferentes.
  2. Padrão OGC API - Processes, que define uma interface web para oferecer tarefas computacionais como processos. O painel precisa de uma única operação por modelo e adota um contrato menor.
  3. Sistemas de apoio à decisão na agricultura. A literatura lista fatores de adoção; o trabalho aplica um deles, a facilidade de uso, ao projeto da interface.
- **Frase de posição:** o Talhão Vista separa o painel dos modelos por um contrato de duas rotas; em troca, não produz análise de imagem própria e depende da qualidade de cada modelo que recebe.
- **O que o trabalho não faz:** não avalia a precisão dos modelos, não compara o painel com outro painel, não usa dados de uma propriedade real.

## Mapa de termos (um nome por conceito)

| Termo | Significado | Não usar como sinônimo |
|---|---|---|
| Talhão Vista | o painel mais os adaptadores | plataforma, sistema |
| painel | a interface web e o servidor juntos | dashboard |
| interface web | o que o usuário vê; tem três telas | interface (sozinho, reservado para interface HTTP), front-end |
| servidor | a API, o trabalhador e o banco de dados | back-end |
| trabalhador | processo do servidor que executa as análises | worker |
| adaptador | serviço que traduz um modelo para o contrato | conector, módulo, wrapper |
| simulador | adaptador que segue o contrato sem ter um modelo | stub, mock |
| contrato | as duas rotas e a forma do resultado | API, protocolo |
| modelo | modelo de análise de imagem, feito por outra pessoa | algoritmo, rede |
| área | talhão ou reservatório acompanhado pelo painel | parcela, polígono |
| análise | uma execução do modelo sobre a imagem de uma área | processamento, tarefa |
| leitura mensal | a última análise concluída de uma área em um mês | medição, registro |
| interpretação | o que acompanha o número na tela: variação, situação, frase | leitura |
| indicador | valor calculado a partir da série de leituras mensais | métrica, índice |
| alerta | frase com a área, o fato e a ação recomendada | aviso |
| aviso | texto que o adaptador devolve sobre o resultado | alerta |
| referência | densidade planejada vezes a área, devolvida no lugar da contagem | estimativa |
| tamanho do pixel | metros por pixel da imagem | resolução, escala |
| plantio sintético | imagem gerada pelo pacote do modelo, com número de árvores conhecido | plantio simulado |
| séries de demonstração geradas | os dados das áreas de demonstração | dados simulados |
| falha de plantio | cova vazia no talhão | falha (para análise, usar erro) |
| resumo | a primeira tela, que a interface web chama de Painel | painel (como tela) |

Contagens fixas: duas rotas; três blocos e dois serviços externos; quatro ciclos; dez indicadores, cinco com limiar; três telas; seis tarefas de usabilidade.

## Arquitetura das seções

| Seção | Páginas | Afirmação central | Figuras e tabelas |
|---|---|---|---|
| I Introdução | 1 | O painel recebe todo modelo pela mesma forma de resultado e acompanha cada área por uma leitura mensal | Figura 1 |
| II Fundamentação e trabalhos relacionados | 1 | O tamanho do pixel limita a contagem; plataformas publicam os mapas do próprio projeto; o contrato é menor que o padrão existente | nenhuma |
| III Método | 0,5 | Quatro ciclos; uma frente de avaliação por contribuição | Tabela I |
| IV Projeto do sistema | 2,5 | Duas rotas, uma fila, leitura mensal, interpretação junto do número, referência marcada | Figuras 2 e 3, Tabela II |
| V Avaliação | 3 | C1 a C4, uma subseção por afirmação, cada uma com síntese | Figura 4, Tabelas III a V |
| VI Conclusão | 0,5 | Retoma os dois conceitos, o limite do pixel e três trabalhos futuros | nenhuma |

## Decisões fechadas

1. Modelo IEEEtran.
2. A precisão dos modelos fica fora do artigo. O plantio sintético serve para verificar o adaptador e localizar o limite do pixel.
3. Nenhum número de usabilidade entra sem dado real. O protocolo fica no presente até as sessões ocorrerem.
4. Seções de primeiro nível com nome convencional (Introdução, Método, Conclusão), que a banca espera. Subseções com título que afirma.
5. Fundamentação antes do sistema, com os trabalhos relacionados dentro dela.
6. Primeira pessoa do plural.
7. Os números de erro do modelo do colega, ainda não publicados, ficam fora do texto. Do modelo dele o artigo usa o limite de 0,5 m e o mínimo de confiança de 0,15, que aparecem no aviso mostrado ao usuário.

## Perguntas em aberto

1. Dados das sessões de usabilidade.
2. O curso aceita o modelo do IEEE e a primeira pessoa do plural?
3. Como citar o trabalho do colega.
4. Regra do curso para a declaração de uso de IA.
5. Os termos de uso do serviço de imagens permitem baixar e analisar os blocos do mosaico por programa? O artigo diz só que o serviço exige atribuição e restringe o uso comercial.

## Defeitos do sistema que o artigo declara como limitação

1. O resumo não distingue a referência de uma contagem. A leitura mensal e os indicadores usam a referência, e o indicador de falhas de plantio fica em zero num talhão que o modelo não contou. A tela de detalhe chama o número de "Árvores contadas".
2. Autonomia e meses até esvaziar medem o mesmo fato com limiares que não coincidem: 25 dias é atenção na primeira e crítico na segunda. O painel emite só o alerta de meses.
3. O contrato não descreve os parâmetros do pedido.
4. O painel não obtém a data da imagem do mosaico.

## De onde vem cada número

| Número no artigo | Valor | Como refazer | Arquivo bruto |
|---|---|---|---|
| Testes unitários | 76 (47 no servidor, 29 na interface web) | comandos de teste do passo 3 do roteiro | saída do comando |
| Testes de ponta a ponta | 8 | `npx playwright test` em `apps/web` | saída do comando |
| Latência por etapa e até o cliente | Tabela IV | `docker compose exec -e BENCH_RUNS=10 api npm run bench` | `apoio/medicao-latencia-2026-11-17.json` |
| Linhas do adaptador | 190 | `wc -l adapters/eucalyptus-marcelo/main.py` | o próprio arquivo |
| Linhas alteradas no painel e no contrato | 47 em seis arquivos; 10 | `git show --numstat 6749ef8 577c248 -- apps contracts` | histórico do Git |
| Plantio sintético e contagem por tamanho de pixel | Tabela III | comando do passo 3 do roteiro, com `apoio/experimento-pixel.py` | `apoio/experimento-pixel-2026-11-24.txt` |
| Níveis de aproximação do serviço de imagens | nível 18 com 0,57 m; 19 a 21 sem imagem | `python apoio/niveis-de-aproximacao.py` | `apoio/niveis-de-aproximacao-2026-11-24.txt` |
| Confiança e referência na imagem real | 0,06; 16.579 árvores; 9,9 ha | detalhe de uma análise de talhão no painel | Figura 4 |
| Limite de pixel e mínimo de confiança do modelo | 0,5 m; 0,15 | aviso mostrado no detalhe da análise | Figura 4 |
| Indicadores | dez, cinco com limiar | `apps/api/src/insights.ts` | o próprio arquivo |
| Árvores do Talhão 7 e texto do alerta | 18.415; "perdeu 3% das árvores desde out." | resumo do painel com as séries de demonstração | `GET /api/plots/:id/insights` |
| Área de eucalipto e produtividade | 8,1 milhões de ha; 34,4 m³ por ha ao ano | referência da IBÁ | página citada |
| Espaçamentos, ciclo de corte e árvores por hectare | 3 × 2 m e 3 × 3 m; sete anos; 1.667 | referência da Embrapa, perguntas 4, 66 e 67 | página citada |
| Volume padrão por árvore | 0,14 m³ = 34,4 × 7 ÷ 1.667 | conta | não se aplica |
