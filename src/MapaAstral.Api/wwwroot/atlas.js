import { montarTemas } from "./temas.js";
import { comporSintese } from "./sintese.js";
import { leituras } from "./editorial.js";
const byId = id => document.getElementById(id);
const form = byId("form");
const wheel = byId("wheel");
const positions = byId("positions");
const marks = new Map();
const cards = new Map();
const aspectLines=[];
// Original vector glyphs: no external font, emoji or reference-image asset.
const bodyGlyphs={
  sol:"M 6 0 A 6 6 0 1 1 -6 0 A 6 6 0 1 1 6 0 M .8 0 A .8 .8 0 1 1 -.8 0 A .8 .8 0 1 1 .8 0",
  lua:"M 1 -7 A 7 7 0 1 0 1 7 Q -4 0 1 -7 Z",
  mercurio:"M 4 -7 Q 0 -2 -4 -7 M 4 0 A 4 4 0 1 1 -4 0 A 4 4 0 1 1 4 0 M 0 4 V 9 M -3 7 H 3",
  venus:"M 4.5 -3 A 4.5 4.5 0 1 1 -4.5 -3 A 4.5 4.5 0 1 1 4.5 -3 M 0 1.5 V 8 M -3 5 H 3",
  marte:"M 2 2 A 4.5 4.5 0 1 1 -7 2 A 4.5 4.5 0 1 1 2 2 M .7 -1.3 L 7 -7 M 2 -7 H 7 V -2",
  jupiter:"M -6 -4 Q -4 -9 0 -6 Q 4 -3 -6 3 H 7 M 4 -8 V 8",
  saturno:"M -3 -8 V 4 M -7 -5 H 1 M -3 1 Q 0 -3 3 0 Q 6 3 1 7 Q 3 9 6 6",
  urano:"M -6 -6 V 3 M 6 -6 V 3 M -6 -1 H 6 M 0 -7 V 4 M 2.4 6.4 A 2.4 2.4 0 1 1 -2.4 6.4 A 2.4 2.4 0 1 1 2.4 6.4",
  netuno:"M -6 -6 V -2 Q -6 2 0 2 Q 6 2 6 -2 V -6 M 0 -8 V 8 M -3 6 H 3 M -8 -4 L -6 -7 L -4 -4 M -2 -6 L 0 -9 L 2 -6 M 4 -4 L 6 -7 L 8 -4",
  plutao:"M 3 -5 A 3 3 0 1 1 -3 -5 A 3 3 0 1 1 3 -5 M -6 -4 Q -6 3 0 3 Q 6 3 6 -4 M 0 3 V 9 M -3 7 H 3"
};
const glyphs = ["♈","♉","♊","♋","♌","♍","♎","♏","♐","♑","♒","♓"];
const degrees = new Intl.NumberFormat("pt-BR",{maximumFractionDigits:2});
function positionDegrees(longitude) {
  const mins=Math.min(1799,Math.floor((longitude%30)*60+1e-8));
  return Math.floor(mins/60)+"° "+String(mins%60).padStart(2,"0")+"′";
}
let busy = false;

let sequence = 0;
let timerController;
let ready = false;
let shownMap=null, selectedPoint="sol";
const wheelLabels=byId("wheel-labels");
wheelLabels.checked=window.matchMedia("(min-width: 900px)").matches;
wheelLabels.addEventListener("change",()=>{
  if(!shownMap)return;
  draw(shownMap);
  select(selectedPoint,shownMap);
});
let cities=[], choices=[], activeCity=-1, citySeq=0;
const byState=new Map();
const cityInput=byId("city"), cityList=byId("city-results");
const normalCity=text=>text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR").trim();
const stateNames={AC:"Acre",AL:"Alagoas",AP:"Amapá",AM:"Amazonas",BA:"Bahia",CE:"Ceará",DF:"Distrito Federal",ES:"Espírito Santo",GO:"Goiás",MA:"Maranhão",MT:"Mato Grosso",MS:"Mato Grosso do Sul",MG:"Minas Gerais",PA:"Pará",PB:"Paraíba",PR:"Paraná",PE:"Pernambuco",PI:"Piauí",RJ:"Rio de Janeiro",RN:"Rio Grande do Norte",RS:"Rio Grande do Sul",RO:"Rondônia",RR:"Roraima",SC:"Santa Catarina",SP:"São Paulo",SE:"Sergipe",TO:"Tocantins"};
const angleLabels={ascendente:"Ascendente",meioDoCeu:"Meio do Céu",descendente:"Descendente",fundoDoCeu:"Fundo do Céu"};
const zodiacIds=["aries","touro","gemeos","cancer","leao","virgem","libra","escorpiao","sagitario","capricornio","aquario","peixes"];
const elementNames=["Fogo","Terra","Ar","Água"];
function signOptions(point) {return point?.signoId?[point]:(point?.signosPossiveis??[]);}
function signBadge(point){
  const badge=document.createElement("span"), name=document.createElement("span"), element=document.createElement("span"), symbol=document.createElement("span");
  const idx=zodiacIds.indexOf(point.signoId);
  badge.className="sign-badge";name.className="sign-name";name.textContent=point.signo;
  if(idx<0){badge.append(name);return badge;}
  symbol.className="sign-glyph element-"+idx%4;symbol.setAttribute("aria-hidden","true");
  symbol.textContent=glyphs[idx]+"\uFE0E";
  element.className="sign-element";element.textContent=elementNames[idx%4];
  badge.append(symbol,name,element);
  return badge;
}
function appendSignChoices(target,point){
  const items=signOptions(point);
  for(const [i,s] of items.entries()){
    if(i){const or=document.createElement("span");or.className="sign-separator";or.textContent="ou";target.append(or);}
    target.append(signBadge(s));
  }
  return items.length;
}
function renderSun(point){
  const box=byId("sun-sign"), value=byId("sun-sign-value");
  value.replaceChildren();
  const count=appendSignChoices(value,point);
  box.hidden=!count;
  byId("sun-heading").textContent=count>1?"Signos solares possíveis":"Signo solar";
}
function renderAngles(angles) {
  byId("angles-box").hidden=!angles;
  const list=byId("angles-list");
  list.replaceChildren();
  if(!angles)return;
  for(const [id,label] of Object.entries(angleLabels)){
    const point=angles[id], row=document.createElement("div"), term=document.createElement("dt"), value=document.createElement("dd");
    term.textContent=label;
    value.append(signBadge(point));
    row.append(term,value);list.append(row);
  }
}
function closeCities(){
  cityList.hidden=true;cityInput.setAttribute("aria-expanded","false");
  cityInput.removeAttribute("aria-activedescendant");
  activeCity=-1;
}
function cityLookup(){
  const q=normalCity(cityInput.value);
  if(!q){closeCities();return;}
  const matches=cities.filter(c=>normalCity(c.nome).includes(q));
  choices=matches.sort((a,b)=>Number(!normalCity(a.nome).startsWith(q))-Number(!normalCity(b.nome).startsWith(q))).slice(0,12);
  cityList.replaceChildren();activeCity=-1;
  byId("city-status").textContent=!choices.length?"Nenhuma cidade encontrada neste estado.":matches.length>12?"Mostrando 12 sugestões. Digite mais para refinar.":choices.length+" sugestões.";
  for(const [i,c] of choices.entries()){
    const option=document.createElement("li");option.id="city-option-"+i;
    option.setAttribute("role","option");option.setAttribute("aria-selected","false");option.textContent=c.nome;
    option.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")e.preventDefault();});
    option.addEventListener("click",()=>chooseCity(c));
    cityList.append(option);
  }
  cityList.hidden=!choices.length;
  cityInput.setAttribute("aria-expanded",String(choices.length>0));
  cityInput.removeAttribute("aria-activedescendant");
}
function chooseCity(c){
  cityInput.value=c.nome;byId("city-id").value=c.id;cityInput.setCustomValidity("");
  byId("city-status").textContent="";closeCities();edited();
}
async function loadCities(uf){
  const ticket=++citySeq;
  cityInput.value="";byId("city-id").value="";cityInput.setCustomValidity("");
  cityInput.disabled=true;cities=[];closeCities();
  cityInput.placeholder=uf?"Carregando cidades…":"Selecione o estado primeiro";
  byId("city-status").textContent="";
  if(!uf)return false;
  try{
    let result=byState.get(uf);
    if(!result){
      const res=await fetch("./api/v1/cidades?uf="+encodeURIComponent(uf),{cache:"no-store"});
      if(!res.ok)throw new Error();
      result=await res.json();if(!result.length)throw new Error();
      byState.set(uf,result);
    }
    if(ticket!==citySeq)return false;
    cities=result;cityInput.disabled=false;cityInput.placeholder="Digite o nome da cidade";
    return true;
  }catch{
    if(ticket===citySeq)byId("city-status").textContent="Não consegui carregar as cidades. Troque o estado ou recarregue a página.";
    return false;
  }
}
cityInput.addEventListener("input",()=>{
  byId("city-id").value="";cityInput.setCustomValidity("Escolha uma cidade nas sugestões.");cityLookup();
});
cityInput.addEventListener("focus",()=>{if(!byId("city-id").value)cityLookup();});
cityInput.addEventListener("keydown",e=>{
  if(e.key==="Escape"){closeCities();return;}
  if(e.key==="Tab"){closeCities();return;}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){
    e.preventDefault();if(cityList.hidden)cityLookup();if(!choices.length||cityList.hidden)return;
    activeCity=activeCity<0?(e.key==="ArrowDown"?0:choices.length-1):
      (activeCity+(e.key==="ArrowDown"?1:-1)+choices.length)%choices.length;
    for(const [i,node] of Array.from(cityList.children).entries())node.setAttribute("aria-selected",String(i===activeCity));
    const current=cityList.children[activeCity];
    cityInput.setAttribute("aria-activedescendant",current.id);current.scrollIntoView({block:"nearest"});
  }
  if(e.key==="Enter"&&!cityList.hidden){
    e.preventDefault();
    const exact=choices.find(c=>normalCity(c.nome)===normalCity(cityInput.value));
    const c=choices[activeCity]??exact??(choices.length===1?choices[0]:null);
    if(c)chooseCity(c);
  }
});
form.addEventListener("focusout",e=>{if(e.target===cityInput&&e.relatedTarget)closeCities();});
document.addEventListener("pointerdown",e=>{if(!e.target.closest(".city-combo"))closeCities();});
let aiSeq=0, aiRequest;
function status(text) { byId("notice").textContent = text; }
function controls() { byId("generate").disabled = !ready || busy; byId("example").disabled = !ready; }
function svg(tag, attrs, text) {
  const e = document.createElementNS("http://www.w3.org/2000/svg",tag);
  for (const [name,value] of Object.entries(attrs)) e.setAttribute(name,value);
  if (text) e.textContent = text;
  wheel.append(e);
  return e;
}
function xy(deg,radius) {
  const t = (180-deg)*Math.PI/180;
  return [220+radius*Math.cos(t),220-radius*Math.sin(t)];
}
function lineAt(angle, inner, outer, klass) {
  const [x1,y1]=xy(angle,inner),[x2,y2]=xy(angle,outer);
  svg("line",{x1,y1,x2,y2,class:klass});
}
function draw(map) {
  wheel.replaceChildren(); marks.clear(); aspectLines.length=0;
  svg("circle",{cx:220,cy:220,r:204,class:"wheel-bg"});
  for (const r of [204,165,104]) svg("circle",{cx:220,cy:220,r,class:"ring"});
  glyphs.forEach((g,i)=>{
    lineAt(i*30,165,204,"ring");
    const [x,y]=xy(i*30+15,184);
    svg("text",{x,y,class:"glyph zodiac-"+i%4,"aria-hidden":"true"},g+"\uFE0E");
    for(let tick=5;tick<30;tick+=5)lineAt(i*30+tick,tick===15?198:201,204,"degree-tick");
  });
  if (!map || map.precisao!=="hora") return;
  for (const house of map.casas) {
    lineAt(house.inicio.longitude,54,104,"house-line");
    const [x,y]=xy(house.inicio.longitude+15,83);
    svg("text",{x,y,class:"house-number","aria-hidden":"true"},String(house.numero));
  }
  const points=chartPoints(map);
  const actual=new Map(points.map(([id,item])=>[id,item.longitude]));
  for(const aspect of map.aspectos){
    const [x1,y1]=xy(actual.get(aspect.de),54), [x2,y2]=xy(actual.get(aspect.para),54);
    const e=svg("line",{x1,y1,x2,y2,class:"aspect-line "+aspect.tipo,"aria-hidden":"true"});
    aspectLines.push([aspect,e]);
  }
  const used=[];
  const detailed=wheelLabels.checked;
  // Disjoint label slots: stems keep the true longitude when points cluster.
  const slots=Array.from({length:9},(_,row)=>Array.from({length:5},(_,col)=>({
    x:220+(col-2)*56,y:220+(row-4)*29
  }))).flat().filter(p=>{const r=Math.hypot(p.x-220,p.y-220);return r>=112&&r<=137;});
  points.forEach(([key,item])=>{
    const symbol=bodyGlyphs[key];
    const lanes=[151,125,98];
    const candidates=lanes.flatMap((r,k)=>Array.from({length:24},(_,i)=>{
      const d=i*15, [x,y]=xy(d,r);
      return {x,y,score:Math.abs((d-item.longitude+540)%360-180)+k*12};
    })).sort((a,b)=>a.score-b.score);
    const [idealX,idealY]=xy(item.longitude,139);
    const marker=detailed
      ? slots.filter(v=>!used.includes(v)).sort((a,b)=>Math.hypot(a.x-idealX,a.y-idealY)-Math.hypot(b.x-idealX,b.y-idealY))[0]
      : candidates.find(v=>used.every(u=>Math.hypot(v.x-u.x,v.y-u.y)>=29));
    const {x,y}=marker;used.push(marker);
    const [x1,y1]=xy(item.longitude,165);
    svg("line",{x1,y1,x2:x,y2:y,class:"stem","data-stem":key});
    const g=svg("g",{class:"point",role:"button",tabindex:"0","data-pos":key,"aria-label":full(key,item),"aria-pressed":"false"});
    if(detailed){
      const index=Math.floor(item.longitude/30);
      g.append(svg("rect",{x:x-25.5,y:y-12,width:51,height:24,rx:6,class:"degree-card","aria-hidden":"true"}));
      if(symbol){
        g.append(svg("path",{d:symbol,transform:"translate("+(x-17)+" "+y+") scale(.7)",class:"body-glyph","aria-hidden":"true"}));
      }else{
        g.append(svg("text",{x:x-16,y,"aria-hidden":"true",class:"detail-asc"},"ASC"));
      }
      g.append(svg("text",{x:x+7,y:y-4,class:"point-sign zodiac-"+index%4,"aria-hidden":"true"},glyphs[index]+"\uFE0E"));
      g.append(svg("text",{x:x+7,y:y+6,class:"point-degree","aria-hidden":"true"},positionDegrees(item.longitude)));
    }else{
    g.append(svg("circle",{cx:x,cy:y,r:13}));
    if(symbol){
      g.append(svg("path",{d:symbol,transform:"translate("+x+" "+y+")",class:"body-glyph","aria-hidden":"true"}));
    }else{
      g.append(svg("text",{x,y:y+.3,"aria-hidden":"true"},"ASC"));
    }
    }
    g.addEventListener("click",()=>select(key,map));
    g.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();select(key,map);}});
    marks.set(key,g);
  });
}
const names={sol:"Sol",lua:"Lua",ascendente:"Ascendente",mercurio:"Mercúrio",venus:"Vênus",marte:"Marte",jupiter:"Júpiter",saturno:"Saturno",urano:"Urano",netuno:"Netuno",plutao:"Plutão"};
function chartPoints(map) { return [["sol",map.sol],["lua",map.lua],["ascendente",map.ascendente],...map.planetas.map(p=>[p.id,p.posicao??p.signos])]; }
function full(key,item) {
  if (!item) return "Ascendente indisponível sem hora";
  if ("longitude" in item) return names[key]+" em "+item.signo+", "+positionDegrees(item.longitude)+" no signo";
  const possible=item.signosPossiveis.map(i=>i.signo).join(" ou ");
  return names[key]+": "+possible+(item.certeza==="varia-no-dia"?" (varia no dia)":"");
}
function select(key,map) { selectedPoint=key;
  for (const [id,mark] of marks) { mark.classList.toggle("active",id===key);mark.setAttribute("aria-pressed",String(id===key)); }
  for (const [id,card] of cards) card.setAttribute("aria-pressed",String(id===key));
  for(const [aspect,line] of aspectLines) line.classList.toggle("related",aspect.de===key||aspect.para===key);
  for(const line of wheel.querySelectorAll("[data-stem]")) line.classList.toggle("related",line.dataset.stem===key);
  byId("selection").textContent=full(key,chartPoints(map).find(([id])=>id===key)?.[1]);
  for(const card of byId("editorial-cards").children) card.classList.toggle("chosen",card.dataset.reading===key);
}
function renderEditorial(map){
  const target=byId("editorial-cards");target.replaceChildren();
  for(const entry of leituras(map)){
    const card=document.createElement("article"), header=document.createElement("h4"), theme=document.createElement("p");
    card.className="reading-card";card.dataset.reading=entry.key;card.id="leitura-"+entry.key;card.tabIndex=-1;
    header.textContent=entry.titulo;theme.className="reading-theme";theme.textContent=entry.tema;
    card.append(header,theme);
    if(!entry.rows.length){
      const note=document.createElement("p");
      note.textContent=entry.key==="ascendente" && map.precisao==="dia"?"A hora de nascimento é necessária para calcular e interpretar o Ascendente.":"Não há leitura disponível para esta posição.";
      card.append(note);
    }else{
      if(entry.incerta){
        const note=document.createElement("p");note.className="reading-note";note.textContent="Sem hora confirmada, estas são leituras possíveis. O mapa não escolhe um signo.";
        card.append(note);
      }
      for(const row of entry.rows){
        const label=document.createElement("h5"), p=document.createElement("p");
        label.textContent=entry.titulo+" em "+row.signo;p.textContent=row.texto;
        card.append(label,p);
      }
    }
    target.append(card);
  }
}
function limparSintese(){
  aiSeq++;aiRequest?.abort();aiRequest=null;
  byId("ai-button").disabled=false;byId("ai-status").textContent="";
  byId("ai-output").replaceChildren();byId("ai-box").hidden=true;
}
function mostrarSintese(out,sintese,map){
  const h=document.createElement("h4"), p=document.createElement("p"), q=document.createElement("p");
  h.textContent=sintese.titulo;p.textContent=sintese.texto;
  q.textContent=sintese.pergunta;q.className="reading-note";
  const nav=document.createElement("nav");
  nav.className="ai-refs";nav.setAttribute("aria-label","Posições usadas na síntese");
  for(const ref of sintese.referencias){
    const link=document.createElement("a");link.href="#leitura-"+ref.id;link.textContent=ref.label;
    link.onclick=e=>{e.preventDefault();select(ref.id,map);const card=byId("leitura-"+ref.id);card.scrollIntoView({block:"center"});card.focus({preventScroll:true});};
    nav.append(link);
  }
  out.append(h,p,nav,q);
}
const synthesisBox=byId("ai-box"), synthesisLabel=synthesisBox.querySelector("h4");
const synthesisIntro=synthesisBox.querySelector("p");
const localHeading=Array.from(synthesisLabel.childNodes).map(node=>node.cloneNode(true));
const localIntro=synthesisIntro.textContent;
function mostrarSintesePublica(map){
  synthesisLabel.textContent="Síntese combinada";
  synthesisIntro.textContent="Leitura simbólica de Sol, Lua e Ascendente, criada pelo próprio Zodiac, sem IA.";
  synthesisBox.hidden=false;
  const button=byId("ai-button"), status=byId("ai-status");
  button.hidden=true;button.onclick=null;
  if(map.precisao!=="hora"){
    status.textContent="A síntese combinada precisa do Ascendente. Sem hora de nascimento, as leituras individuais continuam disponíveis.";
    return;
  }
  const ordem=["sol","lua","ascendente"];
  const elementos=new Set(ordem.map(role=>zodiacIds.indexOf(map[role]?.signoId)%4));
  const sintese=comporSintese(map,{ordem,foco:elementos.size===3?"equilibrio":"cotidiano"});
  if(sintese) mostrarSintese(byId("ai-output"),sintese,map);
  else status.textContent="A síntese não está disponível para este mapa.";
}
function ligarSintese(map){
  limparSintese();
  if(map.leituraLocal===false){mostrarSintesePublica(map);return;}
  synthesisLabel.replaceChildren(...localHeading.map(node=>node.cloneNode(true)));
  synthesisIntro.textContent=localIntro;
  synthesisBox.hidden=false;
  byId("ai-button").hidden=false;
  const button=byId("ai-button"), status=byId("ai-status");
  button.disabled=map.precisao!=="hora";
  if(button.disabled){status.textContent="A síntese local precisa da hora de nascimento. As leituras acima continuam disponíveis.";button.onclick=null;return;}
  button.onclick=async ()=>{
    const turn=++aiSeq, controller=new AbortController();
    aiRequest=controller;button.disabled=true;status.textContent="Preparando a síntese local…";
    const out=byId("ai-output");out.replaceChildren();
    const timer=setTimeout(()=>controller.abort(),48000);
    try{
      const res=await fetch("./api/v1/leituras",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({sol:map.sol.signoId,lua:map.lua.signoId,ascendente:map.ascendente.signoId}),
        signal:controller.signal,cache:"no-store"});
      if(!res.ok)throw new Error();
      const plan=await res.json();if(turn!==aiSeq)return;
      const sintese=plan.modo==="ollama"?comporSintese(map,plan):null;
      if(!sintese)throw new Error();
      mostrarSintese(out,sintese,map);
      status.textContent="Síntese organizada pelo Ollama local, com textos revisados do app.";
    }catch{if(turn===aiSeq)status.textContent="A síntese local não está disponível agora. A leitura simbólica continua acima.";}
    finally{clearTimeout(timer);if(turn===aiSeq){button.disabled=false;aiRequest=null;}}
  };
}
function renderTopics(map) {
  const grid=byId("topics-grid"), questions=byId("topic-questions");
  grid.replaceChildren();questions.replaceChildren();
  if(!map)return;
  const topics=montarTemas(map);
  for(const topic of topics){
    const article=document.createElement("article"), title=document.createElement("h5"), texto=document.createElement("p");
    article.id="tema-"+topic.id;article.className="reading-card topic-card";
    title.textContent=topic.titulo;texto.textContent=topic.texto;
    article.append(title,texto);
    if(topic.base.length){
      const base=document.createElement("ul");base.className="topic-basis";base.setAttribute("aria-label","Pontos usados na leitura");
      for(const label of topic.base){const item=document.createElement("li");item.textContent=label;base.append(item);}
      article.append(base);
    }
    grid.append(article);
  }
  for(const [pergunta,id,point] of [
    ["Que parte de uma experiência nova eu quero conhecer melhor?","oportunidades","jupiter"],
    ["Como posso demonstrar o que valorizo em um vínculo?","afetos","venus"],
    ["O que pode me ajudar a pôr uma ideia em palavras?","comunicacao","mercurio"]
  ]){
    const topic=topics.find(t=>t.id===id);
    const details=document.createElement("details"), summary=document.createElement("summary"), answer=document.createElement("p");
    summary.textContent=pergunta;answer.textContent=topic.texto;
    const evidence=document.createElement("details"), label=document.createElement("summary"), list=document.createElement("ul");
    evidence.className="question-evidence";label.textContent="Ver os pontos desta leitura";
    list.className="topic-basis";list.setAttribute("aria-label","Pontos usados na leitura");
    for(const fact of topic.base){const item=document.createElement("li");item.textContent=fact;list.append(item);}
    evidence.append(label,list);
    if(!topic.base.length){
      const note=document.createElement("p");note.textContent="Nenhum ponto dessa leitura está disponível para este mapa.";evidence.append(note);
    }
    if(map.precisao==="hora"&&marks.has(point)){
      const show=document.createElement("button");
      show.type="button";show.className="secondary question-point";
      show.textContent="Destacar "+names[point]+" na mandala";
      show.onclick=()=>{
        select(point,map);
        const mark=marks.get(point);
        mark?.scrollIntoView({block:"center",behavior:"instant"});
        mark?.focus({preventScroll:true});
      };
      evidence.append(show);
    }
    details.append(summary,answer,evidence);questions.append(details);
  }
}
function clearMap() { renderSun(null); shownMap=null; byId("historical").hidden=true; byId("wheel-controls").hidden=true; renderTopics(null); renderAngles(null);
  limparSintese();
  draw(null);cards.clear();positions.replaceChildren();byId("result").hidden=true;byId("houses-box").hidden=true;
  byId("chart-info").textContent="Gere um mapa para ver as posições na roda.";
}
function show(map, input) { renderSun(map.sol); shownMap=map; byId("wheel-controls").hidden=map.precisao!=="hora";
  const historical=byId("historical");
  historical.hidden=!map.fusoHistoricoEstimado;
  historical.textContent=map.fusoMunicipalEstimado
    ?"Fuso histórico estimado: o horário local desta cidade não está confirmado para a data informada. O mapa usa o fuso-base do catálogo; uma hora de diferença pode mudar o Ascendente e as casas ou os signos possíveis quando a hora não foi informada."
    :"Fuso histórico estimado: antes de 1970 os registros regionais podem ser incompletos. O mapa usa a localização atual da sede, e uma diferença de horário pode mudar Ascendente e casas."; renderAngles(map.angulos);
  draw(map);cards.clear();positions.replaceChildren();
  byId("chart-info").textContent=map.precisao==="hora"?"Selecione uma posição na roda ou na lista.":"Sem hora: a lista mostra os signos possíveis. Não há graus, Ascendente nem casas na roda.";
  const [year,month,day]=input.data.split("-");
  const date=day+"/"+month+"/"+year+(input.hora?" · "+input.hora:" · sem hora");
  const cidade=map.cidade;
  const local=cidade?cidade.nome+" – "+cidade.uf+" · ":"";
  const offset=map.offsetMinutos;
  const utc=Number.isInteger(offset)?" · UTC"+(offset<0?"−":"+")+
    String(Math.floor(Math.abs(offset)/60)).padStart(2,"0")+":"+
    String(Math.abs(offset)%60).padStart(2,"0"):"";
  byId("chart-info").prepend(document.createTextNode(local+date+utc+" · "));
  const exact=map.precisao==="hora";
  byId("planet-help").textContent=exact
    ?"Selecione um nome para destacar o ponto na mandala. O grau é contado dentro do signo."
    :"Sem hora de nascimento, a tabela mostra signos possíveis, sem casas ou graus.";
  byId("planet-house").hidden=byId("planet-degree").hidden=!exact;
  const housesBySign=new Map((map.casas??[]).map(h=>[h.inicio.signoId,h.numero]));
  for (const [key,data] of chartPoints(map)) {
    const tr=document.createElement("tr"), th=document.createElement("th"), button=document.createElement("button");
    th.scope="row";button.type="button";button.setAttribute("aria-pressed","false");
    const value=!data?"Indisponível sem hora":data.signo??data.signosPossiveis.map(i=>i.signo).join(" ou ");
    button.setAttribute("aria-label",names[key]+" "+value);
    const drawing=bodyGlyphs[key];
    if(drawing){
      const icon=document.createElementNS("http://www.w3.org/2000/svg","svg");
      const path=document.createElementNS(icon.namespaceURI,"path");
      icon.setAttribute("viewBox","-11 -11 22 22");icon.setAttribute("aria-hidden","true");icon.classList.add("planet-icon");
      path.setAttribute("d",drawing);path.classList.add("body-glyph");icon.append(path);button.append(icon);
    }else{
      const badge=document.createElement("span");badge.className="planet-asc";badge.textContent="ASC";badge.setAttribute("aria-hidden","true");button.append(badge);
    }
    button.append(document.createTextNode(names[key]));
    button.onclick=()=>select(key,map);
    th.append(button);tr.append(th);
    const sign=tr.insertCell();
    if(!appendSignChoices(sign,data))sign.textContent=value;
    if(exact){
      const house=tr.insertCell();house.textContent=housesBySign.get(data.signoId)??"—";
      const degree=tr.insertCell();degree.textContent=positionDegrees(data.longitude);
    }
    positions.append(tr);cards.set(key,button);
  }
  byId("houses").replaceChildren();
  for (const h of map.casas??[]) {const li=document.createElement("li");li.textContent=h.inicio.signo;byId("houses").append(li);}
  byId("houses-box").hidden=!map.casas;byId("houses-box").open=false;
  const aspects=byId("aspects");
  aspects.replaceChildren();
  for(const a of map.aspectos??[]){
    const li=document.createElement("li");
    li.textContent=names[a.de]+" · "+a.nome+" · "+names[a.para]+" (orbe "+degrees.format(a.orbe)+"°)";
    aspects.append(li);
  }
  if(map.aspectos && !map.aspectos.length){const li=document.createElement("li");li.textContent="Nenhum aspecto dentro dos orbes do piloto.";aspects.append(li);}
  byId("aspects-box").hidden=!map.aspectos;
  byId("aspects-box").open=false;
  renderEditorial(map);renderTopics(map);ligarSintese(map);byId("result").hidden=false;select("sol",map);
}
function resetOffsets() {byId("ambiguous").hidden=true;byId("offsets").replaceChildren();}
function timeMode() {const unknown=byId("unknown").checked;byId("time").disabled=unknown;byId("time").required=!unknown;}
function edited() {
  sequence++;timerController?.abort();busy=false;resetOffsets();clearMap();status("");controls();
}
function presentOffsets(options) {
  const field=byId("ambiguous"), where=byId("offsets");where.replaceChildren();
  options.forEach((v,i)=>{
    const label=document.createElement("label"), input=document.createElement("input");
    input.type="radio";input.name="offset";input.value=v.offsetMinutos;input.required=true;
    const utc=String(v.instanteUtc).slice(11,16);
    label.append(input,document.createTextNode((i===0?"Primeira":"Segunda")+" ocorrência ("+utc+" UTC)"));where.append(label);
  });
  field.hidden=false;where.querySelector("input")?.focus();
}
form.addEventListener("input",e=>{if(e.target.name==="offset") return;if(e.target.id==="state")void loadCities(e.target.value);timeMode();edited();});
form.addEventListener("submit",async e=>{
    e.preventDefault();if(!ready || busy) return;
  if(!byId("city-id").value){status("Escolha uma cidade nas sugestões.");cityInput.focus();return;}
  const turn=++sequence;const controller=new AbortController();timerController=controller;busy=true;controls();clearMap();status("Calculando…");
  const payload={cidadeId:byId("city-id").value,data:byId("date").value};
  if(!byId("unknown").checked) payload.hora=byId("time").value;
  const offset=form.querySelector('[name="offset"]:checked');
  if(offset) payload.offsetMinutos=Number(offset.value);
  const timer=setTimeout(()=>controller.abort(),8000);
  try {
    const res=await fetch("./api/v1/mapas",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload),signal:controller.signal,cache:"no-store"});
    const content=await res.json();if(turn!==sequence)return;
    if(res.status===409 && content.codigo==="hora-ambigua"){presentOffsets(content.opcoes);status(content.mensagem);return;}
    if(!res.ok){status(content.mensagem??"Não foi possível gerar o mapa. Confira os dados.");return;}
    resetOffsets();show(content,payload);status("Mapa calculado.");
  } catch {if(turn===sequence)status("A API local não respondeu. Tente novamente.");}
  finally {clearTimeout(timer);if(turn===sequence){busy=false;controls();}}
});
byId("example").onclick=async()=>{
  byId("state").value="SP";
  if(!await loadCities("SP"))return;
  const sp=cities.find(c=>c.id==="sao-paulo-sp");if(!sp)return;chooseCity(sp);
  byId("date").value="2024-04-08";byId("time").value="21:00";byId("unknown").checked=false;timeMode();edited();form.requestSubmit();
};
draw(null);
try{
  const res=await fetch("./api/v1/estados",{cache:"no-store"});if(!res.ok) throw new Error();
  const estados=await res.json();if(estados.length!==27)throw new Error();
  const ufs=[...new Set(estados.map(c=>c.uf))].sort((a,b)=>(stateNames[a]??a).localeCompare(stateNames[b]??b,"pt-BR"));
  const placeholder=new Option("Selecione o estado","",true,true);
  placeholder.disabled=true;
  byId("state").replaceChildren(placeholder,...ufs.map(uf=>new Option((stateNames[uf]??uf)+" ("+uf+")",uf)));
  byId("state").disabled=false;ready=true;controls();
}catch{status("Não consegui carregar as cidades. Abra a tela pela API local e recarregue.");}
