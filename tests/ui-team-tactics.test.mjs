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
test('Táctica ISL · las 13 fichas concilian acciones, remates, jugadores y redes sin duplicar encuentros',()=>{
 let actions=0,shots=0,networks=0;
 for(const t of teams){
  const m=study(t);assert.equal(m.selection.count,t.played);
  assert.ok(m.shotsFor.events.every(e=>e.teamId===t.id));assert.ok(m.shotsAgainst.events.every(e=>e.teamId!==t.id));
  assert.ok(m.players.every(p=>p.teamId===t.id));
  assert.equal(m.players.reduce((n,p)=>n+p.actions,0),m.heat.actions);
  assert.equal(m.covered.filter(r=>r.grid).length,m.coverage.heatCount);
  assert.equal(m.covered.filter(r=>r.spatial).length,m.coverage.shotCount);
  assert.ok(filterShots(m.shotsFor,'target'));
  assert.ok(filterShots(m.shotsFor,'corner').every(e=>e.situation==='FromCorner'));
  actions+=m.heat.actions;shots+=m.shotsFor.count;networks+=m.passing.matchIds.length;
 }
 assert.deepEqual([actions,shots,networks],[62538,1517,106]);
});
const goa=teams.find(t=>t.id==='496');
test('Táctica ISL · últimos partidos sin rellenar huecos con fechas anteriores',()=>{
 for(const [scope,games,grids,pitches] of [['5',5,3,4],['3',3,1,2],['1',1,0,0]]){
  const m=study(goa,scope);
  assert.deepEqual([m.selection.count,m.coverage.heatCount,m.coverage.shotCount],[games,grids,pitches]);
  const url=new URL(fullStudy(m.selection,'es'),'https://example.org');
  assert.deepEqual(url.searchParams.get('matches').split(','),m.selection.matchKeys);
 }
 const missing=study(goa,'1');
 assert.equal(missing.lanes,null);assert.equal(missing.passing.available,false);assert.equal(filterShots(missing.shotsFor,'all'),null);
 assert.throws(()=>selectedRows({results,team:'1499',games:goa.games,mapCatalog,studyCatalog}));
});
test('Táctica ISL · Goa–Kerala 29/11, bandas y rotación de ambos medios campos',()=>{
 const m=study(goa,'194669');
 assert.deepEqual(m.lanes.counts,[73,19,43]);assert.equal(m.heat.actions,661);
 assert.deepEqual([m.shotsFor.count,m.shotsAgainst.count,m.passing.totalPasses],[18,12,206]);
 assert.deepEqual(shotPoint({x:100,y:100}),[0,0]);
 assert.deepEqual(shotPoint({x:50,y:0}),[680,525]);assert.equal(shotPoint({x:49,y:15}),null);
 assert.equal(m.selection.matchKeys[0],'194669');
});
import {documentedFixtures} from '../fa360/isl-team-tactics.js';
test('Los accesos a partidos con las seis vistas cotejan fecha, acta, equipos y marcador',()=>{
 const options=teams.map(team=>documentedFixtures({results,team:team.id},mapCatalog,advanced));
 assert.ok(options.every(matches=>matches.length>=5));
 assert.equal(options.flat().length,92);
 const available=documentedFixtures({results,team:'496'},mapCatalog,advanced);
 assert.equal(available[0].date,'2026-12-09');
 const wrong={...available[0],home_goals:99};
 assert.deepEqual(documentedFixtures({results:{matches:[wrong]},team:'496'},mapCatalog,advanced),[]);
});
