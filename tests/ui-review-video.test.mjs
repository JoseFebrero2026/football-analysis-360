import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build,target} from '../pipeline/isl-review-index.mjs';
import {navigation} from '../fa360/ui-navigation.mjs';
const {rows}=JSON.parse(readFileSync(target));
test('ISL · las 108 jugadas se reproducen desde el acta y no duplican perspectivas',()=>{
 assert.equal(build(),readFileSync(target,'utf8'));
 assert.equal(rows.length,108);
 assert.equal(new Set(rows.map(r=>r.match)).size,49);
 assert.equal(rows.filter(r=>r.end[2]==='Foul').length,102);
 assert.equal(rows.filter(r=>r.next?.[2]==='Free Kick').length,39);
 assert.equal(rows.filter(r=>r.yellow!=null).length,9);
 assert.equal(rows.filter(r=>r.before?.id).length,30);
 assert.equal(rows.filter(r=>r.after?.id).length,5);
 assert(rows.every(r=>r.clubs[r.home]&&r.clubs[r.away]&&!r.source&&!r.confirmed));
 const crosses=rows.filter(r=>r.end[2]==='Cross');
 assert.equal(crosses.length,6);
 assert.deepEqual(crosses.filter(r=>r.after?.id&&r.team===r.next[1]).map(r=>r.next[3]-r.end[3]).sort((a,b)=>a-b),[6,20,28,56]);
});
test('ISL · separar reloj, referencia de la acción anterior y desenlace',()=>{
 const byKey=key=>rows.find(r=>r.key===key);
 assert.equal(rows.filter(r=>r.cue).length,32);
 assert.equal(rows.filter(r=>r.cue&&r.previous[2]==='Corner').length,27);
 assert.equal(byKey('194653-4').end[3],217);
 assert.deepEqual(byKey('194653-4').cue.times,[1310,1335]);
 assert.equal(byKey('194647-41').cue.times[0],3055);
 assert.equal(byKey('194689-140').cue.method,'sequence');
 assert.equal(byKey('194664-28').cue,undefined);
 assert.equal(byKey('194689-119').after.phase,'RegularPlay');
 assert.equal(byKey('194689-119').cue,undefined);
});
test('ISL · reproductor aislado y biblioteca local por defecto en los cinco idiomas',()=>{
 const html=readFileSync(new URL('../revision-isl.html',import.meta.url),'utf8');
 assert.match(html,/media-src blob:; connect-src 'self'; frame-src 'none'/);
 assert.doesNotMatch(html,/<iframe|https?:|autoplay/i);
 for(const lang of ['es','ar','en','de','fr']){
  const links=navigation({league:'IND_1_super-league',season:'2026/27',lang});
  assert.deepEqual(links.filter(x=>x.href.includes('source=local')).map(x=>x.key),['library']);
 }
});
import {reviewContext,linkedFinish,report} from '../fa360/isl-review-evidence.js';
import {logContext} from '../fa360/isl-review-log.js';
test('ISL · separar el remate documentado de la fase, sin retirar los demás centros por el reloj',()=>{
 const closed=rows.filter(linkedFinish);
 assert.deepEqual(closed.map(r=>r.key),['194689-119']);
 assert.equal(closed[0].after.id,'s_2NUTvH');
 assert.equal(closed[0].after.phase,'RegularPlay');
 assert.equal(report(closed[0]).scope,'crossShot');
 assert.equal(linkedFinish({...closed[0],next:null}),false);
 assert.equal(rows.filter(r=>reviewContext(r).category==='cross').length,5);
 assert.equal(rows.filter(r=>reviewContext(r).category==='foul').length,102);
 assert.equal(rows.filter(report).length,63);
 for(const row of rows.filter(report)){
  const ref=report(row);
  assert.equal(ref.label.split('|').length,5);
  assert.match(ref.url,/^https:/);
 }
});
test('ISL · contexto de 108 pares, tiempos de reinicio, tarjetas de otros jugadores e interrupciones',()=>{
 const details=rows.map(reviewContext);
 assert.equal(details.filter(x=>x.stopped).length,12);
 assert.equal(details.filter(x=>x.short).length,16);
 assert.equal(details.filter(x=>x.setPiece).length,45);
 assert.equal(details.filter(x=>x.restart).length,17);
 assert.equal(details.flatMap(x=>x.between).filter(e=>e[2]==='Yellow Card').length,2);
 assert.equal(rows.filter(r=>r.cue?.reference).length,3);
 for(const key of Object.keys(logContext))assert(rows.some(r=>r.key===key));
 for(const r of rows){
  const {restart,between}=reviewContext(r);
  if(restart){
   assert.equal(restart[1],r.previous[1]);
   assert(r.previous[3]>=restart[3]&&r.previous[3]-restart[3]<=15);
  }
  if(r.cue?.reference)assert.equal(restart[0],r.cue.reference);
  for(const e of between){
   assert(e[3]>=r.end[3]&&e[3]<=r.next[3]);
   if(e[2]==='Yellow Card')assert.notEqual(e[1],r.end[1]);
  }
 }
});
import {foulDetail} from '../fa360/isl-review-evidence.js';
test('ISL · contrastar el receptor de la falta sin confundirlo con quien saca el tiro libre',()=>{
 const sources=JSON.parse(readFileSync(new URL('../data/verified/isl-foul-sources-2026-12-26.json',import.meta.url)));
 const pairs=rows.filter(foulDetail);
 assert.equal(pairs.length,54);
 assert.equal(pairs.filter(r=>!foulDetail(r).conflict).length,53);
 for(const r of pairs){
  const [ref,minute,club,offender,target,,recipient,zone]=sources[r.key],f=foulDetail(r);
  assert.equal(r.end[2],'Foul');
  assert.notEqual(offender,target);
  assert.equal(club,r.team);
  if(['194651-38','194688-13'].includes(r.key)){
   assert.equal(minute*60,r.end[3]);
   assert.equal(foulDetail({...r,end:r.end.map((x,i)=>i===3?x+1:x)}),null);
  }else assert.equal(minute,Math.floor(r.end[3]/60)+1);
  assert.deepEqual([f.player,f.zone,f.url],[recipient,zone,ref==='kerala'?'https://keralablastersfc.in/match-report-cfc-vs-kbfc/':'https://scoretab.in/football/match/'+ref]);
  assert.equal(foulDetail({...r,team:r.end[1]}),null);
 }
 const row=key=>rows.find(r=>r.key===key);
 assert.equal(foulDetail(row('194656-66')).player,'Wayne Vaz');
 assert.equal(row('194656-66').next[4],'Albino');
 assert.equal(report(row('194654-118')).scope,'conflict');
 assert.equal(foulDetail(row('194689-140')).player,'Liston Colaço');
 assert.equal(row('194664-28').cue,undefined);
});
import {reviewExport} from '../fa360/isl-review-notes.js';
test('ISL · faltas al portero y centros previos conservan la decisión pendiente',()=>{
 const keepers=rows.filter(r=>foulDetail(r)?.keeper&&!foulDetail(r).conflict);
 assert.deepEqual(keepers.map(r=>r.key).sort(),['194637-112','194637-118','194641-37','194658-5','194664-28','194679-52','194692-157']);
 assert(keepers.every(r=>!linkedFinish(r)&&foulDetail(r).zone==='own'));
 const jackson=keepers.find(r=>r.key==='194679-52');
 assert.equal(report(jackson).scope,'rebound');
 assert.deepEqual(reviewContext(jackson).delivery,[50,'1499','Cross',2145,'Rahul KP']);
 assert.equal(reviewContext(jackson).gap,3);
 assert.equal(rows.filter(r=>reviewContext(r).delivery).length,5);
 for(const r of rows){
  const cross=reviewContext(r).delivery;
  if(cross)assert(cross[1]===r.previous[1]&&cross[3]<=r.previous[3]&&r.previous[3]-cross[3]<=15);
 }
 assert.equal(foulDetail(rows.find(r=>r.key==='194643-84')).player,'Gaurav Bora');
 const data=reviewExport(rows,r=>linkedFinish(r)?'finish':r.key==='194641-37'?'no':'pending',
  r=>r===jackson||linkedFinish(r)?{control:'duel'}:r.key==='194641-37'?{viewing:'full'}:{});
 assert.equal(data.events.length,2);
 assert.deepEqual(data.events.find(e=>e.id===jackson.key),{id:'194679-52',match:'194679',matchSeconds:2152,candidateTeam:'496',opponent:'1499',verdict:'pending',notes:{control:'duel'}});
});
test('ISL · manos sin receptor y dos centros con contexto adicional',()=>{
 const hands=rows.filter(r=>report(r)?.scope==='handball');
 assert.deepEqual(hands.map(r=>r.key).sort(),['194656-110','194692-169']);
 for(const r of hands){
  assert.equal(foulDetail(r),null);
  assert.equal(r.previous[2],'Cross');
  assert.equal(reviewContext(r).category,'foul');
 }
 assert.equal(rows.filter(r=>report(r)?.scope==='opposingShot'&&r.next[1]!==r.team).length,1);
 assert.equal(rows.filter(r=>report(r)?.scope==='laterFoul'&&r.next[2]==='Foul').length,1);
});
import {preview,broadcast,missingClock} from '../fa360/isl-review-previews.js';
test('ISL · 107 candidatas, 32 referencias previas, 44 guías y 31 búsquedas desde el inicio',()=>{
 const open=rows.filter(r=>!linkedFinish(r));
 assert.equal(open.length,107);
 assert.equal(open.filter(r=>r.cue).length,32);
 assert.equal(open.filter(r=>r.anchor).length,44);
 assert.equal(open.filter(r=>!r.anchor&&!r.cue).length,31);
 assert(!open.find(r=>r.key==='194664-28').anchor);
 for(const r of rows){
  const url=new URL(broadcast(r));
  assert.equal(url.origin,'https://www.youtube.com');
  assert.equal(url.searchParams.get('v'),r.edition);
  if(r.cue)assert.equal(r.cue.edition,r.edition);
  if(r.anchor){
   assert(!r.cue&&!linkedFinish(r)&&r.clubs[r.anchor.team]);
   assert(r.anchor.clock<r.previous[3]);
   assert.equal(r.anchor.clock<2700,r.previous[3]<2700);
  }
  const s=r.cue?.times[0]??r.anchor?.start;
  assert.equal(url.searchParams.get('t'),s==null?null:s+'s');
 }
 assert.equal(broadcast({edition:'oops&list=1'}),undefined);
});
test('ISL · las vistas previas pertenecen a la misma edición y mantienen la duda táctica',()=>{
 const sampled=rows.filter(preview);
 assert.equal(sampled.length,105);
 assert.equal(sampled.filter(r=>r.end[2]==='Foul').length,102);
 assert.deepEqual(rows.filter(r=>!linkedFinish(r)&&!preview(r)).map(r=>r.key),['194640-50','194689-24']);
 assert.equal(sampled.filter(r=>r.cue).length,32);
 assert(rows.filter(r=>r.cue).every(r=>preview(r).labels.some(n=>n>=r.cue.times[0]&&n<=r.cue.times[1])));
 const crosses=rows.filter(r=>reviewContext(r).category==='cross');
 assert.equal(crosses.filter(preview).length,3);
 assert.deepEqual(crosses.filter(missingClock).map(r=>r.key),['194640-50','194689-24']);
 for(const r of crosses.filter(missingClock)){
  assert(!preview(r));
  assert.equal(missingClock(r).split('|').length,5);
 }
 for(const r of sampled){
  assert(!linkedFinish(r)&&!r.confirmed&&!r.source);
  assert(!preview({...r,edition:'invalid'}));
  const {description,labels}=preview(r);
  assert.equal(description.split('|').filter(Boolean).length,5);
  assert(labels.length>1&&labels.every((n,i)=>Number.isInteger(n)&&n>=0&&(!i||labels[i-1]<n)));
 }
});

import {reviewKey,observationKey,canDecide,readLocalVerdict,writeLocalVerdict,resetVerdictForViewingChange,reviewStorageChanged} from '../fa360/isl-review-state.js';
test('ISL · misma regla de veredictos locales, sin revivir decisiones antiguas',()=>{
 const row=rows.find(r=>r.key==='194679-52'),map=new Map();
 const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v)};
 const review=reviewKey(row),observation=observationKey(row);
 assert.ok(reviewStorageChanged(review)&&reviewStorageChanged(observation)&&reviewStorageChanged(null));
 assert.equal(reviewStorageChanged('other'),false);
 for(const viewing of ['','ad','buffer','stills','partial','unknown']){
  storage.setItem(observation,JSON.stringify({viewing}));
  for(const verdict of ['yes','no']){
   storage.setItem(review,verdict); // legacy verdict made without the full sequence
   assert.equal(canDecide(row,storage),false);
   assert.equal(readLocalVerdict(row,storage),'pending');
   assert.equal(writeLocalVerdict(row,verdict,storage),false);
  }
  resetVerdictForViewingChange(row,'full',storage);
  storage.setItem(observation,JSON.stringify({viewing:'full'}));
  assert.equal(readLocalVerdict(row,storage),'pending');
 }
 storage.setItem(observation,JSON.stringify({viewing:'full'}));
 for(const verdict of ['yes','no']){
  assert.equal(writeLocalVerdict(row,verdict,storage),true);
  assert.equal(readLocalVerdict(row,storage),verdict);
 }
 resetVerdictForViewingChange(row,'partial',storage);
 storage.setItem(observation,JSON.stringify({viewing:'partial'}));
 assert.equal(readLocalVerdict(row,storage),'pending');
 assert.equal(storage.getItem(review),'pending');
 assert.equal(writeLocalVerdict(row,'pending',storage),true);
 storage.setItem(observation,'malformed');
 storage.setItem(review,'yes');
 assert.equal(readLocalVerdict(row,storage),'pending');
 assert.equal(writeLocalVerdict(row,'yes',storage),false);
 map.delete(observation);
 assert.equal(readLocalVerdict(row,storage),'pending');
 const broken={getItem(){throw Error('unavailable')},setItem(){throw Error('unavailable')}};
 assert.equal(readLocalVerdict(row,broken),'pending');
 assert.equal(writeLocalVerdict(row,'yes',broken),false);
});
test('ISL · exportar excluye un veredicto previo sin secuencia completa',()=>{
 const row=rows.find(r=>r.key==='194679-52');
 for(const viewing of ['ad','buffer','stills','partial','']){
  const report=reviewExport([row],()=> 'yes',()=>({viewing}));
  assert.equal(report.events[0].verdict,'pending');
 }
 assert.equal(reviewExport([row],()=> 'no',()=>({})).events.length,0);
 assert.equal(reviewExport([row],()=> 'no',()=>({viewing:'full'})).events[0].verdict,'no');
});

import {alternatives} from '../fa360/isl-review-editions.js';
test('ISL · 107 jugadas en 49 partidos con alternativa, sin copiar el reloj de otra edición',()=>{
 const open=rows.filter(r=>!linkedFinish(r)),feeds=new Map();
 const catalog=JSON.parse(readFileSync(new URL('../data/verified/isl-streams.json',import.meta.url))).matches;
 for(const row of open){
  const entry=catalog.find(m=>m.video===row.edition);
  assert.deepEqual([entry.video,entry.date,entry.home,entry.away],[row.edition,row.date,row.clubs[row.home],row.clubs[row.away]]);
  assert.deepEqual(alternatives({...row,edition:'otra'}),[]);
  const list=alternatives(row);
  assert.ok(list.length>0&&list.length<=2);
  assert.equal(new Set(list.map(x=>x.id)).size,list.length);
  for(const {id,href,marks} of list){
   const url=new URL(href);
   assert.equal(url.origin,'https://www.youtube.com');
   assert.equal(url.searchParams.get('v'),id);
   assert(!catalog.some(m=>m.video===id));
   if(feeds.has(id))assert.equal(feeds.get(id),row.match);
   feeds.set(id,row.match);
   if(row.key==='194640-50'&&id==='R6Rj00R4Mcs'){
    assert.equal(url.searchParams.get('t'),'4109s');assert.deepEqual(marks,[4109,4121,4133,4144]);
   }else if(row.key==='194653-4'&&id==='eyp-0lqcYeE'){
    assert.equal(url.searchParams.get('t'),'1313s');assert.deepEqual(marks,[1313,1322,1331,1339]);
   }else if(row.key==='194689-24'&&id==='6k4nJwr_Z-g'){
    assert.equal(url.searchParams.get('t'),'2445s');assert.deepEqual(marks,[2445,2455,2474,2483]);
   }else{assert.equal(url.searchParams.has('t'),false);assert.deepEqual(marks,[])}
  }
 }
 assert.equal(new Set(feeds.values()).size,49);assert.equal(feeds.size,97);
 assert.equal(open.filter(r=>!r.cue&&preview(r)&&r.key!=='194664-28').length,72);
});

import {narration} from '../fa360/isl-review-narration.js';
test('ISL · marcas del comentario en inglés por emisión, sin veredictos ni cambio de reloj',()=>{
 const flagged=rows.filter(narration);
 assert.equal(flagged.length,21);
 assert.deepEqual(flagged.filter(r=>narration(r).priority).map(r=>r.key).sort(),['194638-5','194638-92','194648-101','194648-26','194653-4','194672-38']);
 assert.deepEqual(flagged.filter(r=>r.end[2]==='Cross').map(r=>r.key).sort(),['194638-5','194648-26','194672-8']);
 assert.equal(new Set(flagged.map(x=>x.edition)).size,11);
 for(const r of flagged){
  const original=JSON.stringify(r);
  const {start,end,question}=narration(r);
  assert.ok(Number.isInteger(start)&&Number.isInteger(end)&&start>0&&start<end&&end-start<=30);
  assert.equal(question.split('|').filter(x=>x.trim()).length,5);
  assert.equal(narration({...r,edition:'different'}),null);
  assert.equal(narration({...r,match:'000000'}),null);
  const recoded=structuredClone(r);recoded.end[2]=r.end[2]==='Foul'?'Cross':'Foul';
  assert.equal(narration(recoded),null);
  const changed=structuredClone(r);changed.end[3]++;
  assert.equal(narration(changed),null);
  assert.ok(!linkedFinish(r));
  assert.equal(JSON.stringify(r),original);
 }
 assert.equal(rows.filter(r=>!linkedFinish(r)).length,107);
});

import {localTarget,originSeconds} from '../fa360/isl-review-local.js';
test('ISL · referencias locales separadas por tipo y emisión, sin extrapolar los fotogramas',()=>{
 const open=rows.filter(r=>!linkedFinish(r)),counts={},goa={};
 for(const r of open){
  const target=localTarget(r,r.edition,0,12000);
  assert.equal(localTarget(r,r.edition+'x',0,12000),null);
  if(!target){
   assert.ok(['194640-50','194664-28','194689-24'].includes(r.key));
   continue;
  }
  const {kind,start,end}=target;
  counts[kind]=(counts[kind]||0)+1;
  if(r.clubs[496])goa[kind]=(goa[kind]||0)+1;
  assert.equal(localTarget(r,r.edition,start+1,12000),null);
  if(kind==='still'){
   assert.equal(start,preview(r).labels[0]);
   assert.equal(end,undefined);
   assert.equal(localTarget(r,r.edition,0,start),null);
  }else{
   assert.ok(end>start&&end-start<=30);
   assert.equal(localTarget(r,r.edition,start,end-start-0.1),null);
   assert.deepEqual(localTarget(r,r.edition,start,end-start),{kind,start:0,end:end-start});
  }
 }
 assert.deepEqual(counts,{previous:24,still:59,commentary:21});
 assert.deepEqual(goa,{previous:2,still:5,commentary:11});
});
test('ISL · el fragmento conserva su propio reloj y exige la referencia completa',()=>{
 const row=rows.find(r=>r.key==='194653-4');
 assert.equal(originSeconds('01:00:02'),3602);
 for(const value of ['-1:00:00','1:60:04','0:00:60','2:00','', '12:34:56.3'])
  assert.equal(originSeconds(value),null);
 for(const origin of [null,NaN,-1,2.1,1323])assert.equal(localTarget(row,row.edition,origin,900),null);
 for(const duration of [0,NaN,Infinity,149.99])assert.equal(localTarget(row,row.edition,1200,duration),null);
 assert.deepEqual(localTarget(row,row.edition,originSeconds('0:20:00'),900),{kind:'commentary',start:122,end:150});
});
