/* CSU9: validación de la evidencia REAL, archivo ISL 2026/27.
 * No usa datos sintéticos ni permite presentar una sola muestra como temporada completa.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const json=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/verified/isl-current-spatial-evidence-2026-12-07.json"),"utf8"));
const code=fs.readFileSync(path.resolve(__dirname,"../fa360/isl-current-rival-visuals.js"),"utf8");
const ctx={window:{document:{readyState:"loading",addEventListener(){}}},console};
vm.runInNewContext(code,ctx);
const api=ctx.window.FA360CurrentRivalVisuals;
const match=json.matches[0];
test("Exportación original de 2026/27 corresponde a Mohun-Odisha 194658",()=>{
 assert.equal(json.season,"2026/27");
 assert.equal(json.schema,"fa360.isl.pitchapi-spatial-v2");
 assert.equal(match.id,"m_2yiD4P");
 assert.equal(match.isl_match_id,"194658");
 assert.equal(match.home,"Mohun Bagan Super Giant");
 assert.equal(match.away,"Odisha FC");
 assert.equal(match.date,"2026-11-05");
 assert.equal(json.matches.length,2);
 assert.equal(match.coverage.progressions,false);
 assert.equal(match.coverage.passes,false,"No dibujar posiciones de red de pase sin orientación contrastada");
 assert.equal(api.audit(json).ok,true);
});
test("Remates 29 contra 16, fuente 105x68 sin coordenadas fuera de rango",()=>{
 assert.equal(match.shots.length,45);
 assert.equal(match.shots.filter(x=>x.team_id===match.home_id).length,29);
 assert.equal(match.shots.filter(x=>x.team_id===match.away_id).length,16);
 for(const shot of match.shots){assert.equal(api.coords(shot),true);assert.ok(shot.id);assert.ok(shot.match_id)}
 const odisha=api.currentModel(json,"Odisha FC");
 const mohun=api.currentModel(json,"Mohun Bagan Super Giant");
 assert.equal(odisha.shotsFor.length,16);assert.equal(odisha.shotsAgainst.length,29);
 assert.equal(mohun.shotsFor.length,29);assert.equal(mohun.shotsAgainst.length,16);
});
test("Grillas de calor de 16 por 12 registran 762 y 620 acciones de los equipos correctos",()=>{
 for(const [id,expected] of [[match.home_id,762],[match.away_id,620]]){
  const grid=match.heatmaps[id];
  assert.equal(grid.frame,"acting_ltr");assert.equal(grid.cols,16);assert.equal(grid.rows,12);
  assert.equal(grid.actions,expected);
  assert.equal(grid.cells.reduce((sum,c)=>sum+c[2],0),expected);
 }
 const home=api.currentModel(json,match.home),away=api.currentModel(json,match.away);
 assert.equal(home.kind.actions.available,true);
 assert.equal(away.kind.actions.available,true);
 assert.equal(home.heat.reduce((a,b)=>a+b,0),762);
 assert.equal(away.heat.reduce((a,b)=>a+b,0),620);
});
test("Red de pase conserva conexiones reales pero nunca inventa sus posiciones o porcentajes por carriles",()=>{
 const network=match.passes_summary[match.away_id];
 assert.equal(network.window.kind,"first_substitution");
 assert.equal(network.window.until_seconds,3605);
 assert.equal(network.total_passes,176);
 assert.equal(network.edges_count,72);
 assert.ok(network.edges.every(x=>Number.isSafeInteger(x.count)&&x.count>0));
 assert.equal(api.currentModel(json,"Odisha FC").kind.passes.available,false);
 assert.equal(api.currentModel(json,"Odisha FC").kind.progressions.available,false);
 assert.equal(api.currentModel(json,"Mumbai City FC").kind.shots.available,false);
});

test("Goa–Kerala 194669 añade una segunda muestra actual sin sustituir el partido de Odisha",()=>{
 const add=json.matches.find(m=>m.isl_match_id==="194669");
 assert.equal(add.id,"m_2FQjQr");
 assert.equal(add.date,"2026-11-29");
 assert.equal(add.score.join("-"),"2-3");
 assert.equal(new Set(add.shots.map(s=>s.id)).size,30);
 assert.equal(json.team_catalog.length,4);
 assert.equal(api.audit(json).ok,true);
 for(const [club,id,forCount,againstCount,actions,pairs,passes,seconds] of [
  ["FC Goa",add.home_id,18,12,661,76,206,3796],
  ["Kerala Blasters FC",add.away_id,12,18,547,66,138,3686]
 ]){
  const view=api.currentModel(json,club);
  assert.equal(view.shotsFor.length,forCount);
  assert.equal(view.shotsAgainst.length,againstCount);
  assert.equal(view.heat.reduce((a,b)=>a+b,0),actions);
  const net=add.passes_summary[id];
  assert.equal(net.window.kind,"first_substitution");
  assert.equal(net.window.until_seconds,seconds);
  assert.equal(net.edges_count,pairs);
  assert.equal(net.edges.reduce((n,e)=>n+e.count,0),passes);
  assert.equal(view.kind.passes.available,false);
  assert.equal(view.kind.progressions.available,false);
 }
});

test("Las relaciones de pase no eluden temporada, competición, permiso ni validación de la ventana",()=>{
 assert.equal(api.passEvidence(json,"Odisha FC").length,1);
 assert.equal(api.passEvidence(json,"FC Goa").length,1);
 for(const mutate of [d=>{d.source.permission="unknown"},d=>{d.season="2021/22"},d=>{d.matches[0].competition="other"},d=>{d.matches[0].season="2021/22"},d=>{d.matches[0].passes_summary[d.matches[0].away_id].window.until_seconds=0},d=>{d.matches[0].passes_summary[d.matches[0].away_id].edges[0].count=-1}]){
  const invalid=structuredClone(json);mutate(invalid);assert.equal(api.passEvidence(invalid,"Odisha FC").length,0);
 }
 assert.equal(api.passEvidence(json,"Mumbai City FC").length,0);
});
