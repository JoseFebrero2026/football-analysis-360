/* FOOTBALL ANALYSIS 360° — coherencia entre portada y módulo Rival.
 * Los marcadores de fixture en pruebas son sintéticos.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
const auditScript=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-league-audit.js"),"utf8");
const official=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/verified/fc-goa-isl-2026-12-06.json"),"utf8"));
const ctx={window:{}};
vm.runInNewContext(auditScript,ctx,{filename:"fa360-league-audit.js"});
const check=ctx.window.FA360LeagueAudit.audit;
const match=(date,home,away,home_goals,away_goals)=>({
 league:"IND_1_super-league",season:"2026/27",date,home,away,home_goals,away_goals
});
const six=[
 match("2026-10-10","FC GOA","Chennaiyin FC",1,1),
 match("2026-10-28","FC GOA","Sporting Club Delhi",1,1),
 match("2026-11-01","Inter Kashi","FC GOA",1,2),
 match("2026-11-06","FC GOA","Bengaluru FC",1,2),
 match("2026-11-21","NorthEast United FC","FC GOA",0,1),
 match("2026-11-29","FC GOA","Kerala Blasters FC",2,3)
];
const league=arr=>({schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2026/27",matches:arr,updated_at:"2026-12-05T19:32:45.560Z"});
test("La copia archivada de FC Goa al 06/12 conserva siete partidos: 11 puntos, 10-8 goles",()=>{
 const a=check(league(six),official);
 assert.equal(a.ok,true);assert.equal(a.records.length,7);
 assert.equal(a.verified.played,7);assert.equal(a.verified.points,11);
 assert.equal(a.verified.goals_for,10);assert.equal(a.verified.goals_against,8);
});
test("Rival y portada consumen el mismo motor diario y conservan el auditor histórico aparte",()=>{
 const home=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-presentation.js"),"utf8");
 for(const source of [html,home]){
  assert.match(source,/isl-current-results-engine\.js/);
  assert.match(source,/includeAdvanced:false/);
  assert.doesNotMatch(source,/fc-goa-isl-2026-12-06/);
 }
 assert.match(html,/dailyEngine\?\.currentTeamEvidence/);
 assert.match(html,/String\(m\.home_id\)===String\(club\.isl_club_id\)/);
});
test("No comparar una muestra parcial rival con resultados oficiales completos",()=>{
 assert.match(html,/a\.origin===b\.origin/);
 assert.match(html,/Comparación bloqueada: las muestras no son homogéneas/);
 assert.match(html,/Comparación bloqueada: los datos del equipo elegido/);
 assert.match(html,/No disponible: /);
});
test("No presentar estado sin verificaciones ni mezclar otras competiciones",()=>{
 assert.match(html,/doc\.competition!==slug/);
 assert.match(html,/m\.league===slug/);
 assert.match(html,/m\.season===doc\.season/);
 assert.match(html,/if\(!doc\)throw Error\(dailyEngine\.currentResultsContext/);
 assert.match(html,/doc\.teams\.map\(dailyEngine\.currentSelectorName\)/);
 assert.match(html,/resultados hasta/);
 assert.match(html,/data-audit-box/);
});
test("Los scripts inline siguen compilando (control regresión)",()=>{
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)]
  .map(x=>x[1]).filter(x=>x.trim());
 for(const [i,script] of scripts.entries())
  assert.doesNotThrow(()=>new vm.Script(script,{filename:"csu5-inline-"+i+".js"}));
});
test("Bloqueos ante un marcador corrupto en el contraste",()=>{
 const swapped=JSON.parse(JSON.stringify(official));
 swapped.recent_matches[0].away_goals=2;
 assert.equal(check(league(six),swapped).ok,false);
 assert.equal(check({...league(six),competition:"IND_SUPER_CUP"},official).ok,false);
});
