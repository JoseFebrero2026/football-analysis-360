const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {chrome,withPage}=require('./helpers/browser.cjs');
test('CSU16 · Analítica unificada: 4 rankings, 2 dispersiones, filtros, tres tamaños y 5 idiomas',{skip:!chrome,timeout:85000},async()=>{
 await withPage('analitica-avanzada.html',async({evaluate,wait,send})=>{
  await wait('document.querySelectorAll("#analyticsRanks .analytics-rank li").length===52');
  await wait('document.querySelectorAll("#ranking tr").length>0');
  assert.equal(await evaluate('document.querySelectorAll(".fa-workspace nav [data-area]").length'),6);
  assert.equal(await evaluate('document.querySelector(".fa-workspace nav [aria-current]").dataset.area'),'analytics');
  assert.equal(await evaluate('document.querySelectorAll("#analyticsCharts .analytics-card").length'),2);
  assert.equal(await evaluate('document.querySelectorAll("#analyticsRanks .analytics-card").length'),4);
  assert.match(await evaluate('document.querySelector("#analyticsStatus").textContent'),/62/);
  assert.equal(await evaluate('document.querySelector("#teamClub").value'),'');
  await fs.mkdir('warehouse-qa',{recursive:true});
  for(const width of [1366,1024,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:900,mobile:width===390,deviceScaleFactor:1});
   await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),String(width));
   const shot=await send('Page.captureScreenshot',{format:'png'});await fs.writeFile('warehouse-qa/csu16-analytics-'+width+'.png',Buffer.from(shot.data,'base64'));
  }
  const change=(id,value)=>evaluate('(()=>{const s=document.getElementById('+JSON.stringify(id)+');s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');
  await change('teamRange','3');await change('teamClub','496');
  assert.equal(await evaluate('document.querySelectorAll("#analyticsRanks li.selected").length'),4);
  assert.match(await evaluate('document.querySelector(".fa-workspace [data-area=teams]").href'),/clubId=496/);
  assert.equal(await evaluate('document.querySelector("#fa-club").value'),'FCG');
  await evaluate('document.querySelector("#analyticsTabs [data-tab=defence]").click()');
  await change('teamRival','1499');
  assert.equal(await evaluate('document.querySelectorAll("#analyticsRanks li[data-team=\\"1499\\"]").length'),0);
  await change('teamRival','');await change('min','45');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("teamclub")'),'496');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("teamrange")'),'3');
  for(const l of ['en','fr','de','ar']){
   await evaluate('(()=>{const s=document.querySelector("fa-language").shadowRoot.querySelector("select");s.value='+JSON.stringify(l)+';s.dispatchEvent(new Event("change"))})()');
   assert.equal(await evaluate('document.documentElement.lang'),l);
   assert.equal(await evaluate('document.querySelector("#teamClub").value'),'496');
   assert.ok(await evaluate('document.querySelector(".fa-workspace nav [data-area=players]").href.includes("lang='+l+'")'));
  }
  assert.equal(await evaluate('document.documentElement.dir'),'rtl');
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'RTL mobile width');
 });
});

test('CSU16 · Goa–Kerala sigue seleccionado en Analítica y Laboratorio tras cambiar de pestaña',{skip:!chrome,timeout:55000},async()=>{
 await withPage('analitica-avanzada.html?clubId=496&matchDate=2026-11-29',async({evaluate,wait})=>{
  await wait('document.querySelector("#fa-period")?.value==="194669" && document.querySelectorAll("#analyticsRanks li").length>0');
  await evaluate('document.querySelector("#analyticsTabs [data-tab=defence]").click()');
  assert.equal(await evaluate('document.querySelector("#teamRange").value'),'single');
  assert.equal(await evaluate('document.querySelector("#fa-period").value'),'194669');
  assert.equal(await evaluate('new URLSearchParams(location.search).get("matchDate")'),'2026-11-29');
  assert.deepEqual(await evaluate('[...new Set([...document.querySelectorAll("#analyticsRanks li")].map(el=>el.dataset.team))].sort()'),['496','498']);
  const lab=new URL(await evaluate('document.querySelector("#analyticsTabs a[href*=analisis-partidos]").href'));
  assert.equal(lab.searchParams.get('mode'),'single');assert.equal(lab.searchParams.get('matches'),'194669');
  assert.equal(lab.searchParams.get('team'),'FC Goa');
  await evaluate('(()=>{const r=document.getElementById("teamRange");r.value="3";r.dispatchEvent(new Event("change"))})()');
  assert.equal(await evaluate('new URLSearchParams(location.search).has("matchDate")'),false);
  assert.equal(await evaluate('document.querySelector("#fa-period").value'),'3');
  const href=await evaluate('document.querySelector("#analyticsTabs a[href*=piloto-isl]").href');
  const next=new URL(href).searchParams;
  assert.equal(next.get('phase'),'break');assert.equal(next.get('range'),'3');assert.equal(next.get('view'),'tactics');
  await evaluate('location.assign('+JSON.stringify(href)+')');
  await wait('document.querySelector("#fa-scope")?.value==="3" && !!document.querySelector(".fr-review")');
  assert.equal(await evaluate('document.querySelector(".fp-nav [aria-pressed=true]").dataset.phase'),'break');
  assert.equal(await evaluate('document.querySelector(".fa-team").dataset.team'),'496');
 });
});
