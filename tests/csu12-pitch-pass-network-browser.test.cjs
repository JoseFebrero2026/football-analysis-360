/* CSU12 - red de 11 futbolistas sobre terreno basada en centroides de acciones. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Odisha muestra 11 nodos y conexiones sobre terreno, no esquema de dos columnas",
 {skip:!chrome&&"Requires Chromium",timeout:60000},async()=>withPage("demo-csu5.html?team=Odisha%20FC#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#team")?.value==="Odisha FC" && document.querySelectorAll("#currentNetwork svg circle[fill="#f8d264"]").length===11');
  assert.equal(await evaluate('document.querySelectorAll("#currentNetwork svg circle[fill="#f8d264"]").length'),11);
  assert.ok(await evaluate('document.querySelectorAll("#currentNetwork svg line").length>20'));
  assert.match(await evaluate('document.querySelector("#currentNetworkFoot").textContent'),/Nodos = centro ponderado de acciones CON BALÓN/);
  assert.match(await evaluate('document.querySelector("#currentNetworkFoot").textContent'),/Ventanas diferentes/);
  assert.match(await evaluate('document.querySelector("#currentNetwork svg").getAttribute("aria-label")'),/Red de relaciones de pases en campo/);
  await evaluate('document.querySelector("#team").value="Mumbai City FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#currentNetwork")?.textContent.includes("Sin eventos geolocalizados")');
  assert.equal(await evaluate('document.querySelectorAll("#currentNetwork svg circle[fill="#f8d264"]").length'),1);
  assert.match(await evaluate('document.querySelector("#currentNetworkFoot").textContent'),/N\/D/);
 }));
