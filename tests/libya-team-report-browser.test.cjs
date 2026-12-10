/* Real Libyan standings, unchanged bytes. These acceptance checks exercise the
 * public comparison and create actual Chromium PDF output, not synthetic data. */
const test = require("node:test"), assert = require("node:assert/strict");
const fs = require("node:fs/promises"), syncFs = require("node:fs"), path = require("node:path");
const {createHash} = require("node:crypto");
const {execFileSync} = require("node:child_process");
const {withPage} = require("./helpers/browser.cjs");

const root = path.resolve(__dirname, ".."), directory = path.join(root, "warehouse-qa");
const sourcePath = "data/verified/libya-2026-27.json";
const sourceBytes = syncFs.readFileSync(path.join(root, sourcePath));
const data = JSON.parse(sourceBytes.toString("utf8"));
const hash = bytes => createHash("sha256").update(bytes).digest("hex");
const publicRoot = "https://josefebrero2026.github.io/football-analysis-360/";
const sourceURL = new URL(sourcePath, publicRoot).href;
const sourceHash = hash(sourceBytes);
const options = {timeout: 120000};
const viewport = {width: 1280, height: 1400, deviceScaleFactor: 1, mobile: false};
const metricKeys = ["points_per_match", "goals_for_per_match", "goals_against_per_match", "win_percentage"];
const balanceKeys = ["played", "won", "drawn", "lost", "goals_for", "goals_against", "points", "points_adjustment"];
const ready = 'document.querySelector("#libyaContent")?.hidden === false && document.querySelector("#libyaTeam")?.disabled === false';
const previewReady = 'document.querySelector("#libyaTeamReport")?.open === true';

function sample(ids) {
  return ids.map(id => {
    const team = data.teams.find(row => row.id === id), standing = data.standings.find(row => row.team_id === id);
    assert.ok(team && standing, "Las identidades deben existir en la captura real");
    const n = standing.played, rate = key => n > 0 ? standing[key] / n : null;
    return {...team, standing, groupName: data.competition.groups.find(group => group.id === team.group).name,
      metrics: {points_per_match: rate("points"), goals_for_per_match: rate("goals_for"),
        goals_against_per_match: rate("goals_against"), win_percentage: n > 0 ? 100 * standing.won / n : null}};
  });
}
const sameGroup = sample(["ly-asswehly", "ly-al-madina"]);
const differentGroups = sample(["ly-al-watan", "ly-al-ahli-benghazi"]);
const noExposure = sample(["ly-shabab-al-ghar", "ly-al-watan"]);
const individualRoute = "liga-libia.html?player=" + encodeURIComponent(data.player_stats[0].id) + "#jugadores";

const observe = `(() => {
  const original = window.fetch.bind(window);
  window.__libyaTeamReportQA = {documentToken:String(Date.now()) + Math.random(),printRequests:0,popupAttempts:0,requests:[],dataSHA:null,errors:[]};
  window.print = () => {window.__libyaTeamReportQA.printRequests++;};
  window.open = () => {window.__libyaTeamReportQA.popupAttempts++; return null;};
  addEventListener("error", event => window.__libyaTeamReportQA.errors.push(event.message));
  addEventListener("unhandledrejection", event => window.__libyaTeamReportQA.errors.push(String(event.reason)));
  window.fetch = async (input, init) => {
    const url = new URL(typeof input === "string" ? input : input.url || String(input), location.href);
    window.__libyaTeamReportQA.requests.push(url.href);
    const response = await original(input, init);
    if (url.pathname.endsWith("/data/verified/libya-2026-27.json") && response.ok) {
      const bytes = await response.clone().arrayBuffer(), digest = await crypto.subtle.digest("SHA-256", bytes);
      window.__libyaTeamReportQA.dataSHA = [...new Uint8Array(digest)].map(n => n.toString(16).padStart(2,"0")).join("");
    }
    return response;
  };
})();`;

async function choose(evaluate, id, value) {
  await evaluate(`(() => {const control = document.getElementById(${JSON.stringify(id)}); control.value = ${JSON.stringify(value)}; control.dispatchEvent(new Event("change", {bubbles:true}));})()`);
}
async function click(evaluate, selector) {
  await evaluate(`(() => {const control = document.querySelector(${JSON.stringify(selector)}); control.focus({preventScroll:true}); control.click();})()`);
}
async function waitReady(wait) {
  await wait(ready + ' && window.__libyaTeamReportQA.dataSHA === ' + JSON.stringify(sourceHash));
}
async function choosePair(evaluate, wait, teams) {
  await choose(evaluate, "libyaCompareA", teams[0].id);
  await choose(evaluate, "libyaCompareB", teams[1].id);
  await wait('document.querySelector("#libyaPrepareTeamReport")?.disabled === false');
}
async function pairValues(evaluate) {
  return evaluate('["libyaCompareA","libyaCompareB"].map(id => document.getElementById(id).value)');
}
function assertComparisonURL(href, teams, absolutePublic = false) {
  const url = new URL(href);
  assert.ok(url.pathname.endsWith("/liga-libia.html"));
  assert.equal(url.searchParams.get("compareA"), teams[0].id);
  assert.equal(url.searchParams.get("compareB"), teams[1].id);
  assert.equal(url.searchParams.getAll("compareA").length, 1);
  assert.equal(url.searchParams.getAll("compareB").length, 1);
  assert.equal(url.hash, "#comparar");
  if (absolutePublic) assert.equal(url.origin, new URL(publicRoot).origin);
}

async function assertPreview(evaluate, teams) {
  const actual = await evaluate(`(() => {
    const dialog = document.querySelector("#libyaTeamReport"), sheet = document.querySelector("#libyaTeamReportSheet");
    return {teamA:dialog.dataset.teamA,teamB:dialog.dataset.teamB,generatedAt:dialog.dataset.generatedAt,retrievedDate:dialog.dataset.retrievedDate,
      teamNames:["A","B"].map(letter => document.getElementById("libyaTeamReportTeam"+letter).textContent),
      metrics:[...sheet.querySelectorAll(".ltr-metric")].map(card => ({key:card.dataset.metric, rows:[...card.querySelectorAll(".ltr-bar-row")].map(row => {const track=row.querySelector(".ltr-bar-track"); return {id:row.dataset.teamId,value:row.dataset.value,text:row.textContent,tracks:row.querySelectorAll(".ltr-bar-track").length,fillWidth:row.querySelector(".ltr-bar-fill")?.style.width || null,domain:track?[Number(track.dataset.domainMin),Number(track.dataset.domainMax),Number(track.dataset.zeroPosition)]:null};})})),
      balance:[...sheet.querySelectorAll("#libyaTeamReportTable tr[data-metric]")].map(row => ({key:row.dataset.metric,cells:[...row.querySelectorAll("td")].map(cell => ({id:cell.dataset.teamId,value:cell.dataset.value,text:cell.textContent}))})),
      limits:document.querySelector("#libyaTeamReportLimits").textContent,
      sources:[...document.querySelectorAll("#libyaTeamReportSources .ltr-standing-source")].map(link => ({id:link.dataset.teamId,url:link.href,text:link.textContent})),
      dataURL:sheet.querySelector(".ltr-data-source").href,comparisonURL:sheet.querySelector(".ltr-comparison-source").href,
      text:sheet.textContent,selectors:sheet.querySelectorAll("select,input,button,textarea").length,fits:sheet.scrollWidth <= sheet.clientWidth + 1};
  })()`);
  assert.deepEqual([actual.teamA, actual.teamB], teams.map(team => team.id));
  assert.deepEqual(actual.teamNames, teams.map(team => team.name));
  assert.ok(Number.isFinite(Date.parse(actual.generatedAt)));
  assert.equal(actual.retrievedDate, data.retrieved_date);
  assert.equal(actual.selectors, 0); assert.equal(actual.fits, true);
  assert.deepEqual(actual.metrics.map(metric => metric.key), metricKeys);
  for (const metric of actual.metrics) {
    assert.deepEqual(metric.rows.map(row => row.id), teams.map(team => team.id));
    const domains = metric.rows.filter(row=>row.domain).map(row=>row.domain);
    if (domains.length===2) assert.deepEqual(domains[0],domains[1],"Ambos equipos comparten la escala del mismo indicador");
    metric.rows.forEach((row, index) => {
      const expected = teams[index].metrics[metric.key];
      if (expected === null) {
        assert.equal(row.value, "null"); assert.match(row.text, /N\/D/); assert.equal(row.tracks, 0, "N/D no dibuja una barra de valor cero");
      } else {
        assert.ok(Math.abs(Number(row.value) - expected) < 1e-10, "Tasa exacta desde el balance original: " + metric.key);
        assert.equal(row.tracks, 1);
        assert.ok(row.domain.every(Number.isFinite) && row.domain[0]<=Math.min(0,expected)+1e-10 && row.domain[1]+1e-10>=Math.max(0,expected) && row.domain[2]>=0 && row.domain[2]<=100,"La escala contiene el valor y un cero identificado");
        if (expected === 0) assert.equal(row.fillWidth, "0%", "Un cero documentado conserva la barra y su valor");
      }
    });
  }
  assert.deepEqual(actual.balance.map(row => row.key), balanceKeys);
  for (const row of actual.balance) assert.deepEqual(row.cells.map(cell => [cell.id,Number(cell.value)]), teams.map(team => [team.id,team.standing[row.key]]));
  for (const team of teams) assert.ok(actual.text.includes(team.groupName));
  if (teams[0].group !== teams[1].group) assert.match(actual.limits, /grupos distintos|distintos grupos/i);
  if (teams.some(team => team.standing.points_adjustment)) assert.match(actual.limits, /ajuste/i);
  assert.match(actual.text, /N\/D no equivale a cero/);
  assert.deepEqual(actual.sources.map(source => [source.id,source.url]), teams.map(team => [team.id,team.standing.source_url]));
  assert.equal(actual.dataURL, sourceURL); assertComparisonURL(actual.comparisonURL, teams, true);
  for (const team of data.teams) if (!teams.some(selected => selected.id === team.id)) assert.ok(!actual.text.includes(team.name), "Se coló un club ajeno: " + team.name);
  for (const player of data.player_stats) assert.ok(!actual.text.includes(player.name), "Se coló una ficha individual en el informe colectivo");
  assert.doesNotMatch(actual.text, /FC Goa|Kerala Blasters|Indian Super League|2021\/22|NaN|undefined|\[object Object\]/);
  assert.equal(await evaluate('document.querySelectorAll("#libyaTeamReport").length'), 1);
  assert.equal(await evaluate('window.__libyaTeamReportQA.popupAttempts'), 0);
  assert.equal(await evaluate('window.__libyaTeamReportQA.dataSHA'), sourceHash);
  return actual;
}

function inspectPDF(pdf, teams, preview) {
  const info = execFileSync("pdfinfo", ["-"], {input:pdf,encoding:"utf8"});
  const pages = Number(info.match(/Pages:\s+(\d+)/)?.[1]), size = info.match(/Page size:\s+([\d.]+) x ([\d.]+) pts/);
  assert.equal(pages, 1, "La comparación debe ocupar exactamente una página");
  assert.ok(size && Math.abs(Number(size[1])-841.89)<1 && Math.abs(Number(size[2])-595.28)<1, "El papel debe ser A4 horizontal");
  const text = execFileSync("pdftotext", ["-","-"], {input:pdf,encoding:"utf8"}).normalize("NFC").replace(/\s+/g," ");
  assert.ok(text.replace(/\s/g,"").includes("FOOTBALLANALYSIS360"));
  for (const expected of ["Comparación de equipos","2026/27","Global Sports Archive","N/D",...teams.flatMap(team=>[team.name,team.groupName])]) assert.ok(text.includes(expected), "PDF sin " + expected);
  for (const label of ["Puntos / partido","Goles a favor / partido","Goles en contra / partido","Victorias (%)","Ajuste de puntos","Alcance de la comparación","Fuentes y consulta"]) assert.ok(text.includes(label), "PDF sin " + label);
  if (teams.some(team=>team.standing.points_adjustment<0)) assert.match(text.replaceAll("−","-"), /-2/, "El ajuste publicado conserva su signo");
  if (teams[0].group !== teams[1].group) assert.match(text, /grupos distintos|distintos grupos/i);
  assert.doesNotMatch(text, /Preparar informe de esta comparación|Imprimir \/ guardar PDF|Volver a la comparación|Vista previa|Selecciona el equipo|Scouting de jugadores|Plantillas documentadas|FC Goa|Kerala Blasters|Indian Super League|2021\/22/);
  for (const team of data.teams) if (!teams.some(selected=>selected.id===team.id)) assert.ok(!text.includes(team.name), "El PDF incluye un equipo ajeno: " + team.name);
  for (const player of data.player_stats) assert.ok(!text.includes(player.name), "El PDF incluye datos individuales ajenos al informe");
  const boxes = execFileSync("pdftotext", ["-bbox","-","-"], {input:pdf,encoding:"utf8"});
  const pageBoxes = [...boxes.matchAll(/<page width="([\d.]+)" height="([\d.]+)">([\s\S]*?)<\/page>/g)];
  assert.equal(pageBoxes.length, 1);
  const [,width,height,content] = pageBoxes[0], words = [...content.matchAll(/<word xMin="([-\d.]+)" yMin="([-\d.]+)" xMax="([-\d.]+)" yMax="([-\d.]+)">/g)];
  assert.ok(words.length>0);
  for (const word of words) assert.ok(Number(word[1])>=-0.5 && Number(word[2])>=-0.5 && Number(word[3])<=Number(width)+0.5 && Number(word[4])<=Number(height)+0.5, "Hay texto fuera de la página impresa");
  const annotations = execFileSync("pdfinfo", ["-url","-"], {input:pdf,encoding:"utf8"});
  for (const href of [sourceURL,preview.comparisonURL,...teams.map(team=>team.standing.source_url)]) assert.ok(annotations.includes(href), "El PDF pierde el enlace portátil: " + href);
  assert.doesNotMatch(annotations, /127\.0\.0\.1|localhost/i);
  return {pages,widthPoints:Number(size[1]),heightPoints:Number(size[2])};
}

async function exportEvidence({send,evaluate,wait}, teams, name, {route,snapshotMutation=null}={}) {
  await send("Emulation.setDeviceMetricsOverride", viewport); await evaluate("document.fonts.ready");
  const preview = await assertPreview(evaluate,teams);
  await fs.mkdir(directory,{recursive:true});
  const clip = await evaluate('(() => {const dialog=document.querySelector("#libyaTeamReport"); dialog.scrollTop=0; const r=dialog.getBoundingClientRect(); return {x:r.x+scrollX,y:r.y+scrollY,width:r.width,height:r.height,scale:1};})()');
  const png = Buffer.from((await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip})).data,"base64");
  await fs.writeFile(path.join(directory,name+".png"),png);
  const metadata = {schema:"fa360.libya.team-comparison-report-evidence-v1",commit:process.env.GITHUB_SHA||null,
    versionStatus:process.env.GITHUB_SHA?"ci-commit":"working-tree-without-ci-sha",validation:"captured-pending-pdf-assertions",
    evidence:"Unmodified real archived Libyan standings; no synthetic team, match or player statistics",route,
    source:{path:sourcePath,publicUrl:sourceURL,sha256:sourceHash,receivedSHA:await evaluate("window.__libyaTeamReportQA.dataSHA"),bytesModified:false,retrievedDate:data.retrieved_date},
    selection:{teams:teams.map(team=>({id:team.id,name:team.name,group:team.group,standing:team.standing,metrics:team.metrics})),generatedAt:preview.generatedAt,comparisonUrl:preview.comparisonURL},
    snapshotMutation,browser:"Chromium via CDP",viewport,artifacts:[name+".pdf",name+".png"],
    fixtureLimits:["The only browser overrides observe print requests, popup attempts and source bytes; response data is not replaced.","window.print is observed without opening the native print dialog; Page.printToPDF creates the actual PDF.","Chromium acceptance does not verify physical Mac/iPad, Safari or live-provider freshness."]};
  await fs.writeFile(path.join(directory,name+".metadata.json"),JSON.stringify(metadata,null,2)+"\n");
  const printsBefore = await evaluate("window.__libyaTeamReportQA.printRequests");
  await click(evaluate,"#libyaTeamReportPrint");
  assert.equal(await evaluate("window.__libyaTeamReportQA.printRequests"),printsBefore+1);
  assert.equal(await evaluate('document.body.classList.contains("fa360-print-libya-teams")'),true);
  await send("Emulation.setEmulatedMedia",{media:"print"});
  assert.ok(await evaluate('["libyaTeamReportPrint","libyaTeamReportClose","libyaCompareA","libyaCompareB","libyaPlayerQuery","libyaTeam"].every(id => document.getElementById(id).getClientRects().length===0)'), "No se imprimen controles de edición ni la página subyacente");
  const pdf = Buffer.from((await send("Page.printToPDF",{preferCSSPageSize:true,printBackground:true})).data,"base64");
  await fs.writeFile(path.join(directory,name+".pdf"),pdf);
  const result = inspectPDF(pdf,teams,preview);
  await send("Emulation.setEmulatedMedia",{media:"screen"});
  await evaluate('window.dispatchEvent(new Event("afterprint"))');
  await wait('!document.body.classList.contains("fa360-print-libya-teams") && document.querySelector("#libyaTeamReport")?.open===true');
  assert.equal(await evaluate('document.activeElement.id'),"libyaTeamReportPrint");
  assert.ok(await evaluate('document.querySelector("#libyaTeamReportPrint").getClientRects().length>0'));
  await assertPreview(evaluate,teams);
  assert.deepEqual(await evaluate("window.__libyaTeamReportQA.errors"),[]);
  Object.assign(metadata,{validation:"passed",pdf:{sha256:hash(pdf),...result,paper:"A4 landscape"},assertions:{sourceBytesUnchanged:true,exactStandings:true,exactRates:true,sharedScaleWithinMetric:true,adjustmentsPreserved:true,onePage:true,unrelatedContentExcluded:true,selectorsExcluded:true,textWithinPageBounds:true,portableSourceLinks:true,afterprintRestoresUsablePreview:true}});
  await fs.writeFile(path.join(directory,name+".metadata.json"),JSON.stringify(metadata,null,2)+"\n");
}

test("Libia: portada → comparación del mismo grupo → recarga → PDF A4 con el balance real",options,async()=>withPage("presentacion-csu14.html",async({send,evaluate,wait})=>{
  await wait('!!document.querySelector(\'#informes-fa360 a[href="./liga-libia.html#comparar"]\')');
  assert.equal(await evaluate('document.querySelector("#herramientas-complementarias").open'),false);
  assert.ok(await evaluate('document.querySelector("#informes-fa360").getClientRects().length>0'),"La entrega pública es accesible sin abrir herramientas complementarias");
  await click(evaluate,'#informes-fa360 a[href="./liga-libia.html#comparar"]');
  await wait('location.pathname.endsWith("/liga-libia.html")');
  await waitReady(wait);
  assert.deepEqual(await pairValues(evaluate),["",""]);
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
  await choose(evaluate,"libyaCompareA",sameGroup[0].id);
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
  await choose(evaluate,"libyaCompareB",sameGroup[1].id);
  await wait('document.querySelector("#libyaPrepareTeamReport").disabled===false');
  assertComparisonURL(await evaluate("location.href"),sameGroup);
  const oldToken = await evaluate("window.__libyaTeamReportQA.documentToken");
  await send("Page.reload");
  await wait('window.__libyaTeamReportQA?.documentToken !== ' + JSON.stringify(oldToken)); await waitReady(wait);
  assert.deepEqual(await pairValues(evaluate),sameGroup.map(team=>team.id));
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),false);
  await click(evaluate,"#libyaPrepareTeamReport"); await wait(previewReady);
  await exportEvidence({send,evaluate,wait},sameGroup,"libya-team-report-same-group",{route:["presentacion-csu14.html#informes-fa360","liga-libia.html#comparar",...sameGroup.map(team=>team.id),"reload","libyaPrepareTeamReport"]});
  await click(evaluate,"#libyaTeamReportClose");
  assert.equal(await evaluate('document.querySelector("#libyaTeamReport")===null'),true);
  assert.deepEqual(await pairValues(evaluate),sameGroup.map(team=>team.id));
  assert.equal(await evaluate('document.activeElement.id'),"libyaPrepareTeamReport");
  assert.equal(await evaluate('document.body.classList.contains("fa360-print-libya-teams") || document.body.classList.contains("fa360-libya-team-report-open")'),false);
},observe));

test("Libia: informe entre grupos conserva el ajuste −2 y la captura al cambiar la selección subyacente",options,async()=>withPage(individualRoute,async({send,evaluate,wait})=>{
  await waitReady(wait);
  assert.equal(await evaluate('document.querySelector("#libyaPlayerDetail").hidden'),false);
  assert.ok((await evaluate('document.querySelector("#libyaPlayerDetail").textContent')).includes(data.player_stats[0].name));
  await choosePair(evaluate,wait,differentGroups);
  assert.equal(await evaluate('new URL(location.href).searchParams.has("player")'),false,"La comparación elimina el contexto individual que podría reaparecer al recargar");
  assert.equal(differentGroups[0].standing.points_adjustment,-2);
  assert.notEqual(differentGroups[0].group,differentGroups[1].group);
  await click(evaluate,"#libyaPrepareTeamReport"); await wait(previewReady);
  await assertPreview(evaluate,differentGroups);
  const frozen = await evaluate('document.querySelector("#libyaTeamReportSheet").outerHTML');
  await choose(evaluate,"libyaCompareB",sameGroup[1].id);
  assertComparisonURL(await evaluate("location.href"),[differentGroups[0],sameGroup[1]]);
  assert.equal(await evaluate('document.querySelector("#libyaTeamReportSheet").outerHTML'),frozen);
  await exportEvidence({send,evaluate,wait},differentGroups,"libya-team-report-different-groups",{route:[individualRoute,"liga-libia.html#comparar",...differentGroups.map(team=>team.id),"libyaPrepareTeamReport"],snapshotMutation:{underlyingTeamBChangedTo:sameGroup[1].id,reportHTMLUnchanged:true}});
  assert.equal(await evaluate('document.querySelector("#libyaTeamReportSheet").outerHTML'),frozen);
  await click(evaluate,"#libyaTeamReportClose");
  assert.deepEqual(await pairValues(evaluate),[differentGroups[0].id,sameGroup[1].id]);
  assert.equal(await evaluate('document.activeElement.id'),"libyaPrepareTeamReport");
  await click(evaluate,"#libyaPrepareTeamReport"); await wait(previewReady);
  await assertPreview(evaluate,[differentGroups[0],sameGroup[1]]);
  await click(evaluate,"#libyaTeamReportClose");
},observe));

test("Libia: sin partidos las tasas son N/D y el informe exige dos identidades válidas y distintas",options,async()=>withPage("liga-libia.html#comparar",async({evaluate,wait})=>{
  await waitReady(wait); await choosePair(evaluate,wait,noExposure);
  assert.equal(noExposure[0].standing.played,0); assert.equal(noExposure[0].standing.points,-2);
  await click(evaluate,"#libyaPrepareTeamReport"); await wait(previewReady);
  await assertPreview(evaluate,noExposure);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(\'.ltr-bar-row[data-team-id="ly-shabab-al-ghar"]\')].map(row=>[row.dataset.value,row.querySelectorAll(".ltr-bar-track").length])'),metricKeys.map(()=>["null",0]));
  assert.equal(await evaluate('document.querySelector(\'#libyaTeamReportTable [data-metric="points"] [data-team-id="ly-shabab-al-ghar"]\').textContent'),"-2");
  await choose(evaluate,"libyaCompareB","");
  await click(evaluate,"#libyaTeamReportClose");
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
  assert.ok(["libyaCompareA","libyaCompareB"].includes(await evaluate('document.activeElement.id')));
  await choose(evaluate,"libyaCompareB",noExposure[0].id);
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
  await click(evaluate,"#libyaPrepareTeamReport");
  assert.equal(await evaluate('document.querySelector("#libyaTeamReport")===null'),true);
  await evaluate('(() => {const control=document.querySelector("#libyaCompareB");control.add(new Option("TEST OTHER LEAGUE","ind-bengaluru"));control.value="ind-bengaluru";control.dispatchEvent(new Event("change",{bubbles:true}));})()');
  assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
  await click(evaluate,"#libyaPrepareTeamReport");
  assert.equal(await evaluate('document.querySelector("#libyaTeamReport")===null'),true);
  assert.equal(await evaluate('window.__libyaTeamReportQA.printRequests+window.__libyaTeamReportQA.popupAttempts'),0);
  assert.deepEqual(await evaluate("window.__libyaTeamReportQA.errors"),[]);
},observe));

test("Libia: enlaces parciales, duplicados, desconocidos o ambiguos dejan la comparación neutral",options,async()=>withPage("liga-libia.html#comparar",async({send,evaluate,wait})=>{
  await waitReady(wait);
  const origin = await evaluate("location.origin");
  const cases = [
    "compareA=ly-al-watan",
    "compareA=ly-al-watan&compareB=ly-al-watan",
    "compareA=ly-al-watan&compareB=ind-bengaluru",
    "compareA=Al%20Watan&compareB=ly-al-ahli-benghazi",
    "compareA=ly-al-watan&compareA=ly-asswehly&compareB=ly-al-ahli-benghazi",
    "compareA=ly-al-watan&compareB=ly-al-ahli-benghazi&compareB=ly-al-madina"
  ];
  for (const query of cases) {
    const oldToken = await evaluate("window.__libyaTeamReportQA.documentToken");
    await send("Page.navigate",{url:origin+"/liga-libia.html?"+query+"#comparar"});
    await wait('window.__libyaTeamReportQA?.documentToken !== ' + JSON.stringify(oldToken)); await waitReady(wait);
    assert.deepEqual(await pairValues(evaluate),["",""],"Enlace rechazado sin elegir clubes arbitrarios: "+query);
    assert.equal(await evaluate('document.querySelector("#libyaPrepareTeamReport").disabled'),true);
    assert.equal(await evaluate('document.querySelector("#libyaTeamReport")===null'),true);
    const feedback = await evaluate('["libyaTeamReportStatus","libyaStatus"].map(id=>document.getElementById(id).textContent).join(" ")');
    assert.match(feedback,/enlace.*(?:inválid|válid|equipo|comparaci)|comparaci[oó]n.*(?:inválid|rechaz)|parámetros/i);
    assert.deepEqual(await evaluate("window.__libyaTeamReportQA.errors"),[]);
  }
},observe));
