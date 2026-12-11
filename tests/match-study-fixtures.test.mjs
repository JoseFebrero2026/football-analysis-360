import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {STUDY_SCHEDULE_URL, validateStudySchedule, buildStudyFixtureIndex} from "../fa360/match-study-fixtures.js";

const readCatalog = () => JSON.parse(readFileSync(new URL("../data/verified/isl-match-study-catalog.json", import.meta.url), "utf8"));
const TEAMS = [
  ["656", "Bengaluru FC"], ["505", "Chennaiyin FC"], ["1101", "Churchill Brothers SC"],
  ["1102", "East Bengal FC"], ["496", "FC Goa"], ["2354", "Inter Kashi"],
  ["498", "Kerala Blasters FC"], ["1874", "Mohun Bagan Super Giant"], ["506", "Mumbai City FC"],
  ["504", "NorthEast United FC"], ["1499", "Odisha FC"], ["1252", "Punjab FC"], ["3234", "Sporting Club Delhi"]
];
const names = new Map(TEAMS), SOURCE = "https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/IND_1_super-league/results_2627.csv";
const played = (id, date, homeId, awayId, score = [1, 0], extra = {}) => ({
  id, date, home: names.get(homeId), away: names.get(awayId), home_id: homeId, away_id: awayId,
  home_goals: score[0], away_goals: score[1], sourceMatchId: null, source_url: SOURCE, ...extra
});
const goa = extra => played("IND_1_super-league_0d6bfd4f78014970e01a", "2026-11-29", "496", "498", [2, 3], extra);
const mohun = extra => played("IND_1_super-league_6339ef08052e702864a1", "2026-11-05", "1874", "1499", [3, 2], extra);
function results(rows = [goa(), mohun()]) {
  const teams = TEAMS.map(([isl_club_id, team]) => ({isl_club_id, team, played: 0, wins: 0, draws: 0, losses: 0, goals_for: 0, goals_against: 0, points: 0}));
  const byId = new Map(teams.map(team => [team.isl_club_id, team]));
  for (const match of rows) for (const [id, gf, ga] of [[match.home_id, match.home_goals, match.away_goals], [match.away_id, match.away_goals, match.home_goals]]) {
    const team = byId.get(id); team.played++; team.goals_for += gf; team.goals_against += ga;
    if (gf > ga) {team.wins++; team.points += 3;} else if (gf === ga) {team.draws++; team.points++;} else team.losses++;
  }
  return {schema: "fa360.isl-current-results-v1", competition: "IND_1_super-league", season: "2026/27",
    checked_at: "2026-12-11T09:02:49.763Z", latest_result_date: rows.map(row => row.date).sort().at(-1),
    match_count: rows.length, provenance: {provider: "Test only", url: SOURCE}, matches: rows, teams};
}
const pending = (id, date, home = "FC GOA", away = "Punjab FC", extra = {}) => ({
  id, league: "IND_1_super-league", season: "2026/27", date, home, away, time: null, ...extra
});
function schedule(fixtures = [pending("future-1", "2026-12-22")]) {
  return {schema: "fa360.league-v1", competition: "IND_1_super-league", season: "2026/27",
    updated_at: "2026-12-10T20:34:44.850Z", provenance: {provider: "open-matchday", url: "https://github.com/oladeeayo/open-matchday"},
    coverage: {fixtures: fixtures.length}, matches: [], fixtures};
}

test("enlaza las dos identidades reales sin confundir los IDs y conserva las fuentes", () => {
  const catalog = readCatalog(), daily = results(), weekly = schedule(), before = structuredClone({catalog, daily, weekly});
  const index = buildStudyFixtureIndex({catalog, results: daily, schedule: weekly});
  assert.equal(index.matches.length, 3);
  const row = index.matches.find(match => match.key === "194669");
  assert.equal(row.study, catalog.matches.find(match => match.id === "194669"));
  assert.equal(row.studyId, "194669");
  assert.equal(row.fixtureId, daily.matches[0].id);
  assert.equal(row.identityBasis, "exact-match-identity");
  assert.equal(row.sourceUrl, SOURCE); assert.equal(row.checkedAt, daily.checked_at);
  assert.equal(row.origin, "current-results"); assert.equal(row.checkedAtPrecision, "instant");
  assert.deepEqual([row.homeId, row.awayId, row.score], ["496", "498", [2, 3]]);
  assert.equal(index.matches.find(match => match.key === "194658").studyId, "194658");
  assert.equal(index.matches.at(-1).key, "fixture:future-1");
  assert.equal(index.resultsAvailable, true); assert.equal(index.scheduleAvailable, true);
  assert.deepEqual({catalog, daily, weekly}, before);
});

test("no limita a ocho: conserva 48 resultados y 108 pendientes, locales y visitantes", () => {
  // Synthetic navigation coverage only; no generated row is production data.
  const rows = Array.from({length: 48}, (_, i) => played("played-" + i,
    new Date(Date.UTC(2026, 8, i + 1)).toISOString().slice(0, 10), ...(i % 2 ? ["498", "496"] : ["496", "498"])));
  const fixtures = Array.from({length: 108}, (_, i) => pending("pending-" + i,
    new Date(Date.UTC(2026, 11, i + 12)).toISOString().slice(0, 10), ...(i % 2 ? ["Punjab FC", "FC GOA"] : ["FC GOA", "Punjab FC"])));
  const index = buildStudyFixtureIndex({results: results(rows), schedule: schedule(fixtures)});
  assert.equal(index.matches.length, 156);
  assert.equal(index.matches.filter(row => row.kind === "played").length, 48);
  assert.equal(index.matches.filter(row => row.kind === "scheduled").length, 108);
  assert.equal(index.matches.filter(row => row.homeId === "496" || row.awayId === "496").length, 156);
  assert.ok(index.matches.every(row => row.study === null && row.studyId === null));
  assert.equal(index.teams.length, 13); assert.deepEqual(index.teams.map(team => [team.id, team.name]), TEAMS);
});

test("resuelve solo alias explícitos y no transforma un pendiente vencido en resultado", () => {
  const weekly = schedule([
    pending("past-pending", "2026-12-10", "Chennaiyin FC", "Churchill Brothers"),
    pending("goa-away", "2026-12-13", "Inter Kashi FC", "FC GOA")
  ]);
  assert.equal(validateStudySchedule(weekly), weekly);
  const index = buildStudyFixtureIndex({schedule: weekly});
  assert.equal(index.matches[0].kind, "scheduled"); assert.equal(index.matches[0].score, null);
  assert.equal(index.matches[0].away, "Churchill Brothers SC");
  assert.deepEqual([index.matches[1].homeId, index.matches[1].awayId], ["2354", "496"]);
  assert.equal(index.matches[1].home, "Inter Kashi"); assert.equal(index.matches[1].away, "FC Goa");
  assert.equal(index.matches[1].checkedAt, weekly.updated_at);
  assert.equal(index.matches[1].sourceUrl, weekly.provenance.url);
});

test("el diario prevalece sobre un pendiente equivalente aunque sus IDs fuente difieran", () => {
  const catalog = readCatalog(); catalog.matches = [catalog.matches[0]];
  const index = buildStudyFixtureIndex({catalog, results: results([goa()]), schedule: schedule([
    pending("older-fixture-id", "2026-11-29", "FC GOA", "Kerala Blasters FC")
  ])});
  assert.equal(index.matches.length, 1);
  assert.equal(index.matches[0].key, "194669"); assert.equal(index.matches[0].kind, "played");
  assert.equal(index.matches[0].fixtureId, goa().id);
  assert.equal(index.matches[0].origin, "current-results");
});

test("un ID oficial consistente enlaza y conserva el acta de origen", () => {
  const official = {sourceMatchId: "194669", source_url: "https://www.indiansuperleague.com/matchcentre/194669"};
  const index = buildStudyFixtureIndex({catalog: readCatalog(), results: results([goa(official), mohun()])});
  const row = index.matches.find(match => match.key === "194669");
  assert.equal(row.identityBasis, "official-id-and-match-identity");
  assert.equal(row.sourceUrl, official.source_url); assert.equal(row.conflictReason, null);
});

test("un ID declarado con fuente CSV genérica sigue contrastándose con la identidad del estudio", () => {
  const catalog = readCatalog(); catalog.matches = [catalog.matches[0]];
  const valid = buildStudyFixtureIndex({catalog, results: results([goa({sourceMatchId: "194669"})])});
  assert.equal(valid.matches.length, 1);
  assert.equal(valid.matches[0].studyId, "194669");
  assert.equal(valid.matches[0].identityBasis, "official-id-and-match-identity");
  assert.equal(valid.matches[0].sourceUrl, SOURCE); assert.equal(valid.matches[0].conflictReason, null);
  const inconsistent = buildStudyFixtureIndex({catalog, results: results([goa({sourceMatchId: "194669", home_goals: 3})])});
  assert.equal(inconsistent.matches.length, 1); assert.equal(inconsistent.matches[0].study, null);
  assert.match(inconsistent.matches[0].conflictReason, /marcador/);
});

test("el pendiente conserva su fuente específica y usa la general cuando no la incluye", () => {
  const specific = "https://www.indiansuperleague.com/matchcentre/299999";
  const weekly = schedule([
    pending("generic-source", "2026-12-22"),
    pending("specific-source", "2027-01-15", "Punjab FC", "FC GOA", {source_url: specific})
  ]);
  const index = buildStudyFixtureIndex({schedule: weekly});
  assert.equal(index.matches[0].sourceUrl, weekly.provenance.url);
  assert.equal(index.matches[1].sourceUrl, specific);
  assert.equal(index.matches[1].kind, "scheduled"); assert.equal(index.matches[1].study, null);
});

test("marcador o ID contradictorio bloquea el estudio sin reintroducirlo como fallback", () => {
  const catalog = readCatalog(); catalog.matches = [catalog.matches[0]];
  for (const changes of [
    {home_goals: 3},
    {sourceMatchId: "999999", source_url: "https://www.indiansuperleague.com/matchcentre/999999"},
    {sourceMatchId: "194669", source_url: "https://www.indiansuperleague.com/matchcentre/999999"}
  ]) {
    const index = buildStudyFixtureIndex({catalog, results: results([goa(changes)])});
    assert.equal(index.matches.length, 1);
    assert.equal(index.matches[0].key, "fixture:" + goa().id);
    assert.equal(index.matches[0].study, null); assert.equal(index.matches[0].studyId, null);
    assert.equal(index.matches[0].identityBasis, "identity-conflict"); assert.ok(index.matches[0].conflictReason);
    assert.equal(index.matches.some(row => row.key === "194669"), false);
  }
});

test("la inversión de localía no hereda mapas del cruce opuesto ni genera otro fallback", () => {
  const catalog = readCatalog(); catalog.matches = [catalog.matches[0]];
  const reverse = played("reversed", "2026-11-29", "498", "496", [3, 2]);
  const index = buildStudyFixtureIndex({catalog, results: results([reverse])});
  assert.equal(index.matches.length, 1); assert.equal(index.matches[0].study, null);
  assert.deepEqual(index.matches[0].score, [3, 2]); assert.match(index.matches[0].conflictReason, /localía/);
  const exact = buildStudyFixtureIndex({catalog, results: results([goa()]), schedule: schedule([
    pending("stale-reverse", "2026-11-29", "Kerala Blasters FC", "FC GOA")
  ])});
  assert.equal(exact.matches.length, 1); assert.equal(exact.matches[0].studyId, "194669");
  assert.ok(exact.notices.some(notice => /discrepan en la localía/.test(notice)));
});

test("catálogo solo o partido ausente conserva día, origen y alcance documentados", () => {
  const catalog = readCatalog(), only = buildStudyFixtureIndex({catalog});
  assert.equal(only.matches.length, 2); assert.equal(only.resultsAvailable, false); assert.equal(only.scheduleAvailable, false);
  assert.ok(only.matches.every(row => row.origin === "study-catalog" && row.checkedAt === catalog.updatedAt && row.checkedAtPrecision === "day" && row.fixtureId === null));
  assert.ok(only.notices.some(notice => /no representan todos/.test(notice)));
  const partial = buildStudyFixtureIndex({catalog, results: results([goa()])});
  assert.equal(partial.matches.length, 2);
  assert.equal(partial.matches.find(row => row.studyId === "194658").origin, "study-catalog");
  assert.equal(partial.matches.find(row => row.studyId === "194669").origin, "current-results");
});

test("el catálogo resuelve un pendiente del mismo encuentro con su propia evidencia", () => {
  const catalog = readCatalog(); catalog.matches = [catalog.matches[0]];
  const index = buildStudyFixtureIndex({catalog, schedule: schedule([
    pending("pending-known-study", "2026-11-29", "FC GOA", "Kerala Blasters FC")
  ])});
  assert.equal(index.matches.length, 1);
  assert.equal(index.matches[0].key, "194669"); assert.equal(index.matches[0].kind, "played");
  assert.equal(index.matches[0].origin, "study-catalog"); assert.equal(index.matches[0].checkedAt, catalog.updatedAt);
  assert.equal(index.matches[0].fixtureId, "pending-known-study");
});

test("rechaza calendarios ajenos, fechas falsas, identidades ambiguas y recuentos incompatibles", () => {
  for (const mutate of [
    raw => {raw.schema = "other";}, raw => {raw.season = "2025/26";},
    raw => {raw.competition = "ESP_1_la-liga";}, raw => {raw.updated_at = "2026-02-30T12:00:00Z";},
    raw => {raw.provenance.url = "javascript:alert(1)";}, raw => {raw.coverage.fixtures++;},
    raw => {raw.fixtures[0].date = "2027-02-30";}, raw => {raw.fixtures[0].date = "2026-06-30";},
    raw => {raw.fixtures[0].season = "2025/26";}, raw => {raw.fixtures[0].league = "OTHER";},
    raw => {raw.fixtures[0].home = "FC Goaa";}, raw => {raw.fixtures[0].home = "fc goa";},
    raw => {raw.fixtures[0].home_id = "498";}, raw => {raw.fixtures[0].away = "FC GOA";},
    raw => {raw.fixtures[0].id = "../escape";}, raw => {raw.fixtures[0].id = "bad?match=1";},
    raw => {raw.fixtures[0].id = "a".repeat(150);},
    raw => {raw.fixtures.push({...raw.fixtures[0]}); raw.coverage.fixtures++;},
    raw => {raw.fixtures.push({...raw.fixtures[0], id: "another"}); raw.coverage.fixtures++;},
    raw => {raw.fixtures.push({...raw.fixtures[0], id: "reverse", home: "Punjab FC", away: "FC GOA"}); raw.coverage.fixtures++;}
  ]) {
    const raw = schedule(); mutate(raw); assert.throws(() => validateStudySchedule(raw));
  }
  const empty = schedule([]); assert.equal(validateStudySchedule(empty), empty);
  assert.equal(buildStudyFixtureIndex({schedule: empty}).scheduleAvailable, true);
  assert.equal(STUDY_SCHEDULE_URL, "https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/live/leagues/IND_1_super-league.json");
});

test("rechaza resultados ajenos, duplicados y colisiones entre fuentes sin unir encuentros", () => {
  const otherSeason = results(); otherSeason.season = "2025/26";
  assert.throws(() => buildStudyFixtureIndex({results: otherSeason}));
  assert.throws(() => buildStudyFixtureIndex({results: results([goa(), goa({id: "duplicate"})])}));
  assert.throws(() => buildStudyFixtureIndex({results: results([goa(), played("reverse", "2026-11-29", "498", "496", [3, 2])])}));
  assert.throws(() => buildStudyFixtureIndex({results: results([goa()]), schedule: schedule([
    pending(goa().id, "2027-01-15", "FC GOA", "Punjab FC")
  ])}), /mismo ID/);
  const catalog = readCatalog(), duplicate = structuredClone(catalog.matches[0]);
  duplicate.id = "299999"; duplicate.providerMatchId = "m_Duplicate";
  duplicate.sources.grids = "./data/verified/isl-player-action-heatmaps-299999.json";
  catalog.matches.push(duplicate);
  assert.throws(() => buildStudyFixtureIndex({catalog}), /más de un estudio/);
});

test("sin fuentes conserva los trece clubes y no inventa partidos", () => {
  const index = buildStudyFixtureIndex();
  assert.deepEqual(index.matches, []); assert.equal(index.teams.length, 13);
  assert.equal(index.resultsAvailable, false); assert.equal(index.scheduleAvailable, false);
  assert.equal(index.notices.length, 3);
});
