/* Navigation fixtures only: real pages, real study catalog, real shot/grid files.
 * Synthetic daily balances exercise the existing selectors when weekly data is
 * unavailable. They are never published or used as match-study evidence. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,status}=require("./fixtures/isl-current-results.cjs");
const options={skip:!chrome&&"Requiere Chromium",timeout:120000};
const ORIGIN_MODULE="/fa360/team-study-access-view.js?v=20261210-player-map-coverage";
const otherClubs=["Kerala Blasters FC","Punjab FC","Inter Kashi","NorthEast United FC","Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC","Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"];

function navigationFixture(){
 const data=fixture();
 // Keep the fixture's FC Goa/Odisha IDs, match and reconciled balances unchanged.
 // Only the eleven unused selector labels are replaced with known current clubs.
 otherClubs.forEach((name,index)=>{data.teams[index+2].team=name});
 return data;
}
function setup({holdCatalog=false}={}){
 return `(()=>{
  const original=window.fetch.bind(window);
  window.__teamStudyQA={navigationFixture:true,holdCatalog:${JSON.stringify(holdCatalog)},failCatalog:false,catalogRequests:0,blockedWeekly:0,catalogResponseFinished:false,releaseCatalog:null};
  const daily=${JSON.stringify(navigationFixture())},dailyStatus=${JSON.stringify(status())};
  const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}}));
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href),qa=window.__teamStudyQA;
   if(url.origin==="https://raw.githubusercontent.com"&&url.pathname.startsWith("/JoseFebrero2026/football-analysis-360/data/weekly/")){
    if(url.pathname.endsWith("/current/isl-2026-27.json"))return json(daily);
    if(url.pathname.endsWith("/current/isl-2026-27-status.json"))return json(dailyStatus);
    if(url.pathname.endsWith("/live/index.json"))return json({competitions:[{id:"IND_1_super-league",status:"available"},{id:"ESP_1_la-liga",status:"available"}]});
    qa.blockedWeekly++;return Promise.resolve(new Response("Weekly source deliberately unavailable in navigation fixture",{status:503}));
   }
   if(url.origin===location.origin&&url.pathname.endsWith("/data/verified/isl-match-study-catalog.json")){
    qa.catalogRequests++;
    if(qa.failCatalog)return Promise.resolve(new Response("Catalog deliberately unavailable in navigation fixture",{status:503}));
    if(qa.holdCatalog)return new Promise((resolve,reject)=>{
     qa.releaseCatalog=()=>{qa.holdCatalog=false;return original(input,init).then(response=>{qa.catalogResponseFinished=true;resolve(response);return true},reject)};
    });
   }
   return original(input,init);
  };
 })();`;
}
const panelReady=id=>'document.getElementById('+JSON.stringify(id)+')?.dataset.state==="ready"';
const studyReady=id=>'location.pathname.endsWith("/estudio-partido.html") && document.querySelector("#studyContent")?.dataset.matchId==='+JSON.stringify(id)+' && document.querySelector("#studyPrint")?.disabled===false';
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
 await click(evaluate,"#pilotTeamStudies .tsa-open");await wait(studyReady("194669"));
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
 await fs.writeFile(path.join(out,"team-studies-navigation-fixture.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,scope:"Browser acceptance with a synthetic daily-results navigation fixture; not a live-provider verification",navigationFixture:{source:"tests/fixtures/isl-current-results.cjs",changes:"Eleven unused Club de prueba names replaced with current official club labels. FC Goa/Odisha fixture balances and IDs unchanged. Other weekly fetches return HTTP503."},studyEvidence:{catalog:"data/verified/isl-match-study-catalog.json",spatial:"data/verified/isl-current-spatial-evidence-2026-12-07.json",grids:"data/verified/isl-player-action-heatmaps-194658.json",modified:false},screenshot:"team-studies-rival-fixture.png",screenshotContent:"Real Odisha contextual study card, cropped to panel; contains no synthetic result balance"},null,2));

 await click(evaluate,"#rivalTeamStudies .tsa-open");await wait(studyReady("194658"));
 assert.equal(await evaluate('document.querySelector("#studyTeam").value'),"t_31fJv8");
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),16);
 await assertFocusedPlayers(evaluate,"Odisha FC");
 assert.equal(await evaluate('document.querySelector("#studyPeriod").disabled'),true);
 assert.match(await evaluate('document.querySelector("#studyHalfComparison").textContent'),/N\/D/);
 await choose(evaluate,"studyMatchSelect","194669");await wait(studyReady("194669"));
 assert.equal(await evaluate('document.querySelector("#studyTeam").value'),"");
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),30);
 assert.equal(await evaluate('document.querySelectorAll("[data-review-comparison=nemil-chiki]").length'),0);
 assert.equal(await evaluate('document.querySelectorAll("[data-review-window],[data-video-event]").length'),0);
 assert.match(await evaluate('document.querySelector("#studyTeamContext").textContent'),/no incluye a Odisha FC/);
 const back=new URL(await evaluate('document.querySelector("#studyBackTeam").href'));
 assert.equal(back.pathname,"/demo-csu5.html");assert.equal(back.searchParams.get("team"),"Odisha FC");assert.equal(back.hash,"#rival");
 await click(evaluate,"#studyBackTeam");
 await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value==="Odisha FC" && document.querySelector("#team")?.disabled===false');
 await wait(panelReady("rivalTeamStudies"));
 await choose(evaluate,"team","Bengaluru FC");
 await wait('document.querySelector("#rivalTeamStudies").dataset.state==="unavailable"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
 assert.match(await evaluate('document.querySelector("#rivalTeamStudies").textContent'),/remates localizados.*Bengaluru/);
 await choose(evaluate,"team","Odisha FC");await wait(panelReady("rivalTeamStudies"));
 await evaluate('document.querySelector("#team").dataset.season="2021/22"');
 await wait('document.querySelector("#rivalTeamStudies").dataset.state==="not-supported"');
 assert.equal(await evaluate('document.querySelectorAll("#rivalTeamStudies .tsa-open").length'),0);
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
 await evaluate('(async()=>{const module=await import('+JSON.stringify(ORIGIN_MODULE)+');window.__teamAccessMounted=module.mountTeamStudyAccess(document.querySelector("#pilotTeamStudies"));})()');
 await evaluate('window.__teamStudyQA.failCatalog=true;void window.__teamAccessMounted.refresh()');
 assert.equal(await evaluate('document.querySelectorAll("#pilotTeamStudies .tsa-open").length'),0);
 await wait('document.querySelector("#pilotTeamStudies").dataset.state==="error"');
 assert.equal(await evaluate('document.querySelector("#pilotTeamStudies .tsa-retry").hidden'),false);
 assert.match(await evaluate('document.querySelector("#islCurrentResults .icr-balance").textContent'),/FC Goa/);
 assert.equal(await evaluate('document.querySelectorAll("#islCurrentResults .icr-matches tbody tr").length'),1);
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
   assert.match(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/Selecciona un equipo/);
   assert.doesNotMatch(await evaluate('document.querySelector("#pilotTeamStudies").textContent'),/FC Goa|194669/);
  },setup());
 }
});
