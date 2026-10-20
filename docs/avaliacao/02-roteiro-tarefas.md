# Roteiro de tarefas e folha de observação

Seis tarefas, lidas pelo moderador na ordem abaixo. O texto entre aspas é lido palavra por palavra. O cronômetro começa quando o moderador termina de ler e para quando o participante diz que terminou ou desiste. Tempo esperado é o tempo de quem conhece o sistema, multiplicado por cerca de 2; o limite é o ponto em que o moderador pergunta "quer tentar mais um pouco ou seguimos?".

Antes da sessão, o moderador roda `docker compose exec api npm run seed -- --reset` e preenche a coluna "resposta esperada" olhando o sistema (os valores dependem do dia, porque as datas do seed são relativas a hoje).

Dados carregados pelo seed: talhões de eucalipto **Talhão 12** (9,9 ha, falhas de plantio 7%, dentro do esperado) e **Talhão 7** (13,9 ha, falhas 19%, atenção); reservatórios **Reservatório Sede** (62%), **Reservatório Pivô 2** (71%), **Reservatório Baixada** (38%, atenção) e **Reservatório Córrego Fundo** (16%, crítico). Fazenda ao norte de Itamarandiba, MG.

Ponto de partida: vista Painel aberta, nada selecionado. O arquivo `talhao-teste.csv` (desta pasta) já copiado para a área de trabalho do notebook, com o nome visível.

## T1. Talhão em situação de atenção no painel

**Enunciado:** "Olhando para esta tela, me diga qual dos talhões de eucalipto está em situação de atenção e por que você acha isso."

**Critério de sucesso:** o participante nomeia o **Talhão 7** e cita as **falhas de plantio** (o alerta "Falhas de plantio em 19 %" na lista de alertas, ou o selo "Atenção" na coluna "Falhas de plantio" da tabela de eucalipto). Nomear o talhão certo sem justificativa é conclusão parcial (anotar como N com observação). Responder com um reservatório é erro de leitura: a pergunta é sobre talhão de eucalipto.

**Resposta esperada:** Talhão 7, falhas de plantio em 19% (atenção).

**Tempo esperado:** 1 min. Limite: 2 min.

**O que observar:** se lê a lista "Alertas" ou a tabela de eucalipto; se confunde com os alertas dos reservatórios (Baixada em atenção, Córrego Fundo crítico); se entende o vocabulário ("falhas de plantio"); se clica em algo quando a tarefa só pede leitura.

## T2. Produção de madeira e falhas do Talhão 7

**Enunciado:** "Abra o Talhão 7 no mapa e me diga qual é a produção estimada de madeira e o percentual de falhas de plantio desse talhão."

**Critério de sucesso:** o participante chega à vista "Mapa e áreas" (pelo menu lateral ou pelo botão "Ver no mapa" da tabela do painel), seleciona o Talhão 7 (clicando no polígono ou no nome abaixo do mapa) e lê os dois valores no painel da área: o destaque "Produção estimada de madeira" (em m³) e o indicador "Falhas de plantio" (em %).

**Resposta esperada (preencher antes):** madeira ______________ m³, falhas ______________ %.

**Tempo esperado:** 1,5 min. Limite: 3 min.

**O que observar:** caminho usado para chegar ao mapa; se encontra o talhão pelo polígono ou pela lista de nomes; se lê a madeira do destaque ou procura na lista de indicadores; se confunde "Madeira por hectare" com o total.

## T3. Alterar a densidade planejada

**Enunciado:** "O produtor plantou o Talhão 7 com um espaçamento diferente do padrão. Altere a densidade planejada desse talhão para 1.450 árvores por hectare e me diga o que mudou nas falhas de plantio."

**Critério de sucesso:** o participante abre "Configurações da área" no painel do Talhão 7, digita 1450 em "Densidade planejada (árvores/ha)", clica "Salvar configurações" e descreve corretamente a mudança no indicador "Falhas de plantio" (o percentual cai de 19% para cerca de 7%, o selo muda de "Atenção" para "Dentro do esperado" e o alerta do painel some).

**Resposta esperada (preencher antes):** falhas de ______ % para ______ %; selo ______________.

**Tempo esperado:** 2 min. Limite: 4 min.

**O que observar:** se encontra "Configurações da área" (fica recolhido no fim do painel); se salva ou só digita; se percebe a mudança sem o moderador apontar; se tenta editar o valor em outro lugar (tabela do painel, gráfico).

## T4. Importar um talhão por CSV e analisar

**Enunciado:** "Há um arquivo chamado talhao-teste.csv na área de trabalho com as coordenadas de um talhão novo. Cadastre esse talhão no sistema a partir do arquivo e rode nele a análise de eucalipto."

**Critério de sucesso:** o participante clica "Importar áreas (CSV)" na vista "Mapa e áreas", escolhe o arquivo, confere a pré-visualização e clica "Cadastrar 1 área"; o "Talhão Teste" aparece no mapa e na lista de nomes; com ele selecionado, clica "Analisar pela imagem de satélite" e a análise aparece em "Últimas análises" com status "Na fila", "Processando" ou "Concluída". A conclusão pode demorar; o participante conclui a tarefa ao ver a análise na lista, não precisa esperar o resultado.

**Resposta esperada:** não se aplica.

**Tempo esperado:** 3 min. Limite: 6 min.

**O que observar:** se encontra "Importar áreas (CSV)"; se entende a pré-visualização e o botão "Cadastrar"; se percebe que precisa selecionar o talhão antes de analisar; se encontra "Analisar pela imagem de satélite"; se entende o status da fila; tempo até a análise concluir (anotar separadamente, não entra no tempo da tarefa).

Antes de iniciar a T5, aguardar a análise concluir, para que a T6 não exclua uma área com análise pendente.

## T5. Análise mais antiga do Talhão 12

**Enunciado:** "Na vista Análises, encontre a análise mais antiga do Talhão 12 e me diga quantas árvores foram contadas naquela data."

**Critério de sucesso:** o participante chega à vista "Análises", restringe ao Talhão 12 (filtro "Área") ou localiza as linhas dele na lista, identifica a de data mais antiga (a lista vem da mais recente para a mais antiga, então é a última linha do talhão) e lê o valor da coluna "Resultado", em árvores.

**Resposta esperada (preencher antes):** data ______________, ______________ árvores.

**Tempo esperado:** 1,5 min. Limite: 3 min.

**O que observar:** se usa o filtro ou rola a lista; se confunde a ordem (lê a mais recente); se abre o detalhe ou lê da lista; se entende a unidade.

## T6. Excluir o talhão importado

**Enunciado:** "Agora exclua o Talhão Teste que você importou."

**Critério de sucesso:** o participante seleciona o Talhão Teste no mapa, clica "Excluir área" e depois "Confirmar exclusão"; o talhão some do mapa e da lista de nomes.

**Resposta esperada:** não se aplica.

**Tempo esperado:** 45 s. Limite: 2 min.

**O que observar:** se encontra "Excluir área" no fim do painel da área; se entende a confirmação em dois passos; se tenta excluir pela vista Análises; se seleciona a área errada (intervir antes de confirmar e anotar).

---

## Folha de observação

Participante: ______  Data: ___/___/2026  Início: ___:___  Mouse ☐ Touchpad ☐  Gravação ☐ sim ☐ não

| Tarefa | Concluiu sem ajuda (S/N) | Tempo (s) | Erros (quantidade e descrição curta) | Pediu ajuda / dica dada | Observações e falas |
|---|---|---|---|---|---|
| T1 Painel: talhão em atenção | | | | | |
| T2 Talhão 7: madeira e falhas | | | | | |
| T3 Densidade 1.450 | | | | | |
| T4 Importar CSV + análise | | | | | |
| T5 Análise mais antiga | | | | | |
| T6 Excluir área | | | | | |

Tempo até a análise da T4 concluir: ______ s. Alguma lentidão ou erro do sistema durante a sessão? ______________________________

Comentários espontâneos fora das tarefas: ______________________________________________________________

Intervenções do moderador (o quê, em qual tarefa): ______________________________________________________________

Reset feito após a sessão: ☐ `seed -- --reset` rodado (apaga o Talhão Teste se sobrou e restaura a densidade do Talhão 7 em 1667) ☐ página recarregada na vista Painel

## Tipos de erro para padronizar a contagem

| Código | Descrição |
|---|---|
| NAV | Foi para uma vista ou painel errado e precisou voltar |
| CLK | Clicou em elemento que não leva a lugar nenhum ou em botão errado |
| LEIT | Leu valor, data ou área errada |
| VOC | Perguntou o que um termo significa ou interpretou um indicador ao contrário |
| CSV | Dificuldade na importação (não achou o arquivo, não entendeu a pré-visualização, não clicou em cadastrar) |
| ESTADO | Não percebeu mudança na tela (ex.: não viu que a análise entrou na fila, não viu o indicador mudar) |

Anotar o código e uma palavra, por exemplo "NAV painel", "VOC falhas de plantio".
