import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {validateOfficialGoals,clubGoalSummary,reconcileGoalArchive,referenceMatches,goalBin,nextFixtureForClub} from "../fa360/isl-current-goals-engine.js";
const s=JSON.parse(fs.readFileSync(new URL("../data/verified/isl-goal-events-2026-12-06.json",import.meta.url),"utf8"));
const clone=()=>JSON.parse(JSON.stringify(s));
const archive=(matches=[])=>({schema:"fa360.league-v1",competition:s.competition,season:s.season,updated_at:"2026-12-05T19:32:45Z",matches});
const row=m=>({id:"archive-"+m.id,league:s.competition,season:s.season,date:m.date,home:m.home==="FC Goa"?"FC GOA":m.home,away:m.away==="Churchill Brothers SC"?"Churchill Brothers":m.away,home_goals:m.homeGoals,away_goals:m.awayGoals});
test("quince fichas oficiales, 44 goles conciliados y corte conservado",()=>{const v=validateOfficialGoals(s);assert.equal(v.matches.length,15);assert.equal(v.matches.reduce((n,m)=>n+m.goals.length,0),44);assert.equal(v.checkedOn,"2026-12-06");assert.ok(v.matches.every(m=>m.date<=v.checkedOn))});
test("Odisha: cinco partidos y cinco a favor, ocho en contra, franjas correctas",()=>{const r=clubGoalSummary(s,"Odisha FC");assert.deepEqual([r.matches.length,r.wins,r.draws,r.losses,r.gf,r.ga,r.points],[5,0,2,3,5,8,2]);assert.deepEqual(r.bins.map(b=>b.for),[2,0,0,2,0,1]);assert.deepEqual(r.bins.map(b=>b.against),[3,0,0,1,1,3]);assert.equal(r.firstConceded,3);assert.equal(r.firstScored,1);assert.equal(r.noGoals,1);assert.equal(r.ownGoals,1);assert.deepEqual(r.scorers.map(p=>[p.name,p.goals]),[["Éverton",2],["Mahmoud Eid",1],["Thoiba",1]]);assert.ok(referenceMatches(r,s.reference))});
test("un gol en propia puerta no se atribuye al goleador del beneficiario",()=>{assert.equal(clubGoalSummary(s,"Inter Kashi").ownGoals,1);assert.equal(clubGoalSummary(s,"Odisha FC").scorers.some(p=>p.name.includes("Pratik")),false)});
test("descuento permanece en la mitad que corresponde",()=>{assert.equal(goalBin({minute:45,added:6}),2);assert.equal(goalBin({minute:90,added:7}),5);assert.equal(goalBin({minute:15,added:0}),0)});
test("rechaza marcadores incompatibles, duplicados y fuentes no oficiales",()=>{for(const modify of [v=>v.matches[0].goals.pop(),v=>v.matches.push(v.matches[0]),v=>v.matches[0].source="https://example.com",v=>v.matches[0].goals[0].added=5,v=>v.matches[0].goals[0].side="away",v=>v.matches[0].date="2026-12-07"]){const v=clone();modify(v);assert.throws(()=>validateOfficialGoals(v))}});
test("concilia cinco coincidencias y diez adiciones sin escribir; no duplica alias",()=>{const a=archive(s.matches.slice(0,5).map(row)),r=reconcileGoalArchive(a,s);assert.equal(r.archived,5);assert.equal(r.matched.length,5);assert.equal(r.added.length,10);assert.equal(r.total,15);assert.equal(a.matches.length,5);const all=reconcileGoalArchive(archive(s.matches.map(row)),s);assert.equal(all.total,15);assert.equal(all.added.length,0)});
test("discrepancia de marcador bloquea consolidación y nunca corrige el archivo",()=>{const a=archive([{...row(s.matches[0]),home_goals:7}]),r=reconcileGoalArchive(a,s);assert.equal(r.conflicts.length,1);assert.equal(r.rows,null);assert.equal(r.total,null);assert.equal(a.matches[0].home_goals,7)});
test("Goa completa el corte de siete partidos sin ampliar a fechas posteriores",()=>{
 const r=clubGoalSummary(s,"FC GOA");
 assert.deepEqual([r.matches.length,r.wins,r.draws,r.losses,r.gf,r.ga,r.points],[7,3,2,2,10,8,11]);
 assert.deepEqual(r.scorers.map(p=>[p.name,p.goals]),[["Chiki Borrego",4],["Muhammed Nemil",3],["Franchu",2],["Álex Vallejo",1]]);
 assert.equal(referenceMatches(r,s.reference),false);
 assert.ok(referenceMatches(r,s.references.find(x=>x.club==="FC Goa")));
 assert.equal(clubGoalSummary(s,"Club desconocido"),null);
});
test("los alias conservan el nombre recibido sin duplicar goleadores",()=>{
 const goals=s.matches.flatMap(m=>m.goals);
 assert.equal(goals.filter(g=>g.sourceScorer==="Chiki"&&g.scorer==="Chiki Borrego").length,3);
 assert.ok(goals.some(g=>g.sourceScorer==="Nebojša Kosović"&&g.scorer==="Nebojsa Kosovic"));
 const kosovic=clubGoalSummary(s,"Kerala Blasters FC").scorers.filter(p=>p.name.toLowerCase().includes("kos"));
 assert.deepEqual(kosovic,[{name:"Nebojsa Kosovic",goals:2}]);
 for(const reference of s.references){
  assert.equal(reference.checkedOn,s.checkedOn);
  assert.ok(referenceMatches(clubGoalSummary(s,reference.club),reference));
 }
});
test("piloto y portada enlazan a la evidencia actual separada del histórico",()=>{const pilot=fs.readFileSync(new URL("../piloto-isl.html",import.meta.url),"utf8"),home=fs.readFileSync(new URL("../presentacion-csu14.html",import.meta.url),"utf8");assert.match(pilot,/id="actualidad"/);assert.match(pilot,/isl-current-goals-view\.js/);assert.match(home,/piloto-isl\.html/);assert.match(home,/Seguimiento de equipos/);assert.match(pilot,/id="analisis-visual-actual"/);assert.match(pilot,/histórico pertenece a los futbolistas/);assert.doesNotMatch(pilot,/StatsBomb Open Data 2021\/22/)});

test("Próximo partido documentado solo para uno de sus dos clubes, nunca NorthEast ni Mumbai",()=>{
 const fixture=nextFixtureForClub(s,"Odisha FC","2026-12-08");
 assert.deepEqual(fixture,s.next);
 assert.deepEqual(nextFixtureForClub(s,"FC GOA","2026-12-08"),s.next);
 for(const other of ["NorthEast United FC","Mumbai City FC","Bengaluru FC","", "Kerala Blasters FC"])
  assert.equal(nextFixtureForClub(s,other,"2026-12-08"),null);
 assert.equal(nextFixtureForClub(s,"Odisha FC","2026-12-09"),null,"Sin hora de inicio y estado, el encuentro de hoy NO se asegura como próximo");
 assert.equal(nextFixtureForClub(s,"FC Goa","2026-12-09"),null,"El mismo día queda N/D para ambos participantes");
 assert.equal(nextFixtureForClub(s,"Odisha FC","2026-12-10"),null,"Encuentro ya pasado no es próximo");
});
test("Piloto ISL nunca presenta el siguiente partido fijo, ni preselecciona Odisha en cronología",()=>{
 const view=fs.readFileSync(new URL("../fa360/isl-current-goals-view.js",import.meta.url),"utf8");
 assert.match(view,/getElementById\("currentClub"\)/);
 assert.match(view,/mainSelect\?\.addEventListener\("change",render\)/);
 assert.match(view,/nextFixtureForClub\(snapshot,selected/);
 assert.doesNotMatch(view,/select.value="Odisha FC"/);
 assert.doesNotMatch(view,/snapshot\.next\.home\+" — "\+snapshot\.next\.away/);
});
