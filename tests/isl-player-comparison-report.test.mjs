import test from "node:test";
import assert from "node:assert/strict";
import {createRequire} from "node:module";
import {readFileSync} from "node:fs";
import {
  buildCurrentPlayerComparisonReport,
  renderCurrentPlayerComparisonReport,
  openCurrentPlayerComparisonReport
} from "../fa360/isl-player-comparison-report.js";
import {GOA_KERALA_COMPARISON_IDS, PLAYER_METRIC_SOURCES} from "../fa360/isl-player-current-engine.js";

const {fixture} = createRequire(import.meta.url)("./fixtures/isl-player-current.cjs");
const generatedAt = "2026-12-10T18:00:00Z";
const options = {generatedAt};
const build = (data = fixture(), ids = ["1001", "1002"], extra = {}) => buildCurrentPlayerComparisonReport(data, ids, {...options, ...extra});

// Small DOM double: creation and text assignment only. Any HTML interpolation fails the test.
class TestElement {
  constructor(tag, ownerDocument) {
    this.tagName = tag.toUpperCase(); this.ownerDocument = ownerDocument; this.childNodes = [];
    this.dataset = {}; this.attributes = {}; this.events = new Map(); this.value = ""; this.hidden = false; this.disabled = false;
    this.style = {setProperty(key, value) {this[key] = value;}};
  }
  set innerHTML(_) {throw Error("The report must not interpolate HTML.");}
  set textContent(value) {this.childNodes = []; this.text = String(value);}
  get textContent() {return (this.text || "") + this.childNodes.map(child => child.textContent).join("");}
  append(...children) {for (const child of children) {this.childNodes.push(child); child.parentNode = this;}}
  replaceChildren(...children) {this.text = ""; this.childNodes = []; this.append(...children);}
  setAttribute(key, value) {this.attributes[key] = String(value);}
  getAttribute(key) {return this.attributes[key] ?? null;}
  addEventListener(type, listener) {const list = this.events.get(type) || []; list.push(listener); this.events.set(type, list);}
  emit(type) {for (const listener of this.events.get(type) || []) listener({type, target: this});}
}
function documentDouble() {
  const events = new Map();
  const doc = {
    createElement(tag) {return new TestElement(tag, this);},
    createTextNode(value) {const text = new TestElement("#text", this); text.textContent = value; return text;}
  };
  doc.documentElement = doc.createElement("html"); doc.head = doc.createElement("head"); doc.body = doc.createElement("body");
  doc.defaultView = {
    printCount: 0, closeCount: 0,
    print() {this.printCount++;}, close() {this.closeCount++;},
    addEventListener(type, callback) {events.set(type, callback);},
    emit(type) {events.get(type)?.();}
  };
  return doc;
}
function walk(node) {return [node, ...node.childNodes.flatMap(walk)];}
function byClass(node, name) {return walk(node).filter(element => (element.className || "").split(/\s+/).includes(name));}
function nodeWith(node, predicate) {return walk(node).find(predicate);}

test("El informe captura de dos a cinco IDs en su orden y rechaza duplicados normalizados", () => {
  assert.deepEqual(build(fixture(), ["1004", "1002"]).selectedIds, ["1004", "1002"]);
  assert.equal(build(fixture(), ["1001", "1002", "1003", "1004", "1005"]).players.length, 5);
  for (const ids of [["1001"], ["1001", "1001"], ["1001", 1001], ["1001", "9999"], ["1001", "1002", "1003", "1004", "1005", "1006"], new Set(["1001", "1002"])]) assert.throws(() => build(fixture(), ids));
});

test("Rechaza ámbito, proveedor, fuentes y fecha incompatibles antes de abrir", () => {
  for (const mutate of [
    data => {data.competition = "LBY_1_premier-league";},
    data => {data.season = "2025/26";},
    data => {data.provider = "PitchAPI";},
    data => {data.players[0].metrics.goals.source_url = "https://pitchapi.dev/shots";},
    data => {data.sources.goals.source_url = PLAYER_METRIC_SOURCES.assists;},
    data => {data.players[0].minutes = 90;}
  ]) {const data = fixture(); mutate(data); assert.throws(() => build(data));}
  assert.throws(() => build(fixture(), ["1001", "1002"], {metric: "xg"}));
  for (const stamp of ["bad date", "2026-02-31T12:00:00Z", "2026-12-10T08:00:00Z"]) assert.throws(() => build(fixture(), ["1001", "1002"], {generatedAt: stamp}));
});

test("Congela una copia completa: cambios posteriores del dataset o de la selección no alteran el informe", () => {
  const data = fixture(), before = structuredClone(data), ids = ["1001", "1002"], model = build(data, ids);
  assert.deepEqual(data, before);
  const serialized = JSON.stringify(model);
  data.players[0].name = "Nombre cambiado"; data.players[0].metrics.goals.value = 999;
  data.sources.goals.checked_at = "2026-12-10T17:00:00Z"; ids.reverse();
  assert.equal(JSON.stringify(model), serialized);
  assert.ok(Object.isFrozen(model)); assert.ok(Object.isFrozen(model.players[0].metrics.goals));
  assert.ok(Object.isFrozen(model.metrics[0].values[0])); assert.ok(Object.isFrozen(model.reading.cards[0].facts[0]));
  assert.throws(() => {model.players[0].name = "Otra persona";}, TypeError);
  assert.equal(model.generatedAt, generatedAt); assert.equal(model.checkedAt, before.checked_at);
  assert.equal(model.snapshotDate, "2026-12-10"); assert.equal(model.resultsCutoff, null);
  assert.equal(model.sources.find(source => source.key === "goals").url, PLAYER_METRIC_SOURCES.goals);
  assert.equal(model.sources.find(source => source.key === "goals").checkedAt, before.sources.goals.checked_at);
});

test("Conserva cero y N/D, los PJ por categoría y la ausencia de tasas o datos espaciales", () => {
  const data = fixture();
  data.sources.shots = {source_url: PLAYER_METRIC_SOURCES.shots, checked_at: data.checked_at, published_count: 1, pagination_exhausted: false, coverage_note: "Una fila sintética."};
  data.players[3].metrics.shots = {value: 7, appearances: 2, source_url: PLAYER_METRIC_SOURCES.shots, checked_at: data.checked_at};
  const model = build(data, ["1004", "1003"], {metric: "shots"});
  const goals = model.metrics.find(metric => metric.key === "goals"), shots = model.metrics.find(metric => metric.key === "shots");
  assert.equal(goals.values[0].value, 0); assert.equal(goals.values[0].available, true); assert.equal(goals.values[0].barRatio, 0);
  assert.equal(goals.values[1].value, null); assert.equal(goals.values[1].available, false); assert.equal(goals.values[1].barRatio, null);
  assert.equal(goals.values[0].appearances, 5); assert.equal(shots.values[0].appearances, 2);
  assert.equal(model.minutesAvailable, false); assert.ok(model.players.every(player => player.minutes === null && player.per90 === null));
  assert.equal(model.reading.appearancesDiffer, true); assert.equal(model.reading.evidence, null);
  assert.doesNotMatch(JSON.stringify(model), /pitchapi|supabase|heatmap|shot_coordinates/i);
});

test("La selección real de Nemil y Chiki conserva fuentes oficiales sin incorporar el caso espacial", () => {
  const data = JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-10.json", import.meta.url), "utf8"));
  const model = build(data, [...GOA_KERALA_COMPARISON_IDS]);
  assert.equal(model.players.length, 2); assert.equal(model.metrics.length, 4); assert.equal(model.sources.length, 4);
  assert.equal(model.reading.evidence, null); assert.equal(model.resultsCutoff, null);
  assert.ok(model.metrics.every(metric => metric.values.every(value => !value.available || value.source_url === PLAYER_METRIC_SOURCES[metric.key])));
  assert.equal(model.version, "csu14-public-comparison-20261210");
});

test("La vista crea tres hojas, cuatro barras descriptivas y tabla con PJ y N/D", () => {
  const doc = documentDouble(), model = build(fixture(), ["1004", "1003"]), before = JSON.stringify(model);
  const root = renderCurrentPlayerComparisonReport(doc, model);
  assert.equal(root.className, "icr-report"); assert.equal(byClass(root, "icr-sheet").length, 3);
  assert.equal(byClass(root, "icr-chart").length, 4); assert.equal(byClass(root, "icr-metrics-table").length, 1);
  assert.match(root.textContent, /Corte común de partidos: no acreditado/);
  assert.match(root.textContent, /Minutos acreditadosN\/DN\/DTasas por 90′N\/DN\/D/);
  assert.match(root.textContent, /5 PJ/); assert.match(root.textContent, /10\/12\/2026/);
  const goals = nodeWith(root, node => node.className === "icr-chart" && node.dataset.metric === "goals");
  const zero = nodeWith(goals, node => node.className === "icr-bar-row" && node.dataset.playerId === "1004");
  const absent = nodeWith(goals, node => node.className === "icr-bar-row" && node.dataset.playerId === "1003");
  assert.equal(byClass(zero, "icr-bar-value")[0].textContent, "0"); assert.equal(byClass(zero, "icr-bar-fill")[0].style.width, "0%");
  assert.equal(byClass(absent, "icr-bar-value")[0].textContent, "N/D"); assert.equal(byClass(absent, "icr-bar-track").length, 0);
  assert.match(doc.head.textContent, /size:A4 landscape/); assert.match(doc.head.textContent, /white-space:pre-wrap/);
  assert.equal(walk(root).filter(node => node.tagName === "IMG").length, 0, "La marca textual no exige cargar una imagen");
  assert.equal(JSON.stringify(model), before);
});

test("Nombres y notas maliciosos quedan como texto; una fuente manipulada no crea enlaces ejecutables", () => {
  const data = fixture(), attack = '<img src=x onerror="alert(1)">'; data.players[0].name = attack;
  const doc = documentDouble(), model = build(data), root = renderCurrentPlayerComparisonReport(doc, model);
  assert.ok(root.textContent.includes(attack)); assert.equal(walk(root).filter(node => node.tagName === "IMG").length, 0);
  const input = nodeWith(root, node => node.tagName === "TEXTAREA"); input.value = '<script>alert("note")</script>'; input.emit("input");
  assert.equal(byClass(root, "icr-printed-note")[0].textContent, input.value);
  assert.equal(walk(doc.body).filter(node => node.tagName === "SCRIPT").length, 0);
  const forged = structuredClone(model); forged.players[0].position.source_url = "javascript:alert(1)";
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), forged), /Posición/);
  const badSource = structuredClone(model); badSource.sources[0].url = "javascript:alert(1)";
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), badSource), /Fuente/);
  const badBar = structuredClone(model); badBar.metrics[0].values[0].barRatio = 0;
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), badBar), /escala visual/);
});

test("Las notas completas se preparan en beforeprint y en el botón sin modificar ni guardar el modelo", () => {
  const doc = documentDouble(), model = build(), before = JSON.stringify(model), root = renderCurrentPlayerComparisonReport(doc, model);
  const inputs = walk(root).filter(node => node.tagName === "TEXTAREA"), notes = byClass(root, "icr-printed-note");
  assert.equal(inputs.length, 3); assert.ok(inputs.every(input => input.maxLength === 1200));
  inputs[0].value = "Primera línea\nSegunda línea\n" + "Texto del analista. ".repeat(40);
  doc.defaultView.emit("beforeprint"); assert.equal(notes[0].textContent, inputs[0].value.trim());
  inputs[1].value = "Revisar el contexto antes de asignar una función.";
  byClass(doc.body, "icr-print")[0].emit("click");
  assert.equal(doc.defaultView.printCount, 1); assert.equal(notes[1].textContent, inputs[1].value);
  assert.equal(notes[2].textContent, "Sin valoración incorporada."); assert.equal(JSON.stringify(model), before);
});

test("El fallo del logotipo opcional conserva FA360 y permite imprimir", () => {
  const doc = documentDouble(), root = renderCurrentPlayerComparisonReport(doc, build(), {brandUrl: "data:image/png;base64,AAAA"});
  const images = walk(root).filter(node => node.tagName === "IMG"); assert.equal(images.length, 3);
  images[0].emit("error"); assert.equal(images[0].hidden, true);
  assert.match(root.textContent, /FOOTBALL ANALYSIS 360°/); assert.equal(byClass(doc.body, "icr-print")[0].disabled, false);
  byClass(doc.body, "icr-print")[0].emit("click"); assert.equal(doc.defaultView.printCount, 1);
});

test("La ventana se abre síncronamente con about:blank y comunica bloqueo o error sin mutar el modelo", () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, "window"), model = build(), captured = JSON.stringify(model);
  try {
    let openArgs;
    const doc = documentDouble(), popup = {document: doc, opener: {}, closed: false, close() {this.closed = true;}};
    Object.defineProperty(globalThis, "window", {configurable: true, value: {open(...args) {openArgs = args; return popup;}}});
    assert.equal(openCurrentPlayerComparisonReport(model), popup); assert.deepEqual(openArgs, ["about:blank", "_blank"]);
    assert.equal(popup.opener, null); assert.equal(JSON.stringify(model), captured);
    Object.defineProperty(globalThis, "window", {configurable: true, value: {open() {return null;}}});
    assert.throws(() => openCurrentPlayerComparisonReport(model), /bloqueó la vista previa del informe/);
    Object.defineProperty(globalThis, "window", {configurable: true, value: {open() {return popup;}}});
    assert.throws(() => openCurrentPlayerComparisonReport({...model, season: "2025/26"}), /incompatible/); assert.equal(popup.closed, true);
  } finally {
    if (original) Object.defineProperty(globalThis, "window", original); else delete globalThis.window;
  }
});
