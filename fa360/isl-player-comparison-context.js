/* Public ISL comparison context. Only official IDs travel between the public
 * comparison and a match study; they are never joined to PitchAPI identities.
 */
import {PLAYER_METRICS, availablePlayerMetrics, validatePlayerMetrics, validateComparisonBasis} from "./isl-player-current-engine.js?v=20261211-per-appearance";

const METRICS = new Set(PLAYER_METRICS.map(metric => metric.key));
const PAGES = Object.freeze({scouting:"./scouting.html", "directorio-jugadores":"./directorio-jugadores.html", "caso-goa-kerala":"./caso-goa-kerala.html", "estudio-partido":"./estudio-partido.html"});
const ORIGINS = new Set(["scouting", "directorio-jugadores"]);
const validId = value => typeof value === "string" && /^\d{1,15}$/.test(value);
function validSelection(ids) {
  return Array.isArray(ids) && ids.length <= 5 && ids.every(validId) && new Set(ids).size === ids.length;
}
function parse(search) {
  if (typeof search !== "string" || search.length > 4096) return {ids:[], metric:null, basis:"total", from:"scouting", invalid:true};
  const params = new URLSearchParams(search), values = params.getAll("compare");
  const ids = values.length === 0 || values[0] === "" ? [] : values[0].split(",");
  const invalid = values.length > 1 || !validSelection(ids);
  const metricValues = params.getAll("metric"), fromValues = params.getAll("from");
  const basisValues = params.getAll("basis");
  let basis = "total", invalidBasis = false;
  if (basisValues.length) {
    try {if (basisValues.length !== 1) throw Error("Base repetida"); basis = validateComparisonBasis(basisValues[0]);}
    catch {invalidBasis = true;}
  }
  return {ids:invalid ? [] : ids, invalid,
    basis, invalidBasis,
    metric:metricValues.length === 1 && METRICS.has(metricValues[0]) ? metricValues[0] : null,
    metricRequested:metricValues.length > 0,
    from:fromValues.length === 1 && ORIGINS.has(fromValues[0]) ? fromValues[0] : "scouting"};
}

export function comparisonQuery(ids = [], metric = "goals", basis = "total") {
  validateComparisonBasis(basis);
  if (!validSelection(ids)) throw Error("El contexto requiere hasta cinco IDs oficiales distintos.");
  if (!METRICS.has(metric)) throw Error("Métrica de comparación no admitida.");
  const params = new URLSearchParams();
  if (ids.length) params.set("compare", ids.join(","));
  params.set("metric", metric);
  if (basis !== "total") params.set("basis", basis);
  return "?" + params.toString();
}

export function buildComparisonLink(page, ids = [], metric = "goals", {from = "scouting", basis = "total"} = {}) {
  if (!Object.hasOwn(PAGES, page)) throw Error("Destino de comparación no permitido.");
  const query = comparisonQuery(ids, metric, basis);
  if (page === "caso-goa-kerala" || page === "estudio-partido") {
    if (!ORIGINS.has(from)) throw Error("Origen de comparación no permitido.");
    return PAGES[page] + query + "&from=" + encodeURIComponent(from);
  }
  return PAGES[page] + query + "#islCurrentPlayers";
}

export function readComparisonContext(search, data) {
  validatePlayerMetrics(data);
  const requested = parse(search), available = availablePlayerMetrics(data).map(metric => metric.key);
  const metric = available.includes(requested.metric) ? requested.metric : available[0];
  const ids = new Set(data.players.map(player => player.isl_player_id));
  const selected = requested.ids.filter(id => ids.has(id)), missing = requested.ids.length - selected.length;
  const notes = [];
  if (requested.invalid) notes.push("El enlace no contiene una selección válida de hasta cinco jugadores. Puedes elegirlos de nuevo.");
  if (missing) notes.push(missing === 1 ? "Un jugador del enlace no está disponible en esta colección; se conserva el resto de la selección." : missing + " jugadores del enlace no están disponibles en esta colección; se conserva el resto de la selección.");
  if (requested.metricRequested && requested.metric !== metric) notes.push("La métrica solicitada no está disponible; se muestra la primera categoría documentada.");
  if (requested.invalidBasis) notes.push("La base de comparación solicitada no es válida; se muestran los totales publicados.");
  return {selected, metric, basis:requested.basis, notice:notes.join(" ")};
}

// Match studies do not fetch or validate the seasonal player collection. This
// transports bounded syntax only; the destination checks membership on load.
export function studyComparisonReturnLink(search) {
  const requested = parse(search);
  return buildComparisonLink(requested.from, requested.ids, requested.metric || "goals", {basis:requested.basis});
}
