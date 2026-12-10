// FA360 · The selector lists compatible verified match samples, not all fixtures.
// Every selected study is still rebuilt and validated against its source files.
const SCHEMA = "fa360.isl.match-study-catalog-v1";
const COMPETITION = "IND_1_super-league", SEASON = "2026/27";
const ID = /^[1-9]\d{0,14}$/;
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const whole = value => Number.isSafeInteger(value) && value >= 0;
const text = value => typeof value === "string" && value.trim().length > 0;
const day = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const requireValue = (condition, message) => {
  if (!condition) throw Error("Catálogo de estudios no disponible: " + message);
};

/** Local evidence paths are deliberately narrow. No external URL, traversal,
 * query, encoded separator or arbitrary file can be supplied by the catalog. */
export function validateStudySourcePaths(sources, matchId) {
  requireValue(record(sources) && typeof matchId === "string" && ID.test(matchId), "fuentes o ID de partido no válidos.");
  const spatial = typeof sources.spatial === "string" &&
    /^\.\/data\/verified\/isl-current-spatial-evidence-(\d{4}-\d{2}-\d{2})\.json$/.exec(sources.spatial);
  requireValue(spatial && day(spatial[1]), "ruta de evidencia espacial no admitida.");
  requireValue(sources.grids === "./data/verified/isl-player-action-heatmaps-" + matchId + ".json",
    "la ruta de rejillas no coincide con el partido.");
  return sources;
}

function identity(entry, updatedAt, ids, providerIds) {
  requireValue(record(entry) && typeof entry.id === "string" && ID.test(entry.id) && !ids.has(entry.id),
    "ID de partido inválido o duplicado.");
  requireValue(typeof entry.providerMatchId === "string" && /^m_[A-Za-z0-9]+$/.test(entry.providerMatchId) &&
    !providerIds.has(entry.providerMatchId), "ID del proveedor inválido o duplicado.");
  requireValue(day(entry.date) && entry.date <= updatedAt && text(entry.home) && text(entry.away) && entry.home !== entry.away,
    "fecha o equipos no acreditados.");
  ids.add(entry.id); providerIds.add(entry.providerMatchId);
}

function capability(value, label) {
  requireValue(record(value) && typeof value.available === "boolean" &&
    (value.available ? value.reason === null : text(value.reason)), label + ": disponibilidad o motivo inválido.");
}

/** Validate metadata before populating the selector. Return the original input
 * without mutating it; the engine independently validates every loaded study. */
export function validateMatchStudyCatalog(doc) {
  requireValue(record(doc) && doc.schema === SCHEMA && doc.competition === COMPETITION && doc.season === SEASON &&
    day(doc.updatedAt), "esquema, competición, temporada o revisión incompatibles.");
  requireValue(Array.isArray(doc.matches) && doc.matches.length > 0, "no hay estudios compatibles validados.");
  const ids = new Set(), providerIds = new Set();
  for (const entry of doc.matches) {
    identity(entry, doc.updatedAt, ids, providerIds);
    requireValue(Array.isArray(entry.score) && entry.score.length === 2 && entry.score.every(whole), "marcador no válido.");
    validateStudySourcePaths(entry.sources, entry.id);
    const coverage = entry.coverage, capabilities = entry.capabilities;
    requireValue(record(coverage) && ["shots", "totalPlayers", "documentedActions", "linkedShots", "unlinkedShots"]
      .every(key => whole(coverage[key])) && coverage.totalPlayers > 0 &&
      coverage.linkedShots + coverage.unlinkedShots === coverage.shots, "recuentos de cobertura incompatibles.");
    requireValue(record(capabilities), "faltan capacidades del estudio.");
    capability(capabilities.periods, "Mitades");
    capability(capabilities.scoreContext, "Contexto del marcador");
    capability(capabilities.playerLinks, "Vínculos de jugador");
    requireValue(!capabilities.scoreContext.available || capabilities.periods.available,
      "el contexto del marcador requiere periodos documentados.");
    requireValue(capabilities.playerLinks.linkedShots === coverage.linkedShots &&
      capabilities.playerLinks.totalShots === coverage.shots &&
      capabilities.playerLinks.available === (coverage.unlinkedShots === 0), "cobertura de vínculos contradictoria.");
  }
  requireValue(typeof doc.defaultMatchId === "string" && ids.has(doc.defaultMatchId), "el partido inicial no está disponible.");
  requireValue(doc.unavailableMatches === undefined || Array.isArray(doc.unavailableMatches), "lista de pendientes no válida.");
  for (const entry of doc.unavailableMatches || []) {
    identity(entry, doc.updatedAt, ids, providerIds);
    requireValue(entry.reason === "missing_player_grids" && text(entry.message), "motivo de exclusión no acreditado.");
  }
  return doc;
}

/** A bad explicit selection is never silently replaced by the Goa demo. */
export function readStudyMatchSelection(search, catalog) {
  validateMatchStudyCatalog(catalog);
  const invalid = {matchId: null, notice: "El partido del enlace no está disponible en este catálogo. Elige un partido validado en el selector."};
  if (typeof search !== "string" || search.length > 8192) return invalid;
  const query = new URLSearchParams(search), choices = query.getAll("match");
  if (choices.length === 0) return {matchId: catalog.defaultMatchId, notice: null};
  if (choices.length !== 1 || !ID.test(choices[0]) || !catalog.matches.some(entry => entry.id === choices[0])) return invalid;
  return {matchId: choices[0], notice: null};
}
