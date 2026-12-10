import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildPlayerCoverage} from "../fa360/libya-league-engine.js";

const snapshot = JSON.parse(readFileSync(new URL("../data/verified/libya-2026-27.json", import.meta.url), "utf8"));
const copy = () => structuredClone(snapshot);

test("Libia: la cobertura distingue clubes, muestras y el jugador sin club", () => {
  const result = buildPlayerCoverage(snapshot);
  assert.deepEqual(result.totals, {teams:28, teams_with_roster:20, teams_with_stats:12,
    roster_records:356, stat_records:25, stats_without_team:1, rosters_without_team:0, published_minutes:23, reconciled_minutes:0});
  assert.equal(result.teams.filter(row => row.stat_records === 0).length, 16);
  assert.equal(result.teams.filter(row => row.roster_records === 0).length, 8);
  assert.equal(result.teams.reduce((total,row) => total + row.stat_records,0),24);
  assert.ok(result.teams.every(row => ["partial","no_records"].includes(row.roster_status)));
  assert.ok(!("unique_players" in result.totals));
});

test("Libia: una coincidencia de nombre entre fuentes no suma ni fusiona personas", () => {
  const input = copy(), roster = input.roster_players[0];
  input.player_stats = [{...input.player_stats[0], id:"ly-stat-separate-identity", name:roster.name, team_id:roster.team_id}];
  input.roster_players = [roster];
  const result = buildPlayerCoverage(input), team = result.teams.find(row => row.team_id === roster.team_id);
  assert.equal(team.stat_records,1);
  assert.equal(team.roster_records,1);
  assert.equal(team.roster_status,"partial");
  assert.equal(result.totals.stat_records,1);
  assert.equal(result.totals.roster_records,1);
});

test("Libia: los minutos cero publicados cuentan como dato, los ausentes no", () => {
  const input = copy(), original = input.player_stats[0];
  input.player_stats = [
    {...original,id:"ly-stat-zero",appearances:0,minutes:0,goals:0,assists:0,minutes_status:"reconciled",rates_allowed:false},
    {...original,id:"ly-stat-missing",minutes:null,minutes_status:"unavailable",rates_allowed:false}
  ];
  const result = buildPlayerCoverage(input);
  assert.equal(result.totals.published_minutes,1);
  assert.equal(result.totals.reconciled_minutes,1);
});

test("Libia: una ficha de plantilla sin club permanece fuera de las sumas por equipo", () => {
  const input = copy();
  input.roster_players.push({...input.roster_players[0],id:"ly-roster-unassigned",team_id:null});
  const result = buildPlayerCoverage(input);
  assert.equal(result.totals.roster_records,357);
  assert.equal(result.totals.rosters_without_team,1);
  assert.equal(result.teams.reduce((total,row) => total + row.roster_records,0),356);
  assert.equal(result.totals.teams_with_roster,20);
});

test("Libia: la cobertura se recalcula a partir de filas, no de metadatos declarados", () => {
  const input = copy();
  input.coverage.players_in_stat_rankings = 600;
  input.coverage.teams_with_roster_records = 28;
  for (const row of input.roster_coverage) {row.roster_count = 600; row.status = "complete";}
  const result = buildPlayerCoverage(input);
  assert.equal(result.totals.stat_records,25);
  assert.equal(result.totals.teams_with_roster,20);
  assert.ok(result.teams.every(row => row.roster_status !== "complete"));
});

test("Libia: no modifica el archivo ni acepta datos ajenos a la temporada", () => {
  const input = copy(), before = JSON.stringify(input);
  buildPlayerCoverage(input);
  assert.equal(JSON.stringify(input), before);
  input.player_stats[0].season = "2025/26";
  assert.throws(() => buildPlayerCoverage(input), /temporada incompatible/);
});
