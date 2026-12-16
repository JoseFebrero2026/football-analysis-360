/* CSU12 - comparación espacial real de dos futbolistas del mismo partido. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {frozenPlayerMapCatalogSetup}=require("./fixtures/isl-player-map-catalog.cjs");
test("FC Goa: dos jugadores, dos mapas y tres franjas; limpiar al cambiar equipo",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},
 async()=>withPage("demo-csu5.html?team=FC%20GOA#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#team")?.value==="FC GOA" && document.querySelector("#fa360PlayerHeatSelect")?.options.length===16');
  const first=await evaluate('document.querySelector("#fa360PlayerHeatSelect").options[1].value');
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value='+JSON.stringify(first)+';document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatComparison")?.hidden===false && document.querySelector("#fa360PlayerHeatCompareSelect")?.options.length===15');
  const second=await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").options[1].value');
  assert.notEqual(first,second);
  await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").value='+JSON.stringify(second)+';document.querySelector("#fa360PlayerHeatCompareSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatPitchB svg") && document.querySelectorAll("#fa360PlayerHeatCompareTable tr").length===5');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").value'),second);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCompareStatus").textContent'),/Mismo partido 194669/);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCompareStatus").textContent'),/ESCALA COMÚN/);
  const sameCellOpacity=await evaluate(`(()=>{
    const ids=["fa360PlayerHeatPitch","fa360PlayerHeatPitchB"];
    const maps=ids.map(id=>[...document.querySelectorAll("#"+id+" svg rect[fill='#ffd46c']")]);
    for(const a of maps[0])for(const b of maps[1])
      if(a.getAttribute("opacity")===b.getAttribute("opacity")&&a.getAttribute("opacity")!==null)return true;
    return false;
  })()`);
  assert.equal(sameCellOpacity,true,"Ambos mapas deben usar la misma escala de intensidad");
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCompareStatus").textContent'),/no constituyen ranking/);
  await evaluate('document.querySelector("#team").value="Odisha FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatSelect").options.length===17 && document.querySelector("#fa360PlayerHeatComparison").hidden');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitchB svg")===null'),true);
 },frozenPlayerMapCatalogSetup()));
