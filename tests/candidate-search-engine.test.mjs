import test from "node:test";
import assert from "node:assert/strict";
import {searchCandidates,metricDefinitions,metricGroup,candidateKey} from "../fa360/candidate-search-engine.js";
const player=(id,extra={})=>({id,name:"Jugador "+id,source:"PitchAPI",competition:"ISL",season:"2026/27",scope:"sample",asOf:"session",minutesDefinition:"same",minutes:900,appearances:10,teams:[{id:"A",name:"Club A"}],metrics:{passes:500,recoveries:50},coverage:{passes:10,recoveries:10},metricDefinitions:{passes:["passes"],recoveries:["recoveries"]},...extra});
const group=metricGroup(player("a"),"passes").key;
const threshold={metric:"passes",group,direction:"min",threshold:45};
const run=(players,extra={})=>searchCandidates(players,{roleId:"dm-organizer",criteria:[threshold],...extra});
test("encuentra candidatos con valor real, separa ausencia e incumplimiento",()=>{
 const a=player("a"),b=player("b",{metrics:{passes:300}}),c=player("c",{metrics:{recoveries:30}});
 const out=run([a,b,c]);assert.deepEqual(out.counts,{included:1,pending:1,excluded:1});
 assert.deepEqual(out.found.map(r=>[r.player.id,r.status]),[["a","included"],["b","excluded"],["c","pending"]]);
});
test("una definición diferente o una cobertura parcial no se trata como cero",()=>{
 const b=player("b",{metricDefinitions:{passes:["another"]}}),c=player("c",{coverage:{passes:9}});
 const d=player("d",{minutesDefinition:"other"});
 const out=run([player("a"),b,c,d]);assert.equal(out.counts.pending,3);
 assert.ok(out.found.filter(r=>r.status==="pending").every(r=>r.checks[0].value===null));
});
test("los umbrales no se aplican a métricas ajenas al perfil ni se duplican",()=>{
 assert.throws(()=>run([player("a")],{criteria:[{...threshold,metric:"xg"}]}),/Criterios/);
 assert.throws(()=>run([player("a")],{criteria:[threshold,threshold]}),/Criterios/);
 assert.throws(()=>run([player("a")],{criteria:[{...threshold,group:"other"}]}),/definición/);
});
test("un mínimo elegido de minutos es explícito y no acredita la temporada completa",()=>{
 const out=run([player("a"),player("b",{minutes:100}),player("c",{minutes:null})],{minimumMinutes:450,criteria:[]});
 assert.deepEqual(out.counts,{included:1,pending:1,excluded:1});
 assert.equal(out.criteriaCount,1);
});
test("cero registrado y requisito máximo se interpretan correctamente",()=>{
 const p=player("a",{metrics:{passes:0}});
 const out=run([p],{criteria:[{...threshold,direction:"max",threshold:0}]});
 assert.equal(out.found[0].checks[0].value,0);assert.equal(out.counts.included,1);
});
test("búsqueda por nombre o ID sin distinguir tildes y por clubes observados",()=>{
 const a=player("a",{name:"Ángel Fernández",teams:[{id:"A",name:"Club A"},{id:"B",name:"Club B"}]});
 const b=player("b",{name:"Otro"});
 const out=run([b,a],{query:"angel fernandez",clubId:"B"});
 assert.equal(out.found.length,1);assert.equal(out.found[0].key,candidateKey(a));
});
test("no mezcla temporadas, cortes ni muestras y rechaza duplicados",()=>{
 for(const patch of [{season:"2021/22"},{asOf:"other"},{competition:"other"},{scope:"other"}]){
  assert.throws(()=>run([player("a"),player("b",patch)]),/comunes/);
 }
 assert.throws(()=>run([player("a"),player("a")]),/duplicado/);
});
test("el dato avanzado ausente no reduce la inclusión por requisitos básicos",()=>{
 const a=player("a"),b=player("b",{metrics:{passes:600,xg:4},coverage:{passes:10,xg:10},metricDefinitions:{passes:["passes"],xg:["xg"]}});
 const out=run([a,b]);assert.equal(out.counts.included,2);assert.equal(out.found[0].player.id,"a");
 assert.equal(out.criteriaCount,1);
});
test("sin requisitos se devuelve lista alfabética, no valoración ni rol confirmado",()=>{
 const out=run([player("z"),player("a")],{criteria:[]});assert.equal(out.criteriaCount,0);
 assert.deepEqual(out.found.map(x=>x.player.id),["a","z"]);assert.equal(out.found[0].player.role,undefined);
});
test("las definiciones se agrupan por exposición, y los datos incompletos no habilitan un umbral",()=>{
 const groups=metricDefinitions([player("a"),player("b",{minutesDefinition:"other"}),player("c",{coverage:{passes:1}})],"passes");
 assert.equal(groups.length,2);assert.equal(groups.reduce((sum,g)=>sum+g.records,0),2);
});
