# 2 Referencial teórico

> Estado: rascunho. As seções 2.1 a 2.5 estão sustentadas por referências verificadas. Parágrafos marcados com `[REF NECESSÁRIA]` precisam de fonte antes da versão final.

## 2.1 Sensoriamento remoto e imagens orbitais públicas

Sensoriamento remoto é a obtenção de informação sobre a superfície terrestre a partir de sensores embarcados em plataformas orbitais ou aéreas, sem contato físico com o alvo. Para o monitoramento agrícola e florestal, duas características do sensor são determinantes: a resolução espacial, que define o menor objeto distinguível, e a resolução temporal, que define a frequência de revisita. `[REF NECESSÁRIA: livro-texto de sensoriamento remoto em português, por exemplo Jensen ou Novo, para a definição de resolução espacial, espectral, radiométrica e temporal]`

O programa CBERS (China-Brazil Earth Resources Satellite) é a principal fonte brasileira de imagens orbitais de distribuição aberta. O CBERS-4A, lançado em 20 de dezembro de 2019, carrega três câmeras imageadoras. A câmera WPM (Wide Scan Panchromatic and Multispectral) produz imagens pancromáticas com 2 m de resolução espacial e multiespectrais com 8 m, em quatro bandas (azul, verde, vermelho e infravermelho próximo), com faixa de 92 km e revisita de 31 dias (INPE, 2026b). A câmera MUX opera em torno de 16 m e a WFI em 55 m, esta com revisita de até 5 dias (INPE, 2026a). Os produtos são distribuídos pelo INPE em níveis de processamento 2 e 4 e podem ser consultados por catálogo STAC e pelo Data Cube Explorer (INPE, 2026a).

Para a contagem de árvores individuais, a resolução de 2 m da banda pancromática é o limite inferior aceitável: uma copa adulta de eucalipto em plantio comercial, com 4 a 6 m de diâmetro, ocupa de 2 a 3 pixels, o que torna a separação de copas vizinhas difícil. Ke e Quackenbush (2011), ao revisar métodos de detecção e delineação de copas, destacam que a relação entre a resolução da imagem e o tamanho da copa é o fator que mais condiciona a escolha do algoritmo. Por essa razão, a plataforma utiliza, para demonstração, um serviço de tiles de satélite com resolução de aproximadamente 0,6 m por pixel em zoom 18, que permite que uma copa ocupe de 7 a 10 pixels.

Serviços de mapas na web distribuem imagens no esquema de tiles conhecido como *slippy map*: a superfície é projetada em Web Mercator (EPSG:3857) e dividida, em cada nível de zoom *z*, em 2^z × 2^z tiles de 256 × 256 pixels. A resolução no equador é dada por 40.075.016,686 / (256 × 2^z) metros por pixel, e deve ser multiplicada pelo cosseno da latitude para outras posições (OPENSTREETMAP WIKI, 2026a; 2026b). Em zoom 18, isso resulta em cerca de 0,597 m por pixel no equador e em cerca de 0,56 m por pixel na latitude de 21° sul, região dos talhões de demonstração deste trabalho. O serviço Esri World Imagery, usado como padrão, exige atribuição dos provedores de imagem em qualquer mapa publicado e restringe o uso comercial a licenças ArcGIS (ESRI, 2026a; 2026b). O uso neste trabalho é acadêmico e não comercial.

## 2.2 Visão computacional aplicada ao rural

### 2.2.1 Índices de vegetação em imagens RGB

Quando apenas as bandas visíveis estão disponíveis, a separação entre vegetação e solo pode ser feita por índices de cor. Woebbecke et al. (1995) compararam diversos índices derivados de coordenadas cromáticas e identificaram o índice de excesso de verde, ExG = 2g − r − b, como um dos que melhor distinguem plantas de fundos de solo e resíduo sob diferentes condições de iluminação. Meyer e Neto (2008) verificaram o ExG combinado ao limiar de Otsu em imagens de cultivo e propuseram a variante ExG − ExR, que dispensa limiar. O baseline deste trabalho adota o ExG com Otsu por ser a combinação mais simples e mais difundida.

### 2.2.2 Limiar de Otsu

O método de Otsu (1979) seleciona automaticamente um limiar de binarização a partir do histograma de níveis de cinza, maximizando a variância entre as duas classes resultantes, o que equivale a minimizar a variância intraclasse. É um método não supervisionado, sem parâmetro, e por isso adequado a um baseline que precisa funcionar em imagens de regiões e datas diferentes sem calibração manual.

### 2.2.3 Detecção e delineação de copas individuais

A detecção de árvores individuais em imagens de alta resolução é um problema clássico de sensoriamento remoto florestal. Ke e Quackenbush (2011) classificam os métodos em famílias: detecção de máximos locais, segmentação por crescimento de regiões, segmentação por *watershed* e detecção de vales entre copas. Wang, Gong e Biging (2004) combinaram a detecção de topos de árvore por máximos locais com a segmentação por *watershed* controlada por marcadores para delinear copas em imagens aéreas com 60 cm de resolução.

A transformada de distância é uma ferramenta recorrente nessas abordagens. Aplicada a uma máscara binária de vegetação, ela atribui a cada pixel de copa a distância até o pixel de fundo mais próximo. O centro de cada copa aparece então como um máximo local da transformada, mesmo quando copas vizinhas se tocam e formam um único componente conexo na máscara. Essa é a estratégia do baseline deste trabalho: máscara por ExG e Otsu, transformada de distância e máximos locais com janela ajustada ao tamanho esperado da copa em pixels. `[REF NECESSÁRIA: fonte específica para transformada de distância como etapa de separação de objetos em contato, por exemplo Gonzalez e Woods, Digital Image Processing, capítulo de morfologia]`

Abordagens recentes usam redes neurais convolucionais. Weinstein et al. (2019) treinaram um detector de copas em imagens RGB de forma semissupervisionada, inicializando o treinamento com delineações derivadas de LiDAR e refinando com poucas anotações manuais. O pacote DeepForest (WEINSTEIN et al., 2020) disponibiliza esse detector pré-treinado em Python. Ele foi considerado como alternativa ao baseline, caso o modelo do colega não fosse entregue, e é citado como trabalho futuro.

### 2.2.4 Outros tipos de análise

Os adaptadores de maturação de café e de capacidade de reservatório são simulados neste trabalho. Para a versão final, convém um parágrafo-guia sobre o estado da arte em cada tema. `[REF NECESSÁRIA: trabalho sobre estimativa de maturação de café por imagem, de preferência brasileiro]` `[REF NECESSÁRIA: trabalho sobre estimativa de área ou volume de corpos d'água por imagem orbital]`

## 2.3 Arquitetura de integração

### 2.3.1 Ocultação de informação e extensibilidade

Parnas (1972) propôs que a decomposição de um sistema em módulos deve esconder as decisões de projeto que têm maior probabilidade de mudar, de forma que cada módulo conheça apenas a interface dos demais. Meyer (1988) formulou o princípio aberto-fechado: um módulo deve estar aberto para extensão e fechado para modificação, isto é, deve ser possível acrescentar comportamento sem alterar o código já existente e testado. Na plataforma deste trabalho, a decisão escondida é a implementação de cada modelo de análise, e o módulo fechado é o núcleo da API, que só conhece o contrato.

### 2.3.2 Contratos de API

Fielding (2000) definiu o estilo arquitetural REST, que orienta a construção de serviços sobre HTTP com recursos identificados por URI e representações negociadas. A OpenAPI Specification, na versão 3.1.0, é um formato aberto para descrever interfaces HTTP de forma legível por humanos e por ferramentas, alinhado ao JSON Schema 2020-12 (OPENAPI INITIATIVE, 2021). Um contrato OpenAPI permite que equipes independentes implementem e consumam a mesma interface sem compartilhar código, e permite validar automaticamente se uma resposta está conforme o esquema. Neste trabalho, o contrato do adaptador é descrito em OpenAPI 3.1.0 e validado, em tempo de execução, por esquemas Zod no núcleo.

### 2.3.3 Mensageria e fila de trabalho

Hohpe e Woolf (2003) catalogaram padrões de integração baseados em mensagens. Dois deles sustentam o pipeline deste trabalho: o canal ponto a ponto, no qual cada mensagem é consumida por exatamente um receptor, e os consumidores concorrentes (*Competing Consumers*), nos quais vários receptores disputam as mensagens de um mesmo canal. Uma fila de trabalho desacopla o produtor da mensagem, aqui a rota HTTP que recebe a imagem, do consumidor, aqui o trabalhador que chama o adaptador, e permite que a resposta HTTP retorne imediatamente com um identificador, enquanto o processamento segue em segundo plano.

Uma fila pode ser implementada por um *broker* dedicado ou sobre o próprio banco relacional. O PostgreSQL, desde a versão 9.5, oferece a opção `SKIP LOCKED` nas cláusulas de bloqueio do `SELECT`: linhas que não podem ser bloqueadas imediatamente são puladas, em vez de fazer a transação esperar. A documentação indica que essa semântica, embora inconsistente para uso geral, é adequada para evitar contenção entre múltiplos consumidores de uma tabela usada como fila (POSTGRESQL GLOBAL DEVELOPMENT GROUP, 2026). Esse mecanismo é a base do trabalhador da plataforma.

### 2.3.4 Adaptadores como processos independentes

Executar cada modelo como processo HTTP separado, em seu próprio contêiner, tem três consequências. A primeira é independência de linguagem: o núcleo em TypeScript conversa com adaptadores em Python sem ponte de interoperabilidade. A segunda é isolamento de falha: um adaptador que trava não derruba a API. A terceira é descoberta dinâmica: o núcleo pode perguntar a cada adaptador quem ele é, em vez de carregar uma lista fixa de tipos. `[REF NECESSÁRIA: fonte sobre arquitetura de serviços e isolamento de falhas, por exemplo Newman, Building Microservices, ou Richards e Ford, Fundamentals of Software Architecture]`

## 2.4 Design Science Research

Hevner et al. (2004) caracterizam a pesquisa em sistemas de informação por dois paradigmas complementares: a ciência comportamental, que desenvolve e verifica teorias explicativas, e a ciência do projeto (*design science*), que estende as capacidades humanas e organizacionais pela criação de artefatos inovadores. Os autores propõem sete diretrizes, entre elas: o resultado deve ser um artefato viável, o artefato deve resolver um problema relevante, sua utilidade e qualidade devem ser avaliadas com rigor, e a pesquisa deve ser comunicada tanto para público técnico quanto gerencial.

Peffers et al. (2007) operacionalizam a DSR em um processo de seis atividades: identificação do problema e motivação, definição dos objetivos da solução, projeto e desenvolvimento, demonstração, avaliação e comunicação. O processo admite entradas em diferentes pontos e iteração entre avaliação e projeto. Gregor e Hevner (2013) complementam com um esquema de apresentação para publicações de DSR, no qual a descrição do artefato substitui a seção de resultados tradicional, e com uma matriz de contribuição que situa o trabalho conforme a maturidade do problema e da solução.

Neste trabalho, o artefato é a plataforma. A contribuição situa-se, na matriz de Gregor e Hevner (2013), como melhoria (*improvement*): o problema de integrar modelos heterogêneos é conhecido, e a solução aplica técnicas conhecidas, como contratos de API e filas de trabalho, em um arranjo específico para o monitoramento rural por equipes independentes. O Capítulo 3 mapeia as seis atividades de Peffers et al. (2007) às etapas executadas.

## 2.5 Avaliação de usabilidade

A norma ISO 9241-11:2018 define usabilidade como a medida em que um sistema, produto ou serviço pode ser usado por usuários específicos para atingir objetivos específicos com eficácia, eficiência e satisfação em um contexto de uso específico (ISO, 2018). A norma enfatiza que usabilidade não é atributo do produto isolado, mas um resultado do uso em contexto.

O System Usability Scale (SUS), proposto por Brooke (1996), é um questionário de dez itens em escala Likert de cinco pontos, com itens alternadamente positivos e negativos, que produz uma pontuação de 0 a 100. Lewis (2018) revisa três décadas de uso do instrumento e confirma sua confiabilidade e sua ampla adoção como medida padronizada de usabilidade percebida. Sauro e Lewis (2016), a partir de centenas de estudos industriais, situam a média em 68 pontos e propõem uma escala de notas curva, na qual 80 corresponde aproximadamente a A−. Bangor, Kortum e Miller (2009) adicionaram ao SUS uma escala de adjetivos, de "pior imaginável" a "melhor imaginável", que se correlaciona fortemente com a pontuação (r = 0,822) e ajuda a interpretar valores individuais.

Quanto ao tamanho da amostra, Tullis e Stetson (2004) compararam cinco questionários em subamostras de 6 a 14 participantes e observaram que o SUS foi o mais rápido a convergir para a conclusão obtida com a amostra completa, atingindo 75% de concordância com 8 participantes e 100% com 12. Brooke (2013), em retrospectiva, resume que o SUS permite uma medida confiável de usabilidade percebida com amostras pequenas, entre 8 e 12 usuários. A avaliação prevista neste trabalho, com 5 a 8 participantes, situa-se no limite inferior dessa faixa, o que é registrado como ameaça à validade no Capítulo 6.

Por fim, Nielsen (1993) estabelece três limites de tempo de resposta relevantes para a interpretação das latências medidas no Capítulo 6: 0,1 s para a sensação de resposta instantânea, 1 s para manter o fluxo de pensamento do usuário sem interrupção e 10 s para manter a atenção na tarefa, acima do qual o sistema deve fornecer indicação de progresso. Esses limites orientam a escolha do intervalo de atualização da interface e a apresentação do status da análise.
