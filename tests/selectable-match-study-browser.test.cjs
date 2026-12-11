const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {execFileSync} = require("node:child_process");
const {chrome, withPage} = require("./helpers/browser.cjs");
const {studyFixtureSetup} = require("./fixtures/match-study-fixtures.cjs");
const opts = {skip: !chrome && "Requiere Chromium", timeout: 90000};
const ready = id => 'document.querySelector("#studyContent")?.dataset.matchId===' + JSON.stringify(id) + ' && !document.querySelector("#studyPrint").disabled';
const calendarReady='["ready","partial","unavailable"].includes(document.querySelector("#studyCalendarStatus")?.dataset.state) && !document.querySelector("#studyMatchSelect").disabled';
const choose = (evaluate, id, value) => evaluate('(()=>{const s=document.getElementById(' + JSON.stringify(id) + ');s.value=' + JSON.stringify(value) + ';s.dispatchEvent(new Event("change",{bubbles:true}));})()');

test("Estudios reutilizables: cambiar de Goa a Mohun conserva todos los registros propios, límites y retorno", opts, async () => withPage("estudio-partido.html?match=194669&compare=157105%2C186472&metric=shots&from=directorio-jugadores", async ({evaluate, wait, send}) => {
  await send("Emulation.setDeviceMetricsOverride", {width:820, height:1180, deviceScaleFactor:1, mobile:false});
  await wait(ready("194669"));
  await wait(calendarReady);
  const choices=await evaluate('[...document.querySelector("#studyMatchSelect").options].filter(o=>o.value).map(o=>o.value)');
  assert.ok(choices.includes("194669")&&choices.includes("194658"));
  assert.ok(choices.some(value=>value.startsWith("fixture:")),"El selector también ofrece partidos sin estudio avanzado");
  await wait('document.querySelector("#studyVideoReferences").dataset.status==="transcript-references-only"');
  assert.equal(await evaluate('document.querySelectorAll("dialog.study-review-dialog").length'), 1);
  await choose(evaluate, "studyPlayer", "p_0irspC");
  await choose(evaluate, "studyPeriod", "SecondHalf");
  await choose(evaluate, "studyScoreState", "behind");
  await choose(evaluate, "studyMatchSelect", "194658");
  await wait(ready("194658"));
  assert.match(await evaluate('document.querySelector("#studyMatchLabel").textContent'), /Mohun Bagan Super Giant.*3.*2.*Odisha FC/);
  assert.match(await evaluate('document.querySelector("#studyStatus").textContent'), /45 remates/);
  assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'), 45);
  assert.equal(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id]").length'), 45);
  assert.equal(await evaluate('document.querySelector("#studyPlayer").value'), "");
  assert.equal(await evaluate('document.querySelector("#studyPeriod").value'), "");
  assert.equal(await evaluate('document.querySelector("#studyScoreState").value'), "");
  assert.equal(await evaluate('document.querySelector("#studyPeriod").disabled'), true);
  assert.equal(await evaluate('document.querySelector("#studyScoreState").disabled'), true);
  assert.match(await evaluate('document.querySelector("#studyHalfComparison").textContent'), /N\/D/);
  assert.match(await evaluate('document.querySelector("#studyCapabilities").textContent'), /42\s*\/\s*45/);
  assert.equal(await evaluate('document.querySelectorAll("dialog.study-review-dialog, [data-review-window], [data-video-event]").length'), 0);
  assert.doesNotMatch(await evaluate('document.querySelector("#studyReviewCards").textContent'), /Nemil|Chiki|Vallejo|65′|67′/);
  assert.ok(await evaluate('[...document.querySelectorAll("#studySources a")].every(a=>!a.href.includes("194669")&&!a.href.includes("kerala-blasters-hold-off"))'));
  assert.equal(await evaluate('document.querySelectorAll("#studyPlayerMaps svg").length'), 2);
  await choose(evaluate, "studyComparePlayerA", "p_3iQ2ep");
  await choose(evaluate, "studyComparePlayerB", "p_0hXbG2");
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#studyPlayerMaps .player-id")].map(e=>e.textContent)'), ["p_3iQ2ep", "p_0hXbG2"]);
  assert.match(await evaluate('document.querySelector("#studyPlayerTable").textContent'), /Un cero significa ningún remate encontrado con ese ID/);
  await choose(evaluate, "studyPlayer", "p_0oKmxz");
  assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'), 3);
  assert.match(await evaluate('document.querySelector("#studyEventDetail").textContent'), /p_0oKmxz/);
  assert.match(await evaluate('document.querySelector("#studyEventDetail").textContent'), /N\/D/);
  const back = new URL(await evaluate('document.querySelector("#studyBackComparison").href'));
  assert.equal(back.pathname, "/directorio-jugadores.html");
  assert.equal(back.searchParams.get("compare"), "157105,186472");
  assert.equal(back.searchParams.get("metric"), "shots");
  assert.equal(await evaluate('new URL(location.href).searchParams.get("match")'), "194658");
  assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));

  await choose(evaluate, "studyPlayer", "");
  await evaluate('document.querySelector("#studyMapHeading").scrollIntoView({behavior:"instant"})');
  const out = path.resolve(__dirname, "../warehouse-qa");
  await fs.mkdir(out, {recursive:true});
  const shot = await send("Page.captureScreenshot", {format:"png"});
  await fs.writeFile(path.join(out, "estudio-mohun-odisha.png"), Buffer.from(shot.data, "base64"));
  await evaluate('document.querySelector("#studyMethod").open=true');
  await send("Emulation.setEmulatedMedia", {media:"print"});
  assert.ok(await evaluate('document.querySelector("#studyPlayerTable table").scrollWidth <= document.querySelector("#studyPlayerTable").clientWidth + 1'), "Los encabezados de jugadores deben caber completos en impresión");
  assert.ok(await evaluate('(()=>{const table=document.querySelector("#studyPlayerTable table"), edge=table.getBoundingClientRect().right;return [...table.querySelectorAll("th,td")].every(cell=>cell.getBoundingClientRect().right<=edge+1)})()'));
  const pdfResult = await send("Page.printToPDF", {preferCSSPageSize:true, printBackground:true, paperWidth:8.2677165354, paperHeight:11.6929133858});
  const pdf = Buffer.from(pdfResult.data, "base64");
  const printed = execFileSync("pdftotext", ["-", "-"], {input:pdf,encoding:"utf8"}).normalize("NFC").replace(/\s+/g," ");
  assert.match(printed, /Mohun Bagan Super Giant/);
  assert.match(printed, /Odisha FC/);
  assert.match(printed, /N\/D/);
  assert.doesNotMatch(printed, /Nemil|Chiki|Vallejo|Goa–Kerala/);
  await fs.writeFile(path.join(out, "estudio-mohun-odisha.pdf"), pdf);
  await fs.writeFile(path.join(out, "estudios-seleccionables.json"), JSON.stringify({commit:process.env.GITHUB_SHA||null, matches:["194669","194658"], mohun:{shots:45,players:30,linkedShots:42,missingPeriodShots:45,unlinkedShots:3}}, null, 2));
  await send("Emulation.setEmulatedMedia", {media:""});
  await choose(evaluate, "studyMatchSelect", "194669");
  await wait(ready("194669"));
  assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'), 18);
  assert.equal(await evaluate('document.querySelector("#studyPeriod").disabled'), false);
  assert.equal(await evaluate('document.querySelector("#studyScoreState").disabled'), false);
  assert.match(await evaluate('document.querySelector("#studyReviewCards").textContent'), /Nemil/);
  assert.doesNotMatch(await evaluate('document.querySelector("#studyMatchLabel").textContent'), /Mohun|Odisha/);
},studyFixtureSetup()));

test("Estudios reutilizables: un ID desconocido no abre Goa y permite seleccionar un partido válido", opts, async () => withPage("estudio-partido.html?match=999999", async ({evaluate,wait}) => {
  await wait('document.querySelector("#studyStatus")?.dataset.error==="true"');
  await wait(calendarReady);
  assert.equal(await evaluate('document.querySelector("#studyContent").hidden'), true);
  assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'), true);
  assert.equal(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id]").length'), 0);
  await choose(evaluate, "studyMatchSelect", "194658");
  await wait(ready("194658"));
  assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),45);
},studyFixtureSetup()));

test("Estudios reutilizables: una carga tardía y un error de otra fuente no recuperan datos del partido anterior", opts, async () => withPage("estudio-partido.html?match=194669", async ({evaluate,wait}) => {
  await wait(ready("194669"));
  await wait(calendarReady);
  await evaluate(`window.qaHold=true;
    const original=window.fetch.bind(window);
    window.fetch=(url,options)=>String(url).includes("isl-player-action-heatmaps-194658")&&window.qaHold
      ? new Promise(resolve=>{window.qaRelease=()=>original(url).then(response=>{
          const readJSON=response.json.bind(response);
          response.json=async()=>{const value=await readJSON();window.qaLateRead=true;return value};
          resolve(response);
        });})
      : window.qaFail && String(url).includes("isl-player-action-heatmaps-194658")
        ? Promise.resolve(new Response("Offline",{status:503})) : original(url,options);`);
  await choose(evaluate, "studyMatchSelect", "194658");
  await wait('typeof window.qaRelease==="function"');
  assert.equal(await evaluate('document.querySelector("#studyContent").hidden'), true);
  assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'), true);
  await choose(evaluate, "studyMatchSelect", "194669");
  await wait(ready("194669"));
  await evaluate('window.qaHold=false; window.qaRelease();');
  // Await the held response itself, not an arbitrary time allowance.
  await wait('window.qaLateRead===true');
  assert.equal(await evaluate('document.querySelector("#studyContent").dataset.matchId'), "194669");
  assert.equal(await evaluate('new URL(location.href).searchParams.get("match")'), "194669");
  await evaluate('window.qaFail=true');
  await choose(evaluate, "studyMatchSelect", "194658");
  await wait('document.querySelector("#studyStatus").dataset.error==="true"');
  assert.equal(await evaluate('document.querySelector("#studyContent").hidden'), true);
  assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'), true);
  assert.equal(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id]").length'), 0);
  assert.equal(await evaluate('document.querySelectorAll("[data-review-window], [data-video-event], dialog.study-review-dialog").length'), 0);
  assert.doesNotMatch(await evaluate('document.querySelector("#studyMatchLabel").textContent'), /FC Goa/);
  await evaluate('window.qaFail=false;document.querySelector("#studyRetry").click()');
  await wait(ready("194658"));
  assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'), 45);
},studyFixtureSetup()));

test("Estudios reutilizables: un remate válido en campo propio queda visible con representación de campo completo", opts, async () => withPage("estudio-partido.html?match=194658", async ({evaluate,wait}) => {
  await wait(ready("194658"));
  assert.match(await evaluate('document.querySelector("#studyShotMap svg").getAttribute("aria-label")'), /campo completo/);
  assert.ok(await evaluate(`(()=>{
    const svg=document.querySelector("#studyShotMap svg"), box=svg.viewBox.baseVal;
    const point=svg.querySelector('[data-event-id="s_2fLEzZ"] circle:last-child');
    return point && Number(point.getAttribute("cy"))>535 && Number(point.getAttribute("cy"))<box.height && Number(point.getAttribute("cx"))>=0 && Number(point.getAttribute("cx"))<=box.width;
  })()`));
}, studyFixtureSetup()+`\nconst originalFetch=window.fetch.bind(window);
window.fetch=async(url,options)=>{
  const response=await originalFetch(url,options);
  if(!String(url).includes("isl-current-spatial-evidence"))return response;
  const doc=await response.json();
  // Synthetic coordinate exercises rendering only; it is never saved as sport evidence.
  doc.matches.find(match=>match.isl_match_id==="194658").shots[0].x=10;
  return new Response(JSON.stringify(doc),{status:200,headers:{"Content-Type":"application/json"}});
};`));
