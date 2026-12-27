import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fromReports,leagueOverview,record} from '../fa360/isl-summary.js';
import {buildSpatialSelectionIndex,selectSpatialMatches,aggregateSpatialSelection} from '../fa360/multi-match-spatial-engine.js';
import {shotSet} from '../fa360/isl-shot-filter.js';
import {loadSpatialEvidence,loadTactics,fullStudy} from '../fa360/isl-team-tactics.js';
import {addRecovered,spatialFixture} from '../fa360/isl-recovered-grids.js';
import {enrichSpatialSelection} from '../fa360/isl-advanced-spatial-engine.js';
import {mapIdentityForAppearance} from '../fa360/isl-map-identities.js';

const file=path=>readFileSync(new URL('../'+path,import.meta.url));
const read=name=>JSON.parse(file('data/verified/isl-'+name+'.json'));
const mapCatalog=read('player-map-catalog'),studyCatalog=read('match-study-catalog');
const results=fromReports(read('goal-events-2026-12-22'));
const index=buildSpatialSelectionIndex({results,mapCatalog,studyCatalog});
const mapEvidence=Object.fromEntries(mapCatalog.matches.map(m=>[m.id,JSON.parse(file(m.path))]));
const sum=values=>values.reduce((n,x)=>n+x,0);

test('ISL · estudio completo y Equipos concilian todos los partidos y las 192 celdas',async t=>{
 t.mock.method(globalThis,'fetch',async path=>new Response(file(path)));
 const {advanced,recovered,complete}=await loadSpatialEvidence();
 assert.equal(complete,true);
 function study(team,mode='played'){
  const selection=selectSpatialMatches(index,{team,mode});
  const m=enrichSpatialSelection(aggregateSpatialSelection({selection,mapCatalog,studyCatalog,mapEvidence,groupReviewedPlayers:true}),advanced);
  addRecovered(m,recovered,advanced);
  return m;
 }
 const league=study(null);
 assert.deepEqual([league.coverage.heatCount,league.coverage.shotCount,league.shotsFor.events.length],[62,62,1791]);
 assert.deepEqual(new Set(league.heat.matchIds),new Set(results.matches.map(m=>m.id)));
 assert.equal(league.sources.filter(s=>s.family==='heat').length,62);
 assert.deepEqual(league.coverage.heatMissingKeys,[]);
 assert.equal(league.heat.actions,62538+21601+348);
 assert.equal(sum(league.players.map(p=>p.actions)),62538+21601);
 assert.equal(sum(league.heat.field),league.heat.actions);
 for(const p of league.players){
  assert.equal(p.actions,sum(p.field));
  assert.equal(new Set(p.matchIds).size,p.matchIds.length);
 }
 addRecovered(league,recovered,advanced);
 assert.equal(league.heat.actions,84487);
 assert.equal(shotSet(league.shotsFor.events,true).rows.length,599);
 const fields=Array(192).fill(0);
 for(const club of leagueOverview(results).teams){
  for(const [scope,mode] of [['all','played'],['5','last5'],['3','last3']]){
   const m=study(club.id,mode);
   const team=await loadTactics({results,team:club.id,games:record(club,scope).games});
   assert.deepEqual(m.heat.field,team.heat.field);
   const href=new URL(fullStudy(team.selection,'es'),'https://example.org');
   assert.deepEqual(href.searchParams.get('matches').split(','),m.shotsFor.matchIds);
   assert.deepEqual(m.selection.matchKeys,team.selection.matchKeys);
   assert.deepEqual(m.heat.matchIds,team.heat.matchIds);
   assert.equal(m.heat.matchIds.length,scope==='all'?club.played:Number(scope));
   assert.equal(m.passing.matchIds.length,m.selection.count);
   if(scope==='all')m.heat.field.forEach((v,i)=>fields[i]+=v);
  }
 }
 assert.deepEqual(league.heat.field,fields);
 const row=index.matches.find(r=>r.fixtureId==='194697');
 assert.equal(spatialFixture(row,advanced).id,'194697');
 for(const changes of [{officialId:'194696'},{score:[0,0]},{kind:'scheduled'},{homeId:row.awayId},{conflictReason:'ID'}])
  assert.equal(spatialFixture({...row,...changes},advanced),null);
});

test('ISL · cruce por aparición sin cambiar las sumas ni confundir a los dorsales 7',()=>{
 const selection=selectSpatialMatches(index,{mode:'played'});
 const model=aggregateSpatialSelection({selection,mapCatalog,studyCatalog,mapEvidence,groupReviewedPlayers:true});
 const linked=model.players.flatMap(p=>p.identities||[]);
 const first=linked.filter(x=>x.islId!=='186153');
 assert.equal(first.length,33);
 assert.equal(new Set(first.map(x=>x.islId)).size,8);
 assert.equal(sum(first.map(x=>mapEvidence[x.matchId].teams.find(s=>s.side===x.side).players.find(p=>p.pitchapi_player_id===x.providerId).actions)),1192);
 const eid=model.players.filter(p=>p.identities?.some(x=>x.islId==='186153'));
 assert.equal(eid.length,1);
 assert.deepEqual([eid[0].matchIds.length,eid[0].actions],[5,174]);
 const doc=mapEvidence['194635'],p=doc.teams[1].players.find(p=>p.shirt_number===7);
 const identify=(club,side,player=p,source=doc)=>mapIdentityForAppearance(source,club,side,player);
 assert.equal(identify('505','away').islId,'233494');
 assert.equal(identify('496','home',doc.teams[0].players.find(p=>p.shirt_number===7)),null);
 assert.equal(identify('505','home'),null);
 assert.equal(identify('505','away',{...p,shirt_number:8}),null);
 assert.equal(identify('505','away',p,{...doc,season:'2021/22'}),null);
 assert.ok(first.some(x=>x.matchId==='194653'&&x.candidate&&x.islId==='226375'));
});
