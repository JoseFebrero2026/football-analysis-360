/* Resultados ISL: contrato, identidad, conciliación y conservación de copia válida. */
import test from "node:test";
import assert from "node:assert/strict";
import {validateCurrentResults,validateCurrentStatus,currentTeam,latestCurrentMatches,createCurrentResultsStore,CURRENT_RESULTS_URLS} from "../fa360/isl-current-results-view.js";
import {fixture,status,advanced,advancedManifest} from "./fixtures/isl-current-results.cjs";
import {currentResultsContext,currentSelectorName,currentTeamEvidence} from "../fa360/isl-current-results-engine.js";
function responses(payloads){return async url=>{const key=Object.keys(CURRENT_RESULTS_URLS).find(k=>CURRENT_RESULTS_URLS[k]===url);const value=url===payloads.advanced?.path?payloads.advancedSnapshot:payloads[key];if(value instanceof Error)throw value;return{ok:true,json:async()=>structuredClone(value)}}}

test("Acepta partidos y balances conciliados, conserva separado el corte avanzado",async()=>{
 const data=fixture();assert.equal(validateCurrentResults(data),data);
 const store=createCurrentResultsStore({fetcher:responses({data,status:status(),advanced:advancedManifest(),advancedSnapshot:advanced()})});await store.refresh();
 assert.equal(store.state.data.latest_result_date,"2026-12-09");assert.equal(store.state.advanced.cut,"2026-12-06");
 assert.equal(currentTeam(data,"FC GOA").points,3);assert.equal(currentTeam(data,"Club ajeno"),null);
 assert.equal(latestCurrentMatches(data,"Odisha FC").length,1);assert.equal(latestCurrentMatches(data,"Club de prueba 3").length,0);
});
test("Rechaza otra temporada, duplicados, ID cruzado, goles negativos, balance alterado y fecha falsa",()=>{
 for(const mutate of [d=>d.season="2021/22",d=>{d.matches.push(d.matches[0]);d.match_count++},d=>d.matches[0].home_id="2",d=>d.matches[0].home_goals=-1,d=>d.teams[0].points=99,d=>d.latest_result_date="2026-12-10",d=>d.matches[0].source_url="javascript:alert(1)",d=>d.teams[2].isl_club_id="1"]){
  const d=fixture();mutate(d);assert.throws(()=>validateCurrentResults(d));
 }
});
test("El día de partido se valida en India, igual que el proceso de actualización",()=>{
 const data=fixture();data.checked_at="2026-12-09T20:00:00Z";
 data.matches[0].date="2026-12-10";data.latest_result_date="2026-12-10";
 assert.equal(validateCurrentResults(data),data);
 data.matches[0].date="2026-12-11";data.latest_result_date="2026-12-11";
 assert.throws(()=>validateCurrentResults(data));
});
test("Fallo de fuente mantiene copia válida y fecha de éxito, con intento posterior fallido",async()=>{
 const payloads={data:fixture(),status:status(),advanced:advancedManifest(),advancedSnapshot:advanced()},store=createCurrentResultsStore({fetcher:responses(payloads)});
 await store.refresh();const old=store.state.data;
 payloads.data=new Error("HTTP 503");payloads.status={...status(),status:"stale",checked_at:"2026-12-10T19:17:00Z",error:"Source unavailable"};
 await store.refresh();assert.equal(store.state.data,old);assert.equal(store.state.dataError,true);
 assert.equal(store.state.status.checked_at,"2026-12-10T19:17:00Z");assert.equal(store.state.status.last_success_at,"2026-12-10T07:17:00Z");
 assert.equal(store.state.advanced.cut,"2026-12-06");
});
test("No reemplaza un archivo válido por una copia anterior o un balance corrupto",async()=>{
 const payloads={data:fixture(),status:status(),advanced:advancedManifest(),advancedSnapshot:advanced()},store=createCurrentResultsStore({fetcher:responses(payloads)});
 await store.refresh();const old=store.state.data;
 payloads.data={...fixture(),checked_at:"2026-12-09T20:00:00Z"};await store.refresh();assert.equal(store.state.data,old);assert.equal(store.state.dataError,true);
 payloads.data=fixture();payloads.data.teams[0].goals_for=8;await store.refresh();assert.equal(store.state.data,old);assert.equal(store.state.dataError,true);
});
test("Recargas simultáneas comparten una consulta y una respuesta válida recupera el estado",async()=>{
 const payloads={data:fixture(),status:status(),advanced:advancedManifest(),advancedSnapshot:advanced()};let calls=0;
 const fetcher=responses(payloads),store=createCurrentResultsStore({fetcher:async(...args)=>{calls++;return fetcher(...args)}});
 const first=store.refresh(),second=store.refresh();assert.equal(first,second);await first;assert.equal(calls,4);
 payloads.data=new Error("Offline");await store.refresh();assert.equal(store.state.dataError,true);
 payloads.data=fixture();await store.refresh();assert.equal(store.state.dataError,false);assert.equal(store.state.loading,false);
});
test("Estado de comprobación inválido no borra datos; ausencia inicial no se convierte en cero",async()=>{
 const payloads={data:new Error("Offline"),status:{...status(),status:"inventado"},advanced:new Error("Offline")};
 const store=createCurrentResultsStore({fetcher:responses(payloads)});await store.refresh();
 assert.equal(store.state.data,null);assert.equal(store.state.status,null);assert.equal(store.state.advanced,null);assert.equal(store.state.dataError,true);
 assert.throws(()=>validateCurrentStatus(payloads.status));
});

test("El modo de balance diario consulta solo resultados y estado, sin métricas avanzadas",async()=>{
 const payloads={data:fixture(),status:status()},calls=[],read=responses(payloads);
 const store=createCurrentResultsStore({includeAdvanced:false,fetcher:async url=>{calls.push(url);return read(url)}});
 await store.refresh();
 assert.deepEqual(calls,[CURRENT_RESULTS_URLS.data,CURRENT_RESULTS_URLS.status]);
 assert.equal(store.state.advanced,null);assert.equal(currentResultsContext(store.state).warning,false);
});
test("Selector y evidencias conservan alias de enlaces y no asignan toda la liga a un club ajeno",()=>{
 const data=fixture();data.teams[2].team="Churchill Brothers SC";data.teams[3].team="Inter Kashi";
 for(const [selected,id] of [["FC GOA","1"],["Churchill Brothers","3"],["Inter Kashi FC","4"]]){
  const club=currentTeam(data,selected);assert.equal(club.isl_club_id,id);
  assert.equal(currentTeam(data,currentSelectorName(club)),club);
 }
 assert.equal(currentSelectorName("Churchill Brothers SC"),"Churchill Brothers");
 assert.equal(latestCurrentMatches(data,"").length,1);assert.deepEqual(latestCurrentMatches(data,"Club ajeno"),[]);
 assert.equal(currentTeamEvidence({data,status:status()},"Club ajeno").available,false);
 const evidence=currentTeamEvidence({data,status:status()},"FC GOA");
 assert.equal(evidence.rows.length,1);assert.equal(evidence.team.isl_club_id,"1");assert.match(evidence.reason,/09\/12\/2026/);
});
test("Un estado de consulta discordante no cambia el corte de los resultados mostrados",()=>{
 const data=fixture(),state={data,status:{...status(),latest_result_date:"2026-12-10",match_count:2}};
 const context=currentResultsContext(state);
 assert.equal(context.cut,"2026-12-09");assert.equal(context.checkedAt,data.checked_at);assert.equal(context.warning,true);
 assert.match(context.message,/momentos distintos/);assert.match(currentTeamEvidence(state,"FC GOA").reason,/09\/12\/2026/);
});
