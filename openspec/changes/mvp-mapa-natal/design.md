## Context
Aplicação nova. React/TypeScript para a interface e ASP.NET Core para a API, como proposta inicial. Entrada → resolução de cidade e hora civil → cálculo → dados estruturados → visualização e interpretação.

## Goals / Non-Goals
Cálculo reproduzível, localidade histórica, leitura em PT-BR e fallback editorial. Sem telemetria contendo dados natais, cadastro, nuvem de IA ou publicação nesta mudança.

## Decisions
- Separar cálculo e IA. Avaliar [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT/C#); ascendente e casas exigem cálculo e validação próprios. Revisar AGPL/licença profissional antes de adotar [Swiss Ephemeris](https://www.astro.com/swisseph/swephprg.pdf).
- Cidade/UF resolvida para coordenadas e zona [IANA](https://www.iana.org/time-zones). Não presumir o fuso atual nem usar o horário da máquina. Horários repetidos pedem desambiguação; horários inexistentes pedem correção.
- Sem hora, verificar a janela inteira do dia civil local, inclusive limites e possíveis mudanças; não exibir casas, Ascendente ou graus como exatos, nem usar meio-dia silenciosamente. Omitir aspectos dependentes da hora quando não sustentados.
- Identificadores estáveis de elementos alimentam a roda, a lista acessível e a leitura. Ollama local é opcional: só fatos calculados e notas editoriais, sem identificadores da pessoa, cidade ou timestamp. Validar o formato e rejeitar referências que não existem; verificar conteúdo em testes, pois JSON válido não garante interpretação fiel. Fallback editorial em erro ou timeout.
- Registrar versões de motor, convenções e base de fusos junto às evidências de testes sintéticos, não aos dados reais de usuários.

## Risks / Trade-offs
Datas históricas podem ter cobertura limitada; não ocultar a incerteza. Orbes e sistema de casas variam entre referências. IA local evita custo por chamada, não custo de hospedagem.

## Convenções dos aspectos no piloto
Com hora conhecida, calcular pares únicos entre Sol, Lua e os oito planetas de Mercúrio a Plutão; não incluir o Ascendente nesse conjunto. Usar a menor separação circular e os orbes máximos do piloto: conjunção 8°, sextil 4°, quadratura 6°, trígono 6° e oposição 8°. A roda e a lista recebem os mesmos dados. No modo sem hora, apresentar apenas os signos possíveis, sem graus exatos, aspectos, Ascendente ou casas. Para planetas, a estimativa usa amostras de 30 minutos em toda a janela civil local, com margem de 0,10° nas fronteiras.

## Catálogo geográfico do piloto-3
As 27 capitais são resolvidas offline por ID estável, com coordenada de referência e fuso IANA por localidade. O servidor usa o mesmo fuso tanto para transformar uma hora conhecida em UTC quanto para calcular a janela do dia sem hora. O Ascendente usa as coordenadas da capital; as posições geocêntricas não mudam se o instante for o mesmo. A interface não assume a cidade, exibe cidade/UF e o deslocamento UTC em mapas com hora. O botão de exemplo continua usando São Paulo. Não há geocodificação externa, novos dados no Ollama nem cobertura de todos os municípios. A faixa-piloto permanece 1970–2050 e usa as sedes atuais, não um cadastro histórico de municípios.

## Catálogo do Brasil e faixa histórica (piloto-4)
O catálogo embutido possui 5.571 localidades em 27 UFs, com autocomplete local por UF, busca sem acento, teclado e identificação inequívoca da seleção. Nomes e sedes são atuais. Fusos da TZDB são selecionados por localidade, com fronteiras específicas em Amazonas e Pará e o caso insular de Fernando de Noronha; a resolução de 1963 para a parte afetada do grupo America/Sao_Paulo foi ajustada conforme os decretos. Antes de 1970, avisar que o fuso é estimado, sem desabilitar o cálculo. A faixa da API e da interface é 1930 a 2050. Fontes, licenças e script reprodutível ficam em dados/README.md. Sem novos dados para o Ollama.
