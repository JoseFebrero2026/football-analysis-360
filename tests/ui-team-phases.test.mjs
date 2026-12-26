import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fromReports,record,leagueOverview} from '../fa360/isl-summary.js';
import {selectedRows,compose,shotPoint,fullStudy,filterShots} from '../fa360/isl-team-tactics.js';
const get=file=>JSON.parse(readFileSync(new URL('../'+file,import.meta.url)));
const verified=name=>get('data/verified/isl-'+name+'.json');
const results=fromReports(verified('goal-events-2026-12-22'));
const teams=leagueOverview(results).teams;
const mapCatalog=verified('player-map-catalog'),studyCatalog=verified('match-study-catalog');
const advanced=verified('advanced-spatial-2026-12-16');
const docs=Object.fromEntries(mapCatalog.matches.map(m=>[m.id,get(m.path)]));
function study(t,scope='all'){
 const selection=selectedRows({results,team:t.id,games:record(t,scope).games,mapCatalog,studyCatalog});
 const mapEvidence=Object.fromEntries(selection.matches.filter(r=>r.mapId).map(r=>[r.mapId,docs[r.mapId]]));
 return compose({selection,mapEvidence,mapCatalog,studyCatalog,advanced});
}
import {validatePhases,attachPhases,comparison} from '../fa360/isl-phases.js';
const doc=verified('team-phases-2026-12-22'),ledger=validatePhases(doc);
const goa=teams.find(t=>t.id==='496');
const panel=(m,phase,key)=>comparison(m,phase).find(r=>r.key===key);
test('ISL · 62 actas, coberturas separadas, situaciones y dos correcciones de córner',()=>{
 let shots=0,classified=0,extras=0,located=0,corners=0,fast=0,set=0,networks=0;
 for(const t of teams){
  const m=attachPhases(study(t),ledger);
  assert.equal(m.phaseGames.length,t.played);
  assert.equal(m.shotsFor.matchIds.length,t.played);
  assert.equal(m.coverage.shotCount,t.played);
  assert.equal(new Set(m.shotsAgainst.matchIds).size,t.played);
  classified+=m.coverage.classifiedCount;
  networks+=m.passing.matchIds.length;
  const extra=m.shotsFor.events.filter(e=>e.isl);
  assert.ok(extra.every(e=>e.teamId===t.id&&e.xg===null));
  extras+=extra.length;located+=extra.filter(shotPoint).length;
  shots+=panel(m,'attack','shots').values[0]*t.played;
  corners+=panel(m,'set','corners').values[0]*t.played;
  fast+=filterShots(m.shotsFor,'break').length;
  set+=filterShots(m.shotsFor,'set').length;
  assert.equal(panel(m,'break','shots').n,m.coverage.classifiedCount);
  assert.equal(panel(m,'attack','xg').n,m.phaseGames.filter(g=>!g.sides.some(s=>s.penalties)).length);
 }
 assert.deepEqual([Math.round(shots),classified,networks,extras,located,Math.round(corners),fast,set],[1787,106,106,273,261,594,74,357]);
});
test('Goa · 22/12, los datos sin tipo de jugada no se convierten en ceros',()=>{
 const m=attachPhases(study(goa,'1'),ledger);
 assert.deepEqual(panel(m,'attack','shots').values,[16,21]);
 assert.deepEqual(panel(m,'defence','on').values,[5,7]);
 assert.deepEqual(panel(m,'attack','xg').values,[1.38,1.69]);
 assert.deepEqual(panel(m,'set','corners').values,[6,9]);
 assert.deepEqual(panel(m,'set','shots').values,[null,null]);
 assert.deepEqual(panel(m,'break','goals').values,[null,null]);
 assert.deepEqual([m.shotsFor,m.shotsAgainst].map(g=>filterShots(g,'target').length),[7,5]);
 assert.equal(m.shotsFor.xg,null);
 assert.equal(m.passing.available,false);
 assert.equal(shotPoint({x:60,y:null}),null);
});
test('ISL · rechaza eventos duplicados, equipos ajenos, marcador distinto y enlaces externos',()=>{
 for(const change of [f=>f.events.push(f.events[0]),f=>f.events[0][1]='999',f=>f.sides[0].gf++,f=>f.espn='https://example.org']){
  const data=structuredClone(doc);change(data.matches.at(-1));assert.throws(()=>validatePhases(data));
 }
 const m=study(goa,'1');m.covered[0].score=[0,0];
 assert.equal(attachPhases(m,ledger).phaseGames.length,0);
});
import {phasePlayers} from '../fa360/isl-phases.js';
test('ISL · lanzadores de córner y rematadores de contras por perspectiva y partido',()=>{
 let attempts=0,known=0,opponents=0,finishers=0;
 for(const t of teams){
  const m=attachPhases(study(t),ledger);
  const own=phasePlayers(m,'set',0),against=phasePlayers(m,'set',1);
  assert.ok(own.every(p=>p.team===t.id)&&against.every(p=>p.team!==t.id));
  attempts+=own.flatMap(p=>p.events).length;
  opponents+=against.flatMap(p=>p.events).length;
  known+=own.filter(p=>p.name).flatMap(p=>p.events).length;
  finishers+=phasePlayers(m,'break',0).flatMap(p=>p.events).length;
 }
 assert.deepEqual([attempts,known,opponents,finishers],[594,574,594,74]);
 const [player]=phasePlayers(attachPhases(study(goa,'1'),ledger),'set',0);
 assert.match(player.name,/Feuillassier/);assert.equal(player.events.length,4);
});
import {addRecovered,validateRecovered} from '../fa360/isl-recovered-grids.js';
import {documentedFixtures} from '../fa360/isl-team-tactics.js';
test('ISL · 53 cuadrículas colectivas, conservar puntos sin jugador y eliminar el duplicado de Odisha',()=>{
 const data=verified('recovered-grids-2026-12-25'),maps=validateRecovered(data);
 let teamsCovered=0,total=0,raw=0,missing=0;
 for(const t of teams){
  const m=study(t);
  addRecovered(m,maps,advanced);addRecovered(m,maps,advanced);
  assert.equal(m.coverage.heatCount,m.coverage.shotCount);
  assert.equal(m.heat.actions,m.heat.field.reduce((a,b)=>a+b,0));
  teamsCovered+=m.coverage.heatCount;total+=m.heat.actions;
  raw+=m.players.reduce((a,p)=>a+p.actions,0);missing+=m.covered.reduce((a,r)=>a+(r.unassigned||0),0);
 }
 assert.deepEqual([teamsCovered,total,missing,total-raw],[106,72083,348,348]);
 assert.equal(documentedFixtures({results,team:'496'},mapCatalog,advanced,maps)[0].date,'2026-12-13');
 const odisha=study(teams.find(t=>t.id==='1499'),'194641');addRecovered(odisha,maps,advanced);
 assert.equal(odisha.heat.actions,579);assert.equal(odisha.players.filter(p=>p.name==='Mahmoud Eid').length,1);
 const goaMatch=study(goa,'194651');addRecovered(goaMatch,maps,advanced);
 assert.equal(goaMatch.heat.actions,852);assert.equal(goaMatch.covered[0].unassigned,22);
 data.matches[0].sides[0].field[0]++;assert.throws(()=>validateRecovered(data));
});
test('ISL · la carga integrada conserva actas, mapas recuperados y secuencias en sus capas',async t=>{
 const {loadTactics}=await import('../fa360/isl-team-tactics.js');
 const old=globalThis.fetch;
 t.after(()=>{globalThis.fetch=old});
 globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)));
 const m=await loadTactics({results,team:goa.id,games:record(goa,'all').games});
 assert.equal(m.failed,false);
 assert.deepEqual([m.phaseGames.length,m.review.games.length,m.review.zones.length,m.review.networks.length,m.coverage.heatCount],[10,10,2,1,10]);
 assert.equal(m.review.reviews.filter(e=>e.source).length,2);
 const one=await loadTactics({results,team:goa.id,games:record(goa,'194685').games});
 assert.equal(one.heat.actions,780);assert.equal(one.review.zones.length,0);
});

test('ISL · dos remates de Irfan ya contados, sin inferir continuidad ni duplicar las medias',async()=>{
 const {reviewModel,validateReview,linkedBreak}=await import('../fa360/isl-transition-review.js');
 const fixtures=validateReview(verified('transition-review-2026-12-22'));
 let shots=0,linked=0,pending=0;
 for(const team of teams){
  const m=study(team);attachPhases(m,ledger);
  const before=comparison(m,'break');
  const review=reviewModel(m,fixtures);
  assert.deepEqual(comparison(m,'break'),before);
  for(const s of m.shotsFor.events.filter(s=>s.situation==='FastBreak')){
   assert.ok(review.replays.get(s.matchId));shots++;
  }
  for(const r of review.reviews){
   if(r.source)continue;
   if(!r.classified){pending++;continue}
   linked++;
   const f=fixtures.find(f=>f.id===r.match),s=r.classified;
   assert.equal(s.playerName,'Irfan Yadwad');
   assert.equal(linkedBreak(r.key,r,f,[s,s]),null);
   assert.equal(linkedBreak(r.key,r,f,[{...s,minute:s.minute+1}]),null);
   assert.equal(linkedBreak(r.key,r,f,[{...s,situation:'RegularPlay'}]),null);
  }
 }
 assert.deepEqual([shots,linked,pending],[74,4,222]);
});

test('ISL · 62 partidos con red, campo, acciones por jugador y auditoría de 111 jugadas',async t=>{
 const {loadTactics}=await import('../fa360/isl-team-tactics.js');
 const old=globalThis.fetch;
 t.after(()=>{globalThis.fetch=old});
 globalThis.fetch=async path=>new Response(readFileSync(new URL('../'+path,import.meta.url)));
 const counts={net:0,actions:0,passes:0,fb:0,classified:0,regular:0,other:0,fouls:0,cross:0,free:0,yellow:0};
 const evidence=new Set();
 for(const club of teams){
  const m=await loadTactics({results,team:club.id,games:record(club,'all').games});
  assert.equal(m.failed,false);
  for(const group of [m.passing,m.heat,m.shotsFor,m.shotsAgainst]){
   assert.equal(new Set(group.matchIds).size,club.played);
   assert.equal(group.matchIds.length,club.played);
  }
  assert.equal(m.documented.length,club.played);
  assert.ok(m.lanes.total>0&&m.players.length>0);
  assert.ok(filterShots(m.shotsFor,'target'));
  counts.net+=m.passing.perMatch.length;
  counts.passes+=m.passing.totalPasses;
  counts.actions+=m.heat.actions;
  counts.fb+=filterShots(m.shotsFor,'break').length;
  for(const r of m.review.reviews.filter(q=>q.attack&&!q.source)){
   assert.ok(r.next&&r.nextClub);
   assert.ok(!evidence.has(r.key));evidence.add(r.key);
   if(r.classified){counts.classified++;continue}
   if(r.regular){counts.regular++;continue}
   counts.other++;
   if(r.end[2]==='Foul')counts.fouls++;
   if(r.end[2]==='Cross')counts.cross++;
   if(r.next[2]==='Free Kick'){assert.equal(r.next[1],r.team);counts.free++}
   if(r.yellow!=null)counts.yellow++;
  }
 }
 assert.deepEqual(counts,{net:124,actions:84487,passes:21602,fb:85,classified:3,regular:2,other:108,fouls:102,cross:6,free:39,yellow:9});
 const delhi=teams.find(c=>c.id==='3234');
 const entire=await loadTactics({results,team:delhi.id,games:record(delhi,'194688').games});
 assert.equal(entire.passing.windows[0].seconds,null);
 assert.equal(entire.heat.actions,709);
 assert.equal(entire.players.reduce((sum,p)=>sum+p.actions,0),709);
});
