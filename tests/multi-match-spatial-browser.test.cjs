/* Real, unchanged verified spatial evidence with a synthetic browser calendar.
 * Legacy cases pin a reviewed seven-match catalog; the published-catalog case
 * exercises all current files. Extra Punjab rows only test missing coverage.
 */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),syncFs=require("node:fs"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {mapCatalog,studyCatalog,PUNJAB_IDS,NO_MAP_KEY,PENDING_KEY,multiMatchSetup,expectedHeat}=require("./fixtures/multi-match-spatial.cjs");
const options={skip:!chrome&&"Requiere Chromium",timeout:90000};
const comparison={compare:"157105,186472",metric:"shots",basis:"per_appearance",from:"directorio-jugadores"};
const punjabRoute=extra=>"analisis-partidos.html?"+new URLSearchParams({league:"IND_1_super-league",season:"2026/27",team:"Punjab FC",mode:"single",matches:"194648",...extra});
const goaRoute="analisis-partidos.html?"+new URLSearchParams({league:"IND_1_super-league",season:"2026/27",team:"FC Goa",mode:"single",matches:"194669"});
const settled='["ready","partial"].includes(document.querySelector("#analysisStatus")?.dataset.state)';
const ready=expected=>settled+" && "+Object.entries(expected).map(([key,value])=>'Number(document.querySelector("#analysisOutput")?.dataset['+JSON.stringify(key)+'])==='+value).join(" && ");
const choose=(evaluate,id,value)=>evaluate('(()=>{const node=document.getElementById('+JSON.stringify(id)+');node.value='+JSON.stringify(value)+';node.dispatchEvent(new Event("change",{bubbles:true}));})()');
const click=(evaluate,id)=>evaluate('document.getElementById('+JSON.stringify(id)+').click()');
const checked=evaluate=>evaluate('[...document.querySelectorAll("#analysisMatchList input:checked")].map(node=>node.value)');
const mark=(evaluate,key)=>evaluate('document.querySelector("#analysisMatchList input[data-match-key="+CSS.escape('+JSON.stringify(key)+')+"]").click()');
const frame=evaluate=>evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');

async function assertHeat(evaluate,expected,basis="total",holder="analysisHeat"){
 const actual=await evaluate('(()=>{const root=document.getElementById('+JSON.stringify(holder)+');return {svg:root.querySelector("svg")?.outerHTML||null,basis:root.querySelector("svg")?.dataset.basis,matches:root.querySelector("svg")?.dataset.matches,cells:[...root.querySelectorAll("[data-cell-index]")].map(node=>({index:Number(node.dataset.cellIndex),count:Number(node.dataset.count),value:Number(node.dataset.value)}))}})()');
 assert.ok(actual.svg,"El campograma contiene una rejilla real");
 assert.equal(actual.basis,basis);assert.equal(Number(actual.matches),expected.matches);
 assert.equal(new Set(actual.cells.map(cell=>cell.index)).size,actual.cells.length,"Cada celda se dibuja una vez");
 const counts=Array(192).fill(0),values=Array(192).fill(0);
 for(const cell of actual.cells){
  assert.ok(Number.isInteger(cell.index)&&cell.index>=0&&cell.index<192);
  assert.ok(Number.isFinite(cell.count)&&Number.isFinite(cell.value));
  counts[cell.index]=cell.count;values[cell.index]=cell.value;
 }
 assert.deepEqual(counts,expected.cells,"El SVG conserva todas las sumas originales por celda");
 assert.equal(counts.reduce((sum,value)=>sum+value,0),expected.actions);
 assert.deepEqual(values,expected.cells.map(value=>value/(basis==="per_match"?expected.matches:1)),"La tasa usa partidos con mapa, sin redondear las celdas");
 return actual.svg;
}

async function assertNoSpatial(evaluate,selectionCount=0){
 const actual=await evaluate('({...document.querySelector("#analysisOutput").dataset})');
 for(const [key,value] of Object.entries({selectionCount,heatMatches:0,heatActions:0,shotMatches:0,shotsFor:0,shotsAgainst:0}))assert.equal(Number(actual[key]),value,key);
 assert.equal(await evaluate('document.querySelectorAll("#analysisHeat svg,#analysisPlayerHeat svg,#analysisShotsFor svg,#analysisShotsAgainst svg").length'),0,"La selección sin evidencia no conserva ningún campo anterior");
 assert.equal(await evaluate('document.querySelector("#analysisPlayer").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#analysisDeepStudy").hidden'),true);
}

async function assertComparison(evaluate){
 const query=new URL(await evaluate("location.href")).searchParams;
 for(const [key,value] of Object.entries(comparison))assert.equal(query.get(key),value,key);
 return query;
}

async function saveEvidence(send,evaluate,name,details={}){
 const {sourceIds=PUNJAB_IDS,sourceMapCatalog=mapCatalog,sourceCatalog="tests/fixtures/isl-player-map-catalog-2026-12-10.json",...annotations}=details;
 await evaluate("document.fonts.ready");
 await evaluate('Number(document.querySelector("#analysisOutput").dataset.selectionCount)>0?document.querySelector("#analysisCoverage").scrollIntoView({block:"start",behavior:"instant"}):window.scrollTo({top:0,behavior:"instant"})');
 await frame(evaluate);
 const out=path.join(__dirname,"../warehouse-qa");await fs.mkdir(out,{recursive:true});
 await fs.writeFile(path.join(out,name+".png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false})).data,"base64"));
 const live=await evaluate('({route:location.pathname+location.search,viewport:{width:innerWidth,height:innerHeight},coverage:document.querySelector("#analysisCoverage").textContent,output:{...document.querySelector("#analysisOutput").dataset},status:document.querySelector("#analysisStatus").textContent})');
 await fs.writeFile(path.join(out,name+".metadata.json"),JSON.stringify({
  commit:process.env.GITHUB_SHA||null,
  scope:"Acceptance fixture: unchanged verified spatial documents; synthetic calendar, not a verification of current fixtures",
  fixture:"tests/fixtures/multi-match-spatial.cjs",syntheticRows:[NO_MAP_KEY,PENDING_KEY],
  realSpatialSources:sourceIds.map(id=>{const entry=sourceMapCatalog.matches.find(match=>match.id===id);return {matchId:id,path:entry.path,sha256:entry.sha256}}),
  sourceCatalog,
  screenshot:name+".png",...live,...annotations
 },null,2));
}

async function saveSeasonControls(send,evaluate,name){
 await evaluate('document.fonts.ready.then(()=>window.scrollTo({top:0,behavior:"instant"}))');
 await frame(evaluate);
 const out=path.join(__dirname,"../warehouse-qa");await fs.mkdir(out,{recursive:true});
 await fs.writeFile(path.join(out,name+".png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false})).data,"base64"));
 const live=await evaluate('({route:location.pathname+location.search,viewport:{width:innerWidth,height:innerHeight},competition:document.querySelector("#analysisCompetition")?.value||"IND_1_super-league",team:document.querySelector("#analysisTeam")?.value||document.querySelector("#club")?.value||"",season:document.querySelector("#analysisSeason").value,options:[...document.querySelector("#analysisSeason").options].map(option=>({value:option.value,label:option.textContent})),scopeNote:document.querySelector("#analysisScopeNote")?.textContent||document.querySelector("#coverage")?.textContent,status:document.querySelector("#analysisStatus")?.textContent||document.querySelector("#status")?.textContent})');
 await fs.writeFile(path.join(out,name+".metadata.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,screenshot:name+".png",scope:"Season and competition selector acceptance: current synthetic calendar with unchanged verified maps; historical data, if shown, come unchanged from the published StatsBomb summary; cup and continental scopes contain no imported evidence",...live},null,2));
}

test("Campogramas: un partido, varios y todos recalculan celdas; la media usa solo mapas disponibles",options,async()=>withPage(punjabRoute(comparison),async({send,evaluate,wait})=>{
 const one=expectedHeat(["194648"]),two=expectedHeat(PUNJAB_IDS);
 assert.equal(one.actions,692);assert.equal(two.actions,1412);
 await wait(ready({selectionCount:1,heatMatches:1,heatActions:692,shotMatches:0}));
 const firstSVG=await assertHeat(evaluate,one);
 assert.match(await evaluate('document.querySelector("#analysisShotsFor").textContent'),/N\/D/);
 assert.match(await evaluate('document.querySelector("#analysisShotsAgainst").textContent'),/N\/D/);
 assert.equal(await evaluate('document.querySelectorAll("#analysisShotsFor svg,#analysisShotsAgainst svg").length'),0,"Punjab no recibe ceros de remates por carecer de evidencia");
 await saveEvidence(send,evaluate,"multi-match-spatial-punjab-1",{sourceIds:["194648"],expected:{selectionCount:1,heatMatches:1,heatActions:692}});

 await choose(evaluate,"analysisMode","selected");await wait(ready({selectionCount:1,heatMatches:1,heatActions:692}));
 assert.deepEqual(await checked(evaluate),["194648"],"Un partido se conserva al pasar a selección múltiple");
 await mark(evaluate,"194672");await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 assert.deepEqual(new Set(await checked(evaluate)),new Set(PUNJAB_IDS));
 const combinedSVG=await assertHeat(evaluate,two);
 assert.notEqual(combinedSVG,firstSVG,"Cambian las celdas, no solo el encabezado del gráfico");
 await saveEvidence(send,evaluate,"multi-match-spatial-punjab-2",{expected:{selectionCount:2,heatMatches:2,heatActions:1412}});

 await choose(evaluate,"analysisMode","all");await wait(ready({selectionCount:4,heatMatches:2,heatActions:1412,shotMatches:0}));
 await assertHeat(evaluate,two);
 const coverage=await evaluate('document.querySelector("#analysisCoverage").textContent');
 assert.match(coverage,/3 con resultado\s*·\s*1 sin resultado/);assert.match(coverage,/2\s*\/\s*4/);
 const rows=await evaluate('[...document.querySelectorAll("#analysisSources tbody tr")].map(row=>[...row.cells].map(cell=>cell.textContent))');
 assert.equal(rows.length,4);assert.equal(rows.filter(row=>row[1]==="Sí").length,2);
 assert.equal(rows.filter(row=>row[1]==="N/D").length,2,"Resultado sin mapa y pendiente permanecen en la cobertura");
 assert.ok(rows.some(row=>row[0].includes("Sin resultado registrado")));

 await choose(evaluate,"analysisBasis","per_match");
 await assertHeat(evaluate,two,"per_match");
 assert.match(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/706 acciones\s*\/\s*partido con mapa/);
 const query=await assertComparison(evaluate);
 assert.equal(query.get("mapBasis"),"per_match");assert.equal(query.get("mode"),"all");assert.equal(query.has("matches"),false);
},multiMatchSetup()));

test("Catálogo publicado: todos los mapas llegan al campograma sin ampliar la cobertura de remates ni pases",{...options,timeout:120000},async()=>withPage("analisis-partidos.html?mode=all",async({send,evaluate,wait})=>{
 const published=JSON.parse(syncFs.readFileSync(path.join(__dirname,"../data/verified/isl-player-map-catalog.json"),"utf8"));
 const ids=published.matches.map(entry=>entry.id),expected=expectedHeat(ids,null,published);
 await wait(ready({heatMatches:ids.length,heatActions:expected.actions,shotMatches:2,shotsFor:75}));
 assert.equal(await evaluate('Boolean(window.__frozenPlayerMapCatalog)'),false,"Este recorrido consulta el catálogo publicado sin sustituirlo");
 await assertHeat(evaluate,expected);
 const available=await evaluate('[...document.querySelector("#analysisMatch").options].filter(option=>option.value).map(option=>option.value)');
 assert.ok(ids.every(id=>available.includes(id)),"Cada mapa publicado se puede elegir en el filtro");
 assert.equal(await evaluate('document.querySelector("#analysisOutput").dataset.passMatches'),"0");
 assert.equal(await evaluate('document.querySelectorAll("#analysisPassing svg").length'),0);
 assert.equal(await evaluate('document.querySelector("#analysisPassingCard").hidden'),true);
 await saveEvidence(send,evaluate,"multi-match-spatial-published-catalog",{sourceIds:ids,sourceMapCatalog:published,
  sourceCatalog:"data/verified/isl-player-map-catalog.json",expected:{heatMatches:ids.length,heatActions:expected.actions,shotMatches:2,shotsFor:75},
  interpretation:"Current local published catalog; all raw grid cells independently summed; navigation calendar remains synthetic"});
 await choose(evaluate,"analysisBasis","per_match");
 await assertHeat(evaluate,expected,"per_match");
},multiMatchSetup({publishedMaps:true})));

test("Campogramas: limpiar deja la muestra vacía; marcar todos conserva los encuentros sin evidencia",options,async()=>withPage(punjabRoute({mode:"all",matches:""}),async({evaluate,wait})=>{
 await wait(ready({selectionCount:4,heatMatches:2,heatActions:1412}));
 await choose(evaluate,"analysisMode","selected");await wait(ready({selectionCount:4,heatMatches:2,heatActions:1412}));
 assert.deepEqual(new Set(await checked(evaluate)),new Set([...PUNJAB_IDS,NO_MAP_KEY,PENDING_KEY]));
 await click(evaluate,"analysisClearMatches");
 await wait('document.querySelector("#analysisStatus").dataset.state==="empty"');
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"selected");
 assert.deepEqual(await checked(evaluate),[]);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/Selecciona al menos un partido/);
 assert.equal(await evaluate('new URL(location.href).searchParams.has("matches")'),false);

 await click(evaluate,"analysisAllMatches");await wait(ready({selectionCount:4,heatMatches:2,heatActions:1412}));
 assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"selected");
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS));
 await click(evaluate,"analysisClearMatches");await wait('document.querySelector("#analysisStatus").dataset.state==="empty"');
 await mark(evaluate,NO_MAP_KEY);await wait(ready({selectionCount:1,heatMatches:0,heatActions:0}));
 await assertNoSpatial(evaluate,1);
 assert.match(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/Acciones N\/D/);
 assert.match(await evaluate('document.querySelector("#analysisSources").textContent'),/Punjab FC 1–1 Kerala Blasters FC/);
 assert.doesNotMatch(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/0 acciones/);
 await mark(evaluate,NO_MAP_KEY);await wait('document.querySelector("#analysisStatus").dataset.state==="empty"');
 await mark(evaluate,PENDING_KEY);await wait(ready({selectionCount:1,heatMatches:0,shotMatches:0}));
 await assertNoSpatial(evaluate,1);
 assert.match(await evaluate('document.querySelector("#analysisCoverage").textContent'),/0 con resultado\s*·\s*1 sin resultado/);
 assert.match(await evaluate('document.querySelector("#analysisSources").textContent'),/Sin resultado registrado/);
},multiMatchSetup()));

test("Campogramas: toda la competición cuenta cada remate una vez y Libia limpia el ámbito anterior",options,async()=>withPage("analisis-partidos.html?mode=all",async({send,evaluate,wait})=>{
 await wait(ready({selectionCount:9,heatMatches:7,heatActions:9375,shotMatches:2,shotsFor:75,shotsAgainst:0}));
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"");
 assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"all");
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2026/27");
 assert.deepEqual(await evaluate('[...document.querySelector("#analysisSeason").options].map(option=>option.value)'),["2026/27","2021/22"]);
 assert.match(await evaluate('document.querySelector("#analysisScopeNote").textContent'),/2026\/27/);
 await assertHeat(evaluate,expectedHeat(mapCatalog.matches.map(match=>match.id),""));
 const points=await evaluate('[...document.querySelectorAll("#analysisShotsFor [data-event-id]")].map(node=>({id:node.dataset.eventId,match:node.dataset.matchId}))');
 assert.equal(points.length,75);assert.equal(new Set(points.map(point=>point.id)).size,75);
 assert.deepEqual(new Set(points.map(point=>point.match)),new Set(studyCatalog.matches.map(match=>match.id)));
 assert.ok(points.every(point=>point.id.startsWith(point.match+":")),"Los puntos retienen partido y evento de origen");
 assert.equal(await evaluate('document.querySelector("#analysisShotsAgainstCard").hidden'),true,"La competición no duplica los mismos remates como recibidos");
 assert.equal(await evaluate('document.querySelectorAll("#analysisShotsAgainst svg").length'),0);
 await choose(evaluate,"analysisBasis","per_match");
 await assertHeat(evaluate,expectedHeat(mapCatalog.matches.map(match=>match.id),""),"per_match");
 assert.match(await evaluate('document.querySelector("#analysisShotsForSummary").textContent'),/37,5 remates\s*\/\s*partido con datos/);
 assert.equal(await evaluate('document.querySelectorAll("#analysisShotsFor [data-event-id]").length'),75,"Las tasas no borran puntos del registro");
 await saveEvidence(send,evaluate,"multi-match-spatial-competition",{sourceIds:mapCatalog.matches.map(match=>match.id),expected:{selectionCount:9,heatMatches:7,heatActions:9375,shotMatches:2,shotsFor:75,shotsAgainst:0}});

 await choose(evaluate,"analysisCompetition","LBY_1_premier-league");
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"unavailable");
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"");
 assert.equal(await evaluate('document.querySelector("#analysisTeam").disabled'),true);
 assert.deepEqual(await evaluate('[...document.querySelector("#analysisSeason").options].map(option=>option.value)'),["2026/27"],"Libia no ofrece el archivo de India");
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/Libia.*N\/D/);
 assert.doesNotMatch(await evaluate('document.querySelector("#analysisStatus").textContent'),/FC Goa|Punjab FC|9375/);
 await saveEvidence(send,evaluate,"multi-match-spatial-libya",{sourceIds:[],expected:{selectionCount:0,heatMatches:0,heatActions:0},interpretation:"No incorporated spatial coverage for Libya; zeros in metadata describe coverage, not observed football actions"});
 await choose(evaluate,"analysisCompetition","IND_1_super-league");await wait(ready({selectionCount:9,heatMatches:7,heatActions:9375}));
 await choose(evaluate,"analysisMode","selected");await wait(ready({selectionCount:9,heatMatches:7,heatActions:9375}));
 await choose(evaluate,"analysisTeam","Punjab FC");
 await wait('document.querySelector("#analysisStatus").dataset.state==="empty"');
 await assertNoSpatial(evaluate);
 assert.deepEqual(await checked(evaluate),[],"Cambiar equipo en selección múltiple exige elegir sus partidos");
},multiMatchSetup()));

test("Campogramas: una fuente fallida reduce la cobertura y el reintento recupera su aportación",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(",")}),async({evaluate,wait})=>{
 await wait(ready({selectionCount:2,heatMatches:1,heatActions:692}));
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"partial");
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/194672/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 await assertHeat(evaluate,expectedHeat(["194648"]));
 await choose(evaluate,"analysisBasis","per_match");
 await assertHeat(evaluate,expectedHeat(["194648"]),"per_match");
 assert.match(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/692 acciones\s*\/\s*partido con mapa/);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/194672/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 await evaluate('window.__multiMatchQA.failMaps=[];document.querySelector("#analysisRetry").click()');
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS),"per_match");
 assert.doesNotMatch(await evaluate('document.querySelector("#analysisStatus").textContent'),/validar el mapa del partido 194672/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),true);
},multiMatchSetup({failMaps:["194672"]})));

test("Campogramas: una respuesta tardía de India no repinta tras cambiar a Libia",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(",")}),async({evaluate,wait})=>{
 await wait('window.__multiMatchQA.held.some(item=>item.id==="194672") && document.querySelector("#analysisOutput").dataset.heatActions==="692"');
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"loading");
 assert.equal(await evaluate("window.__multiMatchQA.heldReads"),0);
 await choose(evaluate,"analysisCompetition","LBY_1_premier-league");
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"unavailable");
 await evaluate('window.__multiMatchQA.releaseHeld("194672")');
 await wait("window.__multiMatchQA.heldReads===1");
 await frame(evaluate);
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisCompetition").value'),"LBY_1_premier-league");
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"unavailable");
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/Libia.*N\/D/);
},multiMatchSetup({holdMaps:["194672"]})));

test("Campogramas: URL, comparación y recarga conservan la selección y sus tasas a 390px",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(","),mapBasis:"per_match",...comparison}),async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:1000,deviceScaleFactor:1,mobile:false});
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS),"per_match");
 assert.deepEqual(new Set(await checked(evaluate)),new Set(PUNJAB_IDS));
 await assertComparison(evaluate);
 await send("Page.reload",{ignoreCache:true});
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"Punjab FC");
 assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"selected");
 assert.equal(await evaluate('document.querySelector("#analysisBasis").value'),"per_match");
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2026/27");
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS),"per_match");
 const query=await assertComparison(evaluate);
 assert.equal(query.get("league"),"IND_1_super-league");assert.equal(query.get("season"),"2026/27");assert.equal(query.get("team"),"Punjab FC");
 assert.deepEqual(new Set(query.get("matches").split(",")),new Set(PUNJAB_IDS));assert.equal(query.get("mapBasis"),"per_match");
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),"La vista no desborda horizontalmente a 390px");
 assert.ok(await evaluate('[...document.querySelectorAll("#analysisHeat svg,#analysisMatchList")].every(node=>{const r=node.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})'),"Lista y campo caben en la pantalla");
 assert.ok(await evaluate('[...document.querySelectorAll(".analysis-filter-grid select")].every(node=>{const r=node.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1&&r.height>=44})'),"Los cinco controles, incluida temporada, caben y siguen siendo utilizables a 390px");
 await saveSeasonControls(send,evaluate,"multi-match-season-selector-mobile");
 await saveEvidence(send,evaluate,"multi-match-spatial-mobile",{expected:{selectionCount:2,heatMatches:2,heatActions:1412,meanActions:706}});
},multiMatchSetup()));

test("Campogramas: sin catálogo de mapas el estudio Goa conserva su evidencia propia validada",options,async()=>withPage(goaRoute,async({evaluate,wait})=>{
 await wait(ready({selectionCount:1,heatMatches:1,heatActions:661,shotMatches:1,shotsFor:18,shotsAgainst:12}));
 await assertHeat(evaluate,expectedHeat(["194669"],"FC Goa"));
 assert.equal(await evaluate('document.querySelectorAll("#analysisShotsFor [data-event-id]").length'),18);
 assert.equal(await evaluate('document.querySelector("#analysisDeepStudy").hidden'),false);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/catálogo de mapas/);
 assert.equal(await evaluate('window.__multiMatchQA.requests.filter(url=>url.endsWith("/isl-player-action-heatmaps-194669.json")).length'),1);
},multiMatchSetup({failMapCatalog:true})));

test("Campogramas: espacial inválido descarta remates, conserva el calor y mantiene aviso al cambiar la base",options,async()=>withPage(goaRoute,async({evaluate,wait})=>{
 await wait(ready({selectionCount:1,heatMatches:1,heatActions:661,shotMatches:0,shotsFor:0,shotsAgainst:0}));
 await assertHeat(evaluate,expectedHeat(["194669"],"FC Goa"));
 assert.equal(await evaluate('document.querySelectorAll("#analysisShotsFor svg,#analysisShotsAgainst svg").length'),0);
 assert.match(await evaluate('document.querySelector("#analysisShotsForSummary").textContent'),/Remates y xG N\/D/);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/validar los remates localizados/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 await choose(evaluate,"analysisBasis","per_match");
 await assertHeat(evaluate,expectedHeat(["194669"],"FC Goa"),"per_match");
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/validar los remates localizados/);
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"partial");
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
},multiMatchSetup({invalidSpatial:true})));

test("Campogramas: un hash de mapa discrepante no se elude mediante el fallback del estudio",options,async()=>withPage(goaRoute,async({evaluate,wait})=>{
 await wait(ready({selectionCount:1,heatMatches:0,heatActions:0,shotMatches:0,shotsFor:0}));
 assert.equal(await evaluate('document.querySelectorAll("#analysisHeat svg,#analysisPlayerHeat svg,#analysisShotsFor svg,#analysisShotsAgainst svg").length'),0);
 assert.match(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/Acciones N\/D/);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/validar el mapa del partido 194669/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 assert.equal(await evaluate('window.__multiMatchQA.requests.filter(url=>url.endsWith("/isl-player-action-heatmaps-194669.json")).length'),1,"El estudio no vuelve a pedir la misma rejilla omitiendo su hash");
},multiMatchSetup({corruptMaps:["194669"]})));

test("Temporadas: un enlace desconocido o duplicado no consulta ni muestra datos actuales, incluso tras recarga",options,async()=>{
 for(const query of ["season=2025%2F26&mode=all","season=2026%2F27&season=2021%2F22&mode=all"]){
  await withPage("analisis-partidos.html?"+query,async({send,evaluate,wait})=>{
   await wait('document.querySelector("#analysisStatus")?.dataset.state==="error"');
   await assertNoSpatial(evaluate);
   assert.equal(await evaluate('document.querySelector("#analysisTeam").disabled'),true);
   assert.equal(await evaluate('document.querySelectorAll("#analysisMatchList input").length'),0);
   assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/temporada|selección/i);
   assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[],"Un ámbito inválido no descarga el calendario ni los catálogos de 2026/27");
   const before=await evaluate("location.search");
   await send("Page.reload",{ignoreCache:true});
   await wait('document.querySelector("#analysisStatus")?.dataset.state==="error"');
   await assertNoSpatial(evaluate);
   assert.equal(await evaluate("location.search"),before,"La recarga no sustituye silenciosamente la temporada del enlace");
   assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[]);
   await choose(evaluate,"analysisSeason","2026/27");
   await wait(ready({selectionCount:9,heatMatches:7,heatActions:9375}));
   assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2026/27");
   assert.deepEqual(await evaluate('new URL(location.href).searchParams.getAll("season")'),["2026/27"],"Elegir temporada repara el ámbito de forma explícita");
  },multiMatchSetup());
 }
});

test("Temporadas: una respuesta tardía no repinta mapas al entrar por historial en otra temporada",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(",")}),async({evaluate,wait})=>{
 await wait('window.__multiMatchQA.held.some(item=>item.id==="194672") && document.querySelector("#analysisOutput").dataset.heatActions==="692"');
 await evaluate('history.pushState(null,"",location.pathname+"?league=IND_1_super-league&season=2025%2F26&mode=all");dispatchEvent(new PopStateEvent("popstate"))');
 await wait('document.querySelector("#analysisStatus").dataset.state==="error"');
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2025/26");
 assert.equal(await evaluate('document.querySelectorAll("#analysisMatchList input").length'),0);
 await evaluate('window.__multiMatchQA.releaseHeld("194672")');
 await wait("window.__multiMatchQA.heldReads===1");
 await frame(evaluate);
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"error");
 assert.equal(await evaluate('new URL(location.href).searchParams.get("season")'),"2025/26");
},multiMatchSetup({holdMaps:["194672"]})));

test("Temporadas: el selector abre el archivo 2021/22 sin equipo preseleccionado y vuelve a la competición actual",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(",")}),async({send,evaluate,wait})=>{
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 await choose(evaluate,"analysisSeason","2021/22");
 await wait('location.pathname.endsWith("/warehouse-season.html") && document.querySelector("#status")?.dataset.state==="empty"');
 let query=new URL(await evaluate("location.href")).searchParams;
 assert.equal(query.get("season"),"2021/22");assert.equal(query.get("from"),"season-selector");
 assert.equal(query.has("matches"),false);assert.equal(query.has("team"),false,"El equipo actual no se confunde con su identidad histórica");
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2021/22");
 assert.equal(await evaluate('document.querySelector("#club").value'),"");
 assert.equal(await evaluate('document.querySelectorAll("#spatial svg").length'),0);
 assert.equal(await evaluate('document.querySelector("#metrics").children.length'),0);
 await choose(evaluate,"club","Goa");
 await wait('document.querySelector("#status").dataset.state==="ready"');
 assert.match(await evaluate('document.querySelector("#coverage").textContent'),/2021\/22/);
 const stats=await evaluate('[...document.querySelectorAll("#metrics .stat strong")].map(node=>Number(node.textContent.replace(/[^0-9]/g,"")))');
 assert.equal(stats[1],30153,"El total histórico de Goa procede del resumen real publicado de StatsBomb");
 assert.equal(await evaluate('document.querySelectorAll("#spatial svg").length'),3);
 const actions=await evaluate('[...document.querySelector("#spatial svg").querySelectorAll("rect title")].reduce((sum,node)=>sum+Number(node.textContent.match(/^[0-9]+/)?.[0]||0),0)');
 assert.equal(actions,30153,"La rejilla histórica contiene sus propias acciones, no las 1.412 de Punjab actual");
 await saveSeasonControls(send,evaluate,"multi-match-season-selector-history");
 await choose(evaluate,"analysisSeason","2026/27");
 await wait('location.pathname.endsWith("/analisis-partidos.html") && '+ready({selectionCount:9,heatMatches:7,heatActions:9375}));
 query=new URL(await evaluate("location.href")).searchParams;
 assert.equal(query.get("season"),"2026/27");assert.equal(query.get("league"),"IND_1_super-league");assert.equal(query.get("mode"),"all");
 assert.equal(query.has("team"),false);assert.equal(query.has("matches"),false);
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"");
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2026/27");
 await assertHeat(evaluate,expectedHeat(mapCatalog.matches.map(match=>match.id),""));
},multiMatchSetup({keepSeasonRequests:true})));

test("Temporadas: el enlace directo de 2021/22 abre el archivo sin consultar fuentes actuales",options,async()=>withPage(punjabRoute({season:"2021/22"}),async({evaluate,wait})=>{
 await wait('location.pathname.endsWith("/warehouse-season.html") && document.querySelector("#status")?.dataset.state==="empty"');
 assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2021/22");
 assert.equal(await evaluate('document.querySelector("#club").value'),"");
 assert.equal(await evaluate('document.querySelectorAll("#spatial svg").length'),0);
 const requests=await evaluate("window.__multiMatchQA.sessionRequests");
 assert.equal(requests.filter(url=>url.endsWith("/historic/isl-2021-22/teams.json")).length,1);
 assert.ok(requests.every(url=>url.endsWith("/historic/isl-2021-22/teams.json")),"La ruta histórica no consulta catálogos, resultados ni rejillas actuales antes de navegar");
 assert.equal(await evaluate('new URL(location.href).searchParams.has("matches")'),false);
},multiMatchSetup({keepSeasonRequests:true})));

test("Temporadas: el archivo rechaza una cabecera o un equipo de otra temporada sin dibujar campogramas",options,async()=>{
 for(const invalidHistoricSeason of [true,"team"]){
  await withPage("warehouse-season.html?season=2021%2F22&from=season-selector",async({evaluate,wait})=>{
   await wait('document.querySelector("#status")?.dataset.state==="error"');
   assert.match(await evaluate('document.querySelector("#status").textContent'),/temporada 2021\/22/);
   assert.equal(await evaluate('document.querySelector("#club").disabled'),true);
   assert.equal(await evaluate('document.querySelectorAll("#spatial svg").length'),0);
   assert.equal(await evaluate('document.querySelector("#metrics").children.length'),0);
  },multiMatchSetup({invalidHistoricSeason}));
 }
 await withPage("warehouse-season.html?season=2026%2F27",async({evaluate,wait})=>{
  await wait('document.querySelector("#status")?.dataset.state==="error"');
  assert.equal(await evaluate('document.querySelectorAll("#spatial svg").length'),0);
  assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[],"Una ruta del archivo con otra temporada no consulta el resumen histórico");
 },multiMatchSetup());
});

const tournamentIds=["IND_cup_super-cup","AFC_2_champions-league-two","AFC_3_challenge-league"];

test("Competiciones: Goa conserva su equipo al cambiar entre liga, copa y torneos AFC sin mezclar mapas",options,async()=>withPage(goaRoute,async({send,evaluate,wait})=>{
 await wait(ready({selectionCount:1,heatMatches:1,heatActions:661,shotMatches:1,shotsFor:18,shotsAgainst:12}));
 for(const competition of tournamentIds){
  const requestsBefore=await evaluate("window.__multiMatchQA.requests.length");
  await choose(evaluate,"analysisCompetition",competition);
  await wait('document.querySelector("#analysisStatus").dataset.state==="unavailable"');
  await assertNoSpatial(evaluate);
  assert.equal(await evaluate('document.querySelector("#analysisCompetition").value'),competition);
  assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa","El mismo equipo se conserva al estudiar otro torneo");
  assert.equal(await evaluate('document.querySelector("#analysisTeam").disabled'),false);
  assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"all");
  assert.equal(await evaluate('document.querySelectorAll("#analysisMatchList input").length'),0);
  assert.deepEqual(await evaluate('[...document.querySelector("#analysisSeason").options].map(option=>option.value)'),["2026/27"]);
  assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/N\/D/);
  assert.equal(await evaluate('document.querySelector("#analysisCompetitionSource").hidden'),false);
  const source=new URL(await evaluate('document.querySelector("#analysisCompetitionSource").href'));
  assert.equal(source.protocol,"https:");
  assert.ok(["the-aiff.com","www.the-aiff.com","the-afc.com","www.the-afc.com"].includes(source.hostname),"La referencia del torneo utiliza una fuente oficial");
  assert.equal(await evaluate("window.__multiMatchQA.requests.length"),requestsBefore,"El ámbito sin evidencia no descarga ni reutiliza nuevas fuentes de la ISL");
  const query=new URL(await evaluate("location.href")).searchParams;
  assert.equal(query.get("league"),competition);assert.equal(query.get("season"),"2026/27");assert.equal(query.get("team"),"FC Goa");
  assert.equal(query.has("matches"),false,"Se eliminan los IDs de partidos del torneo anterior");
  if(competition==="AFC_2_champions-league-two")await saveSeasonControls(send,evaluate,"multi-match-competition-selector-afc");
  await choose(evaluate,"analysisCompetition","IND_1_super-league");
  await wait(ready({selectionCount:1,heatMatches:1,heatActions:661,shotMatches:1,shotsFor:18,shotsAgainst:12}));
  assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa");
  await assertHeat(evaluate,expectedHeat(["194669"],"FC Goa"));
 }
},multiMatchSetup()));

test("Competiciones: una respuesta tardía de liga no repinta tras pasar el mismo equipo a copa",options,async()=>withPage(goaRoute,async({evaluate,wait})=>{
 await wait('window.__multiMatchQA.held.some(item=>item.id==="194669")');
 await choose(evaluate,"analysisCompetition","IND_cup_super-cup");
 await wait('document.querySelector("#analysisStatus").dataset.state==="unavailable"');
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa");
 await evaluate('window.__multiMatchQA.releaseHeld("194669")');
 await wait("window.__multiMatchQA.heldReads===1");
 await frame(evaluate);
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisCompetition").value'),"IND_cup_super-cup");
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa");
 assert.equal(await evaluate('document.querySelector("#analysisStatus").dataset.state'),"unavailable");
},multiMatchSetup({holdMaps:["194669"]})));

test("Competiciones: los enlaces directos de copa y AFC conservan temporada y club sin consultar datos ISL",options,async()=>{
 for(const competition of tournamentIds){
  const route="analisis-partidos.html?"+new URLSearchParams({league:competition,season:"2026/27",team:"FC Goa",mode:"all"});
  await withPage(route,async({send,evaluate,wait})=>{
   await wait('document.querySelector("#analysisStatus")?.dataset.state==="unavailable"');
   await assertNoSpatial(evaluate);
   assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa");
   assert.equal(await evaluate('document.querySelector("#analysisTeam").disabled'),false);
   assert.equal(await evaluate('document.querySelectorAll("#analysisTeam option").length'),14,"Se puede elegir un equipo de estudio del proyecto; no es una lista de participantes acreditados");
   assert.match(await evaluate('document.querySelector("label[for=analysisTeam]").textContent'),/Equipo de estudio/);
   assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[],"El acceso directo a otro torneo no carga fuentes ISL");
   const before=await evaluate("location.search");
   await send("Page.reload",{ignoreCache:true});
   await wait('document.querySelector("#analysisStatus")?.dataset.state==="unavailable"');
   await assertNoSpatial(evaluate);
   assert.equal(await evaluate("location.search"),before);
   assert.equal(await evaluate('document.querySelector("#analysisCompetition").value'),competition);
   assert.equal(await evaluate('document.querySelector("#analysisSeason").value'),"2026/27");
   assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"FC Goa");
   assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[]);
  },multiMatchSetup());
 }
});

test("Competiciones: un ID de partido ISL no se admite como encuentro de copa o AFC",options,async()=>{
 for(const competition of tournamentIds){
  const route="analisis-partidos.html?"+new URLSearchParams({league:competition,season:"2026/27",team:"FC Goa",mode:"single",matches:"194669"});
  await withPage(route,async({evaluate,wait})=>{
   await wait('document.querySelector("#analysisStatus")?.dataset.state==="error"');
   await assertNoSpatial(evaluate);
   assert.equal(await evaluate('document.querySelector("#analysisCompetition").value'),competition);
   assert.deepEqual(await evaluate('window.__multiMatchQA.requests'),[]);
   assert.equal(await evaluate('document.querySelectorAll("#analysisMatch option").length'),1);
  },multiMatchSetup());
 }
});


test("La vista muestra los gráficos disponibles y declara las carencias sin campos vacíos",options,async()=>withPage(punjabRoute({mode:"selected",matches:PUNJAB_IDS.join(",")}),async({send,evaluate,wait})=>{
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 assert.deepEqual(await evaluate('[...document.querySelectorAll("#analysisCharts > section")].filter(node=>node.getClientRects().length).map(node=>node.id)'),["analysisHeatCard","analysisPlayerCard","analysisLanesCard"]);
 assert.equal(await evaluate('document.querySelectorAll("#analysisPassing svg").length'),0);
 assert.equal(await evaluate('document.querySelector("#analysisPassingCard").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#analysisOutput").dataset.passMatches'),"0");
 assert.match(await evaluate('document.querySelector("#analysisPassingSummary").textContent'),/0 de 2/);
 assert.equal(await evaluate('document.querySelector("#analysisAvailability").hidden'),false);
 assert.match(await evaluate('document.querySelector("#analysisMissingMetrics").textContent'),/Red de pases/);
 assert.match(await evaluate('document.querySelector("#analysisMissingMetrics").textContent'),/Remates localizados/);
 assert.doesNotMatch(await evaluate('document.querySelector("#analysisMissingMetrics").textContent'),/Mapas de acciones/);
 assert.equal(await evaluate('document.querySelector("#analysisPlayerHeat").hidden'),true,"Elegir jugador no muestra un campograma vacío");
 const player=await evaluate('[...document.querySelector("#analysisPlayer").options].find(option=>option.value).value');
 await choose(evaluate,"analysisPlayer",player);
 assert.equal(await evaluate('document.querySelector("#analysisPlayerHeat").hidden'),false);
 assert.equal(await evaluate('document.querySelectorAll("#analysisPlayerHeat svg").length'),1);
 await saveEvidence(send,evaluate,"client-quality-punjab-available-charts",{sourceIds:PUNJAB_IDS,expected:{selectionCount:2,heatMatches:2,heatActions:1412,missing:["shots","passing"]}});
 await choose(evaluate,"analysisMode","all");
 await wait(ready({selectionCount:4,heatMatches:2,heatActions:1412}));
 assert.match(await evaluate('document.querySelector("#analysisPassingSummary").textContent'),/0 de 4/);
 assert.equal(await evaluate('document.querySelectorAll("#analysisPassing svg").length'),0);
 assert.match(await evaluate('document.querySelector("#analysisCoverage").textContent'),/2\s*\/\s*4/);
 await choose(evaluate,"analysisCompetition","IND_cup_super-cup");
 await assertNoSpatial(evaluate);
 assert.equal(await evaluate('document.querySelector("#analysisAvailability").hidden'),true,"Cambiar de torneo retira las propuestas de la ISL");
 assert.equal(await evaluate('document.querySelectorAll("#analysisPassing svg").length'),0);
},multiMatchSetup()));

test("La selección sin campogramas ofrece una muestra disponible del mismo equipo y conserva el contexto",options,async()=>withPage(punjabRoute({...comparison,matches:NO_MAP_KEY}),async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:false});
 await wait(ready({selectionCount:1,heatMatches:0,shotMatches:0}));
 assert.equal(await evaluate('document.querySelector("#analysisCharts").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#analysisAvailability").dataset.state'),"empty");
 assert.match(await evaluate('document.querySelector("#analysisSources").textContent'),/Punjab FC 1–1 Kerala Blasters FC/);
 assert.equal(await evaluate('document.querySelector("#analysisChooseAvailable").hidden'),false);
 assert.match(await evaluate('document.querySelector("#analysisChooseAvailable").textContent'),/2 partidos con campogramas de Punjab FC/);
 assert.equal(await evaluate('document.querySelector("#analysisMatch optgroup").label'),"Con mapas o remates");
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
 await saveEvidence(send,evaluate,"client-quality-no-maps-mobile",{sourceIds:[],expected:{selectionCount:1,heatMatches:0},interpretation:"Synthetic result without spatial data; availability recovery is scoped to the same team"});
 await click(evaluate,"analysisChooseAvailable");
 await wait(ready({selectionCount:2,heatMatches:2,heatActions:1412}));
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS));
 const query=await assertComparison(evaluate);
 assert.equal(query.get("team"),"Punjab FC");assert.equal(query.get("season"),"2026/27");assert.equal(query.get("league"),"IND_1_super-league");
 assert.equal(query.get("mode"),"selected");assert.deepEqual(new Set(query.get("matches").split(",")),new Set(PUNJAB_IDS));
 assert.equal(await evaluate('document.querySelector("#analysisChooseAvailable").hidden'),true);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
},multiMatchSetup()));


test("ISL actual: remate clickable muestra identidad y mapa del jugador, red real por partido y carriles",{
 ...options,timeout:120000
},async()=>withPage(goaRoute,async({evaluate,wait})=>{
 await wait('document.querySelector("#analysisOutput") && Number(document.querySelector("#analysisOutput").dataset.passMatches)===1 && Number(document.querySelector("#analysisOutput").dataset.shotMatches)===1 && document.querySelectorAll("#analysisShotsFor [data-event-id]").length>0 && document.querySelector("#analysisPassing svg")');
 const advanced=JSON.parse(syncFs.readFileSync(path.join(__dirname,"../data/verified/isl-advanced-spatial-2026-12-16.json"),"utf8"));
 const game=advanced.matches.find(m=>m.id==="194669");
 const team=game.home.id==="496"?game.home.id:game.away.id,shots=game.shots.filter(s=>s.teamId===team);
 const sourceCount=shots.length,againstCount=game.shots.length-sourceCount;
 const drawing=await evaluate('(()=>{const root=document.querySelector("#analysisPassing svg"),nodes=root?.querySelectorAll("circle"),links=root?.querySelectorAll("line");return {matches:document.querySelector("#analysisOutput").dataset.passMatches,sample:root?.dataset.sampleMatch,nodes:nodes?.length,links:links?.length,networkLabel:document.querySelector("#analysisPassingSummary").textContent,laneCards:[...document.querySelectorAll("#analysisLanes .analysis-lane")].map(x=>({lane:x.dataset.lane,pct:x.querySelector("strong")?.textContent})),shotsFor:document.querySelectorAll("#analysisShotsFor [data-event-id]").length,shotsAgainst:document.querySelectorAll("#analysisShotsAgainst [data-event-id]").length}})()');
 assert.equal(drawing.sample,"194669");assert.equal(Number(drawing.matches),1);
 assert.ok(drawing.nodes>=11,"La red contiene un nodo real por jugador de la ventana");
 assert.ok(drawing.links>0,"Se dibujan las conexiones dirigidas");
 assert.match(drawing.networkLabel,/primera sustitución/);
 assert.equal(drawing.shotsFor,sourceCount);assert.equal(drawing.shotsAgainst,againstCount);
 assert.deepEqual(drawing.laneCards.map(x=>x.lane),["0","1","2"]);
 assert.ok(drawing.laneCards.every(x=>x.pct?.includes("%")));
 const source=shots[0],eventId=game.id+":"+source.id;
 await evaluate('document.querySelector('+JSON.stringify('#analysisShotsFor [data-event-id="'+eventId+'"]')+').dispatchEvent(new MouseEvent("click",{bubbles:true}))');
 const detail=await evaluate('({text:document.querySelector("#analysisShotsForDetail").textContent,buttons:[...document.querySelectorAll("#analysisShotsForDetail button")].map(x=>x.textContent),eventId:document.querySelector("#analysisShotsFor [aria-pressed=true]")?.dataset.eventId})');
 assert.equal(detail.eventId,eventId);
 assert.ok(detail.text.includes(source.playerName),"El punto conserva el rematador original");
 assert.ok(detail.text.includes(source.id),"El detalle indica el ID del remate fuente");
 assert.ok(detail.text.includes("acta oficial"));
 // Only expose the individual heatmap when the player's verified map ID matches.
 if(detail.buttons.length){
  await evaluate('document.querySelector("#analysisShotsForDetail button").click()');
  assert.ok((await evaluate('document.querySelector("#analysisPlayerSummary").textContent')).includes(source.playerName));
  assert.ok(await evaluate('Boolean(document.querySelector("#analysisPlayerHeat svg"))'));
 }
 const step=await evaluate('({selector:document.querySelector("#analysisPassingMatch").value,sources:document.querySelector("#analysisSources").textContent})');
 assert.equal(step.selector,"194669");
 assert.match(step.sources,/194669/);
},multiMatchSetup({publishedMaps:true,allowAdvanced:true})));

test("ISL · 62 mapas al abrir, selección y enlaces desde Equipos sin depender del calendario remoto",options,async()=>{
 const offline=`const originalFetch=window.fetch.bind(window);
 window.fetch=(url,init)=>String(url).startsWith('https://raw.githubusercontent.com/')?
  Promise.resolve(new Response('',{status:503})):originalFetch(url,init);`;
 await withPage("analisis-partidos.html",async({evaluate,wait,send})=>{
  await wait(ready({selectionCount:62,heatMatches:62,heatActions:84487,shotMatches:62,shotsFor:1791}));
  assert.equal(await evaluate('document.querySelectorAll("#analysisSources tbody tr").length'),62);
  assert.equal(await evaluate('[...document.querySelectorAll("#analysisSources tbody tr")].every(r=>r.cells[1].textContent==="Sí"&&r.cells[2].textContent==="Sí")'),true);
  assert.match(await evaluate('document.querySelector("#analysisHeatNote").textContent'),/348/);
  await choose(evaluate,"analysisMode","selected");
  await click(evaluate,"analysisClearMatches");
  await click(evaluate,"analysisWithMaps");
  await wait(ready({selectionCount:62,heatMatches:62,heatActions:84487}));
  assert.equal((await checked(evaluate)).length,62);
  await choose(evaluate,"analysisMode","played");
  await choose(evaluate,"analysisTeam","FC Goa");
  for(const [mode,count] of [["played",10],["last5",5],["last3",3]]){
   await choose(evaluate,"analysisMode",mode);
   await wait(ready({selectionCount:count,heatMatches:count,shotMatches:count,passMatches:count}));
   assert.equal(await evaluate('document.querySelector("#analysisHeat svg").dataset.matches'),String(count));
  }
  for(const width of [1366,1024,390]){
   await send("Emulation.setDeviceMetricsOverride",{width,height:950,deviceScaleFactor:1,mobile:false});
   await frame(evaluate);
   assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'));
   await evaluate('document.querySelector("#analysisHeatCard").scrollIntoView({block:"center",behavior:"instant"})');
   const shot=await send('Page.captureScreenshot',{format:'png'});
   await fs.mkdir(path.join(__dirname,'../warehouse-qa'),{recursive:true});
   await fs.writeFile(path.join(__dirname,'../warehouse-qa/isl-maps-goa-'+width+'.png'),Buffer.from(shot.data,'base64'));
  }
 },offline);
 await withPage("analisis-partidos.html?team=FC+Goa&studyFrom=piloto-isl&mode=single&matches=194651",async({evaluate,wait})=>{
  await wait(ready({selectionCount:1,heatMatches:1,heatActions:852,shotMatches:1,passMatches:1}));
  assert.match(await evaluate('document.querySelector("#analysisSources").textContent'),/194651/);
  assert.match(await evaluate('document.querySelector("#analysisHeatNote").textContent'),/22 acciones/);
 },offline);
});
