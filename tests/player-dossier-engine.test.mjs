import test from "node:test";
import assert from "node:assert/strict";
import {parseDossierRoute,rosterDossierUrl,spatialDossierUrl,spatialStudyUrl,rosterDossier,historicalDossier,privateDossier,resolveHistoricalStudy} from "../fa360/player-dossier-engine.js";
const roster={rosterId:"fa360_0123456789abcdef0123",clubId:"goa",name:"Prueba",fields:{dateOfBirth:{value:"2000-01-01"}},snapshotMetrics:{goals:0,minutes:null}};
const summary={schema:"fa360.spatial-season-summary-v1",season:"2021/22",teams:[{team:"Goa",season:"2021/22",players:[{id:"123",name:"Prueba",passes:10,goals:0,matches_with_events:1}]},{team:"Otro",season:"2021/22",players:[{id:"123",name:"Prueba",passes:15,goals:1,matches_with_events:2},{id:"456",name:"Prueba",passes:999}]}]};
const search=url=>url.slice(url.indexOf("?"));
test("rutas exactas por espacio de identidad, club e ID",()=>{
 assert.deepEqual(parseDossierRoute(search(rosterDossierUrl(roster))),{source:"roster",club:"goa",id:roster.rosterId});
 assert.deepEqual(parseDossierRoute(search(spatialDossierUrl("Goa",123))),{source:"statsbomb",club:"Goa",id:"123"});
 for(const q of ["","?source=roster&club=goa&id=123","?source=statsbomb&club=Goa&id=abc","?source=statsbomb&club=Goa&id=123&id=456"])assert.throws(()=>parseDossierRoute(q));
});
test("la ficha de plantilla mantiene identidad de instantánea y no imputa métricas",()=>{
 const d=rosterDossier([roster],parseDossierRoute(search(rosterDossierUrl(roster))),"2026-12-06");
 assert.equal(d.age,26);assert.equal(d.metrics.goals,0);assert.equal(d.metrics.minutes,null);assert.equal(d.spatialUrl,null);
 assert.throws(()=>rosterDossier([{...roster,rosterId:"otro"}],{source:"roster",club:"goa",id:roster.rosterId},"2026-12-06"));
});
test("histórico del mismo ID conserva clubes y no fusiona homónimos",()=>{
 const d=historicalDossier(summary,{source:"statsbomb",club:"Goa",id:"123"});
 assert.equal(d.history.length,2);assert.equal(d.metrics.passes,10);assert.equal(d.metrics.minutes,null);assert.equal(d.history[1].passes,15);assert.equal(d.metrics.goals,0);
 assert.throws(()=>historicalDossier(summary,{source:"statsbomb",club:"Goa",id:"456"}));
});
test("enlace espacial exacto, sin sustituir el jugador por el predeterminado",()=>{
 assert.deepEqual(resolveHistoricalStudy(summary.teams,search(spatialStudyUrl("Otro",123))),{club:"Otro",id:"123"});
 assert.equal(resolveHistoricalStudy(summary.teams,""),null);
 assert.throws(()=>resolveHistoricalStudy(summary.teams,"?club=Goa&player=456"));assert.throws(()=>resolveHistoricalStudy(summary.teams,"?player=123"));
});
test("ficha privada filtra trayectoria por proveedor e ID y conserva N/D",()=>{
 const p={id:"p_1",source:"PitchAPI",season:"2026/2027",name:"Prueba",minutes:90,appearances:1,metrics:{goals:0,passes:20},coverage:{goals:1,passes:1},metricDefinitions:{goals:["g"],passes:["a","b"]}};
 const other={id:"p_2",source:"PitchAPI",name:"Prueba",stints:[{...p,id:"p_2"}]};
 const d=privateDossier(p,{players:[other,{id:p.id,source:p.source,stints:[p,{...p,source:"StatsBomb"}]}]});
 assert.equal(d.history.length,1);assert.equal(d.metrics.find(x=>x.key==="goals").value,0);assert.equal(d.metrics.find(x=>x.key==="passes").value,null);
 assert.throws(()=>privateDossier({...p,source:"StatsBomb"}));
});
