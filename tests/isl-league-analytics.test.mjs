import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {leagueRows,ranking,median,scatterRows} from '../fa360/isl-league-analytics.mjs';
const data=JSON.parse(readFileSync(new URL('../data/verified/isl-team-phases-2026-12-22.json',import.meta.url)));
const total=leagueRows(data),goa=total.find(x=>x.id==='496');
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
 const vsGoa=leagueRows(data,{rival:'496'});assert.equal(vsGoa.reduce((s,r)=>s+r.n,0),10);
 assert.equal(vsGoa.find(r=>r.id==='496').metrics.goals.value,null);
 const specific=leagueRows(data,{rival:'1499',venue:'away'}).find(r=>r.id==='496');
 assert.equal(specific.n,1);assert.equal(specific.matchIds[0],'194679');
});
test('Analítica avanzada: nulos separados, cero real, orden y mediana',()=>{
 assert.equal(median([null,0,2,4]),2);assert.equal(median([]),null);
 const rank=ranking(total,'against',true);assert(rank.every((r,i)=>!i||rank[i-1].metrics.against.value<=r.metrics.against.value));
 assert.equal(ranking(leagueRows(data,{rival:'496'}),'goals').some(r=>r.id==='496'),false);
 assert.equal(goa.metrics.corners.value,4.7);
});
test('Analítica avanzada: rechaza otra temporada o ámbito',()=>{
 assert.throws(()=>leagueRows({...data,season:'2021/22'}));
 assert.throws(()=>leagueRows(data,{range:'99'}));
});
