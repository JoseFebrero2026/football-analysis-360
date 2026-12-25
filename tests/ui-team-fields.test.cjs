const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
const fs=require('node:fs/promises');
test('CSU16 · seis campos integrados, cambio de club, filtros y ampliación',{skip:!chrome,timeout:80000},async()=>{
 await withPage('piloto-isl.html?team=FC+GOA&view=tactics#actual',async({wait,evaluate,send})=>{
  const ready=id=>wait('document.querySelector(".fa-tactics[data-ready=true]")?.dataset.club==="'+id+'"');
  const change=(selector,value)=>evaluate('(()=>{const s=document.querySelector('+JSON.stringify(selector)+');s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');
  await ready('496');
  await wait('document.querySelector(".fa-tactics [data-field=heat] svg")');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics .ft-card svg").length'),6);
  const fixture=await evaluate('[...document.querySelector("#fa-scope").options].find(o=>o.textContent.includes("Kerala Blasters"))?.value');
  assert.ok(fixture);await change('#fa-scope',fixture);await ready('496');
  assert.equal(await evaluate('document.querySelectorAll("[data-field=for] [data-shot]").length>0'),true);
  assert.equal(await evaluate('document.querySelectorAll("[data-field=passes] g[data-player]").length'),11);
  await evaluate('document.querySelector("[data-field=for] [data-shot]").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter"}))');
  assert.match(await evaluate('document.querySelector("[data-field=for] .ft-detail").textContent'),/xG/);
  await evaluate('document.querySelector("[data-field=for] button").click()');
  assert.equal(await evaluate('document.querySelectorAll("dialog[open] svg").length'),1);
  await evaluate('document.querySelector("dialog[open] button").click()');
  await wait('!document.querySelector(".ft-dialog")');
  await change('.ft-tools select:last-child','corner');
  assert.equal(await evaluate('document.querySelector(".ft-tools select:last-child").value'),'corner');
  await change('.ft-tools select:last-child','all');
  await fs.mkdir('warehouse-qa',{recursive:true});
  for(const width of [1366,1024,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:768,mobile:width===390,deviceScaleFactor:1});
   await evaluate('document.querySelector(".fa-tactics").scrollIntoView({behavior:"instant"});new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
   const clip=await evaluate('(()=>{const b=document.querySelector(".fa-tactics").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
   const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});
   await fs.writeFile('warehouse-qa/csu16-tactics-'+width+'.png',Buffer.from(shot.data,'base64'));
   assert.ok(await evaluate('Array.from(document.querySelectorAll(".ft-card")).every(c=>c.getBoundingClientRect().right<=innerWidth+1&&c.scrollWidth<=c.clientWidth+1)'));
  }
  await change('#fa-scope','3');await ready('496');
  await change('#currentClub','NorthEast United FC');await change('#currentClub','Odisha FC');await ready('1499');
  assert.equal(await evaluate('document.querySelector("#fa-scope").value'),'3');
  assert.ok(await evaluate('document.querySelector(".fa-tactics h3").textContent.includes("Odisha")'));
  await change('#fa-scope','all');await ready('1499');
  await change('#currentClub','FC GOA');await ready('496');
  await change('#fa-scope','1');await ready('496');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),2);
  const phase=id=>evaluate('document.querySelector("[data-phase='+id+']").click()');
  await phase('defence');
  assert.equal(await evaluate('document.querySelector("[data-stat=faced] strong").textContent'),'21');
  await phase('break');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),0);
  assert.match(await evaluate('document.querySelector("[data-stat=shots]").textContent'),/N\/D/);
  await phase('set');
  assert.equal(await evaluate('document.querySelector("[data-stat=corners] strong").textContent'),'6');
  await phase('attack');
  assert.equal(await evaluate('document.querySelector("[data-field=for] select").options.length'),17);
  assert.equal(await evaluate('document.querySelector("[data-field=against] select").options.length'),22);
  for(const width of [1024,390]){
   await send('Emulation.setDeviceMetricsOverride',{width,height:900,mobile:width===390,deviceScaleFactor:1});
   const clip=await evaluate('(()=>{const b=document.querySelector(".fa-tactics").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
   const shot=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip});
   await fs.writeFile('warehouse-qa/csu16-phases-'+width+'.png',Buffer.from(shot.data,'base64'));
   assert.ok(await evaluate('document.querySelector(".fp-panel").getBoundingClientRect().right<=innerWidth+1'));
  }
  const latest=await evaluate('document.querySelector(".ft-picker").options[1].value');
  await change('.ft-picker',latest);await ready('496');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),6);
  assert.equal(await evaluate('new URL(location.href).searchParams.get("matchDate")'),'2026-12-09');
  assert.equal(await evaluate('document.querySelector("#fa-scope").value'),latest);
 },'const originalFetch=window.fetch;window.fetch=(u,...args)=>String(u).includes("warehouse/current/isl-2026-27")?Promise.resolve(new Response("",{status:503})):originalFetch(u,...args);');
});
