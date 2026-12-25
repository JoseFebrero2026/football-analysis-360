/* CSU12 - Prueba real de estadísticas ISL en Chromium. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/verified/isl-club-totals-current.json"),"utf8"));
const current=JSON.parse(fs.readFileSync(path.join(__dirname,"..",manifest.path),"utf8"));
test("Portada -> estadísticas ISL: 13 equipos, tasas, orden y navegación sin inventar xG",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("presentacion-csu14.html",async({wait,evaluate})=>{
  await wait('document.querySelectorAll("#funciones-principales [data-area]").length===6');
  await evaluate('document.querySelector("#funciones-principales [data-area=competition]").click()');
  await wait('location.pathname.endsWith("/estadisticas-isl.html") && document.querySelectorAll("#statsRows tr").length===13');
  assert.match(await evaluate('document.querySelector("#statsStatus").textContent'),/Cobertura por métrica y balances validados/);
  assert.equal(await evaluate('document.querySelector("#statsCount").textContent'),"13 clubes · datos hasta "+current.results_cutoff+" · 2026/27");
  assert.equal(await evaluate('document.querySelector("#statsRows tr:first-child th a").textContent'),"Bengaluru FC");
  assert.match(await evaluate('document.querySelector("#statsRows tr:nth-child(3)").textContent'),/NorthEast United FC/);
  assert.ok((await evaluate('document.querySelector("#statsRows tr:nth-child(3)").textContent')).includes(String(current.clubs.find(c=>c.isl_club_id==="504").shots)));
  await evaluate('document.querySelector("#metricSelect").value="shots";document.querySelector("#sortSelect").value="highest";document.querySelector("#sortSelect").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('document.querySelector("#statsRows tr:first-child th a").textContent'),"Mohun Bagan Super Giant");
  assert.equal(await evaluate('document.querySelectorAll(".stats-bar-row").length'),13);
  assert.match(await evaluate('document.querySelector(".nd").textContent'),/N\/D/);
  await evaluate('document.querySelector("#statsRows tr:first-child th a").click()');
  await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value === "Mohun Bagan Super Giant"');
 }));
