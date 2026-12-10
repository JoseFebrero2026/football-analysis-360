import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {PLAYER_METRIC_SOURCES,validatePlayerMetrics,validatePlayerMetricsManifest,validatePlayerMetricsPair,metricOf,availablePlayerMetrics,filterPlayerMetrics,comparePlayerMetrics} from "../fa360/isl-player-current-engine.js";
const {fixture,manifest}=createRequire(import.meta.url)("./fixtures/isl-player-current.cjs");
test("Admite una colección parcial de categorías con corte no publicado y posición fechada",()=>{
 const data=validatePlayerMetrics(fixture());assert.equal(data.results_cutoff,null);assert.equal(data.players.length,6);assert.deepEqual(availablePlayerMetrics(data).map(x=>x.key),["goals","assists"]);
});
test("Distingue un cero publicado de una métrica ausente",()=>{
 const data=fixture();assert.deepEqual(metricOf(data.players[2],"goals"),{available:false,value:null,appearances:null,source_url:null,checked_at:null});assert.equal(metricOf(data.players[3],"goals").value,0);assert.equal(metricOf(data.players[3],"goals").available,true);
});
test("Rechaza otras temporadas, IDs repetidos, cuentas desajustadas y fuentes ajenas",()=>{
 for(const change of [d=>d.season="2021/22",d=>d.players[1].isl_player_id=d.players[0].isl_player_id,d=>d.sources.goals.published_count=6,d=>d.players[0].metrics.goals.source_url="https://example.com",d=>d.players[0].metrics.goals.appearances=0,d=>d.players[0].profile_url="javascript:alert(1)",d=>d.players[0].profile_url=d.players[1].profile_url,d=>d.players[0].position.source_url=d.players[1].position.source_url,d=>d.players[0].minutes=700]){const data=fixture();change(data);assert.throws(()=>validatePlayerMetrics(data))}
});
test("Rechaza fechas ficticias y exposición de métrica sin fuente",()=>{
 for(const change of [d=>d.results_cutoff="2026-02-31",d=>d.results_cutoff="2026-12-11",d=>d.sources.goals=null,d=>d.players[0].position.checked_at="2027-01-01",d=>d.players[0].position.season="2024/25",d=>d.players[0].metrics.goals.checked_at="2026-12-11T00:00:00Z"]){const data=fixture();change(data);assert.throws(()=>validatePlayerMetrics(data))}
});
test("Filtros por ID/club/posición y acentos mantienen identidades independientes",()=>{
 const data=fixture();assert.deepEqual(filterPlayerMetrics(data,{query:"alex"}).map(p=>p.isl_player_id),["1001"]);assert.deepEqual(filterPlayerMetrics(data,{clubId:"496",position:"FWD"}).map(p=>p.isl_player_id),["1001","1003"]);assert.equal(filterPlayerMetrics(data,{query:"1002"})[0].name,"Boris Dos");
});
test("Orden por total mantiene N/D al final y no confunde cero con ausencia",()=>{
 const data=fixture();const highest=filterPlayerMetrics(data,{}),lowest=filterPlayerMetrics(data,{order:"lowest"});assert.equal(highest[0].isl_player_id,"1001");assert.equal(highest.at(-1).isl_player_id,"1003");assert.equal(lowest[0].isl_player_id,"1004");assert.equal(lowest.at(-1).isl_player_id,"1003");
});
test("Comparación admite de dos a cinco jugadores únicos y preserva PJ propios y N/D",()=>{
 const data=fixture(),model=comparePlayerMetrics(data,["1001","1002","1003"]);assert.equal(model.metrics[0].values[0].appearances,8);assert.equal(model.metrics[0].values[1].appearances,7);assert.equal(model.metrics[0].values[2].available,false);assert.equal(model.metrics[1].values[0].available,false);assert.equal(model.minutesAvailable,false);
 for(const ids of [["1001"],["1001","1001"],["1001","9999"],data.players.map(p=>p.isl_player_id)])assert.throws(()=>comparePlayerMetrics(data,ids));
});
test("El índice apunta a un archivo local fechado del mismo ámbito y exige coincidencia exacta",()=>{
 assert.equal(validatePlayerMetricsPair(manifest(),fixture()).players.length,6);
 for(const change of [m=>m.path="https://example.com/data.json",m=>m.path="./data/verified/../players.json",m=>m.path="./data/verified/isl-player-metrics-2026-12-09.json",m=>m.season="2021/22",m=>m.snapshot_date="2026-02-31"]){const m=manifest();change(m);assert.throws(()=>validatePlayerMetricsManifest(m))}
 const data=fixture();data.checked_at="2026-12-10T09:00:00Z";assert.throws(()=>validatePlayerMetricsPair(manifest(),data,{now:"2026-12-10T12:00:00Z"}),/índice/);
});
test("La fuente oficial debe ser de la categoría y temporada exactas, incluso si se alteran juntas fuente y filas",()=>{
 for(const [key,url] of [["goals",PLAYER_METRIC_SOURCES.assists],["goals","https://www.indiansuperleague.com/stats/999-153-assists-player-statistics"],["assists",PLAYER_METRIC_SOURCES.shots]]){
  const data=fixture();data.sources[key].source_url=url;for(const p of data.players)if(p.metrics[key])p.metrics[key].source_url=url;assert.throws(()=>validatePlayerMetrics(data),/Fuente/);
 }
 for(const change of [s=>s.season="2021/22",s=>s.season_id="999",s=>s.season=null,s=>s.season_id=null]){const data=fixture();change(data.sources.goals);assert.throws(()=>validatePlayerMetrics(data),/temporada/)}
 const good=fixture();good.sources.goals.season="2026/27";good.sources.goals.season_id="944";assert.equal(validatePlayerMetrics(good).players.length,6);
});
test("Manifiesto y archivo no aceptan futuro coincidente, fechas antiguas falsas ni un corte fuera de temporada",()=>{
 const now="2026-12-10T12:00:00Z";
 for(const [snapshot,checked] of [["2099-12-10","2099-12-10T08:30:55Z"],["2020-12-10","2026-12-10T08:30:55Z"],["2026-12-10","2026-12-10T12:00:01Z"],["2027-07-01","2027-07-01T08:00:00Z"],["2026-12-09","2026-12-10T08:30:55Z"]]){
  const data=fixture(),index=manifest();data.snapshot_date=index.snapshot_date=snapshot;data.checked_at=index.checked_at=checked;index.path="./data/verified/isl-player-metrics-"+snapshot+".json";
  assert.throws(()=>validatePlayerMetrics(data,{now}),/Fechas/);assert.throws(()=>validatePlayerMetricsManifest(index,{now}),/Fechas/);assert.throws(()=>validatePlayerMetricsPair(index,data,{now}),/Fechas/);
 }
 const data=fixture();data.results_cutoff="2026-06-30";assert.throws(()=>validatePlayerMetrics(data,{now}),/Fechas/);
 const oldSource=fixture();oldSource.sources.goals.checked_at="2020-12-10T08:30:00Z";assert.throws(()=>validatePlayerMetrics(oldSource,{now}),/Fuente/);
});
test("La fecha de recopilación sigue el día de India y distingue el cambio de día UTC",()=>{
 const data=fixture(),index=manifest(),checked="2026-12-09T20:00:00Z";
 data.checked_at=index.checked_at=checked;
 for(const source of Object.values(data.sources))if(source)source.checked_at=checked;
 for(const p of data.players)for(const m of Object.values(p.metrics))if(m)m.checked_at=checked;
 assert.equal(validatePlayerMetricsPair(index,data,{now:"2026-12-10T00:00:00Z"}).snapshot_date,"2026-12-10");
 data.snapshot_date=index.snapshot_date="2026-12-09";index.path="./data/verified/isl-player-metrics-2026-12-09.json";
 assert.throws(()=>validatePlayerMetricsPair(index,data,{now:"2026-12-10T00:00:00Z"}),/Fechas/);
});
