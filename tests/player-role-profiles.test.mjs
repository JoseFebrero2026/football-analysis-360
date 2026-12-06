import test from "node:test";
import assert from "node:assert/strict";
import {ROLE_PROFILES,getRoleProfile,compareRole,selectedIds} from "../fa360/player-role-profiles.js";
import {CORE,ADVANCED} from "../fa360/player-comparison-policy.js";
import {METRICS} from "../fa360/player-season-engine.js";
const row=(id,extra={})=>({id,source:"PitchAPI",competition:"ISL",season:"2026/27",scope:"sample",asOf:"session",minutesDefinition:"same",minutes:900,appearances:10,metrics:{passes:500,goals:1,recoveries:40,interceptions:20},coverage:{passes:10,goals:10,recoveries:10,interceptions:10},metricDefinitions:{passes:["passes"],goals:["goals"],recoveries:["recoveries"],interceptions:["interceptions"]},...extra});
test("17 roles diferenciados y un perfil general, con métricas conocidas y sin duplicados",()=>{
 assert.equal(ROLE_PROFILES.length,18);
 assert.equal(new Set(ROLE_PROFILES.map(p=>p.id)).size,ROLE_PROFILES.length);
 const valid=new Set(METRICS.map(m=>m.key));
 for(const p of ROLE_PROFILES){
  const keys=[...p.base,...p.advanced];
  assert.equal(new Set(keys).size,keys.length,p.id);
  assert.ok(keys.every(k=>valid.has(k)),p.id);
  assert.ok(p.base.length>0&&p.visuals.length>0&&p.reading,p.id);
  assert.ok(p.base.every(k=>CORE.includes(k)),p.id);
  assert.ok(p.advanced.every(k=>ADVANCED.includes(k)),p.id);
 }
});
test("general conserva exactamente la base común y avanzada",()=>{
 const p=getRoleProfile("general");assert.deepEqual(p.base,CORE);assert.deepEqual(p.advanced,ADVANCED);
});
test("seleccionar un rol no modifica los valores ni certifica una posición",()=>{
 const a=row("a"),b=row("b");
 const before=JSON.stringify([a,b]);
 const m=compareRole([a,b],"dm-organizer");
 assert.equal(m.roleVerified,false);assert.equal(m.base.assessmentEligible,false);
 assert.equal(JSON.stringify([a,b]),before);assert.equal(m.base.rows.find(x=>x.key==="passes").cells[0].value,50);
});
test("cada función prioriza indicadores distintos, sin premiar disponibilidad de datos",()=>{
 const a=row("a"),b=row("b"),players=[a,b];
 const def=compareRole(players,"cb-defence"),build=compareRole(players,"cb-build");
 assert.ok(!def.base.rows.some(r=>r.key==="passes"));
 assert.ok(build.base.rows.some(r=>r.key==="passes"));
 assert.equal(def.base.rows.find(r=>r.key==="tackles").cells[0].value,null);
 assert.equal(build.advanced.common,0);
});
test("protección de portería no se infiere de los pases",()=>{
 const m=compareRole([row("a"),row("b")],"gk-protection");
 assert.ok(m.profile.missing.some(x=>x.includes("Paradas")));
 assert.equal(m.base.rows.length,1);assert.equal(m.base.rows[0].key,"passes");
 assert.equal(m.comparisonOnly,true);assert.equal(m.roleVerified,false);
});
test("roles elegidos no eluden controles de equivalencia ni de temporada",()=>{
 const m=compareRole([row("a"),row("b",{season:"2021/22"})],"dm-organizer");
 assert.equal(m.base.common,0);assert.equal(m.advanced.common,0);
 assert.throws(()=>getRoleProfile("unknown"),/no reconocido/);
});
test("comparación flexible de dos a cinco jugadores únicos; ignora campos inactivos",()=>{
 assert.deepEqual(selectedIds(["a","b","a","",""],2),["a","b"]);
 assert.deepEqual(selectedIds(["a","b","c","d","e"],5),["a","b","c","d","e"]);
 for(const [ids,n] of [[["a","a"],2],[["a",""],2],[["a"],2],[["a","b"],1],[["a","b","c","d","e","f"],6]])assert.equal(selectedIds(ids,n),null);
});
