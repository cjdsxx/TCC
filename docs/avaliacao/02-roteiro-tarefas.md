# Roteiro de tarefas e folha de observação

Oito tarefas, lidas pelo moderador na ordem abaixo. O texto entre aspas é lido palavra por palavra. O cronômetro começa quando o moderador termina de ler e para quando o participante diz que terminou ou desiste. O limite é o ponto em que o moderador pergunta "quer tentar mais um pouco ou seguimos?".

Antes de cada sessão, o moderador roda `docker compose exec api npm run seed -- --reset --hoje=2026-11-25`. Com a data fixa, as seis áreas voltam ao estado do artigo, e as respostas esperadas abaixo valem em qualquer dia.

**Dados carregados:**
- **Talhão 12:** 9,9 ha, falhas de plantio de 6,3%, dentro do esperado.
- **Talhão 7:** 13,9 ha, falhas de 20,7%, em atenção; perdeu 3% das árvores desde outubro.
- **Reservatório Sede:** 70%.
- **Reservatório Pivô 2:** 78%.
- **Reservatório Baixada:** 42%, em atenção.
- **Reservatório Córrego Fundo:** 16%, crítico; pode esvaziar em menos de 3 meses no ritmo dos três últimos meses (2,9 meses).

A fazenda fica ao norte de Itamarandiba, MG.

**Ponto de partida de toda tarefa:** a vista Painel aberta, na aba Eucalipto, sem nada selecionado. Dois arquivos desta pasta ficam copiados na área de trabalho do notebook, com o nome visível: `talhao-teste.csv` (T7) e `reservatorio-sede-dezembro.png` (T5).

## T1. Talhão que exige atenção

**Enunciado:** "Olhando para esta tela, me diga qual talhão de eucalipto precisa de atenção e o que o sistema recomenda fazer."

**Critério de sucesso:** o participante nomeia o **Talhão 7** e lê pelo menos uma das duas ações dos alertas.

**Resposta esperada:** Talhão 7, com os dois alertas:
- "20,7% de falhas de plantio. Verificar as falhas em campo; replantio só até 30 dias do plantio.";
- "perdeu 3% das árvores desde out. Verificar em campo."

**Limite:** 2 min.

**O que observar:**
- se lê a lista "Alertas" ou a tabela;
- se entende "falhas de plantio";
- se clica em algo quando a tarefa só pede leitura.

## T2. Reservatório em situação crítica

**Enunciado:** "Agora me diga qual reservatório está em situação crítica e o que o sistema recomenda fazer."

**Critério de sucesso:** o participante abre a aba "Reservatórios", nomeia o **Reservatório Córrego Fundo** e lê a ação.

**Resposta esperada:** Reservatório Córrego Fundo, com dois alertas: "16% da capacidade. Reduzir irrigação ou planejar captação.", que é o crítico, e "pode esvaziar em menos de 3 meses no ritmo atual. Planejar captação antes do fim do período.", em atenção.

**Limite:** 2 min.

**O que observar:**
- se percebe que os reservatórios ficam em outra aba;
- se confunde "Atenção" (Baixada) com "Crítico" (Córrego Fundo).

## T3. Mudar a densidade planejada de um talhão

**Enunciado:** "O produtor plantou o Talhão 7 com um espaçamento diferente do padrão. Mude a densidade planejada desse talhão para 1.450 árvores por hectare e me diga o que mudou nas falhas de plantio."

**Critério de sucesso:** o participante:
1. abre o Talhão 7 em "Ver área";
2. abre "Configurações da área";
3. digita 1450 em "Densidade planejada (árvores/ha)";
4. clica em "Salvar configurações";
5. descreve a mudança.

**Resposta esperada:** as falhas de plantio caem de 20,7% para 8,8%, e a situação passa de "Atenção" para "Dentro do esperado".

**Limite:** 4 min.

**O que observar:**
- se encontra "Configurações da área", que fica recolhido no fim da seção da área e pede rolagem;
- se salva ou só digita;
- se percebe a mudança sem o moderador apontar.

## T4. Mudar o consumo diário de um reservatório

**Enunciado:** "O Reservatório Baixada passou a irrigar menos. Mude o consumo diário dele para 30 metros cúbicos por dia e me diga quantos dias de irrigação a água dele sustenta agora."

**Critério de sucesso:** o participante:
1. abre a aba "Reservatórios" e depois o Reservatório Baixada;
2. abre "Configurações da área";
3. digita 30 em "Consumo diário de irrigação (m³/dia)" e salva;
4. lê o indicador "Autonomia de irrigação".

**Resposta esperada:** de 157,5 para 210 dias.

**Limite:** 4 min.

**O que observar:**
- o mesmo da T3;
- se procura a resposta em "Meses até esvaziar", que o Baixada não mostra porque o volume subiu em novembro; anotar, porque os dois indicadores medem coisas diferentes.

## T5. Enviar a imagem do mês de um reservatório

**Enunciado:** "Chegou a imagem de dezembro do Reservatório Sede. É o arquivo reservatorio-sede-dezembro.png, na área de trabalho, e ela foi feita no dia 1º de dezembro de 2026. Envie essa imagem ao sistema e me diga quanta água o reservatório tem agora e quanto mudou desde novembro."

**Critério de sucesso:** o participante:
1. abre o Reservatório Sede;
2. em "Imagem do mês", escolhe o arquivo;
3. preenche "Data da imagem" com 01/12/2026;
4. clica em "Enviar imagem do mês";
5. espera a análise concluir e lê o bloco "Este mês vs mês anterior".

**Resposta esperada:** cerca de 17.655 m³ em dezembro, 5.375 m³ (23,3%) a menos que os 23.030 m³ de novembro. O nível fica em 53,7%.

**Limite:** 4 min.

**O que observar:**
- se acha o campo da data; sem ela o envio não sai, e o navegador avisa;
- se percebe quando a análise termina;
- se lê o volume no bloco de comparação ou procura em "Últimas análises".

## T6. Entender um aviso da verificação de plausibilidade

**Enunciado:** "Alguém configurou errado a capacidade do Reservatório Córrego Fundo. Mude a capacidade dele para 100 metros cúbicos e me diga o que o sistema passou a mostrar e por quê."

**Critério de sucesso:** o participante:
1. abre o Reservatório Córrego Fundo;
2. abre "Configurações da área";
3. digita 100 em "Capacidade do reservatório (m³)" e salva;
4. explica, com as palavras dele, que o sistema deixou as leituras de fora por passarem da capacidade.

Dizer só que "sumiram os dados" ou que "deu erro" não conta como sucesso; anote ESTADO ou VOC.

**Resposta esperada:** o aviso "8 leituras não passaram na verificação de plausibilidade e ficaram fora da leitura mensal e dos indicadores", com motivos como "volume 960% da capacidade configurada". A área fica sem leitura mensal ("Ainda sem leituras").

**Limite:** 4 min.

**O que observar:**
- se lê o aviso ou acha que o sistema quebrou;
- se relaciona o aviso com a capacidade que acabou de mudar.

## T7. Cadastrar uma área por planilha

**Enunciado:** "Há um arquivo chamado talhao-teste.csv na área de trabalho com as coordenadas de um talhão novo. Cadastre esse talhão no sistema a partir do arquivo."

**Critério de sucesso:** o participante:
1. vai a "Mapa e áreas" e clica em "Importar áreas (CSV)";
2. escolhe o arquivo e confere a pré-visualização;
3. clica em "Cadastrar 1 área".

O "Talhão Teste" aparece no mapa e na lista de nomes.

**Resposta esperada:** não se aplica.

**Limite:** 5 min.

**O que observar:**
- se encontra "Importar áreas (CSV)";
- se entende a pré-visualização e o botão "Cadastrar".

## T8. Achar a análise mais antiga de uma área

**Enunciado:** "Na tela de análises, encontre a análise mais antiga do Reservatório Córrego Fundo e me diga o volume daquela data."

**Critério de sucesso:** o participante:
1. vai a "Análises";
2. filtra pelo Reservatório Córrego Fundo (filtro "Área") ou localiza as linhas dele;
3. identifica a linha de data mais antiga; a lista vem da mais recente para a mais antiga;
4. lê a coluna "Resultado".

**Resposta esperada:** 30/04/2026, 5.700 m³.

**Limite:** 3 min.

**O que observar:**
- se usa o filtro ou rola a lista;
- se confunde a ordem e lê a mais recente.

---

<div style="page-break-before: always"></div>

## Folha de observação

Participante: ______  Data: ___/___/2026  Início: ___:___  Mouse ☐ Touchpad ☐  Gravação ☐ sim ☐ não

| Tarefa | Concluiu sem ajuda (S/N) | Tempo (s) | Erros (quantidade e descrição curta) | Pediu ajuda / dica dada | Observações e falas |
|---|---|---|---|---|---|
| T1 Talhão que exige atenção | | | | | |
| T2 Reservatório crítico | | | | | |
| T3 Densidade 1.450 | | | | | |
| T4 Consumo 30 m³/dia | | | | | |
| T5 Imagem de dezembro do Sede | | | | | |
| T6 Capacidade 100 m³ | | | | | |
| T7 Importar planilha | | | | | |
| T8 Análise mais antiga | | | | | |

Tempo de espera percebido no envio da imagem (T5): ______ s. Alguma lentidão ou erro do sistema durante a sessão? ______________________________

Comentários espontâneos fora das tarefas: ______________________________________________________________

Intervenções do moderador (o quê, em qual tarefa): ______________________________________________________________

Reset feito após a sessão:
- ☐ `seed -- --reset --hoje=2026-11-25` rodado (apaga o Talhão Teste e a leitura de dezembro e restaura as configurações)
- ☐ página recarregada na vista Painel

## Tipos de erro para padronizar a contagem

| Código | Descrição |
|---|---|
| NAV | Foi para uma tela, aba ou seção errada e precisou voltar |
| CLK | Clicou em elemento que não leva a lugar nenhum ou em botão errado |
| LEIT | Leu valor, data ou área errada |
| VOC | Perguntou o que um termo significa ou interpretou um indicador ao contrário |
| CSV | Dificuldade na importação (não achou o arquivo, não entendeu a pré-visualização, não clicou em cadastrar) |
| ESTADO | Não percebeu mudança na tela (não viu a análise terminar, não viu o indicador mudar, achou que o aviso era erro) |

Anotar o código e uma palavra, por exemplo "NAV aba", "VOC falhas de plantio".
