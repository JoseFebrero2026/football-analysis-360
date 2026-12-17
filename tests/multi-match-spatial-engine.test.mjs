import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildSpatialSelectionIndex, selectSpatialMatches, aggregateSpatialSelection} from "../fa360/multi-match-spatial-engine.js";
import {ANALYSIS_COMPETITIONS, getAnalysisCompetition} from "../fa360/analysis-competition-catalog.js";

const ROOT = new URL("../", import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path.replace(/^\.\//, ""), ROOT), "utf8"));
const INDIA = "IND_1_super-league", LIBYA = "LBY_1_premier-league", SOURCE = "https://example.test/qa-only/results.csv";
const catalog = () => read("tests/fixtures/isl-player-map-catalog-2026-12-10.json");
const studies = () => read("data/verified/isl-match-study-catalog.json");
function evidence(mapCatalog = catalog()) {
  return Object.fromEntries(mapCatalog.matches.map(entry => [entry.id, read(entry.path)]));
}
function input() {
  const mapCatalog = catalog(), studyCatalog = studies();
  return {mapCatalog, studyCatalog, mapEvidence: evidence(mapCatalog), spatial: read(studyCatalog.matches[0].sources.spatial)};
}
function mapSubset(ids) {
  const doc = catalog(); doc.matches = doc.matches.filter(entry => ids.includes(entry.id));
  const files = evidence(doc);
  doc.coverage = {matches: doc.matches.length, clubs: new Set(doc.matches.flatMap(entry => entry.teams.map(team => team.islClubId))).size,
    playerMatchRecords: doc.matches.reduce((sum, entry) => sum + entry.coverage.players, 0),
    uniquePlayers: new Set(Object.values(files).flatMap(file => file.teams.flatMap(team => team.players.map(player => player.pitchapi_player_id)))).size,
    documentedActions: doc.matches.reduce((sum, entry) => sum + entry.coverage.actions, 0)};
  return doc;
}
const entryRow = entry => ({id: "qa-source-" + entry.id, date: entry.date, home: entry.home, away: entry.away,
  home_id: entry.teams[0].islClubId, away_id: entry.teams[1].islClubId,
  home_goals: entry.score[0], away_goals: entry.score[1], source_url: SOURCE, sourceMatchId: null});
function daily(rows) {
  const teams = buildSpatialSelectionIndex().teams.map(team => ({isl_club_id: team.id, team: team.name,
    played: 0, wins: 0, draws: 0, losses: 0, goals_for: 0, goals_against: 0, points: 0}));
  for (const match of rows) for (const [id, gf, ga] of [[match.home_id, match.home_goals, match.away_goals], [match.away_id, match.away_goals, match.home_goals]]) {
    const team = teams.find(item => item.isl_club_id === id);
    team.played++; team.goals_for += gf; team.goals_against += ga;
    if (gf > ga) {team.wins++; team.points += 3;} else if (gf === ga) {team.draws++; team.points++;} else team.losses++;
  }
  return {schema: "fa360.isl-current-results-v1", competition: INDIA, season: "2026/27", checked_at: "2026-12-11T09:02:49.763Z",
    latest_result_date: rows.map(row => row.date).sort().at(-1), match_count: rows.length, teams, matches: rows,
    provenance: {provider: "Synthetic acceptance fixture only", url: SOURCE}};
}
function weekly(fixtures) {
  return {schema: "fa360.league-v1", competition: INDIA, season: "2026/27", updated_at: "2026-12-10T20:34:44.850Z",
    provenance: {url: "https://example.test/qa-only/calendar"}, coverage: {fixtures: fixtures.length},
    fixtures: fixtures.map(row => ({league: INDIA, season: "2026/27", ...row}))};
}
function punjabIndex(data = input()) {
  const records = data.mapCatalog.matches.map(entryRow);
  // Calendar rows below are explicitly synthetic and have no imported events.
  records.push({id: "qa-punjab-missing", date: "2026-12-09", home: "Punjab FC", away: "FC Goa", home_id: "1252", away_id: "496",
    home_goals: 1, away_goals: 1, source_url: SOURCE});
  return buildSpatialSelectionIndex({...data, results: daily(records), schedule: weekly([
    {id: "qa-punjab-scheduled", date: "2026-12-22", home: "FC Goa", away: "Punjab FC"}
  ])});
}
const choose = (index, matchKeys, extra = {}) => selectSpatialMatches(index, {mode: "selected", matchKeys, ...extra});
const aggregate = (data, selection) => aggregateSpatialSelection({...data, selection});

test("indexa siete mapas y dos estudios por identidad conservando fuentes y entradas", () => {
  const data = input(), before = structuredClone(data);
  const index = buildSpatialSelectionIndex(data);
  assert.equal(index.matches.length, 7); assert.equal(index.teams.length, 13);
  assert.equal(index.matches.filter(row => row.mapId).length, 7);
  assert.equal(index.matches.filter(row => row.studyId).length, 2);
  const punjab = index.matches.find(row => row.key === "194648");
  assert.equal(punjab.origin, "player-map-catalog"); assert.equal(punjab.checkedAt, "2026-12-10");
  assert.equal(punjab.checkedAtPrecision, "day"); assert.equal(punjab.fixtureId, null);
  assert.equal(punjab.map, data.mapCatalog.matches.find(row => row.id === "194648"));
  assert.equal(punjab.study, null); assert.equal(punjab.sourceUrl, "https://www.indiansuperleague.com/matchcentre/194648");
  assert.equal(index.resultsAvailable, false); assert.equal(index.mapCatalogAvailable, true);
  assert.deepEqual(data, before);
});

test("enlaza las siete filas diarias, conserva fixtureId y supera ocho partidos sin perder cobertura", () => {
  const data = input(), index = punjabIndex(data);
  assert.equal(index.matches.length, 9); assert.equal(index.resultsAvailable, true); assert.equal(index.scheduleAvailable, true);
  for (const entry of data.mapCatalog.matches) {
    const row = index.matches.find(match => match.key === entry.id);
    assert.equal(row.mapId, entry.id); assert.equal(row.fixtureId, "qa-source-" + entry.id);
    assert.equal(row.origin, "current-results"); assert.equal(row.identityBasis, "exact-match-identity");
    assert.equal(row.sourceUrl, SOURCE); assert.equal(row.checkedAt, "2026-12-11T09:02:49.763Z");
  }
  assert.equal(index.matches.find(row => row.key === "fixture:qa-punjab-missing").mapId, null);
  assert.equal(index.matches.find(row => row.key === "fixture:qa-punjab-scheduled").kind, "scheduled");
});

test("el diario prevalece sobre pendientes equivalentes y el catálogo resuelve pendientes con fecha propia", () => {
  const mapCatalog = mapSubset(["194648"]), entry = mapCatalog.matches[0];
  const schedule = weekly([{id: "pending-old-id", date: entry.date, home: entry.home, away: entry.away}]);
  const withDaily = buildSpatialSelectionIndex({mapCatalog, results: daily([entryRow(entry)]), schedule});
  assert.equal(withDaily.matches.length, 1); assert.equal(withDaily.matches[0].origin, "current-results");
  assert.equal(withDaily.matches[0].fixtureId, "qa-source-194648");
  const onlyPending = buildSpatialSelectionIndex({mapCatalog, schedule});
  assert.equal(onlyPending.matches.length, 1); assert.equal(onlyPending.matches[0].kind, "played");
  assert.equal(onlyPending.matches[0].origin, "player-map-catalog"); assert.equal(onlyPending.matches[0].checkedAt, "2026-12-10");
  assert.equal(onlyPending.matches[0].fixtureId, "pending-old-id");
});

test("un ID oficial con fuente genérica sigue contrastándose; contradicciones no crean fallback duplicado", () => {
  const mapCatalog = mapSubset(["194648"]), raw = entryRow(mapCatalog.matches[0]);
  const valid = buildSpatialSelectionIndex({mapCatalog, results: daily([{...raw, sourceMatchId: "194648"}])});
  assert.equal(valid.matches[0].mapId, "194648"); assert.equal(valid.matches[0].identityBasis, "official-id-and-match-identity");
  for (const extra of [
    {home_goals: 4}, {sourceMatchId: "999999"},
    {sourceMatchId: "194648", source_url: "https://www.indiansuperleague.com/matchcentre/999999"},
    {home: raw.away, away: raw.home, home_id: raw.away_id, away_id: raw.home_id, home_goals: raw.away_goals, away_goals: raw.home_goals},
    {date: "2026-10-24", sourceMatchId: "194648"}
  ]) {
    const index = buildSpatialSelectionIndex({mapCatalog, results: daily([{...raw, ...extra}])});
    assert.equal(index.matches.length, 1); assert.equal(index.matches[0].mapId, null); assert.equal(index.matches[0].studyId, null);
    assert.equal(index.matches[0].key, "fixture:" + raw.id); assert.ok(index.matches[0].conflictReason);
  }
});

test("rechaza catálogos incompatibles entre sí, otra temporada y duplicación de la misma identidad", () => {
  const data = input(), changed = structuredClone(data.mapCatalog);
  changed.matches.find(entry => entry.id === "194669").score[0]++;
  assert.throws(() => buildSpatialSelectionIndex({...data, mapCatalog: changed}), /contradictoria/);
  const wrongSeason = catalog(); wrongSeason.season = "2025/26";
  assert.throws(() => buildSpatialSelectionIndex({mapCatalog: wrongSeason}), /temporada/);
  const anotherLeague = catalog(); anotherLeague.competition = LIBYA;
  assert.throws(() => buildSpatialSelectionIndex({mapCatalog: anotherLeague}), /competición/);
  const duplicate = catalog(); duplicate.matches[1] = structuredClone(duplicate.matches[0]);
  assert.throws(() => buildSpatialSelectionIndex({mapCatalog: duplicate}), /duplicado/);
  const schedule = weekly([]); schedule.season = "2025/26";
  assert.throws(() => buildSpatialSelectionIndex({schedule}), /temporada/);
});

test("una cabecera 2026/27 no permite incorporar resultados, pendientes o mapas de otra temporada", () => {
  const entry = mapSubset(["194648"]).matches[0], row = entryRow(entry);
  for (const extra of [{date: "2025-10-25"}, {date: "2026-06-30"}, {season: "2025/26"}, {competition: LIBYA}]) {
    assert.throws(() => buildSpatialSelectionIndex({results: daily([{...row, ...extra}])}), /temporada|ámbito|competición/);
  }
  for (const extra of [{date: "2025-10-25"}, {date: "2027-07-01"}, {season: "2025/26"}, {league: LIBYA}]) {
    assert.throws(() => buildSpatialSelectionIndex({schedule: weekly([{id: "qa-season", date: "2026-10-25", home: row.home, away: row.away, ...extra}])}),
      /temporada|ámbito|competición/);
  }
  for (const extra of [{date: "2025-10-25"}, {season: "2025/26"}, {competition: LIBYA}]) {
    const mapCatalog = mapSubset(["194648"]);
    Object.assign(mapCatalog.matches[0], extra);
    assert.throws(() => buildSpatialSelectionIndex({mapCatalog}), /temporada|competición/);
  }
});

test("el índice conserva la temporada en cada partido y acepta los dos años de la misma campaña", () => {
  const index = buildSpatialSelectionIndex({schedule: weekly([
    {id: "qa-season-start", date: "2026-07-01", home: "Punjab FC", away: "FC Goa"},
    {id: "qa-season-end", date: "2027-06-30", home: "FC Goa", away: "Punjab FC"}
  ])});
  const selection = selectSpatialMatches(index, {mode: "all"});
  assert.equal(selection.count, 2);
  assert.ok(selection.matches.every(row => row.competition === INDIA && row.season === "2026/27"));
  assert.deepEqual(selection.matches.map(row => row.date), ["2026-07-01", "2027-06-30"]);
  assert.equal(aggregateSpatialSelection({selection}).coverage.selectedCount, 2);
});

test("un cambio de temporada, competición o fecha no puede reutilizar un índice o selección anterior", () => {
  const data = input(), original = punjabIndex(data);
  for (const extra of [{season: "2025/26"}, {competition: LIBYA}, {date: "2025-10-25"}, {date: "2027-02-29"}]) {
    const index = structuredClone(original);
    Object.assign(index.matches[0], extra);
    assert.throws(() => selectSpatialMatches(index, {mode: "all"}), /temporada/);
    const selection = structuredClone(choose(original, ["fixture:qa-punjab-missing"]));
    Object.assign(selection.matches[0], extra);
    assert.throws(() => aggregate(data, selection), /temporada/);
  }
});

test("selección vacía no significa todos; claves, equipo, modo y temporada se validan", () => {
  const index = punjabIndex();
  assert.equal(choose(index, []).count, 0);
  assert.equal(selectSpatialMatches(index, {mode: "single", matchKeys: []}).count, 0);
  const all = selectSpatialMatches(index, {team: "1252", mode: "all"});
  assert.equal(all.count, 4); assert.equal(all.playedCount, 3); assert.equal(all.scheduledCount, 1);
  assert.equal(all.teamName, "Punjab FC"); assert.equal(all.eligibleCount, 4);
  assert.deepEqual(all.matches, selectSpatialMatches(index, {team: "Punjab FC", mode: "all"}).matches);
  for (const options of [
    {team: "1252", mode: "selected", matchKeys: ["194669"]},
    {mode: "selected", matchKeys: ["194648", "194648"]},
    {mode: "selected", matchKeys: ["missing"]},
    {mode: "single", matchKeys: ["194648", "194672"]},
    {mode: "all", matchKeys: ["194648"]}, {team: "Punjab"},
    {season: "2025/26"}, {competition: "ESP_1_la-liga"}
  ]) assert.throws(() => selectSpatialMatches(index, options));
  assert.equal(selectSpatialMatches(index, {competition: LIBYA, mode: "all"}).count, 0);
  assert.throws(() => selectSpatialMatches(index, {competition: LIBYA, team: "Punjab FC", mode: "all"}));
});

test("Punjab acumula las celdas reales de uno o dos partidos por ID sin alterar los originales", () => {
  const data = input(), before = structuredClone(data), index = punjabIndex(data);
  const first = aggregate(data, choose(index, ["194648"], {team: "1252"}));
  const second = aggregate(data, choose(index, ["194672"], {team: "1252"}));
  const both = aggregate(data, choose(index, ["194648", "194672"], {team: "1252"}));
  assert.equal(first.heat.actions, 692); assert.equal(second.heat.actions, 720); assert.equal(both.heat.actions, 1412);
  assert.equal(first.heat.matchIds.length, 1); assert.equal(both.heat.matchIds.length, 2);
  assert.equal(both.heat.field.length, 192); assert.equal(both.heat.field.reduce((a, b) => a + b, 0), 1412);
  assert.deepEqual(both.heat.field, first.heat.field.map((count, i) => count + second.heat.field[i]));
  assert.equal(both.players.length, 21); assert.equal(both.players.reduce((sum, player) => sum + player.matchIds.length, 0), 32);
  assert.equal(both.players.reduce((sum, player) => sum + player.actions, 0), 1412);
  assert.ok(both.players.every(player => player.teamId === "1252" && player.providerTeamId === "t_1LbDuV" && player.key === "1252:" + player.id));
  assert.equal(both.shotsFor.available, false); assert.equal(both.shotsFor.xg, null); assert.equal(both.shotsAgainst.available, false);
  assert.deepEqual(data, before);
});

test("faltantes y próximos se conservan en cobertura sin diluir el denominador de mapas", () => {
  const data = input(), selection = selectSpatialMatches(punjabIndex(data), {team: "1252", mode: "all"});
  const result = aggregate(data, selection);
  assert.deepEqual(result.coverage, {selectedCount: 4, playedCount: 3, scheduledCount: 1, heatCount: 2, shotCount: 0,
    heatMissingKeys: ["fixture:qa-punjab-missing", "fixture:qa-punjab-scheduled"],
    shotMissingKeys: ["194648", "194672", "fixture:qa-punjab-missing", "fixture:qa-punjab-scheduled"]});
  assert.equal(result.heat.actions / result.heat.matchIds.length, 706);
  delete data.mapEvidence["194672"];
  const partial = aggregate(data, selection);
  assert.equal(partial.heat.actions, 692); assert.equal(partial.coverage.heatCount, 1);
  assert.deepEqual(partial.heat.matchIds, ["194648"]); assert.ok(partial.coverage.heatMissingKeys.includes("194672"));
  const empty = aggregate(data, choose(punjabIndex(data), []));
  assert.equal(empty.heat.available, false); assert.equal(empty.heat.actions, 0); assert.ok(empty.heat.field.every(value => value === 0));
  assert.equal(empty.shotsFor.xg, null); assert.deepEqual(empty.players, []);
});

test("competición agrega siete mapas y cuenta cada uno de los 75 remates una sola vez", () => {
  const data = input(), index = punjabIndex(data), result = aggregate(data, selectSpatialMatches(index, {mode: "all"}));
  assert.equal(result.heat.actions, 9375); assert.equal(result.heat.matchIds.length, 7); assert.equal(result.players.length, 206);
  assert.equal(result.shotsFor.available, true); assert.equal(result.shotsFor.events.length, 75); assert.equal(result.shotsFor.xg, 6.39);
  assert.equal(result.shotsFor.goals, 10); assert.equal(result.coverage.shotCount, 2);
  assert.equal(new Set(result.shotsFor.events.map(event => event.id)).size, 75);
  assert.ok(result.shotsFor.events.every(event => event.id === event.matchId + ":" + event.sourceEventId && event.providerMatchId.startsWith("m_")));
  assert.equal(result.shotsAgainst.available, false); assert.deepEqual(result.shotsAgainst.events, []);
  assert.deepEqual(result.shotsAgainst.matchIds, []); assert.equal(result.shotsAgainst.xg, null);
  assert.equal(result.shotsFor.events.filter(event => !event.playerLinked).length, 3);
  assert.equal(result.shotsFor.events.filter(event => event.period === null).length, 45);
  assert.ok(result.limitations.some(note => /45 remates/.test(note)));
});

test("filtra local o visitante conservando coordenadas y fuente del rival, sin girarlo en los datos", () => {
  const data = input(), index = buildSpatialSelectionIndex(data);
  const goa = aggregate(data, choose(index, ["194669"], {team: "496"}));
  const kerala = aggregate(data, choose(index, ["194669"], {team: "498"}));
  assert.equal(goa.heat.actions, 661); assert.equal(kerala.heat.actions, 547);
  assert.equal(goa.shotsFor.count, 18); assert.equal(goa.shotsAgainst.count, 12);
  assert.equal(goa.shotsFor.xg, 1.36); assert.equal(goa.shotsAgainst.xg, .73);
  assert.deepEqual(goa.shotsAgainst.events, kerala.shotsFor.events);
  assert.equal(goa.shotsAgainst.events[0].teamId, "498");
  assert.equal(goa.shotsAgainst.events[0].providerTeamId, "t_2DvCDD");
  const source = data.spatial.matches.find(match => match.isl_match_id === "194669").shots.find(shot => shot.id === goa.shotsAgainst.events[0].sourceEventId);
  assert.deepEqual([goa.shotsAgainst.events[0].x, goa.shotsAgainst.events[0].y], [source.x, source.y]);
});

test("no mezcla IDs de remate iguales entre partidos distintos ni identifica jugadores por nombre", () => {
  const data = input(), [a, b] = data.spatial.matches;
  b.shots[0].id = a.shots[0].id;
  const result = aggregate(data, selectSpatialMatches(buildSpatialSelectionIndex(data), {mode: "all"}));
  assert.equal(result.shotsFor.count, 75);
  const repeated = result.shotsFor.events.filter(event => event.sourceEventId === a.shots[0].id);
  assert.equal(repeated.length, 2); assert.notEqual(repeated[0].id, repeated[1].id);
  assert.notEqual(repeated[0].matchId, repeated[1].matchId);
});

test("datos presentes inválidos bloquean el agregado; no se sustituyen por cero ni otro partido", () => {
  for (const mutate of [
    data => {data.mapEvidence["194648"].grid.frame = "home_ltr";},
    data => {data.mapEvidence["194648"].grid.columns = 12;},
    data => {data.mapEvidence["194648"].teams[1].players[0].actions++;},
    data => {data.mapEvidence["194648"] = data.mapEvidence["194672"];},
    data => {data.mapEvidence["194648"].season = "2025/26";},
    data => {data.mapEvidence["194648"].source.source_exported_at = "2026-12-09T15:18:22.895Z";}
  ]) {
    const data = input(), selection = choose(buildSpatialSelectionIndex(data), ["194648"], {team: "1252"});
    mutate(data); assert.throws(() => aggregate(data, selection));
  }
  const data = input(), selection = choose(buildSpatialSelectionIndex(data), ["194669"]);
  data.spatial.season = "2025/26";
  assert.throws(() => aggregate(data, selection), /temporada/);
});

test("xG ausente queda N/D y el catálogo se contrasta con capacidades y recuentos reales", () => {
  const data = input(), index = buildSpatialSelectionIndex(data);
  const match = data.spatial.matches.find(row => row.isl_match_id === "194669");
  match.shots.find(shot => shot.team_id === match.home_id).xg = null;
  const result = aggregate(data, choose(index, ["194669"], {team: "496"}));
  assert.equal(result.shotsFor.count, 18); assert.equal(result.shotsFor.xg, null); assert.equal(result.shotsFor.xgPerShot, null);
  assert.equal(result.shotsAgainst.xg, .73);
  const changed = input(), selected = choose(buildSpatialSelectionIndex(changed), ["194669"]);
  changed.studyCatalog.matches.find(row => row.id === "194669").coverage.documentedActions++;
  assert.throws(() => aggregate(changed, selected), /cobertura/);
});

test("un registro íntegro sin remates propios conserva cero observado y xG cero, no N/D", () => {
  // Structural edge case only, never production evidence: remove the home shots
  // and adjust the documented result/counts consistently in this isolated copy.
  const data = input(), match = data.spatial.matches.find(row => row.isl_match_id === "194669");
  match.shots = match.shots.filter(shot => shot.team_id === match.away_id); match.score = [0, 3];
  data.mapCatalog.matches.find(row => row.id === "194669").score = [0, 3];
  const entry = data.studyCatalog.matches.find(row => row.id === "194669"); entry.score = [0, 3];
  entry.coverage.shots = 12; entry.coverage.linkedShots = 12;
  entry.capabilities.playerLinks.linkedShots = 12; entry.capabilities.playerLinks.totalShots = 12;
  const result = aggregate(data, choose(buildSpatialSelectionIndex(data), ["194669"], {team: "496"}));
  assert.equal(result.shotsFor.available, true); assert.equal(result.shotsFor.count, 0);
  assert.equal(result.shotsFor.xg, 0); assert.equal(result.shotsFor.xgPerShot, null);
  assert.deepEqual(result.shotsFor.matchIds, ["194669"]);
});

test("un estudio valida sus propias rejillas cuando no está el catálogo de mapas", () => {
  const data = input(), index = buildSpatialSelectionIndex({studyCatalog: data.studyCatalog});
  const result = aggregateSpatialSelection({...data, mapCatalog: null, selection: choose(index, ["194669"], {team: "496"})});
  assert.equal(result.heat.actions, 661); assert.equal(result.shotsFor.count, 18);
  assert.deepEqual(result.heat.matchIds, ["194669"]);
});

test("Libia y selección vacía no heredan evidencia india, incluso si sigue en caché", () => {
  const data = input(), index = buildSpatialSelectionIndex(data);
  const result = aggregate(data, selectSpatialMatches(index, {competition: LIBYA, mode: "all"}));
  assert.equal(result.competition, LIBYA); assert.equal(result.coverage.selectedCount, 0);
  assert.equal(result.heat.available, false); assert.equal(result.heat.actions, 0); assert.deepEqual(result.players, []);
  assert.equal(result.shotsFor.available, false); assert.deepEqual(result.sources, []);
  const altered = choose(index, ["194669"], {team: "496"}); altered.matches = structuredClone(altered.matches);
  altered.matches[0].homeId = "1252";
  assert.throws(() => aggregate(data, altered), /identidades/);
  const wrongCount = choose(index, ["194669"]); wrongCount.count = 2;
  assert.throws(() => aggregate(data, wrongCount), /selección/i);
});

test("el mismo club se conserva en copa y torneos continentales sin atribuirles partidos de liga", () => {
  const data = input(), fullIndex = buildSpatialSelectionIndex(data), emptyIndex = buildSpatialSelectionIndex();
  const competitions = ANALYSIS_COMPETITIONS.filter(item => item.kind === "cup" || item.kind === "continental");
  assert.equal(competitions.length, 3);
  for (const info of competitions) {
    assert.equal(getAnalysisCompetition(info.id).project, "india");
    assert.equal(info.dataAvailable, false);
    for (const index of [fullIndex, emptyIndex]) for (const mode of ["single", "selected", "all"]) {
      const selection = selectSpatialMatches(index, {competition: info.id, team: "FC Goa", mode});
      assert.equal(selection.competition, info.id); assert.equal(selection.season, "2026/27");
      assert.equal(selection.teamId, "496"); assert.equal(selection.teamName, "FC Goa");
      assert.deepEqual(selection.matches, []); assert.deepEqual(selection.matchKeys, []);
      assert.equal(selection.count, 0); assert.equal(selection.eligibleCount, 0);
      assert.ok(selection.notices.some(note => /no acredita participación/.test(note)));
      const result = aggregate(data, selection);
      assert.equal(result.competition, info.id); assert.equal(result.teamId, "496");
      assert.equal(result.heat.available, false); assert.deepEqual(result.heat.matchIds, []);
      assert.equal(result.shotsFor.available, false); assert.equal(result.shotsFor.xg, null);
      assert.equal(result.shotsAgainst.available, false); assert.equal(result.shotsAgainst.xg, null);
      assert.deepEqual(result.sources, []); assert.deepEqual(result.players, []);
    }
  }
  const league = aggregate(data, selectSpatialMatches(fullIndex, {team: "496", mode: "all"}));
  assert.equal(league.competition, INDIA); assert.equal(league.heat.actions, 661);
});

test("una competición sin datos incorporados rechaza claves de liga, clubes ajenos y temporadas distintas", () => {
  const index = buildSpatialSelectionIndex(input());
  for (const competition of ["IND_cup_super-cup", "AFC_2_champions-league-two", "AFC_3_challenge-league"]) {
    assert.throws(() => selectSpatialMatches(index, {competition, team: "496", mode: "selected", matchKeys: ["194669"]}), /reutilizar/);
    assert.throws(() => selectSpatialMatches(index, {competition, team: "club-unknown", mode: "all"}), /equipo/);
    assert.throws(() => selectSpatialMatches(index, {competition, season: "2021/22", mode: "all"}), /temporada/);
    const entire = selectSpatialMatches(index, {competition, mode: "all"});
    assert.equal(entire.teamId, null); assert.equal(entire.teamName, null); assert.equal(entire.count, 0);
  }
  assert.throws(() => selectSpatialMatches(index, {competition: LIBYA, team: "496", mode: "all"}), /equipos/);
});

test("cambiar la etiqueta de competición en una selección no convierte sus datos ISL en copa o AFC", () => {
  const data = input(), index = buildSpatialSelectionIndex(data);
  for (const competition of ["IND_cup_super-cup", "AFC_2_champions-league-two", "AFC_3_challenge-league"]) {
    const selection = choose(index, ["194669"], {team: "496"});
    selection.competition = competition;
    assert.throws(() => aggregate(data, selection), /competición no tiene partidos/);
    const empty = selectSpatialMatches(index, {competition, team: "496", mode: "all"});
    empty.teamName = "Punjab FC";
    assert.throws(() => aggregate(data, empty), /identidad/);
  }
});


test("la red de pases es un indicador espacial independiente: sin pases verificables no inventa líneas ni nodos",()=>{
 const data=input(),selection=selectSpatialMatches(buildSpatialSelectionIndex(data),{team:"496",mode:"all"});
 const model=aggregate(data,selection);
 assert.equal(model.passing.available,false);
 assert.deepEqual(model.passing.matchIds,[]);assert.deepEqual(model.passing.links,[]);assert.deepEqual(model.passing.nodes,[]);
 assert.match(model.passing.reason,/pases dirigidos/);
 assert.ok(model.heat.actions>0,"Disponer de un mapa de acciones no autoriza a inventar la red de pases");
 const blank=aggregate(data,selectSpatialMatches(buildSpatialSelectionIndex(data),{mode:"selected",matchKeys:[]}));
 assert.equal(blank.passing.available,false);assert.equal(blank.passing.links.length,0);
});

test("Los intervalos automáticos toman solo los últimos partidos disputados del club, nunca pendientes ni otras competiciones",()=>{
 const index=punjabIndex(),team="Punjab FC";
 const expected=index.matches.filter(row=>row.kind==="played"&&[row.home,row.away].includes(team))
   .sort((a,b)=>b.date.localeCompare(a.date)||b.key.localeCompare(a.key));
 for(const [mode,limit] of [["played",Infinity],["last5",5],["last3",3]]){
  const selection=selectSpatialMatches(index,{team,mode});
  assert.equal(selection.scheduledCount,0);
  assert.deepEqual([...selection.matchKeys].sort(),expected.slice(0,limit).map(row=>row.key).sort());
  assert.equal(selection.count,Math.min(expected.length,limit));
 }
 assert.throws(()=>selectSpatialMatches(index,{team,mode:"last3",matchKeys:[expected[0].key]}));
});
