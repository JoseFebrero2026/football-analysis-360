import {validatePlayerMapCatalog, validatePlayerMapEvidence, playerMapTeam} from "./isl-player-map-catalog.js";

const SCHEMA = "fa360.isl.player-map-report-v1";
const COMPETITION = "IND_1_super-league", SEASON = "2026/27";
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const whole = value => Number.isSafeInteger(value) && value >= 0;
const text = value => typeof value === "string" && value.trim().length > 0 && value.length <= 250 && !/[\u0000-\u001f\u007f]/.test(value);
const playerId = value => typeof value === "string" && /^p_[A-Za-z0-9]+$/.test(value);
const requireValue = (condition, message) => {if (!condition) throw Error("Informe de mapas no disponible: " + message);};
const keys = (value, expected) => record(value) && Object.keys(value).length === expected.length && expected.every(key => Object.hasOwn(value, key));
const same = (left, right) => Array.isArray(left) && left.length === right.length && left.every((value, index) => value === right[index]);
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
function instant(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|\+00:00)$/.test(value) || !Number.isFinite(Date.parse(value))) return false;
  const normalized = value.replace(/\+00:00$/, "Z").replace(/(?:\.(\d{1,3}))?Z$/, (all, fraction) => "." + (fraction || "").padEnd(3, "0") + "Z");
  return new Date(value).toISOString() === normalized;
}
function zones(cells) {
  const counts = [0, 0, 0];
  for (const [, y, actions] of cells) counts[Math.floor(y / 4)] += actions;
  const total = counts.reduce((sum, count) => sum + count, 0);
  return {counts, percent: counts.map(count => total ? 100 * count / total : null)};
}
const teamIdentity = team => ({id: team.id, islClubId: team.islClubId, name: team.name, providerName: team.providerName, side: team.side});
const maximum = players => players.reduce((largest, player) => player.cells.reduce((value, cell) => Math.max(value, cell[2]), largest), 1);

/** Captures two exact provider identities from one reviewed match. The caller
 * must use evidence whose original bytes passed the catalog SHA-256 check;
 * JSON alone cannot prove that digest. This model performs no fetch or join. */
export function buildPlayerMapReport({catalog, evidence, team, playerIds, generatedAt = new Date().toISOString()} = {}) {
  validatePlayerMapCatalog(catalog);
  const entry = catalog.matches.find(match => match.id === evidence?.isl_match_id);
  requireValue(entry, "el partido no figura en el catálogo revisado.");
  validatePlayerMapEvidence(evidence, entry);
  const identity = playerMapTeam(entry, team);
  requireValue(identity, "el club seleccionado no participa en el partido.");
  requireValue(Array.isArray(playerIds) && playerIds.length === 2 && playerIds.every(playerId) && playerIds[0] !== playerIds[1], "selecciona dos jugadores con identidades distintas.");
  const sourceTeam = evidence.teams.find(item => item.pitchapi_team_id === identity.id);
  const players = playerIds.map(id => {
    const player = sourceTeam.players.find(item => item.pitchapi_player_id === id);
    requireValue(player, "un jugador no pertenece al club y partido seleccionados.");
    return {id: player.pitchapi_player_id, name: player.name, shirtNumber: player.shirt_number ?? null,
      actions: player.actions, cells: player.cells, minutes: null, zones: zones(player.cells)};
  });
  const model = structuredClone({
    schema: SCHEMA, generatedAt, competition: catalog.competition, season: catalog.season,
    measurement: evidence.measurement,
    match: {id: entry.id, providerMatchId: entry.providerMatchId, date: entry.date, home: entry.home, away: entry.away,
      score: entry.score, teams: entry.teams, coverage: entry.coverage},
    team: teamIdentity(identity),
    source: {provider: entry.provenance.provider, path: entry.path, sha256: entry.sha256,
      officialUrl: entry.provenance.sourceUrl, kind: entry.provenance.kind, reviewedOn: entry.provenance.reviewedOn,
      sourceExportedAt: entry.provenance.sourceExportedAt, fetchedAt: entry.provenance.fetchedAt,
      auditPath: entry.provenance.auditPath, catalogUpdatedAt: catalog.updatedAt},
    grid: {columns: evidence.grid.columns, rows: evidence.grid.rows, pitchLength: evidence.grid.field_length_m,
      pitchWidth: evidence.grid.field_width_m, orientation: evidence.grid.frame},
    players, commonMaximum: maximum(players)
  });
  validatePlayerMapReport(model);
  return freeze(model);
}

/** Checks a captured report's internal consistency before rendering. Original
 * byte integrity remains the responsibility of the reviewed evidence loader. */
export function validatePlayerMapReport(model) {
  requireValue(keys(model, ["schema", "generatedAt", "competition", "season", "measurement", "match", "team", "source", "grid", "players", "commonMaximum"]) && model.schema === SCHEMA && model.competition === COMPETITION && model.season === SEASON && model.measurement === "documented_on_ball_actions" && instant(model.generatedAt), "esquema, temporada o fecha del informe incompatibles.");
  const {match, team, source, grid, players} = model;
  requireValue(keys(match, ["id", "providerMatchId", "date", "home", "away", "score", "teams", "coverage"]) && keys(team, ["id", "islClubId", "name", "providerName", "side"]) && keys(source, ["provider", "path", "sha256", "officialUrl", "kind", "reviewedOn", "sourceExportedAt", "fetchedAt", "auditPath", "catalogUpdatedAt"]), "identidad o procedencia incompletas.");
  const entry = {id: match.id, providerMatchId: match.providerMatchId, date: match.date, home: match.home, away: match.away,
    score: match.score, teams: match.teams, coverage: match.coverage, path: source.path, sha256: source.sha256,
    provenance: {provider: source.provider, kind: source.kind, sourceUrl: source.officialUrl, reviewedOn: source.reviewedOn,
      sourceExportedAt: source.sourceExportedAt, fetchedAt: source.fetchedAt, auditPath: source.auditPath}};
  // Reuse the official club/provenance contract with one match. This temporary
  // validation catalog is not a new season sample or an exported total.
  validatePlayerMapCatalog({schema: "fa360.isl.player-map-catalog-v1", competition: model.competition, season: model.season,
    updatedAt: source.catalogUpdatedAt, scope: "Validación de un informe de partido.", matches: [entry],
    coverage: {matches: 1, clubs: 2, playerMatchRecords: match.coverage?.players,
      uniquePlayers: match.coverage?.players, documentedActions: match.coverage?.actions}});
  requireValue(model.generatedAt.slice(0, 10) >= source.catalogUpdatedAt, "la fecha del informe precede al catálogo revisado.");
  requireValue([source.sourceExportedAt, source.fetchedAt].every(value => value === null || Date.parse(value) <= Date.parse(model.generatedAt)), "la fecha del informe precede a la captura de datos.");
  const selected = playerMapTeam(entry, team.name);
  requireValue(selected && Object.entries(teamIdentity(selected)).every(([key, value]) => team[key] === value), "la identidad del club contradice el partido.");
  requireValue(keys(grid, ["columns", "rows", "pitchLength", "pitchWidth", "orientation"]) && grid.columns === 16 && grid.rows === 12 && grid.pitchLength === 105 && grid.pitchWidth === 68 && grid.orientation === "acting_ltr", "geometría no documentada.");
  requireValue(Array.isArray(players) && players.length === 2 && players[0]?.id !== players[1]?.id && selected.players >= 2, "se requieren dos identidades distintas del mismo club.");
  let total = 0;
  for (const player of players) {
    requireValue(keys(player, ["id", "name", "shirtNumber", "actions", "cells", "minutes", "zones"]) && playerId(player.id) && text(player.name) && (player.shirtNumber === null || whole(player.shirtNumber)) && whole(player.actions) && player.minutes === null && Array.isArray(player.cells), "identidad, acciones o minutos de jugador incompatibles.");
    const seen = new Set(); let actions = 0;
    for (const cell of player.cells) {
      requireValue(Array.isArray(cell) && cell.length === 3 && cell.every(whole) && cell[0] < 16 && cell[1] < 12 && !seen.has(cell[0] + ":" + cell[1]), "celda duplicada o fuera del campo.");
      seen.add(cell[0] + ":" + cell[1]); actions += cell[2];
    }
    requireValue(whole(actions) && actions === player.actions && keys(player.zones, ["counts", "percent"]) && same(player.zones.counts, zones(player.cells).counts) && same(player.zones.percent, zones(player.cells).percent), "los totales o porcentajes no corresponden a las celdas.");
    total += actions;
  }
  requireValue(whole(total) && total <= selected.actions && model.commonMaximum === maximum(players), "acciones o escala común incompatibles con la muestra.");
  return model;
}
