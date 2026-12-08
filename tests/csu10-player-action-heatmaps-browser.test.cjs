/* CSU10: QA real de los mapas actuales en el navegador; nunca crear datos de prueba en la pagina. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("El informe ISL abre jugador real, cambia de club y limpia datos previos",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html#rival",async({wait,evaluate})=>{
  await wait('!!document.querySelector("#team") && !document.querySelector("#team").disabled && document.querySelector("#team").dataset.season==="2026/27"');
  await wait('!!document.querySelector("#fa360PlayerHeatSelect") && !!window.FA360PlayerHeatmaps');
  await evaluate('document.querySelector("#team").value="Odisha FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===17');
  const first=await evaluate('document.querySelector("#fa360PlayerHeatSelect").options[1].value');
  assert.equal(first,"p_31bVqq");
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value="p_31bVqq";document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatPitch svg") && document.querySelector("#fa360PlayerHeatStatus").textContent.includes("73 acciones con balón")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/Puitea/);
  await evaluate('document.querySelector("#team").value="Mohun Bagan Super Giant";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatSelect").options.length===15 && document.querySelector("#fa360PlayerHeatSelect").value===""');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value="p_0mXL48";document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatPitch svg") && document.querySelector("#fa360PlayerHeatStatus").textContent.includes("95 acciones con balón")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/Dejan Dražić/);
  await evaluate('document.querySelector("#team").value="FC GOA";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===16');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194669/);
  await evaluate('document.querySelector("#team").value="Bengaluru FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===17');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194663/);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
  await evaluate('document.querySelector("#team").value="Sporting Club Delhi";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('!document.querySelector("#fa360PlayerHeatSelect").disabled && document.querySelector("#fa360PlayerHeatSelect").options.length===17');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194660/);
  const player=await evaluate('document.querySelector("#fa360PlayerHeatSelect").options[1].value');
  await evaluate('document.querySelector("#fa360PlayerHeatSelect").value='+JSON.stringify(player)+';document.querySelector("#fa360PlayerHeatSelect").dispatchEvent(new Event("change"))');
  await wait('!!document.querySelector("#fa360PlayerHeatPitch svg")');
  await evaluate('document.querySelector("#team").value="Mumbai City FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatStatus").textContent.includes("194663")');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatPitch svg")===null'),true);
 }));

test("Cambiar partido o competición descarta el mapa individual anterior",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html?team=Punjab%20FC#rival",async({wait,evaluate})=>{
  async function select(id,value){
   await evaluate(`(() => {
    const select=document.getElementById(${JSON.stringify(id)});
    select.value=${JSON.stringify(value)};
    select.dispatchEvent(new Event("change",{bubbles:true}));
   })()`);
  }
  const map='document.querySelector("#fa360PlayerHeatPitch svg")';
  const player='document.querySelector("#fa360PlayerHeatSelect")';
  const fixture='document.querySelector("#fa360PlayerHeatMatchSelect")';
  await wait(`${fixture}?.options.length===2 && !${fixture}.disabled`);
  await select("fa360PlayerHeatMatchSelect","194648");
  await select("fa360PlayerHeatSelect",await evaluate(`${player}.options[1].value`));
  await wait(`!!${map}`);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194648/);

  await select("fa360PlayerHeatMatchSelect","194672");
  assert.equal(await evaluate(`${player}.value`),"");
  assert.equal(await evaluate(`!!${map}`),false);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatStatus").textContent'),/194672/);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatSource").href'),/194672$/);
  await select("fa360PlayerHeatSelect",await evaluate(`${player}.options[1].value`));
  await wait(`!!${map}`);

  await select("competition","ESP_1_la-liga");
  assert.equal(await evaluate(`!!${map}`),false);
  await wait('window.FA360ActiveLeagueId==="ESP_1_la-liga" && !document.querySelector("#team").disabled');
  await select("team","Real Madrid");
  assert.equal(await evaluate('document.querySelector("#team").value'),"Real Madrid");
  assert.equal(await evaluate('document.querySelector("#fa360IndividualHeat").hidden'),true);
  assert.equal(await evaluate(`${fixture}.options.length`),0);

  await select("competition","IND_1_super-league");
  await wait(`window.FA360ActiveLeagueId==="IND_1_super-league" && ${fixture}.options.length===2`);
  assert.equal(await evaluate('document.querySelector("#team").value'),"Punjab FC");
  assert.equal(await evaluate(`${player}.value`),"");
  assert.equal(await evaluate(`!!${map}`),false);
 }));


test("CSU11: error 404 conserva las seis muestras válidas y avisa fuera del panel oculto",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html?team=NorthEast%20United%20FC#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#fa360PlayerHeatMatchSelect")?.value==="194672" && document.querySelector("#fa360PlayerHeatCoverage")?.textContent.includes("Carga completa")');
  await evaluate(`(()=>{
   const original=window.fetch.bind(window);
   window.fetch=(url,options)=>String(url).includes("isl-player-action-heatmaps-194672.json")
    ?Promise.resolve(new Response("missing",{status:404})):original(url,options);
   return window.FA360PlayerHeatmaps.reload();
  })()`);
  await wait('document.querySelector("#fa360PlayerHeatCoverage")?.textContent.includes("Carga parcial")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCoverage").textContent'),/6[/]7/);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCoverage").textContent'),/194672.*HTTP 404/);
  assert.equal(await evaluate('document.querySelector("#fa360IndividualHeat").hidden'),true);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatCoverage").hidden'),false);
  await evaluate('document.querySelector("#team").value="Punjab FC";document.querySelector("#team").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#fa360PlayerHeatMatchSelect")?.options.length===1');
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),"194648");
 }));

test("CSU11: rechaza respuesta cruzada aunque su cuadrícula sea formalmente válida",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("demo-csu5.html?team=Punjab%20FC#rival",async({wait,evaluate})=>{
  await wait('document.querySelector("#fa360PlayerHeatMatchSelect")?.options.length===2 && document.querySelector("#fa360PlayerHeatCoverage")?.textContent.includes("Carga completa")');
  await evaluate(`(()=>{
   const original=window.fetch.bind(window);
   window.fetch=(url,options)=>String(url).includes("isl-player-action-heatmaps-194672.json")
    ?original(String(url).replace("194672","194648"),options):original(url,options);
   return window.FA360PlayerHeatmaps.reload();
  })()`);
  await wait('document.querySelector("#fa360PlayerHeatCoverage")?.textContent.includes("Carga parcial")');
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCoverage").textContent'),/6[/]7/);
  assert.match(await evaluate('document.querySelector("#fa360PlayerHeatCoverage").textContent'),/194672.*ID de partido distinto/);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").options.length'),1);
  assert.equal(await evaluate('document.querySelector("#fa360PlayerHeatMatchSelect").value'),"194648");
 }));
