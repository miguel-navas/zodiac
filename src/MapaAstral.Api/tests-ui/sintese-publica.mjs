import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root=fileURLToPath(new URL("../",import.meta.url));
const live=process.env.ZODIAC_TEST_URL;
const app=live?null:spawn("dotnet",[process.env.MAPA_ASTRAL_DLL??"bin/Debug/net8.0/MapaAstral.Api.dll"],{
  cwd:root,windowsHide:true,env:{...process.env,MAPA_ASTRAL_PUBLICO:"1",MAPA_ASTRAL_PORT:"0"}
});
let browser;
try {
  const url=live??await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(Error("API indisponível.")),15000);
    app.once("error",err=>{clearTimeout(timer);reject(err);});
    app.once("exit",code=>{clearTimeout(timer);reject(Error("API terminou: "+code));});
    let log="";
    app.stdout.on("data",b=>{
      log=(log+b).slice(-4000);
      const m=log.match(/http:\/\/127\.0\.0\.1:\d+/);
      if(m){clearTimeout(timer);resolve(m[0]);}
    });
  });
  browser=await chromium.launch({channel:"msedge",headless:true});
  for(const width of live?[1280]:[390,1280]){
    const page=await browser.newPage({viewport:{width,height:900}});
    const errors=[],aiRequests=[];
    page.on("request",r=>{if(r.url().includes("/api/v1/leituras"))aiRequests.push(r.url());});
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(url);
    await page.getByRole("button",{name:"Usar exemplo fictício"}).click({timeout:12000});
    await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:12000});
    assert.equal(await page.getByRole("heading",{name:"Síntese combinada"}).count(),1);
    assert.match(await page.locator("#ai-output").innerText(),/Sol e Lua em Áries.*Ascendente em Sagitário/s);
    assert.equal(await page.locator("#ai-output a").count(),3);
    assert.equal(await page.locator("#ai-button").isVisible(),false);
    await page.locator("#ai-output a").first().click();
    assert.equal(await page.locator('[data-pos="sol"]').getAttribute("aria-pressed"),"true");
    await page.locator("#date").fill("2024-04-13");
    await page.locator("#time").fill("00:00");
    await page.locator("#generate").click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor();
    assert.match(await page.locator("#ai-output").innerText(),/Áries.*Gêmeos.*Capricórnio/s);
    await page.locator("#unknown").check();
    await page.locator("#generate").click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor();
    assert.match(await page.locator("#ai-status").innerText(),/precisa do Ascendente/);
    assert.equal(await page.locator("#ai-output a").count(),0);
    assert.deepEqual(aiRequests,[]);
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(width+"px: síntese editorial, referências, modo sem hora e zero chamadas ao endpoint de IA.");
  }
} finally {
  await browser?.close();
  if(app?.exitCode===null){const exited=once(app,"exit");app.kill();await exited;}
}
