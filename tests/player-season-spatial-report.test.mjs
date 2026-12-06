import test from "node:test";
import assert from "node:assert/strict";
import {compactMatchSpatial} from "../fa360/player-season-spatial-engine.js";
import {buildClubSpatialReport} from "../fa360/player-season-spatial-report.js";
const season="2026/2027",clubId="t_a",now="2026-12-06T17:10:00.000Z";
const match=(match_id,away=false)=>({match_id,status:"finished",season,league_id:"l_1qpFVw",home_team_id:away?"t_b":"t_a",away_team_id:away?"t_a":"t_b",home_team_name:away?"B":"A",away_team_name:away?"A":"B"});
const fixture=(m,id="p_1")=>compactMatchSpatial(m,season,clubId,[
 {match_id:m.match_id,data_type:"players",payload:[{player:{id,name:"Jugador"},team_id:clubId,stats:[{stats:{"Minutes played":{stat:{value:90}}}}]}]},
 {match_id:m.match_id,data_type:"heatmaps",payload:{grid:{frame:"acting_ltr",cols:16,rows:12},players:[{player:{id},team_id:clubId,cells:[[1,1,7]]}]}}
]);
const a=fixture(match("m_1")),b=fixture(match("m_2",true)),c={matchId:"m_3",venue:"home",state:"failed",opponent:"C",date:null,people:[],blocks:null};
const sample={schema:"fa360.club-spatial-sample-v1",source:"PitchAPI · Supabase",season,clubId,club:"A",consultedAt:now,fixtures:[a,b,c]};
test("informe conserva exactamente la selección local y su cobertura parcial",()=>{
 const {model,player}=buildClubSpatialReport(sample,{playerId:"p_1",venue:"home",generatedAt:now});
 assert.equal(model.kind,"pitch-season-spatial");assert.equal(model.visual,true);assert.equal(player.heat.total,7);assert.equal(model.kpis.find(x=>x[0]==="Remates observados")[1],null);
 assert.match(model.scope,/Local/);assert.match(model.scope,/1 de 2/);assert.match(model.scope,/Cobertura parcial/);
 assert.equal(model.tables[3].rows.length,2);assert.equal(model.tables[3].rows[1][4],"Error de lectura");
});
test("no mezcla clubes, otros jugadores ni filtros; identidad privada exacta",()=>{
 const other=fixture(match("m_4"),"p_2"),s={...sample,fixtures:[a,b,c,other]};
 const {model}=buildClubSpatialReport(s,{playerId:"p_1",venue:"all",generatedAt:now});
 assert.equal(model.identity.id,"p_1");assert.equal(model.kpis.find(x=>x[0]==="Acciones de calor")[1],14);assert.equal(model.tables[3].rows[3][4],"Sin evidencia individual");assert.ok(!JSON.stringify(model).includes("p_2"));
 assert.throws(()=>buildClubSpatialReport(s,{playerId:"p_2",venue:"away",generatedAt:now}),/no figura/);
});
test("no atribuye mapas o estadísticas a una fuente distinta ni a fechas inválidas",()=>{
 assert.throws(()=>buildClubSpatialReport({...sample,source:"StatsBomb"},{playerId:"p_1",generatedAt:now}));
 assert.throws(()=>buildClubSpatialReport(sample,{playerId:"p_1",venue:"unknown",generatedAt:now}));
 assert.throws(()=>buildClubSpatialReport(sample,{playerId:"p_1",generatedAt:"2026-12-05T00:00:00.000Z"}));
});
test("no exporta notas privadas ni tokens ni payloads originales",()=>{
 const {model}=buildClubSpatialReport({...sample,notes:["PRIVADO"],token:"PRIVADO"},{playerId:"p_1",generatedAt:now});
 assert.ok(!JSON.stringify(model).includes("PRIVADO"));assert.equal(model.sources[0].url,null);assert.equal(model.temporal.length,0);
});
