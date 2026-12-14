# PRD · Mapa Natal MVP

## Escopo
- P01 · Informar data, cidade/UF e hora local ou marcá-la como desconhecida. Confirmar a localidade correspondendo a coordenadas e a um fuso IANA.
- P02 · Calcular Sol, Lua e planetas, Ascendente, casas e aspectos num motor determinístico. Proposta inicial: zodíaco tropical; casas por signo inteiro, com o grau do Ascendente apresentado separadamente; convenções explícitas e versionadas.
- P03 · Apresentar resumo, roda responsiva e lista textual navegável por teclado, sem depender apenas de cores.
- P04 · Interpretar com conteúdo editorial e, opcionalmente, IA local em português ligada ao mapa. Apresentar leitura simbólica, sem diagnóstico ou certeza sobre o futuro.
- P05 · Não exigir conta nem persistir seus dados de nascimento; não incluir dados de entrada em logs ou no pedido ao modelo.

## Fora do MVP
Sinastria, trânsitos, previsões, notificações, PDF, cobrança, login, app nativo, uso de dados reais para testes e IA em nuvem.

## Decisões a confirmar na Sprint 0
Validar o sistema de casas e as convenções de aspectos; escolher e documentar o motor e a cobertura inicial de datas; comparar posições com referência usando as mesmas convenções. Se a precisão do Ascendente e das casas não for demonstrada, o protótipo não se apresenta como mapa completo.

## Aceite
Reproduzir três perfis fictícios (hora conhecida, desconhecida e horário de verão histórico); testar também hora ambígua/inexistente, IA indisponível e conteúdo inválido. Nenhum item está validado em execução.
