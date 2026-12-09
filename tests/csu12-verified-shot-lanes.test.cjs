/* FOOTBALL ANALYSIS 360: remates por zonas no equivalen a progresiones. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const data=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-current-spatial-evidence-2026-12-07.json"),"utf8"));
const code=fs.readFileSync(path.join(root,"fa360/isl-current-rival-visuals.js"),"utf8");
const ctx={window:{document:{readyState:"loading",addEventListener(){}}}};
vm.runInNewContext(code,ctx);
const api=ctx.window.FA360CurrentRivalVisuals;
const sample=(name)=>api.shotLaneSummary(api.currentModel(data,name));
test("Odisha: 16 tiros geolocalizados del partido Mohun–Odisha repartidos 1/13/2",()=>{
 const profile=sample("Odisha FC");
 assert.equal(profile.total,16);
 assert.deepEqual(Array.from(profile.counts),[1,13,2]);
 assert.equal(api.currentModel(data,"Odisha FC").kind.progressions.available,false);
});
test("Mohun, Goa y Kerala: reparto calculado de coordenadas reales, sin interpolar",()=>{
 for(const [club,expected] of [
  ["Mohun Bagan Super Giant",[0,26,3]],
  ["FC Goa",[4,11,3]],
  ["Kerala Blasters FC",[1,9,2]]]){
  const profile=sample(club);
  assert.deepEqual(Array.from(profile.counts),expected);
  assert.equal(profile.total,expected.reduce((a,b)=>a+b,0));
 }
});
test("NorthEast carece de remates espacialmente acreditados: N/D, no un 0 inventado",()=>{
 assert.equal(api.shotLaneSummary(api.currentModel(data,"NorthEast United FC")),null);
 assert.equal(api.shotLaneSummary(null),null);
});
test("Se conservan jugador y minuto originales en los remates sin fabricar segundos",()=>{
 const model=api.currentModel(data,"Odisha FC");
 const source=data.matches[0].shots.find(s=>s.team_id===data.matches[0].away_id);
 const actual=model.shotsFor.find(x=>x.player===source.player_name&&x.minute===source.minute);
 assert.equal(actual?.minute,source.minute);
 assert.equal(actual?.player,source.player_name);
 assert.equal(actual?.addedMinutes,source.added_minutes);
});
test("El quinto campo distingue explícitamente zonas de remate de las progresiones",()=>{
 assert.match(code,/Zonas de remate · NO progresiones ofensivas/);
 assert.match(code,/\["Banda izquierda","Carril central","Banda derecha"\]/);
 assert.match(code,/No refleja trayectorias, progresiones por carril ni toda la temporada/);
 assert.match(code,/Solo ubicación transversal de remates · NO progresiones/);
 assert.match(code,/shot\.minute===null\?"Minuto N\/D"/);
});
