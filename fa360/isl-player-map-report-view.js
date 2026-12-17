import {validatePlayerMapReport} from "./isl-player-map-report.js?v=20261210-map-report";

const REPORT_ID = "fa360PlayerMapReport";
const PRINT_CLASS = "fa360-print-player-maps";
const instances = new WeakMap();
const SVG_NS = "http://www.w3.org/2000/svg";
const dateLabel = value => String(value).slice(0, 10).replace(/^(\d{4})-(\d{2})-(\d{2})$/, "$3/$2/$1");
const numberLabel = value => Number(value).toLocaleString("es-ES");

function make(doc, tag, className, text) {
  const element = doc.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function svgElement(doc, tag, attributes = {}) {
  const element = doc.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, String(value));
  return element;
}

function mapFigure(doc, player, index, report) {
  const letter = index === 0 ? "A" : "B";
  const figure = make(doc, "figure", "pmr-player");
  figure.dataset.playerId = player.id;
  figure.dataset.actions = String(player.actions);
  const caption = make(doc, "figcaption", "pmr-player-caption");
  const heading = make(doc, "h2", "pmr-player-name", player.name);
  heading.id = "fa360PlayerMapReportPlayer" + letter;
  const detail = make(doc, "p", "pmr-player-meta");
  detail.append(make(doc, "span", "", "Dorsal " + (player.shirtNumber ?? "N/D")));
  detail.append(make(doc, "strong", "", numberLabel(player.actions) + " acciones con balón"));
  caption.append(heading, detail);
  const svg = svgElement(doc, "svg", {
    id: "fa360PlayerMapReportMap" + letter,
    viewBox: "0 0 640 400",
    role: "img",
    "aria-labelledby": heading.id,
    "aria-describedby": "fa360PlayerMapReportScale",
    "data-player-id": player.id,
    "data-common-maximum": report.commonMaximum,
    "data-actions": player.actions
  });
  svg.append(svgElement(doc, "title", {}));
  svg.firstChild.textContent = "Acciones con balón de " + player.name + " · partido " + report.match.id;
  svg.append(svgElement(doc, "rect", {x: 5, y: 5, width: 630, height: 390, rx: 9, fill: "#0b3541"}));
  for (const [x, y, actions] of player.cells) {
    if (actions === 0) continue;
    svg.append(svgElement(doc, "rect", {
      x: 18 + x * 604 / report.grid.columns,
      y: 18 + (report.grid.rows - 1 - y) * 364 / report.grid.rows,
      width: 604 / report.grid.columns + 0.3,
      height: 364 / report.grid.rows + 0.3,
      fill: "#ffd46c",
      opacity: (0.15 + 0.8 * actions / report.commonMaximum).toFixed(3),
      "data-grid-x": x,
      "data-grid-y": y,
      "data-actions": actions,
      "data-common-maximum": report.commonMaximum
    }));
  }
  const pitch = svgElement(doc, "g", {stroke: "#dceae9", "stroke-width": 1.5, fill: "none"});
  for (const [tag, attributes] of [
    ["rect", {x: 18, y: 18, width: 604, height: 364}],
    ["line", {x1: 320, y1: 18, x2: 320, y2: 382}],
    ["circle", {cx: 320, cy: 200, r: 52}],
    ["rect", {x: 18, y: 120, width: 104, height: 160}],
    ["rect", {x: 518, y: 120, width: 104, height: 160}],
    ["rect", {x: 18, y: 160, width: 32, height: 80}],
    ["rect", {x: 590, y: 160, width: 32, height: 80}]
  ]) pitch.append(svgElement(doc, tag, attributes));
  svg.append(pitch);
  figure.append(caption, svg, make(doc, "p", "pmr-orientation", "Dirección normalizada de ataque →"));
  return figure;
}

function zoneTable(doc, report) {
  const table = make(doc, "table", "pmr-table");
  table.id = "fa360PlayerMapReportTable";
  table.append(make(doc, "caption", "", "Distribución de las acciones con balón · porcentajes de cada jugador"));
  const head = make(doc, "thead"), headRow = make(doc, "tr");
  for (const label of ["Franja del campo", ...report.players.map(player => player.name)]) {
    const th = make(doc, "th", "", label); th.scope = "col"; headRow.append(th);
  }
  head.append(headRow); table.append(head);
  const body = make(doc, "tbody");
  for (const [index, label] of ["Banda izquierda", "Carril central", "Banda derecha"].entries()) {
    const row = make(doc, "tr"), heading = make(doc, "th", "", label); heading.scope = "row"; row.append(heading);
    for (const player of report.players) {
      const percent = player.zones.percent[2-index];
      const cell = make(doc, "td", "", percent == null ? "N/D" : percent.toLocaleString("es-ES", {maximumFractionDigits: 1}) + " %");
      cell.dataset.playerId = player.id; cell.dataset.actions = String(player.zones.counts[2-index]);
      row.append(cell);
    }
    body.append(row);
  }
  const total = make(doc, "tr", "pmr-table-total"), totalHeading = make(doc, "th", "", "Acciones documentadas");
  total.dataset.metric = "actions";
  totalHeading.scope = "row"; total.append(totalHeading);
  for (const player of report.players) total.append(make(doc, "td", "", numberLabel(player.actions)));
  body.append(total); table.append(body);
  return table;
}

function reportSheet(doc, report) {
  const sheet = make(doc, "article", "pmr-sheet");
  sheet.id = "fa360PlayerMapReportSheet";
  const header = make(doc, "header", "pmr-header");
  const identity = make(doc, "div", "pmr-identity");
  identity.append(make(doc, "p", "pmr-brand", "FOOTBALL ANALYSIS 360°"));
  const title = make(doc, "h1", "", "Comparación de acciones con balón");
  title.id = "fa360PlayerMapReportTitle";
  identity.append(title, make(doc, "p", "pmr-team", report.team.name + " · Indian Super League " + report.season));
  header.append(identity, make(doc, "p", "pmr-scope", "DOS JUGADORES\nUN PARTIDO"));
  const match = make(doc, "section", "pmr-match");
  match.id = "fa360PlayerMapReportMatch";
  match.setAttribute("aria-label", "Partido documentado");
  match.append(make(doc, "strong", "", report.match.home + " " + report.match.score.join("–") + " " + report.match.away));
  match.append(make(doc, "span", "", dateLabel(report.match.date) + " · Partido ISL " + report.match.id));
  const maps = make(doc, "div", "pmr-maps");
  report.players.forEach((player, index) => maps.append(mapFigure(doc, player, index, report)));
  const scale = make(doc, "p", "pmr-scale");
  scale.id = "fa360PlayerMapReportScale";
  const swatch = make(doc, "span", "pmr-scale-swatch"); swatch.setAttribute("aria-hidden", "true");
  scale.append(swatch, make(doc, "span", "", "Escala común · máximo " + numberLabel(report.commonMaximum) + " acciones por celda. La misma intensidad representa el mismo número de acciones en ambos mapas."));
  const details = make(doc, "div", "pmr-details");
  const limits = make(doc, "section", "pmr-limits"); limits.id = "fa360PlayerMapReportLimits";
  limits.append(make(doc, "h2", "", "Alcance de la comparación"));
  limits.append(make(doc, "p", "", "Muestra de acciones con balón de este partido. No representa desplazamientos sin balón ni totales de temporada."));
  limits.append(make(doc, "p", "", "Minutos y tasas por 90′: N/D. Los porcentajes describen la distribución de las acciones; no acreditan equivalencia posicional ni constituyen un ranking de rendimiento."));
  const source = make(doc, "section", "pmr-source"); source.id = "fa360PlayerMapReportSource";
  source.dataset.sha256 = report.source.sha256;
  source.append(make(doc, "h2", "", "Fuente y trazabilidad"));
  source.append(make(doc, "p", "", "Datos espaciales: " + report.source.provider + " · revisión " + dateLabel(report.source.reviewedOn) + "."));
  const official = make(doc, "a", "pmr-official-source", "Matchcentre ISL · partido " + report.match.id);
  official.href = report.source.officialUrl; official.target = "_blank"; official.rel = "noopener noreferrer";
  const evidence = make(doc, "a", "pmr-evidence-source", "Archivo de datos revisado · " + report.match.id);
  evidence.href = new URL(report.source.path, "https://josefebrero2026.github.io/football-analysis-360/").href;
  evidence.target = "_blank"; evidence.rel = "noopener noreferrer";
  source.append(official, evidence);
  source.append(make(doc, "p", "pmr-source-url", report.source.officialUrl));
  details.append(limits, source);
  const footer = make(doc, "footer", "pmr-footer");
  footer.append(make(doc, "span", "", "José Ángel Febrero · Proyecto Final · Curso Superior Universitario en Análisis Aplicado al Fútbol"));
  footer.append(make(doc, "span", "", "Informe: " + dateLabel(report.generatedAt)));
  sheet.append(header, match, maps, scale, zoneTable(doc, report), details, footer);
  return sheet;
}

/** Opens a synchronous, read-only snapshot. The host page loads the report CSS. */
export function openPlayerMapReport(model, {doc = globalThis.document, onClose} = {}) {
  const report = validatePlayerMapReport(model);
  if (!doc?.body || !doc.defaultView) throw Error("El informe necesita un documento de navegador.");
  const view = doc.defaultView;
  const previous = instances.get(doc);
  const returnFocus = previous?.returnFocus || doc.activeElement;
  if (previous) previous.dispose(false);
  else {
    const stale = doc.getElementById(REPORT_ID);
    if (stale) {if (stale.open && typeof stale.close === "function") stale.close(); stale.remove();}
    doc.body.classList.remove(PRINT_CLASS);
  }
  const dialog = make(doc, "dialog", "pmr-dialog");
  dialog.id = REPORT_ID;
  dialog.dataset.matchId = report.match.id;
  dialog.dataset.teamId = report.team.id;
  dialog.dataset.team = report.team.name;
  dialog.dataset.generatedAt = report.generatedAt;
  dialog.setAttribute("aria-labelledby", "fa360PlayerMapReportTitle");
  dialog.setAttribute("aria-describedby", "fa360PlayerMapReportPreviewStatus");
  const toolbar = make(doc, "div", "pmr-toolbar");
  const status = make(doc, "p", "pmr-preview-status", "Vista previa · A4 horizontal. La selección queda fijada en este informe.");
  status.id = "fa360PlayerMapReportPreviewStatus"; status.setAttribute("role", "status");
  const actions = make(doc, "div", "pmr-toolbar-actions");
  const printButton = make(doc, "button", "pmr-print", "Imprimir / guardar PDF");
  printButton.id = "fa360PlayerMapReportPrint"; printButton.type = "button";
  const closeButton = make(doc, "button", "pmr-close", "Volver a los mapas");
  closeButton.id = "fa360PlayerMapReportClose"; closeButton.type = "button";
  actions.append(printButton, closeButton); toolbar.append(status, actions);
  dialog.append(toolbar, reportSheet(doc, report));
  let disposed = false, opened = false, printing = false;
  const restorePrint = () => {if (printing) {doc.body.classList.remove(PRINT_CLASS); printing = false;}};
  const preparePrint = () => {if (!disposed && dialog.open) {doc.body.classList.add(PRINT_CLASS); printing = true;}};
  const afterPrint = () => {restorePrint(); if (!disposed && dialog.open) printButton.focus({preventScroll: true});};
  const dispose = (restoreFocus = true) => {
    if (disposed) return;
    disposed = true; restorePrint();
    view.removeEventListener("beforeprint", preparePrint); view.removeEventListener("afterprint", afterPrint);
    if (dialog.open && typeof dialog.close === "function") dialog.close();
    dialog.remove(); doc.body.classList.remove("fa360-map-report-open");
    if (instances.get(doc)?.dialog === dialog) instances.delete(doc);
    if (restoreFocus && returnFocus?.isConnected && typeof returnFocus.focus === "function") returnFocus.focus({preventScroll: true});
    if (opened && typeof onClose === "function") onClose();
  };
  const close = () => dispose(true);
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", event => {event.preventDefault(); close();});
  dialog.addEventListener("close", close);
  printButton.addEventListener("click", () => {
    preparePrint();
    try {view.print();} catch {
      restorePrint();
      status.textContent = "No se ha podido abrir la impresión. Puedes volver a intentarlo o usar Imprimir en el menú del navegador.";
    }
  });
  view.addEventListener("beforeprint", preparePrint); view.addEventListener("afterprint", afterPrint);
  doc.body.append(dialog); doc.body.classList.add("fa360-map-report-open");
  instances.set(doc, {dialog, dispose, returnFocus});
  try {
    if (typeof dialog.showModal !== "function") throw Error("Este navegador no permite abrir la vista previa del informe.");
    dialog.showModal(); opened = true; printButton.focus({preventScroll: true});
  } catch (error) {dispose(false); throw error;}
  return Object.freeze({dialog, close});
}
