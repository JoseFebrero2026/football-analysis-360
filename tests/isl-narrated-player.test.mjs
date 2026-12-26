import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clips} from '../fa360/isl-session.js';
import {localTarget} from '../fa360/isl-review-local.js';
const data=JSON.parse(readFileSync(new URL('../data/verified/isl-review-index-2026-12-26.json',import.meta.url)));
test('ISL · una sesión por emisión y los mismos 26 intervalos en local y en línea',()=>{
 const rows=clips(data);
 assert.equal(rows.length,26);
 assert.equal(rows.filter(r=>r.priority).length,6);
 assert.equal(rows.filter(r=>r.goa).length,13);
 assert.equal(new Set(rows.map(r=>r.key)).size,26);
 assert.equal(new Set(rows.map(r=>r.video)).size,14);
 assert.equal(rows.filter((r,i)=>r.video!==rows[i-1]?.video).length,14);
 for(const row of rows){
  const r=data.rows.find(r=>r.key===row.key),[start,end]=row.times;
  assert.deepEqual(localTarget(r,row.video,0,10000),{kind:'commentary',start,end});
  assert.ok(end-start<=30&&end>start);
  assert.deepEqual(clips({...data,rows:[{...r,edition:'00000000000'}]}),[]);
 }
});
