import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewModel,validateReview,zoneSum} from '../fa360/isl-transition-review.js';
import {validatePhases} from '../fa360/isl-phases.js';
const get=k=>JSON.parse(readFileSync(new URL('../data/verified/isl-'+k+'-2026-12-22.json',import.meta.url)));
const doc=get('transition-review'),rows=validateReview(doc),phases=validatePhases(get('team-phases'));
function sample(f,side){
 const [homeId,awayId]=f.clubs;
 const row={homeId,awayId,phase:phases.find(p=>p.id===f.id),date:f.date,score:f.score};
 assert.deepEqual(f.clubs,row.phase.sides.map(s=>s.team));assert.deepEqual(row.score,row.phase.sides.map(s=>s.gf));
 return reviewModel({teamId:f.clubs[side],covered:[row]},rows);
}
test('ISL · cambios de perspectiva y coberturas de las 62 actas',()=>{
 let reviews=0,cases=0,noshot=0,listed=0,located=0,grids=0,nets=0;
 for(const f of rows){
  const a=sample(f,0),b=sample(f,1);
  assert.equal(a.games.length,1);assert.deepEqual(a.reviews.map(r=>r.attack),b.reviews.map(r=>!r.attack));
  assert.deepEqual(a.crosses.map(r=>r.attack),b.crosses.map(r=>!r.attack));
  assert.equal(a.zones.length,b.zones.length);assert.equal(a.networks.length,b.networks.length);
  grids+=a.zones.length;nets+=a.networks.length;
  if(a.zones.length)assert.deepEqual(zoneSum(b.zones,'passes'),f.zones[1].passes.slice().reverse());
  for(const r of a.reviews){
   if(!r.source)reviews++;
   else{cases++;if(r.end[2]==='Foul')noshot++}
  }
  listed+=a.crosses.length;located+=a.crosses.filter(e=>e.point).length;
 }
 assert.deepEqual([grids,nets,reviews,cases,noshot,listed,located],[8,2,113,3,2,1152,1047]);
});
test('ISL · 22 de diciembre, orientación y redes sin inventar pases exactos',()=>{
 for(const [id,passes,defence,links] of [['194696',[469,306],[103,117],[43,43]],['194697',[426,470],[121,126],[46,48]]]){
  for(const i of [0,1]){
   const m=sample(rows.find(f=>f.id===id),i),n=m.networks[0];
   assert.equal(n.passes.reduce((a,b)=>a+b),passes[i]);assert.equal(n.defence.reduce((a,b)=>a+b),defence[i]);
   assert.equal(n.links.length,links[i]);assert.ok(n.nodes[0].x<220);
  }
 }
 const z=sample(rows.find(f=>f.id==='194665'),1);
 assert.ok(z.reviews.some(e=>e.source&&e.end[3]===4891&&e.end[2]==='Foul'&&e.attack===(e.team===rows.find(f=>f.id==='194665').clubs[1])));
});
test('ISL · no proyectar muestras erróneas ni cronologías incompatibles',()=>{
 for(const change of [f=>f.zones[0].defence.pop(),f=>f.zones[0].weights.pop(),f=>f.reviews[0].source='https://example.com',f=>f.reviews[0].team='42']){
  const d=structuredClone(doc);change(d.matches.at(-1));assert.throws(()=>validateReview(d));
 }
});
import {shirtLabels} from '../fa360/isl-transition-review.js';
test('ISL · dorsales legibles sin desplazar la red original de StepOut',()=>{
 for(const f of rows.filter(r=>r.zones?.[0].nodes))for(const side of [0,1]){
  const nodes=sample(f,side).networks[0].nodes,original=structuredClone(nodes);
  const labels=shirtLabels(nodes);
  assert.deepEqual(nodes,original);
  labels.forEach((a,i)=>labels.slice(i+1).forEach(b=>assert.ok(Math.hypot(a.x-b.x,a.y-b.y)>=68)));
 }
});

import {reviewPoints,replayLink} from '../fa360/isl-transition-review.js';
test('ISL · 62 partidos con vídeo, reloj independiente y doble perspectiva',()=>{
 const streams=JSON.parse(readFileSync(new URL('../data/verified/isl-streams.json',import.meta.url))).matches;
 const ledger=get('goal-events').matches;
 const totals=[0,0,0];
 for(const f of rows){
  const fixture=ledger.find(g=>g.id===f.id);
  const v=streams.find(s=>s.id===f.replay[0]);
  assert.ok(v.replay&&v.video);
  assert.deepEqual([v.date,v.home,v.away],[fixture.date,fixture.home,fixture.away]);
  const [a,b]=[0,1].map(i=>sample(f,i));
  for(const [i,r] of a.reviews.entries()){
   for(const [event,team] of [[r,v.home],[b.reviews[i],v.away]]){
    const url=new URL(replayLink(event,true),'https://example.org/');
    assert.deepEqual(Object.fromEntries(url.searchParams),{scope:v.id,team,view:'full',source:'local'});
    assert.ok(!replayLink(event).includes('source='));
   }
   const pts=reviewPoints(r,f.clubs[0]),rev=reviewPoints(b.reviews[i],f.clubs[1]);
   totals[pts.filter(Boolean).length]++;
   for(const [j,p] of pts.entries()){
    if(!p){assert.equal(rev[j],null);continue}
    assert.ok(Math.abs(p[0]+rev[j][0]-1050)<1e-6&&Math.abs(p[1]+rev[j][1]-680)<1e-6);
   }
  }
 }
 assert.deepEqual(totals,[0,28,88]);
 assert.equal(replayLink({}),null);
 const d=structuredClone(doc);d.matches[0].replay[0]='https://example.org';
 assert.throws(()=>validateReview(d));
});
test('ISL · mapa por jugador cotejado con remates y tiros a puerta en ambos sentidos',()=>{
 const counts=[0,0,0,0];
 for(const f of rows){
  const a=sample(f,0),b=sample(f,1),phase=phases.find(p=>p.id===f.id);
  assert.deepEqual(a.shots.map(e=>e.attack),b.shots.map(e=>!e.attack));
  for(const [i,m] of [a,b].entries()){
   const shots=m.shots.filter(e=>e.attack);
   assert.equal(shots.length,phase.sides[i].shots);
   assert.equal(shots.filter(e=>e.type==='On Target').length,phase.sides[i].target);
  }
  if(phase.events)for(const [no,club,id] of phase.events){
   const event=a.shots.find(e=>e.no===no);
   assert.equal(event.p,id);assert.equal(event.attack,club===f.clubs[0]);
  }
  counts[0]+=a.shots.length;counts[1]+=a.shots.filter(e=>e.point).length;
  if(phase.events&&!f.zones){
   counts[2]+=a.shots.filter(e=>e.point).length;
   counts[3]+=a.crosses.filter(e=>e.point).length;
  }
 }
 assert.deepEqual(counts,[1787,1532,200,134]);
});
