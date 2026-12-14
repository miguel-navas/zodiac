import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root=fileURLToPath(new URL("../",import.meta.url));
const pedido={sol:"aries",lua:"aries",ascendente:"sagitario"};
const plan={ordem:["sol","lua","ascendente"],foco:"equilibrio"};
let answer=plan,calls=0,errors=[];
const server=createServer(async(req,res)=>{
  try{
    assert.equal(req.url,"/api/chat");
    const chunks=[];for await(const c of req)chunks.push(c);
    const body=JSON.parse(Buffer.concat(chunks).toString());
    assert.equal(body.model,"gemma:latest");
    assert.deepEqual(JSON.parse(body.messages.find(m=>m.role==="user").content),{Sol:"aries",Lua:"aries",Ascendente:"sagitario"});
    assert.equal(body.format.additionalProperties,false);
    calls++;
    if(answer===null){res.writeHead(503);res.end();return;}
    res.writeHead(200,{"Content-Type":"application/json"});
    res.end(JSON.stringify({message:{content:JSON.stringify(answer)}}));
  }catch(e){errors.push(e.message);res.writeHead(500);res.end();}
});
server.listen(0,"127.0.0.1");await once(server,"listening");
async function start(port){
 const env={...process.env,MAPA_ASTRAL_PORT:"0"};
 if(port)env.MAPA_ASTRAL_OLLAMA_PORT=String(port);else delete env.MAPA_ASTRAL_OLLAMA_PORT;
 const p=spawn("dotnet",[process.env.MAPA_ASTRAL_DLL??"bin/Debug/net8.0/MapaAstral.Api.dll"],{cwd:root,env,windowsHide:true});
 try{
   const url=await new Promise((resolve,reject)=>{
     const stop=setTimeout(()=>reject(Error("API nao iniciou")),10000);
     p.once("error",e=>{clearTimeout(stop);reject(e);});
     p.once("exit",c=>{clearTimeout(stop);reject(Error("API saiu: "+c));});
     let buf="";
     p.stdout.on("data",c=>{buf=(buf+c).slice(-4000);const m=buf.match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)/);if(m){clearTimeout(stop);resolve(m[1]);}});
   });
   return {p,url};
 }catch(e){p.kill();throw e;}
}
async function stop(app){if(app?.p.exitCode===null){const end=once(app.p,"exit");app.p.kill();await end;}}
async function post(app,body=pedido){
 return fetch(app.url+"/api/v1/leituras",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(52000)});
}
let fake,live,browser;
try{
 fake=await start(server.address().port);
 let r=await post(fake);assert.equal(r.status,200);assert.deepEqual(await r.json(),{modo:"ollama",...plan});
 const before=calls;
 for(const payload of [{...pedido,sol:"inválido"},{...pedido,data:"2024-04-08"},{sol:"aries",lua:"aries"}]){
   r=await post(fake,payload);assert.equal(r.status,400);
 }
 assert.equal(calls,before);
 for(const bad of [null,{...plan,texto:"livre"},{...plan,ordem:["sol","sol","lua"]},{...plan,ordem:["sol","lua","marte"]},{...plan,foco:"inventado"}]){
   answer=bad;r=await post(fake);assert.deepEqual(await r.json(),{modo:"editorial"});
 }
 answer=plan;
 browser=await chromium.launch({channel:"msedge",headless:true});
 const page=await browser.newPage({viewport:{width:390,height:850}});
 await page.goto(fake.url);
 await page.getByRole("button",{name:"Usar exemplo fictício"}).click();
 await page.getByText("Mapa calculado.",{exact:true}).waitFor();
 const button=page.getByRole("button",{name:"Gerar síntese com Ollama"});
 await button.click();await page.getByText("Síntese organizada pelo Ollama local, com textos revisados do app.",{exact:true}).waitFor();
 const paragraph=page.locator("#ai-output > p").first();
 assert.match(await paragraph.innerText(),/Sol e Lua em Áries compartilham o signo/);
 assert.match(await paragraph.innerText(),/Ascendente em Sagitário/);
 assert.match(await paragraph.innerText(),/fio comum é movimento/);
 assert.doesNotMatch(await paragraph.innerText(),/O Sol em Áries simboliza iniciativa/);
 const refs=page.getByRole("navigation",{name:"Posições usadas na síntese"});
 assert.equal(await refs.getByRole("link").count(),3);
 await refs.getByRole("link",{name:"Lua em Áries",exact:true}).click();
 assert.equal(await page.evaluate(()=>document.activeElement.id),"leitura-lua");
 assert.match(await page.locator("#selection").innerText(),/Lua em Áries/);
 answer=null;await button.click();
 await page.getByText(/A síntese local não está disponível/).waitFor();
 assert.equal(await page.locator("#editorial-cards article").count(),3);
 await page.locator("#date").fill("2024-04-09");await page.locator("#unknown").check();
 await page.getByRole("button",{name:"Gerar mapa"}).click();
 await page.getByText("Mapa calculado.",{exact:true}).waitFor();
 assert.equal(await button.isDisabled(),true);assert.deepEqual(errors,[]);
 console.log("Ollama simulado: formato, privacidade, resposta inválida, fallback e interface OK.");
 if(process.argv.includes("--real")){
   live=await start();
   const resp=await post(live);
   console.log("OLLAMA_REAL:", (await resp.json()).modo);
 }
}finally{
 await browser?.close();await stop(fake);await stop(live);
 server.close();server.closeAllConnections();
}
