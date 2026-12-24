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

import {totals,highlights,matchIndex} from '../fa360/isl-scouting-evidence.js';
import {additions,expanded,enrich,reconcile,videoFor} from '../fa360/isl-scouting-metrics.js';
import {goals as extractGoals} from '../fa360/abp-library.js';
import {readFileSync} from 'node:fs';
test('Glosario · 23 métricas, coberturas y denominadores observados',()=>{
 assert.equal(Object.keys(expanded).length,23);
 assert.equal(Object.keys(totals).length,293);
 assert.equal(new Set(Object.values(additions).flat()).size,23);
 for(const r in additions){
  const {rows,eligible}=rank(r);
  for(const q of rows){
   const t=totals[q.pid];assert.ok(t.g<=t.sot&&t.sot<=t.sh);
   if(t.lgames<q.gp)assert.equal(q.longPct,null);
   if(t.tgames<q.gp)assert.equal(q.third90,null);
   if(!t.sot)assert.equal(q.finishing,null);
   for(const k of additions[r]){
    assert.ok(q[k]===null||Number.isFinite(q[k]),k);
    assert.ok(!q.parts[k]);
   }
  }
  for(const k of additions[r])assert.ok(eligible.some(q=>Number.isFinite(q[k])));
 }
 const keeper=rank('K').eligible.find(q=>q.club==='FCG');
 assert.equal(keeper.longPct,39*100/105);
 assert.equal(keeper.cleanPct,20);
 assert.equal(keeper.save90,3.2);
 assert.equal(rank('C').eligible.filter(q=>q.longPct!=null).length,25);
 assert.equal(rank('K').eligible.filter(q=>q.longPct!=null).length,18);
 assert.equal(enrich(rank('D').eligible[0]).sotPct,14*100/29);
});
test('Vídeos · cada gol y parada enlaza una sola vez con cada participante',()=>{
 const matches=JSON.parse(readFileSync(new URL('../data/verified/isl-advanced-spatial-2026-12-16.json',import.meta.url))).matches;
 const catalog=JSON.parse(readFileSync(new URL('../data/verified/isl-streams.json',import.meta.url))).matches;
 const ledger=JSON.parse(readFileSync(new URL('../fa360/abp-view.js',import.meta.url),'utf8').split('const cornerBook=')[1].split(';')[0]);
 const map=new Map();
 for(const [id,c] of Object.entries(ledger)){
  const m=matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score};
  for(const g of extractGoals([m],m.home.id))map.set(g.key,g);
 }
 assert.equal(highlights.filter(e=>e[7]==='P').length,10);
 assert.equal(highlights.filter(e=>e[7]!=='P').length,153);
 assert.equal(new Set(highlights.map(e=>e[0]+'/'+e[4])).size,163);
 for(const [mid,att,gk,minute,start,end,xg,outcome,contact,key] of highlights){
  const [,date,home,away,,,vid]=matchIndex.find(m=>m[0]===mid);
  assert.ok(catalog.some(c=>c.date===date&&c.video===vid&&c.replay));
  assert.ok(start>0&&end>start&&end-start<=30);
  assert.deepEqual(new Set([totals[att].clubId,totals[gk].clubId]),new Set([home,away]));
  if(outcome==='P'){assert.ok(xg>=0.30);assert.equal(key,null);continue}
  const g=map.get(key);assert.equal(g.video,vid);assert.deepEqual(g.times,[start,end]);
  assert.equal(g.teamId,String(totals[att].clubId));
 }
 for(const [role,rows] of Object.entries(dataset.rows))for(const q of rows){
  const v=videoFor(q);
  assert.equal(v.filter(e=>e.outcome!=='P').length,role==='K'?q.ga:totals[q.pid].g);
  if(role==='K')assert.equal(v.filter(e=>e.outcome==='P').length,q.high);
 }
});
test('Actualización · distingue un partido nuevo de una corrección y de una ausencia',()=>{
 const rows=matchIndex.map(([,date,home_id,away_id,home_goals,away_goals])=>({date,home_id,away_id,home_goals,away_goals}));
 assert.deepEqual(reconcile({matches:rows}),{extra:[],changed:[],missing:[]});
 rows.shift();rows[0].away_goals++;rows.push({...rows[0],date:'2027-01-01'});
 const diff=reconcile({matches:rows});
 assert.deepEqual([diff.extra.length,diff.changed.length,diff.missing.length],[1,1,1]);
});
