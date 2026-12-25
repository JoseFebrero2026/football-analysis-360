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
 assert.equal(rows.filter(r=>r.cue).length,29);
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
