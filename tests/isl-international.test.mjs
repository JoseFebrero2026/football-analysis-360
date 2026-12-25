import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {requestsFor,reviewRequests} from '../fa360/isl-clip-request.js';
import {broadcasts} from '../fa360/abp-library.js';
import {sample,totals} from '../fa360/isl-role-minutes.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
test('Los 62 enlaces de solicitud corresponden al partido del acta por fecha y equipos',()=>{
 const ledger=JSON.parse(read('data/verified/isl-goal-events-2026-12-22.json')).matches;
 const matches=JSON.parse(read('data/verified/isl-streams.json')).matches.filter(m=>m.replay).map(m=>({...m,home:{name:m.home},away:{name:m.away}}));
 const rows=requestsFor(matches,new Map(),broadcasts);
 assert.equal(rows.length,62);
 for(const [id,date,h,a,,url] of rows){
  const game=ledger.find(m=>m.id===id);
  assert.deepEqual([game.date,game.home,game.away],[date,h,a]);
  assert.equal(matches.find(m=>m.date===date&&m.home.name===h&&m.away.name===a).video,new URL(url).searchParams.get('v'));
 }
 assert.equal(requestsFor(matches,new Map([[matches.at(-1).id,true]]),broadcasts).length,61);
 assert.equal(rows.filter(r=>r.includes('FC Goa')).length,10);
 assert.deepEqual(reviewRequests.map(r=>[r[0],r[4],r[5]]),[['194653','16:20','17:40'],['194679','92:30','93:30']]);
});
test('Analítica · el enlace a tramos mantiene puesto, sistema y localía',()=>{
 const p={status:'documented',role:'RB',formation:'4-2-3-1'};
 const sum=venue=>totals(sample({...p,venue})).documented;
 assert.equal(sum(''),sum('home')+sum('away'));
 assert.ok(sum('away')>0);
 assert.ok(sample({...p,venue:'away'}).every(r=>r.fixture.a===r.p.club&&r.t.fm===p.formation&&r.segments.every(s=>s[0]===p.role)));
});
test('Solicitudes individuales solo para repeticiones, con referencias de reloj por partido',async()=>{
 const {matchRequest}=await import('../fa360/isl-clip-request.js');
 const games=JSON.parse(read('data/verified/isl-streams.json')).matches;
 const rows=games.map(matchRequest).filter(Boolean);
 assert.equal(rows.length,62);
 assert.equal(new Set(rows.map(r=>r.id)).size,62);
 assert.deepEqual(rows.filter(r=>r.check).map(r=>r.id),['194653','194679']);
 for(const m of games.filter(m=>m.replay)){
  const r=matchRequest(m);
  assert.ok(r.text.includes(m.home+' v '+m.away)&&r.text.includes(m.date)&&r.text.includes(m.video));
  assert.ok(r.text.includes('no cost')&&r.text.includes('private academic'));
  assert.equal(r.text.includes('16:20 to 17:40'),r.id==='194653');
  assert.equal(r.text.includes('92:30 to 93:30'),r.id==='194679');
 }
});
