import test from "node:test";
import assert from "node:assert/strict";
import {collectPlayer,validateMatch,eventWindow,summarize,drawable} from "../fa360/player-spatial-engine.js";
const m={id:"3817870",season:"2021/22",home_team_id:7288,away_team_id:7283};
const event=(id,type,extra={})=>({id,period:1,minute:12,second:0,team:{id:7288},player:{id:26754},type:{name:type},location:[20,40],...extra});
const xi=[{id:"xi-a",type:{name:"Starting XI"},team:{id:7288}},{id:"xi-b",type:{name:"Starting XI"},team:{id:7283}}];
const raw=[...xi,event("p1","Pass",{pass:{end_location:[40,50]}}),event("p2","Pass",{pass:{end_location:[0,80],outcome:{name:"Incomplete"}}}),event("s1","Shot",{period:2,minute:70,shot:{statsbomb_xg:0.3,outcome:{name:"Goal"}}}),event("s2","Shot",{shot:{outcome:{name:"Off T"}}}),event("c","Carry",{carry:{end_location:[35,40]}}),event("d","Duel",{duel:{type:{name:"Tackle"},outcome:{name:"Won"}}}),event("r","Ball Receipt*"),event("pr","Pressure",{location:null}),event("other","Pass",{player:{id:999},pass:{end_location:[40,50]}}),event("opponent","Pass",{team:{id:7283},pass:{end_location:[40,50]}}),event("duel","Duel",{duel:{type:{name:"Aerial Lost"}}}),event("shootout","Shot",{period:5,minute:120,shot:{outcome:{name:"Goal"}}})];
const match={...m,events:raw.length};
test("verifica número de eventos e identidad del encuentro",()=>{
 assert.equal(validateMatch(raw,match).length,raw.length);
 assert.throws(()=>validateMatch(raw,{...match,events:99}),/número/);
 assert.throws(()=>validateMatch(raw,{...match,away_team_id:999}),/IDs/);
 assert.throws(()=>validateMatch([...raw,raw[2]],{...match,events:raw.length+1}),/identificador/);
 assert.throws(()=>validateMatch(raw,{...match,season:"2026/27"}),/temporada/);
});
test("selecciona solo el ID de jugador y club, sin penaltis de tanda",()=>{
 const a=collectPlayer(raw,match,7288,26754),s=summarize(a);
 assert.equal(a.length,8);assert.equal(s.groups.passes.length,2);assert.equal(s.passRate,.5);
 assert.equal(s.groups.shots.length,2);assert.equal(s.goals,1);assert.equal(s.xg,null);
 assert.equal(s.groups.defence.length,2);assert.equal(s.groups.receipts.length,1);
 assert.equal(s.groups.carries.length,1);assert.equal(s.grid.reduce((a,b)=>a+b,0),6);
});
test("franjas respetan mitades y tiempo añadido",()=>{
 assert.equal(eventWindow({period:1,minute:14}),"1-15");
 assert.equal(eventWindow({period:1,minute:15}),"16-30");
 assert.equal(eventWindow({period:1,minute:47}),"31-45+");
 assert.equal(eventWindow({period:2,minute:45}),"46-60");
 assert.equal(eventWindow({period:2,minute:95}),"76-90+");
 assert.equal(eventWindow({period:3,minute:93}),"extra");
 assert.equal(eventWindow({period:5,minute:120}),null);
 const s=summarize(collectPlayer(raw,match,7288,26754),{window:"second"});
 assert.equal(s.actions.length,1);assert.equal(s.xg,.3);
});
test("no dibuja coordenadas ausentes y conserva cero real",()=>{
 const a=collectPlayer(raw,match,7288,26754);
 assert.equal(drawable(a.find(x=>x.id==="pr")),false);
 assert.equal(drawable(a.find(x=>x.id==="p2")),true);
 const broken=event("broken","Pass",{pass:{end_location:[121,80]}});
 assert.equal(drawable(collectPlayer([...xi,broken],{...m,events:3},7288,26754)[0]),false);
});
test("resultado explícito y contexto del proveedor no inventados",()=>{
 const a=collectPlayer(raw,match,7288,26754);
 assert.equal(summarize(a,{outcome:"yes"}).actions.length,4);
 assert.equal(summarize(a,{outcome:"unknown"}).actions.length,2);
 assert.equal(summarize(a,{pattern:"From Counter"}).actions.length,0);
});
