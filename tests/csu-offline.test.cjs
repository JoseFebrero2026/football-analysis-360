const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'csu-demo');

function makeElement() {
 return {value:'',innerHTML:'',textContent:'',disabled:false,dataset:{},files:[],events:{},addEventListener(type,fn){this.events[type]=fn},setAttribute(){}};
}
async function ready() { for (let i=0;i<30;i++) await Promise.resolve(); }
async function openOffline() {
 const html=fs.readFileSync(path.join(root,'FA360-DEMO-CSU4-AUTONOMA.html'),'utf8');
 const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
 assert.equal(scripts.length,2,'La versión autónoma debe tener el paquete de CSV y el motor de exploración');
 const win={addEventListener(){},print(){}};
 new Function('window','fetch',scripts[0])(win,undefined);
 assert.equal(typeof win.fetch,'function');
 const els=new Map();
 function el(id){if(!els.has(id))els.set(id,makeElement());return els.get(id);}
 const doc={getElementById:el,querySelectorAll:()=>[],createElement:()=>makeElement()};
 const body=scripts[1].replace('(()=>{"use strict";','return (()=>{"use strict";')
   .replace('selectLeague(state.league);\n})();',
    'return selectLeague(state.league).then(()=>({state,selectLeague,setMode,selectClub,playersForTeam,recentGraph,coverageHTML}));\n})();');
 const api=await new Function('document','fetch','window','history','location','localStorage',body)
   (doc,win.fetch,win,{replaceState(){}},{hash:''},{getItem(){return null},setItem(){}});
 await ready();
 return {api,el,html};
}
test('El archivo autónomo arranca LaLiga sin solicitar ficheros externos',async()=>{
 const {api,el}=await openOffline();
 assert.equal(api.state.league,'ESP_1_la-liga');
 assert.equal(api.state.rows.length,142);
 assert.equal(api.state.fixtures.length,238);
 assert.equal(api.state.team,'R. Racing Club');
 assert.match(el('content').innerHTML,/FICHA DE ENFRENTAMIENTO/);
});
test('Las siete competiciones y los gráficos funcionan sin conexión',async()=>{
 const {api,el}=await openOffline();
 const competitions=[
  ['ESP_1_la-liga',142],['ESP_2_segunda-division',173],
  ['ENG_1_premier-league',130],['GER_1_bundesliga',100],
  ['ITA_1_serie-a',131],['FRA_1_ligue-1',109],['IND_1_super-league',41]
 ];
 for(const [id,count] of competitions) {
  await api.selectLeague(id);await ready();
  assert.equal(api.state.rows.length,count,id);
  api.setMode('analytics');
  const html=el('content').innerHTML;
  assert.match(html,/Cobertura estadística/,id);
  assert.match(html,/class="form-chart"/,id);
  assert.doesNotMatch(html,/NaN|Infinity/,id);
 }
});
test('La versión autónoma incluye plantillas de Racing, Málaga y FC Goa',async()=>{
 const {api}=await openOffline();
 assert.equal(api.playersForTeam().filter(x=>x.kind==='official').length,24);
 api.selectClub('Málaga CF');await ready();
 assert.equal(api.playersForTeam().filter(x=>x.kind==='official').length,28);
 await api.selectLeague('IND_1_super-league');await ready();
 assert.equal(api.playersForTeam().filter(x=>x.kind==='official').length,28);
});
test('La vista offline no permite activar actualización remota',async()=>{
 const {html}=await openOffline();
 assert.match(html,/id="refresh" disabled/);
 assert.match(html,/Modo autónomo sin conexión/);
});
