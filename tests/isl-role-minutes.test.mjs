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
 assert.deepEqual([s.minutes,s.documented,s.unknown],[122745,51316,5154]);
 assert.equal(s.pending+s.documented,s.minutes);
 assert.equal(sample({status:'review'}).length,4);
 assert.ok(sample({status:'review'}).every(r=>r.doc?.focus&&r.channels));
 assert.equal(sample({pid:58793,mid:194636})[0].segments[0][0],'ND');
 assert.equal(sample({pid:154633,limit:3}).length,3);
});
test('Los cambios conservan los cuatro recuentos StepOut y los minutos de cada partido',()=>{
 const changes=sample({status:'change'});
 assert.equal(changes.length,45);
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
 assert.deepEqual(scope('video'),[45127,39976,5151]);
 assert.deepEqual(scope('documented'),[51316,51316,0]);
 assert.deepEqual(scope('pending'),[71429,0,71429]);
 assert.equal(sample({role:'ND',status:'documented'}).length,0);
 assert.equal(totals(sample({role:'LW',pid:212702,mid:194654})).documented,60);
 assert.equal(sample({mid:194692,pid:184686})[0].segments[0][0],'CB0');
 assert.equal(sample({status:'video'}).length,594);
 for(const r of sample({status:'video'})){
  assert.ok(r.doc.sources.every(u=>u.startsWith('https://www.youtube.com/watch?v=')&&u.includes('&t=')));
  if(r.doc.check||r.doc.clockIssue||[31875,18408].includes(r.p.pid)&&r.doc.unit){
   assert.deepEqual(r.segments.map(x=>x[0]),['ND']);
  }else if(r.doc.fourReview){
   assert.equal(r.doc.change,false);
   assert.ok(r.segments.every(([key])=>['ND','CB0','LB','RB'].includes(key)));
  }else if(r.doc.halfReview){
   assert.equal(r.doc.change,false);
   assert.equal(r.segments[Number(r.doc.halfReview[0]>0)][0],({LCB:'CB0',RCB:'CB0',LI:'CM0',RI:'CM0',CM:'CM',DM:'DM',LDM:'DM0',RDM:'DM0',LCM:'CM0',RCM:'CM0',CF:'CF',AM:'AM'})[r.t.slot]);
  }else if(r.doc.relayReview){
   assert.ok(!r.doc.change&&['CM0','DM0','AM','CF'].includes(r.segments[0][0]));
  }else if(r.doc.depthReview){
   assert.equal(r.segments[0][0],({LCB:'CB0',RCB:'CB0',LI:'CM0',RI:'CM0',CM:'CM',LDM:'DM0',RDM:'DM0',LCM:'CM0',RCM:'CM0'})[r.t.slot]);
  }else if(r.doc.axis){
   assert.equal(r.segments[0][0],({LCB:'CB0',RCB:'CB0',LDM:'DM0',RDM:'DM0',LCM:'CM0',RCM:'CM0'})[r.t.slot]);
  }else if(r.doc.general){assert.ok(['RDM','LDM'].includes(r.t.slot)&&['DM0',r.t.slot].includes(r.segments[0][0]));}else if(r.doc.invertedStart||r.doc.unsided){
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
 for(const [status,min,doc,pend] of [['defense',6287,5472,815],['switch',1319,1040,279],['dismissal',1972,1505,467],['timing',618,0,618]]){
  const t=totals(sample({status}));
  assert.deepEqual([t.minutes,t.documented,t.pending],[min,doc,pend]);
 }
 assert.equal(totals(all.filter(r=>!r.doc?.unit&&!r.doc?.wave&&!r.doc?.attack&&!r.doc?.axis&&!r.doc?.corridor&&!r.doc?.depthReview&&!r.doc?.relayReview&&!r.doc?.halfReview&&!r.doc?.fourReview)).documented,22892);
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
test('Bandas y medios · cuantías y márgenes de las permutas posibles',()=>{
 const rows=sample({status:'wave'});
 assert.deepEqual([rows.length,new Set(rows.map(r=>r.p.pid)).size,new Set(rows.map(r=>r.mid)).size,new Set(rows.map(r=>r.p.club)).size],[93,52,36,13]);
 for(const [status,min,doc,pend] of [['wave',6996,6540,456],['flanks',6082,5732,350],['middle',914,808,106],['wideSubs',234,193,41]]){
  const t=totals(sample({status}));assert.deepEqual([t.minutes,t.documented,t.pending],[min,doc,pend]);
 }
 assert.equal(totals(all.filter(r=>!r.doc?.wave&&!r.doc?.attack&&!r.doc?.axis&&!r.doc?.corridor&&!r.doc?.depthReview&&!r.doc?.relayReview&&!r.doc?.halfReview&&!r.doc?.fourReview)).documented,28364);
 assert.equal(totals(rows.filter(r=>r.doc.clockIssue)).pending,269);
 for(const r of rows){
  assert.ok(r.bins?.length===18&&r.doc.starts.length>=3);
  assert.equal(r.doc.change,false);
  if(r.doc.halfSide){
   assert.ok(r.doc.halfSide.every(([same,n])=>same>=.7*n&&n>0));
   assert.ok(r.doc.throws[0]>=.85*r.doc.throws[1]);
   assert.ok(all.some(s=>s.p.pid===r.doc.partner&&s.mid===r.mid&&s.p.club===r.p.club));
  }
 }
 assert.deepEqual(sample({mid:194660,pid:198528})[0].segments.map(s=>s.slice(0,2)),[['LB',78],['ND',6]]);
 assert.deepEqual(sample({mid:194660,pid:163102})[0].segments.map(s=>s.slice(0,2)),[['ND',1],['LB',11]]);
});
test('Inicios de tres · tres orígenes distintos, ninguna reasignación de puesto',()=>{
 const rows=sample({status:'buildup'}),cases=new Set(rows.map(r=>r.buildup));
 assert.equal(cases.size,13);assert.equal(rows.length,39);
 assert.equal(new Set(rows.map(r=>r.mid)).size,12);
 let n=0,mids=0;
 for(const tri of cases){
  const trio=rows.filter(r=>r.buildup===tri);
  assert.equal(trio.length,3);
  assert.deepEqual(tri.players.map(id=>trio.find(r=>r.p.pid===id).t.slot),['LCB',tri.shape,'RCB']);
  assert.deepEqual([...new Set(tri.plays.map(s=>s[0]))],[0,1]);
  assert.ok(tri.plays.length>=3);
  for(const [h,a,b,points]of tri.plays){
   n++;if(tri.shape!=='CB')mids++;
   assert.equal(points.length,3);assert.ok(b>a&&b-a<=18);
   assert.ok(points.every(([t,x,y,id])=>t>=a&&t<=b&&x>=6&&x<=10&&y>=1&&y<=8&&id>0));
   const [[,x,l],[,y,c],[,z,r]]=points;
   assert.ok(y>=7&&Math.max(x,y,z)-Math.min(x,y,z)<=2&&l<c&&c<r&&r-l>=3);
  }
 }
 assert.deepEqual([n,mids],[70,42]);
 assert.equal(totals(sample({mid:194660,pid:31825,role:'CB'})).minutes,0);
 assert.equal(totals(sample({mid:194660,pid:31825,role:'DM'})).minutes,67);
});
test('Ataque · lados cruzados en Goa y Bengaluru y saldos separados',()=>{
 const r=sample({status:'attack'}),t=totals(r);
 assert.deepEqual([r.length,new Set(r.map(x=>x.mid)).size,new Set(r.map(x=>x.p.pid)).size,t.minutes,t.documented,t.pending],[45,19,27,2978,2924,54]);
 assert.equal(totals(all.filter(x=>!x.doc?.attack&&!x.doc?.axis&&!x.doc?.corridor&&!x.doc?.depthReview&&!x.doc?.relayReview&&!x.doc?.halfReview&&!x.doc?.fourReview)).documented,34904);
 assert.deepEqual(r.filter(x=>x.doc.change).map(x=>x.p.pid),[157105]);
 for(const [pid,seq]of [[157105,[['RW',45],['ND',3],['LW',12],['ND',1]]],[192321,[['ND',2],['RW',42]]],[229288,[['LW',29]]]]){
  assert.deepEqual(sample({mid:194659,pid})[0].segments.map(s=>s.slice(0,2)),seq);
 }
 assert.ok(r.every(x=>x.bins?.length===18&&x.doc.starts.length>=3));
});
test('Parejas del eje · el primer relevo cierra el tramo común sin inferir permutas',()=>{
 const axis=sample({status:'axis'});
 assert.equal(totals(all.filter(r=>!r.doc?.axis&&!r.doc?.corridor&&!r.doc?.depthReview&&!r.doc?.relayReview&&!r.doc?.halfReview&&!r.doc?.fourReview)).documented,37828);
 assert.deepEqual([axis.length,new Set(axis.map(r=>r.mid)).size,new Set(axis.map(r=>r.p.pid)).size],[38,17,33]);
 for(const [status,n] of [['axis',3323],['axisCB',1616],['axisMid',1707]])assert.equal(totals(sample({status})).documented,n);
 assert.equal(totals(axis).pending,39);
 for(const r of axis){
  const other=axis.find(g=>g.mid===r.mid&&g.p.pid===r.doc.partner);
  assert.equal(other.doc.partner,r.p.pid);
  assert.equal(other.p.club,r.p.club);
  assert.notEqual(other.t.slot,r.t.slot);
  assert.equal(other.segments[0][0],r.segments[0][0]);
  assert.equal(r.segments[0][1],Math.min(r.minutes,other.minutes));
  if(r.doc.corridor==='follow')assert.deepEqual(r.segments[1].slice(0,2),['DM0',5]);
  else assert.ok(r.segments.slice(1).every(s=>s[0]==='ND'));
  assert.equal(r.doc.change,false);
  const [blocks,halves,gap]=r.doc.support;
  assert.equal(blocks.length,Math.floor((r.segments[0][1]+11)/15));
  assert.ok(blocks.every(n=>n>=3)&&halves.length===2&&halves.every(([n,total])=>total>0&&n/total>=.6&&n<=total)&&gap<=810);
  assert.equal(r.bins.length,18);
 }
});
test('Bandas y relevos · profundidad, reloj y saldo neto sin contar dos veces a Fanai',()=>{
 const rows=sample({status:'corridor'}),entrants=sample({status:'entrants'});
 assert.deepEqual([rows.length,entrants.length,totals(entrants).documented],[36,10,266]);
 assert.equal(totals(rows).documented-85,2256);
 assert.equal(totals(all.filter(g=>!g.doc?.corridor&&!g.doc?.depthReview&&!g.doc?.relayReview&&!g.doc?.halfReview&&!g.doc?.fourReview)).documented+85,41146);
 for(const r of rows){
  assert.ok(!r.doc.change&&r.doc.starts.length>=2);
  if(r.doc.observed){
   const [n,total,low,count,gap,x,y]=r.doc.observed;
   assert.ok(n/total>=.8&&low>=60&&count>=3&&gap<=905);
   assert.ok(r.segments[0][0].endsWith('B')?x-y>=.45:y-x>=.45);
  }
  if(r.doc.corridor==='in'){
   const [out,clock]=r.doc.handover;
   assert.equal(r.t.slot==null||!r.t.slot,true);
   assert.equal(out,r.t.sub[1]);assert.equal(clock,r.t.sub[0]);
   assert.equal(all.find(g=>g.p.pid===out&&g.mid===r.mid).minutes+r.minutes,90);
  }
 }
});

test('Altura por líneas · concordancia por parte y reservas al cambiar de compañero',()=>{
 const rows=sample({status:'depth'});
 assert.equal(rows.length,29);
 assert.equal(totals(all.filter(g=>!g.doc?.depthReview&&!g.doc?.relayReview&&!g.doc?.halfReview&&!g.doc?.fourReview)).documented,43402);
 assert.equal(totals(rows).documented,2521);
 assert.equal(totals(rows).pending,17);
 for(const {doc:d,segments,p} of rows){
  assert.equal(d.depths.length,2);
  assert.ok(!d.change&&d.depthGap<=810&&d.depthMin>=3&&d.starts.length>=2);
  if(segments[1])assert.equal(segments[1][0],d.relayReview==='stay'?segments[0][0]:'ND');
  for(const [h,b,f,k,n,back,front] of d.depths){
   assert.ok(n>=6&&k>=n*.6);
   for(const [avg,refs] of [[b,back],[f,front]]){
    if(avg===null)continue;
    assert.ok(refs.length&&refs.every(([id])=>id!==p.pid));
    assert.ok(Math.abs(avg-refs.reduce((s,[,x])=>s+x,0)/refs.length)<.00501);
   }
   if(d.depthReview==='def')assert.ok(h>=6.5&&h>=f+.5);
   else assert.ok(b>=h+.4499&&h>=f+.4499);
  }
 }
});
test('Relevos · crédito neto por tramo y contraste con compañeros del mismo partido',()=>{
 const rows=sample({status:'relay'}),t=totals(rows);
 assert.deepEqual([rows.length,t.minutes,t.documented,t.pending],[22,1362,1334,28]);
 assert.equal(t.documented-rows.filter(r=>r.doc.depthReview).reduce((s,r)=>s+r.segments[0][1],0),1098+29);
 for(const {doc:d,mid,p,segments} of rows){
  const [a,b,k,n,gap,min]=d.intervalProof;
  assert.equal(d.layers[0][0],a);assert.equal(d.layers.at(-1)[1],b);
  for(const [i,want] of [[2,k],[3,n]])assert.equal(d.layers.reduce((s,r)=>s+r[i],0),want);
  const mate=id=>all.find(r=>r.mid===mid&&r.p.club===p.club&&r.p.pid===id);
  if(d.relaySub){
   const [out,into,at]=d.relaySub;
   assert.ok(mate(out));assert.deepEqual(mate(into).t.sub.slice(0,2),[at,out]);
  }
  if(d.relayConflict){
   assert.deepEqual([mid,p.pid,d.relayConflict,segments[1].slice(0,2)],[194638,33997,[2721,'92:51'],['ND',17]]);
   continue;
  }
  assert.ok(gap<=810&&min>=(b-a<=20?2:3));
  assert.equal(segments[d.depthReview?1:0][1],b-a);
  const role=segments[0][0];
  for(const [start,end,c,m,x,h,back,front]of d.layers){
   assert.ok(c>=.6*m&&m>=6&&start<end);
   for(const [id,count]of [...back,...front])assert.ok(id!==p.pid&&count>=5&&mate(id));
   const avg=l=>l.reduce((s,r)=>s+r[2],0)/l.length;
   assert.ok(avg(back)>=x+.4);
   if(role!=='CF')assert.ok(avg(front)<=x-(role==='AM'?.2:.4));
   if(d.relayReview==='front')assert.ok(h>=2);
  }
 }
});
test('Mitades · periodos disjuntos, cobertura por bloque y perfiles comparables',()=>{
 const rows=sample({status:'halves'});
 assert.deepEqual([rows.length,new Set(rows.map(r=>r.mid)).size,new Set(rows.map(r=>r.p.pid)).size],[52,26,39]);
 const parts=['half1','half2'].map(status=>sample({status}));
 assert.deepEqual(parts.map(r=>totals(r).documented),[1476,740]);
 assert.equal(totals(rows).minutes,2216);
 assert.equal(totals(rows).pending,0);
 assert.equal(totals(all.filter(r=>!r.doc?.fourReview)).documented-totals(rows).documented,46977);
 for(const [index,group]of parts.entries())for(const {doc:d,mid,p,segments}of group){
  const [a,b,k,n,gap,min,before]=d.halfReview;
  assert.ok(index?a>=45&&b<=90:a===0&&b<=45);
  assert.deepEqual(d.halfLayer.slice(0,4),[a,b,k,n]);
  assert.ok(n>=10&&k>=.6*n&&gap<=810&&min>=3&&before>=8&&d.starts.length>=2);
  assert.equal(segments.length,1);
  const [[role,len]]=segments;
  assert.equal(len,b-a);
  assert.notEqual(role,'ND');
  const [,,,,x,high,back,front]=d.halfLayer;
  const mate=id=>all.find(r=>r.mid===mid&&r.p.club===p.club&&r.p.pid===id);
  const avg=list=>list.reduce((s,r)=>s+r[2],0)/list.length;
  for(const [id,count]of [...front,...back])assert.ok(id!==p.pid&&mate(id)&&count>=5);
  if(role==='CB0'){
   const [id,count,depth]=d.halfMate;
   assert.ok(mate(id).minutes>=b&&count>=10&&Math.abs(depth-x)<=1.101&&id!==p.pid);
   assert.ok(front.length>=2&&x>=6.5&&x>=avg(front)+.5);
  }else{
   assert.ok(avg(back)>=x+.4);
   if(role!=='CF')assert.ok(avg(front)<=x-(role==='AM'?.2:.4));
   if(role==='CF'||role==='AM')assert.ok(high>=2);
  }
  for(const [out,into,at]of d.halfSubs||[])assert.deepEqual(mate(into).t.sub.slice(0,2),[at,out]);
 }
 assert.deepEqual(sample({mid:194674,pid:35264})[0].segments.map(s=>s.slice(0,2)),[['CM0',45],['CM0',29]]);
 assert.deepEqual(sample({mid:194658,pid:26751})[0].segments.map(s=>s.slice(0,2)),[['ND',45],['CM0',36],['ND',9]]);
 assert.equal(totals(sample({mid:194638,pid:33997})).pending,17);
});
test('Cuatro defensas · las discrepancias de sistema y los tramos inciertos siguen visibles',()=>{
 const rows=sample({status:'back4'});
 assert.deepEqual([rows.length,new Set(rows.map(r=>r.mid)).size,new Set(rows.map(r=>r.p.pid)).size],[35,17,27]);
 assert.equal(totals(rows).documented,2123);
 assert.equal(totals(all.filter(r=>!r.doc?.fourReview)).documented,49193);
 assert.equal(rows.filter(r=>r.t.fm!==r.t.isl).length,29);
 for(const r of rows){
  const d=r.doc;
  assert.deepEqual(d.shapes,[r.t.fm,r.t.isl]);
  assert.ok(d.shapes.every(v=>v.startsWith('4-')));
  assert.deepEqual(d.fourSlots.map(id=>all.find(g=>g.mid===r.mid&&g.p.pid===id&&g.p.club===r.p.club).t.slot),['RB','RCB','LCB','LB']);
  const pos=d.fourSlots.indexOf(r.t.sub?.[1]??r.p.pid);
  assert.equal(r.segments[0][0],['RB','CB0','CB0','LB'][pos]);
  assert.equal(r.segments.length,1);
  assert.equal(d.fourReview.reduce((s,[a,b])=>s+b-a,0),r.segments[0][1]);
  for(const [i,[a,b,k,n,gap,min,x,id,total,y,throws,mids]] of d.fourReview.entries()){
   if(i)assert.equal(d.fourReview[i-1][1],a);
   assert.ok(a<b&&b<=90&&(b<=45||a>=45)&&min>=3&&gap<=810&&n>=10&&k<=n);
   assert.ok(r.p.pid!==id&&all.some(g=>g.mid===r.mid&&g.p.pid===id&&g.p.club===r.p.club));
   if(d.unsided)assert.ok(k>=.6*n&&x>=6.5&&Math.abs(x-y)<=1.1&&total>=10&&mids.length>=2&&mids.reduce((s,v)=>s+v[2],0)/mids.length<=x-.5);
   else assert.ok(k>=.8*n&&throws>0&&total>=8&&x-y>=.45);
  }
 }
 assert.equal(totals(sample({mid:194641,pid:176193,status:'pending'})).minutes,13);
 assert.equal(totals(sample({mid:194641,pid:163116,status:'back4',role:'LB'})).minutes,32);
});
