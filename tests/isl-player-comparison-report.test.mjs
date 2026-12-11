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

// Synthetic regression data only: explicit zero saves, absent clean sheets and distinct source dates.
function goalkeeperFixture() {
  const data = fixture(), checked = "2026-12-11T01:00:00Z", savesChecked = "2026-12-11T00:50:00Z", cleanChecked = data.checked_at;
  data.snapshot_date = "2026-12-11"; data.checked_at = checked;
  for (const [key, count, sourceDate] of [["saves", 2, savesChecked], ["clean_sheets", 1, cleanChecked]]) data.sources[key] = {
    source_url: PLAYER_METRIC_SOURCES[key], checked_at: sourceDate, published_count: count,
    pagination_exhausted: true, coverage_note: "Filas sintéticas de porteros para probar el informe."
  };
  for (const [id, name, saves, cleanSheets] of [["2001", "Portero Uno", 24, 2], ["2002", "Portero Dos", 0, null]]) data.players.push({
    isl_player_id: id, name, club_id: "496", club_name: "FC Goa", profile_url: "https://www.indiansuperleague.com/players/test-" + id + "-profile", minutes: null,
    position: {value: "GK", season: "2026/27", source_url: "https://www.indiansuperleague.com/clubs/496-fc-goa-profile/squad", checked_at: "2026-12-07"},
    metrics: {goals: null, assists: null, shots: null, chances_created: null,
      saves: {value: saves, appearances: 7, source_url: PLAYER_METRIC_SOURCES.saves, checked_at: savesChecked},
      clean_sheets: cleanSheets == null ? null : {value: cleanSheets, appearances: 6, source_url: PLAYER_METRIC_SOURCES.clean_sheets, checked_at: cleanChecked}}
  });
  return data;
}
const goalkeeperOptions = {generatedAt: "2026-12-11T02:00:00Z"};

// Different denominators deliberately reverse the totals order and vary by category.
function appearanceFixture() {
  const data = fixture();
  data.players[1].metrics.goals.appearances = 2;
  data.sources.shots = {source_url: PLAYER_METRIC_SOURCES.shots, checked_at: data.checked_at, published_count: 1, pagination_exhausted: false, coverage_note: "Una fila sintética con PJ propios."};
  data.players[0].metrics.shots = {value: 7, appearances: 2, source_url: PLAYER_METRIC_SOURCES.shots, checked_at: data.checked_at};
  return data;
}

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
  for (const basis of ["per90", "per_match", "", null]) assert.throws(() => build(fixture(), ["1001", "1002"], {basis}));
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
  assert.equal(model.basis, "total"); assert.equal(model.reading.basis, "total");
  assert.ok(model.metrics.every(metric => metric.values.every(value => value.measuredValue === value.value)));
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

test("Por PJ congela la fórmula sin redondear y conserva total, denominador y fuente propios", () => {
  const data = appearanceFixture(), before = structuredClone(data);
  const model = build(data, ["1001", "1002", "1003", "1004", "1005"], {basis: "per_appearance", metric: "shots"});
  const goals = model.metrics.find(metric => metric.key === "goals"), shots = model.metrics.find(metric => metric.key === "shots"), assists = model.metrics.find(metric => metric.key === "assists");
  assert.equal(model.basis, "per_appearance"); assert.equal(model.reading.basis, "per_appearance");
  assert.equal(goals.values[0].value, 3); assert.equal(goals.values[0].appearances, 8); assert.equal(goals.values[0].measuredValue, 3 / 8);
  assert.equal(goals.values[1].value, 2); assert.equal(goals.values[1].measuredValue, 1);
  assert.equal(goals.maximum, 1); assert.equal(goals.values[0].barRatio, 3 / 8); assert.equal(goals.values[1].barRatio, 1);
  assert.equal(shots.values[0].measuredValue, 7 / 2); assert.equal(assists.values[1].measuredValue, 4 / 7);
  assert.equal(goals.values[2].measuredValue, null); assert.equal(goals.values[2].barRatio, null);
  assert.equal(goals.values[3].measuredValue, 0); assert.equal(goals.values[3].barRatio, 0);
  assert.equal(shots.values[0].source_url, before.players[0].metrics.shots.source_url);
  assert.equal(shots.values[0].checked_at, before.players[0].metrics.shots.checked_at);
  assert.deepEqual(model.players[0].metrics, {...before.players[0].metrics, saves: null, clean_sheets: null});
  assert.equal(Object.hasOwn(model.players[0].metrics.goals, "measuredValue"), false);
  assert.equal(model.reading.cards[0].facts[0].metrics[0].measuredValue, 3 / 8);
  assert.ok(Object.isFrozen(model)); assert.ok(Object.isFrozen(model.metrics[0].values[0]));
  assert.ok(Object.isFrozen(model.reading.cards[0].facts[0].metrics[0]));
  assert.ok(model.players.every(player => player.minutes === null && player.per90 === null));
  assert.deepEqual(data, before);
  const captured = JSON.stringify(model); data.players[0].metrics.goals.appearances = 1;
  assert.equal(JSON.stringify(model), captured);
});

test("La vista por PJ identifica la base en sus tres hojas y conserva los originales junto a las tasas", () => {
  const model = build(appearanceFixture(), ["1001", "1002", "1003", "1004", "1005"], {basis: "per_appearance", metric: "shots"});
  const root = renderCurrentPlayerComparisonReport(documentDouble(), model);
  assert.equal(root.dataset.basis, "per_appearance"); assert.equal(byClass(root, "icr-sheet").length, 3);
  assert.equal(byClass(root, "icr-basis").length, 3); assert.ok(byClass(root, "icr-basis").every(node => node.textContent.includes("Por PJ publicado")));
  assert.match(root.textContent, /Lectura por PJ publicado/); assert.match(root.textContent, /barras calculadas sin redondear/);
  const goals = nodeWith(root, node => node.className === "icr-chart" && node.dataset.metric === "goals");
  const first = byClass(goals, "icr-bar-row")[0], missing = byClass(goals, "icr-bar-row")[2], zero = byClass(goals, "icr-bar-row")[3];
  assert.equal(byClass(first, "icr-bar-value")[0].textContent, "0,38"); assert.equal(byClass(first, "icr-bar-pj")[0].textContent, "3 total · 8 PJ");
  assert.equal(byClass(first, "icr-bar-fill")[0].style.width, "37.5%");
  assert.equal(byClass(zero, "icr-bar-value")[0].textContent, "0,00"); assert.equal(byClass(zero, "icr-bar-fill")[0].style.width, "0%");
  assert.equal(byClass(missing, "icr-bar-value")[0].textContent, "N/D"); assert.equal(byClass(missing, "icr-bar-track").length, 0);
  const shotsRow = nodeWith(root, node => node.tagName === "TR" && node.dataset.metric === "shots");
  assert.match(shotsRow.textContent, /3,50 \/ PJ7 total · 2 PJ/);
  assert.match(root.textContent, /Minutos acreditadosN\/DN\/DN\/DN\/DN\/DTasas por 90′N\/DN\/DN\/DN\/DN\/D/);
});

test("El validador rechaza base, fórmula, lectura y escala alteradas, incluidos cero y N/D", () => {
  const model = build(appearanceFixture(), ["1001", "1002", "1003", "1004", "1005"], {basis: "per_appearance"});
  for (const mutate of [
    report => {report.basis = "per90";},
    report => {report.reading.basis = "total";},
    report => {report.basis = "total"; report.reading.basis = "total";},
    report => {report.metrics[0].values[0].measuredValue = 0.38;},
    report => {report.metrics[0].maximum = 3;},
    report => {report.metrics[0].values[0].barRatio = 0.38;},
    report => {report.metrics[0].values[2].measuredValue = 0;},
    report => {report.metrics[0].values[3].measuredValue = null;},
    report => {report.reading.cards[0].facts[0].metrics[0].measuredValue = 0.38;}
  ]) {
    const altered = structuredClone(model); mutate(altered);
    assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), altered), /base|medida|escala visual/);
  }
  const data = appearanceFixture(); data.players[0].metrics.goals.appearances = 0;
  assert.throws(() => build(data, ["1001", "1002"], {basis: "per_appearance"}));
});

test("La selección real de Nemil y Chiki conserva fuentes oficiales sin incorporar el caso espacial", () => {
  const data = JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-10.json", import.meta.url), "utf8"));
  const model = build(data, [...GOA_KERALA_COMPARISON_IDS]);
  assert.equal(model.players.length, 2); assert.equal(model.metrics.length, 4); assert.equal(model.sources.length, 4);
  assert.equal(model.reading.evidence, null); assert.equal(model.resultsCutoff, null);
  assert.ok(model.metrics.every(metric => metric.values.every(value => !value.available || value.source_url === PLAYER_METRIC_SOURCES[metric.key])));
  assert.equal(model.version, "csu14-public-comparison-20261211-per-appearance");
});

test("Informe de porteros: dos métricas, un foco y fechas propias; cero y ausencia conservados", () => {
  const model = build(goalkeeperFixture(), ["2001", "2002"], goalkeeperOptions), doc = documentDouble();
  assert.deepEqual(model.metrics.map(metric => metric.key), ["saves", "clean_sheets"]);
  assert.deepEqual(model.reading.cards.map(card => card.key), ["goalkeeping"]);
  assert.equal(model.primaryMetric, "saves", "Un filtro de campo no impone un foco ajeno a la selección de porteros");
  assert.equal(model.sourceDatesDiffer, true); assert.equal(model.resultsCutoff, null);
  assert.equal(model.metrics[0].values[1].value, 0); assert.equal(model.metrics[0].values[1].barRatio, 0);
  assert.equal(model.metrics[1].values[1].available, false); assert.equal(model.metrics[1].values[1].value, null); assert.equal(model.metrics[1].values[1].barRatio, null);
  assert.equal(model.sources.find(source => source.key === "saves").checkedAt, "2026-12-11T00:50:00Z");
  assert.equal(model.sources.find(source => source.key === "clean_sheets").checkedAt, "2026-12-10T08:30:00Z");
  assert.ok(model.players.every(player => player.minutes === null && player.per90 === null));
  assert.doesNotMatch(JSON.stringify(model), /save_percentage|saves_pct|porcentaje de paradas|tasa de paradas/i);
  const root = renderCurrentPlayerComparisonReport(doc, model);
  assert.equal(byClass(root, "icr-chart").length, 2); assert.equal(byClass(root, "icr-reading").length, 1);
  assert.match(root.textContent, /Paradas/); assert.match(root.textContent, /Porterías a cero/);
  assert.match(root.textContent, /fechas u horas distintas/); assert.match(root.textContent, /Corte común de partidos: no acreditado/);
  const dates = byClass(root, "icr-metric-date"); assert.equal(dates.length, 2);
  assert.match(dates[0].textContent, /11\/12\/26/); assert.match(dates[1].textContent, /10\/12\/26/);
  const clean = nodeWith(root, node => node.className === "icr-chart" && node.dataset.metric === "clean_sheets");
  const absent = nodeWith(clean, node => node.className === "icr-bar-row" && node.dataset.playerId === "2002");
  assert.equal(byClass(absent, "icr-bar-value")[0].textContent, "N/D"); assert.equal(byClass(absent, "icr-bar-track").length, 0);
});

test("Informe mixto muestra ambas familias y el legado mantiene cuatro métricas y dos focos", () => {
  const data = goalkeeperFixture(), mixed = build(data, ["2001", "1001"], {...goalkeeperOptions, metric: "clean_sheets"});
  assert.deepEqual(mixed.metrics.map(metric => metric.key), ["goals", "assists", "shots", "chances_created", "saves", "clean_sheets"]);
  assert.deepEqual(mixed.reading.cards.map(card => card.key), ["finishing", "creation", "goalkeeping"]);
  assert.equal(mixed.primaryMetric, "clean_sheets");
  const mixedRoot = renderCurrentPlayerComparisonReport(documentDouble(), mixed);
  assert.equal(byClass(mixedRoot, "icr-chart").length, 6); assert.equal(byClass(mixedRoot, "icr-reading").length, 3);
  const field = build(data, ["1001", "1002"], goalkeeperOptions);
  assert.equal(field.metrics.length, 4); assert.equal(field.reading.cards.length, 2); assert.equal(field.sourceDatesDiffer, false);
  const legacy = fixture(); legacy.players[0].position.value = "GK";
  const old = build(legacy); assert.equal(old.metrics.length, 4); assert.equal(old.reading.cards.length, 2);
  renderCurrentPlayerComparisonReport(documentDouble(), old);
});

test("Porteros y selección mixta por PJ conservan denominadores propios sin crear porcentajes", () => {
  const data = goalkeeperFixture(), extra = {...goalkeeperOptions, basis: "per_appearance", metric: "saves"};
  const keepers = build(data, ["2001", "2002"], extra);
  const saves = keepers.metrics.find(metric => metric.key === "saves"), clean = keepers.metrics.find(metric => metric.key === "clean_sheets");
  assert.equal(saves.values[0].measuredValue, 24 / 7); assert.equal(clean.values[0].measuredValue, 2 / 6);
  assert.equal(saves.values[1].measuredValue, 0); assert.equal(clean.values[1].measuredValue, null);
  const root = renderCurrentPlayerComparisonReport(documentDouble(), keepers);
  assert.match(root.textContent, /3,43/); assert.match(root.textContent, /24 total · 7 PJ/);
  assert.match(root.textContent, /0,33/); assert.match(root.textContent, /2 total · 6 PJ/);
  assert.match(root.textContent, /no mide el porcentaje de remates detenidos/);
  assert.doesNotMatch(root.textContent, /\d[.,]?\d*\s?%|porcentaje de paradas|tasa de paradas/i);
  const mixed = build(data, ["2001", "2002", "1001", "1003", "1004"], extra);
  assert.equal(mixed.metrics.length, 6); assert.equal(mixed.reading.cards.length, 3);
  assert.equal(byClass(renderCurrentPlayerComparisonReport(documentDouble(), mixed), "icr-sheet").length, 3);
});

test("Los seis porteros sin fila de porterías a cero siguen como N/D en los informes reales", () => {
  const data = JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-11.json", import.meta.url), "utf8"));
  const keepers = data.players.filter(player => player.metrics.saves != null), absent = keepers.filter(player => player.metrics.clean_sheets == null);
  assert.equal(keepers.length, 19); assert.equal(absent.length, 6);
  const documented = keepers.find(player => player.metrics.clean_sheets != null);
  for (const keeper of absent) {
    const model = build(data, [keeper.isl_player_id, documented.isl_player_id], {generatedAt: new Date(Date.parse(data.checked_at) + 1000).toISOString(), metric: "clean_sheets"});
    const value = model.metrics.find(metric => metric.key === "clean_sheets").values[0];
    assert.equal(value.available, false); assert.equal(value.value, null); assert.equal(value.appearances, null); assert.equal(value.barRatio, null);
    renderCurrentPlayerComparisonReport(documentDouble(), model);
  }
});

test("La creación publicada de Gurmeet y Vishal conserva el foco del informe y sus cifras originales", () => {
  const data = JSON.parse(readFileSync(new URL("../data/verified/isl-player-metrics-2026-12-11.json", import.meta.url), "utf8"));
  const ids = ["55664", "26757"], generatedAt = new Date(Date.parse(data.checked_at) + 1000).toISOString();
  const model = build(data, ids, {metric: "chances_created", generatedAt});
  assert.equal(model.primaryMetric, "chances_created"); assert.equal(model.metrics.length, 6);
  assert.deepEqual(model.reading.cards.map(card => card.key), ["finishing", "creation", "goalkeeping"]);
  const chances = model.metrics.find(metric => metric.key === "chances_created");
  assert.deepEqual(chances.values.map(value => [value.value, value.appearances]), [[1, 9], [2, 9]]);
  ids.forEach((id, index) => {
    const original = data.players.find(player => player.isl_player_id === id).metrics.chances_created;
    for (const key of ["value", "appearances", "source_url", "checked_at"]) assert.equal(chances.values[index][key], original[key]);
  });
  const root = renderCurrentPlayerComparisonReport(documentDouble(), model);
  const highlighted = nodeWith(root, node => node.className === "icr-chart" && node.dataset.primary === "true");
  assert.equal(highlighted.dataset.metric, "chances_created");
  assert.match(highlighted.textContent, /Ocasiones creadas · foco seleccionado/);
  const withoutObservation = build(data, ids, {metric: "shots", generatedAt});
  assert.equal(withoutObservation.primaryMetric, "saves"); assert.equal(withoutObservation.metrics.length, 2);
  assert.deepEqual(withoutObservation.reading.cards.map(card => card.key), ["goalkeeping"]);
  renderCurrentPlayerComparisonReport(documentDouble(), withoutObservation);
});

test("El informe rechaza fechas alteradas y cifras de porteros ajenas a la captura", () => {
  const model = build(goalkeeperFixture(), ["2001", "2002"], goalkeeperOptions);
  const wrongDate = structuredClone(model); wrongDate.metrics[0].source.checked_at = "2026-12-10T08:30:00Z";
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), wrongDate), /evidencia|Fuente/);
  const hiddenDates = structuredClone(model); hiddenDates.sourceDatesDiffer = false;
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), hiddenDates), /fechas de consulta/);
  const replacedValue = structuredClone(model); replacedValue.players[0].metrics.saves.value = 25;
  assert.throws(() => renderCurrentPlayerComparisonReport(documentDouble(), replacedValue), /captura del jugador/);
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
