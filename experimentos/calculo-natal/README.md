# Sprint 1: verificação inicial do cálculo natal

Teste de bancada em .NET 8, somente com exemplos sintéticos. Não é a API do app nem valida aspectos, outros planetas, a interface ou a cobertura geral do modo sem hora.

Execute da raiz: `dotnet run --project .\experimentos\calculo-natal\MapaAstral.Calculo.Verificacao.csproj`.

| Cenário em São Paulo (SP) | Resultado esperado |
|---|---|
| 08/04/2024, 21:00 | 09/04/2024, 00:00 UTC; Sol a 19°37′55″ e Lua a aproximadamente 22°56′ de Áries. |
| 09/04/2024, sem hora | Dia civil de 09/04 03:00 UTC até 10/04 03:00 UTC, exclusivo. As amostras antes e depois da transição sustentam Áries e Touro; não selecionar um signo lunar único. |
| 15/12/2018, 10:00 | 12:00 UTC (UTC−02). |
| 04/11/2018, 00:30 | Não existiu; dia civil de 23 horas. |
| 16/02/2019, 23:30 | Dois instantes possíveis, 17/02 às 01:30 e 02:30 UTC; dia civil de 25 horas. |

Posições tropicais geocêntricas, eclíptica da data. Tolerância de triagem: 0,02° com diferença circular; a Lua está arredondada a minutos na tabela. Não extrapolar esse limite para outras datas ou componentes.

Fontes: [efemérides Astrodienst de 2024, pág. 3](https://www.astro.com/swisseph/ae/2000/ae_2024.pdf?nhor=3btyp%3Dw2gwrs%3D3usechpref%3D1#page=3), [calendário lunar em UT](https://swissephemeris.com/moon/2024), [regras brasileiras na base IANA](https://github.com/eggert/tz/blob/main/southamerica), [Astronomy Engine](https://github.com/cosinekitty/astronomy) e [Noda Time](https://nodatime.org/).

A interface deverá omitir Ascendente e casas quando a hora for desconhecida; as amostras deste projeto verificam a transição lunar, não implementam a busca geral de transições.

## Evidência da execução

Windows, .NET 8; TZDB 2026e. Os seis cenários passaram. A biblioteca calculou Sol 19,631901° e Lua 22,927467° no instante de referência, ambos dentro da tolerância de triagem. Os testes de fuso são independentes dos testes de posições. Esta primeira rodada não cobriu Ascendente ou casas; a rodada abaixo cobre quatro casos sintéticos.

## Ascendente e casas por signo inteiro

Casos sintéticos com latitude −23,5505° e longitude −46,6333° (leste positivo), no zodíaco tropical, sem refração. A casa 1 começa em 0° do signo do Ascendente; o grau exato do Ascendente continua separado. Não é Placidus nem casas iguais a partir do grau do Ascendente.

| Instante UTC | Ascendente de referência | Início da casa 1 |
|---|---:|---:|
| 09/04/2024 00:00 | 252,854895° | 240° |
| 15/12/2018 12:00 | 312,657408° | 300° |
| 09/04/2024 07:00 | 347,536735° | 330° |
| 09/04/2024 08:00 | 1,306822° | 0° |

A referência foi calculada separadamente com Swiss Ephemeris 2.10.03, via [pysweph 2.10.3.6](https://pypi.org/project/pysweph/2.10.3.6/), usando dia juliano UT, casas W, ascendente no primeiro elemento dos ângulos e casas numeradas de 1 a 12 (o primeiro elemento das cúspides é reservado nessa versão). Nenhuma DLL ou dependência Swiss Ephemeris foi adicionada ao projeto .NET.

No Windows, 11/11 cenários passaram. Nos quatro casos comparados, as 12 cúspides coincidiram, e a diferença do Ascendente ficou abaixo de 0,00002° nos casos medidos (tolerância de triagem: 0,02°); isso não é garantia para outras datas e latitudes. O caso sem hora verificou ausência de Ascendente e casas. Permanecem pendentes cobertura maior, catálogo de cidades, validação das demais posições/aspectos, interface e IA.
