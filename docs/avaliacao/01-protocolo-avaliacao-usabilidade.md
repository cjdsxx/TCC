# Protocolo de avaliação de usabilidade do Talhão Vista

Instrumento do objetivo específico OE5 (avaliar a usabilidade do painel com SUS) no ciclo de avaliação da Design Science Research. Os resultados entram na seção de avaliação do artigo (`docs/artigo/`). Este documento é o protocolo; o roteiro das tarefas está em `02-roteiro-tarefas.md`, o questionário em `03-questionario-sus.md` e o termo em `04-termo-consentimento.md`.

## 1. Objetivo

Avaliar se uma pessoa sem treinamento prévio consegue, usando o Talhão Vista, ver no resumo qual área exige ação e o que fazer, nos dois tipos de área, mudar uma configuração de talhão e uma de reservatório, pedir uma leitura em cada tipo, cadastrar uma área por planilha e localizar um resultado no histórico. São as oito tarefas do modelo de usuário do artigo, para o tempo observado ficar ao lado do previsto. A usabilidade é entendida conforme a ISO 9241-11 (2018): eficácia (a tarefa foi concluída?), eficiência (quanto tempo e quantos erros?) e satisfação (como a pessoa avalia a experiência?).

Perguntas que a avaliação responde:

1. Qual é a pontuação SUS do sistema e como ela se posiciona em relação às faixas de referência da literatura?
2. Quais tarefas têm menor taxa de conclusão ou maior tempo, e por quê?
3. Quais problemas de interface aparecem de forma recorrente entre participantes?

O que a avaliação não responde: se o sistema é adequado para produtores rurais em campo, se os indicadores agronômicos estão corretos, ou qualquer afirmação estatística sobre uma população. Ver seção 9.

## 2. Participantes

**Quantidade:** 5 a 8. Com 5 participantes, a fórmula de Nielsen e Landauer, divulgada por Nielsen (2000), estima que cerca de 85% dos problemas de usabilidade de um design sejam observados pelo menos uma vez (assumindo probabilidade de descoberta por usuário de 31%). Para a pontuação SUS, Tullis e Stetson (2004) observaram que a conclusão de um estudo se estabiliza por volta de 12 participantes; abaixo disso, a média é um indicativo, não uma medida precisa. Logo: a parte qualitativa (problemas observados) é o resultado mais sólido desta avaliação; a pontuação SUS é complementar.

**Perfil:**

| Grupo | Quantidade alvo | Por quê |
|---|---|---|
| Colegas de curso (Engenharia de Sistemas ou áreas afins) | 3 a 4 | Disponíveis; representam o perfil técnico que poderia operar o sistema |
| Professores | 1 a 2 | Olhar crítico sobre a interface e o fluxo |
| Produtor rural, agrônomo ou técnico agrícola | 1 a 2, se possível | Único grupo próximo ao usuário final; registrar separadamente |

**Critérios de inclusão:** maior de 18 anos; nunca usou o Talhão Vista; não participou do desenvolvimento. **Exclusão:** quem já viu o sistema funcionando por mais de alguns minutos (a tarefa T1 depende da primeira impressão do painel).

**Recrutamento:** convite direto, presencial ou por mensagem, com texto padrão: "Estou avaliando a facilidade de uso de um sistema do meu TCC. Leva uns 25 minutos, é no meu notebook, não precisa saber nada de agricultura nem do sistema. Avalio o sistema, não você." Agendar um participante por horário, com 15 minutos de folga entre sessões para reset do ambiente e anotações.

**Identificação:** cada participante recebe um código P01, P02, ... na ordem das sessões. O nome só aparece no termo de consentimento.

## 3. Materiais

- Notebook do autor com o sistema rodando (seção 4).
- Termo de consentimento impresso, duas vias (`04-termo-consentimento.md`).
- Roteiro de tarefas com folha de observação impressa, uma por participante (`02-roteiro-tarefas.md`).
- Questionário SUS impresso, um por participante (`03-questionario-sus.md`).
- Cronômetro (celular do moderador em modo avião).
- Opcional: gravação de tela com áudio (OBS Studio ou gravador nativo do sistema operacional), só com autorização no termo.
- Planilha `sus-respostas.csv` para transcrição após a sessão.

## 4. Ambiente

| Item | Configuração |
|---|---|
| Máquina | Notebook do autor, mouse externo disponível (o participante escolhe mouse ou touchpad; anotar a escolha) |
| Navegador | Mesmo navegador em todas as sessões (Chrome ou Edge atual), janela maximizada, zoom 100%, sem extensões visíveis, sem outras abas |
| Sistema | `docker compose up -d` com API, worker, PostGIS e os dois adaptadores (eucalipto e reservatório) no ar; frontend em http://localhost:5174 |
| Dados | `docker compose exec api npm run seed -- --reset --hoje=2026-11-25` carrega 2 talhões de eucalipto (Talhão 12 e Talhão 7) e 4 reservatórios (Sede, Pivô 2, Baixada e Córrego Fundo), ao norte de Itamarandiba, MG, com oito leituras mensais por área, de abril a novembro de 2026 |
| Arquivo da T7 | `talhao-teste.csv` copiado para a área de trabalho do notebook |
| Internet | Necessária: a T5 e a T6 baixam ladrilhos do Esri World Imagery e os reservatórios consultam a chuva na Open-Meteo. Testar a conexão antes de cada sessão |
| Local | Sala silenciosa, participante sentado à frente do notebook, moderador ao lado (não atrás) |

**Reset entre sessões (obrigatório):**

1. Rodar `docker compose exec api npm run seed -- --reset --hoje=2026-11-25`: apaga todas as áreas e análises (inclusive o Talhão Teste da T7 e as leituras da T5 e da T6) e recria as 6 áreas de demonstração no estado do artigo, com as configurações padrão (a T3 e a T4 mudam a densidade do Talhão 7 e o consumo do Reservatório Baixada).
2. Recarregar a página e conferir que o painel mostra os 2 talhões e os 4 reservatórios com o mesmo estado da sessão anterior (Talhão 7 em atenção; Baixada em atenção; Córrego Fundo crítico). Registrar na folha qualquer diferença.
3. Conferir que `talhao-teste.csv` está na área de trabalho.
4. Abrir o sistema na vista Painel, que é o ponto de partida da T1.
5. Fazer uma passagem rápida pelas oito tarefas antes da primeira sessão do dia (piloto do moderador), para garantir que o worker e os adaptadores estão respondendo e que o tempo de uma análise de eucalipto está dentro do esperado.

**Sessão piloto:** antes do primeiro participante real, rodar a sessão inteira com uma pessoa de confiança (não conta na amostra). Serve para calibrar os enunciados e os tempos esperados. Ajustes feitos depois do piloto devem ser anotados.

## 5. Procedimento

Duração alvo: 30 minutos. O moderador segue a ordem abaixo em todas as sessões.

| Etapa | Duração | O que acontece |
|---|---|---|
| 1. Recepção e termo | 3 min | Explicar o objetivo em uma frase ("avaliamos o sistema, não você"), entregar o termo, esperar leitura e assinatura. Perguntar sobre gravação de tela. |
| 2. Perfil | 1 min | Participante responde às três perguntas de perfil (no fim do questionário SUS, mas preenchidas agora, pois ajudam o moderador a interpretar as observações). |
| 3. Contextualização | 2 min | Ler o texto padrão: "O Talhão Vista é um sistema para acompanhar uma fazenda por imagem de satélite. Ele já tem áreas cadastradas: dois talhões de eucalipto e quatro reservatórios de irrigação. Vou pedir oito tarefas. Fale em voz alta o que está pensando enquanto faz. Se travar, tente sozinho por um tempo; se não der, me avise e seguimos para a próxima. Não tem resposta errada." Não mostrar nenhuma tela além do painel inicial. |
| 4. Tarefas T1 a T8 | 15 a 18 min | Moderador lê o enunciado de cada tarefa (texto exato do roteiro), inicia o cronômetro ao terminar de ler, para quando o participante anuncia que terminou ou desiste, e preenche a folha de observação. |
| 5. Questionário SUS | 3 min | Participante responde sozinho, em papel, sem o moderador olhar. |
| 6. Perguntas abertas | 3 min | Moderador faz as três perguntas abertas em voz alta e anota as respostas (ou o participante escreve, à escolha). Pode aprofundar: "Você mencionou X durante a tarefa 3, pode falar mais?" |
| 7. Encerramento | 1 min | Agradecer, perguntar se tem algo a acrescentar, desligar gravação. |

**Depois da sessão (moderador, 10 min):** transcrever respostas e tempos para o CSV, limpar as anotações enquanto estão frescas, fazer o reset do ambiente.

## 6. Papel do moderador

**Pode:**

- Ler o enunciado da tarefa de novo, com as mesmas palavras.
- Responder "o que você acha que aconteceria?" quando o participante pergunta "e se eu clicar aqui?".
- Lembrar o participante de falar em voz alta ("o que você está procurando agora?").
- Depois de 2 vezes o tempo esperado da tarefa sem progresso, perguntar "quer tentar mais um pouco ou seguimos?"; se o participante pedir ajuda, dar a menor dica possível, anotar "ajuda" na folha e contar a tarefa como não concluída sem ajuda.
- Intervir se o participante estiver prestes a fazer algo que inviabilize a sessão (excluir um talhão do seed, por exemplo), anotando a intervenção.

**Não pode:**

- Apontar para a tela, dizer onde clicar ou nomear a tela ou o botão que o participante precisa achar.
- Explicar o que um indicador significa. Se perguntarem "o que é falha de plantio?", responder "o que o sistema mostra sobre isso faz sentido para você?" e anotar que a dúvida ocorreu.
- Reagir a erros com expressão, suspiro ou "ih". Manter neutralidade.
- Defender o sistema ou justificar decisões de design durante a sessão. Críticas vão para a folha, não para discussão.
- Completar a tarefa pelo participante.
- Comentar o desempenho ("foi rápido", "a maioria demora mais").

## 7. Métricas coletadas

| Métrica | Como é medida | Onde é registrada | Relaciona-se a |
|---|---|---|---|
| Pontuação SUS | 10 itens, cálculo de Brooke (1996), por participante; média, desvio padrão, mediana e amplitude do grupo | Questionário, depois `sus-respostas.csv` | Satisfação (ISO 9241-11) |
| Taxa de conclusão por tarefa | Concluída sem ajuda = S; com ajuda, desistência ou resposta errada = N. Critério de sucesso definido por tarefa no roteiro | Folha de observação | Eficácia |
| Tempo por tarefa | Segundos entre o fim da leitura do enunciado e o anúncio de conclusão ou desistência | Folha de observação | Eficiência |
| Erros observados | Cliques em elemento errado, navegação para vista errada, leitura incorreta de valor, pedido de ajuda. Contagem e descrição curta | Folha de observação | Eficiência e diagnóstico |
| Comentários | Falas espontâneas durante as tarefas e respostas às três perguntas abertas | Folha de observação e questionário | Diagnóstico qualitativo |
| Perfil | Ocupação, familiaridade com mapas digitais, familiaridade com agricultura | Questionário | Segmentação da análise |

Desempenho do sistema (latência por etapa) é medido separadamente pelo script `npm run bench` da API e não faz parte da sessão com participantes. Se uma leitura demorar de forma visível durante a T5 ou a T6, anotar o tempo percebido na folha, pois isso afeta a experiência relatada.

## 8. Análise prevista

1. **Quantitativa.** Rodar `python calcular_sus.py sus-respostas.csv`. O script produz três tabelas em markdown: pontuação por participante, resumo (média, desvio padrão, mediana, mínimo, máximo, faixa de aceitabilidade e adjetivo) e desempenho por tarefa (taxa de conclusão, tempo médio e mediano). Colar no artigo como estão. Interpretar a média pela referência de Sauro (2011, média 68) e pelas faixas de Bangor, Kortum e Miller (2008); usar o adjetivo (Bangor, Kortum e Miller, 2009) como apoio à leitura.
2. **Por tarefa.** Identificar as tarefas com taxa de conclusão abaixo de 100% ou tempo mediano acima de 1,5 vez o esperado e explicar com as observações.
3. **Qualitativa.** Listar todos os erros e comentários, agrupar por tema (navegação, vocabulário dos indicadores, desenho no mapa, histórico, etc.), contar em quantos participantes cada tema apareceu e ordenar por frequência. Problemas vistos em 2 ou mais participantes entram no texto como achados; problemas vistos em 1 entram como observações.
4. **Por perfil.** Se houver participante da área agrícola, relatar suas observações separadamente, em especial sobre o vocabulário dos indicadores e sobre o que faltou. Não comparar médias entre grupos de 1 ou 2 pessoas.
5. **Correções.** As correções feitas na semana 5 com base nos achados devem ser listadas com o achado que as motivou. Não refazer a avaliação após as correções (prazo); registrar como trabalho futuro.

## 9. Limitações a declarar no artigo

- **Amostra pequena e de conveniência.** 5 a 8 pessoas recrutadas no círculo do autor. A pontuação SUS é um indicativo e não suporta generalização estatística; os achados qualitativos são o resultado principal.
- **Participantes não são o usuário final.** A maioria são estudantes e professores de computação. Produtores e agrônomos, se presentes, são 1 ou 2 e seus resultados são relatados como casos, não como estatística.
- **Dados de demonstração.** O histórico das 6 áreas é gerado pelo seed. Na T5, a imagem de satélite não tem resolução para o algoritmo de contagem, e o sistema devolve uma referência, que não é medida; na T6, o volume vem do algoritmo do colega sobre um reservatório real, com profundidade sem medida de campo. O participante avalia a interface e o fluxo, não a qualidade das análises. Isso deve estar claro no texto para não sugerir validação agronômica.
- **Imagem de demonstração.** Os ladrilhos vêm do Esri World Imagery, com data não controlada e 0,57 m por pixel na região.
- **Moderador é o autor.** Há risco de viés de cortesia (participante avalia melhor para não desagradar) e de viés na observação. Mitigação: o SUS é respondido em papel, sem o moderador olhar, e as regras da seção 6 limitam intervenção.
- **Sessão única e curta.** Mede primeira impressão e aprendizado inicial, não uso continuado.
- **Ambiente controlado.** Notebook do autor, conexão estável, sem interrupções. Não representa uso em campo.

## Referências

- BANGOR, A.; KORTUM, P. T.; MILLER, J. T. An empirical evaluation of the System Usability Scale. International Journal of Human-Computer Interaction, v. 24, n. 6, p. 574-594, 2008. DOI: https://doi.org/10.1080/10447310802205776
- BANGOR, A.; KORTUM, P. T.; MILLER, J. T. Determining what individual SUS scores mean: adding an adjective rating scale. Journal of Usability Studies, v. 4, n. 3, p. 114-123, 2009. Disponível em: https://dl.acm.org/doi/10.5555/2835587.2835589
- BROOKE, J. SUS: a "quick and dirty" usability scale. In: JORDAN, P. W.; THOMAS, B.; WEERDMEESTER, B. A.; McCLELLAND, I. L. (ed.). Usability evaluation in industry. London: Taylor & Francis, 1996. p. 189-194. DOI: https://doi.org/10.1201/9781498710411-35
- INTERNATIONAL ORGANIZATION FOR STANDARDIZATION. ISO 9241-11:2018. Ergonomics of human-system interaction. Part 11: Usability: definitions and concepts. Geneva: ISO, 2018. Disponível em: https://www.iso.org/standard/63500.html `[VERIFICAR REFERÊNCIA: URL do catálogo ISO não aberta diretamente; definição confirmada por fontes secundárias]`
- LOURENÇO, D. F.; CARMONA, E. V.; LOPES, M. H. B. M. Tradução e adaptação transcultural da System Usability Scale para o português do Brasil. Aquichan, v. 22, n. 2, e2228, 2022. DOI: https://doi.org/10.5294/aqui.2022.22.2.8
- NIELSEN, J. Why you only need to test with 5 users. Nielsen Norman Group, 18 mar. 2000. Disponível em: https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/
- SAURO, J. A practical guide to the System Usability Scale: background, benchmarks & best practices. Denver: Measuring Usability LLC, 2011. ISBN 978-1461062707.
- TULLIS, T. S.; STETSON, J. N. A comparison of questionnaires for assessing website usability. In: USABILITY PROFESSIONALS ASSOCIATION CONFERENCE, 2004, Minneapolis. Proceedings [...]. Minneapolis: UPA, 2004. Disponível em: https://www.researchgate.net/publication/228609327_A_Comparison_of_Questionnaires_for_Assessing_Website_Usability
