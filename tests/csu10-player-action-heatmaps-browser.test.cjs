/* CSU10: catálogo revisado del 10/12 y archivos espaciales originales sin cambios. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {frozenPlayerMapCatalogSetup}=require("./fixtures/isl-player-map-catalog.cjs");

test("El informe ISL abre jugador real, cambia de club y limpia datos previos",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html#rival",async({wait,evaluate})=>{
  await wait('!!document.querySelector("#team") && !document.querySelector("#team").disabled && document.querySelector("#team").dataset.season==="2026/27"');
  await wait('!!document.querySelector("#fa360PlayerHeatSelect") && !!window.FA360PlayerHeatmaps');
  await evaluate('document.querySelector("#team").value="Odisha FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===17');
  const first=await evaluate('document.querySelector("#fa360PlayerHeatSelect").options[1].value');
  assert.equal(first,"p_31bVqq");
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value="p_31bVqq";document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatPitch svg") && document.querySelector("#fa360PlayerHeatStatus").textContent.includes("73 acciones con balón")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/Puitea/);
  await evaluate('document.querySelector("#team").value="Mohun Bagan Super Giant";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatSelect").options.length===15 && document.querySelector("#fa360PlayerHeatSelect").value===""');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value="p_0mXL48";document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatPitch svg") && document.querySelector("#fa360PlayerHeatStatus").textContent.includes("95 acciones con balón")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/Dejan Dražić/);
  await evaluate('document.querySelector("#team").value="FC GOA";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===16');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194669/);
  const goa=await evaluate('document.querySelector("#fa360PlayerHeatSelect").options[1].value');
  await evaluate(`document.querySelector("#fa360PlayerHeatSelect").value=${JSON.stringify(goa)};document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))`);
  await wait('!!document.querySelector("#fa360PlayerHeatPitch svg") && document.querySelector("#fa360PlayerHeatStatus").textContent.includes("194669")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),/194669/);
  await evaluate('document.querySelector("#team").value="Kerala Blasters FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatSelect").options.length===16 && document.querySelector("#fa360PlayerHeatSelect").value===""');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  await evaluate('document.querySelector("#team").value="Mumbai City FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===17 && document.querySelector("#fa360PlayerHeatSelect").dataset.matchId==="194663"');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").value'),"");
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194663/);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),/194663/);
 },frozenPlayerMapCatalogSetup()));
