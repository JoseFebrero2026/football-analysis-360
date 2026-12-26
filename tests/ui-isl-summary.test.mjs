import test from 'node:test';
import assert from 'node:assert/strict';
import {leagueOverview} from '../fa360/isl-summary.js';
function fixture(){
 const teams=Array.from({length:13},(_,i)=>({team:'Club '+i,isl_club_id:String(i+1),played:i<2?1:0,wins:0,draws:i<2?1:0,losses:0,goals_for:0,goals_against:0,points:i<2?1:0}));
 return {competition:'IND_1_super-league',season:'2026/27',schema:'fa360.isl-current-results-v1',
  checked_at:'2026-12-25T00:00:00Z',latest_result_date:'2026-12-22',teams,match_count:1,provenance:{url:'https://example.org'},
  matches:[{id:'example',date:'2026-12-22',home_id:'1',away_id:'2',home:'Club 0',away:'Club 1',home_goals:0,away_goals:0,source_url:'https://example.org'}]};
}
test('Resumen · conserva ceros, empate y ausencia de denominador',()=>{
 const m=leagueOverview(fixture());
 assert.equal(m.average,0);assert.equal(m.teams[0].gf,0);assert.equal(m.teams[2].gf,null);
 assert.deepEqual(m.teams.slice(0,3).map(t=>t.rank),[1,1,3]);
});
test('Resumen · descarta competiciones, temporadas y goles contradictorios',()=>{
 for(const change of [{competition:'cup'},{season:'2021/22'},{match_count:2}])
  assert.throws(()=>leagueOverview({...fixture(),...change}));
 const bad=fixture();bad.matches[0].away_goals=1;
 assert.throws(()=>leagueOverview(bad));
});
import {readFileSync} from 'node:fs';
import {fromReports,record,production} from '../fa360/isl-summary.js';
import {calendar,fixtures,localTime} from '../fa360/isl-calendar.js';
const data=fromReports(JSON.parse(readFileSync(new URL('../data/verified/isl-goal-events-2026-12-22.json',import.meta.url))));
const overview=leagueOverview(data);
test('ISL 22/12 · puntos, diferencia y goles. Forma local/visitante y muestra',()=>{
 assert.deepEqual([overview.played,overview.goals],[62,172]);
 assert.deepEqual(overview.teams.slice(2,5).map(t=>[t.id,t.rank,t.gd]),[['504',3,10],['505',4,9],['496',5,5]]);
 assert.deepEqual(overview.teams.slice(6,8).map(t=>[t.id,t.gd]),[['3234',2],['1252',-1]]);
 const goa=overview.teams[4];
 assert.deepEqual(record(goa,'5').games.map(g=>g.points),[0,3,3,1,3]);
 assert.equal(record(goa,'3').points,7);
 assert.equal(record(goa,goa.games[0].match.id).points,1);
 assert.equal(record(goa,'missing').gf,null);
 assert.deepEqual(production([{home:false,match:{stats:{home_shots:4,away_shots:0}}},goa.games[0]],'shots'),{count:1,values:[0,4]});
});
test('ISL · calendario regular sin duplicados, pendientes sin inventar y cambio de hora',()=>{
 const {future,unresolved}=fixtures(data.matches,Date.parse('2026-12-25T12:00:00Z'));
 assert.equal(future.length,93);assert.equal(unresolved.length,1);
 assert.equal(new Set([...data.matches,...future,...unresolved].map(m=>m.home_id+'/'+m.away_id)).size,156);
 assert.equal(fixtures([...data.matches,calendar[0]],0).future.length,92);
 assert.equal(fixtures([],Date.parse('2027-01-03T12:00:00Z')).future.length,92);
 const utc=calendar[1].kickoff_utc;
 assert.equal(localTime(utc,'Asia/Kolkata','es')[1],'19:30');
 assert.equal(localTime(utc,'Europe/Madrid','es')[1],'15:00');
 assert.equal(localTime('2027-04-05T14:00:00Z','Europe/Madrid','es')[1],'16:00');
 assert.match(localTime('2027-04-05T23:00:00Z','Asia/Kolkata','es')[0],/^06/);
});
import {compareClubs} from '../fa360/isl-summary.js';
test('Equipos · media ponderada, tasa de victorias y sentido del ranking de goles en contra',()=>{
 const league=compareClubs(overview.teams,'gf','all');
 assert.ok(Math.abs(league.mean-172/124)<1e-9);
 assert.equal(league.rows.length,13);
 assert.equal(league.rows.find(a=>a.id==='496').winRate,50);
 const defence=compareClubs(overview.teams,'ga','3');
 assert.equal(defence.rows.every(a=>a.played===3),true);
 assert.equal(defence.rows[0].ga,Math.min(...defence.rows.map(a=>a.ga)));
});
import {accuracy} from '../fa360/isl-summary.js';
test('Equipos · precisión ponderada por remates sin convertir ausencias en ceros',()=>{
 const rows=[{home:true,match:{stats:{home_shots:8,home_target:2,away_shots:0,away_target:0}}},
  {home:false,match:{stats:{away_shots:2,away_target:2,home_shots:0,home_target:0}}},
  {home:false,match:{stats:{away_shots:2,home_shots:1,home_target:1}}}];
 assert.deepEqual(accuracy(rows),{count:2,values:[40,null]});
});
