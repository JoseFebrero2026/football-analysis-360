/* Real archived goalkeeper observations. These checks do not recapture live ISL tables. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {createHash}=require("node:crypto");
const {readFileSync}=require("node:fs");
const {chrome,withPage}=require("./helpers/browser.cjs");
const snapshotPath="data/verified/isl-player-metrics-2026-12-11.json";
const snapshotBytes=readFileSync(path.join(__dirname,"..",snapshotPath));
const snapshot=JSON.parse(snapshotBytes),ids=["55664","176157","19153"];
const pinnedManifest={schema:"fa360.isl.player-metrics-manifest-v1",competition:snapshot.competition,season:snapshot.season,
 path:"./"+snapshotPath,snapshot_date:snapshot.snapshot_date,checked_at:snapshot.checked_at,results_cutoff:snapshot.results_cutoff};
const setup=`const originalFetch=window.fetch.bind(window);window.fetch=(...args)=>String(args[0]).includes("isl-player-metrics-current.json")?Promise.resolve(new Response(${JSON.stringify(JSON.stringify(pinnedManifest))},{status:200,headers:{"Content-Type":"application/json"}})):originalFetch(...args);`;

async function saveEvidence(send,evaluate,label,width,route){
 // Full-page CDP captures hide the viewport scrollbar. Apply that state before
 // measuring, otherwise the wider layout can reflow text underneath an old clip.
 await send("Emulation.setScrollbarsHidden",{hidden:true});
 try{
 await evaluate('(async()=>{await document.fonts.ready;document.querySelector(".icp-scatter").scrollIntoView({block:"start"});await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))})()');
 const union=await evaluate('(()=>{const rects=[".icp-scatter",".icp-comparison"].map(selector=>document.querySelector(selector).getBoundingClientRect());return {left:Math.floor(Math.min(...rects.map(rect=>rect.left))+scrollX),top:Math.floor(Math.min(...rects.map(rect=>rect.top))+scrollY),right:Math.ceil(Math.max(...rects.map(rect=>rect.right))+scrollX),bottom:Math.ceil(Math.max(...rects.map(rect=>rect.bottom))+scrollY)}})()');
 const layout=await send("Page.getLayoutMetrics"),bounds=layout.cssContentSize||layout.contentSize;
 const x=Math.max(bounds.x,union.left),y=Math.max(bounds.y,union.top);
 const clip={x,y,width:Math.min(bounds.x+bounds.width,union.right)-x,height:Math.min(bounds.y+bounds.height,union.bottom)-y,scale:1};
 const directory=process.env.FA360_DEMO_EVIDENCE||path.join(__dirname,"../warehouse-qa"),name="isl-goalkeepers-"+label;
 await fs.mkdir(directory,{recursive:true});
 await fs.writeFile(path.join(directory,name+".png"),Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip})).data,"base64"));
 await fs.writeFile(path.join(directory,name+".metadata.json"),JSON.stringify({
  schema:"fa360.isl.goalkeeper-browser-evidence-v1",commit:process.env.GITHUB_SHA||null,
  evidence:"real repository observations; no synthetic player statistics; pinned manifest for this dated regression",
  input_snapshot:snapshotPath,input_sha256:createHash("sha256").update(snapshotBytes).digest("hex"),
  acquisition_checked_at:snapshot.checked_at,results_cutoff:snapshot.results_cutoff,
  category_checked_at:Object.fromEntries(["saves","clean_sheets"].map(key=>[key,snapshot.sources[key].checked_at])),
  route,viewport:{width,height:1100},browser:"Chromium via CDP",selected_ids:ids,
  screenshot_clip:clip,capture_scrollbars_hidden:true,
  chart:{x:"saves",y:"clean_sheets",published_pairs:13,goalkeepers_with_either_metric:19,missing_pairs:6},
  assertions:{missing_clean_sheets_remain_ND:true,source_dates_visible:true,selection_preserved_when_filtered:true,page_has_no_horizontal_overflow:true},
  artifacts:[name+".png"]
 },null,2)+"\n");
 }finally{
  await send("Emulation.setScrollbarsHidden",{hidden:false});
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))');
 }
}

for(const [width,label,route] of [[1440,"desktop","scouting.html"],[390,"mobile","directorio-jugadores.html?metric=saves&compare="+ids.join("%2C")]]){
 test("Porteros reales: acceso, pares documentados, N/D y selección · "+label,
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage(route,async({send,evaluate,wait})=>{
  await send("Emulation.setDeviceMetricsOverride",{width,height:1100,deviceScaleFactor:1,mobile:false});
  await wait('document.querySelector(".icp-status")?.textContent.includes("254 jugadores")');
  if(label==="desktop"){
   // Entering the goalkeeper view must clear incompatible field-player filters.
   await evaluate('document.querySelector("#icp-club").value="496";document.querySelector("#icp-club").dispatchEvent(new Event("change"));document.querySelector("#icp-query").value="Chiki";document.querySelector("#icp-query").dispatchEvent(new Event("input"));document.querySelector("#icp-position").value="FWD";document.querySelector("#icp-position").dispatchEvent(new Event("change"));document.querySelector(".icp-goalkeepers-mode").click()');
   assert.deepEqual(await evaluate('["club","query","position"].map(key=>document.querySelector("#icp-"+key).value)'),["","",""]);
  }
  await wait('document.querySelector(".icp-scatter-status")?.textContent.includes("13 de 19")');
  assert.equal(await evaluate('document.querySelector(".icp-scatter").open'),true);
  assert.deepEqual(await evaluate('[...document.querySelector("#icp-metric").options].map(option=>option.value)'),["saves","clean_sheets"]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-scatter-controls [data-axis]")].map(select=>select.value)'),["saves","clean_sheets"]);
  assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-point").length'),13);
  assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/6 sin alguna cifra; 0 con PJ distintos/);
  assert.match(await evaluate('document.querySelector(".icp-scatter .icp-note").textContent'),/11\/12\/2026/);
  if(label==="desktop"){
   for(const [coordinate,id] of [["33,4","55664"],["39,1","176157"]]){
    await evaluate(`(()=>{const point=document.querySelector('.icp-scatter-point[data-coordinate="${coordinate}"]');point.focus();point.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));document.querySelector('.icp-scatter-detail [data-scatter-player-id="${id}"]').click()})()`);
   }
  }
  // A goalkeeper absent from the clean-sheet table remains selectable with N/D.
  await evaluate('document.querySelector("#icp-query").value="19153";document.querySelector("#icp-query").dispatchEvent(new Event("input"))');
  if(label==="desktop")await evaluate('document.querySelector(\'.icp-list button[data-player-id="19153"]\').click()');
  await evaluate('document.querySelector("#icp-metric").value="clean_sheets";document.querySelector("#icp-metric").dispatchEvent(new Event("change"))');
  assert.deepEqual(await evaluate('[...document.querySelector(\'.icp-list tr[data-player-id="19153"]\').cells].slice(2,4).map(cell=>cell.textContent)'),["N/D","N/D"]);
  assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),3);
  assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/0 de 1/);
  await evaluate('document.querySelector("#icp-query").value="";document.querySelector("#icp-query").dispatchEvent(new Event("input"))');
  await wait('document.querySelector(".icp-scatter-status").textContent.includes("13 de 19")');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-reading-card")].map(card=>card.dataset.focus)'),["goalkeeping"]);
  const rows=await evaluate('[...document.querySelectorAll(".icp-comparison table tbody tr")].map(row=>[...row.cells].map((cell,index)=>index?cell.textContent:cell.firstChild.textContent))');
  assert.deepEqual(rows,[
   ["Paradas","33 · 9 PJ","39 · 8 PJ","18 · 6 PJ"],
   ["Porterías a cero","4 · 9 PJ","1 · 8 PJ","N/D"],
   ["Minutos acreditados","N/D","N/D","N/D"]
  ]);
  assert.match(await evaluate('document.querySelector(".icp-reading-sources").textContent'),/11\/12\/2026/);
  assert.ok(await evaluate('!!document.querySelector(".icp-report-open")'));
  assert.equal(await evaluate('new URL(location.href).searchParams.get("metric")'),"clean_sheets");
  assert.deepEqual(await evaluate('new URL(location.href).searchParams.get("compare").split(",")'),ids);
  assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),"La tabla puede desplazarse dentro de su contenedor; la página no desborda");
  await saveEvidence(send,evaluate,label,width,route);
  // Returning to the general collection restores all categories without discarding selection.
  await evaluate('document.querySelector(".icp-all-mode").click()');
  assert.deepEqual(await evaluate('[...document.querySelector("#icp-metric").options].map(option=>option.value)'),["goals","assists","shots","chances_created","saves","clean_sheets"]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-scatter-controls [data-axis]")].map(select=>select.value)'),["shots","chances_created"]);
  assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'),3);
  assert.match(await evaluate('document.querySelector(".icp-count").textContent'),/254 jugadores/);
  if(label==="desktop"){
   // Goalkeepers also retain their verified field observations in the general view.
   await evaluate('document.querySelector(".icp-clear").click()');
   for(const id of ["55664","26757"]){
    await evaluate(`document.querySelector("#icp-query").value=${JSON.stringify(id)};document.querySelector("#icp-query").dispatchEvent(new Event("input"));document.querySelector('.icp-list button[data-player-id="${id}"]').click()`);
   }
   await evaluate('document.querySelector("#icp-query").value="";document.querySelector("#icp-query").dispatchEvent(new Event("input"));document.querySelector("#icp-metric").value="chances_created";document.querySelector("#icp-metric").dispatchEvent(new Event("change"))');
   assert.equal(await evaluate('document.querySelector(".icp-comparison>h4").textContent'),"Ocasiones creadas · totales publicados");
   assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bars .icp-bar-row")].map(row=>[row.querySelector("span").textContent,row.querySelector("strong").textContent])'),[["Gurmeet Singh","1 · 9 PJ"],["Vishal Kaith","2 · 9 PJ"]]);
   assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-comparison table tbody tr")].map(row=>row.cells[0].firstChild.textContent)'),["Goles","Asistencias","Remates","Ocasiones creadas","Paradas","Porterías a cero","Minutos acreditados"]);
   assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-reading-card")].map(card=>card.dataset.focus)'),["finishing","creation","goalkeeping"]);
   assert.ok(await evaluate('!!document.querySelector(".icp-report-open")'));
  }
 },setup));
}
