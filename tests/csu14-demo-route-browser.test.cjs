const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const {chrome, withPage} = require("./helpers/browser.cjs");

test("CSU14: recorrido público por PJ, campogramas por muestra, estudio detallado e informes verificables",
  {skip: !chrome && "Requiere Chromium", timeout: 150000},
  async () => withPage("presentacion-csu14.html", async ({wait, evaluate, send}) => {
    const evidence = process.env.FA360_DEMO_EVIDENCE || path.join(__dirname, "../warehouse-qa");
    await fs.mkdir(evidence, {recursive: true});
    const manifest = JSON.parse(await fs.readFile(path.join(__dirname, "../data/verified/isl-player-metrics-current.json"), "utf8"));
    const actual = JSON.parse(await fs.readFile(path.resolve(__dirname, "..", manifest.path), "utf8"));
    const ids = ["157105", "186472"], players = ids.map(id => actual.players.find(player => player.isl_player_id === id));
    assert.ok(players.every(Boolean), "La pareja debe existir en la captura publicada");
    const basis = "per_appearance", primaryRates = players.map(player => (player.metrics.shots.value / player.metrics.shots.appearances).toLocaleString("es-ES", {minimumFractionDigits:2, maximumFractionDigits:2}));
    const artifacts = [];

    async function capture(name) {
      if (!evidence) return;
      const {data} = await send("Page.captureScreenshot", {format: "png"});
      await fs.writeFile(path.join(evidence, name + ".png"), Buffer.from(data, "base64"));
      artifacts.push(name + ".png");
    }

    async function click(selector) {
      await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
      await evaluate(`void document.querySelector(${JSON.stringify(selector)}).click()`);
    }

    await wait('document.querySelector("#navCrest")?.naturalWidth > 0 && document.querySelector("#homeResultsRefresh")?.disabled === false && document.querySelector("#liveGames")?.textContent !== "—"');
    await capture("01-portada");
    assert.equal(await evaluate('document.querySelector("#herramientas-complementarias").open'), false);
    await click('.demo-guide-jump[href="#guion-demo"]');
    await evaluate('document.querySelector("#guion-demo").scrollIntoView({block:"start",behavior:"instant"})');
    assert.deepEqual(await evaluate(`(() => {
      const guide=document.querySelector("#guion-demo"), heading=document.querySelector("#demoRouteTitle"), rect=heading.getBoundingClientRect();
      const visible=rect.width>0 && rect.height>0 && rect.top>=0 && rect.bottom<=innerHeight && heading.contains(document.elementFromPoint(rect.left+rect.width/2,rect.top+rect.height/2));
      return {visible, outsideDetails:guide.closest("details")===null, detailsOpen:document.querySelector("#herramientas-complementarias").open};
    })()`), {visible:true, outsideDetails:true, detailsOpen:false});
    const exampleLink = new URL(await evaluate('[...document.querySelectorAll("#guion-demo .demo-steps li")].find(step=>step.querySelector("h3").textContent==="Nemil y Chiki").querySelector("a").href'));
    assert.ok(exampleLink.pathname.endsWith("/scouting.html"));
    assert.deepEqual(exampleLink.searchParams.get("compare").split(","), ids);
    assert.equal(exampleLink.searchParams.get("metric"), "shots");
    assert.equal(exampleLink.searchParams.get("basis"), basis);
    assert.equal(exampleLink.hash, "#islCurrentPlayers");
    const analysisLink = new URL(await evaluate('document.querySelector("#demoMultiAnalysis").href'));
    assert.ok(analysisLink.pathname.endsWith("/analisis-partidos.html"));
    for (const [key, value] of Object.entries({league:"IND_1_super-league",season:"2026/27",team:"FC Goa",mode:"single",matches:"194669",metric:"shots",basis,from:"scouting"})) assert.equal(analysisLink.searchParams.get(key), value);
    assert.deepEqual(analysisLink.searchParams.get("compare").split(","), ids);
    const homeAnalysis = new URL(await evaluate('document.querySelector("#homeMultiAnalysis").href'));
    assert.equal(homeAnalysis.pathname, analysisLink.pathname);
    for (const key of ["league","season"]) assert.equal(homeAnalysis.searchParams.get(key), analysisLink.searchParams.get(key));
    assert.equal(homeAnalysis.searchParams.get("mode"), "played");
    assert.equal(homeAnalysis.searchParams.has("team"), false);
    assert.equal(homeAnalysis.searchParams.has("matches"), false);
    const punjabLink = new URL(await evaluate('document.querySelector("#demoPunjabAnalysis").href'));
    assert.equal(punjabLink.pathname, analysisLink.pathname);
    assert.equal(punjabLink.searchParams.get("team"), "Punjab FC");
    assert.equal(punjabLink.searchParams.get("mode"), "selected");
    assert.deepEqual(punjabLink.searchParams.get("matches").split(","), ["194648","194672"]);
    await capture("01b-guion-demo");
    await click('#funciones-principales a[data-area="teams"]');
    await wait('location.pathname.endsWith("/piloto-isl.html") && document.querySelector("#currentClub")?.disabled === false');

    await evaluate('const NativeDate=Date;window.Date=class extends NativeDate{constructor(...a){super(...(a.length?a:["2026-12-25T12:00:00Z"]))}}');
    for (const [club, crest] of [["Odisha FC", "Odisha_FC.svg"], ["Bengaluru FC", "Bengaluru_FC.svg"]]) {
      await evaluate(`(() => {
        const select = document.querySelector("#currentClub");
        select.value = ${JSON.stringify(club)};
        select.dispatchEvent(new Event("change", {bubbles: true}));
      })()`);
      await wait(`document.querySelector("#selectedClubIdentity img")?.src.endsWith(${JSON.stringify(crest)}) && document.querySelector("#selectedClubIdentity img")?.naturalWidth > 0`);
      const link = new URL(await evaluate('document.querySelector("#openSelectedRival").href'));
      assert.equal(link.searchParams.get("team"), club);
      assert.equal(link.hash, "#rival");
    }
    await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available === "true"');
    assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'), /Bengaluru FC — Kerala Blasters FC/);
    await evaluate('document.querySelector("#actual").scrollIntoView({behavior: "instant"})');
    await capture("02-piloto-isl");

    await click("#openSelectedRival");
    await wait('location.pathname.endsWith("/demo-csu5.html") && document.querySelector("#team")?.value === "Bengaluru FC" && document.querySelector("#printVisualReport")?.disabled === false');
    await wait('document.querySelector("#rivalReportClubBadge img")?.naturalWidth > 0 && document.querySelector("#rivalAggregateDashboard .rival-aggregate-card")');
    assert.equal(await evaluate('getComputedStyle(document.documentElement).getPropertyValue("--club-primary").trim()'), "#2B479C");
    assert.match(await evaluate('document.querySelector("#rivalReportClubBadge img").src'), /Bengaluru_FC\.svg$/);
    assert.equal(await evaluate('document.querySelector(".rival-visual-grid").hidden'), false);
    assert.equal(await evaluate('document.querySelectorAll(".rival-visual-grid .rival-pitch-unavailable").length'), 5);
    await evaluate('document.querySelector("#rivalVisualReport").scrollIntoView({behavior: "instant"})');
    await capture("03-rival");

    await evaluate('window.print = () => { window.qaPrintRequested = true; }');
    await click("#printVisualReport");
    assert.equal(await evaluate("window.qaPrintRequested"), true);
    assert.equal(await evaluate('document.body.classList.contains("fa360-print-visual")'),true);
    assert.equal(await evaluate('matchMedia("print").matches'),false);
    const {data} = await send("Page.printToPDF", {preferCSSPageSize: true, printBackground: true});
    const pdf = Buffer.from(data, "base64");
    const text = execFileSync("pdftotext", ["-layout", "-", "-"], {input: pdf, encoding: "utf8"}).normalize("NFC");
    assert.match(text, /Bengaluru FC/);
    assert.match(text, /Fuente espacial/);
    assert.match(text, /Sin eventos espaciales del equipo Bengaluru FC/);
    assert.match(text, /N\/D · Sin eventos espaciales del equipo Bengaluru FC/);
    assert.match(text, /Tiros\s+Ocasiones creadas/);
    assert.doesNotMatch(text, /Exportar informe PDF/);
    assert.doesNotMatch(text, /Evolución reciente del equipo/);
    assert.doesNotMatch(text, /Resultados recientes/);
    assert.doesNotMatch(text, /Datos avanzados · captura archivada/);
    assert.match(text, /Radiografía estadística/);
    await fs.writeFile(path.join(evidence, "informe-bengaluru.pdf"), pdf);
    artifacts.push("informe-bengaluru.pdf");

    await click('header nav a[href="./scouting.html"]');
    await wait('location.pathname.endsWith("/scouting.html") && document.querySelectorAll("#publicKpis .kpi").length === 5');
    assert.match(await evaluate('document.querySelector("#publicStatus").textContent'), /Archivo espacial:/);
    await capture("04-scouting");
    await click('main a[href="./estudio-individual.html"]');
    await wait('location.pathname.endsWith("/estudio-individual.html") && document.querySelector("#club")?.disabled === false');

    // Keep the historical route above, then rehearse the current public route.
    await click('header nav a[href="./presentacion-csu14.html"]');
    await wait('location.pathname.endsWith("/presentacion-csu14.html")');
    await click('#guion-demo a[href="./scouting.html#islCurrentPlayers"]');
    await wait('document.querySelector(".icp-case-preset") && !document.querySelector(".icp-refresh").disabled');
    await evaluate('document.querySelector("#icp-metric").value="shots";document.querySelector("#icp-metric").dispatchEvent(new Event("change"))');
    await click(".icp-case-preset");
    await wait('document.querySelectorAll(".icp-chip").length===2 && !!document.querySelector(".icp-report-open")');
    await evaluate('document.querySelector("#icp-basis").value="per_appearance";document.querySelector("#icp-basis").dispatchEvent(new Event("change"))');
    assert.equal(await evaluate('document.querySelector("#islCurrentPlayers").dataset.basis'), basis);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".icp-bar-row>strong")].map(node=>node.textContent)'), players.map((player,index)=>primaryRates[index]+" por PJ · "+player.metrics.shots.value+" / "+player.metrics.shots.appearances+" PJ"));
    assert.match(await evaluate('document.querySelector(".icp-comparison").textContent'), /N\/D/);
    const caseLink = new URL(await evaluate('document.querySelector(".icp-reading-evidence a").href'));
    assert.deepEqual(caseLink.searchParams.get("compare").split(","), ids);
    assert.equal(caseLink.searchParams.get("metric"), "shots");
    assert.equal(caseLink.searchParams.get("basis"), basis);
    assert.equal(caseLink.searchParams.get("from"), "scouting");
    await evaluate('document.querySelector(".icp-chosen").scrollIntoView({behavior:"instant"})');
    await capture("05-comparacion-nemil-chiki");
    await click('header.fa-workspace .fa-logo[href*="presentacion-csu14.html"]');
    await wait('location.pathname.endsWith("/presentacion-csu14.html") && !!document.querySelector("#demoMultiAnalysis")');
    await click("#demoMultiAnalysis");
    await wait('location.pathname.endsWith("/analisis-partidos.html") && ["ready","partial"].includes(document.querySelector("#analysisStatus")?.dataset.state) && document.querySelector("#analysisDeepStudy")?.hidden === false && document.querySelector("#analysisDeepStudy").getClientRects().length > 0');
    const deepLink = new URL(await evaluate('document.querySelector("#analysisDeepStudy").href'));
    assert.match(deepLink.pathname, /\/(?:estudio-partido|caso-goa-kerala)\.html$/);
    assert.equal(deepLink.searchParams.get("match"), "194669");
    assert.equal(deepLink.searchParams.get("studyTeam"), "FC Goa");
    assert.deepEqual(deepLink.searchParams.get("compare").split(","), ids);
    for (const [key, value] of Object.entries({metric:"shots",basis,from:"scouting"})) assert.equal(deepLink.searchParams.get(key), value);
    await capture("05b-campogramas-goa");
    await click("#analysisDeepStudy");
    await wait('document.querySelector("#studyContent")?.dataset.matchId === "194669" && document.querySelector("#studyPrint")?.disabled === false');
    for (const [id, value] of [["studyTeam", "t_2KWKFi"], ["studyPlayer", "p_0irspC"], ["studyPeriod", "SecondHalf"], ["studyScoreState", "behind"]]) {
      await evaluate(`{const control=document.getElementById(${JSON.stringify(id)});control.value=${JSON.stringify(value)};control.dispatchEvent(new Event("change"));}`);
    }
    await click('#studyEventList [data-event-id="s_1y72I1"]');
    assert.match(await evaluate('document.querySelector("#studyFilterContext").textContent'), /Muhammed Nemil.*Segunda parte.*Por detrás/);
    assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'), 4);
    await evaluate('document.querySelector("#studyMapHeading").scrollIntoView({behavior:"instant"})');
    await capture("06-estudio-goa-kerala");
    await evaluate('window.print=()=>{window.qaStudyPrintRequested=true}');
    await click("#studyPrint");
    assert.equal(await evaluate("window.qaStudyPrintRequested"), true);
    const casePDF = Buffer.from((await send("Page.printToPDF", {preferCSSPageSize:true, printBackground:true, paperWidth:8.2677165354, paperHeight:11.6929133858})).data, "base64");
    await fs.writeFile(path.join(evidence, "estudio-goa-kerala.pdf"), casePDF);
    const caseText = execFileSync("pdftotext", ["-layout", "-", "-"], {input:casePDF, encoding:"utf8"}).normalize("NFC").replace(/\s+/g, " ");
    for (const expected of ["FC Goa", "Kerala", "2026/27", "Muhammed Nemil", "Chiki", "Por detrás", "Segunda parte", "N/D", "PitchAPI", "0,33", "1,03", "hipótesis"]) assert.ok(caseText.includes(expected), "PDF del caso sin " + expected);
    assert.match(caseText, /Si el visionado confirma/);
    assert.doesNotMatch(caseText, /Imprimir estudio \/ guardar PDF|2021\/22|StatsBomb/);
    assert.match(caseText, /Fuentes, método y alcance|Acta oficial|Crónica oficial/);
    const casePages = Number(execFileSync("pdfinfo", ["-"], {input:casePDF, encoding:"utf8"}).match(/Pages:\s+(\d+)/)?.[1]);
    assert.ok(Number.isInteger(casePages) && casePages > 0);
    await fs.writeFile(path.join(evidence, "estudio-goa-kerala.pdf"), casePDF);
    artifacts.push("estudio-goa-kerala.pdf");

    const returnLink = new URL(await evaluate('document.querySelector("#studyBackComparison").href'));
    assert.ok(returnLink.pathname.endsWith("/scouting.html"));
    assert.deepEqual(returnLink.searchParams.get("compare").split(","), ids);
    assert.equal(returnLink.searchParams.get("metric"), "shots");
    assert.equal(returnLink.searchParams.get("basis"), basis);
    await click("#studyBackComparison");
    await wait('location.pathname.endsWith("/scouting.html") && document.querySelectorAll(".icp-chip").length===2 && document.querySelector("#icp-metric")?.value==="shots" && document.querySelector("#icp-basis")?.value==="per_appearance"');
    assert.deepEqual(await evaluate('[...document.querySelector(".icp-reading-facts").children].map(row=>row.dataset.playerId)'), ids);

    // The single-target CDP helper cannot drive a second window. The substitute
    // deliberately changes the source selection after build, before rendering.
    // It verifies capture isolation, not real popup/Safari behaviour.
    await evaluate(`window.open=()=>{window.qaPopupSubstitution=true;document.querySelector(".icp-chip").click();document.querySelector("#icp-metric").value="goals";document.querySelector("#icp-metric").dispatchEvent(new Event("change"));document.querySelector("#icp-basis").value="total";document.querySelector("#icp-basis").dispatchEvent(new Event("change"));window.qaSourceSelectionAfterCapture=document.querySelectorAll(".icp-chip").length;window.qaSourceBasisAfterCapture=document.querySelector("#icp-basis").value;return window;}`);
    await click(".icp-report-open");
    await wait('!!document.querySelector(".icr-report") && !!document.querySelector(".icr-print")');
    await evaluate('document.fonts.ready');
    await wait('[...document.images].every(image=>image.complete)');
    assert.equal(await evaluate("window.qaSourceSelectionAfterCapture"), 1);
    assert.equal(await evaluate("window.qaSourceBasisAfterCapture"), "total");
    assert.equal(await evaluate('document.querySelector(".icr-report").dataset.basis'), basis);
    assert.equal(await evaluate('document.querySelector(".icr-chart[data-primary=true]").dataset.metric'), "shots");
    const reportText = await evaluate('document.querySelector(".icr-report").textContent');
    assert.match(reportText, /Por PJ publicado/);
    for (const rate of primaryRates) assert.ok(reportText.includes(rate), "La vista previa debe conservar la tasa " + rate);
    for (const player of players) assert.ok(reportText.includes(player.name));
    const unrelated = actual.players.find(player => !ids.includes(player.isl_player_id));
    assert.ok(!reportText.includes(unrelated.name), "El informe no debe arrastrar el directorio");
    assert.equal(await evaluate('document.querySelectorAll(".icr-sheet").length'), 3);
    await evaluate('window.scrollTo(0,0)');
    await capture("07-informe-comparacion-nemil-chiki");
    const comparisonPDF = Buffer.from((await send("Page.printToPDF", {preferCSSPageSize:true, printBackground:true})).data, "base64");
    const comparisonText = execFileSync("pdftotext", ["-", "-"], {input:comparisonPDF, encoding:"utf8"}).normalize("NFC").replace(/\s+/g, " ");
    for (const expected of [...players.map(player => player.name), "FC Goa", "2026/27", "PJ", "N/D", "Remates", "indiansuperleague.com", "Si necesitas", "Si el equipo necesita"]) assert.ok(comparisonText.includes(expected), "PDF de comparación sin " + expected);
    assert.match(comparisonText, /Por PJ publicado/);
    for (const rate of primaryRates) assert.ok(comparisonText.includes(rate), "PDF de comparación sin la tasa " + rate);
    assert.ok(!comparisonText.includes(unrelated.name));
    assert.doesNotMatch(comparisonText, /Añadir al menos|Vaciar selección|Estudio individual público|2021\/22|StatsBomb/);
    const comparisonInfo = execFileSync("pdfinfo", ["-"], {input:comparisonPDF, encoding:"utf8"});
    assert.match(comparisonInfo, /Pages:\s+3\b/);
    assert.match(comparisonInfo, /Page size:\s+84[01][.\d]* x 59[45][.\d]* pts/);
    await fs.writeFile(path.join(evidence, "informe-comparacion-nemil-chiki.pdf"), comparisonPDF);
    artifacts.push("informe-comparacion-nemil-chiki.pdf");
    await fs.writeFile(path.join(evidence, "csu14-recorrido-metadata.json"), JSON.stringify({
      schema:"fa360.csu14-public-route-evidence-v1", generated_at:new Date().toISOString(), commit:process.env.GITHUB_SHA || null,
      version_status:process.env.GITHUB_SHA ? "ci-commit" : "local-working-tree-without-ci-sha", evidence:"real repository data; no synthetic player statistics",
      browser:"Chromium via CDP", popup_mode:"same-document substitute; real popup and Safari require separate verification",
      player_snapshot:manifest.path, snapshot_date:manifest.snapshot_date, checked_at:manifest.checked_at, selected_ids:ids, metric:"shots", basis,
      analysis_route:{page:"analisis-partidos.html",league:"IND_1_super-league",season:"2026/27",team:"FC Goa",mode:"single",matches:["194669"],deep_study_context_preserved:true},
      match:{isl_match_id:"194669", filters:{team:"t_2KWKFi", player:"p_0irspC", period:"SecondHalf", score_state:"behind"}, selected_event:"s_1y72I1", pdf_pages:casePages},
      comparison_pdf_pages:3, selection_restored:true, basis_restored:true, report_kept_original_selection:true, report_kept_original_basis:true, artifacts
    }, null, 2) + "\n");
  }));
