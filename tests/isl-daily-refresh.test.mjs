import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {buildCurrentSnapshot,validateCurrentSnapshot,validateSupplement,refreshISL,CLUBS,SOURCE_URL,RESULT_FILE,STATUS_FILE} from "../pipeline/refresh-isl-current.mjs";

const NOW="2026-12-10T09:00:00.000Z";
const HEADER="gw,date,time,home,away,ft_home,ft_away,home_shots,away_shots,home_target,away_target,source";
// Test-only fixtures exercise every known identity; these are not production data.
function baseRows(){return CLUBS.map((c,i)=>`1,2026-10-${String(i+1).padStart(2,"0")},15:00,${c[1]},${CLUBS[(i+1)%CLUBS.length][1]},1,0,,,,,test-fixture`)}
const csv=rows=>[HEADER,...rows,""].join("\n");
const BASE=csv(baseRows());
const mock=text=>async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>text});
const supplement=(home="Odisha FC",away="FC Goa",id="194679")=>({sourceMatchId:id,date:"2026-12-09",home,away,home_goals:3,away_goals:5,status:"FT",source_url:"https://www.indiansuperleague.com/matchcentre/"+id,verified_at:"2026-12-10T08:00:00.000Z"});

test("current results derive all 13 balances; empty metrics stay null and source date differs from check",()=>{
 const d=buildCurrentSnapshot(BASE,{now:NOW});
 assert.equal(d.teams.length,13);assert.equal(d.match_count,13);
 assert.equal(d.latest_result_date,"2026-10-13");assert.equal(d.checked_at,NOW);
 assert.equal(d.source_results_through,"2026-10-13");
 assert.ok(d.matches.every(m=>Object.values(m.stats).every(v=>v===null)));
 assert.ok(d.teams.every(t=>t.played===2&&t.wins===1&&t.losses===1&&t.points===3));
 assert.equal(d.teams.reduce((n,t)=>n+t.goals_for,0),d.teams.reduce((n,t)=>n+t.goals_against,0));
 assert.match(d.provenance.license,/non-commercial/);
 assert.equal(validateCurrentSnapshot(d),d);
});

test("explicit aliases preserve original labels and official club IDs",()=>{
 const d=buildCurrentSnapshot(BASE.replaceAll("FC Goa","FC GOA").replaceAll("Churchill Brothers SC","Churchill Brothers").replaceAll("Inter Kashi","Inter Kashi FC"),{now:NOW});
 assert.equal(d.teams.find(t=>t.isl_club_id==="496").team,"FC Goa");
 assert.ok(d.matches.some(m=>m.source_home==="FC GOA"&&m.home==="FC Goa"));
 assert.throws(()=>buildCurrentSnapshot(BASE.replaceAll("FC Goa","Unknown FC"),{now:NOW}),/club/);
});

test("invalid dates, future results, bad scores, duplicate and reversed fixtures are rejected",()=>{
 for(const bad of [BASE.replace("2026-10-01","2026-02-30"),BASE.replace("2026-10-01","2026-12-11"),BASE.replace(",1,0,",",-1,0,"),BASE.replace(",1,0,",",1.5,0,"),BASE.replace(",1,0,",",,0,")])assert.throws(()=>buildCurrentSnapshot(bad,{now:NOW}));
 assert.throws(()=>buildCurrentSnapshot(csv([...baseRows(),baseRows()[0]]),{now:NOW}),/duplicado/);
 const reverse=baseRows()[0].split(",");[reverse[3],reverse[4]]=[reverse[4],reverse[3]];
 assert.throws(()=>buildCurrentSnapshot(csv([...baseRows(),reverse.join(",")]),{now:NOW}),/duplicado|localía/);
 assert.throws(()=>buildCurrentSnapshot(csv(baseRows().slice(2)),{now:NOW}),/Cobertura/);
});

test("an inconsistent cached balance is never accepted",()=>{
 const d=buildCurrentSnapshot(BASE,{now:NOW});d.teams[0].points++;
 assert.throws(()=>validateCurrentSnapshot(d),/Balance/);
});

test("official supplement appends two documented matches and keeps separate provenance",()=>{
 const a=supplement(),b={...supplement("Mohun Bagan Super Giant","Bengaluru FC","194680"),home_goals:0,away_goals:1};
 const d=buildCurrentSnapshot(BASE,{now:NOW,supplementalMatches:[a,b]});
 assert.equal(d.match_count,15);assert.equal(d.latest_result_date,"2026-12-09");
 assert.equal(d.source_results_through,"2026-10-13");
 assert.equal(d.provenance.sources.length,3);
 assert.equal(d.matches.find(m=>m.sourceMatchId==="194679").source_url,a.source_url);
 assert.equal(d.matches.find(m=>m.sourceMatchId==="194679").stats.home_shots,null);
 assert.equal(d.teams.find(t=>t.team==="FC Goa").goals_for,6);
});

test("CSV catching up deduplicates aliases and preserves official reference",()=>{
 const a=supplement();
 const d=buildCurrentSnapshot(csv([...baseRows(),"9,2026-12-09,12:30,Odisha FC,FC GOA,3,5,,,,,espn"]),{now:NOW,supplementalMatches:[a]});
 assert.equal(d.match_count,14);
 const m=d.matches.find(m=>m.sourceMatchId==="194679");
 assert.deepEqual(m.source_urls,[SOURCE_URL,a.source_url]);assert.equal(m.away,"FC Goa");
});

test("supplement conflicts, wrong source, duplicate and unverified rows cannot publish",()=>{
 const a=supplement(),overlap=csv([...baseRows(),"9,2026-12-09,12:30,Odisha FC,FC GOA,3,4,,,,,espn"]);
 assert.throws(()=>buildCurrentSnapshot(overlap,{now:NOW,supplementalMatches:[a]}),/Conflicto/);
 for(const x of [{...a,source_url:"https://example.com"},{...a,status:"LIVE"},{...a,verified_at:null},{...a,date:"2026-12-06"},{...a,verified_at:"2026-12-08T08:00:00.000Z"}])assert.throws(()=>buildCurrentSnapshot(BASE,{now:NOW,supplementalMatches:[x]}));
 assert.throws(()=>buildCurrentSnapshot(BASE,{now:NOW,supplementalMatches:[a,a]}));
 const doc={schema:"fa360.isl-current-results-supplement-v1",competition:"IND_1_super-league",season:"2026/27",verified_at:a.verified_at,matches:[{...a,verified_at:undefined}]};
 assert.equal(validateSupplement(doc)[0].verified_at,a.verified_at);
 assert.throws(()=>validateSupplement({...doc,season:"2025/26"}));
});

test("previous matches cannot disappear, change date or be corrected silently",()=>{
 const previous=buildCurrentSnapshot(BASE,{now:NOW});
 assert.throws(()=>buildCurrentSnapshot(csv(baseRows().slice(0,-1)),{now:NOW,previous}),/Regresión/);
 assert.throws(()=>buildCurrentSnapshot(BASE.replace("2026-10-01","2026-10-21"),{now:NOW,previous}),/desaparecido|fecha/);
 assert.throws(()=>buildCurrentSnapshot(BASE.replace(",1,0,",",2,0,"),{now:NOW,previous}),/Corrección/);
 const withOfficial=buildCurrentSnapshot(BASE,{now:NOW,supplementalMatches:[supplement()]});
 assert.throws(()=>buildCurrentSnapshot(BASE,{now:NOW,previous:withOfficial}),/Regresión/);
});

test("failed HTTP, malformed response, regression and conflict preserve exact last good file; retry can advance",async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"fa360-isl-daily-"));
 try{
  const first=await refreshISL({output:dir,now:NOW,fetchImpl:mock(BASE),supplementalMatches:[]});
  assert.equal(first.status.status,"ok");
  const before=await fs.readFile(path.join(dir,RESULT_FILE),"utf8");
  const attempts=[async()=>{throw Error("Network failure")},mock("<html>bad</html>"),mock(csv(baseRows().slice(0,-1))),mock(BASE.replace(",1,0,",",2,0,"))];
  for(const fetchImpl of attempts){
   const r=await refreshISL({output:dir,now:"2026-12-10T10:00:00.000Z",fetchImpl,supplementalMatches:[]});
   assert.equal(r.status.status,"stale");assert.equal(r.status.last_success_at,NOW);
   assert.equal(await fs.readFile(path.join(dir,RESULT_FILE),"utf8"),before);
  }
  const advanced=await refreshISL({output:dir,now:"2026-12-10T11:00:00.000Z",fetchImpl:mock(BASE),supplementalMatches:[supplement()]});
  assert.equal(advanced.status.status,"ok");assert.equal(advanced.status.match_count,14);
  assert.equal(advanced.snapshot.latest_result_date,"2026-12-09");
  const next=await fs.readFile(path.join(dir,RESULT_FILE),"utf8");
  const conflict=await refreshISL({output:dir,now:"2026-12-10T12:00:00.000Z",fetchImpl:mock(csv([...baseRows(),"9,2026-12-09,12:30,Odisha FC,FC GOA,3,4,,,,,espn"])),supplementalMatches:[supplement()]});
  assert.equal(conflict.status.status,"stale");assert.equal(await fs.readFile(path.join(dir,RESULT_FILE),"utf8"),next);
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});

test("first failed download creates status only, no fake result package",async()=>{
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"fa360-isl-empty-"));
 try{
  const r=await refreshISL({output:dir,now:NOW,fetchImpl:async()=>({ok:false,status:503}),supplementalMatches:[]});
  assert.equal(r.status.status,"unavailable");assert.equal(r.status.last_success_at,null);
  await assert.rejects(fs.access(path.join(dir,RESULT_FILE)));
  assert.equal(JSON.parse(await fs.readFile(path.join(dir,STATUS_FILE),"utf8")).status,"unavailable");
 }finally{await fs.rm(dir,{recursive:true,force:true})}
});
