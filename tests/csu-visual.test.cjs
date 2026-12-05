/* FA360 Visor Visual — regression of real StatsBomb pitch and actual LaLiga layer. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..','csu-demo');
const src=f=>fs.readFileSync(path.join(root,f),'utf8');
const getWindow=()=>{
 const obj={};
 new Function('window',src('assets/posicional-isl-2021-22.js')+'\n'+src('assets/actual-laliga-lideres-2026-27.js')+'\n'+src('assets/advanced-laliga-2026-27.js'))(obj);
 return obj;
};
function boot(){
 const win=getWindow();win.print=()=>{};
 const els=new Map(),events={};const element=id=>{if(!els.has(id))els.set(id,{innerHTML:''});return els.get(id)};
 const doc={getElementById:element,addEventListener:(type,fn)=>events[type]=fn};
 new Function('window','document',src('assets/estudio-visual.js'))(win,doc);
 return {win,events,element};
}
test('Ocho partidos genuinos StatsBomb, cinco de cada equipo',()=>{
 const d=getWindow().__fa360SpatialRealData;
 assert.equal(d.matches.length,8);
 assert.equal(d.season,'2021/2022');
 assert.equal(d.source,'StatsBomb Open Data');
 for(const team of ['Goa','Mumbai City']){
  const t=d.teams[team];
  assert.equal(t.matches.length,5,team);
  assert.equal(t.progressionLanes.reduce((a,b)=>a+b,0),t.progressions,team);
  assert.ok(t.shots.length>40,'remates reales: '+team);
  assert.ok(t.players.length>=20,'jugadores: '+team);
  assert.ok(t.edges.length>=20,'pases documentados: '+team);
  assert.equal(t.heatmap.length,96,'celdas de calor reales');
 }
 const mum=d.teams['Mumbai City'];
 assert.deepEqual(mum.progressionLanes,[33,28,26,25,47]);
 assert.equal(mum.progressions,159);
});
test('El visor abre cuatro mapas reales, no pictogramas ni porcentajes inventados',()=>{
 const {element}=boot(),html=element('stage').innerHTML;
 assert.match(html,/MUMBAI CITY FC/);
 assert.match(html,/2021\/22/);
 assert.match(html,/Mapa espacial de intervenciones/);
 assert.match(html,/Diagrama REAL de pases/);
 assert.match(html,/Mapa real de finalizaciones/);
 assert.equal((html.match(/class="pitch"/g)||[]).length,4);
 assert.match(html,/29,6%/,'47 de 159 = 29,6% de progresiones');
 assert.match(html,/StatsBomb Open Data/);
});
test('La selección de jugador cambia el mapa espacial por datos del jugador',()=>{
 const {events,element}=boot();
 events.click({target:{closest:()=>({dataset:{player:'Lalengmawia Ralte'}})}});
 const html=element('stage').innerHTML;
 assert.match(html,/Futbolista: Lalengmawia Ralte/);
 assert.equal((html.match(/class="pitch"/g)||[]).length,4);
});
test('La temporada actual muestra líderes oficiales y se abstiene de dibujar redes falsas',()=>{
 const {events,element,win}=boot();
 events.click({target:{closest:()=>({dataset:{mode:'current'}})}});
 let html=element('stage').innerHTML;
 assert.match(html,/RC Deportivo/);
 assert.match(html,/Aubameyang/);
 assert.match(html,/Mario Soriano/);
 assert.match(html,/720/);
 assert.match(html,/vs2MdiqjJkM/);
 assert.match(html,/Sin coordenadas de eventos 2026\/27/);
 assert.doesNotMatch(html,/Diagrama REAL de pases/);
 events.change({target:{id:'teamChoice',value:'R. Racing Club'}});
 html=element('stage').innerHTML;
 assert.match(html,/Zabiri/);
 assert.match(html,/847/);
 assert.match(html,/Vicente/);
 assert.equal(win.__fa360CurrentPlayerLeaders.season,'2026/27');
});
test('Los archivos del modo autónomo están vinculados en la plataforma',()=>{
 const html=src('estudio-visual.html'),index=src('index.html'),centre=src('centro-mando.html');
 for(const file of ['assets/posicional-isl-2021-22.js','assets/actual-laliga-lideres-2026-27.js','assets/advanced-laliga-2026-27.js','assets/estudio-visual.js','assets/estudio-visual.css'])
  assert.ok(html.includes(file),file);
 assert.match(index,/estudio-visual\.html/);
 assert.match(centre,/estudio-visual\.html/);
});

test('Los veinte clubes de LaLiga permiten radiografía xG y remates sin fabricar líderes',()=>{
 const {element,events,win}=boot();
 events.click({target:{closest:()=>({dataset:{mode:'current'}})}});
 const html=element('stage').innerHTML;
 assert.equal((html.match(/<option value="/g)||[]).length,20);
 assert.match(html,/RADIOGRAFÍA ESTADÍSTICA/);
 assert.match(html,/15,90/);
 events.change({target:{id:'teamChoice',value:'FC Barcelona'}});
 const other=element('stage').innerHTML;
 assert.match(other,/FC Barcelona/);
 assert.match(other,/48,09/);
 assert.match(other,/JUGADORES IMPORTANTES/);
 assert.match(other,/Raphinha/);
 assert.match(other,/Pedri/);
 assert.match(other,/LaLiga · ficha del partido con líderes del club/);
 events.change({target:{id:'teamChoice',value:'Getafe CF'}});
 assert.match(element('stage').innerHTML,/Fichas individuales todavía no disponibles/);
 assert.doesNotMatch(other,/Diagrama REAL de pases/);
 assert.equal(win.__fa360AdvancedSnapshots['ESP_1_la-liga'].advanced.length,20);
});

test('Líderes individuales oficiales de ocho clubes y ausencias trazadas',()=>{
 const win=getWindow();
 assert.equal(Object.keys(win.__fa360CurrentPlayerLeaders.teams||{}).length,2);
 assert.equal(Object.keys(win.__fa360CurrentPlayerLeaders.officialLeaderExtras||{}).length,6);
 for(const [team,data] of Object.entries(win.__fa360CurrentPlayerLeaders.officialLeaderExtras)){
  assert.equal(data.goals.length,5,'máximos goleadores '+team);
  assert.equal(data.shots.length,5,'rematadores '+team);
  assert.equal(data.passes.length,5,'pasadores '+team);
  assert.ok(data.sourceUrl.startsWith('https://'),'origen oficial '+team);
 }
});
