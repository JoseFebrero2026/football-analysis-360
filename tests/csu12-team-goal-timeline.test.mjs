/* CSU12 - Cronologías de goles verificadas: cobertura por equipo, sin extrapolación. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {goalEvidenceForClub} from "../fa360/isl-team-goal-timeline.js";

const goals=JSON.parse(fs.readFileSync(new URL("../data/verified/isl-goal-events-2026-12-06.json",import.meta.url),"utf8"));
const totals=JSON.parse(fs.readFileSync(new URL("../data/verified/isl-club-totals-2026-12-07.json",import.meta.url),"utf8"));
const html=fs.readFileSync(new URL("../demo-csu5.html",import.meta.url),"utf8");
const css=fs.readFileSync(new URL("../assets/fa360-current-rival.css",import.meta.url),"utf8");
const js=fs.readFileSync(new URL("../fa360/isl-team-goal-timeline.js",import.meta.url),"utf8");

test("Odisha tiene cinco actas oficiales y todos sus goles al corte",()=>{
 const r=goalEvidenceForClub(goals,totals,"1499");
 assert.equal(r.played,5);
 assert.equal(r.games,5);
 assert.equal(r.complete,true);
 assert.deepEqual(r.summary.bins.map(b=>b.for),[2,0,0,2,0,1]);
 assert.deepEqual(r.summary.bins.map(b=>b.against),[3,0,0,1,1,3]);
});
test("NorthEast NO confunde tres cronologías con sus nueve partidos",()=>{
 const r=goalEvidenceForClub(goals,totals,"504");
 assert.equal(r.played,9);
 assert.equal(r.games,3);
 assert.equal(r.complete,false);
 assert.equal(r.summary.gf,1);
 assert.equal(r.summary.ga,4);
});
test("Goa completa siete partidos al mismo corte que Odisha",()=>{
 const r=goalEvidenceForClub(goals,totals,"496");
 assert.deepEqual([r.games,r.played,r.complete,r.summary.gf,r.summary.ga],[7,7,true,10,8]);
 assert.deepEqual(r.summary.bins.map(b=>b.for),[1,1,1,0,3,4]);
 assert.deepEqual(r.summary.bins.map(b=>b.against),[1,0,1,3,1,2]);
});
test("Club sin actas presenta ausencia, nunca cero goles",()=>{
 const east=goalEvidenceForClub(goals,totals,"1102");
 assert.equal(east.games,0);
 assert.equal(east.summary,null);
 assert.equal(east.complete,false);
 assert.equal(east.club.gf,14);
});
test("Rechaza temporada, corte, discrepancia de gol e ID inexistente",()=>{
 const clone=()=>structuredClone(totals);
 let d=clone();d.season="2021/22";assert.throws(()=>goalEvidenceForClub(goals,d,"1499"));
 d=clone();d.results_cutoff="2026-12-05";assert.throws(()=>goalEvidenceForClub(goals,d,"1499"));
 d=clone();d.clubs.find(c=>c.isl_club_id==="1499").gf=4;assert.throws(()=>goalEvidenceForClub(goals,d,"1499"));
 assert.equal(goalEvidenceForClub(goals,totals,"999999"),null);
});
test("Comparativa incluye cronologías de clubes y muestra fuentes con N/D",()=>{
 assert.match(html,/id="compareGoalTimeline"/);
 assert.match(html,/type="module" src="\.\/fa360\/isl-team-goal-timeline\.js/);
 assert.match(js,/compareClubA","compareClubB/);
 assert.match(js,/MUESTRA PARCIAL/);
 assert.match(js,/N\/D/);
 assert.match(js,/No hay partidos con minutos de gol documentados/);
 assert.match(css,/\.compare-goal-grid/);
});
