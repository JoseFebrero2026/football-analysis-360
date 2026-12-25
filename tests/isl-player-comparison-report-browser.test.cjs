/* Real-data PDFs are demonstration evidence. Synthetic rejection/popup fixtures
 * never produce saved evidence. The single-target helper substitutes window.open;
 * actual popup permission and Safari remain separate checks. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const {chrome, withPage} = require("./helpers/browser.cjs");
const {fixture, manifest:syntheticManifest} = require("./fixtures/isl-player-current.cjs");

const moduleURL = "/fa360/isl-player-comparison-report.js?v=20261211-per-appearance";
const keys = ["goals", "assists", "shots", "chances_created"];
const reportFile = count => `isl-comparison-report-${count}`;
const perAppearanceFormat = new Intl.NumberFormat("es-ES", {minimumFractionDigits:2, maximumFractionDigits:2});

function inspectPDF(pdf, expectedPages = 3) {
  const info = execFileSync("pdfinfo", ["-"], {input:pdf, encoding:"utf8"});
  const pages = Number(info.match(/Pages:\s+(\d+)/)?.[1]);
  assert.equal(pages, expectedPages, "El informe vacío tiene tres secciones, sin páginas adicionales ni en blanco");
  assert.match(info, /Page size:\s+84[01][.\d]* x 59[45][.\d]* pts/, "A4 apaisado");
  const text = execFileSync("pdftotext", ["-", "-"], {input:pdf, encoding:"utf8"}).normalize("NFC").replace(/\s+/g, " ");
  const boxes = execFileSync("pdftotext", ["-bbox", "-", "-"], {input:pdf, encoding:"utf8"});
  const pageBoxes = [...boxes.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)];
  assert.equal(pageBoxes.length, pages);
  for (const [index, page] of pageBoxes.entries()) {
    const width = Number(page[1]), height = Number(page[2]);
    const words = [...page[3].matchAll(/<word xMin="([-\d.]+)" yMin="([-\d.]+)" xMax="([-\d.]+)" yMax="([-\d.]+)">/g)];
    assert.ok(words.length > 0, `Página ${index + 1} vacía`);
    for (const word of words) {
      assert.ok(Number(word[1]) >= -0.5 && Number(word[2]) >= -0.5 && Number(word[3]) <= width + 0.5 && Number(word[4]) <= height + 0.5, `Texto fuera de la página ${index + 1}`);
    }
  }
  return {text, pages};
}

for (const count of [2, 5]) test(`Informe público real de ${count} jugadores: captura inmutable, tres páginas y cifras con procedencia`,
  {skip:!chrome && "Requiere Chromium", timeout:90000}, async () => {
    const manifest = JSON.parse(await fs.readFile(path.join(__dirname, "../data/verified/isl-player-metrics-current.json"), "utf8"));
    const data = JSON.parse(await fs.readFile(path.resolve(__dirname, "..", manifest.path), "utf8"));
    const pair = ["157105", "186472"];
    const ids = [...pair, ...data.players.filter(player => !pair.includes(player.isl_player_id) && player.position?.value !== "GK" && !player.metrics.saves && !player.metrics.clean_sheets).slice(0, count - 2).map(player => player.isl_player_id)];
    const selected = ids.map(id => data.players.find(player => player.isl_player_id === id));
    const excluded = data.players.find(player => !ids.includes(player.isl_player_id));
    assert.ok(selected.every(Boolean));
    await withPage("scouting.html", async ({send, evaluate, wait}) => {
      await send("Emulation.setDeviceMetricsOverride", {width:820, height:1180, deviceScaleFactor:1, mobile:false});
      await wait('!!document.querySelector(".icp-case-preset")');
      const capture = await evaluate(`(async()=>{
        const api=await import(${JSON.stringify(moduleURL)});
        const source=await (await fetch(${JSON.stringify("/" + manifest.path.replace(/^\.\//, ""))})).json();
        const ids=${JSON.stringify(ids)}, generatedAt=new Date().toISOString();
        const model=api.buildCurrentPlayerComparisonReport(source,ids,{metric:"shots",generatedAt});
        const original=JSON.stringify(model);
        const frozen=value=>value===null||typeof value!=="object"||(Object.isFrozen(value)&&Object.values(value).every(frozen));
        const deeplyFrozen=frozen(model);
        source.players.find(player=>player.isl_player_id===ids[0]).name="SYNTHETIC MUTATION MUST NOT APPEAR";
        source.players.find(player=>player.isl_player_id===ids[0]).metrics.shots.value=999999;
        source.sources.shots.source_url="https://invalid.example/not-an-official-source";
        ids.splice(0,ids.length,"999999999");
        const unchanged=JSON.stringify(model)===original;
        window.__reportQA={api,model,generatedAt,deeplyFrozen,unchanged};
        window.open=()=>window;
        api.openCurrentPlayerComparisonReport(model);
        return {generatedAt,version:model.version,selectedIds:model.selectedIds,primaryMetric:model.primaryMetric,deeplyFrozen,unchanged};
      })()`);
      assert.equal(capture.deeplyFrozen, true); assert.equal(capture.unchanged, true);
      assert.deepEqual(capture.selectedIds, ids); assert.equal(capture.primaryMetric, "shots");
      await wait('document.querySelectorAll(".icr-sheet").length===3 && !document.querySelector(".icr-print").disabled');
      assert.equal(await evaluate('document.title'), "FA360 · Comparación de jugadores · ISL 2026/27");
      await evaluate("document.fonts.ready");
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".icr-person")].map(row=>row.dataset.playerId)'), ids);
      assert.equal(await evaluate('document.querySelector(".icr-chart[data-primary=true]").dataset.metric'), "shots");
      assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
      assert.ok(await evaluate('[...document.querySelectorAll(".icr-sheet,.icr-chart,.icr-table-wrap")].every(element=>element.scrollWidth<=element.clientWidth+1)'));
      const displayed = await evaluate('[...document.querySelectorAll(".icr-chart")].flatMap(chart=>[...chart.querySelectorAll(".icr-bar-row")].map(row=>({metric:chart.dataset.metric,id:row.dataset.playerId,value:row.querySelector(".icr-bar-value").textContent,pj:row.querySelector(".icr-bar-pj").textContent,track:!!row.querySelector(".icr-bar-track")})))');
      for (const metric of keys) for (const player of selected) {
        const expected = player.metrics[metric], row = displayed.find(row => row.metric === metric && row.id === player.isl_player_id);
        assert.ok(row); assert.equal(row.value, expected == null ? "N/D" : String(expected.value));
        assert.equal(row.pj, expected == null ? "PJ N/D" : expected.appearances + " PJ");
        assert.equal(row.track, expected != null, "Una ausencia no dibuja una barra de cero");
      }
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".icr-source a")].map(link=>link.href).sort()'), keys.filter(key => data.sources[key]).map(key => data.sources[key].source_url).sort());
      const body = await evaluate('document.querySelector(".icr-report").textContent');
      assert.ok(!body.includes(excluded.name)); assert.doesNotMatch(body, /SYNTHETIC MUTATION|999999/);
      const directory = process.env.FA360_DEMO_EVIDENCE || path.join(__dirname, "../warehouse-qa");
      await fs.mkdir(directory, {recursive:true});
      const {cssContentSize:content, contentSize:fallback} = await send("Page.getLayoutMetrics");
      const size = content || fallback;
      const png = Buffer.from((await send("Page.captureScreenshot", {format:"png", captureBeyondViewport:true, clip:{x:0, y:0, width:Math.ceil(size.width), height:Math.ceil(size.height), scale:1}})).data, "base64");
      await send("Emulation.setDeviceMetricsOverride", {width:1040, height:718, deviceScaleFactor:1, mobile:false});
      await send("Emulation.setEmulatedMedia", {media:"print"});
      assert.equal(await evaluate('getComputedStyle(document.querySelector(".icr-toolbar")).display'), "none");
      assert.ok(await evaluate('[...document.querySelectorAll(".icr-note textarea")].every(input=>getComputedStyle(input).display==="none")'));
      assert.ok(await evaluate('[...document.querySelectorAll(".icr-printed-note")].every(note=>getComputedStyle(note).display!=="none")'));
      assert.ok(await evaluate('[...document.querySelectorAll(".icr-sheet,.icr-chart,.icr-table-wrap")].every(element=>element.scrollWidth<=element.clientWidth+1)'));
      const pdf = Buffer.from((await send("Page.printToPDF", {preferCSSPageSize:true, printBackground:true})).data, "base64");
      await fs.writeFile(path.join(directory, reportFile(count) + ".pdf"), pdf);
      const result = inspectPDF(pdf);
      assert.ok(result.text.replace(/\s/g, "").includes("FOOTBALLANALYSIS360"), "El PDF conserva la identidad FA360 incluso con espaciado tipográfico");
      for (const expected of [...selected.map(player => player.name), "2026/27", "PJ", "N/D", "Remates", "Goles", "Asistencias", "Ocasiones creadas", "indiansuperleague.com", "Aplicación condicionada", "Si necesitas", "Si el equipo necesita", "Minutos acreditados", "Fuentes oficiales por métrica", "Sin valoración incorporada.", capture.version]) assert.ok(result.text.includes(expected), "PDF sin " + expected);
      assert.ok(!result.text.includes(excluded.name));
      assert.doesNotMatch(result.text, /SYNTHETIC MUTATION|999999|2021\/22|StatsBomb|Vaciar selección|Imprimir \/ Guardar PDF/);
      for (const metric of keys) for (const player of selected) {
        const value = player.metrics[metric];
        if (value) assert.match(result.text, new RegExp(`\\b${value.appearances}\\s+PJ\\b`));
      }
      const name = reportFile(count);
      await fs.writeFile(path.join(directory, name + ".pdf"), pdf);
      await fs.writeFile(path.join(directory, name + ".png"), png);
      await fs.writeFile(path.join(directory, name + ".metadata.json"), JSON.stringify({
        schema:"fa360.isl.comparison-report-evidence-v1", commit:process.env.GITHUB_SHA || null,
        version_status:process.env.GITHUB_SHA ? "ci-commit" : "local-working-tree-without-ci-sha", report_version:capture.version, generated_at:capture.generatedAt,
        evidence:"real repository data; no synthetic player statistics or analyst notes", input_manifest:"data/verified/isl-player-metrics-current.json", input_snapshot:manifest.path,
        snapshot_date:manifest.snapshot_date, checked_at:manifest.checked_at, selected_ids:ids, primary_metric:"shots", pdf_pages:result.pages, paper:"A4 landscape",
        assertions:{frozen_snapshot:true, original_inputs_changed_after_capture:true, source_numbers_and_appearances_preserved:true, missing_values_not_zero:true, text_within_page_bounds:true, unrelated_players_excluded:true},
        browser:"Chromium via CDP", popup_mode:"same-document substitute; real popup and Safari require separate verification", screen_viewport:{width:820,height:1180}, artifacts:[name + ".pdf", name + ".png"]
      }, null, 2) + "\n");
    });
  });

for (const basis of ["total", "per_appearance"]) for (const kind of ["goalkeepers", "mixed"]) test(`Informe real ${kind} ${basis}: fechas por categoría, CS ausente y PDF de tres páginas`,
  {skip:!chrome && "Requiere Chromium", timeout:90000}, async () => {
    const manifest = JSON.parse(await fs.readFile(path.join(__dirname, "../data/verified/isl-player-metrics-current.json"), "utf8"));
    const data = JSON.parse(await fs.readFile(path.resolve(__dirname, "..", manifest.path), "utf8"));
    const keepers = data.players.filter(player => player.metrics.saves != null), absent = keepers.filter(player => player.metrics.clean_sheets == null);
    assert.equal(keepers.length, 20); assert.equal(absent.length, 4);
    const selected = [keepers.find(player => player.metrics.clean_sheets != null), absent.find(p => !p.metrics.chances_created && !p.metrics.shots)];
    if (kind === "mixed") selected.push(...data.players.filter(player => player.position?.value !== "GK" && !player.metrics.saves && !player.metrics.clean_sheets).slice(0, 3));
    const ids = selected.map(player => player.isl_player_id), metricKeys = kind === "mixed" ? [...keys, "saves", "clean_sheets"] : ["saves", "clean_sheets"];
    const name = "isl-comparison-report-" + kind + "-" + ids.length + (basis === "per_appearance" ? "-per-appearance" : "");
    await withPage("scouting.html?compare=" + ids.join(",") + "&metric=saves&basis=" + basis, async ({send, evaluate, wait}) => {
      await send("Emulation.setDeviceMetricsOverride", {width:820, height:1180, deviceScaleFactor:1, mobile:false});
      await wait('!!document.querySelector(".icp-report-open")');
      assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'), ids.length);
      assert.equal(await evaluate('document.querySelector("#icp-basis").value'), basis);
      await evaluate('window.open=()=>window;document.querySelector(".icp-report-open").click()');
      await wait('document.querySelectorAll(".icr-sheet").length===3');
      await evaluate("document.fonts.ready");
      assert.equal(await evaluate('document.querySelector(".icr-report").dataset.basis'), basis);
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".icr-metrics-table tr[data-metric]")].map(row=>row.dataset.metric)'), metricKeys);
      assert.equal(await evaluate('document.querySelectorAll(".icr-chart").length'), metricKeys.length);
      assert.equal(await evaluate('document.querySelectorAll(".icr-reading").length'), kind === "mixed" ? 3 : 1);
      assert.equal(await evaluate('document.querySelector(".icr-chart[data-primary=true]").dataset.metric'), "saves");
      const displayed = await evaluate('[...document.querySelectorAll(".icr-chart")].flatMap(chart=>[...chart.querySelectorAll(".icr-bar-row")].map(row=>({metric:chart.dataset.metric,id:row.dataset.playerId,value:row.querySelector(".icr-bar-value").textContent,pj:row.querySelector(".icr-bar-pj").textContent,track:!!row.querySelector(".icr-bar-track"),width:row.querySelector(".icr-bar-fill")?.style.width||null})))');
      for (const key of metricKeys) for (const player of selected) {
        const row = displayed.find(row => row.metric === key && row.id === player.isl_player_id), value = player.metrics[key];
        assert.ok(row); assert.equal(row.value, value == null ? "N/D" : basis === "per_appearance" ? perAppearanceFormat.format(value.value / value.appearances) : String(value.value));
        assert.equal(row.pj, value == null ? "PJ N/D" : (basis === "per_appearance" ? value.value + " total · " : "") + value.appearances + " PJ"); assert.equal(row.track, value != null);
        if (value) {
          const measures = selected.map(item => item.metrics[key]).filter(Boolean).map(item => basis === "per_appearance" ? item.value / item.appearances : item.value);
          const maximum = Math.max(...measures), measure = basis === "per_appearance" ? value.value / value.appearances : value.value;
          assert.ok(Math.abs(parseFloat(row.width) - (maximum > 0 ? 100 * measure / maximum : 0)) < 0.001, "La barra usa la base seleccionada sin redondear primero la tasa");
        } else assert.equal(row.width, null);
      }
      const dates = await evaluate('[...document.querySelectorAll(".icr-metrics-table tr[data-metric]")].map(row=>({key:row.dataset.metric,date:row.querySelector(".icr-metric-date")?.textContent}))');
      const formatStamp = value => new Intl.DateTimeFormat("es-ES", {timeZone:"Europe/Madrid", dateStyle:"short", timeStyle:"medium"}).format(new Date(value)) + " · Madrid";
      for (const key of metricKeys) if (data.sources[key]) assert.equal(dates.find(item => item.key === key).date, "Consulta: " + formatStamp(data.sources[key].checked_at));
      const body = await evaluate('document.querySelector(".icr-report").textContent');
      assert.match(body, /Corte de partidos declarado/);
      if (basis === "per_appearance") {
        assert.match(body, /Lectura por PJ publicado/); assert.match(body, /no mide el porcentaje de remates detenidos/);
        assert.equal(await evaluate('[...document.querySelectorAll(".icr-basis")].filter(node=>node.textContent.includes("Por PJ publicado")).length'), 3);
      }
      assert.doesNotMatch(body, /\d[.,]?\d*\s?%|porcentaje de paradas|tasa de paradas/i);
      if (kind === "mixed") assert.match(body, /fechas u horas distintas/);
      assert.deepEqual(await evaluate('[...document.querySelectorAll(".icr-source a")].map(link=>link.href).sort()'), metricKeys.filter(key => data.sources[key]).map(key => data.sources[key].source_url).sort());
      assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
      assert.ok(await evaluate('[...document.querySelectorAll(".icr-chart,.icr-reading,.icr-table-wrap")].every(element=>element.scrollWidth<=element.clientWidth+1)'));
      const directory = process.env.FA360_DEMO_EVIDENCE || path.join(__dirname, "../warehouse-qa");
      await fs.mkdir(directory, {recursive:true});
      const {cssContentSize:content, contentSize:fallback} = await send("Page.getLayoutMetrics"), size = content || fallback;
      const png = Buffer.from((await send("Page.captureScreenshot", {format:"png", captureBeyondViewport:true, clip:{x:0, y:0, width:Math.ceil(size.width), height:Math.ceil(size.height), scale:1}})).data, "base64");
      await send("Emulation.setDeviceMetricsOverride", {width:390, height:900, deviceScaleFactor:1, mobile:false});
      assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
      await send("Emulation.setDeviceMetricsOverride", {width:1040, height:718, deviceScaleFactor:1, mobile:false});
      await send("Emulation.setEmulatedMedia", {media:"print"});
      const pdf = Buffer.from((await send("Page.printToPDF", {preferCSSPageSize:true, printBackground:true})).data, "base64");
      // Retain the actual output even if the pagination gate fails, so CI can show the cause.
      await fs.writeFile(path.join(directory, name + ".pdf"), pdf); await fs.writeFile(path.join(directory, name + ".png"), png);
      const result = inspectPDF(pdf);
      for (const expected of [...selected.map(player => player.name), "Paradas", "Porterías a cero", "N/D", "Minutos acreditados", "Fuentes oficiales por métrica", "Corte de partidos declarado"]) assert.ok(result.text.includes(expected), "PDF sin " + expected);
      assert.doesNotMatch(result.text, /\d[.,]?\d*\s?%|porcentaje de paradas|tasa de paradas/i);
      if (basis === "per_appearance") {
        for (const expected of ["Por PJ publicado", "Lectura por PJ publicado", "no mide el porcentaje de remates detenidos"]) assert.ok(result.text.includes(expected), "PDF sin " + expected);
        for (const key of metricKeys) for (const player of selected) {
          const value = player.metrics[key];
          if (value) {
            assert.ok(result.text.includes(perAppearanceFormat.format(value.value / value.appearances) + " / PJ"));
            assert.ok(result.text.includes(value.value + " total · " + value.appearances + " PJ"));
          }
        }
      }
      for (const key of metricKeys) if (data.sources[key]) assert.ok(result.text.includes(formatStamp(data.sources[key].checked_at)));
      await fs.writeFile(path.join(directory, name + ".metadata.json"), JSON.stringify({
        schema:"fa360.isl.comparison-report-evidence-v1", commit:process.env.GITHUB_SHA || null,
        evidence:"real repository data; goalkeeper and mixed comparisons; no synthetic statistics or analyst notes", input_snapshot:manifest.path,
        selected_ids:ids, primary_metric:"saves", basis, metric_keys:metricKeys, source_checked_at:Object.fromEntries(metricKeys.filter(key=>data.sources[key]).map(key=>[key,data.sources[key].checked_at])),
        results_cutoff:data.results_cutoff, minutes_available:false, pdf_pages:result.pages, paper:"A4 landscape",
        assertions:{source_numbers_and_appearances_preserved:true, derived_values_use_own_appearances:basis === "per_appearance", missing_clean_sheets_not_zero:true, category_dates_visible:true, no_save_percentage:true, text_within_page_bounds:true},
        browser:"Chromium via CDP", popup_mode:"same-document substitute; real popup and Safari require separate verification", artifacts:[name + ".pdf", name + ".png"]
      }, null, 2) + "\n");
    });
  });

test("Informe desde Scouting: Gurmeet y Vishal conservan el foco de ocasiones creadas",
  {skip:!chrome && "Requiere Chromium", timeout:60000}, async () => withPage("scouting.html?compare=55664,26757&metric=chances_created", async ({evaluate, wait}) => {
    await wait('!!document.querySelector(".icp-report-open")');
    assert.equal(await evaluate('document.querySelector("#icp-metric").value'), "chances_created");
    await evaluate('window.open=()=>window;document.querySelector(".icp-report-open").click()');
    await wait('document.querySelectorAll(".icr-sheet").length===3');
    assert.equal(await evaluate('document.querySelector(".icr-chart[data-primary=true]").dataset.metric'), "chances_created");
    assert.equal(await evaluate('document.querySelectorAll(".icr-chart").length'), 6);
    assert.equal(await evaluate('document.querySelectorAll(".icr-reading").length'), 3);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(\'.icr-chart[data-metric="chances_created"] .icr-bar-row\')].map(row=>({id:row.dataset.playerId,value:row.querySelector(".icr-bar-value").textContent,pj:row.querySelector(".icr-bar-pj").textContent}))'), [
      {id:"55664",value:"2",pj:"10 PJ"}, {id:"26757",value:"2",pj:"11 PJ"}
    ]);
  }));

test("Informe: fuente mezclada rechazada y popup bloqueado conserva selección y captura válida",
  {skip:!chrome && "Requiere Chromium", timeout:60000}, async () => {
    // Explicit synthetic fixture for rejection behaviour; no files are emitted.
    const data = fixture(), setup = `window.__syntheticReportQA={data:${JSON.stringify(data)},manifest:${JSON.stringify(syntheticManifest())},offline:false};const originalFetch=window.fetch.bind(window);window.fetch=(...args)=>{const u=String(args[0]);if(u.includes("isl-player-metrics-current.json")||u.includes("isl-player-metrics-2026-12-10.json")){return Promise.resolve(window.__syntheticReportQA.offline?new Response("Offline",{status:503}):new Response(JSON.stringify(u.includes("-current.json")?window.__syntheticReportQA.manifest:window.__syntheticReportQA.data),{status:200,headers:{"Content-Type":"application/json"}}))}return originalFetch(...args)};`;
    await withPage("tests/fixtures/isl-player-current.html", async ({evaluate, wait}) => {
      await wait('document.querySelector(".icp-status")?.textContent.includes("6 jugadores")');
      const rejected = await evaluate(`(async()=>{
        const api=await import(${JSON.stringify(moduleURL)}), original=window.__syntheticReportQA.data;
        const mixed=structuredClone(original);mixed.players[0].metrics.goals.source_url="https://gioscore.com/football/player/synthetic/1001";
        const foreign=structuredClone(original);foreign.provider="Another provider";
        return [mixed,foreign].map(data=>{try{api.buildCurrentPlayerComparisonReport(data,["1001","1002"]);return false}catch{return true}});
      })()`);
      assert.deepEqual(rejected, [true, true]);
      assert.equal(await evaluate('document.querySelectorAll(".icr-report").length'), 0);
      await evaluate('document.querySelector(\'.icp-list button[data-player-id="1001"]\').click();document.querySelector(\'.icp-list button[data-player-id="1002"]\').click()');
      await wait('!!document.querySelector(".icp-report-open")');
      await evaluate('window.__syntheticReportQA.offline=true;document.querySelector(".icp-refresh").click()');
      await wait('!document.querySelector(".icp-refresh").disabled');
      assert.match(await evaluate('document.querySelector(".icp-status").textContent'), /conserva/);
      await evaluate('window.__popupAttempted=0;window.open=()=>{window.__popupAttempted++;return null};document.querySelector(".icp-report-open").click()');
      assert.equal(await evaluate("window.__popupAttempted"), 1);
      assert.match(await evaluate('document.querySelector(".icp-selection-status").textContent'), /bloqueó.*Permite ventanas/);
      assert.equal(await evaluate('document.querySelectorAll(".icp-chip").length'), 2);
      assert.equal(await evaluate('document.querySelectorAll(".icr-report").length'), 0);
      assert.match(await evaluate('document.querySelector(".icp-comparison").textContent'), /3 · 8 PJ/);
    }, setup);
  });
