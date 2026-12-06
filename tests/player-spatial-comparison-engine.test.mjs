import test from "node:test";
import assert from "node:assert/strict";
import {compareSpatialPair,loadSpatialPair} from "../fa360/player-spatial-comparison-engine.js";
const season="2026/2027",source="PitchAPI · Supabase";
const grid=(a,b)=>{const g=Array(192).fill(0);g[0]=a;g[1]=b;return {grid:g,total:a+b}};
const player=(id,minutes,heat,shots=null)=>({id,name:"Jugador "+id,minutes,conflict:null,heat,shots,ownGoals:shots===null?null:0});
const shot=(id,matchId,loc)=>({id,matchId,loc,xg:.1});
const f=(matchId,people,venue="home")=>({matchId,people,venue,state:"read",blocks:{heatmaps:"validated",shots:"validated"}});
const sample=(clubId,fixtures)=>({schema:"fa360.club-spatial-sample-v1",source,season,clubId,club:clubId,consultedAt:"2026-12-06T12:00:00.000Z",fixtures});
const pair=(a,b=a)=>({a,b,source,season});
const run=(p,extra={})=>compareSpatialPair(p,{playerA:"p_1",playerB:"p_2",...extra});
const a=sample("t_a",[f("m_1",[player("p_1",90,grid(20,20)),player("p_2",45,grid(5,5))])]);
test("porcentajes con escala compartida, no dependen del volumen",()=>{
 const m=run(pair(a)).metrics[0];assert.equal(m.comparable,true);assert.equal(m.maximum,50);assert.equal(m.players[0].values[0],50);assert.equal(m.players[1].values[0],50);
});
test("frecuencia usa minutos del indicador y una sola escala",()=>{
 const m=run(pair(a),{mode:"per90"}).metrics[0];assert.equal(m.maximum,20);assert.equal(m.players[1].values[0],10);
});
test("un jugador sin minutos conserva distribución pero bloquea comparación por 90",()=>{
 const s=sample("t_a",[f("m_1",[player("p_1",null,grid(2,2)),player("p_2",90,grid(3,3))])]);
 assert.equal(run(pair(s)).metrics[0].comparable,true);
 const m=run(pair(s),{mode:"per90"}).metrics[0];assert.equal(m.comparable,false);assert.equal(m.maximum,null);assert.equal(m.players[0].values,null);
});
test("partidos comunes se calculan de forma independiente por indicador",()=>{
 const s=sample("t_a",[f("m_1",[player("p_1",90,grid(1,1),[shot("s1","m_1",[100,34])]),player("p_2",90,grid(3,3),[])]),f("m_2",[player("p_1",90,grid(10,10)),player("p_2",90,null,[shot("s2","m_2",[90,10])])])]);
 const c=run(pair(s),{common:true,mode:"per90"});assert.equal(c.metrics[0].commonMatches,1);assert.equal(c.metrics[0].players[0].total,2);
 assert.equal(c.metrics[1].commonMatches,1);assert.equal(c.metrics[1].players[1].total,0);assert.equal(c.metrics[1].comparable,true);
});
test("cero remates es indefinido en distribución, y las coordenadas faltantes bloquean frecuencia",()=>{
 const s=sample("t_a",[f("m_1",[player("p_1",90,grid(1,1),[shot("s1","m_1",null)]),player("p_2",90,grid(1,1),[])])]);
 assert.equal(run(pair(s)).metrics[1].comparable,false);
 assert.equal(run(pair(s),{mode:"per90"}).metrics[1].comparable,false);
});
test("coordenadas en límites de campo se asignan a celdas válidas",()=>{
 const s=sample("t_a",[f("m_1",[player("p_1",90,grid(1,1),[shot("s1","m_1",[105,68])]),player("p_2",90,grid(1,1),[shot("s2","m_1",[0,0])])])]);
 const m=run(pair(s)).metrics[1];assert.equal(m.players[0].values[191],100);assert.equal(m.players[1].values[0],100);assert.equal(m.maximum,100);
});
test("clubes diferentes permiten descripción pero no filtro de compañeros, temporadas y fuentes no se mezclan",()=>{
 const b=sample("t_b",[f("m_2",[player("p_2",90,grid(1,4))])]);
 assert.equal(run(pair(a,b)).metrics[0].comparable,true);assert.throws(()=>run(pair(a,b),{common:true}));
 assert.throws(()=>run(pair(a,{...b,season:"2025/2026"})));assert.throws(()=>run(pair(a,{...b,source:"StatsBomb"})));assert.throws(()=>run(pair(a),{playerB:"p_1"}));
});
test("la falta de calor no equivale a cero y se conserva cobertura de partidos",()=>{
 const s=sample("t_a",[f("m_1",[player("p_1",90,null),player("p_2",90,grid(3,3))]),{matchId:"m_2",state:"failed",people:[],venue:"home"}]);
 const c=run(pair(s));assert.equal(c.coverage[0].failed,1);assert.equal(c.metrics[0].players[0].total,null);assert.equal(c.metrics[0].comparable,false);
});
test("lectura compartida evita repetir el partido al comparar dos clubes",async()=>{
 const matches=[{match_id:"m_1",status:"finished",season,league_id:"l_1qpFVw",home_team_id:"t_a",away_team_id:"t_b",home_team_name:"A",away_team_name:"B"}];let count=0;
 const p=await loadSpatialPair({matchData:async()=>{count++;return []}},{season,clubA:"t_a",clubB:"t_b",matches});assert.equal(count,1);assert.equal(p.a.fixtures.length,1);assert.equal(p.b.fixtures.length,1);
});
