import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {actions,playlist,windows,broadcasts,cut,goalLabel} from "../fa360/abp-library.js";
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
test("Cortes de 30 s como máximo · final por referencia y sentido del gol",()=>{
 assert.deepEqual(cut(100,111),[100,119]);
 assert.deepEqual(cut(100,127),[100,130]);
 assert.throws(()=>cut(100,130));
 const rows=playlist(actions(matches,"496"));
 for(const {times:[start,end]} of rows)assert.ok(end>start&&end-start<=30);
 assert.equal(goalLabel({goal:true,side:"for",ownGoal:true}),"GOL EN CONTRA");
 assert.equal(goalLabel({goal:false,side:"against"}),"");
});