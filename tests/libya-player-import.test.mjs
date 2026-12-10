import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, readFile, writeFile, readdir, rm, symlink, link} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {fileURLToPath} from "node:url";
import {spawnSync} from "node:child_process";
import {importLibyaPlayerBatch} from "../pipeline/import-libya-player-batch.mjs";
import {COMPETITION_ID, SEASON, validateLeagueData, playerRate} from "../fa360/libya-league-engine.js";

// Every player and club in these builders is synthetic. No fixture is written to
// production data, and the 560-player capacity test exists only in memory.
function snapshot() {
  const source = {competition_id:COMPETITION_ID, season:SEASON, source_name:"Synthetic fixture", source_url:"https://fixture.example/league", retrieved_at:"2026-12-09"};
  const teams = Array.from({length:28}, (_, i) => ({...source, id:`synthetic-team-${i + 1}`, name:`Synthetic club ${i + 1}`, group:i < 14 ? "group-1" : "group-2"}));
  return {schema:"fa360.libya-project-v1", retrieved_date:"2026-12-09", competition:{id:COMPETITION_ID, season:SEASON, team_count:28, groups:[{id:"group-1", team_count:14}, {id:"group-2", team_count:14}]}, teams,
    standings:teams.map((team, i) => ({...source, team_id:team.id, group:team.group, rank:i % 14 + 1, played:0, won:0, drawn:0, lost:0, goals_for:0, goals_against:0, goal_difference:0, points:0, points_adjustment:0})),
    player_stats:[], roster_players:[], matches:[], sources:[], video_resources:[], conflicts:[], coverage:{players_in_stat_rankings:0}};
}
function player(i = 1, overrides = {}) {
  return {provider_player_id:`synthetic-${i}`, name:`Synthetic player ${i}`, team_id:`synthetic-team-${(i - 1) % 28 + 1}`, appearances:5, starts:3, minutes:299, goals:2, assists:null, ...overrides};
}
function batch(overrides = {}) {
  return {schema:"fa360.libya-player-batch-v1", record_type:"statistics", competition_id:COMPETITION_ID, season:SEASON, source_name:"Synthetic authorized source", source_url:"https://synthetic.example/exports/players.json", retrieved_at:"2026-12-10T12:30:00Z",
    reuse_authorization:{kind:"club-supplied", reference:"SYNTHETIC TEST ONLY: supplied-file-001"}, players:[player()], ...overrides};
}
function rosterPlayer(i = 1, overrides = {}) {
  return player(i, {appearances:null, starts:null, minutes:null, goals:null, assists:null, ...overrides});
}

test("imports declared raw quantities and provenance without enabling /90 or changing inputs", () => {
  const original = snapshot(), input = batch({players:[player(1, {minutes:299, appearances:5, starts:3, goals:0, assists:" "}), player(2, {team_id:null, minutes:"", starts:null})]});
  const initialSnapshot = structuredClone(original), initialBatch = structuredClone(input);
  const {candidate, report} = importLibyaPlayerBatch(original, input), [a,b] = candidate.player_stats;
  assert.deepEqual(original, initialSnapshot); assert.deepEqual(input, initialBatch);
  assert.equal(validateLeagueData(candidate), candidate);
  assert.equal(a.goals, 0); assert.equal(a.assists, null); assert.equal(a.minutes, 299);
  assert.equal(a.source_name, input.source_name); assert.equal(a.source_url, input.source_url); assert.equal(a.retrieved_at, input.retrieved_at);
  assert.deepEqual(a.reuse_authorization, input.reuse_authorization);
  assert.equal(a.minutes_status, "published-unreconciled"); assert.equal(a.rates_allowed, false);
  assert.equal(a.goals_per90, null); assert.equal(a.assists_per90, null); assert.equal(playerRate(a), null);
  assert.equal(b.minutes_status, "unavailable"); assert.equal(b.minutes, null); assert.equal(b.team_id, null);
  assert.equal(candidate.retrieved_date, original.retrieved_date);
  assert.equal(candidate.coverage.players_in_stat_rankings, 0);
  assert.equal(candidate.coverage.players_with_minutes, 1);
  assert.equal(candidate.sources.length, 1); assert.equal(candidate.player_imports.length, 1);
  assert.equal(report.counts.added_records, 2); assert.equal(report.counts.identical_records, 0);
  assert.equal(report.data_review.missing_quantities.assists, 2); assert.deepEqual(report.data_review.without_team, [b.id]);
  assert.match(report.warnings.join(" "), /no certifica automáticamente/);
});

test("roster records contain no statistical quantities or implicit zeroes", () => {
  const {candidate, report} = importLibyaPlayerBatch(snapshot(), batch({record_type:"roster", players:[{provider_player_id:"roster-1", name:"Synthetic roster player", team_id:"synthetic-team-1"}]}));
  assert.equal(candidate.player_stats.length, 0); assert.equal(candidate.roster_players.length, 1);
  for (const key of ["appearances", "starts", "minutes", "goals", "assists"]) assert.equal(candidate.roster_players[0][key], null);
  assert.equal(candidate.roster_players[0].minutes_status, "unavailable");
  assert.equal(report.counts.after.roster, 1);
  assert.throws(() => importLibyaPlayerBatch(snapshot(), batch({record_type:"roster", players:[rosterPlayer(1, {goals:0})]})), /roster.*null/);
  assert.throws(() => importLibyaPlayerBatch(snapshot(), batch({players:[rosterPlayer()]})), /al menos una cantidad/);
});

test("stable IDs use source namespace and record type, never names", () => {
  const a = importLibyaPlayerBatch(snapshot(), batch()).candidate;
  const b = importLibyaPlayerBatch(a, batch({source_name:"Another synthetic provider", source_url:"https://another.example/players"}));
  assert.equal(b.candidate.player_stats.length, 2);
  assert.notEqual(b.candidate.player_stats[0].id, b.candidate.player_stats[1].id);
  assert.equal(b.report.identity_review.length, 1);
  const c = importLibyaPlayerBatch(a, batch({record_type:"roster", players:[rosterPlayer()]}));
  assert.notEqual(c.candidate.player_stats[0].id, c.candidate.roster_players[0].id);
  assert.equal(c.report.identity_review.length, 1);
  assert.match(c.candidate.roster_players[0].id, /^ly-import-roster-[0-9a-f]{24}$/);
  const renamed = importLibyaPlayerBatch(snapshot(), batch({players:[player(1, {name:"A different supplied name"})]}));
  assert.equal(a.player_stats[0].id, renamed.candidate.player_stats[0].id);
});

test("identical repetition is idempotent, including repeats inside one batch", () => {
  const input = batch({players:[player(), player()]}), first = importLibyaPlayerBatch(snapshot(), input);
  assert.equal(first.report.counts.added_records, 1); assert.equal(first.report.counts.identical_records, 1);
  const repeated = importLibyaPlayerBatch(first.candidate, input);
  assert.deepEqual(repeated.candidate, first.candidate);
  assert.equal(repeated.report.counts.added_records, 0); assert.equal(repeated.report.counts.identical_records, 2);
});

test("a contradiction late in the batch rejects everything without mutation", () => {
  const original = importLibyaPlayerBatch(snapshot(), batch()).candidate, saved = structuredClone(original);
  assert.throws(() => importLibyaPlayerBatch(original, batch({players:[player(2), player(1, {goals:3})]})), /datos contradictorios/);
  assert.deepEqual(original, saved);
  for (const override of [{name:"Changed name"}, {team_id:"synthetic-team-2"}, {minutes:300}]) assert.throws(() => importLibyaPlayerBatch(original, batch({players:[player(1, override)]})), /datos contradictorios/);
  assert.throws(() => importLibyaPlayerBatch(original, batch({retrieved_at:"2026-12-11"})), /datos contradictorios/);
});

test("profile-only identity is stable and different IDs sharing a name are review warnings", () => {
  const raw = player(1, {provider_player_id:null, profile_url:"https://synthetic.example/athlete/one/"});
  const first = importLibyaPlayerBatch(snapshot(), batch({players:[raw]}));
  const again = importLibyaPlayerBatch(first.candidate, batch({players:[{...raw, profile_url:"https://synthetic.example/athlete/one"}]}));
  assert.equal(again.report.counts.identical_records, 1);
  const other = importLibyaPlayerBatch(first.candidate, batch({players:[{...raw, profile_url:"https://synthetic.example/athlete/two"}]}));
  assert.equal(other.candidate.player_stats.length, 2);
  assert.equal(other.report.identity_review[0].record_ids.length, 2);
});

test("legacy exact provider/profile IDs are recognized without name joins", () => {
  const input = batch({source_name:"GioScore", source_url:"https://gioscore.com/football/tournament/libya/premier-league/851", players:[player(1, {provider_player_id:"123", profile_url:"https://gioscore.com/football/player/synthetic-player/123"})]});
  const original = importLibyaPlayerBatch(snapshot(), input).candidate;
  original.player_stats[0].id = "legacy-local-id";
  delete original.player_stats[0].provider_player_id;
  assert.equal(importLibyaPlayerBatch(original, input).report.counts.identical_records, 1);
  assert.equal(importLibyaPlayerBatch(original, {...input, source_name:"GioScore Premier League"}).report.counts.identical_records, 1);
  assert.throws(() => importLibyaPlayerBatch(original, {...input, players:[{...input.players[0], goals:10}]}), /contradictorios/);
  assert.throws(() => importLibyaPlayerBatch(snapshot(), {...input, players:[{...input.players[0], provider_player_id:"456"}]}), /contradice el ID/);
});

test("identity aliases pointing at two records and local ID collisions are rejected", () => {
  const original = importLibyaPlayerBatch(snapshot(), batch({players:[player(1, {profile_url:"https://synthetic.example/player/one"}), player(2, {profile_url:"https://synthetic.example/player/two"})]})).candidate;
  assert.throws(() => importLibyaPlayerBatch(original, batch({players:[player(1, {profile_url:"https://synthetic.example/player/two"})]})), /identidad.*contradictoria/);
  const collision = snapshot(), generated = importLibyaPlayerBatch(collision, batch()).candidate.player_stats[0];
  collision.player_stats.push({...generated, provider_player_id:"unrelated-identity"});
  assert.throws(() => importLibyaPlayerBatch(collision, batch()), /colisión de ID local/);
});

test("batch scope, authorization, real ISO dates and safe source URLs are mandatory", () => {
  const invalid = [
    {schema:"other"}, {record_type:"unknown"}, {competition_id:"ISL"}, {season:"2025/26"},
    {source_name:""}, {source_url:"http://synthetic.example/data"}, {source_url:"https://user:password@synthetic.example/data"},
    {retrieved_at:"2026-02-31"}, {retrieved_at:"2026-02-29T12:00:00Z"}, {retrieved_at:"2026-12-10T24:00:00Z"}, {retrieved_at:"2026-12-10T12:30:00+01:00"},
    {reuse_authorization:null}, {reuse_authorization:{kind:"public-web", reference:"found online"}}, {reuse_authorization:{kind:"open-license", reference:" "}}, {surprise:true}
  ];
  for (const change of invalid) assert.throws(() => importLibyaPlayerBatch(snapshot(), batch(change)), undefined, JSON.stringify(change));
  assert.equal(importLibyaPlayerBatch(snapshot(), batch({retrieved_at:"2024-02-29T12:00:00.123Z"})).report.counts.added_records, 1);
  for (const kind of ["club-supplied", "league-supplied", "provider-licensed", "open-license"]) assert.equal(importLibyaPlayerBatch(snapshot(), batch({reuse_authorization:{kind, reference:"SYNTHETIC reference"}})).report.reuse_authorization.kind, kind);
});

test("invalid quantities, clubs, scopes, privileged flags or absent stable identity reject a row", () => {
  const invalid = [
    {appearances:-1}, {appearances:1.5}, {appearances:"5"}, {minutes:NaN}, {goals:Infinity}, {minutes:2 ** 53}, {starts:6},
    {appearances:0, starts:0, minutes:0, goals:1}, {appearances:0, starts:0, minutes:1, goals:0},
    {team_id:"outside-team"}, {team_id:""}, {team_id:undefined}, {competition_id:"ISL"}, {season:"2025/26"}, {id:"local-id"}, {rates_allowed:true}, {minutes_status:"reconciled"},
    {provider_player_id:null}, {provider_player_id:123}, {provider_player_id:"../../unsafe"}, {profile_url:"https://synthetic.example/player"},
    {profile_url:"https://synthetic.example/players/search"}, {profile_url:"https://synthetic.example/player/one?season=2026"}, {profile_url:"javascript:alert(1)"},
    {profile_url:"https://user@synthetic.example/player/one"}, {name:" "}
  ];
  for (const change of invalid) assert.throws(() => importLibyaPlayerBatch(snapshot(), batch({players:[player(1, change)]})), undefined, JSON.stringify(change));
  const withoutTeam = player(); delete withoutTeam.team_id;
  assert.throws(() => importLibyaPlayerBatch(snapshot(), batch({players:[withoutTeam]})), /team_id debe ser explícito/);
  const partial = importLibyaPlayerBatch(snapshot(), batch({players:[player(1, {appearances:null, starts:2})]}));
  assert.equal(partial.candidate.player_stats[0].starts, 2);
  assert.equal(partial.report.data_review.starts_without_appearances.length, 1);
});

test("560 synthetic records across 28 synthetic clubs pass in memory without a 25-player cap", () => {
  const original = snapshot(), input = batch({players:Array.from({length:560}, (_, i) => player(i + 1))});
  const {candidate, report} = importLibyaPlayerBatch(original, input);
  assert.equal(candidate.player_stats.length, 560);
  assert.equal(new Set(candidate.player_stats.map(row => row.id)).size, 560);
  assert.equal(new Set(candidate.player_stats.map(row => row.team_id)).size, 28);
  assert.equal(report.counts.added_records, 560);
  assert.equal(candidate.coverage.players_in_stat_rankings, 0);
  assert.ok(candidate.player_stats.every(row => row.rates_allowed === false && row.goals_per90 === null));
  assert.equal(original.player_stats.length, 0);
  assert.throws(() => importLibyaPlayerBatch(original, batch({players:[]})), /entre 1 y 1000/);
  assert.throws(() => importLibyaPlayerBatch(original, batch({players:Array.from({length:1001}, (_, i) => player(i + 1))})), /entre 1 y 1000/);
});

test("the actual snapshot remains unchanged and new records are not relabelled as rankings", async () => {
  const real = JSON.parse(await readFile(new URL("../data/verified/libya-2026-27.json", import.meta.url), "utf8"));
  const copy = structuredClone(real), input = batch({players:[player(1, {team_id:real.teams[0].id})]});
  const {candidate, report} = importLibyaPlayerBatch(real, input);
  assert.equal(candidate.player_stats.length, real.player_stats.length + 1);
  assert.equal(candidate.coverage.players_in_stat_rankings, real.player_stats.filter(row => row.ranking_memberships?.length).length);
  assert.equal(candidate.retrieved_date, real.retrieved_date);
  assert.equal(report.counts.before.roster, real.roster_players.length);
  assert.deepEqual(real, copy);
});

const script = fileURLToPath(new URL("../pipeline/import-libya-player-batch.mjs", import.meta.url));
async function cliFixture(t, input = batch()) {
  const directory = await mkdtemp(join(tmpdir(), "fa360-libya-import-"));
  t.after(() => rm(directory, {recursive:true, force:true}));
  const paths = {snapshot:join(directory, "snapshot.json"), batch:join(directory, "batch.json"), output:join(directory, "candidate.json"), report:join(directory, "report.json")};
  await writeFile(paths.snapshot, JSON.stringify(snapshot())); await writeFile(paths.batch, JSON.stringify(input));
  const run = (overrides = {}, extra = []) => spawnSync(process.execPath, [script, ...Object.entries({...paths, ...overrides}).flatMap(([key, value]) => [`--${key}`, value]), ...extra], {encoding:"utf8"});
  return {directory, paths, run};
}

test("CLI creates a candidate and report without modifying either input", async t => {
  const {paths, run} = await cliFixture(t), before = await Promise.all([readFile(paths.snapshot), readFile(paths.batch)]);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(await readFile(paths.output, "utf8")).player_stats.length, 1);
  assert.equal(JSON.parse(await readFile(paths.report, "utf8")).counts.added_records, 1);
  assert.deepEqual(await Promise.all([readFile(paths.snapshot), readFile(paths.batch)]), before);
});

test("CLI writes nothing for an invalid or malformed batch", async t => {
  const {directory, paths, run} = await cliFixture(t, batch({players:[player(), player(2, {goals:-1})]}));
  const before = (await readdir(directory)).sort();
  assert.equal(run().status, 1); assert.deepEqual((await readdir(directory)).sort(), before);
  await writeFile(paths.batch, "{broken JSON");
  assert.equal(run().status, 1); assert.deepEqual((await readdir(directory)).sort(), before);
});

test("CLI rejects destination aliases, existing files and malformed arguments without overwriting", async t => {
  const {directory, paths, run} = await cliFixture(t), before = await readFile(paths.snapshot);
  assert.equal(run({output:paths.snapshot}).status, 1);
  assert.equal(run({report:paths.output}).status, 1);
  assert.equal(run({}, ["--output", paths.output]).status, 1);
  assert.equal(run({}, ["--publish", "yes"]).status, 1);
  await symlink(paths.snapshot, paths.output);
  assert.equal(run().status, 1); await rm(paths.output);
  await link(paths.snapshot, paths.output);
  assert.equal(run().status, 1); await rm(paths.output);
  await writeFile(paths.report, "existing report");
  assert.equal(run().status, 1);
  assert.equal(await readFile(paths.report, "utf8"), "existing report");
  assert.deepEqual(await readFile(paths.snapshot), before);
  assert.deepEqual((await readdir(directory)).sort(), ["batch.json", "report.json", "snapshot.json"]);
});
