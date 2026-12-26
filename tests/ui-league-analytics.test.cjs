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
