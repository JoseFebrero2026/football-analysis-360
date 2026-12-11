/* Navigation fixtures only: real pages, real study catalog, real shot/grid files.
 * Synthetic daily balances/calendar exercise selection, source failure and
 * recovery. They are never published or used as advanced match evidence. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {studyFixtureSetup}=require("./fixtures/match-study-fixtures.cjs");
const options={skip:!chrome&&"Requiere Chromium",timeout:120000};
function setup({holdCatalog=false}={}){
 return studyFixtureSetup({holdCatalog,failSchedule:true});
}
const panelReady=id=>'document.getElementById('+JSON.stringify(id)+')?.dataset.state==="ready"';
const studyReady=id=>'location.pathname.endsWith("/estudio-partido.html") && document.querySelector("#studyContent")?.dataset.matchId==='+JSON.stringify(id)+' && document.querySelector("#studyPrint")?.disabled===false';
const calendarReady='["ready","partial","unavailable"].includes(document.querySelector("#studyCalendarStatus")?.dataset.state) && !document.querySelector("#studyMatchSelect").disabled';
async function choose(evaluate,id,value){
 await evaluate('(()=>{const selector=document.getElementById('+JSON.stringify(id)+');selector.value='+JSON.stringify(value)+';selector.dispatchEvent(new Event("change",{bubbles:true}));})()');
}
async function click(evaluate,selector){await evaluate('void document.querySelector('+JSON.stringify(selector)+').click()')}
async function assertFocusedPlayers(evaluate,teamName){
 const selected=await evaluate('["studyComparePlayerA","studyComparePlayerB"].map(id=>document.getElementById(id).selectedOptions[0].textContent)');
 assert.equal(selected.length,2);
 for(const label of selected)assert.ok(label.endsWith(" · "+teamName),"Mapa inicial de otro club: "+label);
 assert.equal(await evaluate('document.querySelectorAll("#studyPlayerMaps svg").length'),2);
}

test("Acceso por club: Piloto restaura Kerala con fuente semanal caída y regresa al mismo equipo",options,async()=>withPage("piloto-isl.html?team=Kerala%20Blasters%20FC#actual",async({evaluate,wait,send})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector("#currentClub")?.disabled===false && document.querySelector("#currentClub").value==="Kerala Blasters FC"');
 await wait(panelReady("pilotTeamStudies"));
 assert.ok(await evaluate('window.__teamStudyQA.blockedWeekly>0'),"La prueba debe ejercer la recuperación desde el diario");
 assert.equal(await evaluate('document.querySelector("#visualCurrentClub").value'),"Kerala Blasters FC");
 assert.deepEqual(await evaluate('[...document.querySelectorAll("#pilotTeamStudies [data-study-match]")].map(e=>e.dataset.studyMatch)'),["194669"]);
 assert.match(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/Partido completo · ambos equipos/);
 const href=new URL(await evaluate('document.querySelector("#pilotTeamStudies .tsa-open").href'));
 assert.equal(href.searchParams.get("match"),"194669");assert.equal(href.searchParams.get("studyTeam"),"Kerala Blasters FC");assert.equal(href.searchParams.get("studyFrom"),"piloto-isl");
 const allMatches=new URL(await evaluate('document.querySelector("#pilotTeamStudies .tsa-all-matches").href'));
 assert.equal(allMatches.searchParams.get("studyTeam"),"Kerala Blasters FC");assert.equal(allMatches.searchParams.get("studyFrom"),"piloto-isl");assert.equal(allMatches.searchParams.has("match"),false);
 await click(evaluate,"#pilotTeamStudies .tsa-open");await wait(studyReady("194669"));
 await wait(calendarReady);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"Kerala Blasters FC");
 assert.equal(await evaluate('[...document.querySelector("#studyMatchSelect").options].some(o=>o.value==="194658")'),false);
 assert.equal(await evaluate('document.querySelector("#studyTeam").value'),"t_2DvCDD");
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),12);
 assert.equal(await evaluate('document.querySelectorAll("#studyShotMap [data-event-id]").length'),12);
 await assertFocusedPlayers(evaluate,"Kerala Blasters FC");
 assert.ok(await evaluate('[...document.querySelectorAll("#studyHalfComparison h3")].every(h=>h.textContent.startsWith("Kerala Blasters FC"))'));
 assert.equal(await evaluate('document.querySelectorAll("#studyHalfComparison h3").length'),2);
 assert.doesNotMatch(await evaluate('document.querySelector("#studyReviewCards").textContent'),/Nemil|Chiki/);
 assert.equal(await evaluate('document.querySelectorAll("[data-review-comparison=nemil-chiki]").length'),0);
 assert.equal(await evaluate('getComputedStyle(document.querySelector("#studyBackComparison")).display'),"none");
 assert.equal(await evaluate('document.querySelector("#studyBackTeam").hidden'),false);
 assert.match(await evaluate('document.querySelector("#studyTeamContext").textContent'),/Análisis de Kerala Blasters FC/);
 const back=new URL(await evaluate('document.querySelector("#studyBackTeam").href'));
 assert.equal(back.pathname,"/piloto-isl.html");assert.equal(back.searchParams.get("team"),"Kerala Blasters FC");assert.equal(back.hash,"#actual");
 await click(evaluate,"#studyBackTeam");
 await wait('location.pathname.endsWith("/piloto-isl.html") && document.querySelector("#currentClub")?.value==="Kerala Blasters FC" && document.querySelector("#currentClub")?.disabled===false');
 await wait(panelReady("pilotTeamStudies"));
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies [data-study-match]").dataset.studyMatch'),"194669");
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));

test("Acceso por club: Rival Odisha conserva origen, datos propios y N/D; otro club o temporada retira enlaces",options,async()=>withPage("demo-csu5.html?team=Odisha%20FC#rival",async({evaluate,wait,send})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelector("#team")?.disabled===false && document.querySelector("#team").value==="Odisha FC" && document.querySelector("#team").dataset.season==="2026/27"');
 await wait(panelReady("rivalTeamStudies"));
 assert.deepEqual(await evaluate('[...document.querySelectorAll("#rivalTeamStudies [data-study-match]")].map(e=>e.dataset.studyMatch)'),["194658"]);
 assert.match(await evaluate('document.querySelector("#rivalTeamStudies").textContent'),/Partido completo · ambos equipos/);
 assert.deepEqual(await evaluate('[...document.querySelectorAll("#rivalTeamStudies .tsa-counts dd")].map(e=>e.textContent)'),["45","30","1382"]);
 assert.match(await evaluate('document.querySelector("#rivalTeamStudies .tsa-capabilities").textContent'),/42\/45/);

 // The screenshot contains the real study panel. Only surrounding navigation
 // uses the synthetic results fixture; metadata prevents presenting it as live QA.
 await evaluate('document.querySelector("#rivalTeamStudies").scrollIntoView({behavior:"instant",block:"start"})');
 const clip=await evaluate('(()=>{const r=document.querySelector("#rivalTeamStudies").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');
 const out=path.resolve(__dirname,"../warehouse-qa");await fs.mkdir(out,{recursive:true});
 const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip});
 await fs.writeFile(path.join(out,"team-studies-rival-fixture.png"),Buffer.from(shot.data,"base64"));
  await fs.writeFile(path.join(out,"team-studies-navigation-fixture.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,scope:"Browser acceptance with synthetic results; not a live-provider verification",navigationFixture:{source:"tests/fixtures/match-study-fixtures.cjs",scope:"13 clubs and 13 results, including the two real study identities. All other dates/scores are synthetic. Weekly source deliberately fails in this navigation case."},studyEvidence:{catalog:"data/verified/isl-match-study-catalog.json",spatial:"data/verified/isl-current-spatial-evidence-2026-12-07.json",grids:"data/verified/isl-player-action-heatmaps-194658.json",modified:false},screenshot:"team-studies-rival-fixture.png",screenshotContent:"Real Odisha contextual study card, cropped to panel; contains no synthetic result balance"},null,2));

 await click(evaluate,"#rivalTeamStudies .tsa-open");await wait(studyReady("194658"));
 await wait(calendarReady);
 assert.equal(await evaluate('document.querySelector("#studyClubSelect").value'),"Odisha FC");
 assert.equal(await evaluate('document.querySelector("#studyTeam").value'),"t_31fJv8");
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),16);
 await assertFocusedPlayers(evaluate,"Odisha FC");
 assert.equal(await evaluate('document.querySelector("#studyPeriod").disabled'),true);
 assert.match(await evaluate('document.querySelector("#studyHalfComparison").textContent'),/N\/D/);
 assert.equal(await evaluate('[...document.querySelector("#studyMatchSelect").options].some(o=>o.value==="194669")'),false,"Odisha no ofrece Goa–Kerala como partido propio");
 await choose(evaluate,"studyMatchSelect","fixture:qa-goa-result-01");
 await wait('document.querySelector("#studyFixtureContent")?.hidden===false');
 assert.equal(await evaluate('document.querySelector("#studyContent").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'),true);
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),0);
 assert.equal(await evaluate('document.querySelectorAll("[data-review-comparison=nemil-chiki]").length'),0);
 assert.equal(await evaluate('document.querySelectorAll("[data-review-window],[data-video-event]").length'),0);
 assert.match(await evaluate('document.querySelector("#studyFixtureContent").textContent'),/Odisha FC/);
 const back=new URL(await evaluate('document.querySelector("#studyBackTeam").href'));
 assert.equal(back.pathname,"/demo-csu5.html");assert.equal(back.searchParams.get("team"),"Odisha FC");assert.equal(back.hash,"#rival");
 await click(evaluate,"#studyBackTeam");
 await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value==="Odisha FC" && document.querySelector("#team")?.disabled===false');
 await wait(panelReady("rivalTeamStudies"));
 await choose(evaluate,"team","Bengaluru FC");
 await wait('document.querySelector("#rivalTeamStudies").dataset.state==="unavailable"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
 assert.match(await evaluate('document.querySelector("#rivalTeamStudies").textContent'),/remates localizados.*Bengaluru/);
 const allBengaluru=new URL(await evaluate('document.querySelector("#rivalTeamStudies .tsa-all-matches").href'));
 assert.equal(allBengaluru.searchParams.get("studyTeam"),"Bengaluru FC");assert.equal(allBengaluru.searchParams.get("studyFrom"),"rival");assert.equal(allBengaluru.searchParams.has("match"),false);
 await choose(evaluate,"team","Odisha FC");await wait(panelReady("rivalTeamStudies"));
 await evaluate('document.querySelector("#team").dataset.season="2021/22"');
 await wait('document.querySelector("#rivalTeamStudies").dataset.state==="not-supported"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
 assert.equal(await evaluate('document.querySelector("#rivalTeamStudies .tsa-all-matches").hidden'),true);
 await evaluate('document.querySelector("#team").dataset.season="2026/27"');await wait(panelReady("rivalTeamStudies"));
 await choose(evaluate,"competition","ESP_1_la-liga");
 await wait('document.querySelector("#rivalTeamStudies").dataset.state==="not-supported"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
},setup()));

test("Acceso por club: una respuesta tardía usa la selección actual; un fallo de catálogo limpia y permite reintentar",options,async()=>withPage("piloto-isl.html#actual",async({evaluate,wait})=>{
 await wait('document.querySelector("#currentClub")?.disabled===false && typeof window.__teamStudyQA.releaseCatalog==="function"');
 await choose(evaluate,"currentClub","FC GOA");
 await choose(evaluate,"currentClub","Bengaluru FC");
 assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),0);
 await evaluate('window.__teamStudyQA.releaseCatalog()');
 await wait('window.__teamStudyQA.catalogResponseFinished===true && document.querySelector("#pilotTeamStudies").dataset.state==="unavailable"');
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies").dataset.team'),"Bengaluru FC");
 assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),0);
 assert.doesNotMatch(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/FC Goa|194669/);
 await choose(evaluate,"currentClub","FC GOA");await wait(panelReady("pilotTeamStudies"));
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies [data-study-match]").dataset.studyMatch'),"194669");
 await wait('document.querySelector("#islCurrentResults .icr-refresh")?.disabled===false');
 await evaluate('(async()=>{const source=[...document.scripts].find(script=>script.src.includes("team-study-access-view.js")).src;const module=await import(source);window.__teamAccessMounted=module.mountTeamStudyAccess(document.querySelector("#pilotTeamStudies"));})()');
 await evaluate('window.__teamStudyQA.failCatalog=true;void window.__teamAccessMounted.refresh()');
 assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),0);
 await wait('document.querySelector("#pilotTeamStudies").dataset.state==="error"');
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies .tsa-retry").hidden'),false);
 assert.match(await evaluate('document.querySelector("#islCurrentResults .icr-balance").textContent'),/FC Goa/);
 assert.equal(await evaluate('document.querySelectorAll("#islCurrentResults .icr-matches tbody tr").length'),8);
 await evaluate('window.__teamStudyQA.failCatalog=false');
 await click(evaluate,"#pilotTeamStudies .tsa-retry");await wait(panelReady("pilotTeamStudies"));
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies [data-study-match]").dataset.studyMatch'),"194669");
 assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),1);
},setup({holdCatalog:true})));

test("Acceso por club: parámetros team duplicados o desconocidos mantienen Piloto sin equipo ni estudio por defecto",options,async()=>{
 for(const query of ["team=FC%20GOA&team=Kerala%20Blasters%20FC","team=Club%20desconocido"]){
  await withPage("piloto-isl.html?"+query+"#actual",async({evaluate,wait})=>{
   await wait('document.querySelector("#currentClub")?.disabled===false && document.querySelector("#pilotTeamStudies")?.getAttribute("aria-busy")==="false"');
   assert.equal(await evaluate('document.querySelector("#currentClub").value'),"");
   assert.equal(await evaluate('document.querySelector("#visualCurrentClub").value'),"");
   assert.equal(await evaluate('document.querySelector("#pilotTeamStudies").dataset.state'),"select-team");
   assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),0);
   assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies [data-study-match]").length'),0);
    assert.equal(await evaluate('document.querySelector("#pilotTeamStudies .tsa-all-matches").hidden'),true);
   assert.match(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/Selecciona un equipo/);
   assert.doesNotMatch(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/FC Goa|194669/);
  },setup());
 }
});
