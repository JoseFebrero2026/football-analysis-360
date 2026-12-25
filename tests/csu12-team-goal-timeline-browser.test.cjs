/* CSU12 - Prueba real de los goles por franjas y cobertura en Chromium. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const goals=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/verified/isl-goal-events-2026-12-22.json"),"utf8"));
const manifest=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/verified/isl-club-totals-current.json"),"utf8"));
const snapshot=JSON.parse(fs.readFileSync(path.join(__dirname,"..",manifest.path),"utf8"));

async function assertCommonScale(evaluate){
 const values=await evaluate('[...document.querySelectorAll("#compareGoalTimeline .compare-goal-value")].map(row=>({amount:Number(row.lastElementChild.textContent),width:parseFloat(row.querySelector(".compare-goal-fill").style.width)}))');
 const maximum=Math.max(1,...values.map(x=>x.amount));
 for(const {amount,width} of values)assert.ok(Math.abs(width-100*amount/maximum)<=.01,"Todos los goles deben utilizar la misma escala");
 return values;
}

test("Comparativa ISL muestra goles por franjas y cobertura completa, sin extrapolar",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("demo-csu5.html#compare",async({wait,evaluate})=>{
  await wait('document.querySelector("#compareClubA")?.options.length===14');
  await evaluate('document.querySelector("#compareClubA").value="1499";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await evaluate('document.querySelector("#compareClubB").value="504";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('document.querySelectorAll("#compareGoalTimeline .compare-goal-team").length===2');
  const text=await evaluate('document.querySelector("#compareGoalTimeline").textContent');
  assert.match(text,/Odisha FC/);
  assert.match(text,/8\/8 partidos/);
  assert.match(text,/NorthEast United FC/);
  const northEastGames=goals.matches.filter(m=>[m.home,m.away].includes("NorthEast United FC")).length;
  assert.ok(text.includes(northEastGames+"/10 partidos"));
  assert.ok(text.includes("Fuente: "+goals.matches.length+" partidos con ficha oficial de gol"));
  assert.match(text,/Escala común para ambos equipos/);
  assert.doesNotMatch(text,/MUESTRA PARCIAL/);
  assert.match(text,/Ambos conjuntos disponen/);
  assert.equal(await evaluate('document.querySelectorAll("#compareGoalTimeline .compare-goal-bin").length'),12);
  const values=await assertCommonScale(evaluate);
  assert.ok(values.some(x=>x.amount===1)&&values.some(x=>x.amount===3),"La prueba necesita clubes con distintos máximos para detectar escalas independientes");
  await evaluate('document.querySelector("#compareClubA").value="1102";document.querySelector("#compareClubA").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#compareGoalTimeline").textContent.includes("East Bengal FC")');
  assert.match(await evaluate('document.querySelector("#compareGoalTimeline").textContent'),/8\/8 partidos/);
  assert.equal(await evaluate('document.querySelectorAll("#compareGoalTimeline .compare-goal-team")[0].querySelectorAll(".compare-goal-bin").length'),6);
  assert.equal(await evaluate('document.querySelectorAll("#compareGoalTimeline .compare-goal-team")[1].querySelectorAll(".compare-goal-bin").length'),6);
  await assertCommonScale(evaluate);
  await evaluate('document.querySelector("#compareClubA").value="496";document.querySelector("#compareClubB").value="1499";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#compareGoalTimeline").textContent.includes("10/10 partidos")');
  const complete=await evaluate('document.querySelector("#compareGoalTimeline").textContent');
  assert.match(complete,/8\/8 partidos/);
  assert.ok((await evaluate('document.querySelector("#compareStatus").textContent')).includes(snapshot.results_cutoff.split("-").reverse().join("/")));
  const current=await evaluate('[...document.querySelectorAll("#compareSummary .compare-team")].map(t=>[...t.querySelectorAll(".compare-indicator")].map(n=>[n.querySelector("small").textContent,n.querySelector("strong").textContent]))');
  const goa=snapshot.clubs.find(c=>c.isl_club_id==="496"),odisha=snapshot.clubs.find(c=>c.isl_club_id==="1499");
  assert.deepEqual(current[0].find(x=>x[0]==="PJ"),["PJ",String(goa.played)]);
  assert.deepEqual(current[0].find(x=>x[0]==="Puntos"),["Puntos",String(goa.points)]);
  assert.deepEqual(current[1].find(x=>x[0]==="PJ"),["PJ",String(odisha.played)]);
  assert.match(complete,/corte 2026-12-22/);

  assert.match(complete,/Ambos conjuntos disponen de la cronología completa/);
  assert.doesNotMatch(complete,/MUESTRA PARCIAL/);
  await assertCommonScale(evaluate);
 }));

test("El contador se obtiene del archivo cargado y un club sin fichas conserva N/D",
 {skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>{
  const subset={...goals,matches:goals.matches.filter(m=>[m.home,m.away].includes("Odisha FC")&&![m.home,m.away].includes("East Bengal FC"))};
  const init='window.__goalsSubsetRequests=0;const originalFetch=window.fetch;window.fetch=async(...args)=>{if(String(args[0]).includes("isl-goal-events-2026-12-22.json")){window.__goalsSubsetRequests++;return new Response('+JSON.stringify(JSON.stringify(subset))+',{status:200,headers:{"Content-Type":"application/json"}})}return originalFetch(...args)};';
  await withPage("demo-csu5.html#compare",async({wait,evaluate})=>{
   await wait('document.querySelector("#compareClubA")?.options.length===14');
   await evaluate('document.querySelector("#compareClubA").value="1499";document.querySelector("#compareClubB").value="1102";document.querySelector("#compareClubB").dispatchEvent(new Event("change"))');
   await wait('document.querySelectorAll("#compareGoalTimeline .compare-goal-team").length===2');
   const text=await evaluate('document.querySelector("#compareGoalTimeline").textContent');
   assert.ok(await evaluate('window.__goalsSubsetRequests>0'),"La prueba debe sustituir la respuesta de goles antes de evaluar el contador");
   assert.ok(text.includes("Fuente: "+subset.matches.length+" partidos con ficha oficial de gol"),text);
   assert.match(text,/8\/8 partidos/);
   assert.match(text,/0\/8 partidos/);
   assert.match(text,/N\/D/);
   assert.equal(await evaluate('document.querySelectorAll("#compareGoalTimeline .compare-goal-bin").length'),6);
   await assertCommonScale(evaluate);
  },init);
 });
