# Kit de avaliação do Talhão Vista (OE5)

Material para a avaliação de usabilidade com SUS (System Usability Scale) e para a medição do erro do contador de eucalipto. Semana prevista: 13 a 19 de novembro de 2026.

## Arquivos e ordem de uso

| Ordem | Arquivo | Quando usar |
|---|---|---|
| 1 | `01-protocolo-avaliacao-usabilidade.md` | Ler inteiro antes de recrutar. Define objetivo, perfil, ambiente, procedimento, métricas e limitações. |
| 2 | `04-termo-consentimento.md` | Imprimir uma cópia por participante. Revisar com o orientador antes. |
| 3 | `02-roteiro-tarefas.md` | Na sessão: o moderador lê os enunciados e preenche a folha de observação. |
| 4 | `03-questionario-sus.md` | No fim da sessão: o participante responde sozinho. |
| 5 | `sus-respostas.csv` | Depois da sessão: transcrever respostas e tempos. Apagar as linhas de exemplo. |
| 6 | `calcular_sus.py` | Depois de todas as sessões: `python calcular_sus.py sus-respostas.csv` gera as tabelas para a monografia. |
| 7 | `05-protocolo-erro-eucalipto.md` | Independente das sessões. Medição do erro do contador contra contagem manual. |

## Checklist antes de cada sessão

1. `docker compose up -d` e `docker compose exec -T api npm run seed`.
2. Abrir http://localhost:5174 no navegador em janela limpa (sem abas extras, sem zoom).
3. Rodar `docker compose exec api npm run seed`: ele recria o que faltar e restaura as configurações padrão dos três talhões (a T3 altera a densidade do Eucalipto Norte para 1500).
4. Conferir que não sobrou talhão de teste da sessão anterior (a T6 deveria ter excluído).
5. Cronômetro, folha de observação impressa, termo impresso, questionário impresso.
