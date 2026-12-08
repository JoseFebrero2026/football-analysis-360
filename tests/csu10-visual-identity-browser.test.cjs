/* CSU10 visual regression - club identity, local shields, coverage placeholders. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Bengaluru retains club identity and exposes verified player-match maps without fabricated team shots",
 {skip:!chrome&&"Requires Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html?team=Bengaluru%20FC#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#team")?.value==="Bengaluru FC" && document.querySelector("#team")?.dataset.season==="2026/27"');
  await wait('document.querySelector("#rivalReportClubBadge img") && document.querySelector("#rivalAggregateDashboard .rival-aggregate-card")');
  assert.equal(await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--club-primary").trim()'),"#2B479C");
  assert.equal(await evaluate('document.body.getAttribute("data-club-theme")'),"isl-656");
  assert.equal(await evaluate('document.querySelector("#rivalReportClubBadge img").getAttribute("src")'),"./assets/isl-crests/Bengaluru_FC.svg");
  await wait('document.querySelector("#rivalReportClubBadge img").complete && document.querySelector("#rivalReportClubBadge img").naturalWidth>0');
  assert.equal(await evaluate('!!document.querySelector("#clubWatermark img")'),true);
  assert.equal(await evaluate('document.querySelector(".rival-visual-grid").hidden'),true);
  assert.match(await evaluate('document.querySelector("#rivalVisualStatus").textContent'),/N\/D.*campogramas colectivos/);
  assert.match(await evaluate('document.querySelector("#rivalVisualSource").textContent'),/Condiciones de PitchAPI/);
  assert.equal(await evaluate('document.querySelectorAll("#rivalAggregateDashboard .rival-aggregate-card").length'),4);
  assert.match(await evaluate('document.querySelector("#rivalAggregateDashboard").textContent'),/Remates \/ partido/);
  assert.ok(await evaluate('document.querySelector("#rivalReportClubBadge img").getBoundingClientRect().height >= 120'));
  assert.ok(await evaluate('document.querySelector("#rivalVisualReport .rival-report-actions").getBoundingClientRect().left > document.querySelector("#rivalVisualReport .rival-report-heading>div:not(.rival-report-club-badge):not(.rival-report-actions)").getBoundingClientRect().left+250'),"Exportar PDF debe quedar separado del titulo en escritorio");
  await wait('!document.querySelector("#fa360IndividualHeat").hidden');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194663/);
 }));
test("Odisha and Mumbai switch crest colors without inheriting Bengaluru theme",
 {skip:!chrome&&"Requires Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html?team=Odisha%20FC#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#team")?.value==="Odisha FC" && document.querySelector("#rivalReportClubBadge img")');
  assert.equal(await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--club-accent").trim()'),"#FC2727");
  await evaluate('document.querySelector("#team").value="Mumbai City FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#rivalReportClubBadge img")?.getAttribute("src")==="./assets/isl-crests/Mumbai_City_FC.svg"');
  assert.equal(await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--club-primary").trim()'),"#00285E");
  await wait('!document.querySelector("#fa360IndividualHeat").hidden');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194663/);
 }));
