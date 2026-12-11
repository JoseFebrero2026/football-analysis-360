/* Real component: identity filters, comparison limit, missing metrics and refresh failure. */
const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,manifest}=require("./fixtures/isl-player-current.cjs");
const setup=(data=fixture())=>`window.__ipTest={data:${JSON.stringify(data)},manifest:${JSON.stringify(manifest())},offline:false};const originalFetch=window.fetch.bind(window);window.fetch=async(...args)=>{const u=String(args[0]);if(u.includes("isl-player-metrics-current.json")||u.includes("isl-player-metrics-2026-12-10.json")){return window.__ipTest.offline?new Response("Offline",{status:503}):new Response(JSON.stringify(u.includes("-current.json")?window.__ipTest.manifest:window.__ipTest.data),{status:200,headers:{"Content-Type":"application/json"}})}return originalFetch(...args)};`;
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
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-comparison tbody tr")[0].cells].map((x,i)=>i?x.textContent:x.firstChild.textContent)'),["Goles","3 · 8 PJ","2 · 7 PJ","N/D","0 · 5 PJ","1 · 4 PJ"]);
 assert.match(await evaluate('document.querySelector(".icp-comparison tbody tr:first-child th small").textContent'),/Consulta 10\/12\/2026, 09:30 · Madrid/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-bars .icp-bar-track").length'),4);
 assert.equal(await evaluate('document.querySelectorAll(".icp-reading-card").length'),2);
 assert.equal(await evaluate('document.querySelectorAll(".icp-reading-facts>li").length'),10);
 assert.match(await evaluate('document.querySelector(".icp-reading-context").textContent'),/PJ publicados difieren/);
 assert.match(await evaluate('document.querySelector(\'.icp-reading-card[data-focus="finishing"] li[data-player-id="1004"] [data-metric="goals"]\').textContent'),/Goles: 0 · 5 PJ/);
 assert.match(await evaluate('document.querySelector(\'.icp-reading-card[data-focus="finishing"] li[data-player-id="1003"] [data-metric="goals"]\').textContent'),/Goles: N\/D/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-reading-evidence,.icp-case-preset").length'),0);
 await evaluate('window.__ipTest.offline=true;document.querySelector(".icp-refresh").click()');await wait('!document.querySelector(".icp-refresh").disabled');
 assert.match(await evaluate('document.querySelector(".icp-status").textContent'),/conserva/);assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),5);
 assert.equal(await evaluate('document.querySelectorAll(".icp-reading-facts>li").length'),10);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));
test("Lectura de entrenador: acceso por ID, sustitución de selección y enlace de un partido en iPad y móvil",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>{
 const data=fixture();
 // Synthetic statistics keep the official IDs only to exercise the explicit case association.
 for(const [i,id,name] of [[0,"157105","Muhammed Nemil Valiyattil"],[1,"186472","Christian Borrego Isabel"]]){data.players[i].isl_player_id=id;data.players[i].name=name;data.players[i].profile_url="https://www.indiansuperleague.com/players/test-"+id+"-profile"}
 await withPage("tests/fixtures/isl-player-current.html",async({send,evaluate,wait})=>{
  await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
  await wait('document.querySelector(".icp-status")?.textContent.includes("6 jugadores")');
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading").length'),0);
  await evaluate('document.querySelector(\'.icp-list button[data-player-id="1003"]\').click();document.querySelector(".icp-case-preset").click()');
  assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),2);
  assert.deepEqual(await evaluate('[...document.querySelector(\'.icp-reading-card[data-focus="finishing"] .icp-reading-facts\').children].map(row=>row.dataset.playerId)'),["157105","186472"]);
  assert.match(await evaluate('document.querySelector(".icp-reading").textContent'),/Christian Borrego Isabel/);
  assert.doesNotMatch(await evaluate('document.querySelector(".icp-reading").textContent'),/Ciro Tres/);
  assert.match(await evaluate('document.querySelector(".icp-reading-meta").textContent'),/2026\/27.*Última consulta incluida:.*Corte de partidos: no declarado/);
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading-question,.icp-reading-application").length'),4);
  const caseLink=new URL(await evaluate('document.querySelector(".icp-reading-evidence a").getAttribute("href")'),"https://fa360.example/");
  assert.equal(caseLink.pathname,"/caso-goa-kerala.html");
  assert.equal(caseLink.searchParams.get("compare"),"157105,186472");
  assert.equal(caseLink.searchParams.get("metric"),"goals");
  assert.equal(caseLink.searchParams.get("from"),"scouting");
  assert.match(await evaluate('document.querySelector(".icp-reading-evidence").textContent'),/1 PARTIDO/);
  assert.equal(await evaluate('document.querySelector(\'.icp-reading-card[data-focus="finishing"] .icp-reading-sources a\').href'),"https://www.indiansuperleague.com/stats/944-138-goals-player-statistics");
  for(const width of [820,390]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:1180,deviceScaleFactor:1,mobile:false});
   assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
   assert.ok(await evaluate('[...document.querySelectorAll(".icp-reading-card")].every(card=>card.scrollWidth<=card.clientWidth+1)'));
  }
  await evaluate('document.querySelector(".icp-chip").click()');
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading").length'),0);
  await evaluate('document.querySelector(\'.icp-list button[data-player-id="1003"]\').click()');
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading").length'),1);
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading-evidence").length'),0);
  assert.deepEqual(await evaluate('[...document.querySelector(\'.icp-reading-card[data-focus="finishing"] .icp-reading-facts\').children].map(row=>row.dataset.playerId)'),["186472","1003"]);
  await evaluate('document.querySelector(".icp-clear").click()');
  assert.equal(await evaluate('document.querySelectorAll(".icp-reading,.icp-chip").length'),0);
 },setup(data));
});

test("Dispersión individual: ejes, cero publicado, filtros y selección en móvil",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/isl-player-current.html",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:900,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector(".icp-status")?.textContent.includes("6 jugadores")');
 await evaluate('document.querySelector(".icp-scatter summary").click()');
 await wait('document.querySelectorAll(".icp-scatter-point").length===2');
 assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/2 de 6/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-crest").length'),2);
 assert.match(await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="1,0"] image\').getAttribute("href")'),/^data:image\/png;base64,/);
 assert.match(await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="2,4"] image\').getAttribute("href")'),/Odisha_FC\.svg$/);
 await evaluate('document.querySelector("[data-marker-style]").value="dots";document.querySelector("[data-marker-style]").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-crest").length'),0);
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-point").length'),2);
 await evaluate('document.querySelector("[data-marker-style]").value="crests";document.querySelector("[data-marker-style]").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-crest").length'),2);
 await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="2,4"] image\').dispatchEvent(new Event("error"))');
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-crest").length'),1);
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-point").length'),2);
 assert.equal(await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="2,4"] .icp-scatter-dot\').getAttribute("r")'),"4.8");
 await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="1,0"]\').dispatchEvent(new MouseEvent("click",{bubbles:true}))');
 assert.match(await evaluate('document.querySelector(".icp-scatter-detail").textContent'),/Eva Cinco/);
 await evaluate('document.querySelector(\'[data-scatter-player-id="1005"]\').focus();document.querySelector(\'[data-scatter-player-id="1005"]\').click()');
 assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),1);
 assert.equal(await evaluate('document.activeElement.dataset.scatterPlayerId'),"1005");
 assert.equal(await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="1,0"]\').dataset.selected'),"true");
 await evaluate('document.querySelector(\'[data-axis="x"]\').value="assists";document.querySelector(\'[data-axis="x"]\').dispatchEvent(new Event("change"))');
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-scatter-controls select[data-axis]")].map(x=>x.value)'),["assists","goals"]);
 await evaluate('document.querySelector("#icp-club").value="496";document.querySelector("#icp-club").dispatchEvent(new Event("change"))');
 assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/1 de 3/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-point").length'),1);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));
