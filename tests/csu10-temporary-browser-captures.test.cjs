/* CSU10 visual QA. Captures REAL Chrome rendering of published page files.
 * Transient QA branch; screenshots are emitted as JPEG to inspection logs only.
 */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const fs=require("node:fs");
const path=require("node:path");
const cases=[
 {name:"BENGALURU",team:"Bengaluru FC",expect:"aggregate"},
 {name:"ODISHA",team:"Odisha FC",expect:"spatial"},
 {name:"GOA",team:"FC GOA",expect:"spatial"},
 {name:"MUMBAI",team:"Mumbai City FC",expect:"aggregate"}
];
for(const t of cases)test("CSU10 captura visual REAL "+t.name,
 {skip:!chrome&&"Chromium no disponible",timeout:90000},
 async()=>withPage("demo-csu5.html?team="+encodeURIComponent(t.team)+"#rival",async({wait,evaluate,send})=>{
  await wait('document.querySelector("#team")?.value==='+JSON.stringify(t.team)+' && document.querySelector("#team").dataset.season==="2026/27"');
  await wait('!!document.querySelector("#rivalReportClubBadge img") && !!document.querySelector("#rivalVisualStatus")');
  if(t.expect==="aggregate")await wait('!document.querySelector("#rivalAggregateDashboard").hidden && document.querySelectorAll("#rivalAggregateDashboard .rival-aggregate-card").length===4');
  else await wait('!document.querySelector(".rival-visual-grid").hidden && !!document.querySelector("#currentHeat svg")');
  const metrics=await evaluate('JSON.stringify({name:document.querySelector("#team").value,gridHidden:document.querySelector(".rival-visual-grid").hidden,statisticsHidden:document.querySelector("#rivalAggregateDashboard").hidden,shield:document.querySelector("#rivalReportClubBadge img").getAttribute("src"),shieldWidth:document.querySelector("#rivalReportClubBadge img").getBoundingClientRect().width,shieldHeight:document.querySelector("#rivalReportClubBadge img").getBoundingClientRect().height,colour:getComputedStyle(document.documentElement).getPropertyValue("--club-primary").trim(),data:document.querySelector("#rivalVisualStatus").textContent})');
  console.log("CSU10_VISUAL_METRICS_"+t.name+":"+metrics);
  await evaluate('document.querySelector("#rivalVisualReport").scrollIntoView({block:"start"});window.scrollBy(0,-15)');
  await new Promise(resolve=>setTimeout(resolve,450));
  const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  assert.ok(shot.data.length>2000);
  const folder=path.resolve(__dirname,"../warehouse-qa");
  fs.mkdirSync(folder,{recursive:true});
  const target=path.join(folder,"csu10-visual-"+t.name.toLowerCase()+".png");
  fs.writeFileSync(target,Buffer.from(shot.data,"base64"));
  console.log("CSU10_VISUAL_FILE:"+target);
  if(["BENGALURU","ODISHA","GOA"].includes(t.name)){
    const thumbnail=await send("Page.captureScreenshot",{format:"jpeg",quality:52,captureBeyondViewport:false});
    console.log("CSU10_PREVIEW_B64_"+t.name+":"+thumbnail.data);
  }
 }));
