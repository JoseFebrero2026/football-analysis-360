const test = require("node:test"), assert = require("node:assert/strict");
const {readFileSync} = require("node:fs"), path = require("node:path");
const {chrome, withPage} = require("./helpers/browser.cjs");
const manifest = JSON.parse(readFileSync(path.join(__dirname, "../data/media/goa-kerala-video-references.json"), "utf8"));
const model = {match:{islId:"194669",id:"m_2FQjQr",date:"2026-11-29"},events:[
 {id:"s_1y72I1",playerId:"p_0irspC",playerName:"Nemil",minute:67,addedMinutes:null},
 {id:"s_0r5BuC",playerId:"p_3DlFFr",playerName:"Chiki",minute:90,addedMinutes:4},
 {id:"s_4WoYe7",playerId:"p_0irspC",playerName:"Nemil",minute:65,addedMinutes:null}
]};
// Test the real link UI with controlled local responses, never remote playback.
function setup(mode = "immediate") {
 return `window.__videoReferenceDoc=${JSON.stringify(manifest)};window.__videoReferenceModel=${JSON.stringify(model)};window.__referenceMode=${JSON.stringify(mode)};` +
  `window.__referenceDeferred=[];window.__referenceFetcher=()=>{const snapshot=JSON.stringify(window.__videoReferenceDoc);if(window.__referenceMode==="deferred")return new Promise(resolve=>window.__referenceDeferred.push(()=>resolve(new Response(snapshot,{status:200}))));return Promise.resolve(new Response(window.__referenceMode==="unavailable"?"Unavailable":snapshot,{status:window.__referenceMode==="unavailable"?503:200}));};`;
}

test("referencias de narración: enlaces reales, dos eventos únicos, añadido y registros conservados", {skip:!chrome&&"Requiere Chromium",timeout:60000}, async () => withPage("tests/fixtures/study-video-references.html", async ({send,evaluate,wait}) => {
 await wait('document.querySelector("#studyVideoReferences")?.dataset.status==="transcript-references-only"');
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link").length'), 3);
 assert.equal(await evaluate('document.querySelectorAll("button[data-review-event]").length'), 4);
 assert.match(await evaluate('document.querySelector("#studyVideoReferences").textContent'), /^Visionado de acciones2 acciones/);
 assert.match(await evaluate('document.querySelector("#studyVideoReferences").textContent'), /ventana de revisión de 27 segundos.*narración.*acción completa/);
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".study-video-link")].map(a=>a.href)'), [
  "https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s",
  "https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s",
  "https://www.youtube.com/watch?v=mqe2MK5Flw0&t=7638s"
 ]);
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".study-video-link")].map(a=>a.textContent)'), ["Ver en YouTube · 1:40:44","Ver en YouTube · 1:40:44","Ver en YouTube · 2:07:18"]);
 assert.match(await evaluate('document.querySelector(\'.study-video-link[data-video-event="s_0r5BuC"]\').getAttribute("aria-label")'), /Chiki 90\+4′/);
 assert.ok(await evaluate('[...document.querySelectorAll("button[data-review-event]")].slice(0,3).every(button=>button.previousElementSibling?.classList.contains("study-video-link"))'));
 assert.equal(await evaluate('document.querySelectorAll(".study-video-source").length'), 1);
 assert.equal(await evaluate('document.querySelector(".study-video-source").href'), "https://www.youtube.com/watch?v=mqe2MK5Flw0");
 assert.ok(await evaluate('[...document.querySelectorAll(".study-video-link,.study-video-source")].every(a=>a.target==="_blank"&&a.relList.contains("noopener")&&a.relList.contains("noreferrer"))'));
 assert.equal(await evaluate('document.querySelector(\'button[data-review-event="s_4WoYe7"]\').parentElement.querySelectorAll("a").length'), 0);
 assert.equal(await evaluate('document.querySelectorAll("iframe,video").length'), 0);
 for (const width of [820,390]) {
  await send("Emulation.setDeviceMetricsOverride", {width,height:1180,deviceScaleFactor:1,mobile:false});
  assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
  assert.ok(await evaluate('[...document.querySelectorAll(".study-video-link")].every(a=>a.getBoundingClientRect().height>=44)'));
 }
}, setup()));

test("una respuesta obsoleta no repone enlaces y el fallo de vídeo conserva las estadísticas", {skip:!chrome&&"Requiere Chromium",timeout:60000}, async () => withPage("tests/fixtures/study-video-references.html", async ({evaluate,wait}) => {
 await wait('window.__referenceDeferred?.length===1');
 await evaluate('(async()=>{window.__videoReferenceDoc.references=window.__videoReferenceDoc.references.filter(r=>r.eventId==="s_0r5BuC");window.__referenceMode="immediate";window.__latestReferenceMount=await window.__mountReferences();})()');
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link").length'), 1);
 await evaluate('(async()=>{window.__referenceDeferred[0]();const old=await window.__initialReferenceMount;window.__oldReferenceStatus=old.status;old.destroy();})()');
 assert.equal(await evaluate('window.__oldReferenceStatus'), "superseded");
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link").length'), 1);
 assert.match(await evaluate('document.querySelector("#studyVideoReferences").textContent'), /1 acción/);
 await evaluate('(async()=>{window.__referenceMode="unavailable";await window.__mountReferences();})()');
 assert.equal(await evaluate('document.querySelector("#studyVideoReferences").dataset.status'), "unavailable");
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link,.study-video-source").length'), 0);
 assert.equal(await evaluate('document.querySelectorAll("button[data-review-event]").length'), 4);
 assert.match(await evaluate('document.querySelector("#statisticalContent").textContent'), /sigue disponible/);
 await evaluate('(async()=>{window.__referenceMode="immediate";window.__latestReferenceMount=await window.__mountReferences();})()');
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link").length'), 1);
 await evaluate('window.__latestReferenceMount.destroy()');
 assert.equal(await evaluate('document.querySelectorAll(".study-video-link,.study-video-source").length'), 0);
 assert.equal(await evaluate('document.querySelectorAll("button[data-review-event]").length'), 4);
}, setup("deferred")));


test("Safari Mac: Ver vídeo abre fuente oficial desde el minuto acreditado, sin IFrame ni parada", {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/study-video-references.html",async({evaluate,wait})=>{
 await wait('document.querySelector("#studyVideoReferences")?.dataset.status==="transcript-references-only"');
 assert.equal(await evaluate('document.querySelectorAll("button.study-review-open").length'),0);
 const links=await evaluate('[...document.querySelectorAll("a.study-review-open")].map(a=>({href:a.href,text:a.textContent,target:a.target,rel:a.rel,aria:a.getAttribute("aria-label")}))');
 assert.equal(links.length,3);
 assert.equal(links[0].href,"https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s");
 assert.equal(links[2].href,"https://www.youtube.com/watch?v=mqe2MK5Flw0&t=7638s");
 for(const a of links){assert.equal(a.target,"_blank");assert.match(a.rel,/noopener/);assert.match(a.text,/fuente oficial/);assert.match(a.aria,/no termina automáticamente/);}
 assert.equal(await evaluate('document.querySelectorAll("iframe,.study-review-dialog").length'),0);
 assert.match(await evaluate('document.querySelector("#studyVideoReferences").textContent'),/sin interrupciones del visor integrado/);
 assert.match(await evaluate('document.querySelector("#statisticalContent").textContent'),/estudio estadístico sigue disponible/);
},setup("immediate")+"Object.defineProperty(navigator,'userAgent',{configurable:true,value:'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6 Safari/605.1.15'});"));
