/* CSU12 - Prueba real de radar ISL y contexto de interpretación en Chromium. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("Comparativa crea radar con 5 ejes y su interpretación no mezcla el rival individual",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("demo-csu5.html#compare",async({wait,evaluate})=>{
  await wait('document.querySelector("#compareClubA")?.options.length===14');
  await evaluate('document.querySelector("#compareClubA").value="504";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#compareClubB").value="506";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('document.querySelectorAll("#compareRadar svg polygon").length===6');
  assert.match(await evaluate('document.querySelector("#compareRadar").textContent'),/NorthEast United FC/);
  assert.match(await evaluate('document.querySelector("#compareRadar").textContent'),/Mumbai City FC/);
  assert.match(await evaluate('document.querySelector("#compareInterpretation").textContent'),/cinco indicadores observados/);
  assert.equal(await evaluate('document.querySelector("#rivalCoachingInterpretation").hidden'),true);
  assert.match(await evaluate('document.querySelector("#compareInterpretation").textContent'),/sin evidencia táctica/);
  await evaluate('document.querySelector("#compareOpenA").click()');
  await wait('document.querySelector("#pane-rival").hidden===false && document.querySelector("#team").value==="NorthEast United FC"');
  assert.equal(await evaluate('document.querySelector("#rivalCoachingInterpretation").hidden'),false);
 }));
