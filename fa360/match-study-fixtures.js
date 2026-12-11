// Calendar rows and advanced studies are separate evidence. A calendar entry
// never acquires maps or events unless its match identity agrees with a study.
import {validateCurrentResults} from "./isl-current-results-engine.js";
import {validateMatchStudyCatalog} from "./match-study-catalog.js";

const COMPETITION = "IND_1_super-league", SEASON = "2026/27";
export const STUDY_SCHEDULE_URL = "https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/live/leagues/IND_1_super-league.json";
const CLUBS = [
  ["656", "Bengaluru FC", []], ["505", "Chennaiyin FC", []],
  ["1101", "Churchill Brothers SC", ["Churchill Brothers"]], ["1102", "East Bengal FC", []],
  ["496", "FC Goa", ["FC GOA"]], ["2354", "Inter Kashi", ["Inter Kashi FC"]],
  ["498", "Kerala Blasters FC", []], ["1874", "Mohun Bagan Super Giant", []],
  ["506", "Mumbai City FC", []], ["504", "NorthEast United FC", []],
  ["1499", "Odisha FC", []], ["1252", "Punjab FC", []], ["3234", "Sporting Club Delhi", []]
];
const CLUB_NAMES = new Map(CLUBS.flatMap(([id, name, aliases]) => [name, ...aliases].map(label => [label, {id, name}])));
const SOURCE_ID = /^[A-Za-z0-9][A-Za-z0-9_.-]{0,148}$/;
const OFFICIAL_ID = /^[1-9]\d{0,14}$/;
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const club = value => typeof value === "string" ? CLUB_NAMES.get(value.trim().normalize("NFKC")) || null : null;
const day = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
const seasonDay = value => day(value) && value >= "2026-07-01" && value <= "2027-06-30";
const instant = value => typeof value === "string" && day(value.slice(0, 10)) &&
  /^\d{4}-\d{2}-\d{2}T/.test(value) && /(?:Z|[+-]\d{2}:\d{2})$/.test(value) && Number.isFinite(Date.parse(value));
const https = value => {try {return typeof value === "string" && new URL(value).protocol === "https:";} catch {return false;}};
const requireValue = (condition, message) => {if (!condition) throw Error("Índice de partidos no disponible: " + message);};
const matchKey = (date, homeId, awayId) => JSON.stringify([date, homeId, awayId]);
const pairKey = (date, homeId, awayId) => JSON.stringify([date, ...[homeId, awayId].sort()]);
const officialURL = id => "https://www.indiansuperleague.com/matchcentre/" + id;

function identity(raw) {
  const home = club(raw?.home), away = club(raw?.away);
  requireValue(home && away && home.id !== away.id && seasonDay(raw.date), "fecha o clubes fuera del ámbito 2026/27.");
  requireValue((raw.home_id === undefined || String(raw.home_id) === home.id) &&
    (raw.away_id === undefined || String(raw.away_id) === away.id), "el nombre del club no coincide con su ID oficial.");
  requireValue((raw.league === undefined || raw.league === COMPETITION) &&
    (raw.competition === undefined || raw.competition === COMPETITION) &&
    (raw.season === undefined || raw.season === SEASON), "partido de otra competición o temporada.");
  return {date: raw.date, home: home.name, away: away.name, homeId: home.id, awayId: away.id,
    matchKey: matchKey(raw.date, home.id, away.id), pairKey: pairKey(raw.date, home.id, away.id)};
}

function officialIdentity(raw) {
  const declared = raw.sourceMatchId ?? null;
  requireValue(declared === null || typeof declared === "string" && OFFICIAL_ID.test(declared), "ID oficial de partido inválido.");
  let urlId = null;
  if (typeof raw.source_url === "string") {
    try {
      const url = new URL(raw.source_url);
      const found = /^\/matchcentre\/([1-9]\d{0,14})\/?$/.exec(url.pathname);
      if (url.protocol === "https:" && url.hostname === "www.indiansuperleague.com" && found) urlId = found[1];
    } catch { /* The owning source validator checks URL syntax. */ }
  }
  const conflictReason = declared !== null && urlId !== null && declared !== urlId ?
    "El ID oficial declarado y la URL de origen no coinciden." : null;
  return {id: declared || urlId, conflictReason};
}

/** Fixtures may be in the past: absence of a published result is not proof
 * that a match is still in the future, postponed or cancelled. */
export function validateStudySchedule(raw) {
  requireValue(record(raw) && raw.schema === "fa360.league-v1" && raw.competition === COMPETITION &&
    raw.season === SEASON && instant(raw.updated_at) && Array.isArray(raw.fixtures) &&
    https(raw.provenance?.url), "calendario, temporada o fecha de consulta incompatibles.");
  if (raw.coverage?.fixtures !== undefined) requireValue(raw.coverage.fixtures === raw.fixtures.length,
    "el recuento de pendientes no coincide con el calendario.");
  const ids = new Set(), pairs = new Set();
  for (const fixture of raw.fixtures) {
    requireValue(record(fixture) && typeof fixture.id === "string" && SOURCE_ID.test(fixture.id) &&
      !ids.has(fixture.id) && fixture.league === COMPETITION && fixture.season === SEASON,
    "ID de calendario duplicado, inválido o de otro ámbito.");
    const item = identity(fixture);
    requireValue(!pairs.has(item.pairKey), "cruce duplicado o localía contradictoria en el calendario.");
    requireValue(fixture.source_url === undefined || https(fixture.source_url), "fuente de calendario inválida.");
    officialIdentity(fixture);
    ids.add(fixture.id); pairs.add(item.pairKey);
  }
  return raw;
}

function sourceRow(raw, kind, sourceUrl, checkedAt, origin) {
  const info = identity(raw);
  requireValue(typeof raw.id === "string" && SOURCE_ID.test(raw.id), "ID de origen inválido o demasiado largo.");
  return {key: "fixture:" + raw.id, studyId: null, study: null, fixtureId: raw.id, kind,
    date: info.date, home: info.home, away: info.away, homeId: info.homeId, awayId: info.awayId,
    score: kind === "played" ? [raw.home_goals, raw.away_goals] : null,
    sourceUrl, checkedAt, checkedAtPrecision: "instant", origin,
    identityBasis: "source-fixture", conflictReason: null};
}

function catalogRow(spec, updatedAt, fixtureId = null) {
  const {entry, info} = spec;
  return {key: entry.id, studyId: entry.id, study: entry, fixtureId, kind: "played",
    date: info.date, home: info.home, away: info.away, homeId: info.homeId, awayId: info.awayId,
    score: [...entry.score], sourceUrl: officialURL(entry.id), checkedAt: updatedAt,
    checkedAtPrecision: "day", origin: "study-catalog", identityBasis: "catalog-only", conflictReason: null};
}

/** Pure, unbounded match index. Inputs remain separate and unmodified.
 * Output is chronological; home/away names use the explicit 13-club registry.
 * checkedAt retains day precision for catalog-only evidence. */
export function buildStudyFixtureIndex({catalog = null, results = null, schedule = null} = {}) {
  if (catalog !== null) validateMatchStudyCatalog(catalog);
  if (results !== null) validateCurrentResults(results);
  if (schedule !== null) validateStudySchedule(schedule);
  const teams = CLUBS.map(([id, name]) => ({id, name})), notices = [];
  if (!results) notices.push("Resultados diarios N/D. Los estudios locales conservan su propio alcance; no representan todos los partidos.");
  if (!schedule) notices.push("Calendario pendiente N/D. No se puede confirmar la lista de próximos encuentros.");
  if (!catalog) notices.push("Catálogo avanzado N/D. Los partidos disponibles se muestran sin gráficos del estudio.");

  const studies = (catalog?.matches || []).map(entry => ({entry, info: identity(entry)}));
  const studyById = new Map(studies.map(spec => [spec.entry.id, spec]));
  const studyByPair = new Map();
  for (const spec of studies) {
    requireValue(!studyByPair.has(spec.info.pairKey), "más de un estudio identifica el mismo cruce y fecha.");
    studyByPair.set(spec.info.pairKey, spec);
  }
  const rows = [], rowsByPair = new Map(), sourceIds = new Map(), representedStudies = new Set(), officialIds = new Set();
  function rememberSource(raw, info) {
    requireValue(!sourceIds.has(raw.id) || sourceIds.get(raw.id) === info.matchKey,
      "el mismo ID de origen identifica encuentros diferentes.");
    sourceIds.set(raw.id, info.matchKey);
  }
  function studyConflict(info, official, spec, score = null) {
    if (official.conflictReason) return official.conflictReason;
    const claimed = official.id ? studyById.get(official.id) : null;
    if (claimed && claimed.info.matchKey !== info.matchKey) return "El ID oficial apunta a un estudio con otra fecha o localía.";
    if (!spec) return null;
    if (spec.info.matchKey !== info.matchKey) return "La localía no coincide con el estudio documentado para este cruce y fecha.";
    if (official.id && official.id !== spec.entry.id) return "El ID oficial del resultado no coincide con el estudio del mismo encuentro.";
    if (score && (score[0] !== spec.entry.score[0] || score[1] !== spec.entry.score[1]))
      return "El marcador del resultado no coincide con el estudio del mismo encuentro.";
    return null;
  }
  function represent(spec, official) {
    if (spec) representedStudies.add(spec.entry.id);
    if (official.id && studyById.has(official.id)) representedStudies.add(official.id);
  }

  if (results) {
    const seenTeams = new Set();
    for (const team of results.teams) {
      const known = club(team.team), id = String(team.isl_club_id);
      requireValue(known && known.id === id && !seenTeams.has(id), "el archivo diario no conserva los 13 IDs oficiales de club.");
      seenTeams.add(id);
    }
    for (const raw of results.matches) {
      const info = identity(raw), official = officialIdentity(raw), spec = studyByPair.get(info.pairKey);
      requireValue(!rowsByPair.has(info.pairKey), "resultado duplicado o con localía contradictoria.");
      requireValue(!official.id || !officialIds.has(official.id), "ID oficial repetido entre resultados distintos.");
      if (official.id) officialIds.add(official.id);
      rememberSource(raw, info); represent(spec, official);
      const row = sourceRow(raw, "played", raw.source_url, results.checked_at, "current-results");
      row.conflictReason = studyConflict(info, official, spec, row.score);
      if (row.conflictReason) row.identityBasis = "identity-conflict";
      else if (spec) {
        row.key = spec.entry.id; row.studyId = spec.entry.id; row.study = spec.entry;
        row.identityBasis = official.id ? "official-id-and-match-identity" : "exact-match-identity";
      }
      rows.push(row); rowsByPair.set(info.pairKey, {row, info});
    }
  }

  let scheduleDisagreements = 0, catalogResolvedPending = 0;
  for (const raw of schedule?.fixtures || []) {
    const info = identity(raw), existing = rowsByPair.get(info.pairKey);
    rememberSource(raw, info);
    if (existing) {
      if (existing.info.matchKey !== info.matchKey) scheduleDisagreements++;
      continue; // A documented daily result takes precedence over a stale fixture.
    }
    const official = officialIdentity(raw), spec = studyByPair.get(info.pairKey);
    represent(spec, official);
    let row = sourceRow(raw, "scheduled", raw.source_url ?? schedule.provenance.url, schedule.updated_at, "weekly-schedule");
    row.conflictReason = studyConflict(info, official, spec);
    if (row.conflictReason) row.identityBasis = "identity-conflict";
    else if (spec) {
      row = catalogRow(spec, catalog.updatedAt, raw.id);
      catalogResolvedPending++;
    }
    rows.push(row); rowsByPair.set(info.pairKey, {row, info});
  }
  for (const spec of studies) {
    if (representedStudies.has(spec.entry.id)) continue;
    rows.push(catalogRow(spec, catalog.updatedAt));
  }
  if (scheduleDisagreements) notices.push(scheduleDisagreements + " cruce(s) del calendario discrepan en la localía; se conservan los resultados diarios.");
  if (catalogResolvedPending) notices.push(catalogResolvedPending + " partido(s) aún pendientes en el calendario tienen un estudio local con resultado documentado; se conserva la fecha de esa evidencia.");
  const conflicts = rows.filter(row => row.conflictReason).length;
  if (conflicts) notices.push(conflicts + " partido(s) tienen una identidad en conflicto. Sus estudios no se abren hasta resolver la discrepancia.");
  rows.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
  requireValue(new Set(rows.map(row => row.key)).size === rows.length, "las opciones del selector no tienen identidad única.");
  return {matches: rows, teams, resultsAvailable: results !== null, scheduleAvailable: schedule !== null, notices};
}
