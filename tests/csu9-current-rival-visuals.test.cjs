/* CSU9 · Casos sintéticos: JAMÁS publicar estos datos como registros reales. */
const test=require("node:test");
const assert=require("node:assert/strict");
const vm=require("node:vm");
const fs=require("node:fs");
const path=require("node:path");
const js=fs.readFileSync(path.resolve(__dirname,"../fa360/isl-current-rival-visuals.js"),"utf8");
const ctx={window:{document:{readyState:"loading",addEventListener(){}}},console};
vm.runInNewContext(js,ctx,{filename:"isl-current-rival-visuals.js"});
const api=ctx.window.FA360CurrentRivalVisuals;
function match(overrides={}){
 return {
  id:"m_prueba_1",date:"2026-12-01",home:"FC GOA",away:"Odisha FC",home_id:"h",away_id:"a",
  coverage:{shots:true,heatmaps:true,passes:true,progressions:false},
  heatmaps:{h:{cols:16,rows:12,frame:"acting_ltr",cells:[[15,11,7]]}},
  networks:{h:{frame:"acting_ltr",nodes:[{id:"p1",name:"Uno",x:20,y:10},{id:"p2",name:"Dos",x:60,y:70}],edges:[{from:"p1",to:"p2",count:5}]}},
  shots:[{team_id:"h",x:84,y:40,goal:true},{team_id:"a",x:90,y:30,goal:false}],
  ...overrides
 };
}
function doc(overrides={}){
 return {schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",
  season:"2026/27",provider:"PitchAPI",source:{url:"https://pitchapi.dev",permission:"verified",permission_url:"https://example.org/test-permission"},
  matches:[match()],...overrides};
}
test("No mezclar temporada anterior con 2026/27",()=>{
 assert.equal(api.audit(doc({season:"2021/22"})).ok,false);
 assert.equal(api.audit(doc({competition:"ESP_1_la-liga"})).ok,false);
 assert.equal(api.audit(doc({source:{url:"https://pitchapi.dev",permission:"unconfirmed"}})).ok,false);
});
test("Mapa de calor mantiene 16 por 12 celdas sin comprimir artificialmente",()=>{
 const r=api.currentModel(doc(),"FC GOA");
 assert.equal(r.heat.length,192);
 assert.equal(r.heat[11*16+15],7);
 assert.equal(r.heat.reduce((a,b)=>a+b,0),7);
});
test("Remates recibidos se orientan hacia la porteria propia y no se confunden con los hechos",()=>{
 const r=api.currentModel(doc(),"FC GOA");
 assert.equal(r.shotsFor.length,1);assert.equal(r.shotsAgainst.length,1);
 assert.equal(r.shotsFor[0].x,84);assert.equal(r.shotsFor[0].y,40);
 assert.equal(r.shotsAgainst[0].x,10);assert.equal(r.shotsAgainst[0].y,70);
});
test("La red de pases usa la capa del equipo y rechaza cobertura exclusivamente rival",()=>{
 const r=api.currentModel(doc(),"FC GOA");
 assert.equal(r.links.length,1);assert.equal(r.links[0].count,5);
 const notCovered=api.currentModel(doc(),"Odisha FC");
 assert.equal(notCovered.kind.passes.available,false);
});
test("Carriles sin eventos progresivos se declaran NO disponibles (no 0 %)",()=>{
 const r=api.currentModel(doc(),"FC GOA");
 assert.equal(r.kind.progressions.available,false);
 assert.equal(r.lanes.reduce((a,b)=>a+b,0),0);
});
test("No aceptar mapas de calor sin geometría del club seleccionado",()=>{
 const r=api.currentModel(doc({matches:[match({heatmaps:{a:{cells:[[1,1,3]]}}})]}),"FC GOA");
 assert.equal(r.kind.actions.available,false);
});

test("Una declaración heredada de permisos o una fila de otra temporada no habilitan datos",()=>{
 assert.equal(api.audit(doc({source:{url:"https://pitchapi.dev",permission:"redistribution_allowed_as_of_2026-11-29"}})).ok,false);
 assert.equal(api.currentModel(doc({matches:[match({season:"2021/22"})]}),"FC GOA").kind.shots.available,false);
});
