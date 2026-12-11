/* Real, unchanged verified spatial evidence with a synthetic browser calendar.
 * The two extra Punjab fixtures exercise absent coverage, not new sports data.
 */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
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
 assert.equal(await evaluate('document.querySelectorAll("#analysisOutput svg").length'),0,"La selección sin evidencia no conserva ningún campo anterior");
 assert.equal(await evaluate('document.querySelector("#analysisPlayer").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#analysisDeepStudy").hidden'),true);
}

async function assertComparison(evaluate){
 const query=new URL(await evaluate("location.href")).searchParams;
 for(const [key,value] of Object.entries(comparison))assert.equal(query.get(key),value,key);
 return query;
}

async function saveEvidence(send,evaluate,name,details={}){
 const {sourceIds=PUNJAB_IDS,...annotations}=details;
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
  realSpatialSources:sourceIds.map(id=>{const entry=mapCatalog.matches.find(match=>match.id===id);return {matchId:id,path:entry.path,sha256:entry.sha256}}),
  sourceCatalog:"data/verified/isl-player-map-catalog.json",
  screenshot:name+".png",...live,...annotations
 },null,2));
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

test("Campogramas: toda la competición cuenta cada remate una vez y Libia limpia el ámbito anterior",options,async()=>withPage("analisis-partidos.html",async({send,evaluate,wait})=>{
 await wait(ready({selectionCount:9,heatMatches:7,heatActions:9375,shotMatches:2,shotsFor:75,shotsAgainst:0}));
 assert.equal(await evaluate('document.querySelector("#analysisTeam").value'),"");
 assert.equal(await evaluate('document.querySelector("#analysisMode").value'),"all");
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
 await assertHeat(evaluate,expectedHeat(PUNJAB_IDS),"per_match");
 const query=await assertComparison(evaluate);
 assert.equal(query.get("league"),"IND_1_super-league");assert.equal(query.get("season"),"2026/27");assert.equal(query.get("team"),"Punjab FC");
 assert.deepEqual(new Set(query.get("matches").split(",")),new Set(PUNJAB_IDS));assert.equal(query.get("mapBasis"),"per_match");
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),"La vista no desborda horizontalmente a 390px");
 assert.ok(await evaluate('[...document.querySelectorAll("#analysisHeat svg,#analysisMatchList")].every(node=>{const r=node.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})'),"Lista y campo caben en la pantalla");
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
 assert.equal(await evaluate('document.querySelectorAll("#analysisOutput svg").length'),0);
 assert.match(await evaluate('document.querySelector("#analysisHeatSummary").textContent'),/Acciones N\/D/);
 assert.match(await evaluate('document.querySelector("#analysisStatus").textContent'),/validar el mapa del partido 194669/);
 assert.equal(await evaluate('document.querySelector("#analysisRetry").hidden'),false);
 assert.equal(await evaluate('window.__multiMatchQA.requests.filter(url=>url.endsWith("/isl-player-action-heatmaps-194669.json")).length'),1,"El estudio no vuelve a pedir la misma rejilla omitiendo su hash");
},multiMatchSetup({corruptMaps:["194669"]})));
