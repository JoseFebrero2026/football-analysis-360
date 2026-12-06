import test from "node:test";
import assert from "node:assert/strict";
import {validateRecentMatch,validateBlock,readRecentBlocks,recoverMissing,buildRecentStudy,exportValidatedStudy} from "../fa360/player-recent-study-engine.js";
// Synthetic tests only; no match data or credentials in production fixtures.
const season="2026/2027",m={match_id:"m_1",status:"finished",season,league_id:"l_1qpFVw",home_team_id:"t_a",away_team_id:"t_b",home_team_name:"A",away_team_name:"B"};
const basic=(id="p_1",team="t_a",mins=90)=>({player:{id,name:"Prueba"},team_id:team,stats:[{stats:{"Minutes played":{stat:{value:mins}},"Goals":{stat:{value:0}}}}]});
const adv=(id="p_1",team="t_a",mins=90)=>({player:{id},team_id:team,minutes_played:mins,passing:{passes:31}});
const heat={match_id:m.match_id,grid:{frame:"acting_ltr",cols:16,rows:12},players:[{player:{id:"p_1"},side:"home",cells:[[0,0,2],[15,11,3]]}]};
const shot={id:"s_1",player:{id:"p_1"},team_id:"t_a",x:95,y:34,expected_goals:.2,event_type:"Miss",minute:40};
const shots={match_id:m.match_id,periods:[{period:"FirstHalf",shots:[shot]}]};
const block=(type,payload)=>({match_id:m.match_id,data_type:type,payload,validation_status:"pending"});
test("temporada, competición e identidad del partido deben coincidir",()=>{
 assert.equal(validateRecentMatch(m,season),m);
 for(const patch of [{status:"live"},{season:"2025/2026"},{league_id:"other"},{away_team_id:m.home_team_id}])assert.throws(()=>validateRecentMatch({...m,...patch},season));
 assert.throws(()=>readRecentBlocks(m,[{...block("players",[]),match_id:"m_other"}],season));
});
test("bloques vacíos, ausentes y estructura inválida no equivalen a cobertura",()=>{
 const r=readRecentBlocks(m,[block("players",[]),block("advancedPlayers",{players:"bad"}),block("shots",{periods:[]})],season);
 assert.deepEqual(r.map(x=>x.status),["empty","invalid","missing","validated"]);
 assert.equal(r[0].validationStatus,"pending");
});
test("identidad exacta, duplicados y lado incompatible se rechazan",()=>{
 assert.throws(()=>validateBlock(m,"players",[basic(),basic()]));
 assert.throws(()=>validateBlock(m,"players",[basic("p_1","t_c")]));
 assert.throws(()=>validateBlock(m,"advancedPlayers",{match_id:"m_2",players:[adv()]}));
 assert.throws(()=>validateBlock(m,"heatmaps",{...heat,players:[{...heat.players[0],team_id:"t_b"}]}));
});
test("mapa de calor conserva orientación documentada, celdas y recuentos",()=>{
 const r=validateBlock(m,"heatmaps",heat)[0];assert.equal(r.grid.length,192);assert.equal(r.grid[0],2);assert.equal(r.grid[191],3);assert.equal(r.total,5);
 for(const cells of [[[16,0,1]],[[0,12,1]],[[0,0,-1]],[[0,0,1],[0,0,2]]])assert.throws(()=>validateBlock(m,"heatmaps",{...heat,players:[{...heat.players[0],cells}]}));
 assert.throws(()=>validateBlock(m,"heatmaps",{...heat,grid:{frame:"home_ltr"}}));
});
test("remates preservan coordenadas reales y xG ausente, sin duplicados",()=>{
 const r=validateBlock(m,"shots",shots)[0];assert.deepEqual(r.loc,[95,34]);assert.equal(r.xg,.2);
 const bad={...shot,id:"s_2",x:106,expected_goals:null};const x=validateBlock(m,"shots",{periods:[{shots:[bad]}]})[0];assert.equal(x.loc,null);assert.equal(x.xg,null);
 assert.throws(()=>validateBlock(m,"shots",{periods:[{shots:[shot,shot]}]}));
});
test("estudio aprovecha minutos, estadística y mapas del mismo ID, sin fabricar valores",()=>{
 const r=readRecentBlocks(m,[block("players",[basic()]),block("advancedPlayers",{players:[adv()]}),block("heatmaps",heat),block("shots",shots)],season);
 const p=buildRecentStudy(m,season,r).people[0];assert.equal(p.minutes,90);assert.equal(p.metrics.find(x=>x.key==="goals").value,0);assert.equal(p.metrics.find(x=>x.key==="assists").value,null);assert.equal(p.metrics.find(x=>x.key==="passes").value,31);assert.equal(p.heat.total,5);assert.equal(p.shots.length,1);
});
test("conflicto de minutos o equipo impide combinar datos; no imputa minutos por eventos",()=>{
 let r=readRecentBlocks(m,[block("players",[basic()]),block("advancedPlayers",{players:[adv("p_1","t_a",89)]}),block("heatmaps",heat)],season);
 let p=buildRecentStudy(m,season,r).people[0];assert.equal(p.minutes,null);assert.ok(p.conflict);assert.equal(p.metrics.find(x=>x.key==="goals").value,null);
 r=readRecentBlocks(m,[block("players",[basic("p_1","t_b")]),block("heatmaps",heat),block("shots",shots)],season);p=buildRecentStudy(m,season,r).people[0];assert.equal(p.heat,null);assert.equal(p.shots,null);assert.ok(p.conflict);
 p=buildRecentStudy(m,season,readRecentBlocks(m,[block("heatmaps",heat)],season)).people[0];assert.equal(p.minutes,null);
});
test("recuperación solo consulta bloques individuales ausentes, respeta cuota y no persiste",async()=>{
 const stored=readRecentBlocks(m,[block("players",[basic()])],season),calls=[];
 const result=await recoverMissing(m,season,stored,async body=>{calls.push(body);return {data:{players:[adv()]},quotaRemaining:0}});
 assert.equal(result.requests,1);assert.deepEqual(calls,[{action:"advancedPlayers",matchId:"m_1"}]);assert.ok(result.stopped);assert.equal(result.results[1].origin,"PitchAPI · consulta directa");assert.equal(stored[1].status,"missing");assert.equal(result.results[2].status,"missing");
});
test("detiene nuevas solicitudes si hay un error o cancelación",async()=>{
 const stored=readRecentBlocks(m,[],season);let calls=0;
 const r=await recoverMissing(m,season,stored,async()=>{calls++;throw Error("HTTP 429")});assert.equal(calls,1);assert.ok(r.stopped.includes("429"));
 const ctl=new AbortController();ctl.abort();await assert.rejects(recoverMissing(m,season,stored,async()=>{calls++},{signal:ctl.signal}),{name:"AbortError"});assert.equal(calls,1);
});
test("exporta solo bloques validados, con fuente y sin credenciales ni datos de otra temporada",()=>{
 const r=readRecentBlocks(m,[block("players",[basic()]),block("heatmaps",{grid:{frame:"bad"},players:[]})],season);
 const e=exportValidatedStudy(m,season,r);assert.equal(e.season,season);assert.equal(e.blocks.length,1);assert.equal(e.blocks[0].origin,"Supabase");assert.equal(e.matchId,m.match_id);
});
