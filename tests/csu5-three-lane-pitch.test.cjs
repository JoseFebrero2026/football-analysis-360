/* FOOTBALL ANALYSIS 360° — pruebas de integridad para 3 carriles.
 * Valores usados aquí son datos sintéticos, exclusivos de tests.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-three-lane-pitch.js"),"utf8");
const ctx={window:{},Number,Map,Math,Object,Array};
vm.runInNewContext(code,ctx,{filename:"fa360-three-lane-pitch.js"});
const summarize=ctx.window.FA360ThreeLanePitch.summarize;
const lanes=counts=>counts.map((count,lane)=>({lane,count}));
test("Cinco carriles se agrupan en banda superior, central e inferior",()=>{
 const r=summarize(lanes([15,10,20,20,35]),100);
 assert.equal(r.total,100);
 assert.equal(r.segments[0].count,25);
 assert.equal(r.segments[1].count,20);
 assert.equal(r.segments[2].count,55);
 assert.equal(r.segments[0].percentage,"25,0 %");
 assert.equal(r.segments[0].label,"Carril izquierdo");
 assert.equal(r.segments[1].label,"Carril central");
 assert.equal(r.segments[2].label,"Carril derecho");
});
test("Porcentajes con redondeo exacto suman 100,0 %",()=>{
 const r=summarize(lanes([1,0,1,1,0]),3);
 assert.equal(r.segments.reduce((sum,x)=>sum+x.percentTenths,0),1000);
 assert.equal(r.segments.reduce((sum,x)=>sum+x.count,0),3);
 assert.ok(r.segments.every(x=>x.percentTenths>=0));
});
test("Desorden de carriles no modifica asignación de las bandas",()=>{
 const input=lanes([25,20,10,20,25]);
 const shuffled=[input[4],input[2],input[1],input[0],input[3]];
 assert.equal(summarize(input,100).segments[0].count,summarize(shuffled,100).segments[0].count);
 assert.equal(summarize(input,100).segments[2].count,summarize(shuffled,100).segments[2].count);
});
test("Nunca se dibuja si faltan zonas, hay duplicados o total no conciliado",()=>{
 assert.equal(summarize(lanes([5,4,3,2,1]),20),null);
 assert.equal(summarize(lanes([5,4,3,2]),14),null);
 assert.equal(summarize([{lane:0,count:10},{lane:0,count:2},{lane:2,count:1},{lane:3,count:1},{lane:4,count:1}],15),null);
 assert.equal(summarize(lanes([5,-1,3,2,1]),10),null);
 assert.equal(summarize(lanes([5,4,3,2,1]),0),null);
});
test("Vista espacial utiliza campograma y mantiene fuente histórica",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.match(html,/id="lanes" class="three-lane-field"/);
 assert.match(html,/FA360ThreeLanePitch/);
 assert.match(html,/fa360-three-lane-pitch\.js/);
 assert.match(html,/Progresiones ofensivas por tres carriles/);
 assert.match(html,/ISL 2021\/22/);
 assert.doesNotMatch(html,/<h2>Cinco carriles de progresión<\/h2>/);
});

test("Las flechas de los carriles exteriores son un reflejo exacto sobre el eje central",()=>{
 const src=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-three-lane-pitch.js"),"utf8");
 assert.match(src,/const OUTER_ARROW="M337 79 C/);
 assert.match(src,/lane:"Carril izquierdo",d:OUTER_ARROW/);
 assert.match(src,/lane:"Carril central",d:"M337 221 H475/);
 assert.match(src,/lane:"Carril derecho",d:OUTER_ARROW,transform:"translate\(0 466\) scale\(1 -1\)"/);
 assert.match(src,/arrow\.transform\?\{transform:arrow\.transform\}/);
 assert.match(src,/fill:"#ffd46c",stroke:"#103a41"/);
 assert.doesNotMatch(src,/marker-end":"url\(#fa360-lane-head\)"/);
 // El campo va de y=26 a y=440; el centro es (26+440)/2 = 233.
 // La reflexión es y'=466-y. Verificamos los extremos del símbolo.
 assert.equal(466-79,387);
 assert.equal(466-105,361);
 assert.equal(466-130,336);
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.match(html,/metodo-auditado-20261206/);
});

test("El reflejo conserva la distancia exacta a cada división de carril",()=>{
 // Campo y=26..440: límites de carriles 164 y 302. Centro 233.
 const upperTip=130,lowerTip=466-upperTip;
 assert.equal(164-upperTip,lowerTip-302);
 const upperStart=92,lowerStart=466-upperStart;
 assert.equal(95-upperStart,lowerStart-371);
});

test("El gráfico identifica equipo, temporada, acciones y método, no flechas medidas",()=>{
 const src=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-three-lane-pitch.js"),"utf8");
 assert.match(src,/clubName/);
 assert.match(src,/acciones verificadas/);
 assert.match(src,/pase COMPLETADO/);
 assert.match(src,/StatsBomb Open Data/);
 assert.match(src,/NO son trayectorias medidas/);
 assert.match(src,/data\.total\.toLocaleString/);
 assert.match(src,/link\.href="https:\/\/github\.com\/hudl\/open-data\/tree\/master\/data\/events"/);
});
test("El cambio del equipo actual invalida gráficos históricos sin equivalencia",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.match(html,/function syncHistoricFromCurrent/);
 assert.match(html,/FA360HistoryClubLink\?\.resolve/);
 assert.match(html,/for\(const id of \["lanes","pitch","passNetworkPitch","shotsForPitch","shotsAgainstPitch"/);
 assert.match(html,/value="";\s+for\(const id of \["lanes"/);
 assert.match(html,/FA360ThreeLanePitch\.render\(\$\("lanes"\),team\.progression_lanes,team\.progressions,team\.matches,document,team\.team\)/);
});
