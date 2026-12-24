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
