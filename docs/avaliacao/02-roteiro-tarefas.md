# Roteiro de tarefas e folha de observação

Oito tarefas, lidas pelo moderador na ordem abaixo. São as mesmas oito do modelo de usuário do artigo (Tabela "Ações e tempo de execução previsto pelo KLM"), para o tempo observado poder ser posto ao lado do tempo previsto. O texto entre aspas é lido palavra por palavra. O cronômetro começa quando o moderador termina de ler e para quando o participante diz que terminou ou desiste.

O "previsto pelo modelo" é o tempo de execução de quem já conhece o caminho e não erra, sem o tempo de ler a tela. Uma pessoa que vê o sistema pela primeira vez leva várias vezes mais; a comparação serve para ver em quais tarefas a distância é maior. O limite é o ponto em que o moderador pergunta "quer tentar mais um pouco ou seguimos?".

Antes de cada sessão, o moderador roda `docker compose exec api npm run seed -- --reset --hoje=2026-11-25`. Com a data fixa, as seis áreas voltam ao estado do artigo, e as respostas esperadas abaixo valem em qualquer dia.

Dados carregados: talhões de eucalipto **Talhão 12** (9,9 ha, falhas de plantio 6,3%, dentro do esperado) e **Talhão 7** (13,9 ha, falhas 20,7%, atenção; perdeu 3% das árvores desde outubro); reservatórios **Reservatório Sede** (70%), **Reservatório Pivô 2** (78%), **Reservatório Baixada** (42%, atenção) e **Reservatório Córrego Fundo** (16%, crítico; esvazia em 0,9 mês). Fazenda ao norte de Itamarandiba, MG.

Ponto de partida de toda tarefa: vista Painel aberta, aba Eucalipto, nada selecionado. O arquivo `talhao-teste.csv` (desta pasta) já copiado para a área de trabalho do notebook, com o nome visível.

## T1. Talhão que exige atenção

**Enunciado:** "Olhando para esta tela, me diga qual talhão de eucalipto precisa de atenção e o que o sistema recomenda fazer."

**Critério de sucesso:** o participante nomeia o **Talhão 7** e lê pelo menos uma das duas ações dos alertas.

**Resposta esperada:** Talhão 7. "20,7% de falhas de plantio. Avaliar replantio nas falhas." e "perdeu 3% das árvores desde out. Verificar em campo."

**Previsto pelo modelo:** 0 s (só leitura). Limite: 2 min.

**O que observar:** se lê a lista "Alertas" ou a tabela; se entende "falhas de plantio"; se clica em algo quando a tarefa só pede leitura.

## T2. Reservatório em situação crítica

**Enunciado:** "Agora me diga qual reservatório está em situação crítica e o que o sistema recomenda fazer."

**Critério de sucesso:** o participante abre a aba "Reservatórios", nomeia o **Reservatório Córrego Fundo** e lê a ação.

**Resposta esperada:** Reservatório Córrego Fundo. "16% da capacidade" e "esvazia em 0,9 mês no consumo atual"; nos dois alertas, "Reduzir irrigação ou planejar captação."

**Previsto pelo modelo:** 2,7 s. Limite: 2 min.

**O que observar:** se percebe que os reservatórios ficam em outra aba; se confunde "Atenção" (Baixada) com "Crítico" (Córrego Fundo).

## T3. Mudar a densidade planejada de um talhão

**Enunciado:** "O produtor plantou o Talhão 7 com um espaçamento diferente do padrão. Mude a densidade planejada desse talhão para 1.450 árvores por hectare e me diga o que mudou nas falhas de plantio."

**Critério de sucesso:** o participante abre o Talhão 7 ("Ver área"), abre "Configurações da área", digita 1450 em "Densidade planejada (árvores/ha)", clica "Salvar configurações" e descreve a mudança.

**Resposta esperada:** as falhas de plantio caem de 20,7% para 8,8%, e a situação passa de "Atenção" para "Dentro do esperado".

**Previsto pelo modelo:** 15,7 s. Limite: 4 min.

**O que observar:** se encontra "Configurações da área" (fica recolhido no fim da seção da área, pede rolagem); se salva ou só digita; se percebe a mudança sem o moderador apontar.

## T4. Mudar o consumo diário de um reservatório

**Enunciado:** "O Reservatório Baixada passou a irrigar menos. Mude o consumo diário dele para 30 metros cúbicos por dia e me diga em quantos meses ele esvazia agora."

**Critério de sucesso:** o participante abre a aba "Reservatórios", abre o Reservatório Baixada, abre "Configurações da área", digita 30 em "Consumo diário de irrigação (m³/dia)", salva e lê o indicador "Meses até esvaziar".

**Resposta esperada:** de 5,2 para 6,9 meses.

**Previsto pelo modelo:** 17,8 s. Limite: 4 min.

**O que observar:** o mesmo da T3; se lê "Autonomia de irrigação" (em dias) no lugar dos meses, anotar: os dois medem o mesmo prazo.

## T5. Pedir a leitura de um talhão

**Enunciado:** "Peça uma nova leitura do Talhão 12 pela imagem de satélite e me diga o que o sistema respondeu."

**Critério de sucesso:** o participante abre o Talhão 12, clica "Nova leitura", espera e relata que a análise **não contou as árvores**: o sistema avisa que ela "devolveu uma referência de 16.579 árvores, que não é medida", fora da leitura mensal. Dizer só "16.579 árvores", como se fosse contagem, é erro de leitura (anotar LEIT).

**Resposta esperada:** aviso de referência; a leitura de novembro, 15.539 árvores, continua a valer.

**Previsto pelo modelo:** 7,0 s, com 1,7 s de espera. Limite: 3 min.

**O que observar:** se lê o aviso; se entende a diferença entre referência e contagem; se abre a análise para ver o motivo (a imagem de satélite não tem resolução para contar).

## T6. Pedir a leitura de um reservatório

**Enunciado:** "Peça uma nova leitura do Reservatório Sede pela imagem de satélite e me diga quanta água ele tem agora."

**Critério de sucesso:** o participante abre a aba "Reservatórios", abre o Reservatório Sede, clica "Nova leitura", espera e lê o volume novo no bloco "Este mês vs mês anterior".

**Resposta esperada:** 28.416 m³ (era 23.030 m³ em novembro).

**Previsto pelo modelo:** 11,9 s, com 1,3 s de espera. Limite: 3 min.

**O que observar:** se percebe quando a leitura termina; se lê o volume no bloco de comparação ou procura em "Últimas análises".

## T7. Cadastrar uma área por planilha

**Enunciado:** "Há um arquivo chamado talhao-teste.csv na área de trabalho com as coordenadas de um talhão novo. Cadastre esse talhão no sistema a partir do arquivo."

**Critério de sucesso:** o participante vai a "Mapa e áreas", clica "Importar áreas (CSV)", escolhe o arquivo, confere a pré-visualização e clica "Cadastrar 1 área"; o "Talhão Teste" aparece no mapa e na lista de nomes.

**Resposta esperada:** não se aplica.

**Previsto pelo modelo:** 12,1 s. Limite: 5 min.

**O que observar:** se encontra "Importar áreas (CSV)"; se entende a pré-visualização e o botão "Cadastrar".

## T8. Achar a análise mais antiga de uma área

**Enunciado:** "Na tela de análises, encontre a análise mais antiga do Reservatório Córrego Fundo e me diga o volume daquela data."

**Critério de sucesso:** o participante vai a "Análises", restringe ao Reservatório Córrego Fundo (filtro "Área") ou localiza as linhas dele, identifica a de data mais antiga (a lista vem da mais recente para a mais antiga) e lê a coluna "Resultado".

**Resposta esperada:** 30/04/2026, 5.700 m³.

**Previsto pelo modelo:** 6,6 s. Limite: 3 min.

**O que observar:** se usa o filtro ou rola a lista; se confunde a ordem e lê a mais recente.

---

<div style="page-break-before: always"></div>

## Folha de observação

Participante: ______  Data: ___/___/2026  Início: ___:___  Mouse ☐ Touchpad ☐  Gravação ☐ sim ☐ não

| Tarefa | Previsto (s) | Concluiu sem ajuda (S/N) | Tempo (s) | Erros (quantidade e descrição curta) | Pediu ajuda / dica dada | Observações e falas |
|---|---|---|---|---|---|---|
| T1 Talhão que exige atenção | 0 | | | | | |
| T2 Reservatório crítico | 2,7 | | | | | |
| T3 Densidade 1.450 | 15,7 | | | | | |
| T4 Consumo 30 m³/dia | 17,8 | | | | | |
| T5 Leitura do Talhão 12 | 7,0 | | | | | |
| T6 Leitura do Reservatório Sede | 11,9 | | | | | |
| T7 Importar planilha | 12,1 | | | | | |
| T8 Análise mais antiga | 6,6 | | | | | |

Tempo de espera percebido nas leituras (T5 e T6): ______ s e ______ s. Alguma lentidão ou erro do sistema durante a sessão? ______________________________

Comentários espontâneos fora das tarefas: ______________________________________________________________

Intervenções do moderador (o quê, em qual tarefa): ______________________________________________________________

Reset feito após a sessão: ☐ `seed -- --reset --hoje=2026-11-25` rodado (apaga o Talhão Teste e as leituras da sessão e restaura as configurações) ☐ página recarregada na vista Painel

## Tipos de erro para padronizar a contagem

| Código | Descrição |
|---|---|
| NAV | Foi para uma tela, aba ou seção errada e precisou voltar |
| CLK | Clicou em elemento que não leva a lugar nenhum ou em botão errado |
| LEIT | Leu valor, data ou área errada, ou tomou a referência por contagem |
| VOC | Perguntou o que um termo significa ou interpretou um indicador ao contrário |
| CSV | Dificuldade na importação (não achou o arquivo, não entendeu a pré-visualização, não clicou em cadastrar) |
| ESTADO | Não percebeu mudança na tela (não viu que a leitura terminou, não viu o indicador mudar) |

Anotar o código e uma palavra, por exemplo "NAV aba", "VOC falhas de plantio".
