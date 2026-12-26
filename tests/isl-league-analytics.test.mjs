import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {leagueRows,ranking,median,scatterRows} from '../fa360/isl-league-analytics.mjs';
const data=JSON.parse(readFileSync(new URL('../data/verified/isl-team-phases-2026-12-22.json',import.meta.url)));
const goalEvents=JSON.parse(readFileSync(new URL('../data/verified/isl-goal-events-2026-12-22.json',import.meta.url)));
const total=leagueRows(data,{goalEvents}),goa=total.find(x=>x.id==='496');
test('Analítica avanzada: 13 clubes, 124 perspectivas de 62 actas, sin datos inventados',()=>{
 assert.equal(total.length,13);assert.equal(total.reduce((n,r)=>n+r.n,0),124);
 assert.equal(new Set(total.flatMap(r=>r.matchIds)).size,62);
 assert.equal(goa.n,10);assert.equal(goa.metrics.goals.value,1.9);
 assert.equal(goa.metrics.attempts.value,450.5);assert.equal(goa.metrics.completed.value,375.8);
 assert(Math.abs(goa.metrics.passPct.value-3758/4505*100)<1e-10);
});
test('Analítica avanzada: xG y goles de la misma muestra sin penaltis',()=>{
 assert.equal(goa.metrics.xg.n,9);assert.equal(goa.metrics.goalsMatched.n,9);
 assert.equal(goa.metrics.xg.value,1.22);assert.equal(goa.metrics.goalsMatched.value,14/9);
 assert.equal(scatterRows(total,'xg','goalsMatched').length,13);
 assert(scatterRows(total,'xg','goals').length<13);
});
test('Analítica avanzada: filtro rival, localía y últimos partidos con denominador propio',()=>{
 const range=leagueRows(data,{range:'3'});assert(range.every(r=>r.n===3));
 const away=leagueRows(data,{venue:'away'});assert.equal(away.reduce((s,r)=>s+r.n,0),62);
 const vsGoa=leagueRows(data,{rival:'496',goalEvents});assert.equal(vsGoa.reduce((s,r)=>s+r.n,0),10);
 assert.equal(vsGoa.find(r=>r.id==='496').metrics.goals.value,null);
 const specific=leagueRows(data,{rival:'1499',venue:'away'}).find(r=>r.id==='496');
 assert.equal(specific.n,1);assert.equal(specific.matchIds[0],'194679');
});
test('Analítica avanzada: nulos separados, cero real, orden y mediana',()=>{
 assert.equal(median([null,0,2,4]),2);assert.equal(median([]),null);
 const rank=ranking(total,'against',true);assert(rank.every((r,i)=>!i||rank[i-1].metrics.against.value<=r.metrics.against.value));
 assert.equal(ranking(leagueRows(data,{rival:'496',goalEvents}),'goals').some(r=>r.id==='496'),false);
 assert.equal(goa.metrics.corners.value,4.7);
});
test('Analítica avanzada: rechaza otra temporada o ámbito',()=>{
 assert.throws(()=>leagueRows({...data,season:'2021/22'}));
 assert.throws(()=>leagueRows(data,{range:'99'}));
});

test('Finalización · 8 autogoles fuera de los dos gráficos y el ranking, sin alterar el marcador',()=>{
 const team=(matchId,events=goalEvents)=>leagueRows(data,{matchId,goalEvents:events}).find(r=>r.id==='2354').metrics;
 const inter=team('');
 assert.equal(inter.xg.n,8);assert(Math.abs(inter.xg.value-3.65/8)<1e-10);
 assert.deepEqual(inter.goalsMatched,{value:3/8,n:8});
 assert.deepEqual(inter.goalsTargetMatched,{value:3/10,n:10});
 assert.deepEqual(inter.targetMatched,{value:16/10,n:10});
 assert.deepEqual(inter.goals,{value:3/10,n:10});
 const first=team('194646'),second=team('194676');
 assert.equal(first.goalsTargetMatched.value,0);assert.equal(first.targetMatched.value,0);assert.equal(first.xg.n,0);
 assert.equal(second.goalsMatched.value,1);assert.equal(second.targetMatched.value,3);assert.equal(second.xg.value,0.26);
 assert.equal(data.matches.find(m=>m.id==='194676').sides[0].gf,2);
 const nonPenalty=data.matches.flatMap(m=>m.sides).reduce((n,s)=>n+s.gf-s.scoredPenalties,0);
 assert.equal(total.reduce((n,r)=>n+Math.round(r.n*r.metrics.goals.value),0),nonPenalty-8);
});
test('Finalización · sin acta coincidente se excluyen ambos ejes, sin perder el resto de métricas',()=>{
 for(const key of ['absent','home','date','score']){
  const events=structuredClone(goalEvents),m=events.matches.find(m=>m.id==='194676');
  if(key==='absent')events.matches=events.matches.filter(g=>g!==m);
  if(key==='home')m.home='FC Goa';
  if(key==='date')m.date='2026-10-19';
  if(key==='score'){m.homeGoals--;m.goals.splice(m.goals.findIndex(g=>g.side==='home'),1)}
  const r=leagueRows(data,{goalEvents:events,matchId:'194676'}).find(r=>r.id==='2354');
  for(const k of ['goals','xg','goalsMatched','targetMatched','goalsTargetMatched'])assert.deepEqual(r.metrics[k],{value:null,n:0});
  assert.equal(r.metrics.against.value,2);assert.equal(r.metrics.target.value,3);
 }
 assert.equal(leagueRows(data).find(r=>r.id==='496').metrics.goals.n,0);
 assert.throws(()=>leagueRows(data,{goalEvents:{...goalEvents,season:'2025/26'}}));
});
