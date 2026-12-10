import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildAvailableMatchStudy,buildMatchStudy,filterMatchStudyEvents,scoreStateBeforeShot} from "../fa360/match-study-engine.js";

const read=name=>JSON.parse(readFileSync(new URL("../data/verified/"+name,import.meta.url),"utf8"));
const source=read("isl-current-spatial-evidence-2026-12-07.json");
const grids={"194669":read("isl-player-action-heatmaps-194669.json"),"194658":read("isl-player-action-heatmaps-194658.json")};
const fixture=(id="194658")=>[structuredClone(source),structuredClone(grids[id])];
const match=(s,id="194658")=>s.matches.find(m=>m.isl_match_id===id);
const build=(s,g,id="194658")=>buildAvailableMatchStudy(s,g,id);

test("the selectable engine reproduces the complete Goa reference without changing its observations",()=>{
 const generic=build(source,grids["194669"],"194669"),legacy=buildMatchStudy(source,grids["194669"]);
 assert.deepEqual(generic,legacy);
 assert.deepEqual(generic.coverage,{shots:30,totalPlayers:30,documentedActions:1208,linkedShots:30,unlinkedShots:0});
 assert.deepEqual(generic.capabilities,{periods:{available:true,reason:null},scoreContext:{available:true,reason:null},playerLinks:{available:true,linkedShots:30,totalShots:30,reason:null}});
 // The chronology can be available while an individual same-minute action is unresolved.
 assert.equal(generic.events.find(e=>e.id==="s_3kqtRE").scoreContext.status,"unresolved");
});

test("Mohun–Odisha retains all45shots and its30player grids with exact team totals",()=>{
 const result=build(source,grids["194658"]);
 assert.deepEqual(result.match,{id:"m_2yiD4P",islId:"194658",competition:"IND_1_super-league",season:"2026/27",date:"2026-11-05",home:"Mohun Bagan Super Giant",away:"Odisha FC",score:[3,2],sourceUrl:"https://www.indiansuperleague.com/matchcentre/194658"});
 assert.deepEqual(result.coverage,{shots:45,totalPlayers:30,documentedActions:1382,linkedShots:42,unlinkedShots:3});
 assert.deepEqual(result.teams.map(t=>[t.shots,t.goals,t.xg,t.actions,t.unlinkedShots]),[[29,3,3.39,762,3],[16,2,.91,620,0]]);
 assert.deepEqual(result.events.map(e=>e.id),match(source).shots.map(e=>e.id));
 assert.equal(result.teams.flatMap(t=>t.players).length,30);
 assert.equal(result.teams.flatMap(t=>t.players).reduce((n,p)=>n+p.actions,0),1382);
 assert.ok(result.limits.some(line=>line.includes("Mohun Bagan Super Giant–Odisha FC, 05/11/2026")));
 assert.ok(result.limits.every(line=>!line.includes("Goa")&&!line.includes("Kerala")));
});

test("missing periods stay unknown for every chronology and cannot create inferred first/second halves",()=>{
 const result=build(source,grids["194658"]);
 assert.equal(result.capabilities.periods.available,false);
 assert.equal(result.capabilities.scoreContext.available,false);
 assert.match(result.capabilities.periods.reason,/45 remates/);
 assert.ok(result.teams.every(team=>team.periods.length===0));
 for(const event of result.events){
  assert.equal(event.period,null);
  assert.deepEqual(event.scoreContext,{status:"unresolved",before:null,after:null,reason:result.capabilities.scoreContext.reason});
  assert.equal(scoreStateBeforeShot(event,result.teams[0].id,result.teams[1].id),"unknown");
 }
 assert.equal(filterMatchStudyEvents(result,{scoreState:"unknown"}).length,45);
 assert.equal(filterMatchStudyEvents(result,{scoreState:"level"}).length,0);
 assert.equal(filterMatchStudyEvents(result,{period:"FirstHalf"}).length,0);
 // Partial period coverage must not expose a plausible but incomplete half total.
 const [s,g]=fixture("194669");delete match(s,"194669").shots[0].period;
 const partial=build(s,g,"194669");
 assert.equal(partial.capabilities.periods.available,false);
 assert.ok(partial.teams.every(team=>team.periods.length===0));
 assert.ok(partial.events.every(event=>event.scoreContext.status==="unresolved"));
});

test("unlinked source IDs remain visible and are never merged with a same-name grid player",()=>{
 const result=build(source,grids["194658"]),unlinked=result.events.filter(e=>!e.playerLinked);
 assert.deepEqual(unlinked.map(e=>[e.id,e.playerId,e.playerName]),[
  ["s_00BEfo","p_0oKmxz","Samir Zeljković"],
  ["s_4WiIeg","p_0oKmxz","Samir Zeljković"],
  ["s_0QtCgV","p_0oKmxz","Samir Zeljković"]
 ]);
 const gridPlayer=result.teams[0].players.find(p=>p.id==="p_3iQ2ep");
 assert.equal(gridPlayer.name,unlinked[0].playerName);
 assert.equal(gridPlayer.shots,0);
 assert.equal(gridPlayer.shotStatsScope,"linked_source_ids");
 assert.equal(gridPlayer.shotLinkageComplete,false);
 assert.equal(gridPlayer.unlinkedTeamShots,3);
 assert.ok(result.teams[1].players.every(p=>p.shotLinkageComplete&&p.unlinkedTeamShots===0));
 assert.equal(result.teams.reduce((n,t)=>n+t.players.reduce((sum,p)=>sum+p.shots,0),0),42);
 assert.deepEqual(filterMatchStudyEvents(result,{playerId:"p_0oKmxz"}).map(e=>e.id),unlinked.map(e=>e.id));
 assert.match(result.capabilities.playerLinks.reason,/no se unen por nombre/);
 const [s,g]=fixture();delete match(s).shots.find(e=>e.id==="s_00BEfo").player_name;
 const unnamed=build(s,g).events.find(e=>e.id==="s_00BEfo");
 assert.equal(unnamed.playerName,"Jugador N/D");assert.equal(unnamed.playerLinked,false);
});

test("a third coherent match needs data only, with no case-specific identity/date/name branch",()=>{
 const [s,g]=fixture("194669"),m=match(s,"194669"),id="990001",providerId="m_ThirdStudy",url="https://www.indiansuperleague.com/matchcentre/"+id;
 Object.assign(m,{isl_match_id:id,id:providerId,date:"2026-11-28",source_url:url,home:"Club de prueba A",away:"Club de prueba B"});
 m.shots.forEach(shot=>{shot.match_id=providerId;});
 Object.assign(g,{isl_match_id:id,pitchapi_match_id:providerId,match_date:m.date,official_match_url:url});
 g.teams[0].name=m.home;g.teams[1].name=m.away;
 const result=build(s,g,id);
 assert.equal(result.match.islId,id);assert.equal(result.match.id,providerId);
 assert.equal(result.match.home,"Club de prueba A");assert.equal(result.match.date,"2026-11-28");
 assert.equal(result.coverage.shots,30);assert.equal(result.capabilities.periods.available,true);
 assert.ok(result.limits.every(line=>!line.includes("Goa")&&!line.includes("Kerala")));
 assert.throws(()=>buildMatchStudy(s,g,id));
});

test("available UTC export encodings are valid; impossible dates, offsets and missing zones fail",()=>{
 for(const value of ["2026-11-30T23:37:35.153+00:00","2026-11-30T23:37:35.153Z","2026-11-30T23:37:35Z","2026-11-30T23:37:35.1+00:00"]){
  const [s,g]=fixture();g.source.fetched_at=value;assert.equal(build(s,g).coverage.shots,45,value);
 }
 for(const value of ["2026-11-30T23:37:35.153+01:00","2026-11-30T23:37:35.153","2026-11-31T23:37:35.153Z","2026-11-30T24:00:00Z","2026-11-04T23:37:35.153Z","2026-12-08T23:37:35.153Z"]){
  const [s,g]=fixture();g.source.fetched_at=value;assert.throws(()=>build(s,g),undefined,value);
 }
});

test("missing evidence remains partial but a supplied invalid period, clock or ID fails",()=>{
 const mutations=[
  s=>{match(s).shots[0].period="ThirdHalf";},
  s=>{match(s).shots[0].period="";},
  s=>{match(s).shots[0].period="SecondHalf";},
  s=>{match(s).shots[0].minute=91;},
  s=>{match(s).shots[0].minute=null;},
  s=>{match(s).shots[0].added_minutes=2;},
  s=>{match(s).shots[0].player_id="";},
  s=>{match(s).shots[0].player_id=null;},
  s=>{match(s).shots[0].team_id=match(s).away_id;},
  s=>{match(s).shots.find(e=>e.id==="s_00BEfo").team_id=match(s).away_id;},
  s=>{match(s).shots[0].match_id="m_foreign";},
  s=>{match(s).shots[0].id="s_00BEfo";}
 ];
 for(const mutate of mutations){const [s,g]=fixture();mutate(s,g);assert.throws(()=>build(s,g));}
 for(const id of [null,194658,"","0194658","../194658","194658?x=1","999999"]){assert.throws(()=>build(source,grids["194658"],id));}
});

test("the partial route retains source, season, exact match, grid conservation and scoreboard gates",()=>{
 const mutations=[
  s=>{s.source.permission="pending";},
  s=>{s.source.permission_url="https://example.com";},
  s=>{s.snapshot_type="unchecked";},
  s=>{s.provider="Other";},
  s=>{s.season="2025/26";},
  s=>{s.league_id="l_other";},
  s=>{match(s).raw_source_type="unverified_download";},
  s=>{match(s).raw_export_date="2026-11-04T12:33:09.464Z";},
  s=>{match(s).source_url="https://www.indiansuperleague.com/matchcentre/194669";},
  s=>{match(s).score=[4,2];},
  s=>{s.matches.push(structuredClone(match(s)));},
  (s,g)=>{g.pitchapi_match_id="m_other";},
  (s,g)=>{g.isl_match_id="194669";},
  (s,g)=>{g.source.provider="Other";},
  (s,g)=>{g.source.verified_on_utc="2026-11-29";},
  (s,g)=>{g.teams[0].players[0].cells[0][2]++;},
  (s,g)=>{g.coverage.documented_actions++;},
  (s,g)=>{g.grid.frame="home_ltr";},
  (s,g)=>{g.teams[0].players[1].pitchapi_player_id=g.teams[0].players[0].pitchapi_player_id;},
  s=>{const cells=match(s).heatmaps[match(s).home_id].cells;cells[0][2]++;cells[1][2]--;}
 ];
 for(const mutate of mutations){const [s,g]=fixture();mutate(s,g);assert.throws(()=>build(s,g));}
});

test("missing xG on an unlinked shot affects its team total while valid counts and other teams survive",()=>{
 const [s,g]=fixture(),shot=match(s).shots.find(e=>e.id==="s_00BEfo");delete shot.xg;
 const result=build(s,g);
 assert.equal(result.events.find(e=>e.id===shot.id).xg,null);
 assert.equal(result.teams[0].xg,null);assert.equal(result.teams[0].xgPerShot,null);
 assert.equal(result.teams[0].situations.find(x=>x.id==="FastBreak").xg,null);
 assert.equal(result.teams[1].xg,.91);assert.equal(result.coverage.shots,45);
 for(const invalid of [-.01,1.01,NaN,"0.06"]){shot.xg=invalid;assert.throws(()=>build(s,g));}
});

test("generic study and capability edits cannot mutate source arrays, cells, scores or observations",()=>{
 const before=JSON.stringify([source,grids]),result=build(source,grids["194658"]);
 result.teams[0].players[0].cells[0][2]++;
 result.match.score[0]++;
 result.events[0].playerName="Changed";
 result.capabilities.playerLinks.linkedShots=0;
 result.coverage.documentedActions=0;
 result.events.pop();
 assert.equal(JSON.stringify([source,grids]),before);
});
