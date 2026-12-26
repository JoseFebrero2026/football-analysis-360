import {
  PLAYER_METRICS,
  PLAYER_METRIC_SOURCES,
  validatePlayerMetrics,
  comparePlayerMetrics,
  buildPlayerComparisonReading,
  measuredMetricOf,
  formatMetricMeasure,
  officialPlayerSource
} from "./isl-player-current-engine.js?v=20261211-per-appearance";
import {withReviewedPositions,reviewedPosition} from './isl-positions-dec26.mjs';
import {createCurrentPlayerComparisonPdf} from "./isl-player-comparison-pdf.js?v=20261212-ios-export";

const SCHEMA = "fa360.isl.current-player-comparison-report-v1";
const VERSION = "csu14-public-comparison-20261211-per-appearance";
const COLORS = ["#124b59", "#b18422", "#54778d", "#557c65", "#826d91"];
const KEYS = PLAYER_METRICS.map(metric => metric.key);
const integer = value => Number.isSafeInteger(value) && value >= 0;
const clone = value => structuredClone(value);
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
function instant(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const day = value.slice(0, 10), date = new Date(day + "T00:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

/** Captures the selected official ISL records. No fetch, spatial data or inferred minutes. */
export function buildCurrentPlayerComparisonReport(data, ids, {metric = "goals", basis = "total", generatedAt = new Date().toISOString()} = {}) {
  validatePlayerMetrics(data);
  if (data.provider != null && !["ISL", "Indian Super League"].includes(data.provider)) throw Error("Proveedor incompatible con las estadísticas oficiales de ISL.");
  if (!KEYS.includes(metric)) throw Error("La métrica principal del informe no está documentada.");
  if (!instant(generatedAt) || Date.parse(generatedAt) < Date.parse(data.checked_at)) throw Error("La fecha del informe debe ser válida y posterior a la recopilación de los datos.");
  if (!Array.isArray(ids) || ids.some(id => !(typeof id === "string" || Number.isSafeInteger(id)))) throw Error("Selecciona entre dos y cinco identidades distintas.");
  const selectedIds = ids.map(String), snapshot = clone(withReviewedPositions(data,Date.parse(generatedAt)));
  const comparison = comparePlayerMetrics(snapshot, selectedIds, {metric, basis});
  const primaryMetric = comparison.metrics.some(item => item.key === metric) ? metric : comparison.metrics[0].key;
  const reading = {...buildPlayerComparisonReading(snapshot, selectedIds, {metric, basis}), evidence: null};
  const players = comparison.players.map(player => ({
    isl_player_id: player.isl_player_id,
    name: player.name,
    club_id: player.club_id,
    club_name: player.club_name,
    profile_url: player.profile_url,
    position: player.position ? clone(player.position) : null,
    metrics: Object.fromEntries(KEYS.map(key => [key, player.metrics[key] == null ? null : clone(player.metrics[key])])),
    minutes: null,
    per90: null
  }));
  const metrics = comparison.metrics.map(definition => {
    const known = definition.values.filter(value => value.available).map(value => value.measuredValue);
    const maximum = known.length ? Math.max(...known) : null;
    return {
      key: definition.key,
      label: definition.label,
      source: definition.source ? clone(definition.source) : null,
      maximum,
      values: definition.values.map((value, index) => ({
        ...clone(value), playerId: selectedIds[index],
        barRatio: value.available ? (maximum > 0 ? value.measuredValue / maximum : 0) : null
      }))
    };
  });
  const sources = metrics.filter(metric => metric.source).map(metric => ({
    key: metric.key, label: metric.label, url: metric.source.source_url,
    checkedAt: metric.source.checked_at, publishedCount: metric.source.published_count,
    paginationExhausted: metric.source.pagination_exhausted,
    coverageNote: metric.source.coverage_note
  }));
  return freeze({
    schema: SCHEMA, version: VERSION, generatedAt, primaryMetric, basis: comparison.basis,
    competition: snapshot.competition, competitionName: "Indian Super League", season: snapshot.season, provider: "ISL",
    snapshotDate: snapshot.snapshot_date, checkedAt: snapshot.checked_at,
    resultsCutoff: snapshot.results_cutoff ?? null,
    cutoffNote: snapshot.results_cutoff_note || "No se acredita un cierre común de partidos para todas las categorías.",
    selectedIds, players, metrics, reading, sources,
    sourceDatesDiffer: new Set(sources.map(source => Date.parse(source.checkedAt))).size > 1,
    minutesAvailable: false,
    limits: [
      basis === "per_appearance" ? "Por PJ publicado = total / PJ propios de cada métrica. Tasas descriptivas, sin ajuste por minutos ni clasificación de rendimiento." : "Totales descriptivos de los jugadores seleccionados; no constituyen una clasificación de rendimiento ni acreditan un rol táctico.",
      "Cada cifra conserva los PJ publicados para su categoría. Igual número de partidos no acredita iguales minutos ni una exposición equivalente.",
      "N/D indica un dato no publicado o no verificado. Un cero publicado conserva su valor; la ausencia de una fila no se transforma en cero.",
      ...(metrics.some(item => item.key === "saves" || item.key === "clean_sheets") ? [basis === "per_appearance" ? "Porterías a cero/PJ expresa porterías a cero por aparición; no mide el porcentaje de remates detenidos. El equipo y los rivales también condicionan estas cifras." : "Paradas y porterías a cero conservan sus totales y PJ publicados. El contexto del equipo y de los rivales condiciona estas cifras; no acreditan por sí solas la calidad del portero."] : []),
      "Minutos y tasas por 90′: N/D. La posición publicada no demuestra funciones, movimientos o comportamientos tácticos.",
      "Las preguntas y aplicaciones son propuestas para contrastar mediante observación. Las notas del analista se distinguen de los datos publicados."
    ]
  });
}

// A later roster check cannot change the collection date of any metric.
function validPositionDate(player,model) {
  const p=player.position, date=Date.parse(p.checked_at);
  if(date<=Date.parse(model.checkedAt))return true;
  const reviewed=reviewedPosition(player);
  return model.snapshotDate==='2026-12-25' && date<=Date.parse(model.generatedAt) &&
    reviewed && ['value','source_url','checked_at','season'].every(k=>p[k]===reviewed[k]);
}
function validateReport(model) {
  if (!model || model.schema !== SCHEMA || model.version !== VERSION || model.competition !== "IND_1_super-league" || model.season !== "2026/27" || model.provider !== "ISL" || !KEYS.includes(model.primaryMetric) || !instant(model.generatedAt) || !instant(model.checkedAt) || Date.parse(model.generatedAt) < Date.parse(model.checkedAt) || !Array.isArray(model.players) || model.players.length < 2 || model.players.length > 5 || !Array.isArray(model.selectedIds) || model.selectedIds.length !== model.players.length || new Set(model.selectedIds).size !== model.selectedIds.length || !Array.isArray(model.metrics) || !Array.isArray(model.sources) || !Array.isArray(model.limits) || !Array.isArray(model.reading?.cards) || model.minutesAvailable !== false || typeof model.sourceDatesDiffer !== "boolean") throw Error("Informe comparativo ISL incompatible o incompleto.");
  for (const [index, player] of model.players.entries()) {
    if (player.isl_player_id !== model.selectedIds[index] || !officialPlayerSource(player.profile_url) || !new URL(player.profile_url).pathname.includes("-" + player.isl_player_id + "-") || !player.name || !player.club_name || player.minutes !== null || player.per90 !== null) throw Error("Identidad o exposición incompatible en el informe.");
    if (player.position && (!officialPlayerSource(player.position.source_url) || player.position.season !== model.season || !Number.isFinite(Date.parse(player.position.checked_at)) || !validPositionDate(player,model))) throw Error("Posición sin fuente compatible en el informe.");
  }
  if (!["total", "per_appearance"].includes(model.basis) || model.reading.basis !== model.basis) throw Error("La base del informe y de su lectura debe ser total o por PJ publicado y coincidir.");
  if (model.metrics.some(metric => !metric || !KEYS.includes(metric.key))) throw Error("Categoría incompatible en el informe.");
  const expectedKeys = comparePlayerMetrics({players: model.players, sources: Object.fromEntries(model.metrics.map(metric => [metric.key, metric.source]))}, model.selectedIds, {metric: model.primaryMetric, basis: model.basis}).metrics.map(metric => metric.key);
  if (model.metrics.length !== expectedKeys.length || !expectedKeys.includes(model.primaryMetric)) throw Error("Las categorías no corresponden a los jugadores seleccionados.");
  for (const [index, metric] of model.metrics.entries()) {
    if (metric.key !== expectedKeys[index] || !Array.isArray(metric.values) || metric.values.length !== model.players.length || metric.source && (metric.source.source_url !== PLAYER_METRIC_SOURCES[metric.key] || !instant(metric.source.checked_at) || Date.parse(metric.source.checked_at) > Date.parse(model.checkedAt))) throw Error("Categoría o fuente incompatible en el informe.");
    for (const [i, value] of metric.values.entries()) {
      if (value.playerId !== model.selectedIds[i] || typeof value.available !== "boolean") throw Error("Métrica vinculada a otra identidad.");
      if (value.available) {
        if (!metric.source || !integer(value.value) || !integer(value.appearances) || value.appearances < 1 || value.source_url !== PLAYER_METRIC_SOURCES[metric.key] || !instant(value.checked_at) || Date.parse(value.checked_at) > Date.parse(metric.source.checked_at) || !Number.isFinite(value.barRatio) || value.barRatio < 0 || value.barRatio > 1) throw Error("Métrica sin evidencia compatible en el informe.");
      } else if (value.value !== null || value.appearances !== null || value.barRatio !== null) throw Error("Una ausencia no puede convertirse en cero.");
      const observed = model.players[i].metrics?.[metric.key];
      if (value.available ? !observed || ["value", "appearances", "source_url", "checked_at"].some(key => observed[key] !== value[key]) : observed != null) throw Error("La cifra no corresponde a la captura del jugador.");
      if (value.measuredValue !== measuredMetricOf(model.players[i], metric.key, model.basis).measuredValue) throw Error("La medida no corresponde al total y los PJ publicados para esta métrica.");
    }
    const known = metric.values.filter(value => value.available).map(value => value.measuredValue);
    const maximum = known.length ? Math.max(...known) : null;
    if (metric.maximum !== maximum || metric.values.some(value => value.available && value.barRatio !== (maximum > 0 ? value.measuredValue / maximum : 0))) throw Error("La escala visual no corresponde a las medidas de la base seleccionada.");
  }
  for (const card of model.reading.cards) {
    if (!Array.isArray(card.facts) || card.facts.length !== model.players.length) throw Error("Lectura sin las identidades de la captura.");
    for (const [index, fact] of card.facts.entries()) {
      if (fact.isl_player_id !== model.selectedIds[index] || !Array.isArray(fact.metrics)) throw Error("Lectura vinculada a otra identidad.");
      for (const value of fact.metrics) {
        const category = model.metrics.find(metric => metric.key === value.key), expected = category?.values[index];
        if (!expected || ["available", "value", "appearances", "measuredValue", "source_url", "checked_at"].some(key => value[key] !== expected[key])) throw Error("La medida de la lectura no corresponde a la captura del informe.");
      }
    }
  }
  if (model.sources.length !== model.metrics.filter(metric => metric.source).length || new Set(model.sources.map(source => source.key)).size !== model.sources.length) throw Error("Fuentes incompletas o duplicadas en el informe.");
  for (const source of model.sources) {
    const category = model.metrics.find(metric => metric.key === source.key)?.source;
    if (!category || source.url !== PLAYER_METRIC_SOURCES[source.key] || !instant(source.checkedAt) || source.checkedAt !== category.checked_at || Date.parse(source.checkedAt) > Date.parse(model.checkedAt)) throw Error("Fuente del informe no acreditada.");
  }
  if (model.sourceDatesDiffer !== (new Set(model.sources.map(source => Date.parse(source.checkedAt))).size > 1)) throw Error("Las fechas de consulta no corresponden a las fuentes.");
  return model;
}

const date = value => /^\d{4}-\d{2}-\d{2}/.test(value || "") ? value.slice(0, 10).split("-").reverse().join("/") : "N/D";
const stamp = value => instant(value) ? new Intl.DateTimeFormat("es-ES", {timeZone: "Europe/Madrid", dateStyle: "short", timeStyle: "medium"}).format(new Date(value)) + " · Madrid" : "N/D";
const make = (doc, tag, text, className) => {
  const element = doc.createElement(tag);
  if (text !== undefined) element.textContent = String(text);
  if (className) element.className = className;
  return element;
};
function sourceLink(doc, url, label) {
  const link = make(doc, "a", label);
  link.href = url; link.target = "_blank"; link.rel = "noopener noreferrer";
  return link;
}
function safeBrand(value) {
  if (typeof value !== "string" || !value) return null;
  if (/^data:image\/(?:png|jpeg|webp);base64,[a-z\d+/=\s]+$/i.test(value)) return value;
  try {
    const url = new URL(value, import.meta.url), own = new URL(import.meta.url);
    return ["http:", "https:"].includes(url.protocol) && url.origin === own.origin && !url.username && !url.password ? url.href : null;
  } catch { return null; }
}

const CSS = `
:root{--icr-petrol:#124b59;--icr-ink:#102f40;--icr-muted:#526775;--icr-line:#cfdddf;--icr-soft:#edf4f4}*{box-sizing:border-box}html{color-scheme:light}body{margin:0;color:var(--icr-ink);background:#e8eff0;font:13px/1.45 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}h1,h2,h3,p{margin:0 0 8px}h1{font-size:27px;line-height:1.15}h2{font-size:20px;line-height:1.2}h3{font-size:14px;line-height:1.3}a{color:var(--icr-petrol);overflow-wrap:anywhere;text-underline-offset:2px}.icr-toolbar{position:sticky;top:0;display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:13px 22px;background:var(--icr-petrol);color:#fff;z-index:3}.icr-toolbar p{flex:1;margin:0;font-size:12px;min-width:220px}.icr-toolbar button{min-height:44px;padding:10px 16px;border:1px solid #fff;border-radius:7px;background:#fff;color:var(--icr-petrol);font:inherit;font-weight:750;cursor:pointer}.icr-toolbar .icr-open-pdf{display:inline-flex;align-items:center;min-height:44px;padding:10px 12px;color:#ffffff;border:1px solid #ffffff;border-radius:7px;text-decoration:underline;font-weight:700;white-space:nowrap}.icr-toolbar button:focus-visible,textarea:focus-visible,a:focus-visible{outline:3px solid #b98619;outline-offset:3px}.icr-report{max-width:1160px;margin:22px auto}.icr-sheet{background:#fff;margin:0 0 22px;padding:25px 28px;border:1px solid var(--icr-line);box-shadow:0 4px 20px #123c4912}.icr-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;border-bottom:3px solid var(--icr-petrol);padding-bottom:10px;margin-bottom:12px}.icr-brand{font-size:12px;letter-spacing:1px;font-weight:850;color:var(--icr-petrol)}.icr-head h1{margin-top:5px}.icr-head img{width:125px;max-height:58px;object-fit:contain}.icr-meta{color:var(--icr-muted);font-size:11px;margin:6px 0}.icr-notice{background:var(--icr-soft);border-left:3px solid var(--icr-petrol);padding:10px 13px;margin:12px 0;font-size:12px}.icr-roster{display:grid;grid-template-columns:repeat(var(--icr-count),minmax(0,1fr));gap:10px;margin:14px 0}.icr-person{border:1px solid var(--icr-line);border-top:4px solid var(--icr-player-color);padding:10px;min-width:0}.icr-person h3{overflow-wrap:anywhere}.icr-person p{font-size:11px;margin:3px 0;overflow-wrap:anywhere}.icr-person small{display:block;color:var(--icr-muted);font-size:10px}.icr-charts{display:grid;grid-template-columns:repeat(var(--icr-chart-columns,2),minmax(0,1fr));gap:14px;margin:13px 0}.icr-chart{border:1px solid var(--icr-line);padding:13px;border-radius:7px;min-width:0}.icr-chart[data-primary="true"]{border-color:var(--icr-petrol);background:#f8fbfb}.icr-chart h3{margin-bottom:10px}.icr-bar-row{display:grid;grid-template-columns:minmax(90px,1.05fr) minmax(55px,1.3fr) 33px 42px;gap:8px;align-items:center;margin:8px 0;font-size:11px}.icr-bar-name{overflow-wrap:anywhere;line-height:1.25}.icr-bar-track{height:10px;background:#e6eded;border-radius:3px}.icr-bar-fill{height:10px;border-radius:3px;background:var(--icr-player-color)}.icr-bar-value{font-weight:800;text-align:right;font-variant-numeric:tabular-nums}.icr-bar-pj{font-size:10px;color:var(--icr-muted);text-align:right}.icr-bar-missing{font-size:10px;color:var(--icr-muted)}.icr-chart-source{font-size:10px;color:var(--icr-muted);margin:10px 0 0}.icr-table-wrap{width:100%;margin:12px 0}.icr-metrics-table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:12px}.icr-metrics-table th,.icr-metrics-table td{border-bottom:1px solid var(--icr-line);padding:9px 8px;text-align:left;overflow-wrap:anywhere;vertical-align:top}.icr-metrics-table thead th{background:var(--icr-petrol);color:#fff}.icr-metrics-table tbody th{background:var(--icr-soft);font-weight:700}.icr-metrics-table th:first-child{width:18%}.icr-metrics-table small{display:block;font-size:10px;font-weight:400}.icr-reading-grid{display:grid;grid-template-columns:repeat(var(--icr-reading-columns,2),minmax(0,1fr));gap:15px;margin:16px 0}.icr-reading{border:1px solid var(--icr-line);border-top:3px solid var(--icr-petrol);padding:14px}.icr-reading p{font-size:12px;line-height:1.5}.icr-reading .icr-meta{font-size:10px}.icr-limits{font-size:11px;line-height:1.5;padding-left:18px;margin:10px 0}.icr-limits li{margin:5px 0}.icr-notes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:14px 0}.icr-note{border:1px solid var(--icr-line);border-top:3px solid var(--icr-petrol);padding:12px;min-width:0}.icr-note textarea{display:block;width:100%;min-height:115px;padding:9px;font:inherit;line-height:1.45;border:1px solid #9db5bd;border-radius:5px;resize:vertical}.icr-printed-note{display:none;white-space:pre-wrap;overflow-wrap:anywhere;font-size:12px}.icr-sources{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0}.icr-source{border:1px solid var(--icr-line);padding:10px;min-width:0}.icr-source h3{font-size:12px}.icr-source p,.icr-source a{font-size:10px;line-height:1.35}.icr-source a{display:block;margin:5px 0}.icr-identities{font-size:10px;padding-left:18px}.icr-identities li{margin:5px 0;overflow-wrap:anywhere}.icr-foot{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid var(--icr-line);margin-top:15px;padding-top:7px;font-size:9px;color:var(--icr-muted)}[hidden]{display:none!important}@media(max-width:720px){.icr-report{margin:10px}.icr-sheet{padding:18px}.icr-roster{grid-template-columns:repeat(2,minmax(0,1fr))}.icr-charts,.icr-reading-grid,.icr-notes,.icr-sources{grid-template-columns:1fr}.icr-head h1{font-size:22px}.icr-head img{width:90px}.icr-metrics-table{font-size:10px}.icr-metrics-table th,.icr-metrics-table td{padding:7px 4px}.icr-metrics-table small{font-size:8px}}
.icr-report[data-basis="per_appearance"] .icr-bar-row{grid-template-columns:minmax(80px,1.05fr) minmax(42px,1.3fr) 40px 58px;gap:6px}.icr-original{margin-top:2px;color:var(--icr-muted)}
@media screen and (min-width:721px) and (max-width:1040px){.icr-charts,.icr-reading-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media print{@page{size:A4 landscape;margin:10mm 11mm}html,body{background:#fff;color:var(--icr-ink);font-size:10px}.icr-toolbar,.icr-note textarea{display:none!important}.icr-report{max-width:none;margin:0}.icr-sheet{margin:0;padding:0;border:0;box-shadow:none;break-before:page;page-break-before:always}.icr-sheet:first-child{break-before:auto;page-break-before:auto}.icr-head{padding-bottom:7px;margin-bottom:8px;break-inside:avoid}.icr-head h1{font-size:22px}.icr-head h2{font-size:18px}.icr-head img{width:100px;max-height:14mm}.icr-brand{font-size:10px}.icr-meta{font-size:9px;margin:4px 0}.icr-notice{font-size:9px;padding:7px 10px;margin:8px 0}.icr-roster{grid-template-columns:repeat(var(--icr-count),minmax(0,1fr));gap:7px;margin:10px 0}.icr-person{padding:7px}.icr-person h3{font-size:11px}.icr-person p{font-size:9px}.icr-person small{font-size:8px}.icr-charts{grid-template-columns:repeat(var(--icr-chart-columns,2),minmax(0,1fr));gap:10px;margin:10px 0}.icr-chart{padding:9px;break-inside:avoid}.icr-chart h3{font-size:12px;margin-bottom:7px}.icr-bar-row{grid-template-columns:minmax(95px,1.15fr) minmax(60px,1.3fr) 26px 36px;gap:7px;font-size:9px;margin:6px 0}.icr-report[data-basis="per_appearance"] .icr-bar-row{grid-template-columns:minmax(75px,1.1fr) minmax(40px,1.1fr) 30px 49px;gap:6px}.icr-bar-pj,.icr-bar-missing,.icr-chart-source{font-size:8px}.icr-bar-track,.icr-bar-fill{height:8px}.icr-chart-source{margin-top:7px}.icr-metrics-table{font-size:10px}.icr-metrics-table th,.icr-metrics-table td{padding:6px}.icr-metrics-table small{font-size:8px}.icr-metrics-table thead{display:table-header-group}.icr-metrics-table tr{break-inside:avoid}.icr-reading-grid{grid-template-columns:repeat(var(--icr-reading-columns,2),minmax(0,1fr));gap:11px;margin:12px 0}.icr-reading{padding:10px;break-inside:avoid}.icr-reading h3{font-size:12px}.icr-reading p{font-size:10px}.icr-limits{font-size:9px;line-height:1.4;margin:8px 0}.icr-limits li{margin:4px 0}.icr-notes{grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:8px 0}.icr-note{padding:7px;break-inside:auto}.icr-note h3{font-size:11px;break-after:avoid}.icr-printed-note{display:block;font-size:10px;white-space:pre-wrap;overflow-wrap:anywhere;orphans:2;widows:2}.icr-sources{grid-template-columns:repeat(var(--icr-source-columns,2),minmax(0,1fr));gap:6px;margin:6px 0}.icr-source{padding:6px;break-inside:avoid}.icr-source h3{font-size:10px;margin-bottom:4px}.icr-source p,.icr-source a{font-size:8px}.icr-source p{margin-bottom:2px}.icr-source a{margin:3px 0}.icr-methodology h3{margin-bottom:5px}.icr-methodology .icr-meta{margin:3px 0 6px}.icr-identities{font-size:8px;margin:7px 0}.icr-identities li{margin:4px 0}.icr-foot{font-size:8px;margin-top:10px;padding-top:6px}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}
/* Leave room for the footer while preserving type sizes and original figures. */
.icr-report[data-basis="per_appearance"] .icr-charts{gap:8px;margin:8px 0}
.icr-report[data-basis="per_appearance"] .icr-chart{padding:7px 9px}
.icr-report[data-basis="per_appearance"] .icr-bar-row{margin:5px 0}
.icr-report[data-basis="per_appearance"] .icr-metrics-table th,.icr-report[data-basis="per_appearance"] .icr-metrics-table td{padding:5px 6px}
.icr-report[data-basis="per_appearance"] .icr-reading-grid{margin:10px 0}
.icr-report[data-basis="per_appearance"] .icr-foot{margin-top:7px;padding-top:5px}
}
`;

/** Renders a self-contained printable preview. Analyst notes remain in this window. */
export function renderCurrentPlayerComparisonReport(doc, model, {brandUrl} = {}) {
  const m = validateReport(model);
  const perAppearance = m.basis === "per_appearance", basisLabel = perAppearance ? "Por PJ publicado" : "Totales publicados";
  if (!doc?.createElement || !doc.head || !doc.body || !doc.defaultView) throw Error("No hay una ventana disponible para mostrar el informe.");
  doc.documentElement.lang = "es";
  const charset = make(doc, "meta"); charset.setAttribute("charset", "utf-8");
  const viewport = make(doc, "meta"); viewport.name = "viewport"; viewport.content = "width=device-width, initial-scale=1";
  doc.head.replaceChildren(charset, viewport, make(doc, "style", CSS));
  doc.title = "FA360 · Comparación de jugadores · ISL " + m.season;
  const toolbar = make(doc, "div", undefined, "icr-toolbar");
  const message = make(doc, "p", "Vista previa · Las notas son opcionales y no se guardan automáticamente. Revisa el informe antes de compartirlo.");
  const print = make(doc, "button", "Imprimir / Guardar PDF", "icr-print"); print.type = "button"; print.disabled = false;
  const exportPdf = make(doc, "button", "Descargar / Compartir PDF", "icr-export-pdf"); exportPdf.type = "button";
  const openPdf = make(doc, "a", "Abrir PDF generado", "icr-open-pdf"); openPdf.hidden = true;
  openPdf.target = "_blank"; openPdf.rel = "noopener noreferrer";
  const close = make(doc, "button", "Cerrar", "icr-close"); close.type = "button";
  toolbar.append(message, print, exportPdf, openPdf, close);
  const root = make(doc, "main", undefined, "icr-report"); root.dataset.version = m.version; root.dataset.basis = m.basis;
  root.style.setProperty("--icr-count", String(m.players.length));
  root.style.setProperty("--icr-chart-columns", m.metrics.length > 4 ? "3" : "2");
  root.style.setProperty("--icr-reading-columns", String(m.reading.cards.length));
  root.style.setProperty("--icr-source-columns", m.sources.length > 4 ? "3" : "2");
  doc.body.replaceChildren(toolbar, root);
  const imageURL = safeBrand(brandUrl);
  let page = 0;
  function sheet(title) {
    const part = make(doc, "section", undefined, "icr-sheet"); part.dataset.sheet = String(++page);
    const header = make(doc, "header", undefined, "icr-head"), heading = make(doc, "div");
    heading.append(make(doc, "p", "FOOTBALL ANALYSIS 360°", "icr-brand"), make(doc, page === 1 ? "h1" : "h2", title));
    heading.append(make(doc, "p", "Indian Super League · " + m.season + " · " + m.players.length + " jugadores seleccionados · " + basisLabel, "icr-meta icr-basis"));
    header.append(heading);
    if (imageURL) {
      const image = make(doc, "img"); image.alt = "FOOTBALL ANALYSIS 360°";
      image.addEventListener("error", () => {image.hidden = true; message.textContent = "El logotipo no se ha cargado; se conserva la identidad textual. Puedes imprimir. Las notas no se guardan automáticamente.";});
      image.src = imageURL; header.append(image);
    }
    part.append(header); root.append(part); return part;
  }
  function footer(part, index) {
    const foot = make(doc, "footer", undefined, "icr-foot");
    foot.append(make(doc, "span", "FA360 · CSU Análisis aplicado al Fútbol · José Ángel Febrero"), make(doc, "span", "Sección " + index + " / 3 · " + m.version));
    part.append(foot);
  }
  const first = sheet("Comparación para el cuerpo técnico");
  first.append(make(doc, "p", "Instantánea: " + date(m.snapshotDate) + " · Recopilación: " + stamp(m.checkedAt) + " · Informe: " + stamp(m.generatedAt), "icr-meta"));
  first.append(make(doc, "p", m.resultsCutoff ? "Corte de partidos declarado: " + date(m.resultsCutoff) + ". Cada categoría conserva su fecha de consulta." : "Corte común de partidos: no acreditado. La fecha de recopilación no equivale al último partido incluido en todas las categorías.", "icr-notice"));
  if (m.sourceDatesDiffer) first.append(make(doc, "p", "Las categorías se consultaron en fechas u horas distintas. Cada gráfico, fila y fuente conserva su propia consulta; no se presume una actualización conjunta.", "icr-meta icr-source-dates"));
  const roster = make(doc, "div", undefined, "icr-roster");
  m.players.forEach((player, index) => {
    const card = make(doc, "article", undefined, "icr-person"); card.dataset.playerId = player.isl_player_id; card.style.setProperty("--icr-player-color", COLORS[index]);
    card.append(make(doc, "h3", player.name), make(doc, "p", player.club_name), make(doc, "small", "Posición publicada: " + (player.position?.value || "N/D")), make(doc, "small", "ID ISL " + player.isl_player_id)); roster.append(card);
  });
  first.append(roster, make(doc, "p", perAppearance ? "Por PJ publicado · Total / PJ propios de cada métrica · Barras descriptivas, sin ajuste por minutos" : "Totales publicados · PJ propios de cada métrica · Barras descriptivas, sin ajuste por minutos", "icr-meta"));
  const charts = make(doc, "div", undefined, "icr-charts");
  const ordered = [...m.metrics].sort((a, b) => Number(b.key === m.primaryMetric) - Number(a.key === m.primaryMetric));
  for (const metric of ordered) {
    const chart = make(doc, "section", undefined, "icr-chart"); chart.dataset.metric = metric.key; chart.dataset.primary = String(metric.key === m.primaryMetric);
    chart.append(make(doc, "h3", metric.label + (perAppearance ? " / PJ" : "") + (metric.key === m.primaryMetric ? " · foco seleccionado" : "")));
    metric.values.forEach((value, index) => {
      const row = make(doc, "div", undefined, "icr-bar-row"); row.dataset.playerId = value.playerId; row.style.setProperty("--icr-player-color", COLORS[index]);
      row.append(make(doc, "span", m.players[index].name, "icr-bar-name"));
      if (value.available) {
        const track = make(doc, "div", undefined, "icr-bar-track"), fill = make(doc, "div", undefined, "icr-bar-fill");
        track.setAttribute("aria-hidden", "true"); fill.style.width = String(value.barRatio * 100) + "%"; track.append(fill); row.append(track);
      } else row.append(make(doc, "span", "Sin dato publicado", "icr-bar-missing"));
      row.append(make(doc, "span", formatMetricMeasure(value.measuredValue, m.basis), "icr-bar-value"), make(doc, "span", value.available ? (perAppearance ? value.value + " total · " : "") + value.appearances + " PJ" : "PJ N/D", "icr-bar-pj"));
      chart.append(row);
    });
    chart.append(make(doc, "p", metric.source ? "Fuente oficial ISL · consulta " + stamp(metric.source.checked_at) : "Categoría no incorporada en esta captura · N/D", "icr-chart-source")); charts.append(chart);
  }
  first.append(charts, make(doc, "p", (perAppearance ? "Tasas a dos decimales; barras calculadas sin redondear. Consulta el total original para interpretar los redondeos. " : "0 = cero publicado. ") + "N/D = dato no publicado o no verificado. Cada gráfico usa su propia escala; la longitud no se compara entre métricas.", "icr-meta")); footer(first, 1);

  const second = sheet("Lectura técnica y alcance");
  const tableWrap = make(doc, "div", undefined, "icr-table-wrap"), table = make(doc, "table", undefined, "icr-metrics-table"), thead = make(doc, "thead"), head = make(doc, "tr"), tbody = make(doc, "tbody");
  const corner = make(doc, "th", perAppearance ? "Por PJ publicado · total / PJ" : "Métrica / exposición"); corner.scope = "col"; head.append(corner);
  m.players.forEach(player => {const th = make(doc, "th", player.name); th.scope = "col"; th.append(make(doc, "small", player.club_name + " · ID " + player.isl_player_id)); head.append(th);});
  thead.append(head);
  for (const metric of m.metrics) {
    const row = make(doc, "tr"); row.dataset.metric = metric.key; const th = make(doc, "th", metric.label); th.scope = "row";
    if (metric.source) th.append(make(doc, "small", "Consulta: " + stamp(metric.source.checked_at), "icr-metric-date"));
    row.append(th);
    for (const value of metric.values) {
      const td = make(doc, "td", value.available ? (perAppearance ? formatMetricMeasure(value.measuredValue, m.basis) + " / PJ" : value.value + " · " + value.appearances + " PJ") : "N/D");
      if (perAppearance && value.available) td.append(make(doc, "small", value.value + " total · " + value.appearances + " PJ", "icr-original"));
      td.dataset.playerId = value.playerId; row.append(td);
    }
    tbody.append(row);
  }
  for (const label of ["Minutos acreditados", "Tasas por 90′"]) {const row = make(doc, "tr"), th = make(doc, "th", label); th.scope = "row"; row.append(th); m.players.forEach(() => row.append(make(doc, "td", "N/D"))); tbody.append(row);}
  table.append(thead, tbody); tableWrap.append(table); second.append(tableWrap);
  second.append(make(doc, "p", perAppearance ? "Lectura por PJ publicado: cada tasa usa el total y los PJ de su propia métrica. " + (m.reading.appearancesDiffer ? "Los PJ varían entre jugadores o categorías. " : "Los PJ coinciden en esta selección. ") + "Estas tasas no acreditan iguales minutos, funciones ni contextos." : m.reading.appearancesDiffer ? "Exposición distinta: los PJ publicados varían entre jugadores o categorías. Los totales no comparan una participación equivalente." : "Los PJ publicados coinciden en esta selección. Eso no acredita iguales minutos, funciones ni contextos de participación.", "icr-notice"));
  const reading = make(doc, "div", undefined, "icr-reading-grid");
  for (const card of m.reading.cards) {
    const part = make(doc, "article", undefined, "icr-reading"); part.dataset.focus = card.key;
    part.append(make(doc, "h3", card.title), make(doc, "p", "Qué observar: " + card.question), make(doc, "p", "Aplicación condicionada: " + card.application));
    part.append(make(doc, "p", card.coverage === "complete" ? "Las dos métricas de este eje están publicadas para todos los seleccionados." : card.coverage === "partial" ? "Cobertura parcial: alguna métrica de este eje es N/D." : "No hay métricas publicadas para este eje en la selección.", "icr-meta")); reading.append(part);
  }
  second.append(reading); footer(second, 2);
  const methodology = make(doc, "section", undefined, "icr-methodology");
  methodology.append(make(doc, "h3", "Límites de interpretación"));
  const limits = make(doc, "ul", undefined, "icr-limits"); m.limits.forEach(limit => limits.append(make(doc, "li", limit))); methodology.append(limits);
  methodology.append(make(doc, "p", "Alcance del corte: " + m.cutoffNote, "icr-meta"));

  const third = sheet("Notas del analista y fuentes");
  third.append(make(doc, "p", "Valoración opcional del analista. No es un dato certificado ni una conclusión automática. Las notas permanecen en esta ventana; imprime o guarda el PDF para conservarlas.", "icr-meta"));
  const notes = make(doc, "div", undefined, "icr-notes"), noteValues = [];
  for (const label of ["Interpretación a contrastar", "Decisión / siguiente paso", "Criterio de seguimiento"]) {
    const card = make(doc, "section", undefined, "icr-note"), input = make(doc, "textarea"), printed = make(doc, "p", "Sin valoración incorporada.", "icr-printed-note");
    input.maxLength = 1200; input.setAttribute("aria-label", label); input.placeholder = "Opcional · hasta 1.200 caracteres";
    input.addEventListener("input", () => {printed.textContent = input.value.trim() || "Sin valoración incorporada.";});
    card.append(make(doc, "h3", label), input, printed); notes.append(card); noteValues.push({input, printed});
  }
  third.append(notes, methodology, make(doc, "h3", "Fuentes oficiales por métrica"));
  const sources = make(doc, "div", undefined, "icr-sources");
  for (const source of m.sources) {
    const card = make(doc, "section", undefined, "icr-source"); card.dataset.metric = source.key;
    card.append(make(doc, "h3", source.label), make(doc, "p", "Consulta: " + stamp(source.checkedAt)), sourceLink(doc, source.url, source.url), make(doc, "p", source.coverageNote)); sources.append(card);
  }
  third.append(sources, make(doc, "h3", "Identidades y posición publicada"));
  const identities = make(doc, "ul", undefined, "icr-identities");
  for (const player of m.players) {
    const li = make(doc, "li", player.name + " · " + player.club_name + " · ID ISL " + player.isl_player_id + " · ");
    li.append(sourceLink(doc, player.profile_url, "Perfil oficial"));
    if (player.position) {li.append(doc.createTextNode(" · "), sourceLink(doc, player.position.source_url, "Posición " + player.position.value + " · consulta " + date(player.position.checked_at)));}
    else li.append(doc.createTextNode(" · posición N/D")); identities.append(li);
  }
  third.append(identities, make(doc, "p", "Instantánea " + date(m.snapshotDate) + " · Informe generado " + stamp(m.generatedAt) + ". La consulta de cada fuente permanece separada del corte de partidos.", "icr-meta")); footer(third, 3);
  const syncNotes = () => {for (const note of noteValues) note.printed.textContent = note.input.value.trim() || "Sin valoración incorporada.";};
  doc.defaultView.addEventListener("beforeprint", syncNotes);
  let lastPdfURL = null;
  const isAppleMobile = /iPhone|iPad|iPod/i.test(doc.defaultView.navigator?.userAgent || "") || (doc.defaultView.navigator?.platform === "MacIntel" && (doc.defaultView.navigator?.maxTouchPoints || 0) > 1);
  function releaseOldPdf(){if(lastPdfURL && doc.defaultView.URL?.revokeObjectURL)doc.defaultView.URL.revokeObjectURL(lastPdfURL);lastPdfURL=null;}
  async function savePdf(){
    syncNotes();
    try {
      const notes = noteValues.map(item => item.input.value);
      const bytes = createCurrentPlayerComparisonPdf(m, notes);
      const win = doc.defaultView;
      if(!win.Blob || !win.URL?.createObjectURL)throw Error("El navegador no permite crear archivos PDF.");
      const blob = new win.Blob([bytes], {type:"application/pdf"});
      releaseOldPdf();lastPdfURL=win.URL.createObjectURL(blob);
      const name="FA360_Comparacion_ISL_2026-27_"+m.selectedIds.join("-")+".pdf";
      openPdf.href=lastPdfURL;openPdf.download=name;openPdf.hidden=false;
      exportPdf.disabled=true;
      message.textContent="PDF preparado con datos, fuentes, gráficos y notas. Si no aparece Compartir, pulsa «Abrir PDF generado».";
      const nav=win.navigator;
      if(nav?.share && typeof win.File === "function"){
        const file=new win.File([bytes],name,{type:"application/pdf"});
        if(!nav.canShare || nav.canShare({files:[file]})){
          try {await nav.share({files:[file],title:"FA360 · Comparación para el cuerpo técnico"});message.textContent="PDF enviado a la hoja de compartir. Puedes guardarlo en Archivos.";return;}catch(err){if(err?.name==="AbortError"){message.textContent="Compartir cancelado. Usa «Abrir PDF generado» para guardar el archivo.";return;}}
        }
      }
      // Los navegadores integrados de iOS pueden silenciar window.print().
      // El enlace de descarga queda visible para una pulsación directa del usuario.
      if(!isAppleMobile){const a=make(doc,"a");a.href=lastPdfURL;a.download=name;a.style.display="none";doc.body.append(a);a.click();a.remove();}
    } catch(error){message.textContent="No se ha podido generar el PDF: "+error.message;}
    finally {exportPdf.disabled=false;}
  }
  exportPdf.addEventListener("click",()=>{void savePdf();});
  print.addEventListener("click", () => {
    syncNotes();
    if(isAppleMobile){void savePdf();return;}
    doc.defaultView.print();
  });
  doc.defaultView.addEventListener("pagehide",releaseOldPdf,{once:true});
  close.addEventListener("click", () => doc.defaultView.close());
  return root;
}

/** Must be called directly from a user click so Safari can open the preview. */
export function openCurrentPlayerComparisonReport(model) {
  if (typeof globalThis.window?.open !== "function") throw Error("El informe necesita una ventana de navegador.");
  const popup = globalThis.window.open("about:blank", "_blank");
  if (!popup) throw Error("El navegador bloqueó la vista previa del informe. Permite ventanas nuevas y vuelve a pulsar.");
  try {
    popup.opener = null;
    renderCurrentPlayerComparisonReport(popup.document, model);
    return popup;
  } catch (error) {
    try {popup.close();} catch {}
    throw error;
  }
}
