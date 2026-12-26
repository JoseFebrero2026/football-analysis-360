import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {withReviewedPositions} from '../fa360/isl-positions-dec26.mjs';
import {filterPlayerMetrics,validatePlayerMetrics} from '../fa360/isl-player-current-engine.js';
import {buildCurrentPlayerComparisonReport} from '../fa360/isl-player-comparison-report.js';
const raw=JSON.parse(readFileSync(new URL('../data/verified/isl-player-metrics-2026-12-25.json',import.meta.url)));
const generatedAt='2026-12-26T14:00:00Z',now=Date.parse(generatedAt);
const view=withReviewedPositions(validatePlayerMetrics(raw,{now}),now);
test('Posiciones · 25 incorporaciones verificadas sin cambiar cifras, fuentes ni corte',()=>{
 assert.equal(raw.players.filter(p=>!p.position).length,25);
 assert.equal(view.players.filter(p=>p.position).length,263);
 for(const [i,p] of view.players.entries()){
  const old=raw.players[i];
  if(old.position){assert.deepEqual(p,old);continue}
  assert.equal(p.position.checked_at,'2026-12-26');
  assert.deepEqual({...p,position:old.position,position_evidence:old.position_evidence},old);
 }
 assert.equal(withReviewedPositions(raw,now-86400000),raw);
 assert.equal(withReviewedPositions({...raw,season:'2025/26'},now).players,raw.players);
 const bob=raw.players.find(p=>p.isl_player_id==='162980');
 assert.equal(withReviewedPositions({...raw,players:[{...bob,club_id:'504'}]},now).players[0].position,null);
});
test('Porteros · 20 de 20 al aplicar el puesto, sin estimar cifras por minuto',()=>{
 const keepers=clubId=>filterPlayerMetrics(view,{metric:'saves',group:'goalkeepers',position:'GK',clubId});
 assert.equal(keepers().length,20);
 for(const [club,id] of [['496','162980'],['656','13370'],['1499','157109']])assert(keepers(club).some(p=>p.isl_player_id===id));
 assert.equal(keepers('496')[0].metrics.saves.value,32);
 const report=buildCurrentPlayerComparisonReport(raw,['162980','13370'],{metric:'saves',generatedAt});
 assert.deepEqual(report.players.map(p=>p.position.value),['GK','GK']);
 assert.equal(report.checkedAt,raw.checked_at);
});
test('Goa · orden de remates por PJ conserva la tasa, no ordena por volumen',()=>{
 const players=filterPlayerMetrics(view,{metric:'shots',clubId:'496',basis:'per_appearance'});
 const i=players.findIndex(p=>/ortiz/i.test(p.name)),j=players.findIndex(p=>/isak/i.test(p.name));
 assert(i>=0&&i<j);
 assert.deepEqual([i,j].map(k=>[players[k].metrics.shots.value,players[k].metrics.shots.appearances]),[[10,6],[14,10]]);
});
