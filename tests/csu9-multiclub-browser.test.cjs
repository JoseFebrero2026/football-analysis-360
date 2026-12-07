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
