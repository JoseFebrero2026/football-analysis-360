/* Reloadable public team comparison. Daily results are a navigation-only
 * fixture; collective statistics and goal evidence are unmodified repo files. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {fixture,status}=require("./fixtures/isl-current-results.cjs");
const options={timeout:120000},fields=["compareTeams","compareCompetition","compareSeason"];
const clubs=["Kerala Blasters FC","Punjab FC","Inter Kashi","NorthEast United FC","Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC","Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"];
function setup(){
 const daily=fixture();clubs.forEach((name,index)=>{daily.teams[index+2].team=name;});
 return `(() => {
  const original=window.fetch.bind(window),daily=${JSON.stringify(daily)},dailyStatus=${JSON.stringify(status())};
  const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}}));
  window.__teamContextQABoot=crypto.randomUUID();
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href);
   if(url.origin==="https://raw.githubusercontent.com"&&url.pathname.startsWith("/JoseFebrero2026/football-analysis-360/data/weekly/")){
    if(url.pathname.endsWith("/current/isl-2026-27.json"))return json(daily);
    if(url.pathname.endsWith("/current/isl-2026-27-status.json"))return json(dailyStatus);
    if(url.pathname.endsWith("/live/index.json"))return json({competitions:[{id:"IND_1_super-league",status:"available"},{id:"ESP_1_la-liga",status:"available"}]});
    return Promise.resolve(new Response("Weekly source unavailable in navigation fixture",{status:503}));
   }
   return original(input,init);
  };
 })();`;
}
const select=async(evaluate,id,value)=>evaluate(`(() => {const node=document.getElementById(${JSON.stringify(id)});node.value=${JSON.stringify(value)};node.dispatchEvent(new Event("change",{bubbles:true}));})()`);
const click=async(evaluate,selector)=>evaluate(`document.querySelector(${JSON.stringify(selector)}).click()`);
const pair=async evaluate=>evaluate('["compareClubA","compareClubB"].map(id=>document.getElementById(id).value)');
async function reload(send,evaluate,wait,club){
 const boot=await evaluate("window.__teamContextQABoot");await send("Page.reload",{ignoreCache:true});
 await wait(`window.__teamContextQABoot && window.__teamContextQABoot!==${JSON.stringify(boot)} && document.querySelector("#compareClubA")?.options.length===14 && document.querySelector("#team")?.value===${JSON.stringify(club)} && document.querySelector("#team")?.disabled===false`);
}
async function locationState(evaluate){return new URL(await evaluate("location.href"));}
async function assertPair(evaluate){
 assert.deepEqual(await pair(evaluate),["656","506"]);
 assert.equal(await evaluate('document.querySelector("#comparePrint").disabled'),false);
 assert.equal(await evaluate('document.querySelectorAll("#compareRadar svg polygon").length'),6);
 const url=await locationState(evaluate);
 assert.equal(url.searchParams.get("compareTeams"),"656,506");assert.equal(url.searchParams.get("compareCompetition"),"IND_1_super-league");assert.equal(url.searchParams.get("compareSeason"),"2026/27");
 assert.equal(url.searchParams.get("v"),"context-qa");assert.equal(url.searchParams.get("from"),"piloto-isl");
}

test("Kerala → Bengaluru/Mumbai → analizar A/B conserva club y pareja al recargar y renovar la misma liga",options,async()=>{
 assert.ok(chrome,"Chromium es obligatorio para la aceptación de publicación");
 await withPage("demo-csu5.html?team=Kerala%20Blasters%20FC&v=context-qa&from=piloto-isl#rival",async({send,evaluate,wait})=>{
  await wait('document.querySelector("#compareClubA")?.options.length===14 && document.querySelector("#team")?.value==="Kerala Blasters FC" && document.querySelector("#team")?.disabled===false');
  await click(evaluate,'[data-tab="compare"]');
  await select(evaluate,"compareClubA","656");await select(evaluate,"compareClubB","506");
  await assertPair(evaluate);
  await click(evaluate,"#compareOpenA");
  await wait('document.querySelector("#pane-rival").hidden===false && document.querySelector("#team").value==="Bengaluru FC"');
  assert.equal((await locationState(evaluate)).searchParams.get("team"),"Bengaluru FC");
  await reload(send,evaluate,wait,"Bengaluru FC");
  assert.equal((await locationState(evaluate)).hash,"#rival");
  await click(evaluate,'[data-tab="compare"]');await assertPair(evaluate);
  await wait('document.querySelector("#compareGoalTimeline")?.textContent.includes("Bengaluru FC") && document.querySelector("#compareGoalTimeline")?.textContent.includes("Mumbai City FC")');
  await evaluate("window.FA360TeamCompare.load()");await assertPair(evaluate);
  await click(evaluate,"#compareOpenB");
  await wait('document.querySelector("#team").value==="Mumbai City FC" && document.querySelector("#pane-rival").hidden===false');
  assert.equal((await locationState(evaluate)).searchParams.get("team"),"Mumbai City FC");
  await reload(send,evaluate,wait,"Mumbai City FC");await click(evaluate,'[data-tab="compare"]');await assertPair(evaluate);
  // Manual changes in the same valid ISL selector must not leave the old team in the link either.
  await click(evaluate,'[data-tab="rival"]');await select(evaluate,"team","Kerala Blasters FC");
  assert.equal((await locationState(evaluate)).searchParams.get("team"),"Kerala Blasters FC");
  await click(evaluate,'[data-tab="compare"]');await assertPair(evaluate);
  const directory=path.resolve(__dirname,"../warehouse-qa");await fs.mkdir(directory,{recursive:true});
  const screenshot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  await fs.writeFile(path.join(directory,"isl-team-comparison-context.png"),Buffer.from(screenshot.data,"base64"));
  await select(evaluate,"competition","ESP_1_la-liga");
  assert.deepEqual(await pair(evaluate),["",""]);
  assert.equal(await evaluate('document.querySelector("#comparePrint").disabled'),true);
  assert.equal(await evaluate('document.querySelectorAll("#compareRadar svg").length'),0);
  const cleared=await locationState(evaluate);
  for(const field of [...fields,"team"])assert.equal(cleared.searchParams.has(field),false,field);
  assert.equal(cleared.searchParams.get("v"),"context-qa");assert.equal(cleared.searchParams.get("from"),"piloto-isl");
  await fs.writeFile(path.join(directory,"isl-team-comparison-context.metadata.json"),JSON.stringify({commit:process.env.GITHUB_SHA||null,validation:"passed",comparisonIds:["656","506"],navigationFixture:"Synthetic daily results only; archived collective statistics and goal evidence unchanged",assertions:{canonicalTeamBeforeAnalysis:true,bothSidesSurviveReload:true,pairSurvivesReload:true,pairSurvivesSameLeagueRenewal:true,goalPanelRestored:true,manualRivalSelectionSynchronized:true,otherCompetitionClearsContext:true,unrelatedParametersPreserved:true},browser:"Chromium",nativeSafariVerified:false},null,2)+"\n");
 },setup());
});

test("Un enlace ajeno a ISL o con pareja duplicada queda neutral y no recupera la selección anterior",options,async()=>{
 assert.ok(chrome,"Chromium es obligatorio para la aceptación de publicación");
 const foreign=new URLSearchParams({team:"Kerala Blasters FC",v:"context-qa",from:"piloto-isl",compareTeams:"656,506",compareCompetition:"LBY_1_premier-league",compareSeason:"2026/27"});
 await withPage("demo-csu5.html?"+foreign+"#compare",async({send,evaluate,wait})=>{
  await wait('document.querySelector("#compareClubA")?.options.length===14 && document.querySelector("#compareStatus")?.textContent.includes("no contiene una pareja válida")');
  assert.deepEqual(await pair(evaluate),["",""]);
  assert.equal(await evaluate('document.querySelector("#comparePrint").disabled'),true);
  let url=await locationState(evaluate);for(const field of fields)assert.equal(url.searchParams.has(field),false);
  assert.equal(url.searchParams.get("team"),"Kerala Blasters FC");assert.equal(url.searchParams.get("v"),"context-qa");
  await select(evaluate,"compareClubA","656");await select(evaluate,"compareClubB","506");await assertPair(evaluate);
  assert.doesNotMatch(await evaluate('document.querySelector("#compareStatus").textContent'),/no contiene una pareja válida/);
  url=await locationState(evaluate);url.searchParams.set("compareTeams","656,656");
  const previous=await evaluate("window.__teamContextQABoot");await send("Page.navigate",{url:url.href});
  await wait(`window.__teamContextQABoot && window.__teamContextQABoot!==${JSON.stringify(previous)} && document.querySelector("#compareClubA")?.options.length===14 && document.querySelector("#compareStatus")?.textContent.includes("no contiene una pareja válida")`);
  assert.deepEqual(await pair(evaluate),["",""]);
  assert.equal(await evaluate('document.querySelector("#compareSummary").textContent'),"");
  assert.equal(await evaluate('document.querySelectorAll("#compareRadar svg").length'),0);
  url=await locationState(evaluate);for(const field of fields)assert.equal(url.searchParams.has(field),false);
 },setup());
});
