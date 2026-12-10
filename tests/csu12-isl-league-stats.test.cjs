/* CSU12 - Auditoría de datos agregados ISL sin mezclar temporadas ni inventar eventos. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const snapshot=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-club-totals-2026-12-07.json"),"utf8"));
const js=fs.readFileSync(path.join(root,"fa360/isl-league-stats.js"),"utf8");
const html=fs.readFileSync(path.join(root,"estadisticas-isl.html"),"utf8");
const home=fs.readFileSync(path.join(root,"presentacion-csu14.html"),"utf8");
const w={document:{readyState:"loading",addEventListener(){}}};
w.FA360ClubTotals=require("../fa360/isl-club-totals-engine.js");
vm.runInNewContext(js,{window:w},{filename:"fa360/isl-league-stats.js"});
const api=w.FA360LeagueStats;
test("Las estadísticas de la liga respetan 13 equipos, temporada y fuentes declaradas",()=>{
 assert.equal(api.audit(snapshot).ok,true);
 assert.equal(snapshot.results_cutoff,"2026-12-06");
 assert.equal(new Set(snapshot.clubs.map(c=>c.isl_club_id)).size,13);
 const modified=structuredClone(snapshot);modified.season="2021/22";
 assert.equal(api.audit(modified).ok,false);
 const broken=structuredClone(snapshot);broken.clubs[0].points++;
 assert.equal(api.audit(broken).ok,false);
 const duplicate=structuredClone(snapshot);duplicate.clubs[1].official_rank=1;
 assert.equal(api.audit(duplicate).ok,false);
});
test("Cada tasa por partido conserva denominador real sin dividir por cero",()=>{
 const goa=snapshot.clubs.find(c=>c.isl_club_id==="496");
 const northeast=snapshot.clubs.find(c=>c.isl_club_id==="504");
 assert.equal(api.perMatch(goa,"points"),11/7);
 assert.equal(api.perMatch(northeast,"shots"),139/9);
 assert.equal(api.perMatch(goa,"chances_created"),66/7);
 assert.equal(api.perMatch({...goa,played:0},"gf"),null);
 assert.equal(api.perMatch({...goa,shots:null},"shots"),null);
});
test("La tabla conserva la clasificación original al ordenar métricas",()=>{
 const standings=api.ranks(snapshot,"official_rank");
 assert.equal(standings.length,13);
 assert.equal(standings[0].official_rank,1);
 assert.equal(standings[12].official_rank,13);
 const byShots=api.ranks(snapshot,"shots",true);
 assert.equal(byShots[0].name,"East Bengal FC");
 assert.ok(api.ranks(snapshot,"not_a_metric").length===0);
});
test("Interfaz expone los cinco indicadores observados y no presenta xG fabricados",()=>{
 assert.match(home,/href="\.\/estadisticas-isl\.html"/);
 assert.match(html,/id="statsRows"/);
 assert.match(html,/id="statsBars"/);
 assert.match(html,/id="metricSelect"/);
 assert.match(html,/id="sortSelect"/);
 assert.match(html,/N\/D · sin cobertura homogénea verificada/);
 assert.match(html,/La cifra total no acredita coordenadas/);
 assert.doesNotMatch(html,/ISL 2021\/22 · Rendimiento/);
 assert.match(html,/fa360\/isl-league-stats\.js/);
 assert.match(js,/FA360ClubTotals/);
 assert.match(api.audit(snapshot).reason,/Coherencia interna validada/);
});
