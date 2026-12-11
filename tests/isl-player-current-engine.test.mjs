import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {PLAYER_METRIC_SOURCES,GOA_KERALA_COMPARISON_IDS,validatePlayerMetrics,validatePlayerMetricsManifest,validatePlayerMetricsPair,metricOf,validateComparisonBasis,measuredMetricOf,formatMetricMeasure,availablePlayerMetrics,filterPlayerMetrics,comparePlayerMetrics,buildPlayerComparisonReading} from "../fa360/isl-player-current-engine.js";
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
test("La lectura conserva identidad, ceros publicados y N/D en cada foco sin completar categorías ausentes",()=>{
 const data=validatePlayerMetrics(fixture()),model=buildPlayerComparisonReading(data,["1004","1003","1001","1005"]);
 const finishing=model.cards.find(card=>card.key==="finishing"),creation=model.cards.find(card=>card.key==="creation");
 assert.deepEqual(finishing.facts.map(fact=>fact.isl_player_id),["1004","1003","1001","1005"]);
 assert.equal(finishing.facts[0].metrics.find(metric=>metric.key==="goals").value,0);
 assert.equal(finishing.facts[0].metrics.find(metric=>metric.key==="goals").available,true);
 assert.equal(finishing.facts[1].metrics.find(metric=>metric.key==="goals").available,false);
 assert.equal(finishing.facts[1].metrics.find(metric=>metric.key==="goals").value,null);
 assert.ok(finishing.facts.every(fact=>fact.metrics.find(metric=>metric.key==="shots").available===false));
 assert.equal(finishing.sources.find(metric=>metric.key==="shots").source,null);
 assert.equal(creation.facts[3].metrics.find(metric=>metric.key==="assists").value,0);
 assert.equal(finishing.coverage,"partial");assert.equal(creation.coverage,"partial");
 assert.equal(model.playerCount,4);assert.equal(model.undocumentedPositions,1);assert.equal(model.appearancesDiffer,true);
 assert.deepEqual(model.positions,["MID","FWD"]);
});
test("La lectura mantiene PJ propios incluso cuando dos categorías del mismo jugador tienen distinta cobertura",()=>{
 const data=fixture(),checked=data.checked_at;
 data.sources.shots={source_url:PLAYER_METRIC_SOURCES.shots,checked_at:checked,published_count:1,pagination_exhausted:false,coverage_note:"Una fila sintética de cobertura parcial."};
 data.players[0].metrics.shots={value:7,appearances:6,source_url:PLAYER_METRIC_SOURCES.shots,checked_at:checked};
 const model=buildPlayerComparisonReading(validatePlayerMetrics(data),["1001","1002"]),card=model.cards[0];
 assert.deepEqual(card.facts[0].metrics.map(metric=>[metric.key,metric.value,metric.appearances]),[["goals",3,8],["shots",7,6]]);
 assert.equal(card.facts[1].metrics[0].appearances,7);assert.equal(card.facts[1].metrics[1].appearances,null);
 assert.equal(card.appearancesDiffer,true);assert.equal(model.appearancesDiffer,true);
 assert.equal(card.sources.find(metric=>metric.key==="shots").source.pagination_exhausted,false);
 assert.equal(model.minutesAvailable,false);
});
test("PJ iguales no acreditan minutos y un foco sin cifras sigue documentado como ausente",()=>{
 const data=fixture();
 for(const player of data.players.slice(0,2))for(const metric of Object.values(player.metrics))if(metric)metric.appearances=8;
 const same=buildPlayerComparisonReading(validatePlayerMetrics(data),["1001","1002"]);
 assert.equal(same.appearancesDiffer,false);assert.equal(same.minutesAvailable,false);
 assert.equal(same.results_cutoff,null);assert.equal(same.checked_at,data.checked_at);
 assert.equal(same.cards[0].sources[0].source.source_url,PLAYER_METRIC_SOURCES.goals);
 assert.deepEqual(same.positions,["FWD","MID"]);
 const absent=buildPlayerComparisonReading(data,["1001","1004"]).cards.find(card=>card.key==="creation");
 assert.equal(absent.coverage,"none");assert.ok(absent.facts.every(fact=>fact.metrics.every(metric=>!metric.available)));
});
test("El enlace al caso requiere ambos IDs oficiales y no reconoce nombres parecidos ni una sola identidad",()=>{
 const data=fixture();data.players[0].name="Nemil";data.players[1].name="Chiki";
 assert.equal(buildPlayerComparisonReading(data,["1001","1002"]).evidence,null);
 GOA_KERALA_COMPARISON_IDS.forEach((id,i)=>{data.players[i].isl_player_id=id;data.players[i].profile_url="https://www.indiansuperleague.com/players/test-"+id+"-profile"});
 validatePlayerMetrics(data);
 assert.equal(buildPlayerComparisonReading(data,[GOA_KERALA_COMPARISON_IDS[0],"1003"]).evidence,null);
 const pair=buildPlayerComparisonReading(data,[...GOA_KERALA_COMPARISON_IDS]);
 assert.equal(pair.evidence.scope,"1 partido");assert.equal(pair.evidence.href,"./caso-goa-kerala.html");
 assert.deepEqual(buildPlayerComparisonReading(data,[...GOA_KERALA_COMPARISON_IDS].reverse()).evidence,pair.evidence);
 assert.deepEqual(buildPlayerComparisonReading(data,[...GOA_KERALA_COMPARISON_IDS,"1003","1004","1005"]).evidence,pair.evidence);
 for(const ids of [[GOA_KERALA_COMPARISON_IDS[0]],[GOA_KERALA_COMPARISON_IDS[0],GOA_KERALA_COMPARISON_IDS[0]],data.players.map(player=>player.isl_player_id)])assert.throws(()=>buildPlayerComparisonReading(data,ids));
});

test("La base solo admite totales y por PJ; el formato español no cambia el valor calculado",()=>{
 assert.equal(validateComparisonBasis(),"total");assert.equal(validateComparisonBasis("per_appearance"),"per_appearance");
 for(const basis of ["per90","per_90","per_match","","TOTAL",null,0,{},["total"]]){
  assert.throws(()=>validateComparisonBasis(basis),/Base de comparación/);
  assert.throws(()=>measuredMetricOf(fixture().players[0],"goals",basis),/Base de comparación/);
  assert.throws(()=>formatMetricMeasure(null,basis),/Base de comparación/);
 }
 assert.equal(formatMetricMeasure(3),"3");assert.equal(formatMetricMeasure(0),"0");
 assert.equal(formatMetricMeasure(33/9,"per_appearance"),"3,67");assert.equal(formatMetricMeasure(1,"per_appearance"),"1,00");
 assert.equal(formatMetricMeasure(0,"per_appearance"),"0,00");assert.equal(formatMetricMeasure(null,"per_appearance"),"N/D");
 for(const value of [NaN,Infinity,-1,"1"]){assert.throws(()=>formatMetricMeasure(value),/Medida/);assert.throws(()=>formatMetricMeasure(value,"per_appearance"),/Medida/)}
 assert.throws(()=>formatMetricMeasure(0.5),/Medida/,"Un total decimal no debe redondearse como si fuera un entero publicado");
});

test("La medida derivada conserva total, PJ, fuente, consulta y la diferencia entre cero y N/D",()=>{
 const data=fixture(),before=structuredClone(data),raw=metricOf(data.players[0],"goals");
 assert.deepEqual(measuredMetricOf(data.players[0],"goals"),{...raw,measuredValue:3});
 assert.deepEqual(measuredMetricOf(data.players[0],"goals","per_appearance"),{...raw,measuredValue:3/8});
 const zero=measuredMetricOf(data.players[3],"goals","per_appearance"),absent=measuredMetricOf(data.players[2],"goals","per_appearance");
 assert.equal(zero.available,true);assert.equal(zero.value,0);assert.equal(zero.appearances,5);assert.equal(zero.measuredValue,0);
 assert.equal(absent.available,false);assert.equal(absent.value,null);assert.equal(absent.appearances,null);assert.equal(absent.measuredValue,null);
 assert.deepEqual(data,before);
 for(const appearances of [0,null,-1,1.5,Infinity]){const bad=structuredClone(data.players[0]);bad.metrics.goals.appearances=appearances;assert.throws(()=>measuredMetricOf(bad,"goals","per_appearance"),/PJ publicados/)}
});

test("La ordenación por PJ usa el cociente sin redondear y conserva ausencias al final",()=>{
 const data=validatePlayerMetrics(fixture()),before=structuredClone(data),ids=rows=>rows.map(player=>player.isl_player_id);
 assert.deepEqual(ids(filterPlayerMetrics(data,{metric:"goals"})),["1001","1002","1005","1006","1004","1003"]);
 assert.deepEqual(ids(filterPlayerMetrics(data,{metric:"goals",basis:"per_appearance"})),["1001","1006","1002","1005","1004","1003"]);
 assert.deepEqual(ids(filterPlayerMetrics(data,{metric:"goals",basis:"per_appearance",order:"lowest"})),["1004","1005","1002","1006","1001","1003"]);
 assert.deepEqual(data,before);
 const close=fixture();close.players[0].name="Zeta";close.players[0].metrics.goals.value=10;close.players[0].metrics.goals.appearances=23;
 close.players[1].name="Alfa";close.players[1].metrics.goals.value=3;close.players[1].metrics.goals.appearances=7;
 assert.equal(formatMetricMeasure(10/23,"per_appearance"),formatMetricMeasure(3/7,"per_appearance"));
 assert.deepEqual(ids(filterPlayerMetrics(validatePlayerMetrics(close),{basis:"per_appearance"})).slice(0,2),["1001","1002"],"La mayor tasa conserva prioridad aunque su etiqueta redondeada coincida");
 assert.throws(()=>filterPlayerMetrics(data,{basis:"per90",order:"name"}),/Base de comparación/);
});

test("Comparación y lectura calculan con los PJ propios de cada categoría sin modificar el original",()=>{
 const data=fixture(),checked=data.checked_at;
 data.sources.shots={source_url:PLAYER_METRIC_SOURCES.shots,checked_at:checked,published_count:1,pagination_exhausted:false,coverage_note:"Una fila sintética."};
 data.players[0].metrics.shots={value:7,appearances:6,source_url:PLAYER_METRIC_SOURCES.shots,checked_at:checked};
 validatePlayerMetrics(data);const before=structuredClone(data),ids=["1001","1002"];
 const model=comparePlayerMetrics(data,ids,{basis:"per_appearance"}),reading=buildPlayerComparisonReading(data,ids,{basis:"per_appearance"});
 assert.equal(model.basis,"per_appearance");assert.equal(reading.basis,"per_appearance");
 const goals=model.metrics.find(metric=>metric.key==="goals").values[0],shots=model.metrics.find(metric=>metric.key==="shots").values[0];
 assert.deepEqual([goals.value,goals.appearances,goals.measuredValue],[3,8,3/8]);
 assert.deepEqual([shots.value,shots.appearances,shots.measuredValue],[7,6,7/6]);
 assert.deepEqual(reading.cards[0].facts[0].metrics.map(metric=>metric.measuredValue),[3/8,7/6]);
 assert.equal(reading.appearancesDiffer,true);assert.equal(model.minutesAvailable,false);assert.equal(reading.minutesAvailable,false);
 assert.equal(comparePlayerMetrics(data,ids).basis,"total");assert.equal(buildPlayerComparisonReading(data,ids).basis,"total");
 assert.deepEqual(data,before);
 assert.throws(()=>comparePlayerMetrics(data,ids,{basis:"per90"}),/Base de comparación/);
 assert.throws(()=>buildPlayerComparisonReading(data,ids,{basis:"per90"}),/Base de comparación/);
});

test("Por PJ conserva las familias de porteros, sus ausencias y sus ocasiones creadas publicadas",()=>{
 const data=validatePlayerMetrics(JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-11.json",import.meta.url),"utf8"))),ids=["55664","26757"];
 const keepers=comparePlayerMetrics(data,ids,{basis:"per_appearance"});
 assert.deepEqual(keepers.metrics.map(metric=>metric.key),["saves","clean_sheets"]);
 assert.deepEqual(keepers.metrics[0].values.map(value=>[value.value,value.appearances,value.measuredValue]),[[33,9,33/9],[29,9,29/9]]);
 assert.deepEqual(keepers.metrics[1].values.map(value=>value.measuredValue),[4/9,2/9]);
 const absent=comparePlayerMetrics(data,["19153","55664"],{basis:"per_appearance"}).metrics.find(metric=>metric.key==="clean_sheets").values[0];
 assert.equal(absent.available,false);assert.equal(absent.measuredValue,null);
 const creators=buildPlayerComparisonReading(data,ids,{metric:"chances_created",basis:"per_appearance"});
 assert.deepEqual(creators.cards.map(card=>card.key),["finishing","creation","goalkeeping"]);
 assert.deepEqual(creators.cards.find(card=>card.key==="creation").facts.map(fact=>fact.metrics.find(metric=>metric.key==="chances_created").measuredValue),[1/9,2/9]);
});
