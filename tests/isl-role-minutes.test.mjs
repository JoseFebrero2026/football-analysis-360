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
 assert.deepEqual([s.minutes,s.documented,s.unknown],[122745,28364,1851]);
 assert.equal(s.pending+s.documented,s.minutes);
 assert.equal(sample({status:'review'}).length,4);
 assert.ok(sample({status:'review'}).every(r=>r.doc?.focus&&r.channels));
 assert.equal(sample({pid:58793,mid:194636})[0].segments[0][0],'ND');
 assert.equal(sample({pid:154633,limit:3}).length,3);
});
test('Los cambios conservan los cuatro recuentos StepOut y los minutos de cada partido',()=>{
 const changes=sample({status:'change'});
 assert.equal(changes.length,44);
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
 assert.deepEqual(scope('video'),[18872,17024,1848]);
 assert.deepEqual(scope('documented'),[28364,28364,0]);
 assert.deepEqual(scope('pending'),[94381,0,94381]);
 assert.equal(sample({role:'ND',status:'documented'}).length,0);
 assert.equal(totals(sample({role:'LW',pid:212702,mid:194654})).documented,60);
 assert.equal(sample({mid:194692,pid:184686})[0].segments[0][0],'CB0');
 assert.equal(sample({status:'video'}).length,249);
 for(const r of sample({status:'video'})){
  assert.ok(r.doc.sources.every(u=>u.startsWith('https://www.youtube.com/watch?v=')&&u.includes('&t=')));
  if(r.doc.check||r.doc.clockIssue||[31875,18408].includes(r.p.pid)&&r.doc.unit){
   assert.deepEqual(r.segments.map(x=>x[0]),['ND']);
  }else if(r.doc.invertedStart||r.doc.unsided){
   const deviations={'194670/25877':['RW','LW'],'194670/32021':['LW','RW'],'194680/35318':['LCB','RCB'],'194680/21201':['RCB','CB0']};
   assert.deepEqual([r.t.slot,r.segments[0][0]],deviations[r.mid+'/'+r.p.pid]);
  }else assert.equal(r.segments[0][0],r.t.slot??r.segments[0][0]);
  for(const [k,n,,a,b,c,d]of r.segments)assert.ok(n>0&&a<=b&&c<=d&&k);
 }
});
test('Periodos de 15 minutos · señales sin crédito automático y corrección de orientación',()=>{
 const rows=sample({status:'phase'}), alerts=sample({status:'signals'});
 assert.equal(rows.length,29);
 assert.equal(new Set(rows.map(r=>r.mid)).size,9);
 assert.equal(new Set(rows.map(r=>r.p.pid)).size,24);
 assert.equal(rows.filter(r=>r.doc.change).length,17);
 assert.equal(rows.reduce((s,r)=>s+r.segments.filter(x=>x[0]!=='ND').length-1,0),23);
 assert.equal(totals(rows).documented,1901);
 assert.equal(totals(rows).pending,181);
 assert.equal(totals(alerts).documented,602);
 assert.equal(totals(alerts).pending,184);
 assert.ok(alerts.every(r=>r.origin&&!r.alert&&r.doc.signal));
 assert.equal(alerts.filter(r=>r.doc.change).length,8);
 assert.equal(alerts.length,11);
 assert.ok([...rows,...alerts].every(r=>r.bins.length===18&&r.bins.every(n=>Number.isInteger(n)&&n>=0)));
 assert.ok(all.filter(r=>[194685,194691,194697].includes(r.mid)).every(r=>!r.channels&&!r.alert&&!r.bins));
 assert.deepEqual(sample({mid:194669,pid:233497})[0].segments.map(s=>s.slice(0,2)),[['RB',64],['LB',26]]);
 assert.equal(sample({mid:194669,pid:189623})[0].segments[0][0],'RB');
 assert.equal(totals(sample({mid:194650,pid:176261,role:'LB'})).documented,47);
 assert.equal(totals(sample({mid:194650,pid:176261,status:'pending'})).minutes,7);
 for(const r of rows)for(const [k,n,,a,b,c,d]of r.segments)assert.ok(a>=0&&c>=0&&a<=b&&c<=d&&n>0);
});
test('Once alertas y compañeros · límites nominales, función pendiente y permuta de laterales',()=>{
 const rows=sample({status:'batch'}),partial=sample({status:'unclear'});
 assert.equal(rows.length,49);
 assert.equal(new Set(rows.map(r=>r.mid)).size,11);
 assert.equal(totals(rows).documented,3069);
 assert.deepEqual(sample({mid:194680,pid:35318})[0].segments.map(s=>s.slice(0,2)),[['RCB',18],['LCB',72]]);
 assert.deepEqual(sample({mid:194680,pid:21201})[0].segments[0].slice(0,2),['CB0',18]);
 assert.equal(rows.filter(r=>r.doc.change).length,14);
 assert.equal(rows.reduce((n,r)=>n+r.segments.filter(s=>s[0]!=='ND').length-1,0),21);
 assert.equal(totals(rows).pending,364);
 assert.ok(rows.every(r=>r.bins?.length===18 && !r.doc.phase && !r.doc.focus));
 assert.deepEqual(partial.map(r=>r.p.pid).sort((a,b)=>a-b),[25877,159215,233540]);
 assert.equal(totals(partial).pending,61);
 assert.ok(partial.every(r=>r.segments.at(-1)[0]==='ND'));
 assert.deepEqual(sample({mid:194696,pid:226390})[0].segments.map(s=>s.slice(0,2)),[['RB',72],['LB',13]]);
 assert.equal(sample({mid:194696,pid:184685})[0].segments[0][0],'RB');
 for(const r of rows){
  assert.equal(r.doc.change,new Set(r.segments.map(s=>s[0]).filter(k=>k!=='ND')).size>1);
  assert.equal(r.segments.reduce((s,x)=>s+x[1],0),r.minutes);
  assert.ok(r.doc.starts.every(n=>Number.isInteger(n)&&n>0));
 }
});
test('Parejas · conservación de minutos, tres cambios de perfil y tres discrepancias',()=>{
 const rows=sample({status:'pairs'}),swaps=sample({status:'swaps'});
 assert.deepEqual([rows.length,new Set(rows.map(r=>r.mid)).size,new Set(rows.map(r=>r.p.pid)).size],[79,25,37]);
 for(const [status,min,doc,pend] of [['pairs',6368,5924,444],['central',4793,4756,37],['pivots',1575,1168,407],['swaps',270,256,14],['conflict',96,0,96],['relays',1598,1336,262]]){
  const t=totals(sample({status}));
  assert.deepEqual([t.minutes,t.documented,t.pending],[min,doc,pend]);
 }
 assert.equal(swaps.length,3);
 assert.equal(rows.filter(g=>g.doc.stable).length,40);
 assert.deepEqual(sample({status:'conflict'}).map(g=>g.p.pid).sort((a,b)=>a-b),[5171,33990,145060]);
 assert.deepEqual(swaps.find(r=>r.mid===194664).segments.map(x=>x.slice(0,2)),[['RCB',51],['LCB',39]]);
 for(const r of rows){
  const d=r.doc;
  assert.ok(r.channels&&!d.phase&&!d.batch&&!d.focus);
  assert.equal(d.split.length,6);
  assert.ok(d.split.every(a=>a.length===2&&a.every(n=>Number.isInteger(n)&&n>=0)));
  assert.equal(d.change,new Set(r.segments.map(s=>s[0]).filter(k=>k!=='ND')).size>1);
  if(!d.check)assert.ok(d.peers.length);
  if(d.incident)for(const i of [0,1])assert.equal(d.around.reduce((n,t)=>n+t[i],0),d.split.reduce((n,t)=>n+t[i],0));
  if(d.change){
   assert.ok(d.around[0][1]>d.around[0][0]&&d.around[1][0]>d.around[1][1]);
   assert.equal(r.segments.at(-1)[0],'LCB');
  }
  for(const pid of d.peers){
   const g=rows.find(g=>g.mid===r.mid&&g.p.pid===pid);
   assert.ok(g&&g.p.club===r.p.club&&g.doc.line===d.line&&g.doc.peers.includes(r.p.pid));
   if(d.stable){
    assert.ok(r.t.fm.startsWith('4-')&&r.t.isl.startsWith('4-'));
    assert.equal(r.minutes,90);
    assert.ok(d.bounds[0]<180&&d.bounds[1]>=87*60&&d.bounds[2]<720);
    assert.ok(d.split.every(([l,h])=>l+h>=4));
    const side=r.t.slot==='LCB'?0:1;
    assert.ok(d.means.every((y,i)=>(g.doc.means[i]-y)*(side?-1:1)>=1));
    for(const start of [0,3]){
     const counts=d.split.slice(start,start+3);
     assert.ok(4*counts.reduce((n,s)=>n+s[side],0)>=3*counts.flat().reduce((a,b)=>a+b));
    }
   }
  }
 }
});
test('Líneas defensivas · solo se acredita la nueva revisión y se preservan los solapamientos',()=>{
 const rows=sample({status:'defense'});
 assert.deepEqual([rows.length,new Set(rows.map(r=>r.mid)).size,new Set(rows.map(r=>r.p.pid)).size],[82,15,52]);
 assert.ok(rows.every(r=>!r.doc.line&&!r.doc.phase&&!r.doc.batch&&r.doc.unit&&r.doc.starts.length>=3));
 for(const [status,min,doc,pend] of [['defense',6287,5472,815],['switch',1319,1040,279],['dismissal',1972,1505,467],['timing',349,0,349]]){
  const t=totals(sample({status}));
  assert.deepEqual([t.minutes,t.documented,t.pending],[min,doc,pend]);
 }
 assert.equal(totals(all.filter(r=>!r.doc?.unit)).documented,22892);
 assert.deepEqual(rows.filter(r=>r.doc.change).map(r=>r.p.pid),[182725]);
 assert.equal(sample({status:'switch',mid:194640}).length,5);
 assert.equal(sample({status:'switch',mid:194684,pid:63446}).length,1);
 assert.equal(sample({status:'switch',mid:194694,club:'MCFC'}).length,0);
 assert.ok(rows.every(r=>r.mid===194697?!r.bins:r.bins.length===18));
});
test('Seis rojas de jugadores en cinco partidos · sin alargar el reloj ni contar al técnico',()=>{
 const rows=sample({status:'dismissal'});
 const sentOff=rows.filter(r=>r.unit.red[0]===r.p.pid);
 assert.equal(new Set(rows.map(r=>r.mid)).size,5);
 assert.deepEqual(sentOff.map(r=>[r.mid,r.p.pid,r.minutes]).sort(),[
  [194653,18408,90],[194653,61977,90],[194672,69542,52],[194683,26616,87],[194694,176154,86],[194697,31875,90]]);
 assert.ok(rows.every(r=>r.mid!==194656));
 assert.equal(totals(sample({status:'dismissal',mid:194683,pid:26616})).documented,0);
 assert.equal(totals(sample({mid:194672,pid:233555,role:'RB'})).documented,34);
 assert.deepEqual(sample({mid:194672,pid:41913})[0].segments.map(s=>s.slice(0,2)),[['LCB',52],['ND',4],['LCB',34]]);
 assert.equal(totals(sample({status:'dismissal',mid:194694,role:'ND'})).pending,16);
 assert.equal(totals(sample({status:'switch',mid:194694,role:'ND'})).pending,52);
});
