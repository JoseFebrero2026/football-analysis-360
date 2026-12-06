import test from "node:test";
import assert from "node:assert/strict";
import {fitContext,normalizeFitModel,evaluateTacticalFit,buildFitReport} from "../fa360/player-tactical-fit-engine.js";
import {metricGroup} from "../fa360/candidate-search-engine.js";
const season="2026/2027",asOf="2026-12-06T16:00:00.000Z",now="2026-12-06T18:00:00.000Z";
const p=(id,extra={})=>({id,name:"Prueba "+id,source:"PitchAPI",competition:"IND_1_super-league",season,asOf,scope:"stored-match-sample",minutesDefinition:"PitchAPI:observed-match-minutes:v1",teams:[{id:"t_a",name:"A"}],minutes:900,appearances:10,metrics:{passes:500,goals:0},coverage:{passes:10,goals:10},metricDefinitions:{passes:["passes"],goals:["goals"]},...extra});
const a=p("p_1"),b=p("p_2"),group=metricGroup(a,"passes").key;
const demand={phase:"build",priority:"essential",requirement:"Ofrecer apoyo en inicio"};
const criterion={phase:"build",priority:"essential",metric:"passes",group,direction:"min",threshold:45};
const model={target:"Equipo de prueba",system:"1-4-3-3",function:"Mediocentro de apoyo",demands:[demand],criteria:[criterion]};
const rev=(playerId,state="supports",evidence="Partido X · 14:30")=>({phase:demand.phase,requirement:demand.requirement,playerId,state,evidence});
const evaluate=(players=[a,b],opts={})=>evaluateTacticalFit(players,{model,roleId:"dm-organizer",...opts});
test("el contexto exige identidades y misma temporada, consulta y exposición",()=>{
 assert.equal(fitContext([a,b]).season,season);
 for(const ps of [[a],[a,a],[a,{...b,asOf:now}],[a,{...b,source:"StatsBomb"}],[a,{...b,minutes:0}]])assert.throws(()=>fitContext(ps));
});
test("requisitos son explícitos y no se presume el modelo de juego",()=>{
 for(const patch of [{target:""},{system:""},{function:""},{demands:[],criteria:[]},{criteria:[{...criterion,threshold:NaN}]},{criteria:[{...criterion,group:"fake"}]},{demands:[demand,demand]}])assert.throws(()=>normalizeFitModel({...model,...patch},[a,b],"dm-organizer"));
 assert.throws(()=>normalizeFitModel({...model,criteria:[{...criterion,metric:"goals"}]},[a,b],"dm-organizer"));
});
test("umbral cumplido y evidencia táctica pendiente se mantienen separados",()=>{
 const r=evaluate(),x=r.candidates[0];
 assert.equal(x.checks[0].state,"pass");assert.equal(x.checks[0].value,50);assert.equal(x.checks[1].state,"unreviewed");assert.equal(x.verdict,"pending");assert.equal(x.pending,1);
});
test("ausencia o definición distinta no equivale a incumplimiento",()=>{
 for(const extra of [{coverage:{passes:9}},{metricDefinitions:{passes:["other"]}}]){
  const r=evaluate([a,p("p_2",extra)],{reviews:[rev("p_2")]});
  assert.equal(r.candidates[1].checks[0].state,"unknown");assert.equal(r.candidates[1].verdict,"pending");assert.equal(r.candidates[1].adverse,0);
 }
});
test("una exigencia esencial contraria se distingue de una deseable",()=>{
 const x=p("p_2",{metrics:{passes:200}}),r=evaluate([a,x],{reviews:[rev("p_2")]});
 assert.equal(r.candidates[1].verdict,"contrary");assert.equal(r.candidates[1].checks[0].state,"fail");
 const v=evaluate([a,x],{model:{...model,criteria:[{...criterion,priority:"desirable"}]},reviews:[rev("p_2")]});
 assert.equal(v.candidates[1].verdict,"supported");assert.equal(v.candidates[1].checks[0].state,"fail");
});
test("la valoración manual exige referencia y la exigencia vigente",()=>{
 for(const reviews of [[rev("p_1","supports","")],[{...rev("p_1"),requirement:"Otra"}],[rev("p_3")],[rev("p_1"),rev("p_1")]])assert.throws(()=>evaluate([a,b],{reviews}));
 const r=evaluate([a,b],{reviews:[rev("p_1"),rev("p_2","mixed")]});
 assert.equal(r.candidates[0].verdict,"supported");assert.equal(r.candidates[1].verdict,"pending");
});
test("cero explícito, umbral máximo y ausencia de esenciales",()=>{
 const r=evaluate([a,b],{roleId:"general",model:{...model,demands:[],criteria:[{phase:"finish",priority:"desirable",metric:"goals",group:metricGroup(a,"goals").key,direction:"max",threshold:0}]}});
 assert.equal(r.candidates[0].checks[0].value,0);assert.equal(r.candidates[0].checks[0].state,"pass");assert.equal(r.candidates[0].verdict,"noEssential");
});
test("la muestra corta es advertencia y no puntuación ni exclusión automática",()=>{
 const x=p("p_2",{minutes:90,appearances:1,metrics:{passes:50},coverage:{passes:1}});
 const r=evaluate([a,x],{reviews:[rev("p_2")]});assert.equal(r.candidates[1].shortSample,true);assert.equal(r.candidates[1].verdict,"supported");assert.equal(r.candidates[1].score,undefined);
});
test("informe conserva exigencias, referencias, N/D y no extrae secretos",()=>{
 const r=evaluate([{...a,notes:["PRIVADO"],token:"PRIVADO"},b],{reviews:[rev("p_1")]});
 const report=buildFitReport(r,{generatedAt:now});assert.equal(report.kind,"pitch-tactical-fit");assert.equal(report.visual,false);assert.equal(report.identity.club,model.target);assert.ok(JSON.stringify(report).includes("Partido X"));assert.ok(!JSON.stringify(report).includes("PRIVADO"));assert.ok(JSON.stringify(report).includes("Sin verificación"));assert.throws(()=>buildFitReport(r,{generatedAt:"2026-12-05T00:00:00.000Z"}));
});
