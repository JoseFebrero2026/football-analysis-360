import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {validatePlayerMetrics,filterPlayerMetrics} from "../fa360/isl-player-current-engine.js";
import {buildPlayerScatter,scatterClubCrest} from "../fa360/isl-player-scatter.js";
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
