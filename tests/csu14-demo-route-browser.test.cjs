const test = require("node:test");
const assert = require("node:assert/strict");
const {execFileSync} = require("node:child_process");
const fs = require("node:fs/promises");
const path = require("node:path");
const {chrome, withPage} = require("./helpers/browser.cjs");

test("CSU14: portada, Piloto ISL, Rival, PDF y Scouting enlazan en Chromium",
  {skip: !chrome && "Requiere Chromium", timeout: 90000},
  async () => withPage("presentacion-csu14.html", async ({wait, evaluate, send}) => {
    const evidence = process.env.FA360_DEMO_EVIDENCE;
    if (evidence) await fs.mkdir(evidence, {recursive: true});

    async function capture(name) {
      if (!evidence) return;
      const {data} = await send("Page.captureScreenshot", {format: "png"});
      await fs.writeFile(path.join(evidence, name + ".png"), Buffer.from(data, "base64"));
    }

    async function click(selector) {
      await wait(`!!document.querySelector(${JSON.stringify(selector)})`);
      await evaluate(`void document.querySelector(${JSON.stringify(selector)}).click()`);
    }

    await wait('document.querySelector("#navCrest")?.naturalWidth > 0 && document.querySelector("#homeResultsRefresh")?.disabled === false && document.querySelector("#liveGames")?.textContent !== "—"');
    await capture("01-portada");
    await click('header nav a[href="./piloto-isl.html"]');
    await wait('location.pathname.endsWith("/piloto-isl.html") && document.querySelector("#currentClub")?.disabled === false');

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
    await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available === "false"');
    assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'), /N\/D/);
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
    if (evidence) await fs.writeFile(path.join(evidence, "informe-bengaluru.pdf"), pdf);

    await click('header nav a[href="./scouting.html"]');
    await wait('location.pathname.endsWith("/scouting.html") && document.querySelectorAll("#publicKpis .kpi").length === 5');
    assert.match(await evaluate('document.querySelector("#publicStatus").textContent'), /Archivo espacial:/);
    await capture("04-scouting");
    await click('main a[href="./estudio-individual.html"]');
    await wait('location.pathname.endsWith("/estudio-individual.html") && document.querySelector("#club")?.disabled === false');
  }));
