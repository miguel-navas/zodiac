const signThemes = {
  aries:"dar o primeiro passo", touro:"dar tempo ao que precisa de constância",
  gemeos:"experimentar uma conversa diferente", cancer:"dar atenção ao que cria acolhimento",
  leao:"mostrar algo feito com cuidado", virgem:"melhorar um detalhe de cada vez",
  libra:"comparar duas perspectivas", escorpiao:"entender o que ainda não foi dito",
  sagitario:"buscar uma experiência nova", capricornio:"combinar limites e etapas",
  aquario:"testar uma alternativa fora do habitual", peixes:"dar espaço à imaginação"
};
const bodyNames={sol:"Sol",lua:"Lua",mercurio:"Mercúrio",venus:"Vênus",marte:"Marte",jupiter:"Júpiter",saturno:"Saturno",urano:"Urano",netuno:"Netuno",plutao:"Plutão"};
const themes={
  venus:["Vida afetiva","Vênus","Como você demonstra carinho ou escolhe o que valoriza?","Imagine como seria"],
  mercurio:["Comunicação","Mercúrio","Que ideia ficaria mais clara se você a explicasse de outro jeito?","Ao explicar algo, experimente"],
  jupiter:["Oportunidades","Júpiter","Que caminho de aprendizado vale explorar sem prometer um resultado?","Para explorar uma possibilidade, considere"]
};
function options(point){return point?.signoId?[point]:point?.signosPossiveis??[];}
function context(map, id, p) {
  if(!p || map.precisao!=="hora")return [];
  const house=map.casas?.find(h=>h.inicio.signoId===p.signoId)?.numero;
  const labels=(map.aspectos??[]).filter(a=>a.de===id||a.para===id).map(a=>{
    const name={conjuncao:"conjunção",sextil:"sextil",quadratura:"quadratura",trigono:"trígono",oposicao:"oposição"}[a.tipo];
    return name+" com "+bodyNames[a.de===id?a.para:a.de];
  });
  return [house?"Casa "+house:null, ...labels].filter(Boolean);
}
export function montarTemas(map) {
  const planets=Object.fromEntries((map.planetas??[]).map(p=>[p.id,p.posicao??p.signos]));
  const sols=options(map.sol), moons=options(map.lua), asc=options(map.ascendente)[0];
  const signRef=(label,items)=>items.length?label+": "+items.map(p=>p.signo).join(" ou "):"";
  const positions=[map.sol,map.lua,...Object.values(planets)].map(options);
  const count={Fogo:0,Terra:0,Ar:0,Água:0};
  const groups=["Fogo","Terra","Ar","Água"], ids=Object.keys(signThemes);
  const complete=positions.length===10&&positions.every(p=>p.length===1 && ids.includes(p[0].signoId));
  if(complete)for(const [p] of positions)count[groups[ids.indexOf(p.signoId)%4]]++;
  const rows=[
    {id:"identidade",titulo:"Identidade",base:[signRef("Sol",sols),asc?"Ascendente: "+asc.signo:""].filter(Boolean),
      texto:sols.length===1?(asc?"Como imagem simbólica, o Sol sugere "+signThemes[sols[0].signoId]+", enquanto o Ascendente sugere "+signThemes[asc.signoId]+" na chegada a uma situação nova. ":"O Sol propõe refletir sobre como é "+signThemes[sols[0].signoId]+". Sem hora, a leitura não pressupõe um Ascendente. ")+(asc?"Em que situação seu jeito de chegar difere do que você quer construir?":"Onde você reconhece essa direção?"):"A hora faria diferença para distinguir os signos possíveis do Sol."},
    {id:"afetos",planet:"venus"},
    {id:"emocoes",titulo:"Emoções",base:[signRef("Lua",moons)].filter(Boolean),
      texto:moons.length===1?"A Lua oferece um ponto de partida simbólico: quando algo mexe com você, como seria "+signThemes[moons[0].signoId]+"?":"A Lua pode estar em mais de um signo nesse dia. Compare as leituras lunares acima sem escolher um signo como certo."},
    {id:"elementos",titulo:"Elementos",base:complete?groups.map(k=>k+": "+count[k]):[],
      texto:complete?"Contagem simples do Sol, da Lua e dos oito planetas, sem pesos nem Ascendente. Use o quadro para comparar distribuições, não para definir seu temperamento.":"Um ou mais signos podem mudar no dia. Sem confirmar a hora, não atribuímos um total fixo aos elementos."},
    {id:"comunicacao",planet:"mercurio"},
    {id:"oportunidades",planet:"jupiter"}
  ];
  return rows.map(row=>{
    if(!row.planet)return row;
    const id=row.planet,[titulo,nome,pergunta,prefixo]=themes[id], ps=options(planets[id]);
    const texto=ps.length===1?prefixo+" "+signThemes[ps[0].signoId]+". "+pergunta:
      ps.length>1?"O signo de "+nome+" pode mudar nesse dia. Considere as alternativas sem tomar nenhuma como certa. "+
        ps.map(p=>p.signo+": "+signThemes[p.signoId]+".").join(" ")+" "+pergunta:
        "A posição necessária para esta leitura não está disponível.";
    return {id:row.id,titulo,base:[signRef(nome,ps),...context(map,id,ps[0])].filter(Boolean),texto};
  });
}
