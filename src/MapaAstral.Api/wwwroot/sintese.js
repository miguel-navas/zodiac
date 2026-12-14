const roles = ["sol", "lua", "ascendente"];
const labels = { sol:"Sol", lua:"Lua", ascendente:"Ascendente" };
const signs = {
  aries:["Áries","fogo","tomar a iniciativa","responder com franqueza","dar o primeiro passo"],
  touro:["Touro","terra","construir com paciência","buscar um ritmo previsível","avançar no próprio ritmo"],
  gemeos:["Gêmeos","ar","seguir a curiosidade","organizar o que sente em palavras","abrir conversa com uma pergunta"],
  cancer:["Câncer","agua","construir pertencimento","buscar acolhimento no que é familiar","observar se o ambiente é acolhedor"],
  leao:["Leão","fogo","dar forma ao que quer expressar","demonstrar afeto e receber atenção","chegar de forma calorosa e expressiva"],
  virgem:["Virgem","terra","aprimorar o que já existe","cuidar de um detalhe por vez","observar como as coisas funcionam"],
  libra:["Libra","ar","colocar perspectivas em diálogo","buscar reciprocidade","abrir espaço para ouvir o outro"],
  escorpiao:["Escorpião","agua","investigar em profundidade","esperar até sentir confiança","observar antes de se revelar"],
  sagitario:["Sagitário","fogo","buscar sentido em algo novo","ganhar perspectiva","explorar o que ainda não conhece"],
  capricornio:["Capricórnio","terra","assumir um compromisso duradouro","buscar estabilidade em uma estrutura clara","entender o contexto antes de assumir um compromisso"],
  aquario:["Aquário","ar","pensar de forma independente","ter espaço para entender o que sente","olhar primeiro para o que foge ao padrão"],
  peixes:["Peixes","agua","abrir espaço para a imaginação","buscar uma pausa dos estímulos","perceber o clima do ambiente"]
};
const eixo = {
  fogo:["movimento","agir sem confundir impulso com direção"],
  terra:["constância","dar forma concreta ao que importa sem endurecer a rotina"],
  ar:["troca de ideias","usar a conversa para dar direção ao que ainda está em aberto"],
  agua:["sensibilidade ao contexto","acolher o que sente sem perder de vista o que quer"]
};
const foco = {
  cotidiano:["No cotidiano","Em que situação do seu dia você reconhece essa combinação?"],
  equilibrio:["Quando as necessidades são diferentes","O que ajudaria a conciliar essas necessidades sem deixar uma delas de lado?"],
  iniciativa:["Ao começar algo novo","Que pequeno passo permitiria experimentar essa combinação?"]
};
const rolesLabel = {
  sol:"como direção",
  lua:"como resposta emocional",
  ascendente:"no primeiro contato"
};
const join = (values) => values.length===2 ? values[0]+" e "+values[1] : values.slice(0,-1).join(", ")+" e "+values.at(-1);
const predicate = (p) => p.acao+" "+rolesLabel[p.id];
const papel = p => ({
  sol:"no Sol, como vontade de ",
  lua:"na Lua, como tendência a ",
  ascendente:"no Ascendente, como maneira de "
}[p.id]+p.acao);

export function comporSintese(map, plano) {
  if(map?.precisao!=="hora" || !Array.isArray(plano?.ordem) || plano.ordem.length!==3 ||
    new Set(plano.ordem).size!==3 || !plano.ordem.every(id=>roles.includes(id)) ||
    !Object.hasOwn(foco,plano.foco))return null;
  const pontos=plano.ordem.map(id=>{
    const signo=map[id]?.signoId;
    if(!Object.hasOwn(signs,signo))return null;
    const [nome,elemento,...acoes]=signs[signo];
    return {id,signo,elemento,nome,referencia:labels[id]+" em "+nome,acao:acoes[roles.indexOf(id)]};
  });
  if(pontos.some(p=>!p))return null;
  const groups=(key)=>pontos.map(p=>pontos.filter(q=>q[key]===p[key])).sort((a,b)=>b.length-a.length)[0];
  const mesmaPosicao=groups("signo"), mesmoElemento=groups("elemento");
  let texto;
  if(mesmaPosicao.length===3){
    texto="Com "+join(pontos.map(p=>labels[p.id]))+" em "+mesmaPosicao[0].nome+", um mesmo signo aparece em três papéis: "+
      join(pontos.map(predicate))+". O fio comum é "+eixo[mesmoElemento[0].elemento][0]+
      ", mas a leitura convida a distinguir o que guia uma escolha, o que dá conforto e como você chega a uma situação nova.";

  } else if(mesmaPosicao.length===2){
    const [a,b]=mesmaPosicao, outro=pontos.find(p=>p.signo!==a.signo);
    const fio=mesmoElemento.length===3
      ? "O fio comum é "+eixo[mesmoElemento[0].elemento][0]+": a combinação convida a "+eixo[mesmoElemento[0].elemento][1]+"."
      : "Uma forma de ler a combinação é notar quando esse modo de chegar abre espaço para os dois outros impulsos e quando pede um ajuste.";
    texto=labels[a.id]+" e "+labels[b.id]+" em "+a.nome+" compartilham o signo, mas em papéis diferentes: "+
      papel(a)+"; "+papel(b)+". "+
      outro.referencia+" acrescenta a possibilidade de "+predicate(outro)+". "+fio;
  } else if(mesmoElemento.length>=2){
    const [a,b]=mesmoElemento, outro=pontos.find(p=>p.id!==a.id&&p.id!==b.id);
    const [tema,sugestao]=eixo[a.elemento];
    texto=a.referencia+" e "+b.referencia+" aproximam dois temas pelo elemento "+(a.elemento==="agua"?"água":a.elemento)+": "+
      predicate(a)+" e "+predicate(b)+". "+outro.referencia+" acrescenta "+predicate(outro)+
      (outro.elemento===a.elemento?" à mesma dinâmica. ":" como contraponto. ")+"Nessa leitura, "+tema+" é o fio da combinação; vale observar como "+sugestao+".";
  } else {
    const [a,b,c]=pontos;
    const porPapel=Object.fromEntries(pontos.map(p=>[p.id,p]));
    const {sol,lua,ascendente}=porPapel;
    const passoSol=sol.signo==="aries"?"dar um primeiro passo pequeno":sol.acao;
    const passoLua=lua.signo==="gemeos"?"conversar sobre o que a experiência despertou":lua.acao;
    const passoAsc=ascendente.signo==="capricornio"?"entender o compromisso antes de dizer sim":ascendente.acao;
    texto=a.referencia+" traz a ideia de "+predicate(a)+", enquanto "+b.referencia+" aponta para "+predicate(b)+
      ". "+c.referencia+" acrescenta "+predicate(c)+". Como exercício de reflexão, você pode "+passoSol+", "+passoLua+" e, no primeiro contato, "+passoAsc+".";
  }
  const [titulo,pergunta]=foco[plano.foco];
  return {titulo,texto,pergunta,referencias:pontos.map(p=>({id:p.id,label:p.referencia}))};
}
