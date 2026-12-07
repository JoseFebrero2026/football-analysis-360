/* FA360: UI acceptance smoke test in Chromium.
 * Network data comes from the current public, versioned data/weekly branch.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("FA360 warehouse opens with a real GitHub weekly manifest and 101-league selector",{
 skip:!chrome?"Chrome/Chromium not installed on runner":false,
 timeout:50000
 },async()=>withPage("warehouse.html",async ({wait,evaluate})=>{
  await wait('document.querySelector("#status")?.textContent.startsWith("Actualizado") && document.querySelector("#spatialView svg") && document.body.innerText.includes("R. Racing Club")');
  const html=await evaluate("document.documentElement.outerHTML");
  assert.match(html,/<span class="tag ok" id="status">Actualizado/i,"Last update must appear after loading the remote manifest");
  assert.match(html,/<option value="ESP_1_la-liga"/i,"LaLiga should be available dynamically");
  assert.match(html,/<option value="IND_1_super-league"/i,"ISL should be available dynamically");
  assert.match(html,/R\. Racing Club/i,"LaLiga teams should render");
  assert.match(html,/id="spatialView"[^]*?<svg/i,"Spatial maps should load from actual events");
  assert.doesNotMatch(html,/id="status">Almacén todavía sin cargar/);
}));
