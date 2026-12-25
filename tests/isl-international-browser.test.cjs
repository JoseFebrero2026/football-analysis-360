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
