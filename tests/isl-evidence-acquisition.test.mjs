import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {reconcile,inspectLayer,makeClient,collectEvidence,LAYERS} from '../pipeline/acquire-isl-evidence.mjs';
// Test-only invented identities; no fixture is promoted to the product.
const match={id:'m_test01',status:'finished',date:'2026-12-14',home_team:{id:'t_test01',name:'FC Goa'},
  away_team:{id:'t_test02',name:'SC Delhi'},score_home:2,score_away:1};
const calendar={league:{id:'l_1qpFVw',season:'2026/2027'},matches:[match]};
const baseline={schema:'fa360.isl-acquisition-baseline-v1',competition:'IND_1_super-league',season:'2026/27',results_through:'2026-12-14',
  matches:[{date:'2026-12-14',home:'FC Goa',away:'Sporting Club Delhi',score:[2,1],official_match_id:null}]};
const now='2026-12-16T01:00:00Z';
test('only exact current-season identities and compatible scores are acquired',()=>{
  assert.equal(reconcile(calendar,baseline,now).mapped.length,1);
  assert.equal(reconcile({...calendar,matches:[{...match,score_away:4}]},baseline,now).excluded[0].status,'score_conflict');
  assert.throws(()=>reconcile({...calendar,league:{...calendar.league,season:'2021/2022'}},baseline,now));
  assert.throws(()=>reconcile({...calendar,matches:[match,{...match,id:'m_test03'}]},baseline,now),/Ambiguous/);
  assert.throws(()=>reconcile(calendar,{...baseline,matches:[...baseline.matches,...baseline.matches]},now));
});
test('cross-match responses, malformed coordinates and cross-team players fail',()=>{
  assert.throws(()=>inspectLayer('shots',{match_id:'m_other',periods:[]},match));
  assert.throws(()=>inspectLayer('shots',{match_id:match.id,periods:[{period:'FirstHalf',shots:[{id:'s_1',team_id:'t_test01',x:106,y:30}]}]},match));
  assert.throws(()=>inspectLayer('players',[{player:{id:'p_1',name:'Test'},team_id:'t_other',stats:{}}],match));
  assert.equal(inspectLayer('players',[{player:{id:'p_1',name:'Test'},team_id:'t_test01',stats:[]}],match).records,1);
});
test('Mohun abbreviation is accepted only with its verified provider team ID',()=>{
  const b={...baseline,matches:[{...baseline.matches[0],home:'Mohun Bagan Super Giant'}]};
  const m={...match,home_team:{id:'t_3p0lpu',name:'Mohun Bagan SG'}};
  assert.equal(reconcile({...calendar,matches:[m]},b,now).mapped.length,1);
  assert.equal(reconcile({...calendar,matches:[{...m,home_team:{...m.home_team,id:'t_other'}}]},b,now).mapped.length,0);
});
test('provider quota failure stops collection rather than masquerading as absent data',async()=>{
  const client=makeClient('test-only',{fetchImpl:async()=>({status:429}),pause:async()=>{}});
  await assert.rejects(client('/matches/m_test01/shots'),error=>error.fatal===true && /429/.test(error.message));
  await assert.rejects(client('https://unrelated.example'),/Unapproved/);
});
test('one unavailable layer preserves the other raw evidence without publishing it',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'fa360-evidence-'));
  try{
    const api=async p=>p.startsWith('/leagues/')?{status:'ok',data:calendar}:p.endsWith('/players')&&!p.includes('/advanced/')?
      {status:'ok',data:[{player:{id:'p_1',name:'Test'},team_id:'t_test01',stats:[]}]}:{status:'unavailable',http_status:404};
    const report=await collectEvidence({api,baseline,outDir:dir,clock:()=>now});
    assert.equal(report.status,'completed');assert.equal(report.coverage.players.captured,1);assert.equal(report.coverage.shots.unavailable,1);
    assert.equal(report.publication_status,'candidate_not_published');
    const saved=JSON.parse(await readFile(join(dir,'m_test01-players.json'),'utf8'));
    assert.equal(saved.data[0].player.id,'p_1');assert.equal(saved.provider_match_id,match.id);
    assert.match(report.results[0].layers.players.sha256,/^[a-f0-9]{64}$/);
    assert.deepEqual(Object.keys(report.results[0].layers),Object.keys(LAYERS));
  }finally{await rm(dir,{recursive:true,force:true})}
});
