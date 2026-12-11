/* Regression evidence for the acquired goalkeeper tables, not a live-provider check. */
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {validatePlayerMetrics,validatePlayerMetricsPair,metricOf,filterPlayerMetrics,comparePlayerMetrics,buildPlayerComparisonReading} from "../fa360/isl-player-current-engine.js";
import {buildPlayerScatter} from "../fa360/isl-player-scatter.js";
import {comparisonQuery,readComparisonContext} from "../fa360/isl-player-comparison-context.js";

const read=path=>JSON.parse(readFileSync(new URL("../"+path,import.meta.url),"utf8"));
const previous=read("data/verified/isl-player-metrics-2026-12-10.json");
const snapshot=read("data/verified/isl-player-metrics-2026-12-11.json");
const candidate=read("data/candidates/isl-goalkeeper-candidate-2026-12-11.json");
const now="2026-12-11T12:00:00Z",fieldKeys=["goals","assists","shots","chances_created"],keeperKeys=["saves","clean_sheets"];
const keeperIds=["55664","176157","19153"];
const data=()=>validatePlayerMetrics(structuredClone(snapshot),{now});

test("Porteros: unión por ID conserva todos los datos anteriores y sus propias fechas",()=>{
 const next=data(),byId=new Map(next.players.map(player=>[player.isl_player_id,player]));
 assert.equal(byId.size,254);assert.equal(next.players.length,254);
 assert.equal(new Set(next.players.map(player=>player.club_id)).size,13);
 assert.equal(next.results_cutoff,null);
 assert.equal(next.checked_at,"2026-12-10T23:08:55Z");
 assert.equal(next.snapshot_date,"2026-12-11");
 for(const key of fieldKeys)assert.deepEqual(next.sources[key],previous.sources[key]);
 for(const old of previous.players){
  const actual=byId.get(old.isl_player_id);assert.ok(actual,"Identidad anterior conservada: "+old.isl_player_id);
  for(const [key,value] of Object.entries(old))if(key!=="metrics")assert.deepEqual(actual[key],value,old.isl_player_id+" · "+key);
  for(const key of fieldKeys)assert.deepEqual(actual.metrics[key],old.metrics[key],old.isl_player_id+" · "+key);
 }
 const overlap=candidate.players.filter(player=>previous.players.some(old=>old.isl_player_id===player.isl_player_id));
 assert.deepEqual(overlap.map(player=>player.isl_player_id).sort(),["19153","26757","33958","55664"]);
 for(const observed of candidate.players){
  const actual=byId.get(observed.isl_player_id);
  assert.equal(actual.club_id,observed.club_id);assert.equal(actual.minutes,null);
  for(const key of keeperKeys)assert.deepEqual(actual.metrics[key],observed.metrics[key]);
 }
 const manifest={schema:"fa360.isl.player-metrics-manifest-v1",competition:next.competition,season:next.season,path:"./data/verified/isl-player-metrics-2026-12-11.json",snapshot_date:next.snapshot_date,checked_at:next.checked_at,results_cutoff:null};
 assert.equal(validatePlayerMetricsPair(manifest,next,{now}),next);
});

test("Porteros: 19 paradas, 13 porterías a cero y seis ausencias mantienen PJ y nulos",()=>{
 const next=data(),rows=filterPlayerMetrics(next,{group:"goalkeepers",metric:"saves"});
 assert.equal(rows.length,19);
 for(const [key,count,sum] of [["saves",19,340],["clean_sheets",13,23]]){
  const observed=rows.map(player=>metricOf(player,key)).filter(value=>value.available);
  assert.equal(observed.length,count);assert.equal(observed.reduce((total,value)=>total+value.value,0),sum);
  assert.equal(next.sources[key].published_count,count);
  assert.equal(next.sources[key].checked_at,candidate.checked_at);
  assert.ok(observed.every(value=>value.checked_at===candidate.checked_at));
 }
 assert.equal(rows.filter(player=>player.metrics.clean_sheets===null).length,6);
 assert.equal(metricOf(rows.find(player=>player.isl_player_id==="19153"),"clean_sheets").available,false);
 const map=buildPlayerScatter(next,rows,"saves","clean_sheets");
 assert.equal(map.population,19);assert.equal(map.points.length,13);assert.equal(map.missing,6);assert.equal(map.incompatible,0);
 assert.ok(!map.points.some(point=>point.id==="19153"));
 assert.deepEqual(map.points.find(point=>point.id==="55664"),{id:"55664",name:"Gurmeet Singh",club:"NorthEast United FC",clubId:"504",x:33,y:4,appearances:9});
 assert.deepEqual(filterPlayerMetrics(next,{group:"goalkeepers",metric:"clean_sheets",clubId:"2354"}).map(player=>player.isl_player_id).sort(),["19153","68805"]);
});

test("Porteros: cada selección muestra su familia de métricas sin alterar la colección histórica",()=>{
 const next=data(),keepers=comparePlayerMetrics(next,keeperIds);
 assert.deepEqual(keepers.metrics.map(metric=>metric.key),keeperKeys);assert.equal(keepers.minutesAvailable,false);
 assert.deepEqual(keepers.metrics[0].values.map(value=>[value.value,value.appearances]),[[33,9],[39,8],[18,6]]);
 assert.deepEqual(keepers.metrics[1].values.map(value=>value.value),[4,1,null]);
 const reading=buildPlayerComparisonReading(next,keeperIds);
 assert.deepEqual(reading.cards.map(card=>card.key),["goalkeeping"]);
 assert.equal(reading.cards[0].coverage,"partial");assert.equal(reading.appearancesDiffer,true);
 assert.equal(reading.evidence,null);
 assert.deepEqual(comparePlayerMetrics(next,["157105","186472"]).metrics.map(metric=>metric.key),fieldKeys);
 assert.deepEqual(comparePlayerMetrics(next,["55664","157105"]).metrics.map(metric=>metric.key),[...fieldKeys,...keeperKeys]);
 assert.equal(buildPlayerComparisonReading(next,["55664","157105"]).cards.length,3);
 assert.deepEqual(comparePlayerMetrics(previous,["55664","19153"]).metrics.map(metric=>metric.key),fieldKeys);
 assert.equal(buildPlayerComparisonReading(previous,["55664","19153"]).cards.length,2);
 // Published field metrics remain accessible for goalkeepers when explicitly selected.
 const creators=["55664","26757"];
 assert.deepEqual(comparePlayerMetrics(next,creators).metrics.map(metric=>metric.key),keeperKeys);
 const chances=comparePlayerMetrics(next,creators,{metric:"chances_created"});
 assert.deepEqual(chances.metrics.map(metric=>metric.key),[...fieldKeys,...keeperKeys]);
 assert.deepEqual(chances.metrics.find(metric=>metric.key==="chances_created").values.map(value=>[value.value,value.appearances]),[[1,9],[2,9]]);
 const creationReading=buildPlayerComparisonReading(next,creators,{metric:"chances_created"});
 assert.deepEqual(creationReading.cards.map(card=>card.key),["finishing","creation","goalkeeping"]);
 assert.equal(creationReading.sourceDatesDiffer,true);
 assert.deepEqual(comparePlayerMetrics(next,creators,{metric:"goals"}).metrics.map(metric=>metric.key),keeperKeys);
});

test("Porteros: rechaza más porterías a cero que partidos y no mezcla exposiciones en los ejes",()=>{
 const impossible=data();impossible.players.find(player=>player.isl_player_id==="176157").metrics.clean_sheets.value=9;
 assert.throws(()=>validatePlayerMetrics(impossible,{now}));
 const different=data();different.players.find(player=>player.isl_player_id==="176157").metrics.clean_sheets.appearances=7;
 const rows=filterPlayerMetrics(validatePlayerMetrics(different,{now}),{group:"goalkeepers",metric:"saves"});
 const map=buildPlayerScatter(different,rows,"saves","clean_sheets");
 assert.equal(map.incompatible,1);assert.equal(map.points.length,12);assert.equal(map.missing,6);
 assert.ok(!map.points.some(point=>point.id==="176157"));
});

test("Porteros: los enlaces conservan selección y categoría con las fechas originales",()=>{
 for(const metric of keeperKeys){
  const result=readComparisonContext(comparisonQuery(keeperIds,metric),data());
  assert.deepEqual(result,{selected:keeperIds,metric,basis:"total",notice:""});
 }
 const next=data(),selected=comparePlayerMetrics(next,["55664","157105"]);
 assert.equal(selected.metrics.find(metric=>metric.key==="saves").source.checked_at,candidate.checked_at);
 assert.equal(selected.metrics.find(metric=>metric.key==="goals").source.checked_at,previous.sources.goals.checked_at);
 assert.notEqual(selected.metrics.find(metric=>metric.key==="saves").source.checked_at,selected.metrics.find(metric=>metric.key==="goals").source.checked_at);
});
