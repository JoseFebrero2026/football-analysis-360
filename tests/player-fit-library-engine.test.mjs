import test from "node:test";
import assert from "node:assert/strict";
import {emptyFitLibrary,parseFitLibrary,validateFitLibrary,addFitModel,reviseFitModel,fitLibraryEntries,getFitRevision,createFitLibraryStore,goaDraft} from "../fa360/player-fit-library-engine.js";
import {evaluateTacticalFit,normalizeFitTemplate,validFitGroup} from "../fa360/player-tactical-fit-engine.js";
const first="2026-12-06T16:00:00.000Z",later="2026-12-06T17:00:00.000Z",last="2026-12-06T18:00:00.000Z";
const id="fm_0123456789abcdef0123456789abcdef",id2="fm_1123456789abcdef0123456789abcdef";
const group=JSON.stringify([JSON.stringify(["PitchAPI","passes"]),"PitchAPI:observed-match-minutes:v1"]);
const model={target:"Equipo de prueba",system:"1-4-3-3",function:"Organizador",roleId:"dm-organizer",demands:[{phase:"build",priority:"essential",requirement:"Ofrecer apoyo"}],criteria:[{phase:"build",priority:"essential",metric:"passes",group,direction:"min",threshold:45}]};
const args={id,name:"Perfil de prueba",coach:"",model};
test("biblioteca vacía y almacenamiento inválido no se sobrescriben",()=>{
 assert.deepEqual(parseFitLibrary(null),emptyFitLibrary());assert.throws(()=>parseFitLibrary(""));assert.throws(()=>parseFitLibrary("{bad"));assert.throws(()=>validateFitLibrary({schema:"wrong",entries:[]}));
});
test("plantilla privada conserva exigencias y definición, no candidato ni observaciones",()=>{
 const s=addFitModel(emptyFitLibrary(),{...args,model:{...model,reviews:["SECRETO"],context:{token:"SECRETO"}}},first),r=getFitRevision(s,id,1);
 assert.equal(r.model.criteria[0].group,group);assert.equal(r.version,1);assert.ok(!JSON.stringify(s).includes("SECRETO"));assert.equal(fitLibraryEntries(s,"dm-organizer").length,1);assert.equal(fitLibraryEntries(s,"st-finisher").length,0);
 assert.throws(()=>addFitModel(s,args,later));
});
test("versiones inmutables y bloqueo de actualizaciones desde versiones antiguas",()=>{
 const a=addFitModel(emptyFitLibrary(),args,first),b=reviseFitModel(a,{...args,expectedVersion:1,model:{...model,system:"1-4-2-3-1"}},later);
 assert.equal(getFitRevision(a,id,1).model.system,"1-4-3-3");assert.equal(getFitRevision(b,id,1).model.system,"1-4-3-3");assert.equal(getFitRevision(b,id,2).model.system,"1-4-2-3-1");
 assert.throws(()=>reviseFitModel(b,{...args,expectedVersion:1},last),/última/);
 assert.equal(reviseFitModel(b,{...args,expectedVersion:2,model:{...model,system:"1-4-2-3-1"}},last).entries[0].revisions.length,2);
});
test("no mezcla roles en una revisión; se puede guardar otra serie",()=>{
 const a=addFitModel(emptyFitLibrary(),args,first),different={...model,roleId:"cb-build"};
 assert.throws(()=>reviseFitModel(a,{...args,expectedVersion:1,model:different},later));
 const b=addFitModel(a,{...args,id:id2,model:different},later);assert.equal(fitLibraryEntries(b,"cb-build").length,1);
});
test("plantilla Goa es un borrador sin sistema ni exigencias atribuidas",()=>{
 const d=goaDraft("dm-organizer");assert.equal(d.model.target,"FC Goa");assert.equal(d.coach,"");assert.equal(d.model.system,"");assert.deepEqual(d.model.demands,[]);assert.throws(()=>addFitModel(emptyFitLibrary(),{...d,id},first));
});
test("una definición guardada ausente en otra muestra se conserva como N/D",()=>{
 const p=(id)=>({id,name:"Prueba "+id,source:"PitchAPI",competition:"IND_1_super-league",season:"2026/2027",asOf:first,scope:"stored-match-sample",minutesDefinition:"PitchAPI:observed-match-minutes:v1",teams:[{id:"t_a",name:"A"}],minutes:900,appearances:10,metrics:{passes:500},coverage:{passes:10},metricDefinitions:{passes:["other"]}});
 const r=evaluateTacticalFit([p("p_1"),p("p_2")],{model,roleId:model.roleId});
 assert.equal(r.candidates[0].checks[0].state,"unknown");assert.equal(r.candidates[0].verdict,"pending");assert.equal(r.candidates[0].adverse,0);
 assert.equal(validFitGroup(group),true);assert.equal(validFitGroup("fake"),false);
 assert.throws(()=>normalizeFitTemplate({...model,criteria:[{...model.criteria[0],group:"fake"}]},model.roleId));
});
test("rechaza alteraciones o campos privados inyectados en una versión guardada",()=>{
 const s=addFitModel(emptyFitLibrary(),args,first);s.entries[0].revisions[0].model.reviews=["SECRETO"];assert.throws(()=>validateFitLibrary(s));
});
test("almacén privado exige revisión exacta y conserva datos ante fallo",async()=>{
 let row=null,fail=false,expected=[];
 const store=createFitLibraryStore({getRow:()=>row,writeRow:async({content,expectedUpdatedAt})=>{expected.push(expectedUpdatedAt);if(fail)throw Error("conflicto");row={content,updated_at:later}}});
 await store.change(s=>addFitModel(s,args,first));fail=true;
 await assert.rejects(store.change(s=>reviseFitModel(s,{...args,name:"Nuevo",expectedVersion:1},last)),/conflicto/);
 assert.deepEqual(expected,[null,later]);assert.equal(store.read().entries[0].revisions.length,1);
});
test("no sobrescribe biblioteca corrupta ni permite guardados simultáneos",async()=>{
 let calls=0;const bad=createFitLibraryStore({getRow:()=>({content:"broken"}),writeRow:async()=>{calls++}});
 await assert.rejects(bad.change(s=>addFitModel(s,args,first)));assert.equal(calls,0);
 let release;const store=createFitLibraryStore({getRow:()=>null,writeRow:()=>new Promise(resolve=>{release=resolve})});
 const pending=store.change(s=>addFitModel(s,args,first));await assert.rejects(store.change(s=>addFitModel(s,{...args,id:id2},first)),/curso/);release();await pending;
});
