const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
const fs=require('node:fs/promises');
for(const [page,area] of [['presentacion-csu14','home'],['estadisticas-isl','competition']]){
 test('CSU16 · seis destinos, móvil y escritorio · '+area,{skip:!chrome,timeout:60000},async()=>{
  await withPage(page+'.html',async({evaluate,wait,send})=>{
   await wait('document.querySelectorAll(".fa360-ui [data-area]").length===6');
   if(area==='home')assert.equal(await evaluate('document.querySelectorAll(".fa-clubs > div").length'),13);
   else assert.equal(await evaluate('document.querySelector(".fa-tabs [aria-current]").dataset.area'),'competition');
   await fs.mkdir('warehouse-qa',{recursive:true});
   for(const width of [1366,1024,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:768,mobile:width===390,deviceScaleFactor:1});
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await fs.writeFile('warehouse-qa/csu16-'+area+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    assert.ok(await evaluate('Array.from(document.querySelectorAll("[data-area]")).every(a=>a.getBoundingClientRect().right<=innerWidth+1&&a.getBoundingClientRect().left>=-1)'),String(width));
   }
   await evaluate('(()=>{const s=document.querySelector("fa-language").shadowRoot.querySelector("select");s.value="ar";s.dispatchEvent(new Event("change"))})()');
   assert.equal(await evaluate('document.documentElement.dir'),'rtl');
   assert.equal(await evaluate('document.querySelectorAll("[data-area]").length'),6);
   assert.ok(await evaluate('document.querySelector("[data-area=players]").href.includes("lang=ar")'));
  });
 });
}
