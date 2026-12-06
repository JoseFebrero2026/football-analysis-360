import test from "node:test";
import assert from "node:assert/strict";
import {buildDossierReport,buildSpatialReport} from "../fa360/player-report-model.js";
import {classify} from "../fa360/player-spatial-engine.js";
const now="2026-12-06T12:00:00.000Z";
const d={kind:"statsbomb",id:"123",name:"Prueba",club:"Goa",season:"2021/22",position:"Midfield",metrics:{passes:12,goals:0},history:[{season:"2021/22",team:"Goa",matches:2,passes:12,goals:0,xg:0.2}],limits:[]};
const match={id:"3817870",season:"2021/22",home:"Goa",away:"Kerala Blasters",date:"2022-03-06",home_goals:4,away_goals:4};
const act=(id,kind,extra={})=>({id,matchId:match.id,kind,type:kind==="passes"?"Pass":"Shot",window:"1-15",period:1,minute:12,loc:[40,30],end:[50,30],success:"yes",pattern:"Regular Play",outcome:kind==="shots"?"Goal":"Complete",xg:kind==="shots"?.2:null,...extra});
test("el informe espacial utiliza exactamente muestra y filtro, no los totales históricos",()=>{
 const a=[act("a","passes"),act("b","shots",{window:"46-60",period:2})];
 const {model,summary}=buildSpatialReport(d,{matches:[match],actions:a,filters:{window:"first"},generatedAt:now,consultedAt:now});
 assert.equal(model.identity.season,"2021/22");assert.equal(model.visual,true);assert.equal(model.kpis[0][1],1);assert.equal(model.kpis[1][1],1);assert.equal(model.kpis[3][1],0);
 assert.equal(model.kpis[5][1],null);assert.equal(summary.actions.length,1);assert.equal(model.temporal[0].value,1);assert.equal(model.tables[1].rows[0][2],12);
 assert.ok(model.sources[1].url.endsWith("/3817870.json"));
});
test("rechaza muestra ajena, duplicados y filtros no válidos",()=>{
 const a=act("a","passes");
 for(const bad of [{matches:[{...match,season:"2026/27"}],actions:[a]},{matches:[{...match,home:"Otro"}],actions:[a]},{matches:[match],actions:[{...a,matchId:"99999"}]},{matches:[match],actions:[a,a]},{matches:[match],actions:[a],filters:{window:"bad"}}])assert.throws(()=>buildSpatialReport(d,{...bad,generatedAt:now}));
});
test("resumen histórico no fabrica coordenadas ni tasas por 90",()=>{
 const m=buildDossierReport(d,{generatedAt:now});assert.equal(m.visual,false);assert.equal(m.kpis.find(x=>x[0]==="Minutos acreditados")[1],null);assert.equal(m.kpis.find(x=>x[0]==="Goles")[1],0);assert.ok(m.scope.includes("2021/22"));
 assert.throws(()=>buildDossierReport({...d,season:"2026/27"},{generatedAt:now}));
});
test("plantilla conserva datos desconocidos y fuentes, no afirma vigencia contractual",()=>{
 const r={kind:"roster",name:"Prueba",rosterId:"fa360_0123456789abcdef0123",club:"Goa",season:"2026/27",snapshotDate:"2026-12-05",metricScope:"Plantilla",fields:{},metrics:{goals:0},contractEvents:[],limits:[]};
 const m=buildDossierReport(r,{generatedAt:now});assert.equal(m.kpis.find(x=>x[0]==="Goles")[1],0);assert.equal(m.tables[0].rows.find(r=>r[0]==="Contrato vigente")[1],null);assert.equal(m.visual,false);
});
test("informe privado limita trayectoria a identidad original y no incluye notas de seguimiento",()=>{
 const p={kind:"pitch",source:"PitchAPI",id:"p_1",name:"Prueba",team:"A",season:"2026/2027",minutes:90,records:1,metrics:[{key:"goals",label:"Goles",value:0,observedTotal:0,reported:1,records:1}],history:[{source:"PitchAPI",id:"p_2",name:"Homónimo",season:"2025/2026",team:"B"}],historyCoverage:[],limits:[],notes:["SECRETO"]};
 const m=buildDossierReport(p,{generatedAt:now,consultedAt:now});assert.equal(m.tables[1].rows.length,0);assert.equal(m.kpis.find(x=>x[0]==="Goles /90")[1],0);assert.equal(m.sources[0].url,null);assert.ok(!JSON.stringify(m).includes("SECRETO"));assert.equal(m.visual,false);
});
