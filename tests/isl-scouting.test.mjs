import test from 'node:test';
import assert from 'node:assert/strict';
import {rank,profiles,extra,metrics} from '../fa360/isl-scouting.js';
import {dataset} from '../fa360/isl-scouting-data.js';

test('ISL · muestra única, siete posiciones y 21 alternativas externas',()=>{
 const rows=Object.values(dataset.rows).flat();
 assert.equal(rows.length,293);
 assert.equal(new Set(rows.map(q=>q.pid)).size,293);
 assert.equal(new Set(rows.map(q=>q.club)).size,13);
 assert.equal(rows.filter(q=>q.mins>=180).length,219);
 for(const [role,n] of Object.entries({K:18,L:38,C:42,M:43,A:13,W:39,D:26})){
  const {eligible,weights,market}=rank(role);
  assert.equal(eligible.length,n);
  assert.equal(Object.values(weights).reduce((a,b)=>a+b),100);
  assert.equal(market.length,3);
  assert.ok(market.every(q=>q.club!=='FCG'));
  assert.ok(eligible.every(q=>q.power===100&&q.mins>=180));
  for(const key of [...Object.keys(weights),...extra[role],...profiles[role].slice(2).flat()]){
   assert.ok(metrics[key]?.[1],key);
   assert.ok(eligible.some(q=>Number.isFinite(q[key])),role+' '+key);
  }
  for(const q of eligible)assert.ok(Math.abs(q.score-50-Object.values(q.parts).reduce((v,p)=>v+p.delta,0))<1e-8);
 }
});
test('Porteros · goles y paradas sobre los mismos tiros sin penaltis',()=>{
 const a=rank('K').rows;
 assert.equal(a.reduce((n,q)=>n+q.ga,0),153);
 assert.equal(a.reduce((n,q)=>n+q.shotsF,0),1768);
 assert.equal(a.reduce((n,q)=>n+q.high,0),10);
 for(const q of a){
  assert.equal(q.high,q.examples.length);
  assert.equal(q.onGoal,q.saves+q.ga);
  assert.ok(q.high<=q.highN&&q.highN<=q.onGoal);
  if(!q.highN)assert.equal(q.eff,null);
  if(q.shotsF)assert.equal(q.ngcper,q.ga*100/q.shotsF);
 }
});
test('Mediapuntas, delanteros y eficacia defensiva · casos de control',()=>{
 const j=rank('A').eligible.find(q=>q.disp==='Jorge Ortiz');
 assert.deepEqual([j.pag,j.pai,j.rank],[4,12,9]);
 assert.equal(j.pa90,4*90/j.mins);
 const c=rank('D').eligible[0];
 assert.deepEqual([c.disp,c.goals,c.first,c.gw,c.eq],['Chiki',8,4,2,1]);
 for(const [r,player,base,alt]of [['M','Álex Vallejo',5,2],['C','Sandesh Jhingan',9,2],['L','Sitroy Carvalho',3,1]]){
  const p=v=>rank(r,v).eligible.find(q=>q.disp===player);
  assert.deepEqual([p(false).rank,p(true).rank],[base,alt]);
  assert.equal(p(true).tsucc,p(true).twon*100/p(true).tatt);
 }
});
