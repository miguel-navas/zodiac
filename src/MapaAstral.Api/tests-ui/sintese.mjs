import assert from "node:assert/strict";
import { comporSintese } from "../wwwroot/sintese.js";
import { editorial } from "../wwwroot/editorial.js";
const signs=Object.keys(editorial.sol.textos), ordem=["ascendente","lua","sol"];
const names=["Áries","Touro","Gêmeos","Câncer","Leão","Virgem","Libra","Escorpião","Sagitário","Capricórnio","Aquário","Peixes"];
let count=0;
for(const sol of signs) for(const lua of signs) for(const ascendente of signs)
for(const foco of ["cotidiano","equilibrio","iniciativa"]){
  const map={precisao:"hora",sol:{signoId:sol},lua:{signoId:lua},ascendente:{signoId:ascendente}};
  const r=comporSintese(map,{ordem,foco});
  assert.ok(r?.texto && r.titulo && r.pergunta);
  assert.ok(!r.texto.includes("undefined"));
  assert.deepEqual(r.referencias.map(x=>x.id),ordem);
  for(const ref of r.referencias)assert.ok(ref.label.endsWith(names[signs.indexOf(map[ref.id].signoId)]));
  count++;
}
assert.equal(comporSintese({precisao:"dia"},{ordem,foco:"equilibrio"}),null);
assert.equal(comporSintese({precisao:"hora",sol:{signoId:"aries"}},{ordem:["sol","sol","lua"],foco:"equilibrio"}),null);
const contraste={precisao:"hora",sol:{signoId:"aries"},lua:{signoId:"gemeos"},ascendente:{signoId:"capricornio"}};
const fecho="Como exercício de reflexão, você pode dar um primeiro passo pequeno, conversar sobre o que a experiência despertou e, no primeiro contato, entender o compromisso antes de dizer sim.";
for(const primeiro of ordem) for(const segundo of ordem.filter(id=>id!==primeiro)){
  const terceiro=ordem.find(id=>id!==primeiro&&id!==segundo);
  for(const foco of ["cotidiano","equilibrio","iniciativa"]){
    const r=comporSintese(contraste,{ordem:[primeiro,segundo,terceiro],foco});
    assert.ok(r.texto.endsWith(fecho));
  }
}
const outroContraste={...contraste,sol:{signoId:"leao"},lua:{signoId:"cancer"},ascendente:{signoId:"libra"}};
const frase=comporSintese(outroContraste,{ordem,foco:"cotidiano"}).texto.split("Como exercício de reflexão, você pode ")[1];
assert.match(frase,/dar forma ao que quer expressar.*buscar acolhimento.*abrir espaço para ouvir o outro/);
const mesmoElemento={...contraste,lua:{signoId:"aries"},ascendente:{signoId:"sagitario"}};
assert.doesNotMatch(comporSintese(mesmoElemento,{ordem,foco:"iniciativa"}).texto,/Como exercício de reflexão/);
console.log(count+" combinações válidas; referências e guardas conferidos.");
