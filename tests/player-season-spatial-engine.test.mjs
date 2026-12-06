import test from "node:test";
import assert from "node:assert/strict";
import {clubCalendar,compactMatchSpatial,loadClubSpatialSeason,summarizeClubSpatial} from "../fa360/player-season-spatial-engine.js";
const season="2026/2027",clubId="t_a";
const m=(id,away=false,extra={})=>({match_id:id,status:"finished",season,league_id:"l_1qpFVw",home_team_id:away?"t_b":"t_a",away_team_id:away?"t_a":"t_b",home_team_name:away?"B":"A",away_team_name:away?"A":"B",...extra});
const basic=(id,minutes,team=clubId)=>({player:{id,name:"Prueba"},team_id:team,stats:minutes===null?[]:[{stats:{"Minutes played":{stat:{value:minutes}}}}]});
const blocks=(match,{minutes=90,cells=[[2,3,4]],shots=true,id="p_1",team=clubId,heat=true,otherShot=false}={})=>{
 const out=[{match_id:match.match_id,data_type:"players",payload:[basic(id,minutes,team)]}];
 if(heat)out.push({match_id:match.match_id,data_type:"heatmaps",payload:{match_id:match.match_id,grid:{frame:"acting_ltr",cols:16,rows:12},players:[{player:{id},team_id:team,cells}]}});
 if(shots!==null)out.push({match_id:match.match_id,data_type:"shots",payload:{periods:[{shots:shots?[{id:"s_1",player:{id:otherShot?"p_other":id},team_id:team,x:90,y:30,expected_goals:.2,event_type:"Miss"}]:[]}]}});
 return out;
};
const sample=fixtures=>({schema:"fa360.club-spatial-sample-v1",season,clubId,club:"A",fixtures,consultedAt:"2026-12-06T17:00:00.000Z"});
const p=s=>summarizeClubSpatial(sample(s)).players.find(x=>x.id==="p_1");
test("selecciona solo el club, temporada y partidos únicos",()=>{
 const a=m("m_1"),b=m("m_2",true),other=m("m_3",false,{home_team_id:"t_c",home_team_name:"C"});
 assert.deepEqual(clubCalendar([a,b,other],season,clubId).map(x=>x.match_id),["m_1","m_2"]);
 assert.throws(()=>clubCalendar([a,a],season,clubId),/duplicado/);
 assert.throws(()=>clubCalendar([m("m_1",false,{season:"2025/2026"})],season,clubId));
});
test("acumula coordenadas con orientación original y remates con ID de partido",()=>{
 const a=m("m_1"),b=m("m_2",true);
 const fa=compactMatchSpatial(a,season,clubId,blocks(a)),fb=compactMatchSpatial(b,season,clubId,blocks(b,{minutes:45,cells:[[2,3,2]]}));
 const player=p([fa,fb]);assert.equal(player.heat.grid[50],6);assert.equal(player.heat.total,6);assert.equal(player.heatMatches,2);assert.equal(player.knownMinutes,135);assert.equal(player.heatPer90,4);
 assert.equal(player.shots.length,2);assert.deepEqual(player.shots.map(s=>[s.matchId,s.id]),[["m_1","s_1"],["m_2","s_1"]]);assert.equal(player.shotsPer90,90*2/135);
 const away=summarizeClubSpatial(sample([fa,fb]),"away");assert.equal(away.coverage.stored,1);assert.equal(away.players[0].heat.total,2);
});
test("ausencia de coordenadas no se convierte en calor cero ni en aparición oficial",()=>{
 const a=m("m_1"),b=m("m_2");
 const x=compactMatchSpatial(a,season,clubId,blocks(a,{minutes:30,heat:false,shots:null}));
 const y=compactMatchSpatial(b,season,clubId,blocks(b,{minutes:0,heat:false,shots:null}));
 const player=p([x,y]);assert.equal(player.heat,null);assert.equal(player.shots,null);assert.equal(player.observedMatches,1);assert.equal(player.knownMinutes,30);assert.equal(player.heatPer90,null);
});
test("muestra espacial con minutos desconocidos conserva mapa, no tasa",()=>{
 const a=m("m_1"),b=m("m_2");
 const x=compactMatchSpatial(a,season,clubId,blocks(a)),y=compactMatchSpatial(b,season,clubId,blocks(b,{minutes:null}));
 const player=p([x,y]);assert.equal(player.heatMatches,2);assert.equal(player.heatMinutes,90);assert.equal(player.heatMinutesUnknown,1);assert.equal(player.heatPer90,null);assert.equal(player.shotsPer90,null);
});
test("cero en lista de remates observada se distingue de lista global vacía",()=>{
 const a=m("m_1"),b=m("m_2");
 const x=compactMatchSpatial(a,season,clubId,blocks(a,{otherShot:true})),y=compactMatchSpatial(b,season,clubId,blocks(b,{shots:false}));
 assert.deepEqual(p([x]).shots,[]);assert.equal(p([x]).shotMatches,1);assert.equal(p([y]).shots,null);assert.equal(p([y]).shotMatches,0);
});
test("identidad y exposición contradictorias se excluyen y se explican",()=>{
 const a=m("m_1");const x=compactMatchSpatial(a,season,clubId,blocks(a,{minutes:0}));
 const player=p([x]);assert.equal(player.conflicts,1);assert.equal(player.observedMatches,0);assert.equal(player.heat,null);assert.equal(player.shots,null);assert.ok(player.matchRows[0].conflict);
});
test("no combina jugadores por nombre ni partidos repetidos",()=>{
 const a=m("m_1"),b=m("m_2");
 const x=compactMatchSpatial(a,season,clubId,blocks(a)),y=compactMatchSpatial(b,season,clubId,blocks(b,{id:"p_2"}));
 assert.equal(summarizeClubSpatial(sample([x,y])).players.length,2);assert.throws(()=>summarizeClubSpatial(sample([x,x])),/duplicado/);
});
test("lecturas fallidas permanecen en denominador y no causan ceros artificiales",async()=>{
 const matches=[m("m_1"),m("m_2"),m("m_3")],calls=[];
 const result=await loadClubSpatialSeason({matchData:async id=>{calls.push(id);if(id==="m_2")throw Error("HTTP 429");return blocks(matches[0])}},{season,clubId,matches});
 const s=summarizeClubSpatial(result);assert.deepEqual(calls,["m_1","m_2"]);assert.equal(s.coverage.stored,3);assert.equal(s.coverage.read,1);assert.equal(s.coverage.failed,1);assert.equal(s.coverage.unread,1);assert.equal(s.players[0].heat.total,4);
});
test("cancelación no publica un acumulado interrumpido",async()=>{
 const ctl=new AbortController();let calls=0;
 await assert.rejects(loadClubSpatialSeason({matchData:async()=>{calls++;ctl.abort();return []}},{season,clubId,matches:[m("m_1"),m("m_2")],signal:ctl.signal}),{name:"AbortError"});
 assert.equal(calls,1);
});
