import test from "node:test";
import assert from "node:assert/strict";
import {compareProfiles,CORE,APPROVED_EQUIVALENCES,pitchSampleProfile} from "../fa360/player-comparison-policy.js";
import {normalizeMatch,aggregatePlayers,metricPer90} from "../fa360/player-season-engine.js";
const p=(source="A",extra={})=>({id:source,source,competition:"ISL",season:"2026/27",asOf:"2026-12-06",scope:"complete-season-to-cutoff",minutesDefinition:"official-regulation:v1",role:"central",coverageVerified:true,minutes:900,appearances:10,metrics:{goals:2,passes:300},coverage:{goals:10,passes:10},metricDefinitions:{goals:[source+":goals"],passes:[source+":passes"]},...extra});
const registry=[{source:"A",key:"goals",definition:"A:goals",canonical:"official-goals:v1",evidence:"test-only"},{source:"B",key:"goals",definition:"B:goals",canonical:"official-goals:v1",evidence:"test-only"}];
test("no presume equivalencias entre fuentes con etiquetas idénticas",()=>{
 assert.equal(APPROVED_EQUIVALENCES.length,0);
 const m=compareProfiles([p(),p("B")],{keys:["goals"]});
 assert.equal(m.common,0);assert.equal(m.rows[0].comparable,false);
 assert.equal(m.rows[0].cells[0].value,.2);
});
test("solo una equivalencia auditada y de alcance común permite comparar",()=>{
 const m=compareProfiles([p(),p("B")],{keys:["goals","passes"],registry});
 assert.equal(m.common,1);assert.equal(m.coverage,.5);assert.equal(m.assessmentEligible,false);
 assert.equal(m.rows[0].cells[1].value,.2);
});
test("un jugador sin datos avanzados no empeora el valor común",()=>{
 const m=compareProfiles([p(),p("B")],{keys:["goals"],registry});
 assert.equal(m.common,1);assert.equal(m.assessmentEligible,true);
 const sparse=p("B",{metrics:{goals:2},coverage:{goals:10},metricDefinitions:{goals:["B:goals"]}});
 const next=compareProfiles([p(),sparse],{keys:["goals"],registry});
 assert.equal(next.common,1);assert.equal(next.rows[0].cells[1].value,.2);
});
test("temporadas, cortes, competiciones o convenciones de minutos distintos bloquean",()=>{
 for(const patch of [{season:"2021/22"},{asOf:"2026-12-05"},{competition:"I-League"},{scope:"sample"},{minutesDefinition:"other"}]){
  assert.equal(compareProfiles([p(),p("B",patch)],{keys:["goals"],registry}).common,0);
 }
 assert.equal(compareProfiles([p(),p("B",{season:"2026/2027"})],{keys:["goals"],registry}).common,1);
});
test("ausencia, cero explícito, cobertura parcial y minutos faltantes",()=>{
 const a=p("A",{metrics:{goals:0}});
 const m=compareProfiles([a,p("B",{metrics:{},coverage:{}})],{keys:["goals"],registry});
 assert.equal(m.rows[0].cells[0].value,0);assert.equal(m.rows[0].cells[1].value,null);assert.equal(m.common,0);
 for(const b of [p("B",{coverage:{goals:9}}),p("B",{minutes:null}),p("B",{metricDefinitions:{goals:["B:goals","B:other"]}})]){
  assert.equal(compareProfiles([a,b],{keys:["goals"],registry}).rows[0].cells[1].value,null);
 }
});
test("muestra corta o rol desconocido no permiten evaluación, pero sí descripción",()=>{
 for(const patch of [{minutes:100},{role:null},{role:"extremo"},{coverageVerified:false}]){
  const m=compareProfiles([p(),p("B",patch)],{keys:["goals"],registry});
  assert.equal(m.common,1);assert.equal(m.assessmentEligible,false);
 }
});
test("no se equiparan ocasiones creadas y pases clave ni se mezclan definiciones de pases",()=>{
 const match={match_id:"m_1",home_team_id:"t_a",home_team_name:"A",away_team_id:"t_b",away_team_name:"B"};
 const basic={player:{id:"p_1",name:"Prueba"},team_id:"t_a",stats:[{stats:{"Minutes played":{stat:{value:90}},"Chances created":{stat:{value:2}},"Accurate passes":{stat:{total:30,value:25}}}}]};
 const a=normalizeMatch(match,[{data_type:"players",payload:[basic]}],"2026/2027")[0];
 assert.equal(a.metrics.keyPasses,undefined);assert.equal(a.metrics.chances,2);
 const b={...a,matchId:"m_2",metricDefinitions:{...a.metricDefinitions,passes:"PitchAPI:advanced:passing.passes"}};
 const agg=aggregatePlayers([a,b])[0];
 assert.equal(metricPer90(agg,"passes"),null);
 assert.equal(agg.metricDefinitions.passes.length,2);
});
test("adaptador de muestra PitchAPI no certifica temporada ni rol",()=>{
 const a=pitchSampleProfile(p("A"),{competition:"ISL",asOf:"session"});
 const b=pitchSampleProfile(p("A",{id:"b"}),{competition:"ISL",asOf:"session"});
 const m=compareProfiles([a,b],{keys:["goals"]});
 assert.equal(m.common,1);assert.equal(m.assessmentEligible,false);
});
