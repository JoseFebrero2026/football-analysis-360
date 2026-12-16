/* Real archived player maps in real Rival UI. Legacy isolation cases pin the
 * seven-match reviewed catalog; the published-catalog case uses current data.
 * Daily navigation is synthetic. Spatial bytes remain unchanged except for
 * targeted fault responses testing fetch recovery and SHA-256 rejection. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),syncFs=require("node:fs"),path=require("node:path");
const {createHash}=require("node:crypto");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,status}=require("./fixtures/isl-current-results.cjs");
const {catalog,catalogPath,frozenPlayerMapCatalogSetup}=require("./fixtures/isl-player-map-catalog.cjs");
const options={skip:!chrome&&"Requiere Chromium",timeout:120000};
const root=path.resolve(__dirname,"..");
const publishedCatalog=JSON.parse(syncFs.readFileSync(path.join(root,"data/verified/isl-player-map-catalog.json"),"utf8"));
const remainingClubs=["Kerala Blasters FC","Punjab FC","Inter Kashi","NorthEast United FC","Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC","Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"];
function navigationFixture(){
 const data=fixture();remainingClubs.forEach((name,index)=>{data.teams[index+2].team=name});return data;
}
function setup({published=false}={}){
 return (published?"":frozenPlayerMapCatalogSetup())+`(()=>{
  const original=window.fetch.bind(window),daily=${JSON.stringify(navigationFixture())},dailyStatus=${JSON.stringify(status())};
  const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}}));
  window.__expandedMapQA={navigationFixture:true,failPath:null,failedRequests:0,blockedWeekly:0,tamperPath:null,tamperedRequests:0,tamperedJSONEqual:false,tamperedMatchId:null};
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href),qa=window.__expandedMapQA;
   if(url.origin==="https://raw.githubusercontent.com"&&url.pathname.startsWith("/JoseFebrero2026/football-analysis-360/data/weekly/")){
    if(url.pathname.endsWith("/current/isl-2026-27.json"))return json(daily);
    if(url.pathname.endsWith("/current/isl-2026-27-status.json"))return json(dailyStatus);
    if(url.pathname.endsWith("/live/index.json"))return json({competitions:[{id:"IND_1_super-league",status:"available"},{id:"ESP_1_la-liga",status:"available"}]});
    qa.blockedWeekly++;return Promise.resolve(new Response("Weekly unavailable in navigation fixture",{status:503}));
   }
   if(url.origin===location.origin&&qa.failPath===url.pathname){qa.failedRequests++;return Promise.resolve(new Response("Player source deliberately unavailable in acceptance test",{status:503}));}
   if(url.origin===location.origin&&qa.tamperPath===url.pathname)return original(input,init).then(async response=>{
    if(!response.ok)return response;
    // Adding one whitespace byte preserves every JSON field and cell count.
    // Only the HTTP response changes; the real source file is never rewritten.
    const originalText=await response.text(),alteredText=" "+originalText;
    const originalJSON=JSON.parse(originalText),alteredJSON=JSON.parse(alteredText);
    qa.tamperedJSONEqual=JSON.stringify(originalJSON)===JSON.stringify(alteredJSON);
    qa.tamperedMatchId=alteredJSON.isl_match_id;qa.tamperedRequests++;
    return new Response(alteredText,{status:200,headers:{"Content-Type":"application/json"}});
   });
   return original(input,init);
  };
 })();`;
}
function realSample(matchId,club,selectedCatalog=catalog){
 const entry=selectedCatalog.matches.find(item=>item.id===matchId);assert.ok(entry,"La muestra real debe estar catalogada: "+matchId);
 const meta=entry.teams.find(team=>team.name===club);assert.ok(meta,"El club debe participar en la muestra: "+club);
 const bytes=syncFs.readFileSync(path.resolve(root,entry.path));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256,"La prueba usa exactamente los bytes acreditados en el catálogo");
 const doc=JSON.parse(bytes.toString("utf8")),team=doc.teams.find(item=>item.pitchapi_team_id===meta.id);
 assert.ok(team);return {entry,meta,doc,team};
}
async function choose(evaluate,id,value){await evaluate('(()=>{const s=document.getElementById('+JSON.stringify(id)+');s.value='+JSON.stringify(value)+';s.dispatchEvent(new Event("change",{bubbles:true}));})()')}
const ready=(id,club)=>'document.querySelector("#team")?.value==='+JSON.stringify(club)+' && document.querySelector("#fa360IndividualHeat")?.dataset.matchId==='+JSON.stringify(id)+' && document.querySelector("#fa360PlayerHeatSelect")?.disabled===false';
async function assertPlayers(evaluate,sample){
 const actual=await evaluate('[...document.querySelector("#fa360PlayerHeatSelect").options].filter(o=>o.value).map(o=>o.value).sort()');
 assert.deepEqual(actual,sample.team.players.map(p=>p.pitchapi_player_id).sort());
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),sample.doc.official_match_url);
}
async function selectAndCheckMap(evaluate,wait,sample,player){
 await choose(evaluate,"fa360PlayerHeatSelect",player.pitchapi_player_id);
 await wait('!!document.querySelector("#fa360PlayerHeatPitch svg")');
 const text=await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent');
 assert.ok(text.includes(player.name),"Identidad individual ajena a la fuente");
 assert.ok(text.includes(String(player.actions)+" acciones con balón"),"Acciones distintas del registro original");
 assert.ok(text.includes(sample.entry.id),"Falta identificar el partido de la muestra");
 assert.equal(await evaluate('document.querySelectorAll("#fa360PlayerHeatPitch svg rect[fill=\'#ffd46c\']").length'),player.cells.filter(c=>c[2]>0).length);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),sample.doc.official_match_url);
}
async function assertClear(evaluate){
 assert.equal(await evaluate('document.querySelectorAll("#fa360PlayerHeatPitch svg,#fa360PlayerHeatPitchB svg").length'),0);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatComparePanel").hidden'),true);
}

test("Mapas ampliados: Bengaluru, Mumbai y Sporting Club Delhi abren jugadores y fuente del partido real",options,async()=>withPage("demo-csu5.html?team=Bengaluru%20FC#rival",async({evaluate,wait,send})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 const visits=[["Bengaluru FC","194663"],["Mumbai City FC","194663"],["Sporting Club Delhi","194660"]];
 for(const [club,id] of visits){
  const sample=realSample(id,club);
  if(club!==visits[0][0])await choose(evaluate,"team",club);
  await wait(ready(id,club));await assertPlayers(evaluate,sample);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),id);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").value'),"");
  assert.equal(await evaluate('document.querySelectorAll("#fa360PlayerHeatPitch svg,#fa360PlayerHeatPitchB svg").length'),0);
  await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
  if(club==="Bengaluru FC"){
   await evaluate('document.querySelector("#fa360IndividualHeat").scrollIntoView({behavior:"instant",block:"start"})');
   const clip=await evaluate('(()=>{const r=document.querySelector("#fa360IndividualHeat").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');
   const out=path.join(root,"warehouse-qa");await fs.mkdir(out,{recursive:true});
   const image=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip});
   await fs.writeFile(path.join(out,"isl-expanded-player-maps-bengaluru-fixture.png"),Buffer.from(image.data,"base64"));
   await fs.writeFile(path.join(out,"isl-expanded-player-maps-fixture.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,scope:"Real archived player-map evidence; synthetic daily-results fixture used only for navigation controls, not provider freshness",navigationFixture:{source:"tests/fixtures/isl-current-results.cjs",changes:"Eleven unused test club names replaced by current official club labels; original Goa/Odisha synthetic balances unchanged. Other weekly fetches return HTTP503."},screenshot:{file:"isl-expanded-player-maps-bengaluru-fixture.png",scope:"Cropped individual-map panel; no synthetic daily-result balance visible"},evidence:{catalog:catalogPath,path:sample.entry.path,sha256:sample.entry.sha256,officialMatchId:id,providerMatchId:sample.entry.providerMatchId,club,playerId:sample.team.players[0].pitchapi_player_id,playerName:sample.team.players[0].name,actions:sample.team.players[0].actions,bytesModified:false}},null,2));
  }
 }
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));

test("Catálogo publicado: Goa, Punjab y Delhi eligen muestras nuevas sin heredar jugadores del partido anterior",options,async()=>withPage("demo-csu5.html?team=FC%20GOA#rival",async({evaluate,wait,send})=>{
 const imported=JSON.parse(syncFs.readFileSync(path.join(root,"data/audits/isl-player-map-coverage-2026-12-16.json"),"utf8"));
 const newIds=new Set(imported.files.map(file=>file.matchId)),oldIds=new Set(catalog.matches.map(entry=>entry.id));
 const visits=[["FC GOA","FC Goa"],["Punjab FC","Punjab FC"],["Sporting Club Delhi","Sporting Club Delhi"]];
 for(const [index,[uiClub,club]] of visits.entries()){
  const entries=publishedCatalog.matches.filter(entry=>entry.teams.some(team=>team.name===club));
  assert.ok(entries.length>1,club+" debe disponer de varias muestras revisadas");
  if(index)await choose(evaluate,"team",uiClub);
  await wait('document.querySelector("#team")?.value==='+JSON.stringify(uiClub)+' && document.querySelector("#fa360PlayerHeatMatchSelect")?.options.length==='+String(entries.length+1));
  assert.equal(await evaluate('Boolean(window.__frozenPlayerMapCatalog)'),false,"Este recorrido consulta el catálogo publicado sin sustituirlo");
  assert.deepEqual(await evaluate('[...document.querySelector("#fa360PlayerHeatMatchSelect").options].filter(option=>option.value).map(option=>option.value).sort()'),entries.map(entry=>entry.id).sort());
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),"");
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").disabled'),true);
  await assertClear(evaluate);
  const selected=[entries.find(entry=>newIds.has(entry.id)),entries.find(entry=>oldIds.has(entry.id))];
  assert.ok(selected.every(Boolean),club+" conserva una muestra nueva y otra original");
  for(const [sampleIndex,entry] of selected.entries()){
   const sample=realSample(entry.id,club,publishedCatalog);
   await choose(evaluate,"fa360PlayerHeatMatchSelect",entry.id);
   await wait(ready(entry.id,uiClub));await assertClear(evaluate);await assertPlayers(evaluate,sample);
   await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
   await choose(evaluate,"fa360PlayerHeatCompareSelect",sample.team.players[1].pitchapi_player_id);
   await wait('!!document.querySelector("#fa360PlayerHeatPitchB svg") && document.querySelector("#fa360PlayerHeatComparePanel").hidden===false');
   assert.ok((await evaluate('document.querySelector("#fa360PlayerHeatCompareStatus").textContent')).includes("Mismo partido "+entry.id));
   if(index===0&&sampleIndex===0){
    await evaluate('document.querySelector("#fa360IndividualHeat").scrollIntoView({behavior:"instant",block:"start"})');
    const clip=await evaluate('(()=>{const r=document.querySelector("#fa360IndividualHeat").getBoundingClientRect();return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1}})()');
    const out=path.join(root,"warehouse-qa");await fs.mkdir(out,{recursive:true});
    await fs.writeFile(path.join(out,"isl-published-player-maps-goa.png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip})).data,"base64"));
    await fs.writeFile(path.join(out,"isl-published-player-maps-goa.metadata.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,
     scope:"Current local published map catalog and unchanged evidence; synthetic daily-results navigation only",
     catalog:"data/verified/isl-player-map-catalog.json",catalogMatches:publishedCatalog.matches.length,
     path:entry.path,sha256:entry.sha256,officialMatchId:entry.id,providerMatchId:entry.providerMatchId,
     playerIds:sample.team.players.slice(0,2).map(player=>player.pitchapi_player_id),screenshot:"isl-published-player-maps-goa.png"},null,2));
   }
  }
 }
},setup({published:true})));

test("Mapas ampliados: Punjab exige elegir sus dos partidos y limpia ambos jugadores al cambiar de muestra",options,async()=>withPage("demo-csu5.html?team=Punjab%20FC#rival",async({evaluate,wait})=>{
 const samples=[realSample("194672","Punjab FC"),realSample("194648","Punjab FC")];
 await wait('document.querySelector("#team")?.value==="Punjab FC" && document.querySelector("#fa360PlayerHeatMatchSelect")?.options.length===3');
 assert.deepEqual(await evaluate('[...document.querySelector("#fa360PlayerHeatMatchSelect").options].filter(o=>o.value).map(o=>o.value).sort()'),["194648","194672"]);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),"");
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").disabled'),true);
 await assertClear(evaluate);
 for(const [index,sample] of samples.entries()){
  await choose(evaluate,"fa360PlayerHeatMatchSelect",sample.entry.id);
  await wait(ready(sample.entry.id,"Punjab FC"));await assertPlayers(evaluate,sample);
  await assertClear(evaluate);
  await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
  await choose(evaluate,"fa360PlayerHeatCompareSelect",sample.team.players[1].pitchapi_player_id);
  await wait('!!document.querySelector("#fa360PlayerHeatPitchB svg") && document.querySelector("#fa360PlayerHeatComparePanel").hidden===false');
  const comparison=await evaluate('document.querySelector("#fa360PlayerHeatCompareStatus").textContent');
  assert.ok(comparison.includes("Mismo partido "+sample.entry.id));assert.match(comparison,/ESCALA COMÚN/);
  const table=await evaluate('document.querySelector("#fa360PlayerHeatCompareTable").textContent');
  assert.ok(table.includes(sample.team.players[0].name));assert.ok(table.includes(sample.team.players[1].name));
  assert.ok(table.includes(String(sample.team.players[0].actions)));assert.ok(table.includes(String(sample.team.players[1].actions)));
  if(index===1)assert.doesNotMatch(comparison,/194672/);
 }
 await choose(evaluate,"fa360PlayerHeatMatchSelect","");
 await wait('document.querySelector("#fa360PlayerHeatSelect").disabled');await assertClear(evaluate);
},setup()));

test("Mapas ampliados: un cambio de temporada o competición elimina la evidencia y no recupera selecciones antiguas",options,async()=>withPage("demo-csu5.html?team=Sporting%20Club%20Delhi#rival",async({evaluate,wait})=>{
 const sample=realSample("194660","Sporting Club Delhi");
 await wait(ready(sample.entry.id,"Sporting Club Delhi"));
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
 await choose(evaluate,"fa360PlayerHeatCompareSelect",sample.team.players[1].pitchapi_player_id);
 await wait('!!document.querySelector("#fa360PlayerHeatPitchB svg")');
 await evaluate('document.querySelector("#team").dataset.season="2021/22"');
 await wait('document.querySelector("#fa360PlayerHeatSelect").disabled');await assertClear(evaluate);
 assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/N\/D/);
 await evaluate('document.querySelector("#team").dataset.season="2026/27"');
 await wait(ready(sample.entry.id,"Sporting Club Delhi"));await assertClear(evaluate);
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
 await choose(evaluate,"competition","ESP_1_la-liga");
 await wait('document.querySelector("#fa360PlayerHeatSelect").disabled');await assertClear(evaluate);
 assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/N\/D/);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").hasAttribute("href") && !document.querySelector("#fa360PlayerHeatSource").hidden'),false);
},setup()));

test("Mapas ampliados: una fuente inaccesible retira el mapa previo y reintentar recupera solo el partido elegido",options,async()=>withPage("demo-csu5.html?team=Mumbai%20City%20FC#rival",async({evaluate,wait})=>{
 const sample=realSample("194663","Mumbai City FC"),sourcePath=new URL(sample.entry.path,"http://localhost/").pathname;
 await wait(ready(sample.entry.id,"Mumbai City FC"));
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
 await choose(evaluate,"fa360PlayerHeatCompareSelect",sample.team.players[1].pitchapi_player_id);
 await wait('!!document.querySelector("#fa360PlayerHeatPitchB svg")');
 await evaluate('window.__expandedMapQA.failPath='+JSON.stringify(sourcePath)+';void window.FA360PlayerHeatmaps.refresh()');
 await wait('window.__expandedMapQA.failedRequests>0 && document.querySelector("#fa360PlayerHeatRetry")?.hidden===false');
 await assertClear(evaluate);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").disabled'),true);
 assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/N\/D/);
 assert.ok(!(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent')).includes(sample.team.players[0].name));
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").hasAttribute("href") && !document.querySelector("#fa360PlayerHeatSource").hidden'),false);
 await evaluate('window.__expandedMapQA.failPath=null;document.querySelector("#fa360PlayerHeatRetry").click()');
 await wait(ready(sample.entry.id,"Mumbai City FC"));await assertClear(evaluate);await assertPlayers(evaluate,sample);
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[1]);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatRetry").hidden'),true);
},setup()));


test("Mapas ampliados: rechaza bytes alterados aunque el JSON sea idéntico y recupera la muestra original tras reintentar",options,async()=>withPage("demo-csu5.html?team=Bengaluru%20FC#rival",async({evaluate,wait})=>{
 const sample=realSample("194663","Bengaluru FC"),sourcePath=new URL(sample.entry.path,"http://localhost/").pathname;
 await wait(ready(sample.entry.id,"Bengaluru FC"));
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[0]);
 await choose(evaluate,"fa360PlayerHeatCompareSelect",sample.team.players[1].pitchapi_player_id);
 await wait('!!document.querySelector("#fa360PlayerHeatPitchB svg") && document.querySelector("#fa360PlayerHeatComparePanel").hidden===false');
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),sample.doc.official_match_url);
 await evaluate('window.__expandedMapQA.tamperPath='+JSON.stringify(sourcePath)+';void window.FA360PlayerHeatmaps.refresh()');
 await wait('window.__expandedMapQA.tamperedRequests>0 && document.querySelector("#fa360PlayerHeatRetry")?.hidden===false');
 assert.equal(await evaluate('window.__expandedMapQA.tamperedJSONEqual'),true,"La respuesta alterada debe seguir siendo el mismo JSON válido; falla su huella, no sus datos");
 assert.equal(await evaluate('window.__expandedMapQA.tamperedMatchId'),sample.entry.id);
 assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/N\/D.*huella.*no coincide/);
 await assertClear(evaluate);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSelect").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCompareSelect").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCompareTable").childElementCount'),0);
 assert.equal(await evaluate('document.querySelector("#fa360IndividualHeat").dataset.matchId??null'),null);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").hasAttribute("href")'),false);
 await evaluate('window.__expandedMapQA.tamperPath=null;document.querySelector("#fa360PlayerHeatRetry").click()');
 await wait(ready(sample.entry.id,"Bengaluru FC"));
 await assertClear(evaluate);await assertPlayers(evaluate,sample);
 await selectAndCheckMap(evaluate,wait,sample,sample.team.players[1]);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),sample.entry.id);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatSource").hidden'),false);
 assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatRetry").hidden'),true);
},setup()));
