const test=require('node:test');
const assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
test('Minutos · deslinde de puestos en móvil, filtro y cambio de jugador',{skip:!chrome,timeout:60000},async()=>withPage('minutos-isl.html?pid=26765&mid=194656',async({send,evaluate,wait})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await wait('document.querySelector("#changes")?.textContent.includes("31:34")');
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
 const select=async(id,v)=>evaluate('document.getElementById("'+id+'").value="'+v+'";document.getElementById("'+id+'").dispatchEvent(new Event("change"))');
 await select('role','RB');
 assert.equal(await evaluate('document.querySelector("#stats div:nth-child(2) b").textContent'),'13');
 await select('club','NEUFC');await select('pid','154633');await select('mid','194672');
 assert.equal(await evaluate('document.querySelector("#stats div:nth-child(2) b").textContent'),'45');
 assert.equal(await evaluate('document.querySelectorAll("#games tbody tr").length'),1);
}));
test('Cuatro permutas con vídeo y márgenes pendientes en móvil',{skip:!chrome,timeout:60000},async()=>withPage('minutos-isl.html?status=review',async({send,evaluate,wait})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await wait('document.querySelectorAll("#changes article").length===4');
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
 assert.equal(await evaluate('document.querySelectorAll("#changes a[href*=youtube]").length'),12);
 const numbers='Array.from(document.querySelectorAll("#stats b"),e=>e.textContent).join(",")';
 assert.equal(await evaluate(numbers),'4,327,294,33');
 await evaluate('document.querySelector("#role").value="ND";document.querySelector("#role").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate(numbers),'3,33,0,33');
 assert.equal(await evaluate('document.querySelectorAll("#changes td .ok").length'),0);
}));
test('Goa y alertas nuevas en móvil · sin confundir los indicios con minutos documentados',{skip:!chrome,timeout:60000},async()=>withPage('minutos-isl.html?status=phase&club=FCG',async({send,evaluate,wait})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await wait('document.querySelectorAll("#changes .bins").length===7');
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
 assert.equal(await evaluate('document.querySelectorAll("#changes .bins>div").length'),42);
 await evaluate('document.querySelector("#club").value="";document.querySelector("#club").dispatchEvent(new Event("change"));document.querySelector("#status").value="signals";document.querySelector("#status").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#changes .bins").length'),11);
 assert.equal(await evaluate('document.querySelector("#stats div:nth-child(3) b").textContent'),'602');
 assert.equal(await evaluate('document.querySelectorAll("#changes article strong.pending").length'),3);
 await evaluate('document.querySelector("#status").value="unclear";document.querySelector("#status").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#changes article").length'),3);
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
}));
test('Centrales y pivotes · comparar sin añadir minutos de los compañeros',{skip:!chrome,timeout:60000},async()=>withPage('minutos-isl.html?status=swaps',async({send,evaluate,wait})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await wait('document.querySelectorAll(".pairpanel").length===3');
 assert.equal(await evaluate('document.querySelectorAll(".pairpanel .pairrow").length'),9);
 assert.equal(await evaluate('document.documentElement.scrollWidth<=innerWidth'),true);
 const stats='Array.from(document.querySelectorAll("#stats b"),e=>e.textContent.replaceAll(".","")).join(",")';
 assert.equal(await evaluate(stats),'3,270,256,14');
 await evaluate('document.querySelector("#status").value="conflict"; document.querySelector("#status").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate(stats),'3,96,0,96');
 assert.equal(await evaluate('document.querySelectorAll("#changes td .ok").length'),0);
}));
