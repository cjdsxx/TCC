# Kit de avaliação do Talhão Vista

Material para a avaliação de usabilidade com pessoas: oito tarefas cronometradas e o questionário SUS (System Usability Scale). As sessões ainda não foram feitas, e o artigo (`docs/artigo/`) as deixa como trabalho futuro. Atualizado em 5 de dezembro de 2026 para o sistema do sétimo ciclo: sem a captura da Esri, com a data da imagem obrigatória e com a verificação de plausibilidade. **Comece por `COMO-FAZER.md`.**

## Arquivos e ordem de uso

| Ordem | Arquivo | Quando usar |
|---|---|---|
| 0 | `COMO-FAZER.md` | O passo a passo curto, em duas páginas. |
| 1 | `01-protocolo-avaliacao-usabilidade.md` | O protocolo completo: objetivo, perfil, ambiente, procedimento, métricas e limitações. |
| 2 | `04-termo-consentimento.md` | Imprimir uma cópia por participante. Revisar com o orientador antes. |
| 3 | `02-roteiro-tarefas.md` | Na sessão: o moderador lê os enunciados e preenche a folha de observação. |
| 4 | `talhao-teste.csv` e `reservatorio-sede-dezembro.png` | Copiar para a área de trabalho do notebook antes da sessão: o participante importa a planilha na T7 e envia a imagem na T5. |
| 5 | `03-questionario-sus.md` | No fim da sessão: o participante responde sozinho. |
| 6 | `sus-respostas.csv` | Depois da sessão: transcrever respostas e tempos. Apagar as linhas de exemplo. |
| 7 | `calcular_sus.py` | Depois de todas as sessões: `python calcular_sus.py sus-respostas.csv` gera as tabelas para o artigo. |

A medição do erro do contador de eucalipto não faz parte deste TCC; o protocolo ficou em `docs/para-colega-eucalipto/protocolo-erro.md` para o colega responsável.

## Checklist antes de cada sessão

1. `docker compose up -d` e conferir que a internet está funcionando: o mapa de fundo e a chuva vêm da internet.
2. `docker compose exec api npm run seed -- --reset --hoje=2026-11-25`: apaga tudo e recria os 2 talhões e os 4 reservatórios no estado do artigo, com leituras de abril a novembro de 2026. Isso também remove o Talhão Teste e a leitura de dezembro de uma sessão anterior e restaura as configurações que a T3, a T4 e a T6 mudam. Sem `--hoje`, as datas ficam relativas ao dia da sessão e as respostas esperadas do roteiro deixam de valer.
3. Copiar `talhao-teste.csv` e `reservatorio-sede-dezembro.png` para a área de trabalho do notebook.
4. Abrir http://localhost:5174 no navegador em janela limpa (sem abas extras, sem zoom), na vista Painel.
5. Conferir no sistema as respostas esperadas do roteiro (já preenchidas para o estado do artigo).
6. Cronômetro, folha de observação impressa, termo impresso, questionário impresso.
