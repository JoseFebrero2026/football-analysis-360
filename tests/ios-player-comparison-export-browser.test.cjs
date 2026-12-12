/* Regression: independent PDF export for iOS, no window.print dependency. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {withPage,chrome}=require("./helpers/browser.cjs");

test("iPhone: print button creates a real downloadable PDF, with player values and sources",{skip:!chrome&&"Requires Chromium",timeout:60000},async()=>{
 await withPage("scouting.html",async({evaluate,wait})=>{
  const setup=await evaluate("(async()=>{"+
    "Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148'});"+
    "const report=await import('/fa360/isl-player-comparison-report.js?v=20261211-per-appearance');"+
    "const data=await (await fetch('/data/verified/isl-player-metrics-2026-12-11.json')).json();"+
    "const model=report.buildCurrentPlayerComparisonReport(data,['157105','186472'],{metric:'shots',basis:'per_appearance',generatedAt:new Date().toISOString()});"+
    "report.renderCurrentPlayerComparisonReport(document,model);"+
    "window.qaPrints=0;window.print=()=>{window.qaPrints++};"+
    "return {players:model.players.map(p=>p.name),sources:model.sources.map(s=>s.url),baseline:document.querySelector('.icr-report').textContent};"+
  "})()");
  assert.equal(setup.players.length,2);
  assert.match(setup.baseline,/Remates/);
  await evaluate("document.querySelector('.icr-print').click()");
  await wait("!document.querySelector('.icr-open-pdf').hidden && document.querySelector('.icr-open-pdf').href.startsWith('blob:')");
  assert.equal(await evaluate("window.qaPrints"),0,"iOS export must not call unsupported print");
  const encoded=await evaluate("(async()=>{"+
    "const blob=await (await fetch(document.querySelector('.icr-open-pdf').href)).blob();"+
    "const bytes=new Uint8Array(await blob.arrayBuffer());"+
    "let result='';for(let i=0;i<bytes.length;i++)result+=String.fromCharCode(bytes[i]);"+
    "return {type:blob.type,length:blob.size,content:btoa(result)};"+
  "})()");
  assert.equal(encoded.type,"application/pdf");
  assert.ok(encoded.length>4000);
  const pdf=Buffer.from(encoded.content,"base64");
  assert.match(pdf.subarray(0,8).toString("latin1"),/^%PDF-1\.4/);
  const info=execFileSync("pdfinfo",["-"],{input:pdf,encoding:"utf8"});
  assert.match(info,/Page size:\s+84[0-3][.\d]* x 59[45][.\d]* pts/);
  const text=execFileSync("pdftotext",["-","-"],{input:pdf,encoding:"utf8"}).normalize("NFC");
  for(const name of setup.players)assert.ok(text.includes(name),"PDF missing player "+name);
  assert.match(text,/Remates/);
  assert.match(text,/2026\/27/);
  assert.match(text,/N\/D/);
  assert.match(text,/Fuentes oficiales/);
  assert.ok(!text.includes("2021/22"));
  assert.equal(await evaluate("document.querySelector('.icr-open-pdf').download.endsWith('.pdf')"),true);
 });
});
