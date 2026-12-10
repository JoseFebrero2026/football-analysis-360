/* Real component: identity filters, comparison limit, missing metrics and refresh failure. */
const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,manifest}=require("./fixtures/isl-player-current.cjs");
const setup=()=>`window.__ipTest={data:${JSON.stringify(fixture())},manifest:${JSON.stringify(manifest())},offline:false};const originalFetch=window.fetch.bind(window);window.fetch=async(...args)=>{const u=String(args[0]);if(u.includes("isl-player-metrics-current.json")||u.includes("isl-player-metrics-2026-12-10.json")){return window.__ipTest.offline?new Response("Offline",{status:503}):new Response(JSON.stringify(u.includes("-current.json")?window.__ipTest.manifest:window.__ipTest.data),{status:200,headers:{"Content-Type":"application/json"}})}return originalFetch(...args)};`;
test("Jugador actual: filtros y comparación de cinco con N/D explícito y copia conservada",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/isl-player-current.html",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector(".icp-status")?.textContent.includes("6 jugadores")');
 assert.match(await evaluate('document.querySelector(".icp-dates").textContent'),/no declarado/);
 await evaluate('document.querySelector("#icp-query").value="alex";document.querySelector("#icp-query").dispatchEvent(new Event("input"))');
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-list tr[data-player-id]")].map(r=>r.dataset.playerId)'),["1001"]);
 await evaluate('document.querySelector("#icp-query").value="";document.querySelector("#icp-query").dispatchEvent(new Event("input"));document.querySelector("#icp-club").value="496";document.querySelector("#icp-club").dispatchEvent(new Event("change"))');
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-list tr[data-player-id]")].map(r=>r.dataset.playerId)'),["1001","1005","1003"]);
 await evaluate('document.querySelector("#icp-club").value="";document.querySelector("#icp-club").dispatchEvent(new Event("change"))');
 for(const id of ["1001","1002","1003","1004","1005"])await evaluate(`document.querySelector('.icp-list button[data-player-id="${id}"]').click()`);
 assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),5);
 await evaluate('document.querySelector(\'.icp-list button[data-player-id="1006"]\').click()');
 assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),5);assert.match(await evaluate('document.querySelector(".icp-selection-status").textContent'),/cinco jugadores/);
 assert.match(await evaluate('document.querySelector(".icp-comparison").textContent'),/N\/D/);
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-comparison tbody tr")[0].cells].map(x=>x.textContent)'),["Goles","3 · 8 PJ","2 · 7 PJ","N/D","0 · 5 PJ","1 · 4 PJ"]);
 assert.equal(await evaluate('document.querySelectorAll(".icp-bars .icp-bar-track").length'),4);
 await evaluate('window.__ipTest.offline=true;document.querySelector(".icp-refresh").click()');await wait('!document.querySelector(".icp-refresh").disabled');
 assert.match(await evaluate('document.querySelector(".icp-status").textContent'),/conserva/);assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),5);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));
