import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import {buildVideoAgenda,mergeVideoAgenda,attachAgendaInterval} from "../fa360/isl-rival-video-agenda.js";
const require=createRequire(import.meta.url),M=require("../demo-ipad/assets/team-report-model.js");
const data=p=>JSON.parse(fs.readFileSync(new URL("../data/verified/"+p,import.meta.url),"utf8"));
const make=()=>buildVideoAgenda(data("isl-goal-events-2026-12-06.json"),data("odisha-lineups-2026-12-06.json"),data("odisha-media-2026-12-06.json"),M);
const blank=()=>({schema:M.SCHEMA,selected:null,dossiers:[]});
test("agenda automática: 13 goles, 20 cambios y un penalti no duplicado; sin intervalos",()=>{
 const w=make(),d=w.dossiers[0];assert.equal(d.actions.length,34);assert.equal(d.actions.filter(a=>a.agendaRef.kind==="goal").length,13);assert.equal(d.actions.filter(a=>a.agendaRef.kind==="change").length,20);assert.equal(d.actions.filter(a=>a.agendaRef.kind==="penalty").length,1);assert.ok(d.actions.every(a=>a.draft&&a.review==="Reportado por fuente"&&a.start===""&&a.end===""&&!M.hasClip(a)));assert.equal(new Set(d.actions.map(a=>a.id)).size,34);assert.equal(d.videoPlaylist.actionIds.length,0);assert.equal(d.matchPlan.decisions.length,0);
});
test("solo dos referencias ABP clasificadas por descripción de fuente, 32 pendientes de fase",()=>{
 const d=make().dossiers[0];const classified=d.actions.filter(a=>M.sectionForAction(a));assert.deepEqual(classified.map(a=>a.sectionId).sort(),["abp_defensivas","abp_ofensivas"]);assert.ok(classified.every(a=>a.agendaRef.descriptionSource));assert.equal(d.actions.filter(a=>!M.sectionForAction(a)).length,32);assert.ok(Object.values(d.reportProfile.blocks).every(x=>x.status==="pending"));assert.equal(d.reportProfile.structure.system,"");
});
test("minuto y procedencia independientes del tiempo de vídeo",()=>{const d=make().dossiers[0],g=d.actions.find(a=>a.agendaRef.matchId==="194639"&&a.agendaRef.minute===90&&a.agendaRef.added===5);assert.match(g.observation,/90\+5′/);assert.equal(g.agendaRef.source,"https://www.indiansuperleague.com/matchcentre/194639");assert.equal(g.videourl,"https://www.youtube.com/watch?v=8VoKMQAmAbo");assert.equal(g.start,"");assert.ok(!g.videourl.includes("&t="));assert.equal(g.priority,"Alta")});
test("importación preserva dossier previo y reabre el mismo corte sin sobrescribir trabajo",()=>{
 const existing=M.createDossier({id:"d_previo",own:"Equipo",name:"Rival anterior",context:"Privado"}),old={schema:M.SCHEMA,selected:existing.id,dossiers:[existing]},first=mergeVideoAgenda(old,make(),M);assert.equal(first.created,true);assert.equal(first.workspace.dossiers.length,2);assert.equal(first.workspace.dossiers[0].context,"Privado");const d=first.workspace.dossiers[1];d.actions[0].observation="Revisada por mí";const again=mergeVideoAgenda(first.workspace,make(),M);assert.equal(again.created,false);assert.equal(again.workspace.dossiers.length,2);assert.equal(again.workspace.dossiers[1].actions[0].observation,"Revisada por mí");assert.equal(old.dossiers.length,1);
});
test("no sobrescribe ID en conflicto ni agenda duplicada",()=>{const w=make(),d=w.dossiers[0];const other=M.createDossier({id:d.id,name:"Otro"});assert.throws(()=>mergeVideoAgenda({schema:M.SCHEMA,selected:other.id,dossiers:[other]},w,M));const copy=M.normalizeDossier({...d,id:"d_copia"});assert.throws(()=>mergeVideoAgenda({schema:M.SCHEMA,selected:d.id,dossiers:[d,copy]},w,M))});
test("vincula tramo a la misma referencia y conserva texto, identidad y revisión",()=>{
 const d=make().dossiers[0],a=d.actions[0],when="2026-12-06T22:00:00.000Z",out=attachAgendaInterval(d,a.id,{start:"12:05",end:"12:20",videourl:a.videourl},M,when),b=out.actions.find(x=>x.id===a.id);assert.equal(out.actions.length,34);assert.equal(M.hasClip(b),true);assert.equal(M.hasClip(a),false);assert.equal(b.observation,a.observation);assert.equal(b.sectionId,a.sectionId);assert.equal(b.review,a.review);assert.equal(b.draft,true);assert.equal(b.agendaTiming.start,725);assert.equal(b.agendaTiming.capturedAt,when);assert.equal(out.videoPlaylist.actionIds.length,0);
});
test("rechaza intervalo invertido, otro partido o fuente local, y no reemplaza marcas existentes",()=>{
 const d=make().dossiers[0],a=d.actions[0],valid={start:5,end:15,videourl:a.videourl};for(const seg of [{...valid,end:4},{...valid,videourl:"https://www.youtube.com/watch?v=abcdefghijk"},{...valid,media:{kind:"local"}},{...valid,start:""}])assert.throws(()=>attachAgendaInterval(d,a.id,seg,M));const saved=attachAgendaInterval(d,a.id,valid,M);assert.throws(()=>attachAgendaInterval(saved,a.id,valid,M));assert.equal(M.hasClip(a),false);
});
test("los enlaces abren el visor existente y la acción documental usa el mismo cuaderno",()=>{const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");assert.match(read("informe-rival-odisha.html"),/demo-ipad\/index\.html\?vista=rival/);assert.match(read("demo-ipad/assets/team-report-workspace.js"),/loadOdishaVideoAgenda\(M\)/);assert.match(read("demo-ipad/assets/team-report-workspace.js"),/attachAgendaInterval\(dossier\(\),target.id,segment,M\)/);assert.match(read("demo-ipad/assets/video-workspace.js"),/prepareReference: prepareReference/);assert.match(read("demo-ipad/index.html"),/video-workspace\.js\?v=1\.35\.2/)});
