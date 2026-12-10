import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createRequire} from "node:module";
import {buildVideoAgenda,mergeVideoAgenda,attachAgendaInterval,loadOdishaVideoAgenda} from "../fa360/isl-rival-video-agenda.js";
import {ISL_VIDEO_CHANNEL} from "../fa360/isl-video-catalog-engine.js";
const require=createRequire(import.meta.url),M=require("../demo-ipad/assets/team-report-model.js");
const data=p=>JSON.parse(fs.readFileSync(new URL("../data/verified/"+p,import.meta.url),"utf8"));
const make=()=>buildVideoAgenda(data("isl-goal-events-2026-12-06.json"),data("odisha-lineups-2026-12-06.json"),data("odisha-media-2026-12-06.json"),M);
const blank=()=>({schema:M.SCHEMA,selected:null,dossiers:[]});
const at="2026-12-10T12:00:00Z";
const discovery=(id="testVideo01")=>({catalog:{schema:"fa360.video-links-v1",channel_id:ISL_VIDEO_CHANNEL,updated_at:at,items:[{id,url:"https://www.youtube.com/watch?v="+id,title:"HIGHLIGHTS Punjab FC vs Odisha FC MG ISL 2026-27",published:"2026-10-15T12:00:00Z",channel_id:ISL_VIDEO_CHANNEL,source:"Official channel Atom feed",metadata_reverified_at:at,verification_status:"metadata_rechecked"}]},status:{schema:"fa360.isl-video-status-v1",status:"ok",checked_at:at,last_success_at:at}});
const withDiscovery=input=>buildVideoAgenda(data("isl-goal-events-2026-12-06.json"),data("odisha-lineups-2026-12-06.json"),data("odisha-media-2026-12-06.json"),M,input);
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
test("catálogo enriquece la agenda sin cambiar referencias documentales ni tiempos",()=>{
 const original=make().dossiers[0],enriched=withDiscovery(discovery()).dossiers[0];
 assert.deepEqual(enriched.actions,original.actions);assert.equal(enriched.agendaCatalog.matches.length,5);
 const row=enriched.agendaCatalog.matches.find(m=>m.matchId==="194639"),candidate=row.candidates[0];
 assert.equal(candidate.videoId,"testVideo01");assert.equal(candidate.association,"candidate");assert.equal(candidate.start,undefined);assert.equal(candidate.end,undefined);assert.equal(candidate.playbackVerified,false);
 assert.equal(enriched.actions.find(a=>a.agendaRef.matchId==="194639").videourl,"https://www.youtube.com/watch?v=8VoKMQAmAbo");
});
test("actualiza candidatos al reabrir sin heredar marcas del vídeo anterior ni sobrescribir al analista",()=>{
 const first=mergeVideoAgenda(blank(),withDiscovery(discovery()),M).workspace;
 const d=first.dossiers[0],a=d.actions[0];d.actions=attachAgendaInterval(d,a.id,{start:10,end:25,videourl:a.videourl},M).actions;
 d.actions[0].observation="Nota del analista";d.actions[0].review="Observado por analista";d.context="Contexto del analista";
 const saved=structuredClone(d.actions),second=mergeVideoAgenda(first,withDiscovery(discovery("testVideo02")),M),next=second.workspace.dossiers[0];
 assert.equal(second.created,false);assert.equal(next.context,"Contexto del analista");assert.deepEqual(next.actions,saved);
 const candidate=next.agendaCatalog.matches.find(m=>m.matchId==="194639").candidates[0];assert.equal(candidate.videoId,"testVideo02");assert.equal(candidate.start,undefined);assert.equal(candidate.end,undefined);assert.equal(candidate.playbackVerified,false);
 assert.equal(first.dossiers[0].agendaCatalog.matches.find(m=>m.matchId==="194639").candidates[0].videoId,"testVideo01");
});
test("fallo del catálogo conserva descubrimiento previo con estado antiguo y no altera trabajo",()=>{
 const first=mergeVideoAgenda(blank(),withDiscovery(discovery()),M).workspace,prior=structuredClone(first.dossiers[0].actions);
 const next=mergeVideoAgenda(first,withDiscovery({catalog:null,status:{schema:"fa360.isl-video-status-v1",status:"unavailable",checked_at:at}}),M).workspace.dossiers[0];
 assert.deepEqual(next.actions,prior);assert.equal(next.agendaCatalog.freshness,"stale");assert.equal(next.agendaCatalog.matches.find(m=>m.matchId==="194639").candidates[0].videoId,"testVideo01");assert.equal(next.agendaCatalog.matches.find(m=>m.matchId==="194639").candidates[0].metadataRechecked,false);
 const empty=discovery();empty.catalog.items=[];empty.status.status="unavailable";
 const retained=mergeVideoAgenda(first,withDiscovery(empty),M).workspace.dossiers[0];assert.equal(retained.agendaCatalog.freshness,"stale");assert.equal(retained.agendaCatalog.matches.find(m=>m.matchId==="194639").candidates[0].videoId,"testVideo01");
});
test("la carga consulta el catálogo y su estado; un 404 audiovisual no impide abrir la agenda",async t=>{
 const calls=[];
 t.mock.method(globalThis,"fetch",async url=>{
  calls.push(url.href);
  if(url.pathname.includes("/warehouse/videos/"))return {ok:false,status:404};
  return {ok:true,json:async()=>data(url.pathname.split("/").at(-1))};
 });
 const loaded=await loadOdishaVideoAgenda(M);assert.equal(loaded.dossiers[0].actions.length,34);assert.equal(loaded.dossiers[0].agendaCatalog.available,false);assert.equal(loaded.dossiers[0].agendaCatalog.freshness,"unavailable");
 assert.ok(calls.includes("https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/videos/isl-catalog.json"));assert.ok(calls.some(p=>p.endsWith("/warehouse/videos/isl-status.json")));assert.ok(loaded.dossiers[0].actions.every(a=>!M.hasClip(a)));
});
