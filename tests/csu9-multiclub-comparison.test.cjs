/* CSU9 · Comparativa multiclub ISL 2026/27 con mismo corte
 * Todas las cifras proceden de JSON versionado y auditado.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const doc=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-club-totals-2026-12-07.json"),"utf8"));
const js=fs.readFileSync(path.join(root,"fa360/isl-team-compare.js"),"utf8");
const html=fs.readFileSync(path.join(root,"demo-csu5.html"),"utf8");
const css=fs.readFileSync(path.join(root,"assets/fa360-current-rival.css"),"utf8");
const sandbox={window:{document:{readyState:"loading",addEventListener(){}},addEventListener(){}}};
sandbox.window.FA360ClubTotals=require("../fa360/isl-club-totals-engine.js");
vm.runInNewContext(js,sandbox,{filename:"fa360/isl-team-compare.js"});
const api=sandbox.window.FA360TeamCompare;
test("Comparativa utiliza clasificación ISL 2026/27 de 13 clubes y corte único",()=>{
 assert.equal(api.audit(doc),true);
 assert.equal(doc.results_cutoff,"2026-12-06");
 assert.equal(doc.clubs.length,13);
 assert.equal(new Set(doc.clubs.map(c=>c.isl_club_id)).size,13);
 assert.equal(doc.clubs.filter(c=>c.isl_club_id==="496").length,1);
 const bad=structuredClone(doc);bad.season="2021/22";assert.equal(api.audit(bad),false);
 const bad2=structuredClone(doc);bad2.clubs[0].played=-2;assert.equal(api.audit(bad2),false);
 const bad3=structuredClone(doc);bad3.clubs[0].isl_club_id=bad3.clubs[1].isl_club_id;assert.equal(api.audit(bad3),false);
});
test("Indicadores de comparación calculan tasas por encuentro, sin inventar cobertura",()=>{
 const goa=doc.clubs.find(c=>c.isl_club_id==="496");
 const odisha=doc.clubs.find(c=>c.isl_club_id==="1499");
 assert.equal(api.metric(goa,"points"),11/7);
 assert.equal(api.metric(odisha,"shots"),57/5);
 assert.equal(api.metric(goa,"chances_created"),66/7);
 assert.equal(api.metric(null,"shots"),null);
 assert.equal(api.metric({...goa,played:0},"shots"),null);
 assert.equal(api.metric({...goa,shots:null},"shots"),null);
});
test("Comparador tiene dos selectores independientes y salida a PDF; rival sigue multiclub",()=>{
 for(const id of ["pane-compare","compareClubA","compareClubB","comparePrint","compareSummary","compareBars","compareSource","compareOpenA","compareOpenB"])
  assert.match(html,new RegExp('id="'+id+'"'));
 assert.match(html,/data-tab="compare"/);
 assert.match(html,/data-tab="rival"/);
 assert.match(html,/fa360\/isl-team-compare\.js/);
 assert.match(js,/fa360-print-comparison/);
 assert.match(css,/body\.fa360-print-comparison #pane-compare/);
 assert.match(css,/body\.fa360-print-comparison #pane-rival/);
 assert.match(html,/Selecciona un equipo/);
 assert.doesNotMatch(html,/id="rivalTeamCrest"/);
 assert.doesNotMatch(html,/Estudio del rival de Goa/i);
});

test("Navegación A/B preserva el club seleccionado durante la carga asíncrona de la liga",()=>{
 assert.match(js,/FA360ComparePendingTeam=ready\?null:club\.name/);
 assert.match(js,/competition\.dispatchEvent\(new Event\("change"/);
 assert.match(html,/FA360ActiveLeagueId=slug/);
 assert.match(html,/const pendingTeam=isISL\?window\.FA360ComparePendingTeam:null/);
 assert.match(html,/const requested=pendingTeam\|\|previousTeam\|\|explicitTeam/);
 assert.match(html,/dailyEngine\.currentSelectorName\(requested\)/);
 assert.match(html,/if\(pendingTeam\)window\.FA360ComparePendingTeam=null/);
});
