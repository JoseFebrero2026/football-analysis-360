/* Verificación offline de las reglas espaciales. Los datos de fixture son SINTÉTICOS DE PRUEBA, no se muestran en la plataforma. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-spatial-lab.js"),"utf8");
function boot(){
 const sandbox={window:{},document:{readyState:"loading",addEventListener(){}},Intl};
 const script=code.replace("global.FA360SpatialLab=Object.freeze({init,onTeamChange,updateCurrent});",
  "global.FA360SpatialLabInternal={shotPoints,shotZone,periodAllowed,matchPassNetwork,location,matchesForTeam};global.FA360SpatialLab=Object.freeze({init,onTeamChange,updateCurrent});");
 assert.notEqual(script,code,"instrumentación de laboratorio");
 vm.runInNewContext(script,sandbox,{filename:"fa360-spatial-lab.js"});
 return sandbox.window.FA360SpatialLabInternal;
}
test("No aceptar coordenadas inventadas, fuera de 120 x 80 ni valores faltantes",()=>{
 const l=boot().location;
 assert.equal(l(null),null);
 assert.equal(l([null,21]),null);
 assert.equal(l([-3,2]),null);
 assert.equal(l([121,70]),null);
 assert.equal(l([112,82]),null);
 assert.equal(l(["40",50]),null);
 assert.equal(l([75.4,29.3])[0],75.4);
});
test("Solo eventos Shot del ID de equipo, nunca tiros del rival",()=>{
 const points=boot().shotPoints([
  {id:"a",type:{name:"Shot"},team:{id:123},player:{name:"Uno"},minute:15,location:[105,40],shot:{statsbomb_xg:0.21,outcome:{name:"Saved"}}},
  {id:"b",type:{name:"Shot"},team:{id:456},player:{name:"Dos"},minute:55,location:[100,18],shot:{statsbomb_xg:0.12,outcome:{name:"Goal"}}},
  {id:"c",type:{name:"Pass"},team:{id:123},player:{name:"Uno"},location:[80,45]},
  {id:"d",type:{name:"Shot"},team:{id:123},player:{name:"Uno"},minute:63,location:null,shot:{outcome:{name:"Blocked"}}}
 ],123);
 assert.equal(points.length,2);
 assert.equal(points[0].player,"Uno");
 assert.equal(points[0].xg,0.21);
 assert.equal(points[1].loc,null);
});
test("No se confunden datos de temporada distinta ni se crean coordenadas por agregación",()=>{
 const api=boot();
 assert.equal(api.shotPoints([{type:{name:"Shot"},team:{id:1},shot:{statsbomb_xg:null}}],1)[0].xg,null);
});

test("Los filtros por periodos usan el identificador original del periodo StatsBomb",()=>{
 const api=boot();
 assert.equal(api.periodAllowed({period:1},"1"),true);
 assert.equal(api.periodAllowed({period:2},"1"),false);
 assert.equal(api.periodAllowed({period:3},"extra"),true);
 assert.equal(api.periodAllowed({period:4},"extra"),true);
 assert.equal(api.periodAllowed({period:2},"extra"),false);
 assert.equal(api.periodAllowed({period:2},"all"),true);
 const shots=[
 {type:{name:"Shot"},team:{id:5},period:1,location:[105,22]},
 {type:{name:"Shot"},team:{id:5},period:2,location:[112,45]},
 {type:{name:"Shot"},team:{id:7},period:2,location:[108,41]}
 ];
 assert.equal(api.shotPoints(shots,5,"1").length,1);
 assert.equal(api.shotPoints(shots,5,"2").length,1);
 assert.equal(api.shotPoints(shots,5,"all").length,2);
});
test("Las zonas de remate no se infieren cuando faltan coordenadas",()=>{
 const api=boot();
 assert.equal(api.shotZone({loc:null}),null);
 assert.equal(api.shotZone({loc:[118,42]}),"Área pequeña");
 assert.equal(api.shotZone({loc:[106,25]}),"Área grande");
 assert.equal(api.shotZone({loc:[82,40]}),"Fuera del área");
});
test("La red por partido cuenta solo pases completos, dirigidos, con posiciones reales",()=>{
 const api=boot();
 const events=[
  {type:{name:"Pass"},period:1,team:{id:7},player:{id:10,name:"A"},location:[40,30],pass:{recipient:{id:11,name:"B"}}},
  {type:{name:"Pass"},period:1,team:{id:7},player:{id:11,name:"B"},location:[70,35],pass:{recipient:{id:10,name:"A"}}},
  {type:{name:"Pass"},period:2,team:{id:7},player:{id:10,name:"A"},location:[45,32],pass:{recipient:{id:11,name:"B"}}},
  {type:{name:"Pass"},period:1,team:{id:7},player:{id:10,name:"A"},location:[42,30],pass:{recipient:{id:11,name:"B"},outcome:{name:"Incomplete"}}},
  {type:{name:"Pass"},period:1,team:{id:8},player:{id:20,name:"X"},location:[48,31],pass:{recipient:{id:21,name:"Y"}}}
 ];
 const first=api.matchPassNetwork(events,7,"1");
 assert.equal(first.links.length,2);
 assert.equal(first.links.reduce((n,x)=>n+x.passes,0),2);
 assert.equal(first.nodes.length,2);
 assert.equal(first.nodes.find(p=>p.name==="A").location[0],40);
 const whole=api.matchPassNetwork(events,7,"all");
 assert.equal(whole.links.reduce((n,x)=>n+x.passes,0),3);
 assert.equal(api.matchPassNetwork(events,7,"extra").links.length,0);
});
