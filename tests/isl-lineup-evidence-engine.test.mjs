import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {studyLineups} from "../fa360/isl-lineup-evidence-engine.js";
const read=p=>JSON.parse(fs.readFileSync(new URL("../data/verified/"+p,import.meta.url),"utf8"));
const s=()=>read("odisha-lineups-2026-12-06.json"),g=read("isl-goal-events-2026-12-06.json");
test("cinco listas, cuatro cronologías, veinte cambios y trece desde minuto 76",()=>{const r=studyLineups(s(),g);assert.equal(r.rows.length,5);assert.equal(r.observedChanges,4);assert.equal(r.totalChanges,20);assert.equal(r.lateChanges,13);assert.equal(r.statMatches,4)});
test("dos discrepancias de sistema bloquean esquema espacial",()=>{const r=studyLineups(s(),g);assert.equal(r.disagreements,2);assert.equal(r.rows[2].lines,null);assert.equal(r.rows[4].lines,null);assert.deepEqual(r.rows[0].lines.map(x=>x.length),[1,4,2,3,1]);assert.deepEqual(r.rows[3].lines.map(x=>x.length),[1,3,4,3])});
test("lista sin cronología no se interpreta como cero",()=>{const r=studyLineups(s(),g);assert.equal(r.rows[2].changes,null);assert.equal(r.rows[4].stats,null)});
test("score context deriva de cronología oficial y no inventa marcadores",()=>{const r=studyLineups(s(),g);assert.deepEqual(r.rows[1].changes[1].score,[1,0]);assert.deepEqual(r.rows[3].changes[1].score,[2,2]);assert.deepEqual(r.rows[3].changes.at(-1).score,[2,3])});
test("sustitución inválida y once duplicado bloquean publicación",()=>{for(const modify of [v=>v.matches[0].xi[1]=55,v=>v.matches[0].changes[0].out=8,v=>v.matches[0].changes[0].into=55,v=>v.matches[0].id="otro",v=>v.matches[0].forms[0].rows[0]=[34]]){const v=s();modify(v);assert.throws(()=>studyLineups(v,g))}});
test("no combina cifras secundarias discrepantes ni las etiqueta como oficiales",()=>{const r=studyLineups(s(),g);assert.deepEqual(r.rows[0].stats.values.shots,[9,16]);assert.deepEqual(r.rows[0].otherStats[0].values.shots,[11,17]);const v=s();v.matches[0].stats.source.kind="official";assert.throws(()=>studyLineups(v,g));const w=s();w.matches[0].stats.values.onTarget=[100,5];assert.throws(()=>studyLineups(w,g))});
test("frecuencia usa listas registradas y no minutos inferidos",()=>{const r=studyLineups(s(),g);assert.equal(r.frequency.find(x=>x.number===55).listed,5);assert.equal(r.frequency.find(x=>x.number===66).listed,5);assert.equal(r.frequency.find(x=>x.number===24).listed,5);assert.equal(r.frequency.find(x=>x.number===29).listed,5);assert.equal(r.frequency.find(x=>x.number===93).listed,5);assert.equal(r.frequency.find(x=>x.number===55).minutes,undefined)});
test("piloto enlaza el nuevo estudio separado",()=>{const h=fs.readFileSync(new URL("../piloto-isl.html",import.meta.url),"utf8");assert.match(h,/id="odishaStructure"/);assert.match(h,/isl-lineup-evidence-view\.js/)});

test("frecuencias de sistemas y empate con referencia oficial, sin posiciones ficticias",()=>{
 const rows=studyLineups(s(),g).rows;
 assert.equal(rows[2].consensusSystem,null);
 assert.equal(rows[2].preferredSystem,"4-3-3");
 assert.equal(rows[4].consensusSystem,null);
 assert.equal(rows[4].preferredSystem,"4-3-3");
 assert.deepEqual(rows[4].systemVotes,{"4-3-3":1,"4-4-2":1,"4-2-3-1":1});
 assert.equal(rows[4].lines,null);
 const d=s();
 d.matches[4].forms.push({...d.matches[4].forms[1],source:{...d.matches[4].forms[1].source,label:"Otra publicación"}});
 const majority=studyLineups(d,g).rows[4];
 assert.equal(majority.consensusSystem,"4-4-2");
 assert.equal(majority.lines,null);
});
