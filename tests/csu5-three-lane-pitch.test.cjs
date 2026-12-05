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

test("Flechas visuales rellenas: central recta, exteriores curvas hacia el centro",()=>{
 const src=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-three-lane-pitch.js"),"utf8");
 const geometry=src.match(/const ADVANCE_ARROWS=\[([\s\S]*?)\];/);
 assert.ok(geometry,"deben existir las tres flechas con geometría independiente");
 assert.match(geometry[1],/lane:"Carril izquierdo",d:"M338 92 C/);
 assert.match(geometry[1],/lane:"Carril central",d:"M338 244 H/);
 assert.match(geometry[1],/lane:"Carril derecho",d:"M338 387 C/);
 assert.match(src,/fill:"#ffd46c",stroke:"#103a41"/);
 assert.doesNotMatch(src,/marker-end":"url\(#fa360-lane-head\)"/);
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.match(html,/flechas-curvas-rellenas-20261205/);
});
