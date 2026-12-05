# Como fazer o teste com 3 a 5 pessoas

Cada pessoa usa o sistema no seu notebook e faz 8 tarefas curtas enquanto você observa e anota. No fim, ela responde 10 perguntas, o questionário SUS. Cada sessão leva uns 30 minutos.

## 1. Antes de marcar (uma vez só)

- **Comitê de Ética.** Pergunte ao orientador se a Unimontes exige aprovação do Comitê de Ética para um teste de sistema com pessoas, sem identificar ninguém. Se exigir, o teste não cabe no prazo: fica como trabalho futuro, e o artigo já diz isso.
- **Quem chamar.** 3 a 5 pessoas que nunca viram o sistema.
  - O ideal é quem lida com fazenda: produtor, agrônomo, técnico agrícola ou engenheiro florestal.
  - Se não der, colegas de outro curso servem. Anote o perfil de cada um, porque o artigo precisa dizer quem testou.
- **Convite.** "Estou avaliando a facilidade de uso de um sistema do meu TCC. Leva uns 30 minutos, no meu notebook, e não precisa saber nada do sistema. Avalio o sistema, não você."
- **Impressões, por pessoa:**
  - o termo de consentimento, em duas vias (`04-termo-consentimento.pdf`);
  - a folha de observação (última página de `02-roteiro-tarefas.pdf`);
  - o questionário (`03-questionario-sus.pdf`).

  Para você, uma cópia do roteiro inteiro, com os enunciados para ler.
- **Ensaio.** Faça a sessão inteira uma vez com um amigo. Ele não conta como participante: serve para você treinar.

## 2. Antes de cada pessoa (5 minutos)

1. No terminal, na pasta do projeto, rode o comando abaixo. Ele volta os dados ao estado do artigo e apaga o que a pessoa anterior fez.
2. Copie para a área de trabalho os arquivos `talhao-teste.csv` e `reservatorio-sede-dezembro.png`, que estão em `docs/avaliacao/`.
3. Abra http://localhost:5174 no navegador, sem outras abas, na tela "Painel".
4. Ponha o celular em modo avião: ele é o cronômetro.

```
docker compose exec api npm run seed -- --reset --hoje=2026-11-25
```

## 3. A sessão (30 minutos)

| Passo | Tempo | O que fazer |
|---|---|---|
| Termo | 3 min | Entregue o termo e espere a pessoa ler e assinar. Pergunte se pode gravar a tela; só grave se o termo autorizar. |
| Explicação | 2 min | Leia o texto abaixo, sem mostrar nada além do Painel. |
| Oito tarefas | 15 a 20 min | Leia cada enunciado do roteiro, palavra por palavra. Ligue o cronômetro ao terminar de ler e pare quando a pessoa disser que terminou ou desistir. Anote na folha se ela concluiu sozinha (S/N), o tempo, os erros e o que ela falou. |
| Questionário | 3 min | A pessoa responde as 10 perguntas sozinha. Não olhe enquanto ela responde. |
| Duas perguntas | 3 min | Pergunte "O que foi mais difícil?" e "O que você mudaria?", e anote. |

Texto da explicação: "O Talhão Vista é um sistema para acompanhar uma fazenda pelas imagens que chegam a cada mês. Ele já tem áreas cadastradas: dois talhões de eucalipto e quatro reservatórios de irrigação. Vou pedir oito tarefas. Fale em voz alta o que está pensando. Se travar, tente sozinho; se não der, me avise e seguimos. Não tem resposta errada."

**Regras durante as tarefas:**
- Leia o enunciado igual para todos.
- Não aponte para a tela, não diga onde clicar e não explique o que um número significa. Se a pessoa perguntar, responda "o que você acha?" e anote a dúvida.
- Se ela travar além do limite da tarefa, pergunte "quer tentar mais um pouco ou seguimos?". Se você der uma dica, a tarefa conta como não concluída.
- Não comente o desempenho: nada de "foi rápido" ou "ih".

## As oito tarefas, em resumo

| Tarefa | O que a pessoa faz | Resposta certa |
|---|---|---|
| T1 | Diz qual talhão precisa de atenção e o que fazer | Talhão 7 |
| T2 | Diz qual reservatório está crítico e o que fazer | Córrego Fundo |
| T3 | Muda a densidade do Talhão 7 para 1.450 árvores/ha | as falhas caem de 20,7% para 8,8% |
| T4 | Muda o consumo do Baixada para 30 m³/dia | a autonomia vai de 157,5 para 210 dias |
| T5 | Envia a imagem de dezembro do Sede, com a data 01/12/2026 | cerca de 17.655 m³, 23% menos que em novembro |
| T6 | Muda a capacidade do Córrego Fundo para 100 m³ e explica o aviso | as leituras ficaram de fora por passar da capacidade |
| T7 | Cadastra um talhão pela planilha | o "Talhão Teste" aparece no mapa |
| T8 | Acha a análise mais antiga do Córrego Fundo | 30/04/2026, 5.700 m³ |

## 4. Depois de cada pessoa (10 minutos)

- **Planilha.** Passe para `sus-respostas.csv` uma linha por pessoa, com:
  - o código (P01, P02, ...) e o perfil;
  - as 10 respostas do questionário (de 1 a 5);
  - em cada tarefa, S ou N e o tempo em segundos.

  Apague as duas linhas de exemplo.
- **Próxima pessoa.** Rode de novo o comando do passo 2.

## 5. No fim

- **Contas.** Em `docs/avaliacao/`, rode `python calcular_sus.py sus-respostas.csv`. Ele dá a nota SUS de cada pessoa, a média, e quantos acertaram cada tarefa e em quanto tempo.
- **Artigo.** Me mande a planilha e as anotações, e eu escrevo a seção do artigo com os números reais. Entra no artigo:
  - quantas pessoas testaram e o perfil delas;
  - a nota SUS média, comparada com 68, a média da literatura;
  - quantas pessoas concluíram cada tarefa e em quanto tempo;
  - os problemas que apareceram em duas pessoas ou mais.
- **Só números reais.** Só entram números de sessões que aconteceram. Se forem 3 pessoas, o artigo diz 3, e a nota SUS vira um indicativo, não uma medida.
