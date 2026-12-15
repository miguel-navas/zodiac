## 1. Fundação
- [ ] 1.1 Validar convenções, licença, motor e período coberto; fixar tolerâncias por componente antes do teste.
- [x] 1.2 Construir três fixtures sintéticas (horário conhecido, desconhecido com transição lunar e horário de verão histórico); registrar referência e resultados esperados.
- [ ] 1.3 Configurar no repositório OpenSpec e BMAD e validar esta mudança.

## 2. Cálculo e interface
- [ ] 2.1 Resolver localidade e hora civil, cobrindo ambiguidades e lacunas.
- [ ] 2.2 Implementar cálculo e modo sem hora, validar contra a referência.
- [ ] 2.3 Implementar formulário, resumo, roda e lista equivalente; verificar em tela estreita e com teclado.
- [ ] 2.4 Revisar conteúdo editorial PT-BR e vincular cada explicação ao mapa.

## 3. Leitura opcional e aceite
- [x] 3.1 Integrar Ollama local com validação de referências e retorno editorial em falha.
- [ ] 3.2 Testar privacidade, falhas, tela móvel e os cenários de cálculo; registrar evidências sem dados reais.
- [ ] 3.3 Revisar com o dono do produto e marcar apenas os itens executados e verificados.

## 4. Ampliação do catálogo local
- [x] 4.1 Incluir e documentar as 27 capitais com coordenadas de referência e fuso IANA por cidade.
- [x] 4.2 Verificar integração da lista, diferenças históricas de fuso, janela sem hora e as coordenadas no cálculo do Ascendente, com dados sintéticos.

## 5. Filtros e leitura por temas
- [x] 5.1 Filtrar cidades por UF, preservar o exemplo e verificar o layout responsivo.
- [x] 5.2 Calcular e conferir os quatro ângulos, omitindo-os sem hora.
- [x] 5.3 Mostrar seis temas editoriais e três perguntas guiadas, sem aumentar o escopo de dados enviado ao modelo.

## 6. Catálogo brasileiro e cálculo histórico
- [x] 6.1 Embutir o catálogo brasileiro e filtrar com autocomplete acessível.
- [x] 6.2 Aceitar datas desde 1930 e apresentar aviso de precisão do fuso histórico.
- [x] 6.3 Verificar exemplos fictícios de 1930, horário de verão de 1931 e 1963 e fusos regionais de AM, PA, PE e MT.

## 7. Correção de fuso no Amazonas
- [x] 7.1 Aplicar o fuso observado nos quatro códigos IBGE a partir da evidência moderna e sinalizar datas anteriores como estimadas.
- [x] 7.2 Verificar hora conhecida, janela do dia, cidades de controle e datas históricas com exemplos fictícios.
