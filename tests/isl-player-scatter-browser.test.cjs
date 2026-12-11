/* Real scouting/directory pages, pinned verified snapshot and actual pointer hit testing. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs/promises"),path=require("node:path");
const {readFileSync}=require("node:fs");
const {chrome,withPage}=require("./helpers/browser.cjs");
const snapshot=JSON.parse(readFileSync(path.join(__dirname,"../data/verified/isl-player-metrics-2026-12-10.json"),"utf8"));
const sergio=snapshot.players.find(player=>player.name==="Sergio Llamas Pardo");
// Pin the real file through its manifest, so later weekly updates do not alter this regression case.
const pinnedManifest={schema:"fa360.isl.player-metrics-manifest-v1",competition:snapshot.competition,season:snapshot.season,
 path:"./data/verified/isl-player-metrics-2026-12-10.json",snapshot_date:snapshot.snapshot_date,checked_at:snapshot.checked_at,results_cutoff:snapshot.results_cutoff};
const setup=`const originalFetch=window.fetch.bind(window);window.fetch=(...args)=>String(args[0]).includes("isl-player-metrics-current.json")?Promise.resolve(new Response(${JSON.stringify(JSON.stringify(pinnedManifest))},{status:200,headers:{"Content-Type":"application/json"}})):originalFetch(...args);`;

for(const [route,width,label] of [["scouting.html",1440,"desktop"],["directorio-jugadores.html",390,"mobile"]]){
 test("Dispersión real: selección exacta entre escudos cercanos y filtrado · "+label,
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage(route,async({send,evaluate,wait})=>{
  await send("Emulation.setDeviceMetricsOverride",{width,height:1100,deviceScaleFactor:1,mobile:false});
  await wait('document.querySelector(".icp-status")?.textContent.includes("239 jugadores")');
  await evaluate('document.querySelector(".icp-scatter summary").click()');
  await wait('document.querySelectorAll(".icp-scatter-point").length===99');
  assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/181 de 239/);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-scatter-controls [data-axis]")].map(select=>select.value)'),["shots","chances_created"]);

  const denseSize=await evaluate('Number(document.querySelector(\'.icp-scatter-point[data-coordinate="5,4"] image\').getAttribute("width"))');
  assert.ok(denseSize>0&&denseSize<10,"El escudo se reduce cuando el siguiente punto está a 12 unidades SVG");
  assert.ok(await evaluate(`(()=>{
   const points=[...document.querySelectorAll(".icp-scatter-point")].map(g=>({m:g.transform.baseVal.consolidate().matrix,r:Number(g.querySelector(".icp-scatter-dot").getAttribute("r"))}));
   return points.every((p,i)=>points.slice(i+1).every(q=>p.r+q.r+3<=Math.hypot(p.m.e-q.m.e,p.m.f-q.m.f)+0.001));
  })()`),"Las decoraciones dejan espacio incluso con el borde de selección");

  // Dispatch a genuine browser pointer at Llamas's centre. An overlapping neighbour's
  // transparent hit area must not change the selected identity.
  await evaluate('document.querySelector(\'.icp-scatter-point[data-coordinate="5,4"]\').scrollIntoView({block:"center",inline:"center"})');
  const centre=await evaluate('(()=>{const m=document.querySelector(\'.icp-scatter-point[data-coordinate="5,4"]\').getScreenCTM();return {x:m.e,y:m.f}})()');
  assert.ok(centre.x>=0&&centre.x<width&&centre.y>=0&&centre.y<1100);
  await send("Input.dispatchMouseEvent",{type:"mouseMoved",...centre});
  await send("Input.dispatchMouseEvent",{type:"mousePressed",...centre,button:"left",clickCount:1});
  await send("Input.dispatchMouseEvent",{type:"mouseReleased",...centre,button:"left",clickCount:1});
  assert.equal(await evaluate('document.querySelector(".icp-scatter-detail [data-scatter-player-id]").dataset.scatterPlayerId'),sergio.isl_player_id);
  assert.doesNotMatch(await evaluate('document.querySelector(".icp-scatter-detail").textContent'),/Manuel Ignacio Iriondo/);
  assert.equal(await evaluate('document.activeElement.dataset.coordinate'),"5,4");

  // Keyboard activation stays with the focused group, independently of pointer geometry.
  await evaluate('const neighbour=document.querySelector(\'.icp-scatter-point[data-coordinate="6,4"]\');neighbour.focus();neighbour.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}))');
  assert.match(await evaluate('document.querySelector(".icp-scatter-detail").textContent'),/Manuel Ignacio Iriondo/);
  await evaluate('const origin=document.querySelector(\'.icp-scatter-point[data-coordinate="5,4"]\');origin.focus();origin.dispatchEvent(new KeyboardEvent("keydown",{key:" ",bubbles:true}))');
  assert.equal(await evaluate('document.querySelector(".icp-scatter-detail [data-scatter-player-id]").dataset.scatterPlayerId'),sergio.isl_player_id);
  assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));

  await evaluate('document.querySelector(".icp-scatter").scrollIntoView({block:"start"})');
  const clip=await evaluate('(()=>{const r=document.querySelector(".icp-scatter").getBoundingClientRect();return {x:Math.max(0,r.left+scrollX),y:Math.max(0,r.top+scrollY),width:Math.ceil(r.width),height:Math.ceil(r.height),scale:1}})()');
  const directory=process.env.FA360_DEMO_EVIDENCE||path.join(__dirname,"../warehouse-qa");
  await fs.mkdir(directory,{recursive:true});
  const png=Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip})).data,"base64");
  await fs.writeFile(path.join(directory,"isl-player-scatter-"+label+".png"),png);

  // Filtering changes available room and marker size, never the numerical coordinates.
  await evaluate('document.querySelector("#icp-query").value='+JSON.stringify(sergio.isl_player_id)+';document.querySelector("#icp-query").dispatchEvent(new Event("input"))');
  assert.equal(await evaluate('document.querySelectorAll(".icp-scatter-point").length'),1);
  assert.equal(await evaluate('document.querySelector(".icp-scatter-point").dataset.coordinate'),"5,4");
  assert.ok(await evaluate('Number(document.querySelector(".icp-scatter-point image").getAttribute("width"))')>denseSize);
  assert.match(await evaluate('document.querySelector(".icp-scatter-status").textContent'),/1 de 1/);
 },setup));
}
