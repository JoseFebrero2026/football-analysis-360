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
