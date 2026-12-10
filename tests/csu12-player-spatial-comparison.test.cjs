/* CSU12 - Comparativa espacial individual: solo un mismo partido documentado. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const code=fs.readFileSync(path.join(root,"fa360/isl-player-action-heatmaps-view.js"),"utf8");
let api;
test.before(async()=>{
 const contract=await import("../fa360/isl-player-map-catalog.js");
 const ctx={window:{FA360PlayerMapCatalog:contract,document:{readyState:"loading",addEventListener(){}}}};
 vm.runInNewContext(code,ctx);
 api=ctx.window.FA360PlayerHeatmaps;
});
const get=id=>JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-player-action-heatmaps-"+id+".json"),"utf8"));
test("Las dos muestras verificadas tienen mapas individuales válidos",()=>{
 assert.equal(api.valid(get("194658")),true);
 assert.equal(api.valid(get("194669")),true);
});
test("Reparto de acciones individual: tres franjas suman 100 %, sin extrapolar",()=>{
 for(const id of ["194658","194669"]){
  const doc=get(id);
  for(const team of doc.teams)for(const player of team.players){
   const z=api.actionZones(player);
   assert.equal(z.total,player.actions);
   assert.equal(z.counts.reduce((a,b)=>a+b,0),player.actions);
   assert.ok(Math.abs(z.percent.reduce((a,b)=>a+b,0)-100)<1e-8);
   assert.ok(z.percent.every(p=>p>=0&&p<=100));
  }
 }
});
test("Sin acciones documentadas, no se divide por cero ni se atribuye porcentaje",()=>{
 const z=api.actionZones({cells:[]});
 assert.equal(z.total,0);
 assert.deepEqual(Array.from(z.percent),[0,0,0]);
});
test("La interfaz distingue un partido de una temporada completa o ranking",()=>{
 assert.match(code,/Mismo partido/);
 assert.match(code,/\["Banda izquierda","Carril central","Banda derecha"\]/);
 assert.match(code,/no constituyen ranking, valoración de rendimiento ni comparativa entre temporadas/);
 assert.match(code,/NO representa desplazamientos sin balón ni totales de temporada/);
 assert.match(code,/fa360PlayerHeatCompareSelect/);
});

test("Escala común conserva un mismo significado de intensidad por celda",()=>{
 const sample=get("194669"),players=sample.teams[0].players;
 const p=players.find(x=>x.name==="Chiki");
 const q=players.find(x=>x.name==="Muhammed Nemil Valiyattil");
 assert.ok(p&&q);
 const mp=api.maxCellCount(p),mq=api.maxCellCount(q);
 assert.ok(mp>0&&mq>0);
 const shared=Math.max(mp,mq);
 assert.ok(shared>=mp&&shared>=mq);
 assert.match(code,/paint\(player,"fa360PlayerHeatPitch",sharedMaximum\)/);
 assert.match(code,/paint\(opponent,"fa360PlayerHeatPitchB",sharedMaximum\)/);
 assert.match(code,/ESCALA COMÚN en ambos mapas/);
});
