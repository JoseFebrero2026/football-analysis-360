import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {validatePlayerMetrics,filterPlayerMetrics,formatMetricMeasure} from "../fa360/isl-player-current-engine.js";
import {buildPlayerScatter,scatterClubCrest,playerScatterTicks} from "../fa360/isl-player-scatter.js";
const {fixture}=createRequire(import.meta.url)("./fixtures/isl-player-current.cjs");
const validated=()=>validatePlayerMetrics(fixture(),{now:"2026-12-10T12:00:00Z"});
test("Dispersión: los trece clubes reutilizan sus escudos y los IDs desconocidos no tienen recurso",()=>{
 assert.match(scatterClubCrest("496"),/^data:image\/png;base64,/);
 assert.match(scatterClubCrest("1499"),/\/assets\/isl-crests\/Odisha_FC\.svg$/);
 assert.match(scatterClubCrest("504"),/\/assets\/isl-crests\/NorthEast_United_FC\.svg$/);
 for(const id of ["1101","3234"])assert.equal(scatterClubCrest(id),"https://www.indiansuperleague.com/static-assets/images/club/"+id+".png");
 for(const id of ["496","656","505","1102","2354","498","1101","3234","1874","506","504","1499","1252"])assert.ok(scatterClubCrest(id));
 for(const id of ["999","toString","__proto__","../496",null])assert.equal(scatterClubCrest(id),null);
});
test("Dispersión: solo pares publicados, cero explícito y misma exposición entre ejes",()=>{
 const d=validated(),m=buildPlayerScatter(d,d.players,"goals","assists");
 assert.deepEqual(m.points.map(p=>[p.id,p.x,p.y]),[["1002",2,4],["1005",1,0]]);
 assert.equal(m.missing,4);assert.equal(m.incompatible,0);assert.equal(m.population,6);assert.equal(m.appearancesDiffer,true);
 assert.equal(m.xMax,2);assert.equal(m.yMax,4);
});
test("Dispersión: PJ incompatibles se excluyen y las coordenadas coincidentes conservan todas las identidades",()=>{
 const d=validated();d.players[1].metrics.assists.appearances=6;
 let m=buildPlayerScatter(d,d.players,"goals","assists");
 assert.equal(m.incompatible,1);assert.equal(m.points.length,1);
 d.players[1].metrics.assists.appearances=7;d.players[1].metrics.goals.value=1;d.players[1].metrics.assists.value=0;
 m=buildPlayerScatter(d,d.players,"goals","assists");
 assert.equal(m.groups.length,1);assert.deepEqual(m.groups[0].players.map(p=>p.id),["1002","1005"]);
});
test("Dispersión: filtros originales y rechazo de ejes repetidos o sin fuente",()=>{
 const d=validated(),rows=filterPlayerMetrics(d,{clubId:"496"});
 const m=buildPlayerScatter(d,rows,"goals","assists");
 assert.deepEqual(m.points.map(p=>p.id),["1005"]);assert.equal(m.population,3);
 assert.throws(()=>buildPlayerScatter(d,rows,"goals","goals"));assert.throws(()=>buildPlayerScatter(d,rows,"goals","shots"));
 assert.equal(buildPlayerScatter(d,[],"goals","assists").points.length,0);
});
test("Dispersión: las seis intersecciones reales de la instantánea del 10/12/2026",()=>{
 const d=validatePlayerMetrics(JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-10.json",import.meta.url),"utf8")),{now:"2026-12-10T12:00:00Z"});
 for(const [x,y,n] of [["goals","assists",33],["goals","shots",71],["goals","chances_created",68],["assists","shots",69],["assists","chances_created",70],["shots","chances_created",181]]){
  const m=buildPlayerScatter(d,d.players,x,y);assert.equal(m.points.length,n);assert.equal(m.incompatible,0);assert.equal(m.missing,239-n);
 }
});
test("Dispersión por PJ: cocientes exactos, numeradores originales, cero y ausencias",()=>{
 const d=validated(),before=structuredClone(d),m=buildPlayerScatter(d,d.players,"goals","assists",{basis:"per_appearance"});
 assert.equal(m.basis,"per_appearance");assert.equal(m.points.length,2);assert.equal(m.missing,4);
 assert.deepEqual(m.points.map(p=>[p.id,p.x,p.y,p.xTotal,p.yTotal,p.appearances]),[["1002",2/7,4/7,2,4,7],["1005",1/4,0,1,0,4]]);
 assert.equal(m.xMax,2/7);assert.equal(m.yMax,4/7);
 assert.deepEqual(d,before,"Derivar una medida no modifica los totales ni su fuente");
 d.players[1].metrics.assists.appearances=6;
 const different=buildPlayerScatter(d,d.players,"goals","assists",{basis:"per_appearance"});
 assert.equal(different.incompatible,1);assert.equal(different.points.length,1);assert.equal(different.missing,4);
 assert.throws(()=>buildPlayerScatter(d,d.players,"goals","assists",{basis:"per90"}),/Base/);
});
test("Dispersión por PJ: redondear las etiquetas no fusiona coordenadas distintas",()=>{
 const d=validated(),a=d.players[1],b=d.players[4];
 for(const [player,appearances] of [[a,23],[b,24]]){
  player.metrics.goals.value=3;player.metrics.assists.value=0;
  player.metrics.goals.appearances=player.metrics.assists.appearances=appearances;
 }
 let m=buildPlayerScatter(d,d.players,"goals","assists",{basis:"per_appearance"});
 assert.equal(formatMetricMeasure(m.points[0].x,"per_appearance"),formatMetricMeasure(m.points[1].x,"per_appearance"));
 assert.notEqual(m.points[0].x,m.points[1].x);assert.equal(m.groups.length,2);
 a.metrics.goals.value=1;b.metrics.goals.value=2;
 a.metrics.goals.appearances=a.metrics.assists.appearances=4;
 b.metrics.goals.appearances=b.metrics.assists.appearances=8;
 m=buildPlayerScatter(d,d.players,"goals","assists",{basis:"per_appearance"});
 assert.equal(m.groups.length,1);assert.equal(m.groups[0].key,"0.25,0");
 assert.deepEqual(m.groups[0].players.map(p=>[p.id,p.xTotal,p.appearances]),[["1002",1,4],["1005",2,8]]);
});
test("Dispersión por PJ: escala decimal legible desde cero y sin forzar máximos inferiores a uno",()=>{
 assert.deepEqual(playerScatterTicks(4/7,"per_appearance"),[0,0.2,0.4,0.6]);
 assert.deepEqual(playerScatterTicks(2/7,"per_appearance"),[0,0.1,0.2,0.3]);
 const tiny=playerScatterTicks(1/300,"per_appearance");
 assert.equal(tiny[0],0);assert.ok(tiny.at(-1)>=1/300&&tiny.at(-1)<0.01);
 assert.ok(tiny.every((value,i)=>!i||value>tiny[i-1]));
 assert.ok(playerScatterTicks(0,"per_appearance").at(-1)>0,"Una colección de ceros conserva una escala no degenerada");
 assert.deepEqual(playerScatterTicks(29),[0,6,12,18,24,30]);
 for(const max of [NaN,Infinity,-1])assert.throws(()=>playerScatterTicks(max,"per_appearance"));
});
