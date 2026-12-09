/* CSU12 - red de relaciones real en campo, posición proxy de acciones. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const spatial=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-current-spatial-evidence-2026-12-07.json"),"utf8"));
const samples=["194658","194669"].map(id=>JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-player-action-heatmaps-"+id+".json"),"utf8")));
const js=fs.readFileSync(path.join(root,"fa360/isl-pass-pitch-engine.js"),"utf8");
const ctx={window:{}};
vm.runInNewContext(js,ctx,{filename:"fa360/isl-pass-pitch-engine.js"});
const api=ctx.window.FA360PassPitch;
test("Las cuadrículas reales pasan la auditoría sin inventar acciones",()=>{
 for(const data of samples){
  assert.equal(api.validGrid(data),true);
  assert.equal(data.teams.reduce((n,t)=>n+t.team_actions,0),data.coverage.documented_actions);
 }
});
test("Cada red publicada tiene once jugadores identificados y enlaces del mismo encuentro",()=>{
 for(const sample of samples){
  const match=spatial.matches.find(m=>m.isl_match_id===sample.isl_match_id);
  for(const team of sample.teams){
   const network=api.build(sample,match,team.pitchapi_team_id);
   assert.ok(network,"Sin red: "+team.name);
   assert.equal(network.nodes.length,11,team.name);
   assert.ok(network.links.length>40,team.name);
   assert.ok(network.nodes.every(n=>n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100));
   assert.equal(network.links.reduce((s,e)=>s+e.count,0)+network.selfPassesOmitted,match.passes_summary[team.pitchapi_team_id].total_passes);
   assert.equal(network.passesInSource,match.passes_summary[team.pitchapi_team_id].total_passes);
   assert.equal(network.windowSeconds,match.passes_summary[team.pitchapi_team_id].window.until_seconds);
   assert.equal(network.actionsInMatch,team.team_actions);
  }
 }
});
test("No mezclar partidos, IDs de jugadores, competición ni coordenadas",()=>{
 const sample=samples[0],match=spatial.matches[0],team=sample.teams[1].pitchapi_team_id;
 assert.equal(api.build(sample,spatial.matches[1],team),null);
 assert.equal(api.build(sample,match,"fake-team"),null);
 let altered=structuredClone(sample);altered.season="2021/22";assert.equal(api.build(altered,match,team),null);
 altered=structuredClone(sample);altered.teams[1].players[0].cells[0][0]=16;assert.equal(api.build(altered,match,team),null);
 altered=structuredClone(match);altered.passes_summary[team].edges[0].from="unseen";
 assert.equal(api.build(sample,altered,team),null);
});
test("Centro ponderado por acciones no significa ubicación de pases ni posición GPS",()=>{
 const e=api.centroid({cells:[[0,0,1],[15,11,3]]});
 assert.equal(e.actions,4);
 assert.equal(e.x,((.5)*100/16+(15.5)*100/16*3)/4);
 assert.equal(e.y,((.5)*100/12+(11.5)*100/12*3)/4);
 assert.match(js,/NO posiciones reales de jugadores/);
 assert.match(js,/partido completo/);
 assert.match(js,/hasta primera sustitución/);
});
