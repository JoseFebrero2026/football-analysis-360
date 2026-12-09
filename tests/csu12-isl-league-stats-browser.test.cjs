/* CSU12 - Prueba real de estadísticas ISL en Chromium. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Portada -> estadísticas ISL: 13 equipos, tasas, orden y navegación sin inventar xG",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("presentacion-csu14.html",async({wait,evaluate})=>{
  await wait('!!document.querySelector("a[href=\"./estadisticas-isl.html\"]")');
  await evaluate('document.querySelector(".core-module[href=\"./estadisticas-isl.html\"]").click()');
  await wait('location.pathname.endsWith("/estadisticas-isl.html") && document.querySelectorAll("#statsRows tr").length===13');
  assert.match(await evaluate('document.querySelector("#statsStatus").textContent'),/contraste independiente de fuentes aún pendiente/);
  assert.match(await evaluate('document.querySelector("#statsCount").textContent'),/13 clubes/);
  assert.equal(await evaluate('document.querySelector("#statsRows tr:first-child th a").textContent'),"Mohun Bagan Super Giant");
  assert.match(await evaluate('document.querySelector("#statsRows tr:nth-child(3)").textContent'),/NorthEast United FC/);
  assert.match(await evaluate('document.querySelector("#statsRows tr:nth-child(3)").textContent'),/139/);
  await evaluate('document.querySelector("#metricSelect").value="shots";document.querySelector("#sortSelect").value="highest";document.querySelector("#sortSelect").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('document.querySelector("#statsRows tr:first-child th a").textContent'),"East Bengal FC");
  assert.equal(await evaluate('document.querySelectorAll(".stats-bar-row").length'),13);
  assert.match(await evaluate('document.querySelector(".nd").textContent'),/N\/D/);
  await evaluate('document.querySelector("#statsRows tr:first-child th a").click()');
  await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value === "East Bengal FC"');
 }));
