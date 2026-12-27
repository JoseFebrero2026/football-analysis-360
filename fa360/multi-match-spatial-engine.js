// Selection and accumulation of reviewed, match-level evidence. A calendar row
// is not spatial evidence: each indicator retains its own contributing matches.
import {mapIdentityForAppearance} from "./isl-map-identities.js";
import {buildStudyFixtureIndex} from "./match-study-fixtures.js";
import {validatePlayerMapCatalog, validatePlayerMapEvidence} from "./isl-player-map-catalog.js";
import {validateMatchStudyCatalog} from "./match-study-catalog.js";
import {buildAvailableMatchStudy} from "./match-study-engine.js";
import {getAnalysisCompetition} from "./analysis-competition-catalog.js";

const INDIA = "IND_1_super-league", SEASON = "2026/27";
const INDEX_SCHEMA = "fa360.spatial-selection-index-v1", SELECTION_SCHEMA = "fa360.spatial-selection-v1";
const CLUB_NAMES = new Map(buildStudyFixtureIndex().teams.map(team => [team.id, team.name]));
const record = value => value !== null && typeof value === "object" && !Array.isArray(value);
const whole = value => Number.isSafeInteger(value) && value >= 0;
const requireValue = (condition, message) => {if (!condition) throw Error("Selección espacial no disponible: " + message);};
const emptyField = () => Array(192).fill(0);
const pairKey = row => JSON.stringify([row.date, ...[row.homeId, row.awayId].sort()]);
const identityKey = row => JSON.stringify([row.date, row.homeId, row.awayId]);
const sameScore = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === 2 && b.length === 2 && a.every((value, i) => value === b[i]);
const round = value => Math.round((value + Number.EPSILON) * 1e10) / 1e10;
const mapIdentity = entry => ({date: entry.date, homeId: entry.teams[0].islClubId, awayId: entry.teams[1].islClubId});
const seasonDay = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  value >= "2026-07-01" && value <= "2027-06-30" && Number.isFinite(Date.parse(value)) &&
  new Date(value).toISOString().slice(0, 10) === value;
const currentRow = row => record(row) && row.competition === INDIA && row.season === SEASON && seasonDay(row.date);

function officialIdentity(raw) {
  let urlId = null;
  try {
    const url = new URL(raw?.source_url || "");
    const found = /^\/matchcentre\/([1-9]\d{0,14})\/?$/.exec(url.pathname);
    if (url.protocol === "https:" && url.hostname === "www.indiansuperleague.com" && found) urlId = found[1];
  } catch { /* No ID in a generic CSV URL is not an identity conflict. */ }
  const declared = raw?.sourceMatchId ?? null;
  return {id: declared || urlId, conflict: declared !== null && urlId !== null && declared !== urlId};
}

function checkCatalogAgreement(mapCatalog, studyCatalog) {
  const studies = studyCatalog?.matches || [];
  for (const map of mapCatalog?.matches || []) {
    requireValue(seasonDay(map.date) && (map.competition === undefined || map.competition === INDIA) &&
      (map.league === undefined || map.league === INDIA) && (map.season === undefined || map.season === SEASON),
    "mapa fuera de la competición o temporada seleccionada.");
    const related = studies.filter(study => study.id === map.id || study.providerMatchId === map.providerMatchId ||
      study.date === map.date && [study.home, study.away].every(name => [map.home, map.away].includes(name)));
    for (const study of related) requireValue(study.id === map.id && study.providerMatchId === map.providerMatchId &&
      study.date === map.date && study.home === map.home && study.away === map.away && sameScore(study.score, map.score),
    "los catálogos de mapas y estudios identifican de forma contradictoria el mismo encuentro.");
  }
}

function mapCatalogRow(entry, updatedAt, fixtureId = null) {
  return {key: entry.id, mapId: entry.id, map: entry, studyId: null, study: null, fixtureId,
    competition: INDIA, season: SEASON, kind: "played", date: entry.date, home: entry.home, away: entry.away,
    homeId: entry.teams[0].islClubId, awayId: entry.teams[1].islClubId, score: [...entry.score],
    sourceUrl: entry.provenance.sourceUrl, checkedAt: updatedAt, checkedAtPrecision: "day",
    origin: "player-map-catalog", identityBasis: "map-catalog-only", conflictReason: null};
}

/** Reuse the full calendar index, then add maps without manufacturing studies.
 * Exact date/home/away/score is mandatory; an explicit contradictory official ID
 * blocks the link and also blocks a duplicate catalog-only fallback.
 * Hash verification belongs to the loader, against the original response bytes.
 */
export function buildSpatialSelectionIndex({mapCatalog = null, studyCatalog = null, results = null, schedule = null} = {}) {
  if (mapCatalog !== null) validatePlayerMapCatalog(mapCatalog);
  if (studyCatalog !== null) validateMatchStudyCatalog(studyCatalog);
  checkCatalogAgreement(mapCatalog, studyCatalog);
  const base = buildStudyFixtureIndex({catalog: studyCatalog, results, schedule});
  const matches = base.matches.map(row => ({...row, competition: INDIA, season: SEASON,
    score: row.score ? [...row.score] : null, mapId: null, map: null}));
  const notices = [...base.notices], byId = new Map(), byPair = new Map(), represented = new Set();
  for (const entry of mapCatalog?.matches || []) {
    const pair = pairKey(mapIdentity(entry));
    requireValue(!byPair.has(pair), "dos mapas identifican el mismo cruce y fecha.");
    byPair.set(pair, entry); byId.set(entry.id, entry);
  }
  const daily = new Map((results?.matches || []).map(row => [row.id, row]));
  const weekly = new Map((schedule?.fixtures || []).map(row => [row.id, row]));
  let newConflicts = 0, resolvedPending = 0;
  for (let i = 0; i < matches.length; i++) {
    let row = matches[i];
    const raw = row.origin === "current-results" ? daily.get(row.fixtureId) : weekly.get(row.fixtureId);
    const official = raw ? officialIdentity(raw) : {id: row.studyId, conflict: false};
    row.officialId = official.id;
    const entry = byPair.get(pairKey(row)), claimed = byId.get(official.id);
    if (entry) represented.add(entry.id);
    if (claimed) represented.add(claimed.id);
    let conflict = row.conflictReason;
    if (!conflict && official.conflict) conflict = "El ID oficial declarado y la URL de origen no coinciden.";
    if (!conflict && claimed && identityKey(mapIdentity(claimed)) !== identityKey(row))
      conflict = "El ID oficial apunta a un mapa con otra fecha o localía.";
    if (!conflict && entry && identityKey(mapIdentity(entry)) !== identityKey(row))
      conflict = "La localía no coincide con el mapa documentado para este cruce y fecha.";
    if (!conflict && entry && official.id && official.id !== entry.id)
      conflict = "El ID oficial no coincide con el mapa del mismo encuentro.";
    if (!conflict && entry && row.kind === "played" && !sameScore(row.score, entry.score))
      conflict = "El marcador no coincide con el mapa del mismo encuentro.";
    if (conflict) {
      if (!row.conflictReason) newConflicts++;
      // An inconsistent row must not retain an independently linked study.
      row.conflictReason = conflict; row.identityBasis = "identity-conflict";
      if (row.studyId && row.fixtureId) row.key = "fixture:" + row.fixtureId;
      row.studyId = null; row.study = null;
    } else if (entry) {
      if (row.kind === "scheduled") {
        row = mapCatalogRow(entry, mapCatalog.updatedAt, row.fixtureId);
        matches[i] = row; resolvedPending++;
      } else {
        row.key = entry.id; row.mapId = entry.id; row.map = entry;
        row.identityBasis = row.origin === "study-catalog" ? "catalog-only" :
          official.id ? "official-id-and-match-identity" : "exact-match-identity";
      }
    }
  }
  for (const entry of mapCatalog?.matches || []) if (!represented.has(entry.id))
    matches.push(mapCatalogRow(entry, mapCatalog.updatedAt));
  if (!mapCatalog) notices.push("Catálogo de mapas N/D. No se presupone cobertura espacial del calendario.");
  if (resolvedPending) notices.push(resolvedPending + " pendiente(s) del calendario tienen un mapa local con resultado documentado y fecha de revisión propia.");
  if (newConflicts) notices.push(newConflicts + " partido(s) discrepan del catálogo de mapas; sus mapas y estudios quedan sin vínculo.");
  matches.sort((a, b) => a.date.localeCompare(b.date) || a.key.localeCompare(b.key));
  requireValue(new Set(matches.map(row => row.key)).size === matches.length &&
    new Set(matches.map(pairKey)).size === matches.length, "encuentro o clave duplicados en el índice espacial.");
  return {...base, schema: INDEX_SCHEMA, competition: INDIA, season: SEASON, matches, notices,
    mapCatalogAvailable: mapCatalog !== null, studyCatalogAvailable: studyCatalog !== null};
}

/** Empty explicit selection stays empty. "all" is a separate, explicit mode.
 * The team argument is an official club ID or an exact canonical index name.
 * Cup and continental scopes retain the club under study, without asserting
 * participation. Contexts without incorporated evidence never reuse ISL rows.
 */
export function selectSpatialMatches(index, {competition = INDIA, season = SEASON, team = null, mode = "single", matchKeys = []} = {}) {
  requireValue(index?.schema === INDEX_SCHEMA && index.competition === INDIA && index.season === SEASON &&
    Array.isArray(index.matches) && Array.isArray(index.teams), "índice espacial inválido.");
  requireValue(index.matches.every(currentRow), "el índice contiene partidos de otra competición o temporada.");
  const competitionInfo = getAnalysisCompetition(competition);
  requireValue(competitionInfo && season === SEASON, "competición o temporada no admitida.");
  requireValue(["single", "selected", "all", "played", "last5", "last3"].includes(mode) && Array.isArray(matchKeys) &&
    matchKeys.every(key => typeof key === "string" && key.length > 0 && key.length <= 200) &&
    new Set(matchKeys).size === matchKeys.length && (mode !== "single" || matchKeys.length <= 1) &&
    (!["all","played","last5","last3"].includes(mode) || matchKeys.length === 0), "modo, claves repetidas o selección de partidos incompatible.");
  const noTeam = team === null || team === undefined || team === "";
  const selectedTeam = noTeam ? null : index.teams.find(item => item.id === team || item.name === team);
  requireValue(noTeam || selectedTeam && CLUB_NAMES.get(selectedTeam.id) === selectedTeam.name, "equipo ajeno al registro del proyecto.");
  if (competition !== INDIA) {
    requireValue(matchKeys.length === 0, "no hay partidos incorporados de esta competición; no se pueden reutilizar los de la liga.");
    requireValue(competitionInfo.project === "india" || noTeam, "no hay equipos de este proyecto disponibles para este ámbito.");
    return {schema: SELECTION_SCHEMA, competition, season, teamId: selectedTeam?.id ?? null, teamName: selectedTeam?.name ?? null, mode,
      matchKeys: [], matches: [], count: 0, playedCount: 0, scheduledCount: 0, eligibleCount: 0,
      notices: [competitionInfo.name + " · " + season + ": no hay calendario ni evidencia espacial incorporados en este visor." +
        (selectedTeam ? " El equipo se conserva como objeto de estudio; no acredita participación en esta competición." : "")]};
  }
  const eligible = index.matches.filter(row => !selectedTeam || row.homeId === selectedTeam.id || row.awayId === selectedTeam.id);
  const allowed = new Map(eligible.map(row => [row.key, row]));
  requireValue(matchKeys.every(key => allowed.has(key)), "partido desconocido o ajeno al equipo seleccionado.");
  const requested = new Set(matchKeys);
  const completed=eligible.filter(row=>row.kind==="played");
  const recent=completed.slice().sort((a,b)=>b.date.localeCompare(a.date)||b.key.localeCompare(a.key));
  const recentKeys=new Set(recent.slice(0,mode==="last5"?5:3).map(row=>row.key));
  const matches = eligible.filter(row => mode==="all"||mode==="played"&&row.kind==="played"||
   ["last5","last3"].includes(mode)&&recentKeys.has(row.key)||["single","selected"].includes(mode)&&requested.has(row.key));
  const playedCount = matches.filter(row => row.kind === "played").length;
  return {schema: SELECTION_SCHEMA, competition, season, teamId: selectedTeam?.id ?? null,
    teamName: selectedTeam?.name ?? null, mode, matchKeys: matches.map(row => row.key), matches,
    count: matches.length, playedCount, scheduledCount: matches.length - playedCount,
    eligibleCount: eligible.length, notices: [...index.notices]};
}

function validateSelection(selection) {
  const competitionInfo = getAnalysisCompetition(selection?.competition);
  requireValue(selection?.schema === SELECTION_SCHEMA && competitionInfo &&
    selection.season === SEASON && ["single", "selected", "all", "played", "last5", "last3"].includes(selection.mode) &&
    Array.isArray(selection.matches) && Array.isArray(selection.matchKeys) &&
    selection.count === selection.matches.length && selection.matchKeys.length === selection.count &&
    new Set(selection.matchKeys).size === selection.count && (selection.mode !== "single" || selection.count <= 1) &&
    (!["played","last5","last3"].includes(selection.mode)||selection.scheduledCount===0)&&
    (selection.mode!=="last5"||selection.count<=5)&&(selection.mode!=="last3"||selection.count<=3),
  "selección modificada o fuera del ámbito acreditado.");
  requireValue(selection.teamId === null || typeof selection.teamId === "string" && /^[1-9]\d*$/.test(selection.teamId), "ID del equipo inválido.");
  requireValue(selection.teamId === null ? selection.teamName === null : CLUB_NAMES.get(selection.teamId) === selection.teamName,
    "equipo fuera del registro del proyecto o identidad contradictoria.");
  requireValue(selection.playedCount === selection.matches.filter(row => row.kind === "played").length &&
    selection.scheduledCount === selection.count - selection.playedCount &&
    selection.matches.every((row, i) => currentRow(row) && row.key === selection.matchKeys[i] &&
      ["played", "scheduled"].includes(row.kind) && typeof row.homeId === "string" && typeof row.awayId === "string" &&
      row.homeId !== row.awayId && CLUB_NAMES.get(row.homeId) === row.home && CLUB_NAMES.get(row.awayId) === row.away &&
      (!selection.teamId || [row.homeId, row.awayId].includes(selection.teamId)) &&
      (!row.conflictReason || row.mapId === null && row.studyId === null)), "temporada, cobertura o identidades de la selección incompatibles.");
  requireValue(new Set(selection.matches.map(pairKey)).size === selection.count, "partido repetido en la selección.");
  if (selection.competition !== INDIA) requireValue(selection.count === 0 &&
    (competitionInfo.project === "india" || selection.teamId === null), "esta competición no tiene partidos ni evidencia espacial incorporados.");
}

function verifyMapRow(row, entry) {
  requireValue(row.kind === "played" && row.mapId === entry.id && row.key === entry.id &&
    identityKey(row) === identityKey(mapIdentity(entry)) && row.home === entry.home && row.away === entry.away &&
    sameScore(row.score, entry.score), "el mapa no corresponde al partido seleccionado.");
}

function verifyStudy(model, entry, row) {
  const match = model.match;
  requireValue(row.kind === "played" && row.studyId === entry.id && match.islId === entry.id &&
    match.id === entry.providerMatchId && match.date === entry.date && match.date === row.date &&
    match.home === entry.home && match.home === row.home && match.away === entry.away && match.away === row.away &&
    sameScore(match.score, entry.score) && sameScore(match.score, row.score), "la identidad del estudio no coincide con la selección.");
  for (const key of ["shots", "totalPlayers", "documentedActions", "linkedShots", "unlinkedShots"])
    requireValue(model.coverage[key] === entry.coverage[key], "la cobertura de remates difiere del catálogo.");
  for (const key of ["periods", "scoreContext", "playerLinks"])
    requireValue(model.capabilities[key].available === entry.capabilities[key].available, "las capacidades del estudio difieren del catálogo.");
}

function addField(field, cells) {
  for (const [x, y, count] of cells) {
    field[y * 16 + x] += count;
    requireValue(whole(field[y * 16 + x]), "recuento acumulado de celdas fuera de rango.");
  }
}

function shotSummary(events, matchIds, available, reason = null) {
  const xg = available && events.every(event => event.xg !== null) ? round(events.reduce((sum, event) => sum + event.xg, 0)) : null;
  return {available, events, matchIds, count: events.length, goals: available ? events.filter(event => event.goal).length : null,
    xg, xgPerShot: available && events.length > 0 && xg !== null ? round(xg / events.length) : null,
    frame: "acting_ltr", coordinateSystem: "0_100", reason};
}

/** All counts remain raw. Rates must divide by the contributing indicator's
 * matchIds.length, never selection.count; player denominators are individual.
 * Missing files reduce coverage. Present invalid evidence throws. No minutes,
 * passes, tracking or player identity crosswalk is invented.
 * Shot x/y retain original acting_ltr coordinates in BOTH arrays. A defensive
 * display may explicitly rotate them; stored data and IDs remain unchanged.
 */
export function aggregateSpatialSelection({selection, mapCatalog = null, studyCatalog = null, mapEvidence = {}, spatial = null, groupReviewedPlayers = false} = {}) {
  validateSelection(selection);
  requireValue(record(mapEvidence), "diccionario de mapas inválido.");
  const heat = {available: false, field: emptyField(), actions: 0, matchIds: [], frame: "acting_ltr", columns: 16, rows: 12};
  const players = new Map(), forEvents = [], againstEvents = [], shotMatchIds = [], sources = [], limitations = new Set();
  const seenShots = new Set();
  if (selection.competition === INDIA) {
    if (mapCatalog !== null) validatePlayerMapCatalog(mapCatalog);
    if (studyCatalog !== null) validateMatchStudyCatalog(studyCatalog);
    checkCatalogAgreement(mapCatalog, studyCatalog);
    const mapEntries = new Map((mapCatalog?.matches || []).map(entry => [entry.id, entry]));
    const studies = new Map((studyCatalog?.matches || []).map(entry => [entry.id, entry]));
    for (const row of selection.matches) {
      if (row.conflictReason || row.kind !== "played") continue;
      const mapEntry = row.mapId ? mapEntries.get(row.mapId) : null;
      const studyEntry = row.studyId ? studies.get(row.studyId) : null;
      requireValue(!row.mapId || !mapCatalog || mapEntry, "mapa seleccionado ausente del catálogo vigente.");
      requireValue(!row.studyId || !studyCatalog || studyEntry, "estudio seleccionado ausente del catálogo vigente.");
      if (mapEntry) verifyMapRow(row, mapEntry);
      const evidenceId = row.mapId || row.studyId, doc = evidenceId && Object.hasOwn(mapEvidence, evidenceId) ? mapEvidence[evidenceId] : null;
      let verifiedMap = false, model = null;
      if (mapEntry && doc !== null) {validatePlayerMapEvidence(doc, mapEntry); verifiedMap = true;}
      if (studyEntry && spatial !== null && doc !== null) {
        model = buildAvailableMatchStudy(spatial, doc, studyEntry.id); verifyStudy(model, studyEntry, row);
      }
      // If the map catalog is unavailable, a complete validated study can still
      // accredit its own grids. It does not accredit any other calendar match.
      if ((verifiedMap || model) && doc) {
        const teams = doc.teams.map((team, index) => ({raw: team, id: index === 0 ? row.homeId : row.awayId,
          name: index === 0 ? row.home : row.away})).filter(team => !selection.teamId || team.id === selection.teamId);
        const usedIdentities = new Set();
        for (const team of teams) for (const player of team.raw.players) {
          const link = mapIdentityForAppearance(doc, team.id, team.raw.side, player);
          if (link) {
            requireValue(!usedIdentities.has(link.islId), "identidad duplicada en la misma acta.");
            usedIdentities.add(link.islId);
          }
          // For the verified Odisha appearance use Eid's continuing provider key.
          const id = groupReviewedPlayers && link?.islId === "186153" ? "p_2exh3X" : player.pitchapi_player_id;
          const key = team.id + ":" + id;
          let accumulated = players.get(key);
          if (!accumulated) {
            accumulated = {key, id, teamId: team.id, providerTeamId: team.raw.pitchapi_team_id,
              teamName: team.name, name: player.name, field: emptyField(), actions: 0, matchIds: []};
            players.set(key, accumulated);
          }
          requireValue(accumulated.providerTeamId === team.raw.pitchapi_team_id, "un club cambia de identidad de proveedor entre mapas.");
          requireValue(!accumulated.matchIds.includes(evidenceId), "jugador repetido en un partido.");
          if (link) (accumulated.identities ??= []).push(link);
          addField(accumulated.field, player.cells); addField(heat.field, player.cells);
          accumulated.actions += player.actions; heat.actions += player.actions;
          requireValue(whole(accumulated.actions) && whole(heat.actions), "total de acciones acumuladas fuera de rango.");
          accumulated.matchIds.push(evidenceId);
        }
        heat.matchIds.push(evidenceId); heat.available = true;
        sources.push({matchId: evidenceId, family: "heat", provider: "PitchAPI",
          path: mapEntry?.path || studyEntry.sources.grids, sourceUrl: doc.official_match_url,
          fetchedAt: doc.source.fetched_at ?? null, sourceExportedAt: doc.source.source_exported_at ?? null,
          reviewedOn: mapEntry?.provenance.reviewedOn || doc.source.verified_on_utc || null});
      }
      if (!model) continue;
      const officialTeams = new Map(model.teams.map((team, i) => [team.id, {id: i === 0 ? row.homeId : row.awayId, name: team.name}]));
      for (const event of model.events) {
        const id = model.match.islId + ":" + event.id, team = officialTeams.get(event.teamId);
        requireValue(!seenShots.has(id) && team, "remate duplicado o equipo ajeno al estudio."); seenShots.add(id);
        const output = {...event, id, sourceEventId: event.id, matchId: model.match.islId, officialMatchId: model.match.islId,
          providerMatchId: model.match.id, matchDate: model.match.date, providerTeamId: event.teamId,
          teamId: team.id, teamName: team.name, sourceUrl: model.match.sourceUrl};
        if (!selection.teamId || team.id === selection.teamId) forEvents.push(output); else againstEvents.push(output);
      }
      shotMatchIds.push(model.match.islId);
      if (!model.capabilities.periods.available) limitations.add(model.capabilities.periods.reason);
      if (!model.capabilities.playerLinks.available) limitations.add(model.capabilities.playerLinks.reason);
      sources.push({matchId: model.match.islId, family: "shots", provider: "PitchAPI", path: studyEntry.sources.spatial,
        sourceUrl: model.match.sourceUrl, reviewedOn: model.provenance.updatedAt});
    }
  }
  const passing={available:false,matchIds:[],nodes:[],links:[],reason:"No se han incorporado pases dirigidos entre jugadores ni posiciones de pase verificadas para estos encuentros. Los mapas de acciones con balón no son redes de pase."};
  const shotsFor = shotSummary(forEvents, [...shotMatchIds], shotMatchIds.length > 0);
  const shotsAgainst = selection.teamId ? shotSummary(againstEvents, [...shotMatchIds], shotMatchIds.length > 0) :
    shotSummary([], [], false, "En el ámbito de competición cada remate se cuenta una vez; no se duplica como remate recibido.");
  const heatKeys = new Set(heat.matchIds), shotKeys = new Set(shotMatchIds);
  return {schema: "fa360.spatial-selection-summary-v1", competition: selection.competition, season: selection.season,
    teamId: selection.teamId, teamName: selection.teamName, selection, heat, passing,
    players: [...players.values()].sort((a, b) => a.teamName.localeCompare(b.teamName, "es") || a.name.localeCompare(b.name, "es") || a.key.localeCompare(b.key)),
    shotsFor, shotsAgainst, sources, limitations: [...limitations],
    coverage: {selectedCount: selection.count, playedCount: selection.playedCount, scheduledCount: selection.scheduledCount,
      heatCount: heat.matchIds.length, shotCount: shotMatchIds.length,
      heatMissingKeys: selection.matches.filter(row => !heatKeys.has(row.mapId || row.studyId)).map(row => row.key),
      shotMissingKeys: selection.matches.filter(row => !shotKeys.has(row.studyId)).map(row => row.key)},
    notices: [...selection.notices]};
}
