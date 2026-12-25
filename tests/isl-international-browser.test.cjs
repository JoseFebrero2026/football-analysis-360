const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
test('Cinco idiomas · la selección conserva las cifras, cambia el sentido y persiste', {skip:!chrome,timeout:60000},async()=>withPage('analitica-avanzada.html?lang=fr',async({wait,evaluate})=>{
 await wait('document.querySelector("#ranking tr")');
 for(const [lang,title] of Object.entries({es:'Analítica avanzada',en:'Advanced analytics',fr:'Analyses avancées',de:'Erweiterte Analyse',ar:'التحليلات المتقدمة'})){
  await evaluate('(()=>{const s=document.querySelector("fa-language").shadowRoot.querySelector("select");s.value="'+lang+'";s.dispatchEvent(new Event("change"))})()');
  await wait('document.querySelector("h1").textContent==="'+title+'"');
  assert.deepEqual(await evaluate('[document.documentElement.lang,document.documentElement.dir,localStorage.getItem("fa360.ui.language"),document.querySelectorAll("#ranking tr").length]'),[lang,lang==='ar'?'rtl':'ltr',lang,9]);
 }
}));
test('Dos partidos el mismo día · el borrador pertenece solo al encuentro escogido', {skip:!chrome,timeout:60000},async()=>withPage('partidos-isl.html?view=full&scope=194653&lang=ar',async({send,evaluate,wait})=>{
 await send('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await wait('document.querySelector("#list .request")&&document.documentElement.lang==="ar"');
 assert.equal(await evaluate('document.querySelectorAll("#list article").length'),1);
 await evaluate('document.querySelector("#list .request").click()');
 const text=await evaluate('document.querySelector("#requestText").value');
 assert.match(text,/Chennaiyin FC v Kerala Blasters FC/);
 assert.doesNotMatch(text,/16:20 to 17:40/);
 assert.doesNotMatch(text,/92:30/);
 assert.equal(await evaluate('document.querySelector("#requestText").dir'),"ltr");
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 await evaluate('document.querySelector("#clear").click()');
 assert.ok(await evaluate('document.querySelector("#requestBox").hidden&&!document.querySelector("#requestText").value'));
},'const D=Date;window.Date=class extends D{constructor(...args){super(...(args.length?args:["2026-12-25T12:00:00Z"]))}};'));
test('Mitades · la muestra cambia de periodo sin perder el filtro del club', {skip:!chrome,timeout:60000},async()=>withPage('minutos-isl.html?status=halves&club=FCG&lang=fr',async({evaluate,wait})=>{
 await wait('document.querySelector("#changes article")&&document.documentElement.lang==="fr"');
 for(const [btn,status]of [['h1Only','half1'],['h2Only','half2'],['hBoth','halves']]){
  await evaluate('document.getElementById("'+btn+'").click()');
  assert.deepEqual(await evaluate('[document.getElementById("club").value,document.getElementById("status").value,document.getElementById("halfInfo").hidden]'),['FCG',status,false]);
  assert.ok(await evaluate('document.querySelectorAll("#changes article").length>0'));
 }
}));
