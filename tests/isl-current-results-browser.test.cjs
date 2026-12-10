/* Componente real: selección, N/D, recarga, estado conservado y regreso a pestaña. */
const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,status,advanced,advancedManifest}=require("./fixtures/isl-current-results.cjs");
function setup(){
 return `window.__icrTest={calls:0,offline:false,offset:0,visible:"visible",data:${JSON.stringify(fixture())},status:${JSON.stringify(status())},advanced:${JSON.stringify(advanced())},manifest:${JSON.stringify(advancedManifest())}};
 const originalFetch=window.fetch.bind(window),originalNow=Date.now.bind(Date);Date.now=()=>originalNow()+window.__icrTest.offset;
 Object.defineProperty(document,"visibilityState",{configurable:true,get:()=>window.__icrTest.visible});
 window.fetch=async(...args)=>{const u=String(args[0]),s=window.__icrTest;let value;
 if(u.endsWith("/current/isl-2026-27.json")){s.calls++;if(s.offline)return new Response("Offline",{status:503});value=s.data;}
 else if(u.endsWith("/current/isl-2026-27-status.json")){s.calls++;value=s.offline?{...s.status,status:"stale",checked_at:"2026-12-10T19:17:00Z",error:"Source unavailable"}:s.status;}
 else if(u.includes("isl-club-totals-current.json")){s.calls++;value=s.manifest;}
 else if(u.includes("isl-club-totals-2026-12-10.json")){s.calls++;value=s.advanced;}
 else return originalFetch(...args);
 return new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}});};`;
}
async function mount(evaluate,external=false){
 await evaluate(`(async()=>{document.body.replaceChildren();${external?'const selected=document.createElement("select");selected.id="currentClub";selected.innerHTML=\'<option value="">Club…</option><option value="FC GOA">FC GOA</option><option value="Odisha FC">Odisha FC</option>\';document.body.append(selected);':""}
 const host=document.createElement("section");host.id="islCurrentResults";document.body.append(host);
 window.__icrModule=await import("/fa360/isl-current-results-view.js");window.__icrMounted=window.__icrModule.mountCurrentResults(host);})()`);
}
test("Panel usa cortes separados, selector propio y conserva resultados al fallar la recarga",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/isl-current-results.html",async({wait,evaluate})=>{
  await wait('document.body?.dataset.currentResultsTest==="true"');
  await mount(evaluate);await wait('!document.querySelector(".icr-refresh").disabled');
  assert.equal(await evaluate('document.querySelector("#islCurrentResultsClub").options.length'),14);
  const dates=await evaluate('document.querySelector(".icr-dates").textContent');
  assert.match(dates,/09\/12\/2026/);assert.match(dates,/06\/12\/2026/);
  await evaluate('document.querySelector("#islCurrentResultsClub").value="FC Goa";document.querySelector("#islCurrentResultsClub").dispatchEvent(new Event("change"))');
  assert.match(await evaluate('document.querySelector(".icr-balance").textContent'),/FC Goa/);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icr-indicators strong")].map(n=>n.textContent)'),["1","1 / 0 / 0","2 / 1","3"]);
  await evaluate('window.__icrTest.offline=true;document.querySelector(".icr-refresh").click()');
  await wait('!document.querySelector(".icr-refresh").disabled');
  assert.match(await evaluate('document.querySelector(".icr-status").textContent'),/conserva/);
  assert.equal(await evaluate('document.querySelectorAll(".icr-matches tbody tr").length'),1);
  assert.equal(await evaluate('document.querySelector("#islCurrentResultsClub").value'),"FC Goa");
  await evaluate('document.querySelector("#islCurrentResultsClub").value="Club de prueba 3";document.querySelector("#islCurrentResultsClub").dispatchEvent(new Event("change"))');
  assert.equal(await evaluate('document.querySelectorAll(".icr-indicators").length'),0);
  assert.match(await evaluate('document.querySelector(".icr-balance").textContent'),/N\/D/);
 },setup()));
test("Sigue currentClub, evita listeners duplicados y consulta al volver después de quince minutos",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/isl-current-results.html",async({wait,evaluate})=>{
  await wait('document.body?.dataset.currentResultsTest==="true"');
  await mount(evaluate,true);await wait('!document.querySelector(".icr-refresh").disabled');
  assert.equal(await evaluate('document.querySelector("#islCurrentResultsClub")'),null);
  await evaluate('document.querySelector("#currentClub").value="FC GOA";document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
  assert.match(await evaluate('document.querySelector(".icr-balance").textContent'),/FC Goa/);
  const before=await evaluate('window.__icrTest.calls');
  assert.equal(await evaluate('window.__icrMounted===window.__icrModule.mountCurrentResults(document.querySelector("#islCurrentResults"))'),true);
  await evaluate('window.__icrTest.offset=14*60*1000;document.dispatchEvent(new Event("visibilitychange"))');
  assert.equal(await evaluate('window.__icrTest.calls'),before);
  await evaluate('window.__icrTest.offset=16*60*1000;window.__icrTest.visible="hidden";document.dispatchEvent(new Event("visibilitychange"))');
  assert.equal(await evaluate('window.__icrTest.calls'),before);
  await evaluate('window.__icrTest.visible="visible";document.dispatchEvent(new Event("visibilitychange"))');
  await wait('!document.querySelector(".icr-refresh").disabled');
  assert.equal(await evaluate('window.__icrTest.calls'),before+4);
 },setup()));
