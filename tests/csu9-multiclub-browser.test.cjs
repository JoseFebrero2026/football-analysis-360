/* CSU9: QA real de comparativa pública ISL en Chromium y PDF. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("Comparativa ISL permite dos clubes cualesquiera, imprime solo su tabla y abre el análisis del elegido",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("demo-csu5.html#compare",async({wait,evaluate,send})=>{
  await wait('!!document.querySelector("#compareClubA") && !!document.querySelector("#compareClubB") && document.querySelector("#compareClubA").options.length===14 && !document.querySelector("#compareClubB").disabled');
  assert.equal(await evaluate('document.querySelector("#team").value'),"");
  assert.equal(await evaluate('document.querySelector("#pane-compare").hidden'),false);
  assert.equal(await evaluate('document.querySelector("#comparePrint").disabled'),true);
  await evaluate('document.querySelector("#compareClubA").value="1499";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#compareClubB").value="1874";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('document.querySelectorAll(".compare-metric").length===5 && !document.querySelector("#comparePrint").disabled');
  const status=await evaluate('document.querySelector("#compareStatus").textContent');
  assert.match(status,/Odisha FC/);assert.match(status,/Mohun Bagan Super Giant/);
  assert.match(status,/2026\/27/);
  assert.equal(await evaluate('document.querySelector("#compareSummary .compare-team:nth-child(1) .compare-team-header strong").textContent'),"Odisha FC");
  assert.equal(await evaluate('document.querySelector("#compareSummary .compare-team:nth-child(2) .compare-team-header strong").textContent'),"Mohun Bagan Super Giant");
  assert.ok((await evaluate('document.querySelector("#compareBars").textContent')).includes("Remates / partido"));
  await evaluate('document.body.classList.add("fa360-print-comparison")');
  const report=await send("Page.printToPDF",{preferCSSPageSize:true,printBackground:true});
  const pdf=Buffer.from(report.data,"base64");
  const info=execFileSync("pdfinfo",["-"],{input:pdf,encoding:"utf8"});
  assert.match(info,/Page size:\s+84[01][.\d]* x 59[45][.\d]* pts/);
  const pdfText=execFileSync("pdftotext",["-layout","-","-"],{input:pdf,encoding:"utf8"}).normalize("NFC");
  for(const name of ["Comparativa de equipos","Odisha FC","Mohun Bagan Super Giant","Remates / partido","Ocasiones creadas / partido","Fuente documental ISL"])
    assert.ok(pdfText.includes(name),"PDF sin "+name);
  assert.doesNotMatch(pdfText,/Estudio visual del rival|Resultados recientes|2021\/22|StatsBomb/);
  await evaluate('document.body.classList.remove("fa360-print-comparison");document.querySelector("#compareOpenA").click()');
  await wait('document.querySelector("#team").value==="Odisha FC" && document.querySelector("#pane-rival").hidden===false');
  assert.equal(await evaluate('document.querySelector("#rivalVisualTeam").textContent'),"Odisha FC · 2026/27");
 }));

test("CSU10: desde LaLiga real cargar el almacén ISL al abrir Odisha, sin reutilizar resultados anteriores",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},async()=>withPage("demo-csu5.html#compare",async({wait,evaluate})=>{
  await wait('!!document.querySelector("#compareClubA") && document.querySelector("#compareClubA").options.length===14');
  await wait('!!document.querySelector("#competition") && !document.querySelector("#competition").disabled && [...document.querySelector("#competition").options].some(o=>o.value==="ESP_1_la-liga")');
  await evaluate('document.querySelector("#competition").value="ESP_1_la-liga";document.querySelector("#competition").dispatchEvent(new Event("change"))');
  await wait('window.FA360ActiveLeagueId==="ESP_1_la-liga" && !document.querySelector("#team").disabled');
  await evaluate('document.querySelector("#compareClubA").value="1499";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#compareClubB").value="1874";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#compareOpenA").disabled');
  await evaluate('document.querySelector("#compareOpenA").click()');
  await wait('window.FA360ActiveLeagueId==="IND_1_super-league" && document.querySelector("#team").value==="Odisha FC" && document.querySelector("#pane-rival").hidden===false');
  await wait('state.league?.schema==="fa360.isl-current-results-v1" && document.querySelector("#results").children.length===Math.min(10,state.league.teams.find(t=>t.team==="Odisha FC").played) && document.querySelector("#games").textContent===String(state.league.teams.find(t=>t.team==="Odisha FC").played)');
  assert.match(await evaluate('document.querySelector("#gamesScope").textContent'),/resultados hasta/);
  assert.ok(await evaluate('[...document.querySelectorAll("#results tr")].every(r=>r.lastElementChild.querySelector("a")?.href.startsWith("https://"))'));
  assert.match(await evaluate('document.querySelector("#provenance").textContent'),/ISL 2026\/27/);
 }));
test("CSU10: Piloto ISL conserva club elegido en URL aun con LaLiga guardada",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},async()=>withPage("demo-csu5.html?team=Odisha%20FC#rival",async({wait,evaluate})=>{
  await wait('window.FA360ActiveLeagueId==="IND_1_super-league" && document.querySelector("#team").value==="Odisha FC"');
  await wait('state.league?.schema==="fa360.isl-current-results-v1" && document.querySelector("#results").children.length===Math.min(10,state.league.teams.find(t=>t.team==="Odisha FC").played) && document.querySelector("#games").textContent===String(state.league.teams.find(t=>t.team==="Odisha FC").played)');
  assert.match(await evaluate('document.querySelector("#gamesScope").textContent'),/resultados hasta/);
  assert.ok(await evaluate('[...document.querySelectorAll("#results tr")].every(r=>r.lastElementChild.querySelector("a")?.href.startsWith("https://"))'));
  assert.equal(await evaluate('document.querySelector("#competition").value'),"IND_1_super-league");
 },'localStorage.setItem("fa360-context","{\"league\":\"ESP_1_la-liga\",\"team\":\"Real Madrid\"}")'));
