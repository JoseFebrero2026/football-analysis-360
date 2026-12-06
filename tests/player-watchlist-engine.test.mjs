import test from "node:test";
import assert from "node:assert/strict";
import {emptyWatchlist,parseWatchlist,validateWatchlist,trackPlayer,updateTracking,saveSnapshot,filterTracked,metricSeries,playerKey,createWatchlistStore} from "../fa360/player-watchlist-engine.js";
const first="2026-12-06T09:00:00.000Z",later="2026-12-06T10:00:00.000Z",last="2026-12-07T10:00:00.000Z";
const p=(id="p_1",extra={})=>({id,source:"PitchAPI",name:"Jugador de prueba",team:"Club A",teams:[{id:"A",name:"Club A"}],season:"2026/2027",asOf:first,competition:"IND_1_super-league",scope:"stored-match-sample",minutesDefinition:"PitchAPI:observed-match-minutes:v1",minutes:90,appearances:1,metrics:{goals:0,passes:40,recoveries:5},coverage:{goals:1,passes:1,recoveries:0},metricDefinitions:{goals:["g"],passes:["p"],recoveries:["r"]},...extra});
test("lista vacía y validación cerrada ante datos dañados",()=>{assert.deepEqual(parseWatchlist(null),emptyWatchlist());assert.throws(()=>parseWatchlist(""),/vacío/);assert.throws(()=>parseWatchlist("{bad"),/no válido/);assert.throws(()=>validateWatchlist({schema:"other",entries:[]}))});
test("identidad estable pese al traspaso; homónimos no fusionados",()=>{
 let s=trackPlayer(emptyWatchlist(),p(),first);s=trackPlayer(s,p("p_1",{team:"Club B",asOf:later}),later);s=trackPlayer(s,p("p_2"),later);
 assert.equal(s.entries.length,2);assert.equal(s.entries[0].team,"Club B");assert.equal(s.entries[0].createdAt,first);assert.throws(()=>trackPlayer(s,p("p_1",{source:"StatsBomb"}),later));
});
test("prioridad, fecha y observaciones conservan hechos, hipótesis y recomendación",()=>{
 const a=p();let s=trackPlayer(emptyWatchlist(),a,first);
 s=updateTracking(s,playerKey(a),{stage:"priority",reviewOn:"2026-12-07",note:{observedOn:"2026-12-05",facts:"Hecho",interpretation:"Hipótesis",recommendation:"Revisar",evidence:"Partido A"}},later);
 assert.equal(s.entries[0].stage,"priority");assert.equal(s.entries[0].notes[0].facts,"Hecho");assert.equal(s.entries[0].notes[0].interpretation,"Hipótesis");
 assert.equal(filterTracked(s,{due:true,today:"2026-12-06"}).length,0);assert.equal(filterTracked(s,{due:true,today:"2026-12-07"}).length,1);
 s=updateTracking(s,playerKey(a),{stage:"archived",reviewOn:"2026-12-07"},last);assert.equal(filterTracked(s,{due:true,today:"2026-12-07"}).length,0);assert.equal(s.entries[0].notes.length,1);
});
test("no guarda observaciones vacías, fechas imposibles o futuras",()=>{
 const a=p(),s=trackPlayer(emptyWatchlist(),a,first);
 for(const note of [{observedOn:"2026-12-05"},{observedOn:"2026-02-31",facts:"X"},{observedOn:"2026-12-08",facts:"X"}])assert.throws(()=>updateTracking(s,playerKey(a),{stage:"watch",note},later));
});
test("lecturas conservan cero, excluyen métricas incompletas y no duplican muestra",()=>{
 const a=p(),s=saveSnapshot(emptyWatchlist(),a,later),next=saveSnapshot(s,a,last),m=next.entries[0].snapshots[0].metrics;
 assert.equal(next.entries[0].snapshots.length,1);assert.equal(m.goals.per90,0);assert.equal(m.passes.per90,40);assert.equal(m.recoveries,undefined);
 assert.equal(s.entries[0].snapshots[0].capturedAt,later);
});
test("series separan temporadas, clubes y definiciones, sin imputar ausencias",()=>{
 let s=saveSnapshot(emptyWatchlist(),p(),first);
 s=saveSnapshot(s,p("p_1",{asOf:later,metrics:{passes:50}}),later);
 s=saveSnapshot(s,p("p_1",{asOf:last,season:"2025/2026"}),last);
 const g=metricSeries(s.entries[0],"passes");assert.equal(g.length,2);assert.deepEqual(g[0].points.map(x=>x.value),[40,50]);
 assert.equal(metricSeries(s.entries[0],"recoveries").length,0);
 const b=saveSnapshot(s,p("p_1",{asOf:"2026-12-08T10:00:00.000Z",team:"Club B",teams:[{id:"B",name:"Club B"}]}),"2026-12-08T10:00:00.000Z");
 assert.equal(metricSeries(b.entries[0],"passes").length,3);
});
test("almacenamiento usa revisión exacta y conserva datos si falla la escritura",async()=>{
 let row=null,expected=[],fail=false;
 const store=createWatchlistStore({getRow:()=>row,writeRow:async({content,expectedUpdatedAt})=>{expected.push(expectedUpdatedAt);if(fail)throw Error("conflicto");row={content,updated_at:later}}});
 await store.change(s=>trackPlayer(s,p(),first));assert.deepEqual(expected,[null]);assert.equal(store.read().entries.length,1);
 fail=true;await assert.rejects(store.change(s=>trackPlayer(s,p("p_2"),later)),/conflicto/);assert.deepEqual(expected,[null,later]);assert.equal(store.read().entries.length,1);
 fail=false;await store.change(s=>trackPlayer(s,p(),later));assert.equal(expected.length,2);
});
test("no sobrescribe un documento remoto corrupto ni admite dos escrituras simultáneas",async()=>{
 let writes=0;const bad=createWatchlistStore({getRow:()=>({content:"broken",updated_at:first}),writeRow:async()=>{writes++}});
 await assert.rejects(bad.change(s=>trackPlayer(s,p(),first)));assert.equal(writes,0);
 let release;const store=createWatchlistStore({getRow:()=>null,writeRow:()=>new Promise(resolve=>{release=resolve})});
 const wait=store.change(s=>trackPlayer(s,p(),first));await assert.rejects(store.change(s=>trackPlayer(s,p("p_2"),first)),/en curso/);release();await wait;
});
