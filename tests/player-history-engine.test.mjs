import test from "node:test";
import assert from "node:assert/strict";
import {aggregatePlayers} from "../fa360/player-season-engine.js";
import {buildPlayerHistory,loadPlayerHistory,observedMetric,metricPer90} from "../fa360/player-history-engine.js";
// Registros sintéticos exclusivos de pruebas.
const row=(season,club,match,extra={})=>({source:"PitchAPI",id:"p_1",name:"Jugador de prueba",season,teamId:club,team:club,matchId:match,minutes:90,metrics:{goals:1,passes:20},...extra});
test("el mismo ID conserva trayectoria entre temporadas y clubes",()=>{
 const p=buildPlayerHistory([row("2025/2026","club_antiguo","m_1"),row("2026/2027","club_nuevo","m_2"),row("2026/2027","club_tercero","m_3")]);
 assert.equal(p.length,1);assert.equal(p[0].stints.length,3);assert.equal(p[0].stints[0].team,"club_antiguo");
 assert.deepEqual(p[0].stints.map(s=>s.minutes),[90,90,90]);
});
test("homónimos y fuentes distintas no se fusionan",()=>{
 const r=row("2025/2026","club","m_1");
 assert.equal(buildPlayerHistory([r,{...r,id:"p_2"},{...r,source:"Otra fuente"}]).length,3);
});
test("un jugador transferido se puede encontrar en todos sus equipos sin repetir etiquetas",()=>{
 const p=aggregatePlayers([row("2026/2027","A","m_1"),row("2026/2027","B","m_2"),row("2026/2027","B","m_3"),row("2026/2027","A","m_4")])[0];
 assert.deepEqual(p.teams,[{id:"A",name:"A"},{id:"B",name:"B"}]);assert.equal(p.team,"A / B");
});
test("indicadores incompletos no se convierten en totales o tasas",()=>{
 const s=buildPlayerHistory([row("2025/2026","A","m_1"),row("2025/2026","A","m_2",{metrics:{passes:0}})])[0].stints[0];
 assert.equal(observedMetric(s,"goals"),null);assert.equal(metricPer90(s,"goals"),null);
 assert.equal(observedMetric(s,"passes"),20);assert.equal(metricPer90(s,"passes"),10);
});
test("rechaza duplicados y temporadas fuera del alcance",()=>{
 const a=row("2025/2026","A","m_1");
 assert.throws(()=>buildPlayerHistory([a,a]),/Duplicado/);
 assert.throws(()=>buildPlayerHistory([row("2021/2022","A","m_2")]),/válidos/);
});
const match={match_id:"m_1",status:"finished",home_team_id:"t_a",home_team_name:"A",away_team_id:"t_b",away_team_name:"B"};
test("un calendario sin estadísticas no acredita cobertura",async()=>{
 const client={matches:async(_l,s)=>{if(s==="2026/2027")throw Error("Sin calendario");return [match]},matchData:async()=>[]};
 const result=await loadPlayerHistory(client);
 assert.deepEqual(result.players,[]);assert.equal(result.coverage[0].finished,1);assert.equal(result.coverage[0].withRows,0);
 assert.equal(result.coverage[0].status,"unavailable");assert.equal(result.coverage[1].finished,null);
});
test("una temporada sin cobertura no oculta registros válidos de la otra",async()=>{
 const client={matches:async(_l,s)=>s==="2025/2026"?[]:[match],matchData:async()=>[
  {data_type:"players",payload:[{player:{id:"p_1",name:"Jugador de prueba"},team_id:"t_a",stats:[{stats:{"Minutes played":{stat:{value:90}}}}]}]}
 ]};
 const result=await loadPlayerHistory(client);
 assert.equal(result.players.length,1);assert.equal(result.coverage[0].status,"unavailable");
 assert.equal(result.coverage[1].status,"partial");assert.equal(result.coverage[1].withBothTeams,0);
 assert.equal(result.players[0].stints[0].season,"2026/2027");
});
test("cancelar la lectura no entrega una trayectoria parcial",async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(loadPlayerHistory({},{signal:controller.signal}),{name:"AbortError"});
});
