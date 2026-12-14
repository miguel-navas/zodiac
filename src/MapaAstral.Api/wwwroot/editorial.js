export const editorial = {
  sol: {
    titulo: "Sol", tema: "Identidade e direção",
    textos: {
      aries: "O Sol em Áries simboliza iniciativa. Começar algo por conta própria pode ser uma forma de descobrir o que realmente mobiliza você.",
      touro: "O Sol em Touro simboliza construção paciente. Dar forma concreta ao que você valoriza é um dos temas dessa leitura.",
      gemeos: "O Sol em Gêmeos simboliza curiosidade. Fazer perguntas, trocar ideias e ligar assuntos diferentes pode ajudar a definir o que lhe interessa.",
      cancer: "O Sol em Câncer simboliza pertencimento. A leitura convida a observar quais vínculos e lugares fazem você se sentir em casa.",
      leao: "O Sol em Leão simboliza expressão criativa. A questão é o que você quer mostrar de si quando não precisa provar nada a ninguém.",
      virgem: "O Sol em Virgem simboliza cuidado com os detalhes. Essa leitura valoriza o prazer de melhorar algo aos poucos e de fazer um trabalho útil.",
      libra: "O Sol em Libra simboliza o encontro de perspectivas. Expressar o próprio ponto de vista sem perder de vista o do outro é um tema possível.",
      escorpiao: "O Sol em Escorpião simboliza profundidade. A leitura sugere perguntar o que merece ser investigado e o que pode ser deixado para trás.",
      sagitario: "O Sol em Sagitário simboliza busca de sentido. Aprender, explorar ou mudar de perspectiva pode dar uma direção nova ao que você faz.",
      capricornio: "O Sol em Capricórnio simboliza compromisso de longo prazo. A leitura propõe distinguir as metas que você escolheu das que apenas herdou.",
      aquario: "O Sol em Aquário simboliza independência de pensamento. Uma pergunta útil é quais regras valem ser revistas e quem se beneficia dessa mudança.",
      peixes: "O Sol em Peixes simboliza imaginação e sensibilidade. A leitura convida a reservar espaço para criar sem precisar definir o resultado de antemão."
    }
  },
  lua: {
    titulo: "Lua", tema: "Conforto e resposta emocional",
    textos: {
      aries: "A Lua em Áries é associada a reações prontas e francas. Movimento ou uma decisão pequena pode ser uma forma de voltar a se sentir no controle.",
      touro: "A Lua em Touro é associada ao conforto do que é familiar: um ritmo previsível, um lugar conhecido ou um pequeno ritual.",
      gemeos: "A Lua em Gêmeos é associada a colocar o que se sente em palavras. Conversar ou escrever pode ser um jeito de organizar a experiência.",
      cancer: "A Lua em Câncer é associada a memória e cuidado. Um vínculo de confiança ou um lugar familiar pode representar acolhimento.",
      leao: "A Lua em Leão é associada à necessidade de demonstrar afeto e se sentir acolhido em troca. Brincadeira e criatividade entram nessa leitura.",
      virgem: "A Lua em Virgem é associada a encontrar conforto no que pode ser cuidado. Resolver um detalhe por vez é uma imagem útil para essa posição.",
      libra: "A Lua em Libra é associada a buscar equilíbrio nas relações. A leitura convida a notar quando a boa convivência ajuda e quando custa esconder o que se sente.",
      escorpiao: "A Lua em Escorpião é associada a emoções intensas e ao valor da confiança. A leitura sugere respeitar o tempo necessário para se abrir.",
      sagitario: "A Lua em Sagitário é associada à necessidade de ganhar perspectiva. Mudar de ambiente ou aprender algo pode oferecer uma pausa da rotina.",
      capricornio: "A Lua em Capricórnio é associada à segurança de uma estrutura clara. A reflexão é como criar estabilidade sem transformar todo descanso em tarefa.",
      aquario: "A Lua em Aquário é associada a precisar de espaço para entender o que sente. A convivência com pessoas que respeitam diferenças também pode ser fonte de conforto.",
      peixes: "A Lua em Peixes é associada a uma resposta sensível ao ambiente. Arte, silêncio ou um intervalo sem estímulos são imagens de acolhimento nessa leitura."
    }
  },
  ascendente: {
    titulo: "Ascendente", tema: "Chegada e primeiro contato",
    textos: {
      aries: "O Ascendente em Áries simboliza uma chegada direta: experimentar primeiro, ajustar depois. É um modo possível de iniciar, não uma definição de quem você é.",
      touro: "O Ascendente em Touro simboliza uma aproximação gradual. Observar o ambiente e avançar no próprio ritmo são imagens dessa posição.",
      gemeos: "O Ascendente em Gêmeos simboliza entrar em contato pela conversa. Perguntar e experimentar assuntos ajuda a entender o terreno novo.",
      cancer: "O Ascendente em Câncer simboliza observar se um ambiente parece acolhedor antes de se expor. A aproximação tende a ser descrita como cuidadosa.",
      leao: "O Ascendente em Leão simboliza uma chegada expressiva. Presença, calor e um gesto criativo podem ser imagens de como um primeiro contato acontece.",
      virgem: "O Ascendente em Virgem simboliza entrar pela observação. Perceber como as coisas funcionam antes de interferir é uma forma de ler essa posição.",
      libra: "O Ascendente em Libra simboliza começar pelo diálogo. Notar como as pessoas se relacionam pode vir antes de decidir qual espaço ocupar.",
      escorpiao: "O Ascendente em Escorpião simboliza aproximação reservada e atenta. A imagem é observar o que não foi dito antes de escolher quanto revelar.",
      sagitario: "O Ascendente em Sagitário simboliza entrar numa situação com abertura para descobrir. A primeira conversa pode ser tratada como ponto de partida, não como roteiro pronto.",
      capricornio: "O Ascendente em Capricórnio simboliza uma chegada com atenção ao contexto. Entender o compromisso e os limites antes de agir é uma imagem dessa posição.",
      aquario: "O Ascendente em Aquário simboliza chegar com um olhar próprio. Em situações novas, o que foge ao padrão pode chamar atenção primeiro.",
      peixes: "O Ascendente em Peixes simboliza uma entrada receptiva. Perceber o clima do ambiente e ajustar a aproximação aos poucos caracteriza essa leitura."
    }
  }
};

export function leituras(map) {
  return Object.entries(editorial).map(([key,entry]) => {
    const item=map[key];
    const options=item?.signoId ? [item] : item?.signosPossiveis ?? [];
    const rows=options.flatMap(s => Object.hasOwn(entry.textos,s.signoId) ? [{signo:s.signo,texto:entry.textos[s.signoId]}] : []);
    return {key,titulo:entry.titulo,tema:entry.tema,rows,incerta:item?.certeza==="varia-no-dia" || rows.length>1};
  });
}
