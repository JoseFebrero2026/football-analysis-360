import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {validateAdvancedSpatial,enrichSpatialSelection,attackingThirdLaneActivity} from "../fa360/isl-advanced-spatial-engine.js";
import {buildSpatialSelectionIndex,selectSpatialMatches,aggregateSpatialSelection} from "../fa360/multi-match-spatial-engine.js";
const ROOT=new URL("../",import.meta.url),read=p=>JSON.parse(readFileSync(new URL(p.replace(/^\.\//,""),ROOT),"utf8"));
const manifest=read("data/verified/isl-advanced-spatial-current.json"),bytes=readFileSync(new URL(manifest.path.replace(/^\.\//,""),ROOT)),data=JSON.parse(bytes.toString("utf8"));
const catalog=read("data/verified/isl-player-map-catalog.json"),studies=read("data/verified/isl-match-study-catalog.json");
const maps=Object.fromEntries(catalog.matches.map(m=>[m.id,read(m.path)]));
const index=buildSpatialSelectionIndex({mapCatalog:catalog,studyCatalog:studies});
const select=(team,keys)=>selectSpatialMatches(index,{team,mode:"selected",matchKeys:keys});
const enhance=selection=>enrichSpatialSelection(aggregateSpatialSelection({selection,mapCatalog:catalog,studyCatalog:studies,
 mapEvidence:Object.fromEntries(selection.matches.filter(m=>m.mapId).map(m=>[m.mapId,maps[m.mapId]])),
 spatial:read(studies.matches[0].sources.spatial)}),data);

test("Archivo original de 53 partidos: SHA, 1517 remates, 106 redes y 6990 conexiones",()=>{
 assert.equal(manifest.schema,"fa360.isl-advanced-spatial-manifest-v1");
 assert.equal(createHash("sha256").update(bytes).digest("hex"),manifest.sha256);
 assert.equal(validateAdvancedSpatial(data),data);
 assert.deepEqual(data.coverage,{matches:53,shots:1517,teamNetworks:106,links:6990,unlocatedNodes:4});
 assert.deepEqual(manifest.coverage,data.coverage);
 assert.equal(new Set(data.matches.map(m=>m.id)).size,53);
 assert.equal(data.matches.filter(m=>m.shots.some(s=>s.ownGoal)).length>0,true);
 for(const m of data.matches){
  assert.deepEqual(m.networks.map(n=>n.teamId).sort(),[m.home.id,m.away.id].sort());
  assert.equal(m.shots.length>0,true);
  for(const s of m.shots)assert.ok(s.playerId&&s.playerName&&s.x>=0&&s.x<=105&&s.y>=0&&s.y<=68);
 }
});
test("Rechaza otras temporadas, violaciones de origen y redes que inventan jugadores",()=>{
 for(const edit of [
  d=>{d.season="2021/22"},
  d=>{d.matches[0].shots[0].playerId="unknown"},
  d=>{d.matches[0].shots[0].x=-1},
  d=>{d.matches[0].networks[0].nodes[0].x=110},
  d=>{d.matches[0].networks[0].links[0].from="p_fabricado"},
  d=>{d.matches[0].networks[0].windowKind="full_match"},
  d=>{d.matches[0].score[0]+=1},
  d=>{d.coverage.shots+=1}
 ]){
  const copy=structuredClone(data);edit(copy);
  assert.throws(()=>validateAdvancedSpatial(copy));
 }
});
test("Goa–Kerala muestra remates a favor/en contra, nombres originales y red de 11 puntos sin mezclar equipo",()=>{
 const selection=select("FC Goa",["194669"]),model=enhance(selection);
 assert.equal(model.shotsFor.matchIds.length,1);assert.equal(model.shotsAgainst.matchIds.length,1);
 assert.equal(model.passing.available,true);
 const encounter=data.matches.find(m=>m.id==="194669");
 const team=encounter.home.id==="496"?encounter.home.id:encounter.away.id;
 const expected=encounter.shots.filter(s=>s.teamId===team);
 assert.equal(model.shotsFor.count,expected.length);
 for(const s of expected){
  const event=model.shotsFor.events.find(e=>e.sourceEventId===s.id);
  assert.equal(event.playerId,s.playerId);assert.equal(event.playerName,s.playerName);
  assert.equal(event.matchId,encounter.id);
  assert.equal(event.x,Math.round(s.x/105*100*1e10)/1e10);
  assert.equal(event.y,Math.round(s.y/68*100*1e10)/1e10);
 }
 assert.equal(model.passing.perMatch[0].matchId,"194669");
 assert.equal(model.passing.perMatch[0].nodes.length,11);
 assert.ok(model.passing.perMatch[0].links.length>0);
 assert.ok(model.passing.perMatch[0].nodes.every(n=>n.x>=0&&n.x<=100&&n.y>=0&&n.y<=100));
 assert.equal(model.passing.perMatch[0].teamId,"496");
 assert.ok(model.passing.perMatch[0].windowSeconds>0);
});
test("Selección de dos encuentros con un solo club no mezcla el rival ni infiere medias de posición",()=>{
 const ids=catalog.matches.filter(m=>m.home==="FC Goa"||m.away==="FC Goa").slice(0,2).map(m=>m.id);
 assert.equal(ids.length,2);
 const selected=enhance(select("FC Goa",ids)),source=data.matches.filter(m=>ids.includes(m.id));
 assert.equal(selected.shotsFor.count,source.reduce((n,m)=>n+m.shots.filter(s=>s.teamId===m.home.id&&m.home.id==="496"||s.teamId===m.away.id&&m.away.id==="496").length,0));
 assert.equal(selected.shotsAgainst.count,source.reduce((n,m)=>n+m.shots.filter(s=>s.teamId!== "t_2KWKFi").length,0));
 assert.equal(selected.passing.matchIds.length,2);
 assert.equal(selected.passing.perMatch.length,2);
 assert.ok(selected.passing.perMatch.every(m=>m.teamId==="496"&&m.nodes.length>=10&&m.links.length>0));
 assert.ok(selected.passing.perMatch.every(m=>m.nodes.length<=12));
});
test("Carriles: 3 bandas del último tercio de acciones, no progresiones; las tasas suman cien",()=>{
 const m=enhance(select("FC Goa",["194669"]));
 const a=attackingThirdLaneActivity(m.heat);
 assert.equal(a.counts.length,3);assert.ok(a.total>0);assert.equal(a.total,a.counts.reduce((x,y)=>x+y));
 const original=read(catalog.matches.find(x=>x.id==="194669").path);
 const field=Array(192).fill(0);
 for(const p of original.teams.find(x=>x.name==="FC Goa").players)for(const [x,y,n] of p.cells)field[y*16+x]+=n;
 const expected=[0,0,0];
 for(let y=0;y<12;y++)for(let x=11;x<16;x++)expected[Math.floor(y/4)]+=field[y*16+x];
 assert.deepEqual(a.counts,expected);
 assert.ok(Math.abs(a.counts.reduce((sum,n)=>sum+100*n/a.total,0)-100)<1e-8);
 assert.deepEqual(a.matchIds,["194669"]);
 assert.equal(attackingThirdLaneActivity({available:false}),null);
});
