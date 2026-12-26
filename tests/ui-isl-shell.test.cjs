const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
const fs=require('node:fs/promises');
for(const [page,area] of [['presentacion-csu14','home'],['estadisticas-isl','competition']]){
 test('CSU16 · seis destinos, móvil y escritorio · '+area,{skip:!chrome,timeout:60000},async()=>{
  await withPage(page+'.html',async({evaluate,wait,send})=>{
   await wait('document.querySelectorAll(".fa360-ui [data-area]").length===6');
   if(area==='home')assert.equal(await evaluate('document.querySelectorAll(".fa-clubs > a[data-club-id]").length'),13);
   else assert.equal(await evaluate('document.querySelector(".fa-tabs [aria-current]").dataset.area'),'competition');
   if(area==='competition'){
    await wait('document.querySelectorAll(".fa-standings tbody tr").length===13');
    for(const id of ['656','505']){
     await evaluate('(()=>{const s=document.querySelector(".fa-plot-select");s.value="'+id+'";s.dispatchEvent(new Event("change"))})()');
     assert.equal(await evaluate('document.querySelector(".fa-scatter [aria-pressed=true]").dataset.clubId'),id);
    }
   }
   await fs.mkdir('warehouse-qa',{recursive:true});
   for(const width of [1366,1024,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:768,mobile:width===390,deviceScaleFactor:1});
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await fs.writeFile('warehouse-qa/csu16-'+area+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    assert.ok(await evaluate('Array.from(document.querySelectorAll("[data-area]")).every(a=>a.getBoundingClientRect().right<=innerWidth+1&&a.getBoundingClientRect().left>=-1)'),String(width));
   }
   if(area==='competition'){
    await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
    const pos=await evaluate('(()=>{const tab=document.querySelector("[data-view=calendar]");tab.scrollIntoView({block:"center",behavior:"instant"});const r=tab.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()');
    await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pos]});
    await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await wait('document.querySelectorAll(".fa-calendar select").length===2');
    await evaluate('(()=>{const s=document.querySelector(".fa-calendar select");s.value="Europe/Madrid";s.dispatchEvent(new Event("change"))})()');
    assert.equal(await evaluate('document.querySelector(".fa-calendar select").value'),'Europe/Madrid');
    await evaluate('document.querySelector("[data-view=summary]").click()');
   }
   await evaluate('(()=>{const s=document.querySelector("fa-language").shadowRoot.querySelector("select");s.value="ar";s.dispatchEvent(new Event("change"))})()');
   if(area==='competition'){
    assert.equal(await evaluate('document.querySelector(".fa-plot-select").value'),'505');
    await evaluate('document.querySelector("[data-view=calendar]").click()');
    assert.ok(await evaluate('document.querySelectorAll(".fa-fixture").length>=156'));
   }
   assert.equal(await evaluate('document.documentElement.dir'),'rtl');
   assert.equal(await evaluate('document.querySelectorAll("[data-area]").length'),6);
   assert.ok(await evaluate('document.querySelector("[data-area=players]").href.includes("lang=ar")'));
  });
 });
}
test('CSU16 · escudo → equipos, cambio de muestra, comparación y acceso táctico',{skip:!chrome,timeout:75000},async()=>{
 await withPage('presentacion-csu14.html',async({wait,evaluate,send})=>{
  await wait('document.querySelector(".fa-clubs [data-club-id=\\"504\\"]")?.href');
  await evaluate('document.querySelector(".fa-clubs [data-club-id=\\"504\\"]").focus()');
  await send('Input.dispatchKeyEvent',{type:'keyDown',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await send('Input.dispatchKeyEvent',{type:'keyUp',key:'Enter',code:'Enter',windowsVirtualKeyCode:13});
  await wait('document.querySelector(".fa-team")?.dataset.team==="504"');
  const change=async(id,value)=>evaluate('(()=>{const s=document.getElementById('+JSON.stringify(id)+');s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');
  await change('fa-scope','3');await change('currentClub','Odisha FC');
  await wait('document.querySelector(".fa-team").dataset.team==="1499"');
  assert.equal(await evaluate('document.querySelectorAll(".fa-game").length'),3);
  assert.match(await evaluate('document.querySelector(".fa-team .fa-subnav a").href'),/Odisha/);
  await change('currentClub','FC GOA');await change('fa-scope','all');
  await wait('document.querySelectorAll(".fa-game").length>=10');
  await fs.mkdir('warehouse-qa',{recursive:true});
  for(const view of ['summary','compare']){
   await evaluate('document.querySelector("[data-view='+view+']").click()');
   if(view==='compare'){
    await change('fa-metric','ga');
    assert.equal(await evaluate('document.querySelectorAll(".fa-comparison .fa-card:first-child .fa-bar").length'),13);
   }
   for(const width of [1366,1024,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:768,mobile:width===390,deviceScaleFactor:1});
    await evaluate('document.querySelector("#actual").scrollIntoView({behavior:"instant"});new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(true))))');
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await fs.writeFile('warehouse-qa/csu16-team-'+view+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    assert.ok(await evaluate('document.querySelector(".fa-team").getBoundingClientRect().right<=innerWidth+1'));
   }
  }
 });
});

for(const [area,route,ready] of [
 ['players','directorio-jugadores.html?lang=es&squad=Odisha+FC&range=3','document.querySelector("#icp-club")?.value'],
 ['scouting','scouting.html','document.querySelector("#icp-club")?.options.length>1'],
 ['library','videoteca-abp.html?source=local&team=Odisha+FC&scope=last3','document.querySelector("#team")?.value==="Odisha FC"'],
 ['analytics','analitica-avanzada.html?clubId=1499&range=3','document.querySelector("#fa-club")?.value==="OFC"']
]){
 test('CSU16 · cabecera compartida y navegación sin perder filtros · '+area,{skip:!chrome,timeout:60000},async()=>{
  await withPage(route,async({evaluate,send,wait})=>{
   await wait('document.querySelectorAll(".fa-workspace [data-area]").length===6 && '+ready);
   assert.equal(await evaluate('document.querySelector(".fa-tabs [aria-current]").dataset.area'),area);
   const link=async k=>new URL(await evaluate('document.querySelector("[data-area='+k+']").href')).searchParams;
   if(area==='scouting'){
    assert.equal(await evaluate('document.querySelector("#icp-club").value'),'');
    assert.equal((await link('teams')).get('team'),null);
   }else{
    assert.equal((await link('teams')).get('team'),'Odisha FC');
    assert.equal((await link('teams')).get('range'),'3');
   }
   assert.equal((await link('library')).get('source'),'local');
   if(area==='library'){
    assert.match(await evaluate('document.querySelector("#kindSource").textContent'),/Cortes locales/);
    assert.match(await evaluate('document.querySelector("#showReferences").textContent'),/YouTube .[1-9]\d*.*anuncios/);
   }
   if(area==='library')assert.equal(await evaluate('document.querySelectorAll("iframe,script[src*=youtube]").length'),0);
   await fs.mkdir('warehouse-qa',{recursive:true});
   for(const width of [1366,1024,390]){
    await send('Emulation.setDeviceMetricsOverride',{width,height:width===390?844:768,mobile:width===390,deviceScaleFactor:1});
    await evaluate('new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(true))))');
    if(area==='players'||area==='scouting')assert.ok(await evaluate('document.querySelector(".icp-controls").getBoundingClientRect().top < innerHeight'));
    const shot=await send('Page.captureScreenshot',{format:'png'});
    await fs.writeFile('warehouse-qa/csu16-nav-'+area+'-'+width+'.png',Buffer.from(shot.data,'base64'));
    assert.ok(await evaluate('[...document.querySelectorAll(".fa-workspace [data-area],.fa-identity>*")].every(el=>el.getBoundingClientRect().right<=innerWidth+1&&el.getBoundingClientRect().left>=-1)'),String(width));
   }
   for(const lang of ['en','fr','de','ar']){
    await evaluate('(()=>{const s=document.querySelector("fa-language").shadowRoot.querySelector("select");s.value="'+lang+'";s.dispatchEvent(new Event("change"))})()');
    assert.equal((await link('teams')).get('lang'),lang);
    assert.equal(await evaluate('document.querySelectorAll(".fa-tabs [aria-current]").length'),1);
   }
   assert.equal(await evaluate('document.documentElement.dir'),'rtl');
   if(area==='analytics'){
    await evaluate('(()=>{const s=document.getElementById("fa-club");s.value="";s.dispatchEvent(new Event("change"))})()');
    assert.equal((await link('teams')).get('team'),null);
    assert.equal((await link('teams')).get('range'),null);
   }
  });
 });
}

test('CSU16 · siglas durante la carga, error de escudo e imagen disponible',{skip:!chrome,timeout:40000},async()=>{
 await withPage('presentacion-csu14.html',async({evaluate,wait})=>{
  await wait('document.querySelectorAll(".fa-clubs .fa-badge").length===13');
  const values=await evaluate(`(async()=>{
   const {clubCrest}=await import(new URL('./fa360/isl-crest.js?v=1',location.href).href);
   const original=document.createElement.bind(document);
   let image;
   try{
    document.createElement=(tag,...args)=>{
     if(tag==='img'){image=original(tag);Object.defineProperty(image,'src',{value:'',writable:true});return image}
     return original(tag,...args);
    };
    const c=clubCrest('Churchill Brothers SC'),before=c.textContent;
    image.dispatchEvent(new Event('error'));
    const d=clubCrest('Sporting Club Delhi'),fallback=d.textContent;
    Object.defineProperty(image,'naturalWidth',{value:50});
    image.dispatchEvent(new Event('load'));
    return [before,c.textContent,fallback,d.querySelector('img')===image];
   }finally{document.createElement=original}
  })()`);
  assert.deepEqual(values,['CB','CB','SD',true]);
 });
});
