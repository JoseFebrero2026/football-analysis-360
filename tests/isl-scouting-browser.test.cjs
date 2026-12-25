const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
test('Scouting · siete posiciones en móvil y tableta, dispersión, mercado y cambio de índice',{skip:!chrome,timeout:60000},async()=>withPage('scouting-posiciones.html',async({send,wait,evaluate})=>{
 await wait('document.querySelectorAll("#roles button").length===7');
 for(const width of [390,1194]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:900,mobile:true,deviceScaleFactor:1});
  for(const r of 'KLCMAWD'){
   await evaluate('document.querySelector("[data-role='+r+']").click()');
   assert.equal(await evaluate('document.querySelectorAll("#cards button").length'),4);
   assert.equal(await evaluate('document.querySelectorAll("#cards button:not(:first-child)").length===3 && [...document.querySelectorAll("#cards button")].slice(1).every(b=>!b.textContent.includes("FCG"))'),true);
   const n=await evaluate('document.querySelector("#axes").options.length');
   assert.ok(n>=3);
   for(let i=0;i<n;i++){
    await evaluate('document.querySelector("#axes").selectedIndex='+i+';document.querySelector("#axes").dispatchEvent(new Event("change"))');
    assert.ok(await evaluate('document.querySelectorAll("#plot circle").length>1'),r+' '+i);
    assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
   }
   if(r==='C'){
    await evaluate('document.querySelector("#model").value="robos";document.querySelector("#model").dispatchEvent(new Event("change"))');
    assert.match(await evaluate('document.querySelector("#detail").textContent'),/Puesto 2 ·/);
   }
   if(r==='A'){
    await evaluate('document.querySelector("#search").value="Ortiz";document.querySelector("#search").dispatchEvent(new Event("input"));document.querySelector("#list button[data-id]").click()');
    assert.match(await evaluate('document.querySelector("#name").textContent'),/Jorge Ortiz/);
    assert.match(await evaluate('document.querySelector("#events").textContent'),/4\/12/);
   }
  }
 }
}));
test('Ficha · cobertura, filtros, enlace a vídeo sin carga previa y cierre al cambiar de jugador',{skip:!chrome,timeout:45000},async()=>withPage('scouting-posiciones.html',async({wait,evaluate})=>{
 await wait('document.querySelector("#clips button")!==null');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 await evaluate('document.querySelector("#metric").value="new";document.querySelector("#metric").dispatchEvent(new Event("change"))');
 assert.match(await evaluate('document.querySelector("#parts").innerText'),/37,1/);
 await evaluate('document.querySelector("[data-role=D]").click()');
 assert.equal(await evaluate('document.querySelectorAll("#clips button").length'),9);
 await evaluate('document.querySelector("#clipFilter").value="direct";document.querySelector("#clipFilter").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#clips button").length'),4);
 await evaluate('document.querySelector("#clips button").click()');
 assert.match(await evaluate('document.querySelector("#player iframe").src'),/youtube-nocookie.com.*start=\d+&end=\d+/);
 assert.match(await evaluate('document.querySelector("#player a:last-of-type").href'),/videoteca-abp.html.*event=/);
 await evaluate('document.querySelector("#cards button:nth-child(2)").click()');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 await evaluate('document.querySelector("[data-role=C]").click();document.querySelector("#lookup").value="envío largo preciso";document.querySelector("#lookup").dispatchEvent(new Event("input"))');
 assert.match(await evaluate('document.querySelector("#weights").innerText'),/25 \/ 42 con dato/);
},'window.fetch=async()=>{throw Error("offline")}'));
