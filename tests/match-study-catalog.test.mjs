import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {validateMatchStudyCatalog, validateStudySourcePaths, readStudyMatchSelection} from "../fa360/match-study-catalog.js";
import {buildISLStudyCatalog, run, SPATIAL_PATH, CATALOG_PATH} from "../pipeline/build-isl-study-catalog.mjs";

const read = name => JSON.parse(readFileSync(new URL("../data/verified/" + name, import.meta.url), "utf8"));
const spatial = read("isl-current-spatial-evidence-2026-12-07.json");
const gridSources = ["194658", "194669"].map(id => ({fileName: "isl-player-action-heatmaps-" + id + ".json",
  document: read("isl-player-action-heatmaps-" + id + ".json")}));
const fixture = () => ({spatial: structuredClone(spatial), gridSources: structuredClone(gridSources)});
const build = () => buildISLStudyCatalog(fixture());

function addSyntheticThird(source) {
  // Test-only evidence: reuse a coherent fixture while changing both identities.
  // No synthetic entry is added to the published source or catalog.
  const third = structuredClone(source.spatial.matches.find(match => match.isl_match_id === "194669"));
  third.id = "m_TestThird"; third.isl_match_id = "299999";
  third.source_url = "https://www.indiansuperleague.com/matchcentre/299999";
  for (const shot of third.shots) shot.match_id = third.id;
  source.spatial.matches.push(third);
  const grid = structuredClone(source.gridSources.find(item => item.document.isl_match_id === "194669").document);
  grid.isl_match_id = third.isl_match_id; grid.pitchapi_match_id = third.id;
  grid.official_match_url = third.source_url;
  source.gridSources.push({fileName: "isl-player-action-heatmaps-299999.json", document: grid});
  return source;
}

test("catálogo real: las dos muestras conservan fechas, identidad, cobertura y límites distintos", () => {
  const result = build();
  assert.equal(validateMatchStudyCatalog(result), result);
  assert.equal(result.defaultMatchId, "194669");
  assert.equal(result.updatedAt, "2026-12-07");
  assert.deepEqual(result.unavailableMatches, []);
  assert.deepEqual(result.matches.map(match => [match.id, match.providerMatchId, match.date, match.home, match.away, match.score]), [
    ["194669", "m_2FQjQr", "2026-11-29", "FC Goa", "Kerala Blasters FC", [2, 3]],
    ["194658", "m_2yiD4P", "2026-11-05", "Mohun Bagan Super Giant", "Odisha FC", [3, 2]]
  ]);
  assert.deepEqual(result.matches.map(match => match.coverage), [
    {shots: 30, totalPlayers: 30, documentedActions: 1208, linkedShots: 30, unlinkedShots: 0},
    {shots: 45, totalPlayers: 30, documentedActions: 1382, linkedShots: 42, unlinkedShots: 3}
  ]);
  assert.equal(result.matches[0].capabilities.periods.available, true);
  assert.equal(result.matches[1].capabilities.periods.available, false);
  assert.equal(result.matches[1].capabilities.scoreContext.available, false);
  assert.equal(result.matches[1].capabilities.playerLinks.available, false);
  assert.match(result.matches[1].capabilities.periods.reason, /45 remates/);
  assert.match(result.scope, /No representa todos los partidos/);
});

test("generación determinista e inmutable: el orden de descubrimiento no cambia el catálogo", () => {
  const input = fixture(), before = structuredClone(input), first = buildISLStudyCatalog(input);
  assert.deepEqual(input, before);
  input.gridSources.reverse(); input.spatial.matches.reverse();
  assert.deepEqual(buildISLStudyCatalog(input), first);
  assert.deepEqual(validateMatchStudyCatalog(first), first);
});

test("un tercer partido compatible aparece sin añadir una rama de código ni una lista manual", () => {
  const result = buildISLStudyCatalog(addSyntheticThird(fixture()));
  assert.equal(result.matches.length, 3);
  const third = result.matches.find(match => match.id === "299999");
  assert.equal(third.providerMatchId, "m_TestThird");
  assert.equal(third.sources.grids, "./data/verified/isl-player-action-heatmaps-299999.json");
  assert.equal(third.coverage.shots, 30);
  assert.deepEqual(readStudyMatchSelection("?match=299999", result), {matchId: "299999", notice: null});
});

test("la falta de rejillas compatibles se registra y no crea una opción ni afirma ausencia universal", () => {
  const input = fixture(); input.gridSources = input.gridSources.filter(source => source.document.isl_match_id === "194658");
  const result = buildISLStudyCatalog(input);
  assert.equal(result.defaultMatchId, "194658");
  assert.deepEqual(result.matches.map(match => match.id), ["194658"]);
  assert.equal(result.unavailableMatches.length, 1);
  assert.equal(result.unavailableMatches[0].id, "194669");
  assert.equal(result.unavailableMatches[0].reason, "missing_player_grids");
  assert.match(result.unavailableMatches[0].message, /no acredita que no existan datos en otras fuentes/);
  assert.equal(readStudyMatchSelection("?match=194669", result).matchId, null);
});

test("fuentes descubiertas corruptas, ajenas o duplicadas detienen la generación", () => {
  const mutations = [
    source => {source.gridSources.push(structuredClone(source.gridSources[0]));},
    source => {source.gridSources[0].fileName = "isl-player-action-heatmaps-299999.json";},
    source => {source.gridSources[0].document.isl_match_id = "299999"; source.gridSources[0].fileName = "isl-player-action-heatmaps-299999.json";},
    source => {source.gridSources[0].document.teams[0].players[0].actions++;},
    source => {source.spatial.source.permission = "unverified";},
    source => {source.spatial.matches.push(structuredClone(source.spatial.matches[0]));},
    source => {source.spatial.matches[1].id = source.spatial.matches[0].id;},
    source => {source.gridSources[0].fileName = "../isl-player-action-heatmaps-194658.json";}
  ];
  for (const mutate of mutations) {
    const source = fixture(); mutate(source);
    assert.throws(() => buildISLStudyCatalog(source));
  }
  assert.throws(() => buildISLStudyCatalog({...fixture(), gridSources: []}), /no hay estudios compatibles/);
});

test("las rutas del catálogo solo permiten evidencia local con el ID exacto", () => {
  const sources = build().matches[0].sources;
  assert.equal(validateStudySourcePaths(sources, "194669"), sources);
  const invalidSpatial = ["https://evil.example/data.json", "//evil.example/data.json", "./data/verified/../private.json",
    "./data/verified/%2e%2e/private.json", "./data/verified/isl-current-spatial-evidence-2026-02-30.json",
    sources.spatial + "?token=1", sources.spatial + "#other", sources.spatial.replace("./", "/")];
  for (const bad of invalidSpatial) assert.throws(() => validateStudySourcePaths({...sources, spatial: bad}, "194669"));
  for (const bad of ["./data/verified/isl-player-action-heatmaps-194658.json", "javascript:alert(1)",
    "./data/verified/isl-player-action-heatmaps-194669.json?other", "./data/verified/%31%39%34%36%36%39.json"])
    assert.throws(() => validateStudySourcePaths({...sources, grids: bad}, "194669"));
  assert.throws(() => validateStudySourcePaths(sources, 194669));
});

test("metadatos incoherentes no llegan al selector", () => {
  const mutations = [
    catalog => {catalog.schema = "other";}, catalog => {catalog.competition = "LIBYA";},
    catalog => {catalog.season = "2025/26";}, catalog => {catalog.updatedAt = "2026-02-30";},
    catalog => {catalog.defaultMatchId = "999999";}, catalog => {catalog.matches = [];},
    catalog => {catalog.matches[0].date = "2026-12-08";}, catalog => {catalog.matches[0].score = [2, null];},
    catalog => {catalog.matches[0].home = "";}, catalog => {catalog.matches[0].coverage.shots++;},
    catalog => {catalog.matches[0].coverage.totalPlayers = -1;},
    catalog => {catalog.matches[0].capabilities.playerLinks.available = false;},
    catalog => {catalog.matches[1].capabilities.playerLinks.linkedShots++;},
    catalog => {catalog.matches[1].capabilities.periods.reason = null;},
    catalog => {catalog.matches[1].capabilities.scoreContext = {available: true, reason: null};},
    catalog => {catalog.matches.push(structuredClone(catalog.matches[0]));},
    catalog => {catalog.matches[1].providerMatchId = catalog.matches[0].providerMatchId;},
    catalog => {catalog.unavailableMatches = [{...catalog.matches[0], reason: "missing_player_grids", message: "Pendiente"}];},
    catalog => {catalog.unavailableMatches = "unknown";}
  ];
  for (const mutate of mutations) {const catalog = build(); mutate(catalog); assert.throws(() => validateMatchStudyCatalog(catalog));}
});

test("la selección sin parámetro usa el catálogo y conserva la selección explícita válida", () => {
  const catalog = build();
  for (const search of ["", "?compare=157105%2C186472&metric=shots", "?from=scouting"])
    assert.deepEqual(readStudyMatchSelection(search, catalog), {matchId: "194669", notice: null});
  assert.deepEqual(readStudyMatchSelection("?match=194658&compare=157105%2C186472&metric=shots", catalog),
    {matchId: "194658", notice: null});
  assert.deepEqual(readStudyMatchSelection("?match=%31%39%34%36%36%39", catalog), {matchId: "194669", notice: null});
});

test("un ID inválido, desconocido o repetido nunca cae silenciosamente en Goa", () => {
  const catalog = build();
  const searches = ["?match=", "?match=999999", "?match=0194669", "?match=194669&match=194669", "?match=194669&match=194658",
    "?match=+194669", "?match=194669%20", "?match=../194669", "?match=https://example.com", "?match=%00", null,
    "?match=194669&large=" + "a".repeat(8192)];
  for (const search of searches) {
    const selected = readStudyMatchSelection(search, catalog);
    assert.equal(selected.matchId, null, String(search).slice(0, 100));
    assert.match(selected.notice, /Elige un partido validado/);
  }
});

test("CLI descubre archivos nuevos, comprueba sincronía y no sobrescribe al fallar la evidencia", async t => {
  const rootDir = await fs.mkdtemp(path.join(os.tmpdir(), "fa360-study-catalog-"));
  t.after(() => fs.rm(rootDir, {recursive: true, force: true}));
  const directory = path.join(rootDir, "data/verified"); await fs.mkdir(directory, {recursive: true});
  const input = fixture();
  await fs.writeFile(path.join(rootDir, SPATIAL_PATH), JSON.stringify(input.spatial));
  for (const source of input.gridSources) await fs.writeFile(path.join(directory, source.fileName), JSON.stringify(source.document));
  const first = await run({rootDir});
  assert.equal(first.matches.length, 2);
  await run({rootDir, check: true});
  addSyntheticThird(input);
  await fs.writeFile(path.join(rootDir, SPATIAL_PATH), JSON.stringify(input.spatial));
  const third = input.gridSources.at(-1);
  await fs.writeFile(path.join(directory, third.fileName), JSON.stringify(third.document));
  await assert.rejects(run({rootDir, check: true}), /no coincide con la evidencia/);
  const updated = await run({rootDir});
  assert.equal(updated.matches.length, 3);
  await run({rootDir, check: true});
  const saved = await fs.readFile(path.join(rootDir, CATALOG_PATH), "utf8");
  third.document.teams[0].players[0].actions++;
  await fs.writeFile(path.join(directory, third.fileName), JSON.stringify(third.document));
  await assert.rejects(run({rootDir}), /no coincide con sus celdas/);
  assert.equal(await fs.readFile(path.join(rootDir, CATALOG_PATH), "utf8"), saved);
});

test("el catálogo entregado coincide exactamente con los archivos de evidencia actuales", async () => {
  const result = await run({check: true});
  assert.deepEqual(result, build());
});
