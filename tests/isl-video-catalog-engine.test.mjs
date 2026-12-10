import test from "node:test";
import assert from "node:assert/strict";
import {buildISLVideoCandidates,ISL_VIDEO_CHANNEL,videoPublicationType} from "../fa360/isl-video-catalog-engine.js";

const at="2026-12-10T12:00:00Z";
const matches=[{id:"194669",date:"2026-11-29",home:"FC Goa",away:"Kerala Blasters FC",season:"2026/27"}];
const status={schema:"fa360.isl-video-status-v1",status:"ok",checked_at:at,last_success_at:at};
const video=(extra={})=>({id:"testVideo01",url:"https://www.youtube.com/watch?v=testVideo01",title:"FULL REPLAY | FC Goa vs Kerala Blasters FC | MG ISL 2026-27",published:"2026-11-30T12:00:00Z",channel_id:ISL_VIDEO_CHANNEL,source:"Official channel Atom feed",metadata_reverified_at:at,verification_status:"metadata_rechecked",...extra});
const catalog=(items)=>({schema:"fa360.video-links-v1",channel_id:ISL_VIDEO_CHANNEL,updated_at:at,items});
const build=(items,rows=matches,options={})=>buildISLVideoCandidates(catalog(items),rows,{status,...options});

test("equipos y temporada generan candidatos sin acreditar reproducción, integridad ni intervalos",()=>{
 const input=video({start:400,end:420,playbackVerified:true}),copy=structuredClone(input),model=build([input]);
 assert.deepEqual(input,copy);assert.equal(model.matches[0].candidates.length,1);
 const c=model.matches[0].candidates[0];assert.equal(c.association,"candidate");assert.equal(c.type,"replay-announced");assert.equal(c.playbackVerified,false);assert.equal(c.visualReview,"pending");assert.equal(c.start,undefined);assert.equal(c.end,undefined);assert.equal(c.metadataRechecked,true);assert.equal(model.playbackVerified,false);
});
test("otra temporada no se asocia aunque los equipos sean iguales; temporada ausente sigue pendiente",()=>{
 assert.equal(build([video({title:"Highlights FC Goa vs Kerala Blasters FC ISL 2025-26"})]).matches[0].candidates.length,0);
 const c=build([video({title:"HIGHLIGHTS FCG vs KBFC"})]).matches[0].candidates[0];assert.equal(c.type,"highlights");assert.equal(c.association,"candidate");assert.deepEqual(c.titleSeasons,[]);assert.match(c.reason,/temporada.*pendientes/);
 assert.deepEqual(build([video({title:"Highlights FCG vs KBFC ISL 2026/2027"})]).matches[0].candidates[0].titleSeasons,["2026/27"]);
 // The live official feed uses typographic season separators, e.g. 2026–27.
 for(const separator of ["–","—","‑"]){
  assert.deepEqual(build([video({title:"Highlights FCG vs KBFC ISL 2026"+separator+"27"})]).matches[0].candidates[0].titleSeasons,["2026/27"]);
  assert.equal(build([video({title:"Highlights FCG vs KBFC ISL 2025"+separator+"26"})]).matches[0].candidates.length,0);
 }
});
test("la publicación posterior no decide entre dos encuentros de la misma temporada",()=>{
 const rows=[...matches,{id:"return",date:"2027-01-30",home:"Kerala Blasters FC",away:"FC Goa",season:"2026/27"}];
 const result=build([video({published:"2027-02-01T10:00:00Z"})],rows);
 assert.ok(result.matches.every(m=>m.candidates[0].association==="ambiguous"));assert.deepEqual(result.matches[0].candidates[0].candidateMatchIds,["194669","return"]);
});
test("alias explícitos admiten títulos oficiales y no confunden nombres parciales",()=>{
 const rows=[{id:"194647",date:"2026-10-24",home:"Odisha FC",away:"NorthEast United FC",season:"2026/27"}];
 assert.equal(build([video({title:"LIVE OFC vs NEUFC MG ISL 2026-27"})],rows).matches[0].candidates[0].type,"broadcast-announced");
 assert.equal(build([video({title:"LIVE Odisha vs United MG ISL 2026-27"})],rows).matches[0].candidates.length,0);
 assert.equal(build([video({title:"Goa Kerala Blasters Odisha: highlights ISL 2026-27"})]).matches[0].candidates[0].association,"ambiguous");
});
test("rechaza origen ajeno, URL incongruente y metadatos incompletos sin etiquetarlos oficiales",()=>{
 for(const change of [{channel_id:"another-channel"},{url:"https://evil.example/watch?v=testVideo01"},{url:"https://www.youtube.com/watch?v=otherVideo1"},{published:""},{metadata_reverified_at:""},{source:"Third party"}]){
  const result=build([video(change)]);assert.equal(result.rejected,1);assert.equal(result.matches[0].candidates.length,0);
 }
 const result=buildISLVideoCandidates({...catalog([video()]),channel_id:"other"},matches);assert.equal(result.available,false);assert.equal(result.freshness,"unavailable");
});
test("enlace documental acredita asociación, no visionado; discrepancia de temporada se señala",()=>{
 const associations=[{matchId:"194669",date:"2026-11-29",url:video().url}];
 let result=build([video()],matches,{associations});assert.equal(result.matches[0].candidates[0].association,"documented");assert.equal(result.matches[0].candidates[0].playbackVerified,false);
 result=build([video({title:"FC Goa vs Kerala Blasters highlights 2025-26"})],matches,{associations});assert.equal(result.matches[0].candidates[0].association,"ambiguous");assert.match(result.matches[0].candidates[0].reason,/discrepan/);
 result=build([video({title:"Punjab FC vs Odisha FC highlights 2026-27"})],matches,{associations});assert.equal(result.matches[0].candidates[0].association,"ambiguous");assert.match(result.matches[0].candidates[0].reason,/equipos/);
});
test("estado de actualización independiente conserva catálogo pero no afirma comprobación actual",()=>{
 const result=build([video()],matches,{status:{...status,status:"stale"}});assert.equal(result.freshness,"stale");assert.equal(result.matches[0].candidates[0].metadataRechecked,false);
 const unknown=build([video()],matches,{status:null});assert.equal(unknown.freshness,"unknown");assert.equal(unknown.matches[0].candidates[0].metadataRechecked,false);
 const mismatched=build([video()],matches,{status:{...status,last_success_at:"2026-12-09T12:00:00Z"}});assert.equal(mismatched.freshness,"unknown");assert.equal(mismatched.matches[0].candidates[0].metadataRechecked,false);
 const attempted=build([video()],matches,{status:{...status,checked_at:undefined,last_attempt_at:at}});assert.equal(attempted.checkedAt,at);
});
test("deduplica por vídeo, conserva resumen y replay separados, y no inventa asociación de otras publicaciones",()=>{
 const summary=video({id:"testVideo02",url:"https://www.youtube.com/watch?v=testVideo02",title:"HIGHLIGHTS FCG vs KBFC MG ISL 2026-27"});
 const unrelated=video({id:"testVideo03",url:"https://www.youtube.com/watch?v=testVideo03",title:"Training day: league stars"});
 const result=build([video(),video(),summary,unrelated]);assert.equal(result.matches[0].candidates.length,2);assert.equal(result.rejected,1);assert.equal(result.unmatched,1);assert.equal(videoPublicationType("Full match highlights").id,"highlights");
});
