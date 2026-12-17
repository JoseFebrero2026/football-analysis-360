import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {buildDynamicRivalReport,rivalsAvailable} from "../fa360/isl-dynamic-rival-report-engine.js";
const root=new URL("../",import.meta.url);
const read=p=>JSON.parse(fs.readFileSync(new URL(p.replace(/^\.\//,""),root),"utf8"));
const advanced=read("data/verified/isl-advanced-spatial-2026-12-16.json");
const totals=read("data/verified/isl-club-totals-2026-12-15.json");
const catalog=read("data/verified/isl-player-map-catalog.json");
const report=(team,focusMatchId=null)=>buildDynamicRivalReport({advanced,totals,catalog,team,focusMatchId});
test("13 informes diferentes comparten un solo contrato oficial y conservan la cobertura real",()=>{
 const clubs=rivalsAvailable(advanced);
 assert.equal(clubs.length,13);
 for(const club of clubs){
  const r=report(club.name),official=totals.clubs.find(c=>c.isl_club_id===club.id);
  assert.equal(r.name,club.name);assert.equal(r.team,club.id);
  assert.equal(r.coverage.fixtures,official.played);
  assert.equal(r.matches.length,official.played);
  assert.equal(r.coverage.shotMatches,official.played);
  assert.equal(r.coverage.passingMatches,official.played);
  assert.equal(r.official.gf,official.gf);assert.equal(r.official.ga,official.ga);
  assert.equal(r.matches.reduce((n,m)=>n+m.score[0],0),official.gf);
  assert.equal(r.matches.reduce((n,m)=>n+m.score[1],0),official.ga);
  assert.equal(r.coverage.onBallMapMatches,catalog.matches.filter(m=>m.teams.some(t=>t.islClubId===club.id)).length);
  assert.ok(r.sample.passing.nodes.length>=10);
  assert.ok(r.events.topShooters.length>0&&r.events.topShooters.length<=8);
  assert.ok(r.matches.every(m=>/^https:\/\/www\.indiansuperleague\.com\/matchcentre\/\d+$/.test(m.source)));
  assert.equal(r.coverage.videoEventsVerified,0);
 }
});
test("Los 53 encuentros conservan remates, autores, ID de partido y red de cada rival",()=>{
 for(const match of advanced.matches){
  for(const name of [match.home.name,match.away.name]){
   const r=report(name,match.id);
   assert.equal(r.sample.id,match.id);
   assert.equal(r.sample.shots.length,match.shots.length);
   for(const s of match.shots){
    const same=r.sample.shots.find(x=>x.id===s.id);
    assert.ok(same);assert.equal(same.playerName,s.playerName);
    assert.equal(same.playerId,s.playerId);assert.equal(same.x,s.x);assert.equal(same.y,s.y);
    assert.equal(same.side,s.teamId===r.team?"for":"against");
   }
   const network=match.networks.find(x=>x.teamId===r.team);
   assert.equal(r.sample.passing.totalPasses,network.passCount);
   assert.equal(r.sample.passing.windowSeconds,network.windowSeconds);
  }
 }
});
test("Mapa del club se carga solo si concilia SHA, IDs y acta; distribución por carriles respeta las celdas",()=>{
 const entry=catalog.matches.find(x=>x.id==="194669"),bytes=fs.readFileSync(new URL(entry.path.replace(/^\.\//,""),root));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256);
 const map=JSON.parse(bytes.toString("utf8"));
 const r=buildDynamicRivalReport({advanced,totals,catalog,team:"FC Goa",focusMatchId:entry.id,mapEntry:entry,mapDocument:map});
 assert.ok(r.sample.heat?.available);
 assert.equal(r.sample.heat.actions,map.teams.find(x=>x.name==="FC Goa").team_actions);
 const counts=[0,0,0],field=r.sample.heat.cells;
 for(let y=0;y<12;y++)for(let x=11;x<16;x++)counts[Math.floor(y/4)]+=field[y*16+x];
 assert.deepEqual(r.sample.heat.lanes.counts,counts);
 assert.equal(r.sample.heat.lanes.total,counts.reduce((a,b)=>a+b,0));
 assert.deepEqual(r.sample.heat.matchIds,[entry.id]);
 const wrong=catalog.matches.find(x=>x.id!=="194669");
 assert.throws(()=>buildDynamicRivalReport({advanced,totals,catalog,team:"FC Goa",focusMatchId:entry.id,mapEntry:wrong,mapDocument:map}));
 assert.throws(()=>buildDynamicRivalReport({advanced,totals,catalog,team:"FC Goa",focusMatchId:entry.id,mapEntry:entry,mapDocument:{...map,season:"2021/22"}}));
});
test("No atribuye otras temporadas, clubes, ni partidos inexistentes",()=>{
 for(const change of [
  input=>input.team="Real Madrid",
  input=>input.focusMatchId="9999999",
  input=>input.totals={...input.totals,results_cutoff:"2025-12-14"},
  input=>input.catalog={...input.catalog,season:"2021/22"},
  input=>input.totals={...input.totals,clubs:input.totals.clubs.slice(1)}
 ]){
  const input={advanced,totals,catalog,team:"FC Goa"};change(input);
  assert.throws(()=>buildDynamicRivalReport(input));
 }
});
test("Separación entre estadísticas de temporada y fuente del evento",()=>{
 const r=report("FC Goa");
 assert.equal(r.official.shots,totals.clubs.find(x=>x.name==="FC Goa").shots);
 assert.ok(r.events.shotsFor<=r.official.shots);
 assert.equal(r.official.played,r.coverage.fixtures);
 assert.ok(r.constraints.some(x=>x.includes("primera sustitución")));
 assert.ok(r.constraints.some(x=>x.includes("NO")||x.includes("no representan")));
});
