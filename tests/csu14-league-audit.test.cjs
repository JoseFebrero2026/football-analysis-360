/* Datos de fixture sintéticos salvo la copia documental del corte oficial.
 * Verifica que NUNCA se fusionan competiciones y que el bloqueo es efectivo.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-league-audit.js"),"utf8");
const ctx={window:{}};
vm.runInNewContext(code,ctx,{filename:"fa360-league-audit.js"});
const audit=ctx.window.FA360LeagueAudit.audit;
const official=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/verified/fc-goa-isl-2026-12-06.json"),"utf8"));
const match=(date,home,away,scoreHome,scoreAway)=>({
 id:date,league:"IND_1_super-league",season:"2026/27",date,
 home,away,home_goals:scoreHome,away_goals:scoreAway
});
const six=[
 match("2026-10-10","FC GOA","Chennaiyin FC",1,1),
 match("2026-10-28","FC GOA","Sporting Club Delhi",1,1),
 match("2026-11-01","Inter Kashi","FC GOA",1,2),
 match("2026-11-06","FC GOA","Bengaluru FC",1,2),
 match("2026-11-21","NorthEast United FC","FC GOA",0,1),
 match("2026-11-29","FC GOA","Kerala Blasters FC",2,3)
];
const league=games=>({schema:"fa360.league-v1",competition:"IND_1_super-league",
 season:"2026/27",updated_at:"2026-12-05T19:32:45.560Z",matches:games});
test("Cotejar 6 resultados del almacén más la victoria oficial de Mumbai: 7",()=>{
 const r=audit(league(six),official);
 assert.equal(r.ok,true);
 assert.equal(r.archive.played,6);
 assert.equal(r.added,1);
 assert.equal(r.verified.played,7);
 assert.equal(r.verified.wins,3);
 assert.equal(r.verified.draws,2);
 assert.equal(r.verified.losses,2);
 assert.equal(r.verified.goals_for,10);
 assert.equal(r.verified.goals_against,8);
 assert.equal(r.verified.points,11);
 assert.equal(r.records.length,7);
});
test("Nunca mezclar copas, otras ligas o temporadas",()=>{
 const other={...match("2026-12-01","FC GOA","Rival Copa",4,0),league:"IND_SUPER_CUP"};
 assert.equal(audit(league([...six,other]),official).ok,false);
 assert.equal(audit({...league(six),season:"2025/26"},official).ok,false);
 assert.equal(audit(league(six),official,"Mumbai City FC").ok,false);
});
test("Un marcador oficial contradictorio bloquea TODA la cifra mostrada",()=>{
 const wrong=JSON.parse(JSON.stringify(official));
 wrong.recent_matches[0].home_goals=3;
 assert.equal(audit(league([...six,match("2026-12-05","FC GOA","Mumbai City FC",2,0)]),wrong).ok,false);
});
test("La ausencia del séptimo encuentro impide representar 7 como si lo tuviera la API",()=>{
 const wrong=JSON.parse(JSON.stringify(official));wrong.recent_matches=[];
 const r=audit(league(six),wrong);
 assert.equal(r.ok,false);
 assert.equal(r.archive.played,6);
});
test("El corte oficial identificado contiene temporada y procedencia verificable",()=>{
 assert.equal(official.competition,"IND_1_super-league");
 assert.equal(official.season,"2026/27");
 assert.equal(official.as_of,"2026-12-06");
 assert.equal(official.ranking_source.provider,"Indian Super League — web oficial");
 assert.equal(official.recent_matches[0].date,"2026-12-05");
 assert.equal(official.recent_matches[0].source_url.includes("indiansuperleague.com"),true);
});
