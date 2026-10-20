# Kit de avaliação do Talhão Vista (OE5)

Material para a avaliação de usabilidade com SUS (System Usability Scale). Semana prevista: 13 a 19 de novembro de 2026. Os resultados entram na seção de avaliação do artigo (`docs/artigo/`).

## Arquivos e ordem de uso

| Ordem | Arquivo | Quando usar |
|---|---|---|
| 1 | `01-protocolo-avaliacao-usabilidade.md` | Ler inteiro antes de recrutar. Define objetivo, perfil, ambiente, procedimento, métricas e limitações. |
| 2 | `04-termo-consentimento.md` | Imprimir uma cópia por participante. Revisar com o orientador antes. |
| 3 | `02-roteiro-tarefas.md` | Na sessão: o moderador lê os enunciados e preenche a folha de observação. |
| 4 | `talhao-teste.csv` | Copiar para a área de trabalho do notebook antes da sessão: é o arquivo que o participante importa na T4. |
| 5 | `03-questionario-sus.md` | No fim da sessão: o participante responde sozinho. |
| 6 | `sus-respostas.csv` | Depois da sessão: transcrever respostas e tempos. Apagar as linhas de exemplo. |
| 7 | `calcular_sus.py` | Depois de todas as sessões: `python calcular_sus.py sus-respostas.csv` gera as tabelas para o artigo. |

A medição do erro do contador de eucalipto não faz parte deste TCC; o protocolo ficou em `docs/para-colega-eucalipto/protocolo-erro.md` para o colega responsável.

## Checklist antes de cada sessão

1. `docker compose up -d` e conferir que a internet está funcionando (a T4 baixa a imagem de satélite).
2. `docker compose exec api npm run seed -- --reset`: apaga tudo e recria os 2 talhões e os 4 reservatórios com datas relativas a hoje. Isso também remove o Talhão Teste de uma sessão anterior e restaura a densidade planejada do Talhão 7 (que a T3 muda para 1.450).
3. Copiar `talhao-teste.csv` para a área de trabalho do notebook.
4. Abrir http://localhost:5174 no navegador em janela limpa (sem abas extras, sem zoom), na vista Painel.
5. Preencher as respostas esperadas do roteiro (T2, T3 e T5) olhando o sistema.
6. Cronômetro, folha de observação impressa, termo impresso, questionário impresso.
