import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {all,sample,totals} from '../fa360/isl-role-minutes.js';
import {data} from '../fa360/isl-progression-data.js';
import {validateOfficialGoals,clubGoalSummary,nextFixtureForClub,referenceMatches} from '../fa360/isl-current-goals-engine.js';
const goals=JSON.parse(readFileSync(new URL('../data/verified/isl-goal-events-2026-12-22.json',import.meta.url)));
test('62 encuentros, 172 goles y 13 balances conciliados en la ISL',()=>{
 validateOfficialGoals(goals);
 assert.equal(goals.matches.length,62);assert.equal(goals.matches.flatMap(m=>m.goals).length,172);
 assert.equal(goals.references.length,13);
 for(const r of goals.references){
  assert.ok(referenceMatches(clubGoalSummary(goals,r.club),r));
  const next=nextFixtureForClub(goals,r.club,'2026-12-25');
  assert.ok([next.home,next.away].includes(r.club));
  assert.equal(nextFixtureForClub(goals,r.club,next.date),null);
 }
 assert.equal(nextFixtureForClub(goals,'FC GOA','2026-12-25').date,'2027-01-09');
});
test('Registro nominal sin duplicar apariciones ni asignar un puesto a un suplente sin fuente',()=>{
 assert.equal(all.length,1908);assert.equal(new Set(all.map(r=>r.p.pid+'/'+r.mid)).size,1908);
 assert.equal(data.rows.length,293);
 for(const p of data.rows)assert.equal(totals(sample({pid:p.pid})).minutes,p.mins);
 const s=totals(all);
 assert.deepEqual([s.minutes,s.documented,s.unknown],[122745,11998,47]);
 assert.equal(s.pending+s.documented,s.minutes);
 assert.equal(sample({status:'review'}).length,4);
 assert.ok(sample({status:'review'}).every(r=>r.doc?.focus&&r.channels));
 assert.equal(sample({pid:58793,mid:194636})[0].segments[0][0],'ND');
 assert.equal(sample({pid:154633,limit:3}).length,3);
});
test('Los cambios conservan los cuatro recuentos StepOut y los minutos de cada partido',()=>{
 const changes=sample({status:'change'});
 assert.equal(changes.length,9);
 for(const r of all.filter(r=>r.doc)){
  const a=r.p.apps.find(a=>a[0]===r.mid);
  assert.deepEqual([3,4,5,6].map(i=>r.segments.reduce((s,v)=>s+v[i],0)),[a[3],a[4],a[12],a[13]]);
 }
 assert.equal(totals(sample({pid:26765,mid:194656,role:'RB'})).minutes,13);
 assert.equal(totals(sample({pid:154633,mid:194672,role:'LB'})).minutes,45);
 assert.equal(sample({pid:157105,mid:194656})[0].t.sub[0],'31:34');
});
test('Las seis tablas de jugadores cuadran con los PJ y la clasificación del 22 de diciembre',async()=>{
 const {validatePlayerMetricsPair}=await import('../fa360/isl-player-current-engine.js');
 const read=name=>JSON.parse(readFileSync(new URL('../data/verified/'+name,import.meta.url)));
 const stats=read('isl-player-metrics-2026-12-25.json'),clubs=read('isl-club-totals-2026-12-25.json').clubs;
 const manifest={schema:'fa360.isl.player-metrics-manifest-v1',season:stats.season,competition:stats.competition,
  path:'./data/verified/isl-player-metrics-2026-12-25.json',checked_at:stats.checked_at,results_cutoff:stats.results_cutoff,snapshot_date:stats.snapshot_date};
 validatePlayerMetricsPair(manifest,stats,{now:'2026-12-26T00:00:00Z'});
 const list=stats.players;
 assert.equal(list.length,263);
 for(const player of list){
  const p=data.rows.find(p=>p.pid===Number(player.isl_player_id));
  for(const row of Object.values(player.metrics))if(row)assert.equal(row.appearances,p.apps.length);
 }
 const own=goals.matches.flatMap(m=>m.goals.filter(g=>g.ownGoal).map(g=>m[g.side]));
 assert.equal(own.length,8);
 for(const t of clubs){
  const squad=list.filter(p=>p.club_id===t.isl_club_id);
  const sum=key=>squad.reduce((s,p)=>s+(p.metrics[key]?.value??0),0);
  const extra=own.filter(name=>name===t.name).length;
  assert.equal(sum('shots')+extra,t.shots);
  assert.equal(sum('chances_created'),t.chances_created);
  assert.equal(sum('goals')+extra,clubGoalSummary(goals,t.name).gf);
 }
});
test('Revisión por imágenes · el margen temporal queda fuera de los puestos documentados',()=>{
 const scope=status=>{const {minutes,documented,pending}=totals(sample({status}));return [minutes,documented,pending];};
 assert.deepEqual(scope('review'),[327,294,33]);
 assert.deepEqual(scope('video'),[702,658,44]);
 assert.deepEqual(scope('documented'),[11998,11998,0]);
 assert.deepEqual(scope('pending'),[110747,0,110747]);
 assert.equal(sample({role:'ND',status:'documented'}).length,0);
 assert.equal(totals(sample({role:'LW',pid:212702,mid:194654})).documented,60);
 assert.equal(sample({mid:194692,pid:184686})[0].segments[0][0],'CB0');
 assert.equal(sample({status:'video'}).length,10);
 for(const r of sample({status:'video'})){
  assert.ok(r.doc.sources.every(u=>u.startsWith('https://www.youtube.com/watch?v=')&&u.includes('&t=')));
  assert.equal(r.segments[0][0],r.t.slot??r.segments[0][0]);
  for(const [k,n,,a,b,c,d]of r.segments)assert.ok(n>0&&a<=b&&c<=d&&k);
 }
});
