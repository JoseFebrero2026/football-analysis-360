import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {buildPlayerMapReport, validatePlayerMapReport} from "../fa360/isl-player-map-report.js";
import {playerMapTeam} from "../fa360/isl-player-map-catalog.js";

const root = new URL("../", import.meta.url);
const read = path => readFileSync(new URL(path, root));
const catalog = JSON.parse(read("tests/fixtures/isl-player-map-catalog-2026-12-10.json"));
const generatedAt = "2026-12-10T12:00:00.000Z";
function fixture(id = "194663", team = "Bengaluru FC") {
  const copy = structuredClone(catalog), entry = copy.matches.find(match => match.id === id);
  const bytes = read(entry.path), evidence = JSON.parse(bytes);
  assert.equal(createHash("sha256").update(bytes).digest("hex"), entry.sha256);
  const identity = playerMapTeam(entry, team), sourceTeam = evidence.teams.find(item => item.pitchapi_team_id === identity.id);
  return {catalog: copy, evidence, team, playerIds: sourceTeam.players.slice(0, 2).map(player => player.pitchapi_player_id), generatedAt};
}
const entryFor = input => input.catalog.matches.find(entry => entry.id === input.evidence.isl_match_id);
// Test-only cells retain the real contract and reconcile every containing total.
function replaceSelectedCells(input, cells) {
  const entry = entryFor(input), identity = playerMapTeam(entry, input.team);
  const team = input.evidence.teams.find(item => item.pitchapi_team_id === identity.id);
  input.playerIds.forEach((id, index) => {
    const player = team.players.find(item => item.pitchapi_player_id === id);
    player.cells = structuredClone(cells[index]);
    player.actions = player.cells.reduce((sum, cell) => sum + cell[2], 0);
  });
  team.team_actions = team.players.reduce((sum, player) => sum + player.actions, 0);
  entry.teams.find(item => item.id === identity.id).actions = team.team_actions;
  input.evidence.coverage.documented_actions = input.evidence.teams.reduce((sum, item) => sum + item.team_actions, 0);
  entry.coverage.actions = input.evidence.coverage.documented_actions;
  input.catalog.coverage.documentedActions = input.catalog.matches.reduce((sum, item) => sum + item.coverage.actions, 0);
  entry.sha256 = createHash("sha256").update(JSON.stringify(input.evidence)).digest("hex");
  return input;
}

test("Bengaluru report preserves two exact identities and the reviewed match source", () => {
  const input = fixture(), entry = entryFor(input), model = buildPlayerMapReport(input);
  assert.equal(validatePlayerMapReport(model), model);
  assert.equal(model.schema, "fa360.isl.player-map-report-v1");
  assert.equal(model.competition, "IND_1_super-league");
  assert.equal(model.season, "2026/27");
  assert.equal(model.measurement, "documented_on_ball_actions");
  assert.deepEqual(model.match, {id: entry.id, providerMatchId: entry.providerMatchId, date: entry.date,
    home: entry.home, away: entry.away, score: entry.score, teams: entry.teams, coverage: entry.coverage});
  assert.deepEqual(model.team, {id: "t_0J0C1F", islClubId: "656", name: "Bengaluru FC", providerName: "Bengaluru FC", side: "home"});
  assert.deepEqual(model.players.map(player => [player.id, player.name, player.shirtNumber, player.actions, player.minutes]),
    [["p_2sgiVz", "Roshan Singh", 32, 88, null], ["p_1WzTsN", "Sandro Embalo", 6, 77, null]]);
  assert.deepEqual(model.source, {provider: "PitchAPI", path: entry.path, sha256: entry.sha256,
    officialUrl: entry.provenance.sourceUrl, kind: entry.provenance.kind, reviewedOn: entry.provenance.reviewedOn,
    sourceExportedAt: entry.provenance.sourceExportedAt, fetchedAt: null,
    auditPath: entry.provenance.auditPath, catalogUpdatedAt: catalog.updatedAt});
  assert.deepEqual(model.grid, {columns: 16, rows: 12, pitchLength: 105, pitchWidth: 68, orientation: "acting_ltr"});
  assert.equal(model.generatedAt, generatedAt);
  assert.equal(model.commonMaximum, Math.max(1, ...model.players.flatMap(player => player.cells.map(cell => cell[2]))));
  for (const player of model.players) {
    assert.equal(player.zones.counts.reduce((sum, count) => sum + count, 0), player.actions);
    assert.ok(Math.abs(player.zones.percent.reduce((sum, count) => sum + count, 0) - 100) < 1e-10);
    assert.equal(Object.hasOwn(player, "per90"), false);
  }
});

test("Punjab's two away samples remain separate, including the same player's different match actions", () => {
  const inputA = fixture("194672", "Punjab FC"), inputB = fixture("194648", "Punjab FC");
  const id = "p_3xRt7N";
  for (const input of [inputA, inputB]) {
    const players = input.evidence.teams[1].players;
    input.playerIds = [id, players.find(player => player.pitchapi_player_id !== id).pitchapi_player_id];
  }
  const first = buildPlayerMapReport(inputA), second = buildPlayerMapReport(inputB);
  assert.equal(first.team.id, second.team.id);
  assert.equal(first.team.side, "away");
  assert.equal(second.team.side, "away");
  assert.deepEqual(first.players.map(player => player.id), inputA.playerIds);
  assert.equal(first.players[0].actions, 59);
  assert.equal(second.players[0].actions, 90);
  assert.deepEqual([first.match.id, first.match.date, second.match.id, second.match.date], ["194672", "2026-11-30", "194648", "2026-10-25"]);
  assert.notEqual(first.source.path, second.source.path);
  assert.notEqual(first.source.sha256, second.source.sha256);
  assert.deepEqual(first.players[0].cells, inputA.evidence.teams[1].players.find(player => player.pitchapi_player_id === id).cells);
  assert.deepEqual(second.players[0].cells, inputB.evidence.teams[1].players.find(player => player.pitchapi_player_id === id).cells);
});

test("source timestamps and documented SC Delhi alias are preserved without name joins or mirroring", () => {
  const old = fixture("194658", "Odisha FC"), model = buildPlayerMapReport(old);
  assert.equal(model.source.fetchedAt, "2026-11-30T23:37:35.153+00:00");
  assert.equal(model.source.sourceExportedAt, "2026-12-06T12:33:09.464Z");
  const delhi = fixture("194660", "SC Delhi"), selected = buildPlayerMapReport(delhi);
  assert.equal(selected.team.name, "Sporting Club Delhi");
  assert.equal(selected.team.providerName, "SC Delhi");
  assert.equal(selected.team.id, "t_2YlYYn");
  assert.equal(selected.team.side, "away");
  assert.deepEqual(selected.players[0].cells, delhi.evidence.teams[1].players[0].cells);
  const changed = fixture("194660", "SC Delhi");
  changed.evidence.teams[1].pitchapi_team_id = "t_other";
  entryFor(changed).teams[1].id = "t_other";
  assert.throws(() => buildPlayerMapReport(changed));
});

test("transverse boundary rows use each player's actions and one common cell scale", () => {
  const input = replaceSelectedCells(fixture(), [
    [[0, 0, 2], [5, 3, 3], [7, 4, 7], [9, 7, 5], [2, 8, 1], [15, 11, 2]],
    [[15, 0, 4], [0, 11, 4]]
  ]);
  const model = buildPlayerMapReport(input);
  assert.deepEqual(model.players.map(player => player.actions), [20, 8]);
  assert.deepEqual(model.players.map(player => player.zones), [
    {counts: [5, 12, 3], percent: [25, 60, 15]}, {counts: [4, 0, 4], percent: [50, 0, 50]}
  ]);
  assert.equal(model.commonMaximum, 7);
});

test("zero observed actions remain zero while percentages and playing minutes remain unavailable", () => {
  const input = replaceSelectedCells(fixture(), [[], [[0, 0, 0]]]);
  const model = buildPlayerMapReport(input);
  assert.equal(model.commonMaximum, 1);
  for (const player of model.players) {
    assert.equal(player.actions, 0);
    assert.equal(player.minutes, null);
    assert.deepEqual(player.zones, {counts: [0, 0, 0], percent: [null, null, null]});
  }
  for (const value of [0, NaN, Infinity]) {
    const altered = structuredClone(model); altered.players[0].zones.percent[0] = value;
    assert.throws(() => validatePlayerMapReport(altered));
  }
});

test("snapshot construction neither mutates nor freezes inputs and later mutations cannot change the report", () => {
  const input = fixture(), original = structuredClone(input), model = buildPlayerMapReport(input);
  assert.deepEqual(input, original);
  assert.equal(Object.isFrozen(input.evidence), false);
  assert.equal(Object.isFrozen(input.catalog), false);
  const before = JSON.stringify(model);
  input.evidence.teams[0].players[0].cells[0][2] = 9999;
  input.evidence.teams[0].players[0].name = "Changed after capture";
  entryFor(input).score[0] = 99;
  entryFor(input).teams[0].name = "Changed catalog";
  input.playerIds.reverse();
  assert.equal(JSON.stringify(model), before);
  for (const value of [model, model.match, model.match.score, model.match.teams, model.match.teams[0], model.source,
    model.players, model.players[0], model.players[0].cells, model.players[0].cells[0], model.players[0].zones.percent]) assert.equal(Object.isFrozen(value), true);
  assert.throws(() => {model.players[0].cells[0][2]++;}, TypeError);
  assert.equal(validatePlayerMapReport(JSON.parse(before)).match.id, "194663");
});

test("two distinct provider IDs are mandatory and must belong to the explicitly selected club", () => {
  const base = fixture(), ids = base.playerIds;
  for (const playerIds of [[], [ids[0]], [...ids, "p_other"], [ids[0], ids[0]], [ids[0], 123], [ids[0], "Roshan Singh"], [ids[0], "p_missing"], [ids[0], base.evidence.teams[1].players[0].pitchapi_player_id]]) {
    assert.throws(() => buildPlayerMapReport({...base, playerIds}));
  }
  for (const team of [undefined, null, "", "FC Goa", "Mumbai City FC", "bengaluru fc", "Bengaluru"]) assert.throws(() => buildPlayerMapReport({...base, team}));
  const sameName = fixture(); sameName.evidence.teams[0].players[1].name = sameName.evidence.teams[0].players[0].name;
  const model = buildPlayerMapReport(sameName);
  assert.equal(model.players[0].name, model.players[1].name);
  assert.notEqual(model.players[0].id, model.players[1].id);
});

test("foreign matches, scopes, source metadata and unmatched cell totals are rejected", () => {
  const mutations = [
    input => {input.evidence.isl_match_id = "999999";},
    input => {input.evidence.isl_match_id = "194648";},
    input => {input.evidence.pitchapi_match_id = "m_wrong";},
    input => {input.evidence.match_date = "2026-11-21";},
    input => {input.catalog.competition = "LIB_1_premier-league";},
    input => {input.catalog.season = "2025/26";},
    input => {input.evidence.source.provider = "Other";},
    input => {input.evidence.source.source_exported_at = "2026-12-08T15:18:23.417Z";},
    input => {entryFor(input).provenance.kind = "unreviewed";},
    input => {entryFor(input).provenance.sourceUrl += "?match=wrong";},
    input => {entryFor(input).path = "https://example.com/data.json";},
    input => {entryFor(input).sha256 = "not-a-sha256";},
    input => {input.evidence.teams[0].players[0].cells[0][2]++;},
    input => {input.evidence.teams[0].players[0].cells[0][1] = 12;},
    input => {input.evidence.teams[0].players[0].actions++;},
    input => {input.evidence.teams[0].team_actions++;}
  ];
  for (const mutate of mutations) {const input = fixture(); mutate(input); assert.throws(() => buildPlayerMapReport(input));}
});

test("report validation rejects conflicting identities, invented rates, altered scales and percentages", () => {
  const model = buildPlayerMapReport(fixture());
  const mutations = [
    value => {value.team.islClubId = "496";}, value => {value.team.id = "t_wrong";},
    value => {value.team.name = "Mumbai City FC";}, value => {value.team.side = "away";},
    value => {value.match.id = "194648";}, value => {value.source.provider = "ISL";},
    value => {value.source.path = "./private/data.json";}, value => {value.source.sha256 = "0";},
    value => {value.source.reviewedOn = "2026-02-30";}, value => {value.grid.orientation = "home_ltr";},
    value => {value.players[1].id = value.players[0].id;}, value => {value.players[0].minutes = 90;},
    value => {value.players[0].per90 = 88;}, value => {value.ranking = [1, 2];},
    value => {value.players[0].actions++;}, value => {value.players[0].cells[0][2]++;},
    value => {value.players[0].cells.push([...value.players[0].cells[0]]);},
    value => {value.players[0].zones.counts[0]++;}, value => {value.players[0].zones.percent[0]++;},
    value => {value.commonMaximum++;}
  ];
  for (const mutate of mutations) {const value = structuredClone(model); mutate(value); assert.throws(() => validatePlayerMapReport(value));}
});

test("generated timestamps must be real UTC instants at or after the reviewed catalog", () => {
  const input = fixture();
  for (const date of [null, "", "2026-12-10", "2026-02-30T12:00:00.000Z", "2026-12-10T25:00:00.000Z", "2026-12-10T12:00:00+02:00", "2026-12-09T23:59:59.999Z"]) assert.throws(() => buildPlayerMapReport({...input, generatedAt: date}));
  assert.equal(buildPlayerMapReport({...input, generatedAt: "2026-12-10T12:00:00+00:00"}).generatedAt, "2026-12-10T12:00:00+00:00");
});
