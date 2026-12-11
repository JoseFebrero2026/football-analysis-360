/* Real study pages and advanced evidence; synthetic calendar/results fixture.
 * These cases verify navigation and missing-data behavior, not a live schedule.
 */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {CLUBS,studyNavigationFixture,studyFixtureSetup}=require("./fixtures/match-study-fixtures.cjs");
const options={skip:!chrome&&"Requiere Chromium",timeout:90000};
const calendarReady='["ready","partial","unavailable"].includes(document.querySelector("#studyCalendarStatus")?.dataset.state) && !document.querySelector("#studyClubSelect").disabled && !document.querySelector("#studyMatchSelect").disabled';
const advancedReady=id=>'document.querySelector("#studyContent")?.dataset.matchId==='+JSON.stringify(id)+' && !document.querySelector("#studyContent").hidden && !document.querySelector("#studyPrint").disabled';
const fixtureReady=key=>'document.querySelector("#studyMatchSelect")?.value==='+JSON.stringify(key)+' && document.querySelector("#studyFixtureContent")?.hidden===false';
const choose=(evaluate,id,value)=>evaluate('(()=>{const select=document.getElementById('+JSON.stringify(id)+');select.value='+JSON.stringify(value)+';select.dispatchEvent(new Event("change",{bubbles:true}));})()');
const matchValues=evaluate=>evaluate('[...document.querySelector("#studyMatchSelect").options].filter(option=>option.value).map(option=>option.value)');
async function assertNoAdvanced(evaluate){
 assert.equal(await evaluate('document.querySelector("#studyContent").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'),true);
 assert.equal(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id],#studyEventList button,#studyPlayerMaps svg,dialog.study-review-dialog,[data-review-window],[data-video-event]").length'),0);
}

test("Calendario del estudio: todos los clubes, 24 partidos Goa, resultado/programado y recarga a 390px",options,async()=>withPage("estudio-partido.html",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:1000,deviceScaleFactor:1,mobile:false});
 await wait(calendarReady);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#studyFixtureContent").hidden'),true);
 await assertNoAdvanced(evaluate);
 const clubs=await evaluate('[...document.querySelector("#studyClubSelect").options].filter(option=>option.value).map(option=>option.value)');
 assert.deepEqual(new Set(clubs),new Set(CLUBS));
 const all=await matchValues(evaluate);
 assert.equal(all.length,25);assert.equal(new Set(all).size,25);
 assert.ok(all.includes("194669")&&all.includes("194658"));
 assert.ok(!all.includes("fixture:qa-goa-kerala")&&!all.includes("fixture:qa-mohun-odisha"),"Un estudio enlazado no duplica el mismo partido del calendario");

 await choose(evaluate,"studyClubSelect","FC Goa");
 const goa=await matchValues(evaluate);
 assert.equal(goa.length,24,"Se muestran todos los partidos del equipo, no solo los ocho resultados recientes");
 assert.ok(goa.includes("194669")&&!goa.includes("194658"));
 assert.equal(await evaluate('[...document.querySelector("#studyMatchSelect").options].filter(option=>option.value).every(option=>option.textContent.includes("FC Goa"))'),true);
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"");
 assert.equal(await evaluate('new URL(location.href).searchParams.get("studyTeam")'),"FC Goa");
 assert.equal(await evaluate('new URL(location.href).searchParams.has("match")'),false);
 await assertNoAdvanced(evaluate);

 await choose(evaluate,"studyMatchSelect","194669");await wait(advancedReady("194669"));
 await wait('document.querySelector("#studyVideoReferences").dataset.status==="transcript-references-only"');
 assert.ok(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id]").length>0'));
 await choose(evaluate,"studyMatchSelect","fixture:qa-goa-result-01");await wait(fixtureReady("fixture:qa-goa-result-01"));
 await assertNoAdvanced(evaluate);
 const result=await evaluate('document.querySelector("#studyFixtureContent").textContent');
 assert.match(result,/FC Goa/);assert.match(result,/Odisha FC/);assert.match(result,/0\s*[–−-]\s*1/);
 assert.match(result,/N\/D|sin (?:estudio|datos|evidencia)/i);
 assert.doesNotMatch(result,/Nemil|Chiki|Vallejo/);

 await choose(evaluate,"studyMatchSelect","fixture:qa-goa-scheduled-01");await wait(fixtureReady("fixture:qa-goa-scheduled-01"));
 const scheduled=await evaluate('document.querySelector("#studyFixtureContent").textContent');
 assert.match(scheduled,/FC Goa/);assert.match(scheduled,/Kerala Blasters FC/);
 assert.match(scheduled,/programad|pendiente|previsto|calendario/i);
 assert.doesNotMatch(scheduled,/0\s*[–−-]\s*0|2\s*[–−-]\s*3/);
 await assertNoAdvanced(evaluate);
 await send("Page.reload",{ignoreCache:true});
 await wait(calendarReady);await wait(fixtureReady("fixture:qa-goa-scheduled-01"));
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"FC Goa");
 assert.equal((await matchValues(evaluate)).length,24);
 await assertNoAdvanced(evaluate);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),"La página cabe en 390px");
 assert.ok(await evaluate('document.querySelector("#studyFixtureContent").scrollWidth<=document.querySelector("#studyFixtureContent").clientWidth+1'));
 await evaluate('document.fonts.ready');
 await evaluate('document.querySelector(".study-selector").scrollIntoView({block:"start",behavior:"instant"})');
 const out=path.join(__dirname,"../warehouse-qa");await fs.mkdir(out,{recursive:true});
 await fs.writeFile(path.join(out,"team-match-selector-mobile.png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false})).data,"base64"));
 await fs.writeFile(path.join(out,"team-match-selector-metadata.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,scope:"Synthetic navigation/calendar acceptance, not live sporting evidence",fixture:"tests/fixtures/match-study-fixtures.cjs",clubs:13,calendarFixtures:25,goaFixtures:24,goaResults:12,goaScheduled:12,realAdvancedStudies:["194669","194658"],screenshot:"team-match-selector-mobile.png",screenshotContent:"Synthetic Goa future fixture and club selector at 390px; no real fixture verification"},null,2));
 await evaluate('const reviewURL=new URL(location.href);reviewURL.searchParams.set("review","old-reference");history.replaceState(null,"",reviewURL)');
 await choose(evaluate,"studyClubSelect","Bengaluru FC");
 assert.equal((await matchValues(evaluate)).length,2);
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#studyFixtureContent").hidden'),true);
 assert.equal(await evaluate('new URL(location.href).searchParams.has("match")||new URL(location.href).searchParams.has("review")'),false);
 await assertNoAdvanced(evaluate);
},studyFixtureSetup()));

test("Calendario del estudio: un partido ajeno al club no abre y la selección válida conserva ambos retornos",options,async()=>withPage("estudio-partido.html?studyTeam=Odisha%20FC&studyFrom=rival&match=194669&review=old-reference&compare=157105%2C186472&metric=shots&basis=per_appearance&from=directorio-jugadores",async({evaluate,wait})=>{
 await wait(calendarReady);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"Odisha FC");
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#studyFixtureContent").hidden'),true);
 await assertNoAdvanced(evaluate);
 const choices=await matchValues(evaluate);assert.ok(choices.includes("194658")&&!choices.includes("194669"));
 await choose(evaluate,"studyMatchSelect","194658");await wait(advancedReady("194658"));
 const current=new URL(await evaluate('location.href'));
 for(const [key,value] of Object.entries({match:"194658",studyTeam:"Odisha FC",studyFrom:"rival",compare:"157105,186472",metric:"shots",basis:"per_appearance",from:"directorio-jugadores"}))assert.equal(current.searchParams.get(key),value,key);
 assert.equal(current.searchParams.has("review"),false);
 const teamBack=new URL(await evaluate('document.querySelector("#studyBackTeam").href'));
 assert.ok(teamBack.pathname.endsWith("/demo-csu5.html"));assert.equal(teamBack.searchParams.get("team"),"Odisha FC");assert.equal(teamBack.hash,"#rival");
 const compareBack=new URL(await evaluate('document.querySelector("#studyBackComparison").href'));
 assert.ok(compareBack.pathname.endsWith("/directorio-jugadores.html"));assert.equal(compareBack.hash,"#islCurrentPlayers");
 assert.equal(compareBack.searchParams.get("compare"),"157105,186472");assert.equal(compareBack.searchParams.get("metric"),"shots");assert.equal(compareBack.searchParams.get("basis"),"per_appearance");
 assert.equal(compareBack.searchParams.has("match"),false);
},studyFixtureSetup()));

test("Calendario del estudio: red caída mantiene los estudios y recupera todos los partidos al reintentar",options,async()=>withPage("estudio-partido.html?studyTeam=FC%20Goa&studyFrom=piloto-isl",async({evaluate,wait})=>{
 await wait(calendarReady);
 assert.deepEqual(await matchValues(evaluate),["194669"]);
 assert.notEqual(await evaluate('document.querySelector("#studyCalendarStatus").dataset.state'),"ready");
 assert.match(await evaluate('document.querySelector("#studyCalendarStatus").textContent'),/N\/D|incompleto|no (?:se|disponible)|sin (?:calendario|resultados)/i);
 assert.equal(await evaluate('document.querySelector("#studyCalendarRetry").hidden'),false);
 await choose(evaluate,"studyClubSelect","");
 assert.deepEqual(new Set(await matchValues(evaluate)),new Set(["194669","194658"]));
 await choose(evaluate,"studyClubSelect","FC Goa");
 await choose(evaluate,"studyMatchSelect","194669");await wait(advancedReady("194669"));
 await evaluate('window.__studyFixtureQA.failResults=false;window.__studyFixtureQA.failStatus=false;window.__studyFixtureQA.failSchedule=false;document.querySelector("#studyCalendarRetry").click()');
 await wait('document.querySelector("#studyCalendarStatus").dataset.state==="ready" && !document.querySelector("#studyMatchSelect").disabled');
 assert.equal((await matchValues(evaluate)).length,24);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"FC Goa");
 await wait(advancedReady("194669"));
},studyFixtureSetup({failResults:true,failStatus:true,failSchedule:true})));

test("Calendario del estudio: Rival abre todos los partidos de un club sin estudio avanzado y vuelve al mismo equipo",options,async()=>withPage("demo-csu5.html?team=Bengaluru%20FC#rival",async({evaluate,wait})=>{
 await wait('document.querySelector("#team")?.value==="Bengaluru FC" && !document.querySelector("#team").disabled && document.querySelector("#rivalTeamStudies")?.dataset.state==="unavailable"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
 assert.equal(await evaluate('document.querySelector("#rivalTeamStudies .tsa-all-matches").hidden'),false);
 await evaluate('document.querySelector("#rivalTeamStudies .tsa-all-matches").click()');
 await wait('location.pathname.endsWith("/estudio-partido.html") && '+calendarReady);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"Bengaluru FC");
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"");
 assert.equal((await matchValues(evaluate)).length,2);
 await assertNoAdvanced(evaluate);
 const game=studyNavigationFixture().daily.matches.find(match=>match.home==="Bengaluru FC"||match.away==="Bengaluru FC");
 await choose(evaluate,"studyMatchSelect","fixture:"+game.id);await wait(fixtureReady("fixture:"+game.id));
 await assertNoAdvanced(evaluate);
 assert.match(await evaluate('document.querySelector("#studyFixtureContent").textContent'),/Bengaluru FC/);
 const back=new URL(await evaluate('document.querySelector("#studyBackTeam").href'));
 assert.ok(back.pathname.endsWith("/demo-csu5.html"));assert.equal(back.searchParams.get("team"),"Bengaluru FC");assert.equal(back.hash,"#rival");
 await evaluate('document.querySelector("#studyBackTeam").click()');
 await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value==="Bengaluru FC" && !document.querySelector("#team").disabled');
},studyFixtureSetup()));

test("Calendario del estudio: un mapa inicial pendiente no bloquea la lista ni contamina el resultado elegido después",options,async()=>withPage("estudio-partido.html?match=194669",async({evaluate,wait})=>{
 await wait('window.__heldStudyRequests.length>0');
 await wait(calendarReady);
 assert.equal((await matchValues(evaluate)).length,25);
 assert.equal(await evaluate('window.__lateStudyReads'),0,"El calendario se habilita antes de liberar las rejillas");
 assert.equal(await evaluate('document.querySelector("#studyContent").hidden'),true);
 await choose(evaluate,"studyMatchSelect","fixture:qa-goa-result-01");
 await wait(fixtureReady("fixture:qa-goa-result-01"));
 await assertNoAdvanced(evaluate);
 await evaluate('Promise.all(window.__heldStudyRequests.map(release=>release()))');
 await wait('window.__lateStudyReads===window.__heldStudyRequests.length');
 await assertNoAdvanced(evaluate);
 assert.equal(await evaluate('document.querySelector("#studyFixtureContent").hidden'),false);
 assert.equal(await evaluate('document.querySelector("#studyMatchSelect").value'),"fixture:qa-goa-result-01");
 assert.equal(await evaluate('new URL(location.href).searchParams.get("match")'),"fixture:qa-goa-result-01");
 assert.match(await evaluate('document.querySelector("#studyMatchLabel").textContent'),/Odisha FC/);
 assert.doesNotMatch(await evaluate('document.querySelector("#studyMatchLabel").textContent'),/Kerala/);
},studyFixtureSetup()+`\nconst beforeHeldStudy=window.fetch.bind(window);
window.__heldStudyRequests=[];window.__lateStudyReads=0;
window.fetch=(input,init)=>String(input).includes("isl-player-action-heatmaps-194669.json")
 ? new Promise((resolve,reject)=>window.__heldStudyRequests.push(()=>beforeHeldStudy(input).then(response=>{
   const read=response.json.bind(response);
   response.json=async()=>{const data=await read();window.__lateStudyReads++;return data};
   resolve(response);
  },reject)))
 : beforeHeldStudy(input,init);`));
