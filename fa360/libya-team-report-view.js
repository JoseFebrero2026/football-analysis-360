import {validateLibyaTeamReport} from "./libya-team-report.js?v=20261210-comparison-delivery";

const REPORT_ID = "libyaTeamReport";
const PRINT_CLASS = "fa360-print-libya-teams";
const OPEN_CLASS = "fa360-libya-team-report-open";
const instances = new WeakMap();
const dateLabel = value => String(value).slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
const numberLabel = (value, digits = 0) => typeof value === "number" && Number.isFinite(value)
  ? value.toLocaleString("es-ES", {maximumFractionDigits: digits}) : "N/D";
const valueAttribute = value => value == null ? "null" : String(value);

function make(doc, tag, className = "", text) {
  const element = doc.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function sourceLink(doc, href, label, className) {
  const link = make(doc, "a", className, label);
  link.href = href; link.target = "_blank"; link.rel = "noopener noreferrer";
  return link;
}

function teamCard(doc, team, index) {
  const letter = index === 0 ? "A" : "B";
  const card = make(doc, "section", "ltr-team ltr-color-" + index);
  card.dataset.teamId = team.id;
  const marker = make(doc, "span", "ltr-team-marker", letter); marker.setAttribute("aria-hidden", "true");
  const detail = make(doc, "div", "ltr-team-identity");
  const title = make(doc, "h2", "", team.name); title.id = "libyaTeamReportTeam" + letter;
  detail.append(title, make(doc, "p", "", team.group.name + " · " + numberLabel(team.standing.rank) + "º · " + numberLabel(team.standing.played) + " partidos"));
  card.append(marker, detail);
  return card;
}

function metricCard(doc, report, key, label, digits, suffix = "") {
  const card = make(doc, "section", "ltr-metric"); card.dataset.metric = key;
  const title = make(doc, "h3", "", label); card.append(title);
  const present = report.teams.map(team => team.metrics[key]).filter(value => typeof value === "number" && Number.isFinite(value));
  const minimum = Math.min(0, ...present), maximum = Math.max(0, ...present);
  const scaleEnd = maximum === minimum ? minimum + 1 : maximum;
  const range = scaleEnd - minimum, zero = 100 * (0 - minimum) / range;
  for (const [index, team] of report.teams.entries()) {
    const value = team.metrics[key], letter = index === 0 ? "A" : "B";
    const row = make(doc, "div", "ltr-bar-row ltr-color-" + index);
    row.dataset.teamId = team.id; row.dataset.value = valueAttribute(value);
    row.setAttribute("aria-label", team.name + " · " + label + ": " + numberLabel(value, digits) + (value == null ? "" : suffix));
    const marker = make(doc, "span", "ltr-bar-marker", letter); marker.setAttribute("aria-hidden", "true"); row.append(marker);
    if (value != null) {
      const track = make(doc, "div", "ltr-bar-track"); track.setAttribute("aria-hidden", "true");
      track.dataset.domainMin = String(minimum); track.dataset.domainMax = String(scaleEnd); track.dataset.zeroPosition = String(zero);
      const fill = make(doc, "span", "ltr-bar-fill");
      fill.style.left = (100 * (Math.min(0, value) - minimum) / range) + "%";
      fill.style.width = (100 * Math.abs(value) / range) + "%";
      const baseline = make(doc, "span", "ltr-bar-zero"); baseline.style.left = zero + "%";
      track.append(fill, baseline); row.append(track);
    } else {
      row.classList.add("ltr-missing");
      row.append(make(doc, "span", "ltr-bar-unavailable", "Sin exposición suficiente"));
    }
    row.append(make(doc, "strong", "ltr-bar-value", numberLabel(value, digits) + (value == null ? "" : suffix)));
    card.append(row);
  }
  if (minimum < 0) card.append(make(doc, "p", "ltr-negative-note", "Los valores negativos se dibujan a la izquierda del cero."));
  return card;
}

function balanceTable(doc, report) {
  const table = make(doc, "table", "ltr-table"); table.id = "libyaTeamReportTable";
  table.append(make(doc, "caption", "", "Balance de la clasificación publicada"));
  const head = make(doc, "thead"), header = make(doc, "tr");
  for (const text of ["Indicador", ...report.teams.map(team => team.name)]) {
    const th = make(doc, "th", "", text); th.scope = "col"; header.append(th);
  }
  head.append(header); table.append(head);
  const body = make(doc, "tbody");
  for (const [key, label] of [["played", "Partidos (PJ)"], ["won", "Victorias"], ["drawn", "Empates"], ["lost", "Derrotas"], ["goals_for", "Goles a favor"], ["goals_against", "Goles en contra"], ["points", "Puntos"], ["points_adjustment", "Ajuste de puntos"]]) {
    const row = make(doc, "tr", key === "points" ? "ltr-total" : ""); row.dataset.metric = key;
    const labelCell = make(doc, "th", "", label); labelCell.scope = "row"; row.append(labelCell);
    for (const team of report.teams) {
      const value = team.standing[key], cell = make(doc, "td", "", numberLabel(value));
      cell.dataset.teamId = team.id; cell.dataset.value = valueAttribute(value); row.append(cell);
    }
    body.append(row);
  }
  table.append(body);
  return table;
}

function reportSheet(doc, report) {
  const sheet = make(doc, "article", "ltr-sheet"); sheet.id = "libyaTeamReportSheet";
  const header = make(doc, "header", "ltr-header"), identity = make(doc, "div", "ltr-identity");
  identity.append(make(doc, "p", "ltr-brand", "FOOTBALL ANALYSIS 360°"));
  const title = make(doc, "h1", "", "Comparación de equipos"); title.id = "libyaTeamReportTitle";
  identity.append(title, make(doc, "p", "ltr-subtitle", report.competition.name + " · " + report.competition.season));
  header.append(identity, make(doc, "p", "ltr-capture", "CAPTURA DOCUMENTADA\nConsulta " + dateLabel(report.retrievedDate)));
  const teams = make(doc, "div", "ltr-teams"); report.teams.forEach((team, index) => teams.append(teamCard(doc, team, index)));
  const analysis = make(doc, "div", "ltr-analysis"), charts = make(doc, "section", "ltr-charts");
  charts.setAttribute("aria-label", "Tasas y balance de victorias");
  for (const [key, label, digits, suffix] of [["points_per_match", "Puntos / partido", 2, ""], ["goals_for_per_match", "Goles a favor / partido", 2, ""], ["goals_against_per_match", "Goles en contra / partido", 2, ""], ["win_percentage", "Victorias (%)", 1, " %"]]) charts.append(metricCard(doc, report, key, label, digits, suffix));
  const balance = make(doc, "section", "ltr-balance"); balance.append(balanceTable(doc, report));
  balance.append(make(doc, "p", "ltr-balance-note", "Los puntos incluyen los ajustes publicados. La tabla conserva el balance de cada club en la captura."));
  analysis.append(charts, balance);
  const scale = make(doc, "p", "ltr-scale", "Misma escala para ambos equipos dentro de cada indicador. Las tasas usan sus partidos registrados; N/D no equivale a cero.");
  const details = make(doc, "div", "ltr-details"), limits = make(doc, "section", "ltr-limits"); limits.id = "libyaTeamReportLimits";
  limits.append(make(doc, "h2", "", "Alcance de la comparación"));
  const warnings = make(doc, "ul", "ltr-warnings");
  for (const text of report.warnings) warnings.append(make(doc, "li", "", text));
  limits.append(warnings);
  const sources = make(doc, "section", "ltr-sources"); sources.id = "libyaTeamReportSources";
  sources.append(make(doc, "h2", "", "Fuentes y consulta"));
  for (const team of report.teams) {
    const line = make(doc, "p", "ltr-source-line");
    const link = sourceLink(doc, team.standing.source_url, team.name + " · " + team.standing.source_name, "ltr-standing-source");
    link.dataset.teamId = team.id;
    line.append(link, make(doc, "span", "", " · consulta " + dateLabel(team.standing.retrieved_at))); sources.append(line);
  }
  const evidence = make(doc, "div", "ltr-source-links");
  evidence.append(sourceLink(doc, report.sources.dataUrl, "Datos documentados de Libia", "ltr-data-source"), sourceLink(doc, report.sources.comparisonUrl, "Abrir esta comparación en FA360", "ltr-comparison-source"));
  sources.append(evidence, make(doc, "p", "ltr-source-note", "La fecha de consulta no certifica el último partido incluido ni una actualización en directo."));
  details.append(limits, sources);
  const footer = make(doc, "footer", "ltr-footer");
  footer.append(make(doc, "span", "", "José Ángel Febrero · Proyecto Final · Curso Superior Universitario en Análisis Aplicado al Fútbol"), make(doc, "span", "", "Informe: " + dateLabel(report.generatedAt)));
  sheet.append(header, teams, analysis, scale, details, footer);
  return sheet;
}

/** Opens a read-only report. Its DOM contains only the supplied validated snapshot. */
export function openLibyaTeamReport(model, {doc = globalThis.document, onClose} = {}) {
  const report = validateLibyaTeamReport(model);
  if (!doc?.body || !doc.defaultView) throw Error("El informe necesita un documento de navegador.");
  const view = doc.defaultView, previous = instances.get(doc);
  const returnFocus = previous?.returnFocus || doc.activeElement;
  if (previous) previous.dispose(false);
  else {
    const stale = doc.getElementById(REPORT_ID);
    if (stale) {if (stale.open && typeof stale.close === "function") stale.close(); stale.remove();}
    doc.body.classList.remove(PRINT_CLASS);
  }
  const dialog = make(doc, "dialog", "ltr-dialog"); dialog.id = REPORT_ID;
  dialog.dataset.teamA = report.teams[0].id; dialog.dataset.teamB = report.teams[1].id;
  dialog.dataset.generatedAt = report.generatedAt; dialog.dataset.retrievedDate = report.retrievedDate;
  dialog.setAttribute("aria-labelledby", "libyaTeamReportTitle"); dialog.setAttribute("aria-describedby", "libyaTeamReportPreviewStatus");
  const toolbar = make(doc, "div", "ltr-toolbar"), actions = make(doc, "div", "ltr-toolbar-actions");
  const status = make(doc, "p", "ltr-preview-status", "Vista previa · A4 horizontal. Los equipos y los datos quedan fijados en este informe.");
  status.id = "libyaTeamReportPreviewStatus"; status.setAttribute("role", "status");
  const printButton = make(doc, "button", "ltr-print", "Imprimir / guardar PDF"); printButton.type = "button"; printButton.id = "libyaTeamReportPrint";
  const closeButton = make(doc, "button", "ltr-close", "Volver a la comparación"); closeButton.type = "button"; closeButton.id = "libyaTeamReportClose";
  actions.append(printButton, closeButton); toolbar.append(status, actions); dialog.append(toolbar, reportSheet(doc, report));
  let disposed = false, opened = false, printing = false;
  const restorePrint = () => {if (printing) {doc.body.classList.remove(PRINT_CLASS); printing = false;}};
  const preparePrint = () => {if (!disposed && dialog.open) {doc.body.classList.add(PRINT_CLASS); printing = true;}};
  const afterPrint = () => {restorePrint(); if (!disposed && dialog.open) printButton.focus({preventScroll: true});};
  const dispose = (restoreFocus = true) => {
    if (disposed) return;
    disposed = true; restorePrint();
    view.removeEventListener("beforeprint", preparePrint); view.removeEventListener("afterprint", afterPrint);
    if (dialog.open && typeof dialog.close === "function") dialog.close();
    dialog.remove(); doc.body.classList.remove(OPEN_CLASS);
    if (instances.get(doc)?.dialog === dialog) instances.delete(doc);
    if (restoreFocus && returnFocus?.isConnected && typeof returnFocus.focus === "function") returnFocus.focus({preventScroll: true});
    if (opened && typeof onClose === "function") onClose();
  };
  const close = () => dispose(true);
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", event => {event.preventDefault(); close();}); dialog.addEventListener("close", close);
  printButton.addEventListener("click", () => {
    preparePrint();
    try {view.print();} catch {
      restorePrint(); status.textContent = "No se ha podido abrir la impresión. Puedes volver a intentarlo o usar Imprimir en el menú del navegador.";
    }
  });
  view.addEventListener("beforeprint", preparePrint); view.addEventListener("afterprint", afterPrint);
  doc.body.append(dialog); doc.body.classList.add(OPEN_CLASS); instances.set(doc, {dialog, dispose, returnFocus});
  try {
    if (typeof dialog.showModal !== "function") throw Error("Este navegador no permite abrir la vista previa del informe.");
    dialog.showModal(); opened = true; printButton.focus({preventScroll: true});
  } catch (error) {dispose(false); throw error;}
  return Object.freeze({dialog, close});
}
