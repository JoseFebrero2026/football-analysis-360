import test from "node:test";
import assert from "node:assert/strict";
import {buildComparisonReport} from "../fa360/player-comparison-report.js";
const season="2026/2027",asOf="2026-12-06T16:00:00.000Z",cut="2026-12-06T17:00:00.000Z",now="2026-12-06T18:00:00.000Z",source="PitchAPI · Supabase";
const p=(id,team,extra={})=>({id,name:"Jugador "+id,source:"PitchAPI",competition:"IND_1_super-league",season,asOf,scope:"stored-match-sample",minutesDefinition:"PitchAPI:observed-match-minutes:v1",teams:[{id:team,name:team}],minutes:900,appearances:10,metrics:{passes:500,goals:0},coverage:{passes:10,goals:10},metricDefinitions:{passes:["passes"],goals:["goals"]},...extra});
const a=p("p_1","t_a"),b=p("p_2","t_b");
const run=(players=[a,b],opts={})=>buildComparisonReport(players,{clubIds:["t_a","t_b"],roleId:"general",generatedAt:now,...opts});
const grid=n=>{const g=Array(192).fill(0);g[0]=n;return {grid:g,total:n}};
const sample=(club,id,loc=1)=>({schema:"fa360.club-spatial-sample-v1",source,season,clubId:club,club,consultedAt:cut,fixtures:[{matchId:"m_1",venue:"home",state:"read",people:[{id,name:"Jugador "+id,minutes:90,conflict:null,heat:grid(loc),shots:null,ownGoals:null}],blocks:{heatmaps:"validated"}}]});
const pair={a:sample("t_a","p_1",2),b:sample("t_b","p_2",4),season,source};
test("compara únicamente dos IDs de la misma sesión y los clubes seleccionados",()=>{
 const {model}=run();assert.equal(model.kind,"pitch-comparison");assert.equal(model.visual,false);assert.equal(model.identity.season,season);assert.equal(model.comparisonBars.rows.length,2);
 for(const ps of [[a],[a,a],[a,b,p("p_3","t_c")],[a,{...b,asOf:cut}],[a,{...b,season:"2025/2026"}],[a,{...b,source:"StatsBomb"}]])assert.throws(()=>run(ps));
 assert.throws(()=>run([a,b],{clubIds:["t_c","t_b"]}));
});
test("el perfil selecciona indicadores, no acredita rol; ausencia avanzada no penaliza base",()=>{
 const {model}=run([a,b],{roleId:"dm-organizer"});assert.deepEqual(model.comparisonBars.rows.map(x=>x.label),["Pases /90"]);
 assert.match(model.tables[1].rows[4][1],/No acreditado/);assert.equal(model.kpis[5][1],"0 / 3");
});
test("las métricas no equivalentes no se dibujan, y cero acreditado permanece",()=>{
 const {model}=run([a,{...b,metricDefinitions:{...b.metricDefinitions,passes:["otro"]}}]);
 assert.equal(model.comparisonBars.rows.length,1);assert.deepEqual(model.comparisonBars.rows[0].values,[0,0]);assert.match(model.tables[2].rows.find(r=>r[0]==="Pases")[5],/Definición/);
});
test("mapas exactos de clubes, escala y filtros separados de estadísticas",()=>{
 const {model,spatial}=run([a,b],{pair,mode:"per90"});
 assert.equal(model.visual,true);assert.equal(spatial.metrics[0].maximum,4);assert.equal(spatial.metrics[1].comparable,false);assert.equal(model.kpis[0][1],900);assert.equal(spatial.metrics[0].players[0].minutes,90);assert.match(model.spatialScope,/90/);
 assert.equal(model.sources.length,3);assert.ok(model.tables.some(t=>t.title.startsWith("Lectura espacial")));
});
test("un jugador transferido conserva clubes en estadísticas y el club elegido en mapas",()=>{
 const t={...a,teams:[...a.teams,{id:"t_other",name:"Otro club"}]};
 const {model}=run([t,b],{pair});
 assert.equal(model.tables[0].rows[0][2],"t_a / Otro club");assert.equal(model.tables[0].rows[0][3],"t_a");
});
test("un ID ausente de la lectura espacial no borra el informe estadístico",()=>{
 const other={...pair,b:sample("t_b","p_3")};const {model,spatial}=run([a,b],{pair:other});
 assert.equal(spatial,null);assert.equal(model.visual,false);assert.ok(model.limits.some(x=>x.includes("N/D espacial")));assert.ok(!JSON.stringify(model).includes("p_3"));
});
test("muestras espaciales ajenas, anteriores o cruzadas se rechazan",()=>{
 for(const bad of [{...pair,a:{...pair.a,clubId:"t_c"}},{...pair,b:{...pair.b,season:"2025/2026"}},{...pair,b:{...pair.b,consultedAt:"2026-12-05T00:00:00.000Z"}},{...pair,source:"StatsBomb"}])assert.throws(()=>run([a,b],{pair:bad}));
 assert.throws(()=>run([a,b],{pair,common:true}));
});
test("el informe no exporta notas privadas, credenciales ni jugadores ajenos",()=>{
 const {model}=run([{...a,notes:["PRIVADO"],token:"PRIVADO"},b],{pair:{...pair,token:"PRIVADO"}});
 assert.ok(!JSON.stringify(model).includes("PRIVADO"));assert.equal(model.sources[0].url,null);
});
