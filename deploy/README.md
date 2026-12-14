# Publicação do Zodiac

A URL pública esperada é https://nivel77.com.br/zodiac/. O Nginx redireciona /zodiac para /zodiac/ e remove o prefixo antes de encaminhar a requisição ao processo local. Ativos e chamadas usam caminhos relativos. O serviço systemd escuta apenas em 127.0.0.1:5093, usa usuário dinâmico e não depende de uma instalação do ASP.NET na VM quando publicado com runtime incluso.

Modele a entrega como uma publicação self-contained para linux-x64 em /opt/zodiac/releases/<commit>. Aponte /opt/zodiac/current para a versão. Inclua zodiac.nginx.conf apenas no server HTTPS correspondente ao domínio e rode nginx -t antes de recarregar. Valide a aplicação em loopback antes de adicionar a rota. Em nova versão, o rollback é reapontar current para a versão anterior e reiniciar apenas zodiac.service.

O modo público não consulta o Ollama, não persiste os dados do formulário e não registra acessos desta rota no Nginx. O aviso de registros históricos anteriores a 1970 continua visível. Não publique chaves, arquivos de ambiente nem entradas pessoais de teste.

A síntese combinada publicada é calculada pelo JavaScript com os três signos que a API já devolve. Não há chamada ao endpoint de IA. Sem Ascendente, ficam as leituras individuais. Para o teste de navegador contra a publicação, defina ZODIAC_TEST_URL e execute node tests-ui/sintese-publica.mjs a partir de src/MapaAstral.Api.
