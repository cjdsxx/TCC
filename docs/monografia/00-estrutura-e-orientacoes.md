# Monografia: estrutura, estado e orientações

> **Aviso (20/10/2026): estes rascunhos não serão entregues.** Após a reunião com o orientador, o formato final do TCC passou a ser um **artigo de desenvolvimento de sistema**, em `docs/artigo/`. Os capítulos deste diretório foram escritos no enquadramento antigo (plataforma extensível com três tipos de análise, incluindo café, e medição do erro do contador de eucalipto como objetivo deste TCC). Café foi removido do sistema e a medição de erro é do TCC do colega. Use estes arquivos apenas como material de apoio e fonte de trechos e referências para o artigo; o plano vigente está em `PLANO.md`.

**Título provisório:** Plataforma extensível para análise de imagens orbitais no monitoramento rural: arquitetura de integração e estudo de caso em contagem de árvores de eucalipto

**Entrega:** 1º de dezembro de 2026. Este diretório contém um arquivo Markdown por capítulo. Última atualização dos rascunhos: 16 de outubro de 2026.

## Regra única

**O aluno revisa e assume cada frase.** Os rascunhos foram escritos a partir do código e de referências verificadas, mas a autoria é do aluno. Nenhuma frase vai para a versão final sem que ele a tenha lido, entendido e, se preciso, reescrito com as próprias palavras. Isso vale em especial para as decisões de projeto e para as limitações: a banca vai perguntar sobre elas.

## Sumário e estado

| Capítulo | Arquivo | Conteúdo esperado | Palavras (aprox.) | Estado |
|---|---|---|---:|---|
| 1 Introdução | `01-introducao.md` | Contexto do monitoramento rural por imagem, heterogeneidade de modelos e equipes independentes; problema; pergunta de pesquisa; objetivo geral e OE1 a OE5; justificativa prática, técnica e metodológica; delimitação; organização do texto. | 1.270 | rascunho completo |
| 2 Referencial teórico | `02-referencial-teorico.md` | Sensoriamento remoto e CBERS-4A; tiles XYZ e Esri; índices de vegetação (ExG), Otsu, transformada de distância e detecção de copas; ocultação de informação, aberto-fechado, REST e OpenAPI, mensageria e `SKIP LOCKED`, adaptadores como processos; DSR (Hevner, Peffers, Gregor e Hevner); ISO 9241-11, SUS, tamanho de amostra e limites de tempo de resposta. | 2.150 | rascunho com 5 lacunas de referência |
| 3 Metodologia | `03-metodologia.md` | DSR como método; mapeamento das seis atividades de Peffers et al. aos ciclos executados; três ciclos (contrato, construção, instrumentação); instrumentos por objetivo (bench, E2E, diff, SUS, contagem manual); ambiente; limitações metodológicas. | 1.300 | rascunho completo; ambiente do bench pendente |
| 4 Arquitetura | `04-arquitetura.md` | Diagrama de componentes; contrato de duas rotas e por que mínimo; descoberta por `/health`; diagrama de sequência da análise; modelo de dados; insights com limiares exatos; seis decisões com trade-offs; dois níveis de extensibilidade (OE4). | 3.340 | rascunho completo |
| 5 Implementação | `05-implementacao.md` | Stack com versões; estrutura do repositório; baseline de eucalipto em cinco passos; stubs determinísticos por hash; frontend (vistas, dados, gráfico, overlay, direção visual); testes unitários e seis E2E; execução; seed. | 2.790 | rascunho completo; figuras e capturas pendentes |
| 6 Avaliação | `06-avaliacao.md` | Extensibilidade (método e tabelas de diff); desempenho (bench por tipo e etapa, mediana e p95, interpretação da fila); usabilidade (tarefas, SUS, tabelas); erro do baseline (tabela); síntese por objetivo; ameaças à validade. | 2.130 | template; todas as medições pendentes |
| 7 Conclusão | `07-conclusao.md` | Retomada da pergunta; síntese por objetivo; limitações reunidas; trabalhos futuros; considerações finais. | 1.120 | rascunho; frases de OE5 e erro pendentes |
| Referências | `referencias.md` | 36 entradas verificadas, formato ABNT aproximado, com URL ou DOI e acesso em 16 out. 2026. | 1.170 | completo para o texto atual |

Total aproximado: 15.300 palavras, incluindo tabelas e marcadores.

## Elementos ainda não escritos

- Resumo e abstract (escrever por último, a partir do Capítulo 7 e dos resultados).
- Lista de figuras, tabelas e siglas.
- Capa, folha de rosto, ficha, folha de aprovação, dedicatória e agradecimentos (modelo da instituição).
- Apêndices: roteiro de tarefas e questionário SUS (vêm de `docs/avaliacao/`), tabela bruta do bench, saída dos testes.

## Orientações de formatação ABNT

1. Confirme com a coordenação qual manual vale: a instituição costuma ter um modelo próprio que prevalece sobre a norma genérica.
2. Estrutura geral conforme NBR 14724: elementos pré-textuais, textuais (os sete capítulos) e pós-textuais (referências, apêndices, anexos).
3. Fonte 12 no texto, 10 em citações longas, notas, legendas e tabelas; espaçamento 1,5 no texto e simples nas exceções; margens 3 cm (esquerda e superior) e 2 cm (direita e inferior).
4. Citações no texto no sistema autor-data conforme NBR 10520: (HEVNER et al., 2004) entre parênteses; Hevner et al. (2004) quando o autor faz parte da frase. Os rascunhos já seguem esse padrão.
5. Referências conforme NBR 6023, em ordem alfabética, alinhadas à esquerda, espaçamento simples, separadas por uma linha em branco. O arquivo `referencias.md` está nesse formato de forma aproximada; conferir o destaque do título do veículo.
6. Figuras e tabelas com título acima e fonte abaixo. Os diagramas Mermaid dos Capítulos 4 e 5 devem ser exportados como imagem para a versão final.
7. Tabelas sem bordas laterais, cabeçalho em negrito, números alinhados à direita.
8. Siglas por extenso na primeira ocorrência, seguidas da sigla entre parênteses, e depois só a sigla.
9. Numeração progressiva das seções conforme NBR 6024, no máximo cinco níveis.
10. Voz impessoal, tempo verbal consistente (pretérito para o que foi feito, presente para o que o sistema faz), sem primeira pessoa.

## Marcadores a resolver

### Referências necessárias

| Arquivo | Linha | Descrição |
|---|---:|---|
| `02-referencial-teorico.md` | 7 | Livro-texto de sensoriamento remoto em português (Jensen ou Novo) para resolução espacial, espectral, radiométrica e temporal |
| `02-referencial-teorico.md` | 29 | Fonte para transformada de distância como etapa de separação de objetos em contato (Gonzalez e Woods, morfologia) |
| `02-referencial-teorico.md` | 35 | Trabalho sobre estimativa de maturação de café por imagem |
| `02-referencial-teorico.md` | 35 | Trabalho sobre estimativa de área ou volume de corpos d'água por imagem orbital |
| `02-referencial-teorico.md` | 55 | Fonte sobre arquitetura de serviços e isolamento de falhas (Newman; Richards e Ford) |
| `04-arquitetura.md` | 183 | Critério agronômico para o ponto de colheita do café por fração de frutos maduros |

### Resultados pendentes

| Arquivo | Linha | O que medir ou produzir |
|---|---:|---|
| `03-metodologia.md` | 76 | Especificação da máquina do bench: CPU, memória, versão do Docker Desktop |
| `05-implementacao.md` | 34 | Fixar versões em `requirements.txt` dos adaptadores e registrar versões exatas do lockfile |
| `05-implementacao.md` | 74 | Figura do pipeline do baseline: imagem, máscara ExG+Otsu, transformada de distância, overlay |
| `05-implementacao.md` | 128 | Capturas de tela das três vistas e do detalhe com overlay |
| `05-implementacao.md` | 155 | Saída de `npx playwright test` com os seis testes verdes e a duração |
| `06-avaliacao.md` | 3, 23 | `git diff --stat` entre os commits de entrada de cada adaptador |
| `06-avaliacao.md` | 34 | Número de linhas de cada `case` de nível 2 |
| `06-avaliacao.md` | 56, 60 | Ambiente do bench e n de execuções |
| `06-avaliacao.md` | 80 | Tabela 6.3 preenchida com `npm run bench` e JSON anexado |
| `06-avaliacao.md` | 129 | Pontuações SUS, média, desvio padrão e mediana |
| `06-avaliacao.md` | 143 | Sucesso e tempo por tarefa |
| `06-avaliacao.md` | 165 | Erro do baseline em pelo menos um talhão real |
| `06-avaliacao.md` | 179-182 | Síntese por objetivo: capturas, diff, desempenho, usabilidade |
| `07-conclusao.md` | 23 | Frase com a média do SUS e com a mediana do tempo total por tipo |
| `07-conclusao.md` | 25 | Frase com o erro relativo do baseline e sua direção |

## Pontos que a banca tende a questionar

- Por que "projeção de tendência" e não "previsão": a resposta está na Seção 4.6 e na limitação da Seção 7.3.
- O que "zero linhas no núcleo" cobre e o que não cobre: Seção 4.8 e Tabelas 6.1 e 6.2.
- Licença das imagens Esri: Seção 2.1 e 4.7.4. O uso é acadêmico e não comercial; a cena CBERS-4A é a fonte com licença aberta.
- Tamanho da amostra do SUS: Seção 2.5 e 6.6.
- Por que o baseline e não uma rede neural: Seção 2.2.3, 5.3 e trabalhos futuros.

## Ordem sugerida de revisão

1. Capítulo 4, porque é a contribuição e tudo o mais aponta para ele.
2. Capítulo 1, para alinhar a pergunta e os objetivos ao que o Capítulo 4 entrega.
3. Capítulo 5, conferindo cada afirmação contra o código.
4. Capítulo 2 e as referências necessárias.
5. Capítulo 3.
6. Capítulo 6 e 7 após as medições de novembro.
7. Resumo e abstract.
