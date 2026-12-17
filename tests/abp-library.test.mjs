import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {actions,playlist,windows,broadcasts} from "../fa360/abp-library.js";
const matches=JSON.parse(readFileSync(new URL("../data/verified/isl-advanced-spatial-2026-12-16.json",import.meta.url))).matches;
test("ABP · tiempos independientes del minuto y sin duplicar registros",()=>{
 const teams=new Set(matches.flatMap(m=>[m.home.id,m.away.id]));
 const rows=[...teams].flatMap(t=>actions(matches,t,"","for"));
 assert.equal(rows.filter(r=>r.minute!=null).length,371);
 assert.equal(playlist(rows).length,21);
 assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
 for(const [id,byId] of Object.entries(windows)){
  assert.match(broadcasts[id],/^[A-Za-z0-9_-]{11}$/);
  for(const [shot,[start,end]] of Object.entries(byId)){
   assert.ok(rows.some(r=>r.match.id===id&&r.id===shot));
   assert.ok(start>0&&end>start&&end-start<=30);
  }
 }
 for(const team of teams){
  for(const r of actions(matches,team,"","against"))assert.notEqual(r.teamId,team);
 }
});