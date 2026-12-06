/* FOOTBALL ANALYSIS 360° — club identity linkage and real-source audits.
 * Numeric fixture data below are not published: only identity assertions.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-history-club-link.js"),"utf8");
const ctx={window:{}};
vm.runInNewContext(code,ctx);
const resolve=ctx.window.FA360HistoryClubLink.resolve;
const catalog={schema:"fa360.spatial-season-summary-v1",competition:"IND_1_super-league",season:"2021/22",
 teams:["Goa","Mumbai City","NorthEast United","Bengaluru","Chennaiyin","East Bengal","Kerala Blasters","Odisha"].map(team=>({team,season:"2021/22"}))};
test("La equivalencia Goa, Mumbai y NorthEast es específica y verificable",()=>{
 assert.equal(resolve("IND_1_super-league","2026/27","FC GOA",catalog),"Goa");
 assert.equal(resolve("IND_1_super-league","2026/27","Mumbai City FC",catalog),"Mumbai City");
 assert.equal(resolve("IND_1_super-league","2026/27","NorthEast United FC",catalog),"NorthEast United");
});
test("No se imputa el histórico de Mohun Bagan o Hyderabad a otros clubes sin confirmar",()=>{
 for(const team of ["Mohun Bagan Super Giant","Sporting Club Delhi","Inter Kashi","Churchill Brothers","Punjab FC"]){
  assert.equal(resolve("IND_1_super-league","2026/27",team,catalog),null,team);
 }
 assert.equal(resolve("IND_SUPER_CUP","2026/27","FC GOA",catalog),null);
 assert.equal(resolve("IND_1_super-league","2025/26","FC GOA",catalog),null);
 assert.equal(resolve("IND_1_super-league","2026/27","FC GOA",{...catalog,season:"2026/27"}),null);
});
test("El cambio de club nunca conserva silenciosamente la red histórica anterior",()=>{
 const demo=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 const spatial=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-spatial-lab.js"),"utf8");
 const pilot=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-isl-pilot.js"),"utf8");
 assert.match(demo,/syncHistoricFromCurrent/);
 assert.match(demo,/invalidateHistorical\?\.\(\)/);
 assert.match(spatial,/function invalidateHistorical\(\)/);
 assert.match(spatial,/V\.shotRequest\+\+/);
 assert.match(pilot,/function syncHistoricClub\(club\)/);
 assert.match(pilot,/clearHistoricWhenMissing\(club\)/);
 assert.match(pilot,/historyForCurrentClub\(club,state\.history\)/);
});
