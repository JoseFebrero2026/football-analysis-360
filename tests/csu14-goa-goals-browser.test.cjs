/* Datos oficiales y navegación en viewport de tableta; Chromium no equivale a Safari. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("Piloto Goa: siete partidos conciliados y goleadores sin duplicar en tableta",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("piloto-isl.html#actualidad",async({send,wait,evaluate})=>{
  await send("Emulation.setDeviceMetricsOverride",{width:1032,height:1376,deviceScaleFactor:1,mobile:false});
  await wait('document.querySelector("#currentClub") && !document.querySelector("#currentClub").disabled && document.querySelector("#currentGoalEvidence .cg-next")');
  await evaluate('document.querySelector("#currentClub").value="FC GOA";document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#currentGoalEvidence").textContent.includes("FC Goa · balance conciliado con clasificación")');
  const data=await evaluate('({text:document.querySelector("#currentGoalEvidence").textContent,stats:[...document.querySelectorAll("#currentGoalEvidence .stat strong")].map(n=>Number(n.textContent)),scorers:[...document.querySelectorAll("#currentGoalEvidence table")[0].querySelectorAll("tbody tr")].map(r=>[...r.cells].map(c=>c.textContent)),next:document.querySelector("#currentGoalEvidence .cg-next").dataset.available})');
  assert.deepEqual(data.stats,[7,11,10,8]);
  assert.deepEqual(data.scorers,[["Chiki Borrego","4"],["Muhammed Nemil","3"],["Franchu","2"],["Álex Vallejo","1"]]);
  assert.match(data.text,/15 fichas oficiales/);
  assert.match(data.text,/corte 2026-12-06/);
  assert.equal(data.next,"false");
  await evaluate('document.querySelector("#currentGoalEvidence").scrollIntoView()');
  const {data:png}=await send("Page.captureScreenshot",{format:"png"});
  const folder=path.join(__dirname,"../warehouse-qa");fs.mkdirSync(folder,{recursive:true});
  fs.writeFileSync(path.join(folder,"csu14-goa-goals-tablet.png"),Buffer.from(png,"base64"));
  await evaluate('document.querySelector("#currentClub").value="East Bengal FC";document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#currentGoalEvidence").textContent.includes("Cronología de goles oficiales N/D para East Bengal FC")');
  assert.equal(await evaluate('document.querySelectorAll("#currentGoalEvidence .cg-bars").length'),0);
  assert.doesNotMatch(await evaluate('document.querySelector("#currentGoalEvidence .cg-club-evidence").textContent'),/Chiki Borrego/);
 }));
