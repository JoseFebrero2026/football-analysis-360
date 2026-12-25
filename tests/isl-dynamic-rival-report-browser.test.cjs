/* The browser must show the exact selected club, and its PDF must retain
 * real source references, all three pitch types and no archived statistics. */
const test=require("node:test"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const fs=require("node:fs/promises"),path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");
const options={skip:!chrome&&"Requires Chromium",timeout:120000};
const route="informe-rival-isl.html?team="+encodeURIComponent("FC Goa")+"&match=194669";
const settled='document.querySelector("#report")?.dataset.teamId==="496" && document.querySelectorAll(".dossier-page").length===6 && !document.querySelector("#printReport").disabled';
test("Informe multiclub: fuente oficial, redes, remates, tres carriles y PDF imprimible sin mezclar temporada",options,async()=>withPage(route,async({send,evaluate,wait})=>{
 await wait(settled);
 const initial=await evaluate('({name:document.title,match:document.querySelector("#report").dataset.matchId,shots:document.querySelector("#report").dataset.shotCount,pages:document.querySelectorAll(".dossier-page").length,fields:document.querySelectorAll(".dossier-page svg").length,lanes:[...document.querySelectorAll(".lane span")].map(x=>x.textContent),links:[...document.querySelectorAll("#report a")].map(x=>x.href),text:document.querySelector("#report").textContent})');
 assert.equal(initial.match,"194669");assert.equal(initial.pages,6);
 assert.ok(initial.fields>=3,"Red, mapas y disparos conservan coordenadas");
 assert.deepEqual(initial.lanes,["Banda izquierda","Carril central","Banda derecha"]);
 assert.match(initial.text,/NODOS|Nodos/);
 assert.match(initial.text,/primera sustitución/);
 assert.ok(initial.links.some(x=>x.includes("/matchcentre/194669")));
 assert.doesNotMatch(initial.text,/ISL 2021\/22|StatsBomb/);
 assert.ok(initial.shots>0);
 const printed=await send("Page.printToPDF",{preferCSSPageSize:true,printBackground:true});
 const pdf=Buffer.from(printed.data,"base64"),info=execFileSync("pdfinfo",["-"],{input:pdf,encoding:"utf8"});
 const pages=Number(info.match(/^Pages:\s*(\d+)/m)?.[1]);
 assert.equal(pages,6,"Cada bloque profesional cabe en una sola página A4 horizontal");
 const content=execFileSync("pdftotext",["-layout","-","-"],{input:pdf,encoding:"utf8"});
 for(const name of ["FC Goa","Construcción y circulación","Finalización","Banda izquierda","Banda derecha","Remates en contra","Fuente","Evidencia"])
  assert.ok(content.includes(name),"PDF sin "+name);
 assert.doesNotMatch(content,/2021\/22|StatsBomb|Portada/);
 const files=path.join(__dirname,"../warehouse-qa");await fs.mkdir(files,{recursive:true});
 await fs.writeFile(path.join(files,"isl-dynamic-rival-goa.pdf"),pdf);
 await fs.writeFile(path.join(files,"isl-dynamic-rival-goa.metadata.json"),JSON.stringify({name:"FC Goa",match:"194669",pages,sourceCutoff:"2026-12-14"},null,2));
 await evaluate('document.querySelector("#team").value="Odisha FC";document.querySelector("#team").dispatchEvent(new Event("change",{bubbles:true}))');
 await wait('document.querySelector("#report")?.dataset.teamId==="1499" && !document.querySelector("#printReport").disabled');
 const newTeam=await evaluate('({id:document.querySelector("#report").dataset.teamId,title:document.title,href:location.search,rows:document.querySelectorAll(".dossier-page").length,text:document.querySelector("#report").textContent})');
 assert.equal(newTeam.id,"1499");assert.match(newTeam.title,/Odisha/);
 assert.equal(newTeam.rows,6);assert.match(newTeam.href,/Odisha/);
 assert.doesNotMatch(newTeam.text,/FC Goa · ISL 2021\/22/);
 const unknown=await evaluate('new URL("./informe-rival-isl.html?team=FC+Goa&match=7777777",location.href).href');
 assert.ok(unknown.includes("7777777"));
}));
test("Informe de rival: un mapa cuyo SHA no coincide no permite imprimir",options,async()=>withPage(route,async({evaluate,wait})=>{
 await wait('document.querySelector("#reportStatus")?.textContent.includes("Informe no disponible")');
 assert.equal(await evaluate('document.querySelector("#printReport").disabled'),true);
 assert.equal(await evaluate('document.querySelectorAll(".dossier-page").length'),0);
 assert.match(await evaluate('document.querySelector("#reportStatus").textContent'),/información contradictoria/i);
}, `const originalFetch=window.fetch.bind(window);
window.fetch=(input,init)=>String(input).includes("isl-player-action-heatmaps-194669.json")
 ? originalFetch(input,init).then(async response=>new Response((await response.text())+" ",{status:200,headers:{"Content-Type":"application/json"}}))
 : originalFetch(input,init);`));

test("Informe de rival: todos, últimos cinco y últimos tres actualizan campogramas y cobertura sin cambiar de club",options,async()=>withPage("informe-rival-isl.html?team=FC%20Goa",async({evaluate,wait})=>{
 await wait(settled);
 const initial=await evaluate('({mode:document.querySelector("#report").dataset.sampleMode,count:Number(document.querySelector("#report").dataset.sampleCount),pass:Number(document.querySelector("#report").dataset.passCount),shots:Number(document.querySelector("#report").dataset.shotCount)})');
 // La liga puede tener resultados posteriores a los partidos con red de pases.
 const checkNetworks=async sample=>{
  const actual=await evaluate('({ids:JSON.parse(document.querySelector("#report").dataset.sampleIds),networks:JSON.parse(document.querySelector("#report").dataset.networkIds),available:[...document.querySelector("#match").options].map(o=>o.value),text:document.querySelector("#report").textContent})');
  const expected=actual.ids.filter(id=>actual.available.includes(id));
  assert.equal(actual.ids.length,sample.count);
  assert.equal(new Set(actual.ids).size,sample.count);
  assert.ok(expected.length>0);
  assert.equal(sample.pass,expected.length);
  assert.deepEqual([...actual.networks].sort(),expected.sort());
  assert.ok(actual.text.includes("Red acumulada de "+expected.length+" de "+sample.count+" partido"));
 };
 assert.equal(initial.mode,"all");await checkNetworks(initial);assert.ok(initial.count>=5);
 for(const [mode,count] of [["last5",5],["last3",3]]){
  await evaluate('document.querySelector("#sampleMode").value='+JSON.stringify(mode)+';document.querySelector("#sampleMode").dispatchEvent(new Event("change",{bubbles:true}))');
  await wait('document.querySelector("#report").dataset.sampleMode==='+JSON.stringify(mode)+' && !document.querySelector("#printReport").disabled');
  const current=await evaluate('({count:Number(document.querySelector("#report").dataset.sampleCount),pass:Number(document.querySelector("#report").dataset.passCount),shots:Number(document.querySelector("#report").dataset.shotCount),heat:Number(document.querySelector("#report").dataset.mapCount)})');
  assert.equal(current.count,count);await checkNetworks(current);assert.ok(current.shots<=initial.shots);assert.ok(current.heat<=count);
  assert.equal(await evaluate('document.querySelector("#match").disabled'),true);
 }
}));

test("Goa 194635: lateralidad del eje, mapa, carriles y escudo local",options,async()=>withPage("informe-rival-isl.html?team=FC%20Goa&match=194635",async({evaluate,wait})=>{
 await wait(settled);
 await wait('document.querySelector(".club-crest")?.naturalWidth>0');
 const v=await evaluate(`(()=>{
  const fields=document.querySelectorAll('[data-page="2"] svg');
  const cy=name=>Number([...fields[0].querySelectorAll('circle')].find(x=>x.textContent.includes(name)).getAttribute('cy'));
  return {left:cy("Aakash Sangwan"),right:cy("Udanta Singh"),lanes:[...document.querySelectorAll(".lane small")].map(e=>parseInt(e.textContent)),cells:[...fields[1].querySelectorAll("rect[opacity]")].map(e=>[Math.round((e.x.baseVal.value-24)*16/632),Math.round((e.y.baseVal.value-24)*12/368)])}
 })()`);
 assert.ok(v.left<208&&v.right>208);
 const doc=JSON.parse(await fs.readFile(path.join(__dirname,"../data/verified/player-maps/isl-player-action-heatmaps-194635.json"),"utf8"));
 const lanes=[0,0,0],cells=new Set();
 for(const p of doc.teams.find(t=>t.name==="FC Goa").players)for(const [x,y,n] of p.cells){
  if(x>=11)lanes[2-Math.floor(y/4)]+=n;
  if(n)cells.add([x,11-y].join(","));
 }
 assert.deepEqual(v.lanes,lanes);
 assert.deepEqual(new Set(v.cells.map(pair=>pair.join(","))),cells);
}));
