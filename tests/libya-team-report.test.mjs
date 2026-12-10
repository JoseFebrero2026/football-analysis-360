import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildLibyaTeamReport, validateLibyaTeamReport, readLibyaTeamComparison} from "../fa360/libya-team-report.js";
import {teamMetrics} from "../fa360/libya-league-engine.js";

const source = JSON.parse(readFileSync(new URL("../data/verified/libya-2026-27.json", import.meta.url), "utf8"));
const generatedAt = "2026-12-10T22:00:00Z";
const pair = ["ly-asswehly", "ly-al-madina"];
const build = (teamIds = pair, data = source) => buildLibyaTeamReport({data, teamIds, generatedAt});

test("Libya team report captures the exact real classification and derived metrics", () => {
  const report = build();
  assert.equal(report.teams.length, 2);
  assert.deepEqual(report.teams.map(t => t.id), pair);
  for (const team of report.teams) {
    const row = source.standings.find(s => s.team_id === team.id);
    assert.deepEqual(team.standing, row);
    assert.deepEqual(team.metrics, teamMetrics(row));
  }
  assert.equal(report.teams[0].standing.points, 16);
  assert.equal(report.teams[0].metrics.points_per_match, 16 / 6);
  assert.equal(report.teams[0].metrics.goals_for_per_match, 11 / 6);
  assert.ok(report.warnings.some(w => w.includes("comparten grupo")));
  assert.equal(report.sources.dataUrl, "https://josefebrero2026.github.io/football-analysis-360/data/verified/libya-2026-27.json");
  assert.equal(validateLibyaTeamReport(report), report);
});

test("Libya team report preserves cross-group scope and published points adjustments", () => {
  const away = source.teams.find(t => t.group === "group-2").id;
  const report = build(["ly-al-watan", away]);
  assert.equal(report.teams[0].standing.points_adjustment, -2);
  assert.equal(report.teams[0].standing.points, 5);
  assert.equal(report.teams[0].metrics.points_per_match, 5 / 6);
  assert.ok(report.warnings.some(w => w.includes("grupos distintos")));
  assert.ok(report.warnings.some(w => w.includes("Al Watan (-2)")));
  assert.ok(report.warnings.some(w => w.includes("fecha de consulta")));
});

test("Libya team report preserves zero matches, negative points and null rates", () => {
  const report = build(["ly-shabab-al-ghar", "ly-asswehly"]), team = report.teams[0];
  assert.equal(team.standing.points, -2);
  assert.equal(team.standing.played, 0);
  for (const key of ["points_per_match", "goals_for_per_match", "goals_against_per_match", "win_percentage"]) assert.equal(team.metrics[key], null);
  assert.ok(report.warnings.some(w => w.includes("N/D cuando")));
  assert.ok(report.warnings.some(w => w.includes("cantidades distintas de partidos")));
});

test("Libya team report is immutable and detached from later source and selection mutations", () => {
  const data = structuredClone(source), ids = [...pair], original = JSON.stringify(data);
  const report = build(ids, data);
  assert.equal(JSON.stringify(data), original);
  assert.equal(Object.isFrozen(data), false);
  assert.equal(Object.isFrozen(report.teams[0].standing), true);
  assert.equal(Object.isFrozen(report.warnings), true);
  ids[0] = "ly-shabab-al-ghar";
  data.standings.find(s => s.team_id === pair[0]).points = 999;
  assert.deepEqual(report.teams.map(t => t.id), pair);
  assert.equal(report.teams[0].standing.points, 16);
  assert.throws(() => {report.teams[0].standing.points = 99;}, TypeError);
});

test("Libya team report rejects empty, duplicate, external and excess selections", () => {
  for (const ids of [[], [pair[0]], [pair[0], pair[0]], [pair[0], "FC Goa"], [pair[0], "ly-does-not-exist"], [...pair, "ly-al-watan"]]) assert.throws(() => build(ids));
  const data = structuredClone(source); data.competition.season = "2025/26";
  assert.throws(() => build(pair, data));
});

test("Libya team report rejects invented metrics, missing scope and invalid provenance", () => {
  for (const change of [
    r => {r.teams[0].metrics.points_per_match = 99;},
    r => {r.teams[0].standing.points += 2;},
    r => {r.teams[0].standing.source_url = "javascript:alert(1)";},
    r => {r.teams[0].standing.source_name = "";},
    r => {r.teams[0].standing.team_id = "other";},
    r => {r.teams[0].standing.group = "group-2";},
    r => {r.warnings = [];},
    r => {r.sources.dataUrl = "http://127.0.0.1/data.json";},
    r => {r.sources.comparisonUrl = "https://example.com/";},
  ]) {const report = structuredClone(build()); change(report); assert.throws(() => validateLibyaTeamReport(report));}
});

test("Libya team report rejects invalid dates and reports older than their sources", () => {
  for (const value of ["bad", "2026-12-10", "2026-12-10T12:00:00Z", "2026-02-30T12:00:00Z", "2026-12-10T20:00:00+02:00"]) assert.throws(() => buildLibyaTeamReport({data:source,teamIds:pair,generatedAt:value}));
  assert.equal(buildLibyaTeamReport({data:source,teamIds:pair,generatedAt:"2026-12-10T22:00:00+00:00"}).generatedAt,"2026-12-10T22:00:00+00:00");
  const report = structuredClone(build()); report.teams[0].standing.retrieved_at = "2026-12-11T00:00:00Z";
  assert.throws(() => validateLibyaTeamReport(report));
});

test("Libya comparison links restore exact ordered IDs and preserve a public portable destination", () => {
  const report = build([pair[1], pair[0]]), url = new URL(report.sources.comparisonUrl);
  assert.equal(url.origin, "https://josefebrero2026.github.io");
  assert.equal(url.pathname, "/football-analysis-360/liga-libia.html");
  assert.equal(url.hash, "#comparar");
  const context = readLibyaTeamComparison(url.search, source);
  assert.deepEqual(context, {present:true,valid:true,teamIds:[pair[1],pair[0]],reason:null});
  assert.equal(Object.isFrozen(context.teamIds), true);
});

test("Libya comparison links reject names, unknown IDs, partial selections and ambiguous repetitions", () => {
  const invalid = ["?compareA=ly-asswehly", "?compareB=ly-al-madina", "?compareA=ly-asswehly&compareB=ly-asswehly", "?compareA=Asswehly+SC&compareB=ly-al-madina", "?compareA=FC+Goa&compareB=ly-al-madina", "?compareA=ly-asswehly&compareA=ly-al-watan&compareB=ly-al-madina", "?compareA=ly-asswehly&compareB=ly-al-madina&compareB=ly-al-watan", "?compareA=&compareB="];
  for (const search of invalid) {const context = readLibyaTeamComparison(search, source); assert.equal(context.present,true); assert.equal(context.valid,false); assert.deepEqual(context.teamIds,[]); assert.match(context.reason,/no es válida/);}
  assert.deepEqual(readLibyaTeamComparison("?team=ly-asswehly",source),{present:false,valid:false,teamIds:[],reason:null});
});
