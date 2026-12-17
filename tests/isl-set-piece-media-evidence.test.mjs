import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {buildDynamicRivalReport,rivalsAvailable} from "../fa360/isl-dynamic-rival-report-engine.js";
import {buildSetPieceAndMediaEvidence} from "../fa360/isl-set-piece-media-evidence.js";
const load=p=>JSON.parse(fs.readFileSync(new URL("../data/verified/"+p,import.meta.url),"utf8"));
const advanced=load("isl-advanced-spatial-2026-12-16.json"),totals=load("isl-club-totals-2026-12-15.json"),
 catalog=load("isl-player-map-catalog.json"),media=load("odisha-media-2026-12-06.json");
const make=(team,focusMatchId=null)=>buildDynamicRivalReport({advanced,totals,catalog,team,focusMatchId});
const summarize=(rows,key)=>rows.reduce((acc,r)=>acc+r[key],0);
test("ABP: cada remate de las cinco situaciones tiene ID, autor, minuto y vínculo con el acta de su partido",()=>{
 const types=["FromCorner","FreeKick","SetPiece","ThrowInSetPiece","Penalty"],counts={};
 for(const t of types)counts[t]=0;
 for(const club of rivalsAvailable(advanced)){
  const report=make(club.name),model=buildSetPieceAndMediaEvidence({advanced,report});
  assert.equal(model.matches,report.coverage.fixtures);
  assert.deepEqual(model.for.map(x=>x.id),types);
  assert.deepEqual(model.against.map(x=>x.id),types);
  for(const [side,records] of [["for",model.for],["against",model.against]]){
   for(const kind of records){
    assert.equal(kind.shots,kind.events.length);
    assert.equal(kind.goals,kind.events.filter(x=>x.goal).length);
    for(const ev of kind.events){
     assert.ok(ev.id&&ev.matchId&&ev.playerId&&ev.playerName&&ev.sourceUrl.includes("/matchcentre/"));
     const game=advanced.matches.find(x=>x.id===ev.matchId);
     assert.ok(game);
     assert.ok(game.shots.some(s=>s.id===ev.id&&s.playerId===ev.playerId&&s.situation===kind.id));
     assert.equal(side==="for",ev.teamId===club.id);
     counts[kind.id]+=1;
    }
   }
  }
  assert.equal(model.videos.length,0);
  assert.ok(model.limitations.some(x=>x.includes("REMATES")));
 }
 for(const type of types){
  assert.equal(counts[type],2*advanced.matches.flatMap(m=>m.shots).filter(s=>s.situation===type).length);
 }
 assert.equal(Object.values(counts).reduce((a,b)=>a+b,0),742);
});
test("Metadatos de cinco publicaciones de Odisha coinciden con actas; 2 descripciones con 2 remates inequívocos",()=>{
 const report=make("Odisha FC","194639"),model=buildSetPieceAndMediaEvidence({advanced,report,media});
 assert.equal(model.videos.length,5);
 assert.equal(model.descriptions.length,2);
 assert.ok(model.videos.every(x=>x.verification==="metadata-only"&&x.clipVerified===false&&x.playbackSeconds===null&&!x.url.includes("&t=")));
 assert.deepEqual(model.descriptions.map(x=>[x.matchId,x.sourceShotId,x.playerName,x.kind]),[
  ["194639","s_3yY9Pp","Thoiba Singh","attacking-corner-goal"],
  ["194647","s_2ZOYg0","Alaeddine Ajaraie","opponent-missed-penalty"]
 ]);
 assert.ok(model.descriptions.every(x=>x.clipVerified===false));
 assert.ok(model.selectedFor.find(x=>x.id==="FromCorner").events.some(x=>x.id==="s_3yY9Pp"));
});
test("Evidencia adulterada, minuto de vídeo inventado y otros clubes se rechazan",()=>{
 const report=make("Odisha FC","194639");
 for(const edit of [
  m=>{m.videos[0].matchId="194669"},
  m=>{m.videos[0].url+="&t=15"},
  m=>{m.videos[0].verifiedOn="2026-12-16"},
  m=>{m.describedEvents[0].minute=16},
  m=>{m.describedEvents[1].added=5}
 ]){
  const copy=structuredClone(media);edit(copy);
  assert.throws(()=>buildSetPieceAndMediaEvidence({advanced,report,media:copy}));
 }
 const goa=make("FC Goa","194669");
 const noVideo=buildSetPieceAndMediaEvidence({advanced,report:goa});
 assert.equal(noVideo.videos.length,0);
 assert.equal(noVideo.descriptions.length,0);
 assert.throws(()=>buildSetPieceAndMediaEvidence({advanced,report:goa,media}));
});