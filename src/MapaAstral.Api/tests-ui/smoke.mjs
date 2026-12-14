import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
const root = fileURLToPath(new URL("../", import.meta.url));
const app = spawn("dotnet", [process.env.MAPA_ASTRAL_DLL ?? "bin/Debug/net8.0/MapaAstral.Api.dll"], {cwd:root, windowsHide:true, env:{...process.env,MAPA_ASTRAL_PORT:"0"}});
let browser;
try {
  const url=await new Promise((resolve,reject)=>{
    let buf="";
    const max=setTimeout(()=>reject(Error("A API não iniciou")),12000);
    const fail=e=>{clearTimeout(max);reject(e)};
    app.once("error",fail);app.once("exit",code=>fail(Error("API terminou: "+code+" "+buf)));
    app.stdout.on("data",chunk=>{
      buf=(buf+chunk).slice(-4000);
      const u=buf.match(/Now listening on: (http:\/\/127\.0\.0\.1:\d+)/);
      if(u){clearTimeout(max);resolve(u[1]);}
    });
  });
  browser=await chromium.launch({channel:"msedge",headless:true});
  for(const width of [390,1280,1920]){
    const page=await browser.newPage({viewport:{width,height:860},hasTouch:width<500});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(url);
    await page.locator("#state option[value='AC']").waitFor({state:"attached"});
    assert.equal(await page.locator("#state option").count(),28);
    assert.equal(await page.locator("#city").isDisabled(),true);
    await page.locator("#state").selectOption("AC");
    await page.locator("#city").fill("rio br");
    await page.getByRole("option",{name:"Rio Branco",exact:true}).waitFor();
    await page.locator("#city").press("ArrowDown");
    await page.locator("#city").press("Enter");
    assert.equal(await page.locator("#city").inputValue(),"Rio Branco");
    await page.locator("#date").fill("2024-04-08");
    await page.locator("#time").fill("21:00");
    await page.locator("#generate").click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator("#notice").textContent(),errors,await page.locator("#form").evaluate(f=>[...f.elements].map(x=>[x.id,x.value,x.validationMessage])));throw e;});
    assert.match(await page.locator("#chart-info").innerText(),/Rio Branco – AC.*UTC−05:00/);
    assert.equal(await page.locator("#angles-list dt").count(),4);
    const sun=page.locator("#sun-sign");
    assert.equal(await sun.locator(".sign-glyph").textContent(),"♈\uFE0E");
    assert.equal(await sun.locator(".sign-name").textContent(),"Áries");
    assert.equal(await sun.locator(".sign-element").textContent(),"Fogo");
    assert.equal(await page.locator("#angles-list .sign-element").count(),4);
    const wheelBox=await page.locator("#wheel").boundingBox(), angleBox=await page.locator("#angles-box").boundingBox();
    assert.ok(angleBox.y>=wheelBox.y+wheelBox.height);
    assert.ok(angleBox.width>=wheelBox.width);
    const cells=await page.locator("#angles-list > div").evaluateAll(xs=>xs.map(x=>{
      const h=x.querySelector("dt").getBoundingClientRect(), v=x.querySelector("dd").getBoundingClientRect();
      return {left:h.left, top:h.top, end:h.bottom, valueTop:v.top};
    }));
    assert.ok(cells.every(x=>x.valueTop>=x.end));
    if(width>=780){
      assert.equal(new Set(cells.map(x=>x.top)).size,1);
      assert.equal(new Set(cells.map(x=>x.left)).size,4);
    }else{
      assert.equal(new Set(cells.map(x=>x.top)).size,2);
      assert.equal(new Set(cells.map(x=>x.left)).size,2);
    }
    assert.equal(await page.locator("#topics-grid article").count(),6);
    assert.match(await page.locator("#tema-afetos").innerText(),/Vênus: Áries/);
    assert.match(await page.locator("#tema-afetos").innerText(),/Casa \d+/);
    assert.match(await page.locator("#tema-afetos").innerText(),/sextil com Plutão/);
    const counts=await page.locator("#tema-elementos li").allTextContents();
    assert.equal(counts.length,4);
    assert.equal(counts.reduce((sum,line)=>sum+Number(line.split(": ")[1]),0),10);
    await page.locator("#topic-questions > details > summary").nth(1).click();
    const q=page.locator("#topic-questions > details[open]");
    const yBefore=await page.evaluate(()=>scrollY);
    await q.getByText("Ver os pontos desta leitura",{exact:true}).evaluate(el=>el.click());
    assert.equal(await page.evaluate(()=>scrollY),yBefore);
    assert.match(await q.locator(".question-evidence .topic-basis").innerText(),/Vênus: Áries/);
    assert.match(await q.locator(".question-evidence .topic-basis").innerText(),/Casa \d+/);
    await q.getByRole("button",{name:"Destacar Vênus na mandala"}).click();
    assert.equal(await page.locator("[data-pos='venus']").getAttribute("aria-pressed"),"true");
    assert.equal(await page.evaluate(()=>document.activeElement.dataset.pos),"venus");
    assert.deepEqual(await page.locator("#angles-list dt").allTextContents(),["Ascendente","Meio do Céu","Descendente","Fundo do Céu"]);
    const chart=await page.locator(".chart").boundingBox(), form=await page.locator(".inputs").boundingBox();
    assert.equal(await page.getByRole("heading",{name:"Zodiac",level:1}).count(),1);
    assert.equal(await page.getByRole("heading",{name:"Seu mapa astral"}).count(),0);
    const shell=await page.locator(".shell").boundingBox();
    assert.equal(shell.width,width);
    const gutter=width-(chart.x+chart.width);
    assert.ok(gutter>=10 && gutter<=32);
    if(width>=1080){
      await page.evaluate(()=>window.scrollTo(0,550));
      const sticky=await page.locator(".inputs").boundingBox();
      assert.ok(sticky.y>=13 && sticky.y<=15,JSON.stringify(sticky));
      assert.equal(await page.locator(".inputs").evaluate(el=>getComputedStyle(el).position),"sticky");
      await page.evaluate(()=>window.scrollTo(0,0));
    }else{
      assert.equal(await page.locator(".inputs").evaluate(el=>getComputedStyle(el).position),"static");
    }
    if(width>=1080) assert.ok(chart.x>form.x+form.width && chart.width>2*form.width);
    else assert.ok(chart.y>form.y+form.height);
    await page.locator("#state").selectOption("PE");
    assert.equal(await page.locator("#city").inputValue(),"");
    await page.locator("#city").fill("rio branco");
    assert.equal(await page.getByRole("option",{name:"Rio Branco",exact:true}).count(),0);
    await page.locator("#city").fill("reci");
    await page.getByRole("option",{name:"Recife",exact:true}).click();
    assert.equal(await page.locator("#city-id").inputValue(),"recife-pe");
    await page.locator("#state").selectOption("SP");
    await page.locator("#city").fill("santo andre");
    await page.getByRole("option",{name:"Santo André",exact:true}).click();
    await page.locator("#date").fill("1930-01-01");
    await page.locator("#time").fill("10:00");
    await page.locator("#generate").click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator("#notice").textContent(),errors,await page.locator("#form").evaluate(f=>[...f.elements].map(x=>[x.id,x.value,x.validationMessage])));throw e;});
    assert.match(await page.locator("#chart-info").innerText(),/Santo André/);
    assert.match(await page.locator("#historical").innerText(),/Fuso histórico estimado/);
    assert.equal(await page.locator("#city-id").inputValue(),"3547809");
    await page.getByRole("button",{name:"Usar exemplo fictício"}).click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator("#notice").textContent(),errors,await page.locator("#form").evaluate(f=>[...f.elements].map(x=>[x.id,x.value,x.validationMessage])));throw e;});
    assert.equal(await page.locator("#wheel .point").count(),11);
    assert.equal(await page.locator("#wheel .body-glyph").count(),10);
    assert.equal(await page.locator("#wheel .glyph").count(),12);
    assert.equal(await page.locator("#wheel .degree-tick").count(),60);
    assert.equal(await page.locator("[data-pos='ascendente'] text").first().textContent(),"ASC");
    const detailsToggle=page.getByRole("checkbox",{name:"Mostrar signos e graus na mandala"});
    assert.equal(await detailsToggle.isChecked(),width>=900);
    await detailsToggle.check();
    assert.equal(await page.locator(".point-degree").count(),11);
    assert.equal(await page.locator(".point-sign").count(),11);
    assert.match(await page.locator("[data-pos='sol'] .point-degree").textContent(),/\d+° \d{2}′/);
    const labelBoxes=await page.locator(".degree-card").evaluateAll(nodes=>nodes.map(n=>{const r=n.getBBox();return {x:r.x,y:r.y,w:r.width,h:r.height};}));
    assert.ok(labelBoxes.every(r=>Math.hypot(r.x+r.w/2-220,r.y+r.h/2-220)>=112));
    for(const [i,a] of labelBoxes.entries())for(const b of labelBoxes.slice(i+1)){
      assert.ok(a.x+a.w<=b.x||b.x+b.w<=a.x||a.y+a.h<=b.y||b.y+b.h<=a.y);
    }
    await detailsToggle.uncheck();
    assert.equal(await page.locator(".point-degree").count(),0);
    assert.equal(await page.locator("#wheel .point").count(),11);
    assert.match(await page.locator("[data-pos='sol']").getAttribute("aria-label"),/Sol em Áries, \d+° \d{2}′/);
    assert.equal(await page.locator("[data-pos='plutao'] path").getAttribute("aria-hidden"),"true");
    assert.equal(await page.locator("#houses li").count(),12);
    if(width===390 && process.env.MAPA_ASTRAL_CAPTURA)
      await page.screenshot({path:process.env.MAPA_ASTRAL_CAPTURA,fullPage:true});
    const marker=page.locator('[data-pos="ascendente"]');
    await marker.focus();await page.keyboard.press("Enter");
    assert.match(await page.locator("#selection").innerText(),/Ascendente em Sagitário/);
    const ascRow=page.locator("#positions tr").filter({has:page.getByRole("button",{name:/Ascendente Sagitário/i})});
    assert.equal(await ascRow.locator(".sign-name").textContent(),"Sagitário");
    assert.equal(await ascRow.locator(".sign-element").textContent(),"Fogo");
    assert.deepEqual(await ascRow.locator("td").allTextContents().then(v=>v.slice(1)),["1","12° 51′"]);
    assert.equal(await marker.getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator("#editorial-cards article").count(),3);
    assert.match(await page.locator('[data-reading="ascendente"].chosen').innerText(),/Ascendente em Sagitário/);
    assert.match(await page.locator('[data-reading="sol"]').innerText(),/Sol em Áries/);
    assert.match(await page.locator('[data-reading="lua"]').innerText(),/Lua em Áries/);
    const venusBtn=page.locator("#positions").getByRole("button",{name:"Vênus Áries"});
    await venusBtn.focus();await page.keyboard.press("Enter");
    assert.equal(await page.locator('[data-pos="venus"]').getAttribute("aria-pressed"),"true");
    assert.equal(await page.locator("#positions tr").count(),11);
    const venus=page.locator('[data-pos="venus"]');
    await venus.focus();await page.keyboard.press("Enter");
    assert.match(await page.locator("#selection").innerText(),/Vênus em Áries/);
    assert.ok(await page.locator(".aspect-line.related").count()>0);
    await page.getByText("Ver os aspectos principais",{exact:true}).click();
    assert.match(await page.locator("#aspects").innerText(),/Vênus · Sextil · Plutão/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    await page.locator("#date").fill("2024-04-09");await page.locator("#unknown").check();
    await page.getByRole("button",{name:"Gerar mapa"}).click();
    await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator("#notice").textContent(),errors,await page.locator("#form").evaluate(f=>[...f.elements].map(x=>[x.id,x.value,x.validationMessage])));throw e;});
    const moonSigns=page.locator("#positions tr").nth(1);
    assert.deepEqual(await moonSigns.locator(".sign-name").allTextContents(),["Áries","Touro"]);
    assert.deepEqual(await moonSigns.locator(".sign-element").allTextContents(),["Fogo","Terra"]);
    assert.equal(await page.locator("#planet-house").isVisible(),false);
    await page.locator("#topic-questions > details > summary").first().click();
    const qUnknown=page.locator("#topic-questions > details[open]");
    await qUnknown.getByText("Ver os pontos desta leitura",{exact:true}).click();
    assert.match(await qUnknown.locator(".topic-basis").innerText(),/Júpiter/);
    assert.doesNotMatch(await qUnknown.locator(".topic-basis").innerText(),/Casa \d+/);
    assert.equal(await qUnknown.getByRole("button").count(),0);
    assert.equal(await page.locator("#planet-degree").isVisible(),false);
    assert.equal(await page.locator("#wheel .point").count(),0);
    assert.equal(await page.locator("#wheel-controls").isVisible(),false);
    assert.equal(await page.locator("#houses-box").isVisible(),false);
    assert.doesNotMatch(await page.locator("#tema-afetos").innerText(),/Casa \d+|sextil com/);
    assert.match(await page.locator("#tema-elementos").innerText(),/não atribuímos um total fixo/);
    assert.equal(await page.locator("#angles-box").isVisible(),false);
    assert.equal(await page.locator("#aspects-box").isVisible(),false);
    const moon=await page.locator('[data-reading="lua"]').innerText();
    assert.match(moon,/leituras possíveis/);
    assert.match(moon,/Lua em Áries/);
    assert.match(moon,/Lua em Touro/);
    assert.equal(await page.locator('[data-reading="ascendente"] h5').count(),0);
    assert.match(await page.locator('[data-reading="ascendente"]').innerText(),/hora de nascimento é necessária/);
    assert.equal(await page.locator("#positions button").count(),11);
    assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    if(width<500){
       await page.locator("#unknown").uncheck();
       await page.locator("#date").fill("2019-02-16");await page.locator("#time").fill("23:30");
       await page.getByRole("button",{name:"Gerar mapa"}).click();
       await page.getByText("Escolha uma das duas ocorrências.",{exact:true}).waitFor();
       await page.getByRole("radio",{name:/Segunda ocorrência/}).check();
       await page.getByRole("button",{name:"Gerar mapa"}).click();
       await page.getByText("Mapa calculado.",{exact:true}).waitFor({timeout:5000}).catch(async e=>{console.error(await page.locator("#notice").textContent(),errors,await page.locator("#form").evaluate(f=>[...f.elements].map(x=>[x.id,x.value,x.validationMessage])));throw e;});
       await page.locator("#date").fill("2018-11-04");await page.locator("#time").fill("00:30");
       await page.getByRole("button",{name:"Gerar mapa"}).click();
       await page.getByText(/Esse horário não existiu em São Paulo \(SP\) nessa data\./).waitFor();
    }
    assert.deepEqual(errors,[]);
    console.log(width+"px: mapa, teclado, caso sem hora e layout verificados.");
    await page.close();
  }
  console.log("Hora repetida e hora inexistente verificadas na tela móvel.");
} finally {
  await browser?.close();
  if(app.exitCode===null){const exited=once(app,"exit");app.kill();await exited;}
}
