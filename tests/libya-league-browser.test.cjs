/* Real-browser acceptance for the isolated Libya project. No external API or credentials. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {mkdirSync,writeFileSync,readFileSync}=require("node:fs");
const path=require("node:path");
const {chrome,withPage}=require("./helpers/browser.cjs");

const snapshot=JSON.parse(readFileSync(path.resolve(__dirname,"../data/verified/libya-2026-27.json"),"utf8"));
let unavailable=chrome?null:"Requiere Chrome o Chromium";
if(chrome) {
  try {execFileSync(chrome,["--version"],{timeout:3000,stdio:"ignore"});}
  catch {unavailable="Chrome/Chromium no ejecutable: "+chrome;}
}
if(process.env.FA360_REQUIRE_BROWSER==="1") {
  test("Libia: CI dispone de un navegador ejecutable para las pruebas de interfaz",()=>assert.equal(unavailable,null));
}
const options={skip:unavailable||false,timeout:60000};
const ready='!!document.querySelector("#libyaContent:not([hidden])") && !document.querySelector("#libyaTeam").disabled';
const observe=`
  localStorage.setItem("fa360-context",JSON.stringify({league:"IND_1_super-league",team:"Goa"}));
  window.__libyaErrors=[];
  addEventListener("error",event=>window.__libyaErrors.push(event.message));
  addEventListener("unhandledrejection",event=>window.__libyaErrors.push(String(event.reason)));
  const originalFetch=window.fetch;
  window.fetch=function(input,options){
    const url=typeof input==="string"?input:input.url;
    const log=JSON.parse(sessionStorage.getItem("libya-qa-fetches")||"[]");
    log.push(url);sessionStorage.setItem("libya-qa-fetches",JSON.stringify(log));
    return originalFetch.call(this,input,options);
  };
`;
async function change(evaluate,id,value,event="change") {
  await evaluate(`document.getElementById(${JSON.stringify(id)}).value=${JSON.stringify(value)};document.getElementById(${JSON.stringify(id)}).dispatchEvent(new Event(${JSON.stringify(event)},{bubbles:true}))`);
}
function csvRows(text) {
  const rows=[];let row=[],value="",quoted=false;
  for(let i=0;i<text.length;i++) {
    const c=text[i];
    if(c==='"') {if(quoted&&text[i+1]==='"'){value+='"';i++;}else quoted=!quoted;}
    else if(c===","&&!quoted){row.push(value);value="";}
    else if(c==="\n"&&!quoted){row.push(value);rows.push(row);row=[];value="";}
    else if(c!=="\r"||quoted)value+=c;
  }
  if(value||row.length){row.push(value);rows.push(row);}
  return rows;
}
async function screenshot(send,name) {
  const image=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:false});
  const dir=path.resolve(__dirname,"../warehouse-qa");mkdirSync(dir,{recursive:true});
  writeFileSync(path.join(dir,name+".png"),Buffer.from(image.data,"base64"));
}

test("Libia: carga los dos grupos sin heredar India; selecciona y compara clubes con N/D honestos",options,async()=>withPage("liga-libia.html",async({wait,evaluate,send})=>{
  await wait(ready);
  assert.equal(await evaluate('document.querySelector("#libyaTeam").value'),"");
  assert.equal(await evaluate('document.querySelector("#libyaCompareA").value'),"");
  assert.equal(await evaluate('document.querySelector("#libyaCompareB").value'),"");
  assert.equal(await evaluate('document.querySelectorAll("#libyaStandings tbody tr").length'),28);
  assert.equal(await evaluate('document.querySelectorAll("#libyaStandings table").length'),2);
  const teams=await evaluate('[...document.querySelector("#libyaTeam").options].filter(o=>o.value).map(o=>o.value)');
  assert.deepEqual(teams.slice().sort(),snapshot.teams.map(team=>team.id).sort());
  assert.doesNotMatch(await evaluate('document.querySelector("#libyaTeam").textContent'),/Goa|Mumbai|Odisha/);
  assert.equal(await evaluate('document.querySelector("#libyaPrintTeam").disabled'),true);
  await change(evaluate,"libyaTeam","ly-al-watan");
  assert.match(await evaluate('document.querySelector("#libyaTeamDetail").textContent'),/Al Watan/);
  assert.match(await evaluate('document.querySelector("#libyaTeamDetail").textContent'),/ajuste de -2 puntos/);
  assert.equal(await evaluate('document.querySelector("#libyaPrintTeam").disabled'),false);
  assert.equal(await evaluate('new URL(location.href).searchParams.get("league")'),"LBY_1_premier-league");
  await change(evaluate,"libyaCompareA","ly-al-watan");
  await change(evaluate,"libyaCompareB","ly-al-watan");
  assert.match(await evaluate('document.querySelector("#libyaComparison").textContent'),/dos equipos distintos/);
  await change(evaluate,"libyaCompareB","ly-shabab-al-ghar");
  assert.equal(await evaluate('document.querySelectorAll("#libyaComparison .compare-row").length'),4);
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaComparison .bar-row:nth-child(2) .bar-value")].every(node=>node.textContent==="N/D")'),true);
  assert.equal(await evaluate('document.querySelectorAll("#libyaComparison .bar-row:nth-child(2) .bar-track").length'),0,"Una tasa N/D no se dibuja como un cero");
  assert.match(await evaluate('document.querySelector("#libyaComparison").textContent'),/Al Watan/);
  assert.match(await evaluate('document.querySelector("#libyaComparison").textContent'),/Shabab/);
  assert.match(await evaluate('document.querySelector("#libyaComparison .comparison-reading").textContent'),/puntos en .* PJ.*puntos por partido/);
  assert.match(await evaluate('document.querySelector("#libyaComparison .comparison-reading").textContent'),/cantidades distintas de partidos/);
  assert.equal(await evaluate('document.querySelectorAll("#libyaComparison .comparison-reading a").length'),2);
  assert.doesNotMatch(await evaluate('document.querySelector("#libyaContent").textContent'),/NaN|undefined|\[object Object\]/);
  await change(evaluate,"libyaGroup",snapshot.competition.groups[0].id);
  assert.equal(await evaluate('document.querySelectorAll("#libyaStandings tbody tr").length'),14);
  await change(evaluate,"libyaGroup","");
  await screenshot(send,"libya-desktop");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  await evaluate('scrollTo(0,0)');
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),true,"La página móvil contiene las tablas en su propio desplazamiento");
  await screenshot(send,"libya-mobile");
  assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
},observe));

test("Libia: la cobertura distingue 28 clubes, registros sin club y ceros de incorporación",options,async()=>withPage("liga-libia.html#jugadores",async({wait,evaluate,send})=>{
  await wait(ready);
  assert.equal(await evaluate('document.querySelector("#libyaPlayerCoverageDetails").open'),false,"La matriz de cobertura no desplaza el recorrido inicial");
  const kpi=await evaluate('document.querySelectorAll("#libyaKPIs .kpi")[1].textContent');
  assert.match(kpi,/25.*12 de 28 clubes.*1 con club pendiente/);
  await evaluate('document.querySelector("#libyaPlayerCoverage a").click()');
  await wait('document.querySelector("#libyaPlayerCoverageDetails").open');
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCoverageTable tbody tr").length'),28);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#libyaPlayerCoverageTable tbody tr")].map(row=>row.dataset.teamId).sort()'),snapshot.teams.map(t=>t.id).sort());
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#libyaCoverageTotals [data-coverage-total]")].map(node=>[node.dataset.coverageTotal,node.textContent])'),[["stat_records","25"],["published_minutes","23"],["reconciled_minutes","0"]]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#libyaPlayerCoverageTable tfoot [data-coverage-count]")].map(node=>node.textContent)'),["356","24","22"],"La ficha sin club cuenta en el total general y no se asigna a un club arbitrario");
  assert.match(await evaluate('document.querySelector("#libyaCoverageUnassigned").textContent'),/1 registro estadístico tiene el club pendiente.*total general.*fuera de las filas/);
  assert.match(await evaluate('document.querySelector("#libyaCoverageRankings").textContent'),/10 de goleadores, 10 de asistentes, 10 de goles por 90′/);
  assert.match(await evaluate('document.querySelector("#libyaCoverageCountNote").textContent'),/no se suman como jugadores únicos/);
  const ith=await evaluate('[...document.querySelectorAll(\'#libyaPlayerCoverageTable tr[data-team-id="ly-al-ittihad-tripoli"] [data-coverage-count]\')].map(node=>node.textContent)');
  assert.deepEqual(ith,["35","0","0"],"Cero estadísticas incorporadas se muestra como 0 y no como N/D");
  const bashaer=await evaluate('[...document.querySelectorAll(\'#libyaPlayerCoverageTable tr[data-team-id="ly-al-bashaer"] [data-coverage-count]\')].map(node=>node.textContent)');
  assert.deepEqual(bashaer,["0","1","1"]);
  const bashaerState=await evaluate('document.querySelector(\'#libyaPlayerCoverageTable tr[data-team-id="ly-al-bashaer"]\').textContent');
  assert.match(bashaerState,/Estadísticas: muestra parcial/);assert.match(bashaerState,/Plantilla: no incorporada/);
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaPlayerCoverageTable tbody [data-coverage-count]")].every(node=>/^\\d+$/.test(node.textContent))'),true);
  assert.ok(await evaluate('document.querySelectorAll("#libyaPlayerCoverageTable .coverage-evidence a").length>0'));
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaPlayerCoverageTable .coverage-evidence a")].every(a=>a.protocol==="https:"&&a.rel.includes("noopener"))'),true);
  await evaluate('document.querySelector("#libyaCoverageMissing").click()');
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCoverageTable tbody tr").length'),16);
  assert.equal(await evaluate('[...document.querySelectorAll(\'#libyaPlayerCoverageTable tbody [data-coverage-count="stat_records"]\')].every(node=>node.textContent==="0")'),true);
  assert.equal(await evaluate('!!document.querySelector(\'#libyaPlayerCoverageTable tr[data-team-id="ly-al-bashaer"]\')'),false);
  assert.match(await evaluate('document.querySelector("#libyaCoverageRowsSummary").textContent'),/16 de 28 clubes.*sin estadísticas incorporadas/);
  await evaluate('document.querySelector("#libyaCoverageMissing").click()');
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCoverageTable tbody tr").length'),28);
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),true,"La matriz abierta mantiene el desplazamiento dentro de la tabla en móvil");
  const requests=await evaluate('JSON.parse(sessionStorage.getItem("libya-qa-fetches")||"[]")');
  assert.ok(requests.some(url=>url.includes("libya-2026-27.json?v=20261210-libya-coverage")));
  assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
},observe));

test("Libia: una segunda fuente conserva su procedencia y no se presenta como un ranking ni fusiona identidades",options,async()=>withPage("liga-libia.html#jugadores",async({wait,evaluate})=>{
  await wait(ready);
  assert.match(await evaluate('document.querySelectorAll("#libyaKPIs .kpi")[1].textContent'),/26Registros con métricas/);
  const status=await evaluate('document.querySelector("#libyaStatus").textContent');
  assert.match(status,/GioScore \(25\)/);assert.match(status,/Proveedor de prueba \(1\)/);
  for(const id of ["libyaPlayerCoverage","libyaCoverageRankings"]) {
    const text=await evaluate(`document.getElementById(${JSON.stringify(id)}).textContent`);
    assert.match(text,/Rankings públicos: 25 registros.*GioScore \(25\)/);
    assert.match(text,/Otros registros estadísticos incorporados: 1.*Proveedor de prueba \(1\)/);
    assert.doesNotMatch(text,/26 jugadores.*rankings|26 registros.*GioScore/);
  }
  assert.match(await evaluate('document.querySelector("#libyaCoverageRankings").textContent'),/10 de goleadores, 10 de asistentes, 10 de goles por 90′/);
  assert.match(await evaluate('document.querySelector("#libyaCoverage").textContent'),/26 registros con métricas/);
  assert.match(await evaluate('document.querySelector("#libyaCoverageUnassigned").textContent'),/1 ficha de plantilla tiene el club pendiente.*total de plantillas.*fuera de las filas/);
  assert.match(await evaluate('document.querySelectorAll("#libyaKPIs .kpi")[2].textContent'),/357Registros de plantilla/);
  assert.equal(await evaluate('document.querySelector(\'#libyaPlayerCoverageTable tfoot [data-coverage-count="roster_records"]\').textContent'),"356","La ficha de plantilla sin club no se asigna a una de las 28 filas");
  await change(evaluate,"libyaPlayerQuery","Hamdou El Houni","input");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length'),2,"El mismo nombre de dos proveedores conserva dos fichas, sin identidad fusionada");
  await evaluate('document.querySelector(\'#libyaPlayers tr[data-player-id="coverage-test-other-source"] .player-link\').click()');
  assert.match(await evaluate('document.querySelector("#libyaPlayerDetail").textContent'),/Fuente · Proveedor de prueba/);
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaPlayerDetail a")].find(a=>a.textContent==="Fuente · Proveedor de prueba")?.href'),"https://statistics.example.test/libya");
  assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
},observe+`
  const coverageFetch=window.fetch;
  window.fetch=async function(input,options){
    const response=await coverageFetch.call(this,input,options);
    if(String(input).includes("libya-2026-27.json")){
      const data=await response.json();
      const base=data.player_stats.find(row=>row.id==="ly-player-hamdou-el-houni");
      // Synthetic browser-only record exercises provenance and duplicate names; production data is unchanged.
      data.player_stats.push({...base,id:"coverage-test-other-source",source_name:"Proveedor de prueba",source_url:"https://statistics.example.test/libya",stats_source_url:"https://statistics.example.test/libya",profile_url:null,team_source_url:null,minutes_source_urls:["https://statistics.example.test/libya"],ranking_memberships:[],observation:"Ficha sintética exclusiva de la prueba de procedencia."});
      data.roster_players.push({...data.roster_players[0],id:"coverage-test-unassigned-roster",name:"Ficha de plantilla sintética",team_id:null,team_name:null,gsa_id:null,source_name:"Proveedor de plantilla de prueba",source_url:"https://statistics.example.test/roster",profile_url:null,observation:"Ficha sintética sin club exclusiva de la prueba de cobertura."});
      return new Response(JSON.stringify(data),{status:200,headers:{"Content-Type":"application/json"}});
    }
    return response;
  };
`));

test("Libia: buscar y filtrar jugadores conserva vacíos, abre ficha y exporta la selección visible",options,async()=>withPage("liga-libia.html#jugadores",async({wait,evaluate})=>{
  await wait(ready);
  await evaluate(`
    const originalObjectURL=URL.createObjectURL.bind(URL);
    URL.createObjectURL=blob=>{window.__libyaExportText=blob.text();return originalObjectURL(blob)};
    const originalClick=HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click=function(){if(this.download){window.__libyaExportName=this.download;return;}return originalClick.call(this)};
  `);
  await change(evaluate,"libyaPlayerQuery","Anas Al-Misrati","input");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length'),1);
  const missing=await evaluate('[...document.querySelector("#libyaPlayers tbody tr").cells].map(cell=>cell.textContent)');
  assert.equal(missing[5],"N/D");assert.equal(missing[6],"6");assert.equal(missing[8],"N/D");
  await evaluate('document.querySelector("#libyaPlayers .player-link").click()');
  assert.equal(await evaluate('document.querySelector("#libyaPlayerDetail").hidden'),false);
  assert.match(await evaluate('document.querySelector("#libyaPlayerDetail").textContent'),/Anas Al-Misrati/);
  assert.equal(await evaluate('new URL(location.href).searchParams.get("player")'),"ly-player-anas-al-misrati");
  await change(evaluate,"libyaPlayerMinutes","0","input");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length'),0);
  assert.equal(await evaluate('document.querySelector("#libyaExportPlayers").disabled'),true);
  await evaluate('document.querySelector("#libyaPlayerReset").click()');
  await change(evaluate,"libyaPlayerQuery","Hamdou El Houni","input");
  await change(evaluate,"libyaPlayerClub","ly-al-ahli-tripoli");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length'),1);
  assert.match(await evaluate('document.querySelector("#libyaPlayers tbody tr").cells[5].textContent'),/^299.*Pendiente de conciliar/);
  assert.equal(await evaluate('document.querySelector("#libyaPlayers tbody tr").cells[8].textContent'),"N/D");
  await evaluate('document.querySelector("#libyaPlayers .player-link").click()');
  assert.match(await evaluate('document.querySelector("#libyaPlayerDetail .minutes-notice").textContent'),/conciliación pendiente/);
  assert.equal(await evaluate('document.querySelector("#libyaPlayerDetail .minutes-notice").dataset.minutesStatus'),"published-unreconciled");
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaPlayerDetail dl>div")].find(n=>n.querySelector("dt")?.textContent==="Goles / 90′").querySelector("dd").textContent'),"N/D");
  await evaluate('document.querySelector("#libyaExportPlayers").click()');
  const csv=await evaluate('window.__libyaExportText');
  assert.match(csv,/Hamdou El Houni/);assert.doesNotMatch(csv,/Anas Al-Misrati/);
  const [headers,values]=csvRows(csv.replace(/^\ufeff/,""));
  assert.equal(values[headers.indexOf("minutes_status")],"published-unreconciled");
  assert.equal(values[headers.indexOf("rates_allowed")],"false");
  assert.equal(values[headers.indexOf("goals_per90_calculated")],"");
  assert.equal(values[headers.indexOf("assists_per90_calculated")],"");
  assert.match(await evaluate('window.__libyaExportName'),/^FA360_Libia_2026-27_stats_/);
  await change(evaluate,"libyaPlayerMinutes","-1","input");
  assert.match(await evaluate('document.querySelector("#libyaPlayerSummary").textContent'),/inválidos/);
  assert.equal(await evaluate('document.querySelector("#libyaExportPlayers").disabled'),true,"Un filtro inválido no exporta las filas de la búsqueda anterior");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length'),0);
  await evaluate('document.querySelector("#libyaPlayerReset").click()');
  await change(evaluate,"libyaPlayerClub","unknown");
  assert.match(await evaluate('document.querySelector("#libyaPlayers").textContent'),/Club N\/D/);
  assert.match(await evaluate('document.querySelector("#libyaPlayers").textContent'),/Al-Tuhami|Al-Touhami|Al Tuhami/);
  if((snapshot.roster_players||[]).length) {
    await evaluate('document.querySelector("#libyaPlayerReset").click()');
    await change(evaluate,"libyaPlayerScope","rosters");
    assert.match(await evaluate('document.querySelector("#libyaPlayerCoverage").textContent'),/plantillas consultadas/);
    assert.ok(await evaluate('document.querySelectorAll("#libyaPlayers tbody tr").length>0'));
  }
  assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
},observe));

test("Libia: compara cinco jugadores, rechaza el sexto y distingue cero, N/D y minutos sin conciliar",options,async()=>withPage("liga-libia.html#jugadores",async({wait,evaluate,send})=>{
  await wait(ready);
  const ids=["ly-player-fiston-mayele","ly-player-boua-kane","ly-player-hamdou-el-houni","ly-player-loren-zuniga","ly-player-anas-al-misrati","ly-player-ezoo-el-maremi"];
  for(const id of ids.slice(0,5)) {
    const p=snapshot.player_stats.find(row=>row.id===id);assert.ok(p);
    await change(evaluate,"libyaPlayerQuery",p.name,"input");
    await evaluate(`document.querySelector('input[data-player-id="${id}"]').click()`);
  }
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCompareTable thead th").length'),6);
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCompareBars .compare-row").length'),3);
  assert.match(await evaluate('document.querySelector("#libyaPlayerCompareNotes").textContent'),/N\/D para toda la comparación/);
  assert.equal(await evaluate('[...document.querySelectorAll("#libyaPlayerCompareTable tbody tr")].filter(r=>r.cells[0].textContent.includes("/ 90′")).every(r=>[...r.cells].slice(1).every(c=>c.textContent==="N/D"))'),true);
  const sixth=snapshot.player_stats.find(row=>row.id===ids[5]);
  await change(evaluate,"libyaPlayerQuery",sixth.name,"input");
  await evaluate(`document.querySelector('input[data-player-id="${sixth.id}"]').click()`);
  assert.equal(await evaluate(`document.querySelector('input[data-player-id="${sixth.id}"]').checked`),false);
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCompareTable thead th").length'),6);
  assert.match(await evaluate('document.querySelector("#libyaPlayerSummary").textContent'),/hasta cinco jugadores/);
  assert.equal(await evaluate('document.querySelector(\'#libyaPlayerCompareBars [data-metric="assists"] [data-player-id="ly-player-fiston-mayele"] .bar-value\').textContent'),"N/D");
  assert.equal(await evaluate('document.querySelectorAll(\'#libyaPlayerCompareBars [data-metric="assists"] [data-player-id="ly-player-fiston-mayele"] .bar-track\').length'),0);
  assert.equal(await evaluate('document.querySelector(\'#libyaPlayerCompareBars [data-metric="goals"] [data-player-id="ly-player-boua-kane"] .bar-value\').textContent'),"0");
  assert.equal(await evaluate('document.querySelector(\'#libyaPlayerCompareBars [data-metric="goals"] [data-player-id="ly-player-boua-kane"] .bar-fill\').style.width'),"0%");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
  assert.equal(await evaluate('document.documentElement.scrollWidth <= innerWidth+1'),true,"Cinco jugadores permanecen dentro del desplazamiento de su tabla");
  await change(evaluate,"libyaPlayerScope","rosters");
  assert.equal(await evaluate('document.querySelector("#libyaPlayerComparison").hidden'),true);
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayerCompareTable table,#libyaPlayerCompareBars .compare-row").length'),0);
  await change(evaluate,"libyaPlayerScope","stats");
  assert.equal(await evaluate('document.querySelectorAll("#libyaPlayers input:checked").length'),0);
  assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
},observe));

test("Libia: un paquete de otra competición muestra error y no publica sus tablas",options,async()=>withPage("liga-libia.html",async({wait,evaluate})=>{
  await wait('document.querySelector("#libyaStatus")?.classList.contains("error")');
  assert.match(await evaluate('document.querySelector("#libyaStatus").textContent'),/validar los datos de Libia/);
  assert.equal(await evaluate('document.querySelector("#libyaContent").hidden'),true);
  assert.equal(await evaluate('document.querySelector("#libyaTeam").disabled'),true);
  assert.equal(await evaluate('document.querySelectorAll("#libyaStandings tbody tr").length'),0);
},`
  const originalFetch=window.fetch;
  window.fetch=async function(input,options){
    const response=await originalFetch.call(this,input,options);
    if(String(input).includes("libya-2026-27.json")){
      const data=await response.json();data.competition.id="IND_1_super-league";
      return new Response(JSON.stringify(data),{status:200,headers:{"Content-Type":"application/json"}});
    }
    return response;
  };
`));

test("Libia: el selector compartido abre el módulo con selección neutra",options,async()=>withPage("presentacion-csu14.html",async({wait,evaluate})=>{
  await wait('!!document.querySelector("[data-league-project-select]")');
  await evaluate('const select=document.querySelector("[data-league-project-select]");select.value="LBY_1_premier-league";select.dispatchEvent(new Event("change",{bubbles:true}))');
  await wait('location.pathname.endsWith("/liga-libia.html") && '+ready);
  assert.equal(await evaluate('document.querySelector("#libyaTeam").value'),"");
  assert.equal(await evaluate('new URL(location.href).searchParams.has("team")'),false);
},observe));

test("Libia: los enlaces de demo y almacén redirigen antes de pedir datos de India",options,async()=>{
  for(const entry of ["demo-csu5.html","warehouse.html"]) {
    await withPage(entry+"?league=LBY_1_premier-league&team=ly-al-ahli-tripoli#rival",async({wait,evaluate})=>{
      await wait('location.pathname.endsWith("/liga-libia.html") && '+ready);
      assert.equal(await evaluate('document.querySelector("#libyaTeam").value'),"ly-al-ahli-tripoli");
      assert.equal(await evaluate('location.hash'),"#equipos");
      const requests=await evaluate('JSON.parse(sessionStorage.getItem("libya-qa-fetches")||"[]")');
      assert.ok(requests.some(url=>url.includes("libya-2026-27.json")));
      assert.ok(!requests.some(url=>/isl-|IND_1_super-league|open-matchday/i.test(url)),JSON.stringify(requests));
      assert.deepEqual(await evaluate('window.__libyaErrors'),[]);
    },observe);
  }
});
