/* FOOTBALL ANALYSIS 360° — Pruebas de la ISL piloto.
 * Los encuentros de fixture en este test son artificiales y no se publican.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-isl-pilot.js"),"utf8");
const app={document:{readyState:"loading",addEventListener(){}}};
vm.runInNewContext(code,{window:app,console},{filename:"fa360-isl-pilot.js"});
const {sampleForTeam,historicTeam,officialVideos,tally}=app.FA360ISLPilot;
const m=(date,home,away,home_goals,away_goals)=>({league:"IND_1_super-league",season:"2026/27",date,home,away,home_goals,away_goals});
const matches=[
m("2026-10-10","FC GOA","Chennaiyin FC",1,1),
m("2026-10-28","FC GOA","Sporting Club Delhi",1,1),
m("2026-11-01","Inter Kashi","FC GOA",1,2),
m("2026-11-06","FC GOA","Bengaluru FC",1,2),
m("2026-11-21","NorthEast United FC","FC GOA",0,1),
m("2026-11-29","FC GOA","Kerala Blasters FC",2,3)];
const league={schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2026/27",
 updated_at:"2026-12-05T19:32:45Z",matches,provenance:{url:"https://github.com/provider/sample"}};
const official=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/verified/fc-goa-isl-2026-12-06.json"),"utf8"));
const auditCode=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-league-audit.js"),"utf8");
vm.runInNewContext(auditCode,{window:app},{filename:"fa360-league-audit.js"});
test("FC Goa se publica con siete partidos SOLO cuando está conciliado oficialmente",()=>{
 const r=sampleForTeam(league,official,"FC GOA");
 assert.equal(r.ok,true);
 assert.equal(r.scope,"official-verified");
 assert.equal(r.rows.length,7);
 assert.equal(r.totals.points,11);
 assert.equal(r.totals.goals_for,10);
 assert.equal(r.totals.goals_against,8);
});
test("Sin fuente oficial, no se muestran las cifras del club como completas",()=>{
 const r=sampleForTeam(league,null,"FC GOA");
 assert.equal(r.ok,false);
 const broken=sampleForTeam({...league,competition:"IND_SUPER_CUP"},official,"FC GOA");
 assert.equal(broken.ok,false);
 const otherSeason=sampleForTeam({...league,season:"2025/26"},official,"FC GOA");
 assert.equal(otherSeason.ok,false);
});
test("Los demás clubes solo muestran la muestra parcial",()=>{
 const r=sampleForTeam(league,official,"Chennaiyin FC");
 assert.equal(r.ok,true);
 assert.equal(r.scope,"partial-snapshot");
 assert.equal(r.totals.played,1);
 assert.equal(r.totals.points,1);
});
test("No se mezcla un marcador de otra competición o posterior al corte",()=>{
 const extra=m("2026-12-01","FC GOA","Club Extra",2,0);
 const cup={...extra,league:"IND_SUPER_CUP"};
 const future=m("2026-12-10","FC GOA","Club Futuro",2,0);
 const leaguePartial={...league,matches:[...matches,cup,future]};
 assert.equal(sampleForTeam(leaguePartial,official,"Club Extra").totals.played,0);
 assert.equal(sampleForTeam(leaguePartial,official,"Club Futuro").totals.played,0);
});
test("La red histórica exige fecha, esquema y coordenadas completas",()=>{
 const t={team:"Goa",season:"2021/22",matches:19,passes:2200,passes_success:1700,shots:190,xg:18.3,
  progressions:200,heat_grid:Array(96).fill(2),pass_network:{nodes:[],links:[]}};
 const catalog={schema:"fa360.spatial-season-summary-v1",season:"2021/22",
  competition:"IND_1_super-league",teams:[t]};
 assert.equal(historicTeam(catalog,"Goa").matches,19);
 assert.equal(historicTeam({...catalog,season:"2026/27"},"Goa"),null);
 assert.equal(historicTeam({...catalog,teams:[{...t,heat_grid:Array(95).fill(1)}]},"Goa"),null);
 assert.equal(historicTeam({...catalog,teams:[{...t,passes_success:2201}]},"Goa"),null);
});
test("Videoteca solo incluye enlaces de canal oficial con metadata revalidada",()=>{
 const catalog={schema:"fa360.video-links-v1",status:"ok",items:[
  {url:"https://www.youtube.com/watch?v=AbCdEF12",channel:"Indian Super League official",metadata_reverified_at:"2026-12-05",published:"2026-12-04"},
  {url:"https://www.youtube.com/watch?v=xyz",channel:"Otro canal",metadata_reverified_at:"2026-12-05"},
  {url:"https://www.youtube.com/watch?v=bad",channel:"Indian Super League official"},
  {url:"https://evil.example.com/watch?v=111",channel:"Indian Super League official",metadata_reverified_at:"2026-12-05"}
 ]};
 assert.equal(officialVideos(catalog).length,1);
});
test("HTML del piloto prioriza equipos actuales y separa histórico individual",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../piloto-isl.html"),"utf8");
 for(const item of ["currentClub","visualCurrentClub","visualCurrentOpen","analisis-visual-actual","officialVideos","resultRows","clubWatermark"])
  assert.match(html,new RegExp('id="'+item+'"'));
 for(const old of ["historicClub","heatPitch","networkPitch","lanePitch","historicalPlayers"])
  assert.doesNotMatch(html,new RegExp('id="'+old+'"'));
 assert.match(html,/ISL 2026\/27/);
 assert.match(html,/histórico pertenece a los futbolistas/);
 assert.match(html,/src="\.\/assets\/fa360-isl-pilot\.js(?:\?[^"]*)?"/);
 assert.match(html,/sincronización automática/);
 assert.match(html,/muestra parcial/);
});
test("El JavaScript del piloto es sintácticamente válido",()=>{
 assert.doesNotThrow(()=>new vm.Script(code,{filename:"fa360-isl-pilot.js"}));
});

test("Los jugadores históricos se ordenan con eventos verificados y descartan nulos",()=>{
 const players=[
  {id:"1",name:"Jugador A",passes:120,passes_success:100,shots:7,goals:2,xg:1.2,matches_with_events:11},
  {id:"2",name:"Jugador B",passes:200,passes_success:150,shots:4,goals:0,xg:0.3,matches_with_events:9},
  {id:"3",name:"Sin eventos contrastables",passes:120,passes_success:null,shots:4,goals:0,xg:null,matches_with_events:9}
 ];
 const ranked=app.FA360ISLPilot.historicalPlayerRanks(players);
 assert.equal(ranked.length,2);
 assert.equal(ranked[0].name,"Jugador B");
 assert.equal(ranked[1].name,"Jugador A");
});
test("La selección visual actual conserva el tema de cada club y enlaza Rival",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../piloto-isl.html"),"utf8");
 assert.match(html,/id="visualCurrentClub"/);
 assert.match(html,/id="visualCurrentOpen"/);
 assert.match(code,/visualCurrentClub/);
 assert.match(code,/encodeURIComponent\(club\).*#rival/);
 assert.match(code,/FA360ClubTheme\?\.identify/);
 assert.match(code,/Escudo no disponible en el catálogo/);
 assert.match(code,/openSelectedRival/);
});
