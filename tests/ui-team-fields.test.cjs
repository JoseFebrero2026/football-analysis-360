const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
const fs=require('node:fs/promises');
test('CSU16 · seis campos integrados, cambio de club, filtros y ampliación',{skip:!chrome,timeout:80000},async()=>{
 await withPage('piloto-isl.html?team=FC+GOA&view=tactics#actual',async({wait,evaluate,send})=>{
  const ready=async id=>{try{await wait('window.qaError||document.querySelector(".fa-tactics[data-ready=true]")?.dataset.club==="'+id+'"');assert.equal(await evaluate('window.qaError||null'),null)}catch(error){throw Error(error.message+' · '+await evaluate('window.qaError||document.querySelector(".fa-tactics")?.innerText.slice(0,240)||document.body.innerText.slice(-230)'))}};
  const change=(selector,value)=>evaluate('(()=>{const s=document.querySelector('+JSON.stringify(selector)+');s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}))})()');
  await ready('496');
  await wait('document.querySelector(".fa-tactics [data-field=heat] svg")');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics .ft-card svg").length'),10);
  await evaluate('document.querySelector("[data-phase=break]").click()');
  assert.equal(await evaluate('document.querySelectorAll(".fr-list article[data-review=src]").length'),2);
  await change('.fr-tools select:first-child','against');
  await change('.fr-tools select:nth-child(2)','halt');
  assert.match(await evaluate('document.querySelector(".fr-list [data-review=src]").textContent'),/ZALAYA/);
  await change('.fr-tools select:nth-child(4)','yellow');
  assert.ok(await evaluate('document.querySelectorAll(".fr-list .fr-card").length>0'));
  await change('.fr-tools select:nth-child(4)','all');
  const eventKey=await evaluate('new URL(document.querySelector(".fr-list article:has(select) a[href*=revision-isl]").href).searchParams.get("event")');
  assert.ok(eventKey);
  const observationKey='fa360.isl.26-27.observation.'+eventKey,reviewKey='fa360.isl.26-27.review.'+eventKey;
  const put=(key,value)=>evaluate('(()=>{const k='+JSON.stringify(key)+',v='+JSON.stringify(value)+';localStorage.setItem(k,v);window.dispatchEvent(new StorageEvent("storage",{key:k,newValue:v}))})()');
  const select='.fr-list article:has(a[href*="event='+eventKey+'"]) select';
  const rowStatus='document.querySelector('+JSON.stringify(select)+')?.closest("article")?.dataset.review';
  const yesDisabled='document.querySelector('+JSON.stringify(select+' option[value=yes]')+')?.disabled';
  const noDisabled='document.querySelector('+JSON.stringify(select+' option[value=no]')+')?.disabled';
  for(const viewing of ['', 'ad', 'buffer', 'stills', 'partial']){
   await put(observationKey,JSON.stringify({viewing}));
   await put(reviewKey,'yes'); // Legacy verdict must not enter local counts.
   assert.equal(await evaluate(rowStatus),'pending');
   assert.equal(await evaluate(yesDisabled),true);
   assert.equal(await evaluate(noDisabled),true);
   for(const verdict of ['yes','no']){
    await change(select,verdict);
    assert.equal(await evaluate(rowStatus),'pending');
   }
  }
  await put(reviewKey,'pending');
  await put(observationKey,JSON.stringify({viewing:'full'}));
  assert.equal(await evaluate(yesDisabled),false);
  await change(select,'yes');
  assert.equal(await evaluate(rowStatus),'yes');
  // The other route reports interrupted playback. The tactics view immediately reopens the pending state.
  await put(observationKey,JSON.stringify({viewing:'buffer'}));
  assert.equal(await evaluate(rowStatus),'pending');
  await put(reviewKey,'pending');
  await fs.mkdir('warehouse-qa',{recursive:true});
  await evaluate('document.querySelector(".fr-list [data-review=src] button").click()');
  assert.equal(await evaluate('document.querySelectorAll(".fr-preview svg>circle").length'),2);
  assert.match(await evaluate('document.querySelector(".fr-list [data-review=src] a[href*=partidos-isl]").href'),/scope=194665.*view=full/);
  const ta=await evaluate('(()=>{const b=document.querySelector(".fp-panel").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
  const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:ta});
  await fs.writeFile('warehouse-qa/csu16-transitions.png',Buffer.from(snap.data,'base64'));
  await evaluate('document.querySelector(".fr-list [data-review=src] button").click()');
  await evaluate('document.querySelector("[data-phase=attack]").click()');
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
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),10);
  assert.equal(await evaluate('document.querySelectorAll("[data-field=stepPass] rect[data-zone]").length'),80);
  assert.equal(await evaluate('document.querySelectorAll("[data-field=stepLinks] g[data-shirt]").length'),11);
  assert.equal(await evaluate('document.querySelectorAll(".ft-card .ft-empty").length'),0);
  assert.equal(await evaluate('document.querySelectorAll(".fr-missing").length'),0);
  assert.equal(await evaluate('document.querySelectorAll("[data-field=passes] g[data-player]").length'),11);
  assert.equal(await evaluate('document.querySelector("[data-field=heat] .ft-count").textContent'),'1/1');
  await change('[data-field=stepLinks] select','6');
  assert.match(await evaluate('document.querySelector("[data-field=stepLinks] .ft-detail").textContent'),/Vallejo/);
  await change('[data-field=stepLinks] select','');
  const actions='[data-field=crossOrigins]';
  await change(actions+' .ft-body>select:nth-of-type(2)','shot');
  await change(actions+' .ft-body>select:nth-of-type(3)','186472');
  assert.ok(await evaluate('!!document.querySelector("[data-field=crossOrigins] path[data-action]")'));
  assert.equal(await evaluate('document.querySelectorAll("[data-field=crossOrigins] circle[data-action]").length'),0);
  await change(actions+' .ft-body>select:nth-of-type(3)','');
  await change(actions+' .ft-body>select:nth-of-type(2)','both');
  const ac=await evaluate('(()=>{const b=document.querySelector("[data-field=crossOrigins]").getBoundingClientRect();return {x:b.x+scrollX,y:b.y+scrollY,width:Math.ceil(b.width),height:Math.ceil(b.height),scale:1}})()');
  const actionsImg=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:ac});
  await fs.writeFile('warehouse-qa/csu16-actions.png',Buffer.from(actionsImg.data,'base64'));
  const phase=id=>evaluate('document.querySelector("[data-phase='+id+']").click()');
  await phase('defence');
  assert.equal(await evaluate('document.querySelector("[data-stat=faced] strong").textContent'),'21');
  await phase('break');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),10);
  assert.match(await evaluate('document.querySelector(".fr-list").textContent'),/CHIKI/);
  assert.equal(await evaluate('document.querySelector("[data-stat=shots] strong").textContent'),'1');
  await phase('set');
  assert.equal(await evaluate('document.querySelector("[data-stat=corners] strong").textContent'),'6');
  assert.equal(await evaluate('document.querySelector(".fp-players summary strong").textContent'),'4');
  await evaluate('document.querySelector(".fp-players summary").click()');
  assert.equal(await evaluate('document.querySelectorAll(".fp-players details[open] a").length'),4);
  await send('Emulation.setDeviceMetricsOverride',{width:1024,height:900,mobile:false,deviceScaleFactor:1});
  const area=await evaluate('(()=>{const b=document.querySelector(".fp-panel").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
  const img=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:area});
  await fs.writeFile('warehouse-qa/csu16-corners-1024.png',Buffer.from(img.data,'base64'));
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
  const latest=await evaluate('document.querySelector(".ft-picker").options[2].value');
  await change('.ft-picker',latest);await ready('496');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics svg").length'),7);
  assert.equal(await evaluate('new URL(location.href).searchParams.get("matchDate")'),'2026-12-13');
  assert.equal(await evaluate('document.querySelector("#fa-scope").value'),latest);
  assert.match(await evaluate('document.querySelector("[data-field=heat] .ft-body").textContent'),/780/);
  await send('Emulation.setDeviceMetricsOverride',{width:1366,height:900,mobile:false,deviceScaleFactor:1});
  const view=await evaluate('(()=>{const b=document.querySelector(".fa-tactics").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
  const saved=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:view});
  await fs.writeFile('warehouse-qa/csu16-recovered.png',Buffer.from(saved.data,'base64'));
  await change('#fa-scope','all');await ready('496');
  await change('#currentClub','Odisha FC');await ready('1499');
  await change('#fa-scope','1');await ready('1499');
  assert.equal(await evaluate('document.querySelectorAll(".fa-tactics .ft-card svg").length'),7);
  assert.equal(await evaluate('document.querySelectorAll("[data-field=passes] g[data-player]").length'),11);
  assert.match(await evaluate('document.querySelector("[data-field=heat] .ft-body").textContent'),/626/);
  const recovered=await evaluate('(()=>{const b=document.querySelector(".fa-tactics").getBoundingClientRect();return {x:0,y:b.top+scrollY,width:innerWidth,height:Math.ceil(b.height),scale:1}})()');
  const img26=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true,clip:recovered});
  await fs.writeFile('warehouse-qa/csu16-odisha-kerala.png',Buffer.from(img26.data,'base64'));
  await phase('break');
  assert.ok(await evaluate('document.querySelector(".fr-list [data-review=classified]").textContent.includes("Rahul")'));
 },'window.addEventListener("fa-tactics-error",e=>window.qaError=e.detail);const originalFetch=window.fetch;window.fetch=(u,...args)=>String(u).includes("warehouse/current/isl-2026-27")?Promise.resolve(new Response("",{status:503})):originalFetch(u,...args);');
});

test('CSU16 · vídeo local aislado, decisión compartida y desconexión al cambiar de partido',{skip:!chrome,timeout:65000},async()=>{
 await withPage('revision-isl.html?event=194653-4&lang=es',async({wait,evaluate,send})=>{
  await wait('document.querySelector("#event")?.value==="194653-4"');
  assert.equal(await evaluate('document.querySelectorAll("iframe,video[src]").length'),0);
  assert.match(await evaluate('document.querySelector("#cue").textContent'),/0:21:50/);
  assert.match(await evaluate('document.querySelector("#timeline").textContent'),/BHUTIA/);
  await send('Emulation.setDeviceMetricsOverride',{width:1152,height:850,deviceScaleFactor:1,mobile:false});
  await fs.mkdir('warehouse-qa',{recursive:true});
  const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await fs.writeFile('warehouse-qa/csu16-review.png',Buffer.from(snap.data,'base64'));
  // Synthetic 32px VP8 fixture, 900s. Too short to seek to this broadcast cue.
  const sample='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';
  await evaluate(`(()=>{
   const data=new DataTransfer(),input=document.querySelector('#file');
   data.items.add(new File([Uint8Array.from(atob("${sample}"),x=>x.charCodeAt(0))],"demo.webm",{type:"video/webm"}));
   input.files=data.files;input.dispatchEvent(new Event('change'));
  })()`);
  await wait('document.querySelector("video").duration===900');
  assert.ok(await evaluate('document.querySelector("video").src.startsWith("blob:")'));
  await evaluate('document.querySelector("#same").click();document.querySelector("#start").click()');
  assert.equal(await evaluate('document.querySelector("#seek").disabled'),true);
  assert.match(await evaluate('document.querySelector("#notice").textContent'),/0:00:30/);
  await evaluate('document.querySelector("video").currentTime=12');
  await wait('!document.querySelector("video").seeking');
  await evaluate('document.querySelector("#stop").click()');
  assert.match(await evaluate('document.querySelector("#notice").textContent'),/0:00:12/);
  // This synthetic file only covers the full window if its origin is correct.
  await evaluate('document.querySelector("#aligned").click()');
  assert.ok(await evaluate('document.querySelector("#same").disabled && document.querySelector("#localJump").disabled'));
  const origin=val=>evaluate('document.querySelector("#offset").value="'+val+'";document.querySelector("#offset").dispatchEvent(new Event("input"))');
  await origin('0:20:60');
  assert.equal(await evaluate('document.querySelector("#offset").getAttribute("aria-invalid")'),'true');
  await origin('0:20:00');
  assert.match(await evaluate('document.querySelector("#localTimes").textContent'),/0:02:02.*0:02:30/);
  // Chromium requires a user gesture to start playback, as in the ABP player.
  await send("Runtime.evaluate",{expression:'document.querySelector("#localJump").click()',userGesture:true});
  await wait('document.querySelector("video").currentTime>=122 && !document.querySelector("video").paused');
  await evaluate('document.querySelector("video").currentTime=151');
  await wait('document.querySelector("video").currentTime===150 && document.querySelector("video").paused');
  assert.ok(await evaluate('document.querySelector("#review").value==="pending" && document.querySelector("#review option[value=yes]").disabled'));
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes("youtube.com")).length'),0);
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:840,deviceScaleFactor:1,mobile:true});
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  await send('Emulation.setDeviceMetricsOverride',{width:1152,height:850,deviceScaleFactor:1,mobile:false});
  await evaluate('document.querySelector("#viewing").value="full";document.querySelector("#viewing").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#review").value="no";document.querySelector("#review").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('localStorage.getItem("fa360.isl.26-27.review.194653-4")'),'no');
  await evaluate('document.querySelector("#forward").click()');
  assert.ok(await evaluate('document.querySelector("video").src.startsWith("blob:")&&document.querySelector("#play").disabled'));
  assert.ok(await evaluate('document.querySelector("#aligned").checked && document.querySelector("#offset").value==="0:20:00"'));
  await evaluate('document.querySelector("#game").selectedIndex=0;document.querySelector("#game").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('document.querySelectorAll("video[src],iframe").length'),0);
  assert.ok(await evaluate('!document.querySelector("#aligned").checked && document.querySelector("#offset").value==="0:00:00" && document.querySelector("#localPanel").hidden'));
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:840,deviceScaleFactor:1,mobile:true});
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 });
});

test('CSU16 · continuidad documentada, filtro por club y perspectiva sin duplicar la jugada',{skip:!chrome,timeout:60000},async()=>{
 await withPage('revision-isl.html?event=194689-119&lang=es',async({wait,evaluate,send})=>{
  const change=async(id,val)=>evaluate('(()=>{const s=document.getElementById('+JSON.stringify(id)+');s.value='+JSON.stringify(val)+';s.dispatchEvent(new Event("change"))})()');
  await wait('document.querySelector("#event")?.value==="194689-119"');
  assert.equal(await evaluate('document.querySelector("#review").hidden'),true);
  assert.match(await evaluate('document.querySelector("#progress").textContent'),/107 \/ 108/);
  assert.match(await evaluate('document.querySelector("#proof").textContent'),/Manvir Singh/);
  assert.equal(await evaluate('document.querySelectorAll("#pitch svg text").length'),2);
  assert.match(await evaluate('document.querySelector("#timeline").textContent'),/\+6 s/);
  await send('Emulation.setDeviceMetricsOverride',{width:1152,height:900,deviceScaleFactor:1,mobile:false});
  await fs.mkdir('warehouse-qa',{recursive:true});
  const snap=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await fs.writeFile('warehouse-qa/csu16-continuity.png',Buffer.from(snap.data,'base64'));
  await change('club','506');await change('phase','defend');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194689-119');
  await change('filter','cross');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194689-24');
  assert.equal(await evaluate('document.querySelector("#review").hidden'),false);
  await change('club','all');await change('filter','subs');await change('game','194689');
  assert.match(await evaluate('document.querySelector("#timeline").textContent'),/Sustitución/);
  assert.match(await evaluate('document.querySelector("#proof").textContent'),/Liston Colaço/);
  assert.match(await evaluate('document.querySelector("#filter option[value=recipient]").textContent'),/53/);
  assert.equal(await evaluate('document.querySelector("#observations").hidden'),false);
  assert.match(await evaluate('document.querySelector("#filter option[value=keeper]").textContent'),/· 7$/);
  await change('filter','keeper');await change('game','194679');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194679-52');
  assert.match(await evaluate('document.querySelector("#proof").textContent'),/rechace.*portero.*Bob Jackson/);
  assert.match(await evaluate('document.querySelector("#timeline").textContent'),/35:45.*Rahul KP.*35:49.*35:52/);
  assert.equal(await evaluate('document.querySelectorAll("#proof a").length'),2);
  const keepers=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await fs.writeFile('warehouse-qa/csu16-keepers.png',Buffer.from(keepers.data,'base64'));
  await change('control','duel');
  await change('game','194637');
  assert.equal(await evaluate('document.querySelector("#control").value'),'');
  await change('game','194679');
  assert.equal(await evaluate('document.querySelector("#control").value'),'duel');
  assert.match(await evaluate('document.querySelector("#progress").textContent'),/107 \/ 108/);
  const exported=await evaluate(`(async()=>{
   const make=URL.createObjectURL,click=HTMLAnchorElement.prototype.click;
   let file;
   try{
    URL.createObjectURL=b=>{file=b;return make.call(URL,b)};
    HTMLAnchorElement.prototype.click=()=>{};
    document.querySelector('#export').click();
    return JSON.parse(await file.text()).events.find(x=>x.id==='194679-52');
   }finally{URL.createObjectURL=make;HTMLAnchorElement.prototype.click=click}
  })()`);
  assert.deepEqual(exported.notes,{control:'duel'});
  assert.equal(exported.verdict,'pending');
  await change('control','');
  await change('filter','handball');
  assert.equal(await evaluate('document.querySelector("#game").options.length'),2);
  assert.match(await evaluate('document.querySelector("#proof").textContent'),/Mano según/);
  assert.match(await evaluate('document.querySelector("#question").textContent'),/defender el centro/);
  await change('filter','all');await change('game','194654');await change('event','194654-118');
  assert.match(await evaluate('document.querySelector("#proof").textContent'),/discrepan/);
  assert.equal(await evaluate('document.querySelectorAll("#proof a").length'),2);
  assert.equal(await evaluate('document.querySelectorAll("video[src],iframe").length'),0);
  await change('filter','anchor');await change('game','194651');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194651-38');
  assert.match(await evaluate('document.querySelector("#cue").textContent'),/33:36.*1:04:55.*34:53/);
  assert.equal(await evaluate('document.querySelector("#broadcast").href'),'https://www.youtube.com/watch?v=Ay1gYmJoFMk&t=3974s');
  await change('filter','stills');await change('game','194653');
  assert.match(await evaluate('document.querySelector("#preview").textContent'),/previas.*0:22:13.*banda/);
  assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
  await change('viewing','stills');await change('outcome','unclear');
  const vis=await send('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});
  await fs.writeFile('warehouse-qa/csu16-guide.png',Buffer.from(vis.data,'base64'));
  await change('filter','manual');await change('game','194638');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194638-5');
  assert.match(await evaluate('document.querySelector("#preview").textContent'),/previas.*0:34:43.*Dorsal 8/);
  assert.equal(await evaluate('document.querySelector("#reference").hidden'),true);
  await change('game','194640');
  assert.match(await evaluate('document.querySelector("#preview").textContent'),/oculta el reloj/);
  await change('game','194641');
  assert.equal(await evaluate('document.querySelector("#game").value'),'194641');
  assert.match(await evaluate('document.querySelector("#broadcast").href'),/DdsyDa5Tils&t=3952s$/);
  assert.equal(await evaluate('document.querySelector("#reference").hidden && !document.querySelector("#preview").hidden'),true);
  assert.equal(await evaluate('document.querySelectorAll("#marks button").length'),2);
  assert.match(await evaluate('document.querySelector("#marks bdi").textContent'),/1:05:52/);
  await evaluate('document.querySelector("#broadcast").addEventListener("click",e=>e.preventDefault(),{once:true});document.querySelector("#broadcast").click();document.querySelector("#marks button:last-child").click()');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194641-66');
  assert.ok(await evaluate('document.querySelector("#broadcast").hidden&&!document.querySelector("#reopen").hidden'));
  await evaluate('document.querySelector("#reopen").click()');
  assert.equal(await evaluate('document.querySelector("#broadcast").hidden'),false);
  for(const v of ['ad','buffer','partial','stills','']){
   await change('viewing',v);
   await evaluate('localStorage.setItem("fa360.isl.26-27.review.194641-66","yes"); window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.26-27.review.194641-66",newValue:"yes"}))');
   assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
   for(const verdict of ['yes','no']){
    await change('review',verdict);
    assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
    assert.ok(await evaluate('document.querySelector("#review option[value='+verdict+']").disabled'));
   }
   await change('viewing','full');
   // Previous verdict is not revived when the user marks the full sequence.
   assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
   await change('review','no');
   assert.equal(await evaluate('document.querySelector("#review").value'),'no');
   await change('viewing','partial');
   assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
  }
  await change('viewing','ad');
  await change('filter','interrupted');
  assert.equal(await evaluate('document.querySelector("#event").value'),'194641-66');
  await change('viewing','');
  assert.equal(await evaluate('document.querySelector("#viewing").value'),'');
  await change('filter','stills');await change('game','194653');
  assert.equal(await evaluate('document.querySelector("#viewing").value'),'stills');
  assert.equal(await evaluate('document.querySelector("#outcome").value'),'unclear');
  assert.match(await evaluate('document.querySelector("#progress").textContent'),/107 \/ 108/);
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:840,deviceScaleFactor:1,mobile:true});
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 });
});

test('CSU16 · alternativas manuales sin carga de terceros, sin arrastrar marcas ni decisiones',{skip:!chrome,timeout:45000},async()=>{
 await withPage('revision-isl.html?event=194640-50&lang=es',async({wait,evaluate,send})=>{
  await wait('!!document.querySelector("#editionLinks a[data-feed=other]")');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate('document.querySelector("#editionTitle").click()');
  assert.match(await evaluate('document.querySelector("#editionTime").textContent'),/37:04.*37:15/);
  assert.match(await evaluate('document.querySelector("#editionMarks").textContent'),/1:08:29.*1:09:04/);
  assert.match(await evaluate('document.querySelector("#editionLinks a[data-feed=other]").href'),/R6Rj00R4Mcs&t=4109s$/);
  assert.equal(await evaluate('document.querySelector("#editionLinks a[data-feed=hi]").href'),'https://www.youtube.com/watch?v=hmCOoTPLU8c');
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  await evaluate('(()=>{const a=document.querySelector("#editionLinks a[data-feed=hi]");a.addEventListener("click",e=>e.preventDefault());a.click()})()');
  assert.equal(await evaluate('document.querySelector("#review").value'),'pending');
  assert.equal(await evaluate('document.querySelector("#broadcast").hidden'),false);
  await evaluate('(()=>{const s=document.querySelector("#game");s.value="194641";s.dispatchEvent(new Event("change"))})()');
  assert.equal(await evaluate('document.querySelector("#editions").open'),false);
  assert.equal(await evaluate('document.querySelector("#editionMarks").hidden'),true);
  assert.match(await evaluate('document.querySelector("#editionLinks a[data-feed=preview]").href'),/DdsyDa5Tils&t=3949s$/);
  assert.equal(await evaluate('document.querySelectorAll("iframe,video[src]").length'),0);
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes("youtube.com")).length'),0);
 });
});

test('Revisión · mantiene fase, pendientes y jugada al regresar de una emisión',{skip:!chrome,timeout:65000},async()=>{
 await withPage('revision-isl.html?event=194651-34&club=496&phase=attack&filter=open&lang=es',async({wait,evaluate})=>{
  await wait('document.querySelector("#event")?.value==="194651-34"');
  assert.equal(await evaluate('document.querySelector("#filter").value'),"open");
  assert.equal(await evaluate('document.querySelector("#phase").value'),"attack");
  await evaluate('document.querySelector("#phase").value="defend";document.querySelector("#phase").onchange()');
  assert.equal(await evaluate('new URL(location.href).searchParams.get("phase")'),"defend");
  assert.equal(await evaluate('new URL(location.href).searchParams.get("event")'),await evaluate('document.querySelector("#event").value'));
 });
 await withPage('revision-isl.html?event=194653-4&filter=finish&lang=es',async({wait,evaluate})=>{
  await wait('document.querySelector("#event")?.value==="194653-4"');
  assert.equal(await evaluate('document.querySelector("#filter").value'),"all");
  assert.match(await evaluate('document.querySelector("#editionLinks a[data-feed=hi]").href'),/eyp-0lqcYeE&t=1313s$/);
  assert.match(await evaluate('document.querySelector("#editionMarks").textContent'),/0:21:53.*0:22:19/);
 });
});

test('Revisión · evita reabrir señales tras volver a la ficha y mantiene separadas las pistas en inglés',{skip:!chrome,timeout:60000},async()=>{
 await withPage('revision-isl.html?event=194685-36&club=496&lang=es',async({evaluate,wait,send})=>{
  await wait('document.querySelector("#event")?.value==="194685-36"');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:840,deviceScaleFactor:1,mobile:true});
  assert.match(await evaluate('document.querySelector("#narration").textContent'),/0:56:33.*0:56:56.*Ortiz/);
  assert.match(await evaluate('document.querySelector("#broadcast").href'),/qg-2RG0C8Ck&t=3393s$/);
  await evaluate('document.querySelector("#editionTitle").click()');
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  await evaluate('(()=>{for(const selector of ["#broadcast","#editionLinks a[data-feed=hi]"]){const a=document.querySelector(selector);a.addEventListener("click",e=>e.preventDefault(),{once:true});a.click()}})()');
  assert.ok(await evaluate('document.querySelector("#editionLinks a[data-feed=hi]").hidden'));
  await evaluate('window.beforeReload=true');
  await send('Page.reload',{});
  await wait('!window.beforeReload&&document.readyState==="complete"&&document.querySelector("#event")?.value==="194685-36"&&document.querySelector("#broadcast").hidden');
  assert.ok(await evaluate('document.querySelector("#editionLinks a[data-feed=hi]").hidden'));
  await evaluate('document.querySelector("#editionLinks a[data-feed=hi]+button").click()');
  assert.equal(await evaluate('document.querySelector("#editionLinks a[data-feed=hi]").hidden'),false);
  assert.ok(await evaluate('document.querySelector("#broadcast").hidden'));
  await evaluate('document.querySelector("#reopen").click()');
  assert.equal(await evaluate('document.querySelector("#broadcast").hidden'),false);
  await evaluate('document.querySelector("#event").value="194685-75";document.querySelector("#event").onchange()');
  assert.equal(await evaluate('document.querySelector("#narration").hidden'),true);
  assert.equal(await evaluate('document.querySelector("#review").value'),"pending");
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes("youtube.com")).length'),0);
 });
});

test('Revisión · ampliar la cola de una emisión no vuelve a abrirla ni cambia el club, la jugada o la fase',{skip:!chrome,timeout:60000},async()=>{
 await withPage('revision-isl.html?event=194638-5&filter=cross&lang=es',async({evaluate,wait,send})=>{
  await wait('document.querySelector("#event")?.value==="194638-5"');
  await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.querySelector("#matchQueue").hidden'),false);
  assert.match(await evaluate('document.querySelector("#matchQueue").textContent'),/· 5$/);
  assert.match(await evaluate('document.querySelector("#broadcast").href'),/r7fCiGAMU3w&t=2088s$/);
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  await evaluate('document.querySelector("#broadcast").addEventListener("click",e=>e.preventDefault(),{once:true});document.querySelector("#broadcast").click();document.querySelector("#matchQueue").click()');
  assert.equal(await evaluate('document.querySelector("#filter").value'),"open");
  assert.equal(await evaluate('document.querySelector("#event").value'),"194638-5");
  assert.ok(await evaluate('document.querySelector("#matchQueue").hidden'));
  assert.equal(await evaluate('document.querySelectorAll("#marks button").length'),5);
  await evaluate('document.querySelector("#marks button:nth-child(4)").click()');
  assert.equal(await evaluate('document.querySelector("#event").value'),"194638-92");
  assert.ok(await evaluate('document.querySelector("#broadcast").hidden'));
  assert.equal(await evaluate('document.querySelector("#review").value'),"pending");
  assert.equal(await evaluate('performance.getEntriesByType("resource").filter(e=>e.name.includes("youtube.com")).length'),0);
 });
 await withPage('revision-isl.html?club=1874&phase=attack&event=194638-5&filter=priority&lang=es',async({evaluate,wait})=>{
  await wait('document.querySelector("#event")?.value==="194638-5"');
  assert.equal(await evaluate('document.querySelector("#filter").value'),"priority");
  assert.equal(await evaluate('document.querySelector("#event").options.length'),2);
  await evaluate('document.querySelector("#matchQueue").click()');
  assert.deepEqual(await evaluate('["club","phase","filter","event"].map(x=>document.getElementById(x).value)'),["1874","attack","open","194638-5"]);
  assert.equal(await evaluate('document.querySelector("#event").options.length'),3);
 });
});
