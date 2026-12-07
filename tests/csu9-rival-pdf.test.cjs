// Inspect the actual printed artifact, including states that must stay off paper.
const test=require("node:test");
const assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("El informe A4 del club elegido incluye sus cinco mapas, datos y fuentes sin arrastrar otro club ni el archivo histórico",
  {skip:!chrome && "Requiere Chromium",timeout:60000},async()=>withPage("demo-csu5.html#rival",async({wait,evaluate,send})=>{
    await wait('!!document.querySelector("#team") && Array.from(document.querySelectorAll("#team option")).some(o=>o.value==="Odisha FC") && !document.querySelector("#team").disabled');
    assert.equal(await evaluate('document.querySelector("#team").value'),"");
    assert.equal(await evaluate('document.querySelector("#printRival").disabled'),true);
    await evaluate('window.qaIdentity=123');
    for(const club of ["FC GOA","Odisha FC"]){
      await evaluate(`document.querySelector("#team").value=${JSON.stringify(club)}; document.querySelector("#team").dispatchEvent(new Event("change"))`);
      await wait('document.querySelectorAll(".rival-pitch-card svg").length===5 && !!document.querySelector("#rivalTotalsSource a")');
      assert.equal(await evaluate('document.querySelector("#rivalVisualTeam").textContent'),club+" · 2026/27");
      assert.equal(await evaluate('document.querySelector("#rivalReportWatermark").hidden'),false);
      assert.equal(await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--navy").trim()'),"#061747");
    }
    assert.equal(await evaluate('window.qaIdentity'),123);
    const report=await send("Page.printToPDF",{preferCSSPageSize:true,printBackground:true});
    const pdf=Buffer.from(report.data,"base64");
    const info=execFileSync("pdfinfo",["-"],{input:pdf,encoding:"utf8"});
    assert.match(info,/Page size:\s+84[01][.\d]* x 59[45][.\d]* pts/);
    const text=execFileSync("pdftotext",["-layout","-","-"],{input:pdf,encoding:"utf8"}).normalize("NFC");
    for(const title of ["Resultados recientes","Lectura del rendimiento","Odisha FC","Mapa de calor","Red de pases",
      "Remates a favor","Remates en contra","Progresiones ofensivas","Fuente espacial","Clasificación","Ocasiones creadas"]){
      assert.ok(text.includes(title),title+" falta en el PDF");
    }
    assert.ok(text.includes("Interpretación para el cuerpo técnico"));
    assert.doesNotMatch(text,/2021\/22|StatsBomb|Exportar informe PDF|Plantillas archivadas/);
    assert.equal((text.match(/DATOS NO DISPONIBLES/g)||[]).length,1,
      "Solo las progresiones por carril siguen N/D para Odisha; los cuatro gráficos restantes usan el partido Mohun-Odisha real.");
    assert.match(text,/Red de relaciones de pase|Esquema de conexiones/,
      "La red muestra relaciones verificadas sin fingir posicionamiento espacial.");
  }, `const originalFetch=window.fetch;
      window.fetch=(url,options)=>String(url).includes("/warehouse/pitchapi/")
        ? Promise.resolve(new Response(null,{status:404})) : originalFetch(url,options);`));
