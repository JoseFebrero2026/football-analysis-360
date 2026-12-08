import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp,readFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {resolveTargets,normalizeHeatmap,collect} from "../pipeline/isl-acquire-player-samples.mjs";
const clubs=[
 ["Churchill Brothers SC","Punjab FC"],
 ["Inter Kashi","Sporting Club Delhi FC"],
 ["Chennaiyin FC","East Bengal FC"],
 ["Bengaluru FC","Mumbai City FC"],
 ["NorthEast United FC","Punjab FC"]
];
const ids=["194648","194660","194661","194663","194672"];
const dates=["2026-10-25","2026-11-07","2026-11-07","2026-11-20","2026-11-30"];
const scores=[[2,3],[0,3],[5,3],[2,0],[3,0]];
const matches=clubs.map(([home,away],i)=>({
 id:"m_"+String(i+1).padStart(6,"0"),status:"finished",date:dates[i],season:"2026/2027",
 home_team:{id:"t_"+String(2*i+1).padStart(6,"0"),name:home},
 away_team:{id:"t_"+String(2*i+2).padStart(6,"0"),name:away},
 score_home:scores[i][0],score_away:scores[i][1]
}));
const calendar={league:{id:"l_1qpFVw",season:"2026/2027"},matches};
const queue={competition:"IND_1_super-league",season:"2026/27",
 priority_matches:ids.map((id,i)=>({
 id,date:dates[i],home:clubs[i][0].replace(" SC",""),away:clubs[i][1].replace("Sporting Club Delhi FC","Sporting Club Delhi"),verified_score:scores[i]
 }))};
const grid=m=>({
 grid:{length:16,width:12,frame:"acting_ltr"},
 teams:["home","away"].map((side,i)=>({
  side,team:i===0?m.home_team:m.away_team,
  players:Array.from({length:11},(_,j)=>({
   player:{id:"p_"+String(i*11+j+1).padStart(6,"0"),name:"Player "+side+j,shirt_number:j+1},
   cells:[[j%16,j%12,1]],actions:1
  }))
 }))
});
test("Resolve the five official fixtures using date + exact normalized teams, not the ISL numeric match ID",()=>{
 const mapping=resolveTargets(calendar,queue);
 assert.equal(mapping.length,5);
 assert.ok(mapping.every(m=>m.status==="mapped"));
 assert.deepEqual(mapping.map(m=>m.official_match_id),ids);
 assert.deepEqual(mapping.map(m=>m.pitchapi_match_id),matches.map(m=>m.id));
 assert.equal(mapping[0].home,"Churchill Brothers SC");
 assert.equal(mapping[1].away,"Sporting Club Delhi FC");
 assert.deepEqual(mapping[4].score,[3,0]);
 const wrongScore=structuredClone(calendar);
 wrongScore.matches[0].score_home=8;
 assert.equal(resolveTargets(wrongScore,queue)[0].status,"no_provider_match_mapping");
});
test("Reject ambiguity, missing fixtures and wrong season before requesting any player data",()=>{
 const extra=structuredClone(calendar);
 extra.matches.push({...matches[0],id:"m_999999"});
 assert.equal(resolveTargets(extra,queue)[0].status,"ambiguous_match_mapping");
 const noFixture=structuredClone(calendar);
 noFixture.matches=noFixture.matches.filter(m=>m.id!==matches[4].id);
 assert.equal(resolveTargets(noFixture,queue)[4].status,"no_provider_match_mapping");
 const wrong=structuredClone(calendar);wrong.league.season="2021/2022";
 assert.throws(()=>resolveTargets(wrong,queue),/temporada incompatible/);
});
test("Validate independent 16x12 player grids, ID integrity and sum of actions",()=>{
 const mapping=resolveTargets(calendar,queue)[0],doc=normalizeHeatmap(grid(matches[0]),mapping,"2026-12-08T10:00:00Z");
 assert.equal(doc.isl_match_id,"194648");
 assert.equal(doc.pitchapi_match_id,"m_000001");
 assert.equal(doc.coverage.players_with_grid,22);
 assert.equal(doc.coverage.documented_actions,22);
 assert.equal(doc.teams[0].players.length,11);
 assert.equal(doc.teams[1].players.length,11);
 const bad=grid(matches[0]);bad.teams[0].players[0].cells[0][0]=16;
 assert.throws(()=>normalizeHeatmap(bad,mapping,"2026-12-08T10:00:00Z"),/grid/);
 const dup=grid(matches[0]);dup.teams[1].players[0].player.id=dup.teams[0].players[0].player.id;
 assert.throws(()=>normalizeHeatmap(dup,mapping,"2026-12-08T10:00:00Z"),/grid/);
});
test("Import with mocked authenticated provider only, writing per-match samples and separate audit",async()=>{
 const dir=await mkdtemp(join(tmpdir(),"fa360-isl-"));
 try{
  const log=[];
  const mock=async p=>{
   log.push(p);
   if(p.startsWith("/leagues/"))return {status:"ok",data:calendar};
   const m=p.match(/\/matches\/(m_\d{6})\//);
   const item=matches.find(x=>x.id===m?.[1]);
   if(!item)throw Error("unexpected mock endpoint "+p);
   if(p.endsWith("/players"))return {status:"unavailable",http_status:404};
   if(p.includes("/heatmaps?"))return {status:"ok",data:grid(item)};
   throw Error("unhandled endpoint");
  };
  const manifest=await collect({targets:queue,api:mock,outDir:dir,clock:()=>"2026-12-08T10:00:00Z"});
  assert.equal(manifest.results.filter(x=>x.status==="verified_match_heatmaps").length,5);
  assert.equal(log.length,11);
  const saved=JSON.parse(await readFile(join(dir,"isl-player-action-heatmaps-194648.json"),"utf8"));
  assert.equal(saved.coverage.players_with_grid,22);
  assert.equal(saved.teams[0].pitchapi_team_id,"t_000001");
  const report=JSON.parse(await readFile(join(dir,"acquisition-report.json"),"utf8"));
  assert.equal(report.results.length,5);
  assert.equal(report.results.filter(x=>x.status==="verified_match_heatmaps").length,5);
  // 404 de estadísticas no se disfraza de dato disponible.
  assert.ok(report.results.every(x=>x.player_stats_file===null));
  // Identidades y recuentos se mantienen por partido, sin fabricar temporada.
  assert.equal(saved.season,"2026/27");
  assert.equal(saved.coverage.matches,1);
 }finally{await rm(dir,{recursive:true,force:true})}
});
