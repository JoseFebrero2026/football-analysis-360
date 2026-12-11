/* Public observations pinned by snapshot. Rates keep their own published appearance denominator. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {readFileSync}=require("node:fs");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {studyFixtureSetup}=require("./fixtures/match-study-fixtures.cjs");
const snapshot=JSON.parse(readFileSync(path.join(__dirname,"../data/verified/isl-player-metrics-2026-12-11.json"),"utf8"));
const manifest={schema:"fa360.isl.player-metrics-manifest-v1",competition:snapshot.competition,season:snapshot.season,path:"./data/verified/isl-player-metrics-2026-12-11.json",snapshot_date:snapshot.snapshot_date,checked_at:snapshot.checked_at,results_cutoff:snapshot.results_cutoff};
const setup=studyFixtureSetup()+`\nconst sourceFetch=window.fetch.bind(window);window.fetch=(...args)=>String(args[0]).includes("isl-player-metrics-current.json")?Promise.resolve(new Response(${JSON.stringify(JSON.stringify(manifest))},{status:200,headers:{"Content-Type":"application/json"}})):sourceFetch(...args);`;
const select=(key,value)=>`document.querySelector("#icp-${key}").value=${JSON.stringify(value)};document.querySelector("#icp-${key}").dispatchEvent(new Event("change"))`;
const calendarReady='["ready","partial","unavailable"].includes(document.querySelector("#studyCalendarStatus")?.dataset.state) && !document.querySelector("#studyMatchSelect").disabled';

test("Por PJ: cifras, barras, enlace de partido, regreso y recarga conservan la misma base",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("scouting.html?compare=157105%2C186472&metric=shots&basis=per_appearance",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1100,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector(".icp-status")?.textContent.includes("254 jugadores")');
 assert.equal(await evaluate('document.querySelector("#icp-basis").value'),"per_appearance");
 assert.match(await evaluate('document.querySelector(".icp-basis-note").textContent'),/no equivale a una tasa por 90/);
 const goals=await evaluate('[...document.querySelector(".icp-comparison tbody tr").cells].map((cell,i)=>i?cell.textContent:cell.firstChild.textContent)');
 assert.deepEqual(goals,["Goles / PJ","0,50 por PJ · 4 / 8 PJ","0,88 por PJ · 7 / 8 PJ"]);
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'),["3,63 por PJ · 29 / 8 PJ","3,75 por PJ · 30 / 8 PJ"]);
 const widths=await evaluate('[...document.querySelectorAll(".icp-bar-fill")].map(node=>parseFloat(node.style.width))');
 assert.ok(Math.abs(widths[0]-100*29/30)<0.001);assert.equal(widths[1],100);
 assert.match(await evaluate('document.querySelector(".icp-reading-meta").textContent'),/^Por partido jugado/);
 assert.match(await evaluate('document.querySelector(".icp-reading-facts").textContent'),/3,63 por PJ · 29 \/ 8 PJ/);
 const caseHref=await evaluate('document.querySelector(".icp-reading-evidence a").href');
 assert.equal(new URL(caseHref).searchParams.get("basis"),"per_appearance");
 await send("Page.navigate",{url:caseHref});
 await wait('document.querySelector("#studyBackComparison")?.href.includes("basis=per_appearance")');
 const returnHref=await evaluate('document.querySelector("#studyBackComparison").href');
 await send("Page.navigate",{url:returnHref});
 await wait('document.querySelector("#icp-basis")?.value==="per_appearance"&&document.querySelectorAll(".icp-chip").length===2');
 assert.equal(await evaluate('document.querySelector("#icp-metric").value'),"shots");
 await evaluate('document.querySelector(".icp-refresh").click()');
 await wait('!document.querySelector(".icp-refresh").disabled');
 assert.equal(await evaluate('new URL(location.href).searchParams.get("basis")'),"per_appearance");
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'),["3,63 por PJ · 29 / 8 PJ","3,75 por PJ · 30 / 8 PJ"]);
 for(const width of [820,390]){
  await send("Emulation.setDeviceMetricsOverride",{width,height:1100,deviceScaleFactor:1,mobile:false});
  assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
  assert.ok(await evaluate('[...document.querySelectorAll(".icp-reading-card")].every(node=>node.scrollWidth<=node.clientWidth+1)'));
 }
 await evaluate(select("basis","total"));
 assert.equal(await evaluate('new URL(location.href).searchParams.has("basis")'),false);
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'),["29 · 8 PJ","30 · 8 PJ"]);
},setup));

for(const origin of ["scouting","directorio-jugadores"]){
 test("Por PJ: Elegir otro partido conserva la comparación desde "+origin,{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage(origin+".html?compare=157105%2C186472&metric=shots",async({send,evaluate,wait})=>{
  await send("Emulation.setDeviceMetricsOverride",{width:origin==="scouting"?1440:390,height:1100,deviceScaleFactor:1,mobile:false});
  await wait('document.querySelectorAll(".icp-chip").length===2&&document.querySelector("#icp-metric")?.value==="shots"');
  await evaluate(select("basis","per_appearance"));
  await evaluate(select("club",String(snapshot.players.find(player=>player.isl_player_id==="157105").club_id)));
  const outbound=new URL(await evaluate('document.querySelector("[data-current-comparison-study]").href'));
  assert.ok(outbound.pathname.endsWith("/estudio-partido.html"));
  assert.equal(outbound.searchParams.get("studyTeam"),"FC Goa","El club elegido viaja al calendario sin inferirse de la comparación");
  const expected={compare:"157105,186472",metric:"shots",basis:"per_appearance",from:origin};
  for(const [key,value] of Object.entries(expected))assert.equal(outbound.searchParams.get(key),value,key);
  await evaluate('document.querySelector("[data-current-comparison-study]").click()');
  await wait('location.pathname.endsWith("/estudio-partido.html")&&'+calendarReady);
  assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"FC Goa");
  assert.equal(await evaluate('document.querySelector("#studyContent").hidden'),true,"El enlace genérico espera una elección de partido");
  assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'),true);
  assert.equal(await evaluate('[...document.querySelector("#studyMatchSelect").options].some(o=>o.value==="194658")'),false);
  await evaluate('document.querySelector("#studyClubSelect").value="";document.querySelector("#studyClubSelect").dispatchEvent(new Event("change"))');
  const allClubs=new URL(await evaluate('location.href'));
  assert.equal(allClubs.searchParams.has("match"),false);
  for(const [key,value] of Object.entries(expected))assert.equal(allClubs.searchParams.get(key),value,key+" tras cambiar el club");
  for(const matchId of ["194658","194669"]){
   await evaluate(`{const control=document.querySelector("#studyMatchSelect");control.value=${JSON.stringify(matchId)};control.dispatchEvent(new Event("change"));}`);
   await wait(`document.querySelector("#studyContent")?.dataset.matchId===${JSON.stringify(matchId)}&&!document.querySelector("#studyPrint").disabled`);
   const current=new URL(await evaluate('location.href'));
   assert.equal(current.searchParams.get("match"),matchId);
   for(const [key,value] of Object.entries(expected))assert.equal(current.searchParams.get(key),value,key+" tras cambiar el partido");
   const back=new URL(await evaluate('document.querySelector("#studyBackComparison").href'));
   assert.ok(back.pathname.endsWith("/"+origin+".html"));
   assert.equal(back.hash,"#islCurrentPlayers");
   for(const key of ["compare","metric","basis"])assert.equal(back.searchParams.get(key),expected[key],key+" en el retorno");
   assert.equal(back.searchParams.has("match"),false);
  }
  await evaluate('document.querySelector("#studyBackComparison").click()');
  await wait(`location.pathname.endsWith("/${origin}.html")&&document.querySelectorAll(".icp-chip").length===2&&document.querySelector("#icp-basis")?.value==="per_appearance"`);
  assert.equal(await evaluate('document.querySelector("#icp-metric").value'),"shots");
  assert.deepEqual(await evaluate('[...document.querySelector(".icp-reading-facts").children].map(node=>node.dataset.playerId)'),["157105","186472"]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'),["3,63 por PJ · 29 / 8 PJ","3,75 por PJ · 30 / 8 PJ"]);
 },setup));
}

test("Porteros por PJ: ordenación cambia con la exposición y N/D sigue sin convertirse en cero",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("directorio-jugadores.html?compare=55664%2C176157%2C19153&metric=saves",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:1100,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector(".icp-scatter-status")?.textContent.includes("13 de 19")');
 assert.equal(await evaluate('document.querySelector(".icp-list tr[data-player-id]").dataset.playerId'),"176157");
 await evaluate(select("basis","per_appearance"));
 assert.equal(await evaluate('document.querySelector(".icp-list tr[data-player-id]").dataset.playerId'),"35200");
 assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'),["3,67 por PJ · 33 / 9 PJ","4,88 por PJ · 39 / 8 PJ","3,00 por PJ · 18 / 6 PJ"]);
 assert.match(await evaluate('document.querySelector(".icp-basis-note").textContent'),/no es un porcentaje de paradas/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),3);
 assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/13 de 19/);
 await evaluate(select("metric","clean_sheets"));
 const row=await evaluate('[...document.querySelectorAll(".icp-comparison tbody tr")][1].textContent');
 assert.match(row,/0,44 por PJ · 4 \/ 9 PJ/);assert.match(row,/0,13 por PJ · 1 \/ 8 PJ/);assert.match(row,/N\/D$/);
 assert.equal(await evaluate('document.querySelectorAll(".icp-bar-track").length'),2);
 await evaluate('document.querySelector("#icp-query").value="19153";document.querySelector("#icp-query").dispatchEvent(new Event("input"))');
 assert.deepEqual(await evaluate('[...document.querySelector(".icp-list tr[data-player-id]").cells].slice(2,4).map(cell=>cell.textContent)'),["N/D","N/D"]);
 await evaluate('document.querySelector(".icp-all-mode").click()');
 assert.equal(await evaluate('document.querySelector("#icp-basis").value'),"per_appearance");
 assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),3);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
 // Capture the visible controls at the real mobile viewport; no tall clipped union.
 await evaluate('document.querySelector(".icp-controls").scrollIntoView({block:"start"})');
 const out=process.env.FA360_DEMO_EVIDENCE||path.join(__dirname,"../warehouse-qa");
 await fs.mkdir(out,{recursive:true});
 await fs.writeFile(path.join(out,"isl-per-appearance-mobile.png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false})).data,"base64"));
},setup));
