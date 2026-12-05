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
  "global.FA360SpatialLabInternal={shotPoints,location,matchesForTeam};global.FA360SpatialLab=Object.freeze({init,onTeamChange,updateCurrent});");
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
