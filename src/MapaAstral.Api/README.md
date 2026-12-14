# API local · Mapa Astral
.NET 8. Somente loopback, sem banco, IA, telemetria de conteúdo ou chamadas externas durante a consulta. Usa São Paulo (SP), coordenadas de referência da cidade e fuso IANA America/Sao_Paulo. Intervalo inicial 1970–2050: restrição do piloto, não garantia de precisão em toda a faixa.

Execute da raiz: `dotnet run --project .\src\MapaAstral.Api\MapaAstral.Api.csproj`. A base padrão é `http://127.0.0.1:5077`. Para execução local também é possível definir `$env:MAPA_ASTRAL_PORT`.

- GET /health: processo disponível.
- GET /api/v1/cidades: catálogo inicial.
- POST /api/v1/mapas: envie JSON. Exemplo fictício: `{"cidadeId":"sao-paulo-sp","data":"2024-04-08","hora":"21:00"}`.
- Sem hora: omita `hora`; retorna faixa de signos possíveis, sem graus exatos, ascendente ou casas. Uma margem conservadora de 0,02° evita resolver uma fronteira sem segurança; a validação completa de todas as datas é posterior.
- Hora duplicada: HTTP 409 com opções; reenvie com `offsetMinutos` de uma delas. Hora que não existiu: HTTP 422. Dados inválidos: HTTP 400.
- Hora conhecida: retorna Sol, Lua, Ascendente e 12 casas de signo inteiro. Também retorna Mercúrio a Plutão e os cinco aspectos principais. Não oferece interpretação por IA.

`NatalAngles` é compilado da mesma fonte do experimento para esta fatia inicial, sem incluir Swiss Ephemeris como dependência.

## Evidência
No Windows: compilação com zero alertas/erros e 11 verificações HTTP aprovadas contra a API em execução. Para repetir após compilar, use `pwsh -File .\src\MapaAstral.Api\Testar-Api.ps1`. O script escolhe uma porta local temporária e encerra seu próprio processo.

No OpenSpec, isso cobre parcialmente 2.1 e 2.2: apenas São Paulo, Sol, Lua, Ascendente e casas. Os itens permanecem abertos até implementar o restante do escopo.

## Tela do atlas natal
A raiz / serve o formulário e a roda no mesmo endereço da API. HTML, CSS, JavaScript e SVG nativos nesta primeira fatia: não há servidor de front separado nem dependências de runtime para a interface. O catálogo é carregado pela API, e a roda e a lista derivam da mesma resposta. Abra http://127.0.0.1:5077 no PC em que o servidor roda.

Teste de interface (Edge no Windows): compile a API; em tests-ui, rode npm ci e npm test. Verificado em 390 e 1280 px, com exemplo fictício, seleção do Ascendente por teclado, fluxo sem hora e tratamento das horas ambígua e inexistente. Os 11 testes HTTP também passaram após a integração.

## Planetas e aspectos (piloto-2)
Os oito planetas foram comparados com a [tabela Astrodienst de 9 de abril de 2024 às 00:00 UTC, p. 3](https://www.astro.com/swisseph/ae/2000/ae_2024.pdf?nhor=3btyp%3Dw2gwrs%3D3usechpref%3D1#page=3), com tolerância de 0,02° para esta referência. As 14 verificações HTTP e os testes do Edge em 390 e 1280 px passaram. A relação Vênus–Plutão confirma o sextil que atravessa 0° do zodíaco. Os orbes estão no design do OpenSpec; são escolhas do piloto e aparecem no contrato da API. São Paulo continua como a única localidade; não há integração de IA nem publicação.

## Leitura editorial (Sol, Lua e Ascendente)
36 textos em português, um por combinação de ponto e signo. A tela consulta a mesma resposta da API que gera a roda, e destaca a seção correspondente quando o ponto é escolhido. No modo sem hora, rotula as duas leituras lunares quando aplicável e não interpreta Ascendente. Nenhuma geração por IA ou coleta de dados. Testado no Edge em 390 e 1280 px com o exemplo sintético e o dia de transição lunar.

## Síntese opcional com Ollama local
O botão é separado do cálculo natal. Com hora conhecida, envia apenas os identificadores de signo de Sol, Lua e Ascendente ao endpoint local /api/v1/leituras. A API encaminha o trio ao Gemma já instalado, via loopback em 127.0.0.1:11434 e sem proxy ou redirecionamento. Não envia nome, data, hora, cidade, coordenadas ou graus, e não registra nem salva a leitura. Não baixa modelo automaticamente.

O modelo escolhe uma ordem para os três pontos e um foco de reflexão predefinido. O texto vem do catálogo editorial do app, não de prosa livre. O esquema e o servidor rejeitam propriedades extras, referências ausentes/repetidas e focos fora do catálogo. Em falha, ocupação ou espera acima de 45 segundos, devolve fallback editorial. Sem hora, não chama o Ollama.

Teste controlado no Edge: em src/MapaAstral.Api, execute node .\tests-ui\leitura-ia.mjs após compilar e instalar as dependências de testes; --real também testa o Gemma local com três signos fictícios.

Evidência no Windows: a API retornou um plano válido usando o Gemma local real com um trio fictício. No Edge, um Ollama simulado permitiu verificar a interface, o payload restrito, a rejeição de resposta inválida e o fallback na indisponibilidade.

### Síntese integrada
O app combina as três posições em um parágrafo novo, distinguindo signo compartilhado, elemento compartilhado e combinações diferentes. As referências clicáveis levam à posição correspondente na roda e ao cartão editorial. O modelo ainda só escolhe a ordem e o foco, e não envia prosa para a tela. Verificação: 5.184 combinações de signos e focos no teste sintese.mjs; no Edge, o trio fictício foi sintetizado e os links e o fallback funcionaram.

## Catálogo das capitais (piloto-3, estado atual)
O piloto passou de São Paulo para as 27 capitais. A faixa permanece 1970–2050. As coordenadas são referências de sede, não coordenadas de um endereço de nascimento. O catálogo usa as sedes atuais para as datas consultadas; não representa divisões administrativas históricas nem todos os municípios. A API e o cálculo permanecem locais e a síntese opcional ainda envia só os três signos ao Ollama.

Fontes: [IBGE, tabela 1.1.1.2 do Anuário Estatístico](https://anuario.ibge.gov.br/images/aeb/2024/s1/2_pdf/s1t1102.pdf#page=1); para Maceió, [SEMARH, Perfil Municipal, p. 7](https://dados.al.gov.br/catalogo/dataset/c4fcc026-d5b7-40af-854c-bbcf9fe8e5f6/resource/f7ad9fe5-41a5-4641-b5c7-b8a99389940f/download/perfilmaceio2015.pdf#page=7); São Paulo preserva o ponto do cenário sintético inicial para não mudar a comparação. Fusos: [IANA TZDB, zone.tab](https://data.iana.org/time-zones/tzdb/zone.tab), com regras do pacote Noda Time fixado.

Validação no Windows: build sem erros ou alertas, 46 verificações HTTP (incluindo um mapa para cada capital, fusos históricos distintos e janela do dia local sem hora), Edge em 390 e 1280 px e verificação da privacidade e do fallback com Ollama simulado. Esses cenários não são uma comparação astronômica independente para todas as capitais ou datas. Reinicie o processo da API depois de atualizar o código.

## Filtros e leitura por temas
O formulário em desktop ocupa a coluna esquerda na ordem Estado, Cidade, Data e Hora. No celular, formulário e resultado são empilhados. Trocar a UF limpa cidade e resultado; cada UF tem apenas a capital cadastrada neste piloto. Sexo não é coletado. O exemplo de São Paulo permanece disponível.

O card de ângulos reproduz a ideia visual de quatro linhas com signo calculado, no tema escuro. Ascendente e Descendente são opostos no horizonte; Meio do Céu (interseção eclíptica em trânsito superior) e Fundo do Céu são opostos no meridiano. O Meio do Céu não é tomado como a cúspide da Casa 10 em signo inteiro. Dois valores de MC foram comparados à [tabela Swiss Ephemeris, ARMC 37°30′ e 37°45′, p. 153](https://www.astro.com/swisseph/ae/htn_W_e.pdf?nho2=254&nhor=246#page=153) com a tolerância de triagem de 0,02°. Sem hora, não se calculam os quatro ângulos.

Os temas são Identidade, Vida afetiva, Emoções, Elementos, Comunicação e Oportunidades. Vênus, Mercúrio e Júpiter recebem referências à casa de signo inteiro e aspectos quando houver hora. Elementos contam Sol, Lua e oito planetas sem pesos e sem Ascendente; se algum signo for incerto, não há total fixo. As três perguntas guiadas usam os mesmos textos locais, sem chat livre, cobrança ou alteração no contrato do Ollama.

Validação no Windows: 12 cenários do experimento, 47 checks HTTP, Edge a 390 px e 1280 px, além da regressão de privacidade e fallback com Ollama simulado.

## Catálogo brasileiro e cálculo desde 1930 (piloto-4, estado atual)
O intervalo da interface e da API é 1930–2050. GET /api/v1/estados lista as UFs e os totais. GET /api/v1/cidades?uf=SP lista o catálogo daquela UF. O autocomplete ignora acentos e exige selecionar uma sugestão. Com fuso histórico estimado antes de 1970, o resultado avisa sobre a incerteza regional, ainda que haja posições calculadas.

Conferência independente: para Santo André (referência -23,6737°, -46,5432°), 1 de janeiro de 1930, 21h local corresponde a 2 de janeiro, 00h UTC. Swiss Ephemeris 2.10.03 com pysweph 2.10.3.6, posições do Sol e Lua via Moshier, casas W: Sol 280,87762753°, Lua 302,72303390°, Ascendente 134,42648265°, Meio do Céu 56,66607588°. A tolerância da comparação é 0,02°. Isso valida o cenário sintético, não todos os históricos de fuso. A referência não foi adicionada ao runtime.

Os dados e atribuições estão em [dados/README.md](dados/README.md). O catálogo já vem no app; não há consulta externa ao buscar cidades, calcular mapas ou executar a síntese local.
