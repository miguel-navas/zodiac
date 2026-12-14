## ADDED Requirements

### Requirement: Gerar mapa com hora conhecida
O sistema MUST converter a hora civil pelo fuso da localidade na data informada e calcular o mapa sem consultar um modelo de IA.

#### Scenario: Horário de verão histórico
- **WHEN** uma data fictícia cai em período de horário de verão na cidade confirmada
- **THEN** o instante e as posições correspondem à referência histórica e às convenções selecionadas

#### Scenario: Hora local ambígua ou inexistente
- **WHEN** a hora local é repetida ou não existiu
- **THEN** o sistema pede respectivamente a ocorrência correta ou uma hora válida, sem assumir um instante

### Requirement: Representar hora desconhecida
O sistema MUST omitir Ascendente e casas se a hora de nascimento for desconhecida e indicar elementos que variam no dia local.

#### Scenario: Lua muda de signo
- **WHEN** a hora não é informada e a Lua cruza a fronteira de signo nesse dia civil
- **THEN** o app mostra os signos possíveis, sem atribuir um deles como certo

### Requirement: Explorar o mapa em português
O sistema MUST expor os elementos calculados e suas explicações em PT-BR, por meio da roda e de uma lista textual equivalente.

#### Scenario: Navegação sem toque
- **WHEN** a pessoa usa teclado para escolher um elemento na lista
- **THEN** encontra a mesma explicação oferecida pela roda

### Requirement: Ler o mapa sem enviar dados de nascimento à IA
O sistema MUST manter a IA opcional, limitar a entrada a fatos calculados e conteúdo editorial, e retornar a leitura editorial caso a IA falhe.

#### Scenario: IA indisponível ou referência inválida
- **WHEN** a IA não responde ou cita um elemento ausente do mapa
- **THEN** o mapa continua disponível com a leitura editorial

#### Scenario: Inspeção da solicitação ao modelo
- **WHEN** o usuário pede uma leitura com IA
- **THEN** a solicitação contém apenas fatos do mapa e conteúdo editorial, sem nome, data, hora, cidade ou coordenadas de nascimento

### Requirement: Mostrar planetas e aspectos com as mesmas posições do mapa
Com hora conhecida, o sistema MUST calcular os oito planetas e os cinco aspectos do piloto a partir das longitudes tropicais geocêntricas. Sem hora, MUST omitir os aspectos e graus exatos dos planetas.

#### Scenario: Aspecto através da virada do zodíaco
- **WHEN** Vênus e Plutão do exemplo fictício de 9 de abril de 2024 às 00:00 UTC são calculados
- **THEN** a menor separação circular produz um sextil dentro do orbe configurado, apresentado na roda e na lista

#### Scenario: Planetas com hora desconhecida
- **WHEN** a data é informada sem hora
- **THEN** são apresentados signos possíveis para os planetas sem exibir longitude ou aspectos como exatos

#### Scenario: Leitura editorial vinculada aos pontos do mapa
- **WHEN** Sol, Lua ou Ascendente são exibidos na lista e na roda
- **THEN** suas leituras em português usam o mesmo signo calculado, sem modelo de IA

#### Scenario: Ascendente indisponível e posição lunar incerta
- **WHEN** a pessoa informa uma data de transição lunar sem hora de nascimento
- **THEN** a leitura marca os signos lunares como possibilidades e não interpreta Ascendente

### Requirement: Limitar a síntese local a dados calculados e escolhas válidas
Quando solicitada, a síntese MUST enviar apenas os três identificadores de signo ao Ollama local. O modelo seleciona a ordem dos três pontos e um foco editorial permitido; o app não exibe prosa livre vinda do modelo.

#### Scenario: Síntese sem hora de nascimento
- **WHEN** o mapa foi gerado com hora desconhecida
- **THEN** a interface mantém a leitura editorial e não aciona a síntese no Ollama

#### Scenario: Resposta com referência inventada ou duplicada
- **WHEN** a saída do modelo contém referência inexistente ou repetida, texto adicional ou foco fora do catálogo
- **THEN** o app mantém apenas a leitura editorial existente

### Requirement: Selecionar localidade no catálogo local
O piloto MUST oferecer as 27 capitais brasileiras e associar cada uma a suas coordenadas de referência e a um identificador de fuso IANA. Sem localidade confirmada, o cálculo MUST NOT presumir a hora do computador nem substituir a cidade por São Paulo.

#### Scenario: Fusos históricos distintos
- **WHEN** é informada a mesma hora civil fictícia de 4 de novembro de 2018, 00:30, em São Paulo e no Recife
- **THEN** o sistema rejeita a hora inexistente em São Paulo e aceita essa hora no Recife, aplicando o respectivo fuso histórico

#### Scenario: Cidades distintas no mesmo instante
- **WHEN** Recife e São Paulo são calculados às 21:00 de 8 de abril de 2024
- **THEN** as posições geocêntricas correspondem ao mesmo instante, e o Ascendente é calculado com as coordenadas de cada cidade

#### Scenario: Dia civil de outra capital sem hora
- **WHEN** é solicitado 8 de abril de 2024 em Rio Branco sem hora
- **THEN** a janela UTC começa às 05:00 do dia 8 e termina às 05:00 do dia 9, sem calcular Ascendente ou casas

### Requirement: Filtrar localidade e exibir ângulos e temas do mapa
A interface MUST selecionar UF antes da cidade, não coletar sexo e adaptar o layout à largura disponível. Com hora conhecida, MUST apresentar Ascendente, Meio do Céu, Descendente e Fundo do Céu calculados, separados das cúspides de signo inteiro. A interpretação por temas MUST indicar as posições que sustentam cada leitura e não atribuir graus, casas ou aspectos no modo sem hora.

#### Scenario: Trocar a UF
- **WHEN** uma cidade do Acre está selecionada e a UF muda para Pernambuco
- **THEN** a cidade e o mapa anteriores são limpos e somente cidades cadastradas em Pernambuco são elegíveis

#### Scenario: Leitura guiada e ângulos
- **WHEN** o mapa é calculado com hora e a pessoa abre a pergunta guiada sobre vínculos
- **THEN** o card mostra os quatro ângulos do mapa e a pergunta leva às referências de Vênus usadas no tema de vida afetiva

#### Scenario: Sem hora com incerteza de elementos
- **WHEN** ao menos um dos dez pontos considerados pode mudar de signo durante o dia civil
- **THEN** os ângulos são omitidos e a contagem de elementos não é apresentada como fixa

### Requirement: Pesquisar municípios e calcular mapas desde 1930
O sistema MUST oferecer pesquisa de cidades por UF no catálogo brasileiro offline e exigir uma sugestão válida antes de calcular. O intervalo é 1930 a 2050, e para datas anteriores a 1970 o sistema MUST informar a limitação de precisão do fuso histórico.

#### Scenario: Busca sem acento e seleção por teclado
- **WHEN** a pessoa seleciona São Paulo, digita santo andre e confirma a sugestão pelo teclado
- **THEN** o cálculo usa as coordenadas de Santo André, não as da capital, e a seleção anterior é descartada se a UF mudar

#### Scenario: Fusos regionais distintos
- **WHEN** são calculados mapas do Amazonas e do Pará com sedes em regiões de fuso distintas
- **THEN** cada sede usa o identificador IANA regional, incluindo as mudanças históricas aplicáveis

#### Scenario: Primeira data suportada
- **WHEN** é calculado um mapa de 1 de janeiro de 1930 para Santo André
- **THEN** o mapa apresenta o aviso de fuso histórico estimado e retorna as posições calculadas, sem chamar a IA nem uma geocodificação externa
