/* CSU12 - Prueba real de los goles por franjas y cobertura en Chromium. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("Comparativa ISL muestra goles por franjas y cobertura parcial, sin extrapolar",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("demo-csu5.html#compare",async({wait,evaluate})=>{
  await wait('document.querySelector("#compareClubA")?.options.length===14');
  await evaluate('document.querySelector("#compareClubA").value="1499";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#compareClubB").value="504";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('document.querySelectorAll("#compareGoalTimeline .compare-goal-team").length===2');
  const text=await evaluate('document.querySelector("#compareGoalTimeline").textContent');
  assert.match(text,/Odisha FC/);
  assert.match(text,/5\/5 partidos/);
  assert.match(text,/NorthEast United FC/);
  assert.match(text,/2\/9 partidos/);
  assert.match(text,/MUESTRA PARCIAL/);
  assert.match(text,/NO permiten concluir/);
  assert.equal(await evaluate('document.querySelectorAll("#compareGoalTimeline .compare-goal-bin").length'),12);
  await evaluate('document.querySelector("#compareClubA").value="1102";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#compareGoalTimeline").textContent.includes("No hay partidos con minutos de gol documentados")');
  assert.match(await evaluate('document.querySelector("#compareGoalTimeline").textContent'),/0\/6 partidos/);
 }));
