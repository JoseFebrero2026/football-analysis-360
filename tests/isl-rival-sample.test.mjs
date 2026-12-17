import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
import {buildDynamicRivalReport,rivalsAvailable} from "../fa360/isl-dynamic-rival-report-engine.js";
import {buildSetPieceAndMediaEvidence} from "../fa360/isl-set-piece-media-evidence.js";
const root=new URL("../",import.meta.url),read=p=>JSON.parse(fs.readFileSync(new URL(p.replace(/^\.\//,""),root),"utf8"));
const advanced=read("data/verified/isl-advanced-spatial-2026-12-16.json"),totals=read("data/verified/isl-club-totals-2026-12-15.json"),catalog=read("data/verified/isl-player-map-catalog.json");
const fixtures=team=>advanced.matches.filter(m=>[m.home.name,m.away.name].includes(team)).sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
test("Cada club usa exactamente los partidos disputados de su muestra y conserva rematadores, pases y ABP",()=>{
 for(const team of rivalsAvailable(advanced)){
  const all=fixtures(team.name);
  for(const sampleMode of ["all","last5","last3"]){
   const selected=all.slice(0,sampleMode==="all"?all.length:sampleMode==="last5"?5:3);
   const report=buildDynamicRivalReport({advanced,totals,catalog,team:team.name,sampleMode});
   assert.deepEqual(report.sample.matchIds,selected.map(m=>m.id));
   assert.equal(report.official.played,all.length);
   assert.equal(report.sample.shots.length,selected.flatMap(m=>m.shots).length);
   assert.equal(report.sample.events.shotsFor,selected.flatMap(m=>m.shots).filter(s=>s.teamId===team.id).length);
   const networks=selected.map(m=>m.networks.find(n=>n.teamId===team.id));
   assert.equal(report.sample.passing.totalPasses,networks.reduce((acc,n)=>acc+n.passCount,0));
   assert.equal(report.sample.passing.links.reduce((acc,e)=>acc+e.count,0),report.sample.passing.totalPasses);
   const nodes=report.sample.passing.nodes;
   for(const node of nodes){
    const occurrences=networks.flatMap(n=>n.nodes).filter(p=>p.id===node.id&&p.x!==null);
    const total=occurrences.reduce((n,p)=>n+(p.passes||1),0);
    assert.ok(Math.abs(node.x-occurrences.reduce((n,p)=>n+p.x*(p.passes||1),0)/total)<1e-8);
   }
   const abp=buildSetPieceAndMediaEvidence({advanced,report});
   for(const ev of [...abp.selectedFor,...abp.selectedAgainst].flatMap(k=>k.events))assert.ok(report.sample.matchIds.includes(ev.matchId));
  }
 }
});
test("FC Goa: las rejillas acumuladas suman exactamente acciones y celdas, sin mezclar rivales",()=>{
 const team="FC Goa",id="496";
 for(const sampleMode of ["all","last5","last3"]){
  const selected=fixtures(team).slice(0,sampleMode==="all"?Infinity:sampleMode==="last5"?5:3);
  const evidence=catalog.matches.filter(e=>selected.some(m=>m.id===e.id)).map(entry=>{
   const bytes=fs.readFileSync(new URL(entry.path.replace(/^\.\//,""),root));
   assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256);
   return {entry,document:JSON.parse(bytes.toString("utf8"))};
  });
  const result=buildDynamicRivalReport({advanced,totals,catalog,team,sampleMode,mapEvidence:evidence});
  const cells=Array(192).fill(0);let total=0;
  for(const {entry,document} of evidence){
   const teamData=document.teams.find(t=>t.pitchapi_team_id===entry.teams.find(t=>t.islClubId===id).id);
   total+=teamData.team_actions;
   for(const player of teamData.players)for(const [x,y,n] of player.cells)cells[y*16+x]+=n;
  }
  assert.equal(result.sample.heat.matchIds.length,evidence.length);
  assert.equal(result.sample.heat.actions,total);
  assert.deepEqual(result.sample.heat.cells,cells);
  assert.equal(cells.reduce((a,b)=>a+b,0),total);
 }
});

test("Los partidos nuevos sin evidencia espacial ocupan su plaza en últimas muestras y no aportan ceros",()=>{
 const results=read("tests/fixtures/isl-rival-results-2026-12-17.json");
 for(const team of ["Odisha FC","Sporting Club Delhi","Inter Kashi","Chennaiyin FC"]){
  const report=buildDynamicRivalReport({advanced,totals,catalog,team,sampleMode:"last3",results});
  assert.equal(report.sample.matchIds.length,3);
  assert.equal(report.sample.events.matchIds.length,2);
  assert.equal(report.sample.passing.matchIds.length,2);
  assert.equal(report.sample.matches[0].date,"2026-12-16");
  assert.equal(report.sample.matches[0].shotsFor,null);
  assert.equal(report.sample.matches[0].xgFor,null);
  assert.ok(report.sample.shots.every(s=>report.sample.events.matchIds.includes(s.matchId)));
  assert.equal(report.sample.resultCutoff,"2026-12-16");
 }
});

test("Último partido de liga · sin sustituir el último resultado por un partido con vídeo",()=>{
 const results=read("tests/fixtures/isl-rival-results-2026-12-17.json");
 for(const club of rivalsAvailable(advanced)){
  const team=club.name;
  const report=buildDynamicRivalReport({advanced,totals,catalog,team,sampleMode:"last1",results});
  assert.equal(report.sample.matchIds.length,1);
  const latest=results.matches.filter(m=>[m.home_id,m.away_id].includes(club.id)).map(m=>m.date).sort().at(-1);
  assert.equal(report.sample.date,latest);
  if(latest>advanced.cutoff){
   assert.equal(report.sample.events.shotsFor,null);
   assert.deepEqual(report.sample.shots,[]);
  }
 }
 assert.throws(()=>buildDynamicRivalReport({advanced,totals,catalog,team:"FC Goa",sampleMode:"last1",results:{...results,competition:"Durand Cup"}}));
});
