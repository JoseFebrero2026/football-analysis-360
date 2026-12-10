/* FA360 · Discover compatible verified studies without a hand-maintained list.
 * This builds navigation metadata from existing evidence. It does not retrieve
 * provider data, grant permissions or promote an unverified acquisition feed. */
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath, pathToFileURL} from "node:url";
import {buildAvailableMatchStudy} from "../fa360/match-study-engine.js";
import {validateMatchStudyCatalog, validateStudySourcePaths} from "../fa360/match-study-catalog.js";

export const SPATIAL_PATH = "./data/verified/isl-current-spatial-evidence-2026-12-07.json";
export const CATALOG_PATH = "data/verified/isl-match-study-catalog.json";
const DEFAULT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE_ID = /^isl-player-action-heatmaps-([1-9]\d{0,14})\.json$/;
const ID = /^[1-9]\d{0,14}$/;
const requireValue = (condition, message) => {if (!condition) throw Error("No se puede generar el catálogo: " + message);};
const order = (a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id);

/** gridSources contains discovered {fileName, document} pairs, not a match list.
 * Missing grids are explicitly recorded; malformed or contradictory discovered
 * sources fail the build so a previous valid catalog is never overwritten. */
export function buildISLStudyCatalog({spatial, gridSources, spatialPath = SPATIAL_PATH, preferredDefaultMatchId = "194669"}) {
  requireValue(Array.isArray(spatial?.matches) && Array.isArray(gridSources), "faltan las colecciones de evidencia.");
  const matchesById = new Map(), providerIds = new Set();
  for (const match of spatial.matches) {
    requireValue(typeof match?.isl_match_id === "string" && ID.test(match.isl_match_id) && !matchesById.has(match.isl_match_id),
      "identidad espacial ausente o duplicada.");
    requireValue(typeof match.id === "string" && /^m_[A-Za-z0-9]+$/.test(match.id) && !providerIds.has(match.id),
      "identidad del proveedor ausente o duplicada.");
    matchesById.set(match.isl_match_id, match); providerIds.add(match.id);
  }
  const available = [], gridsById = new Set();
  for (const source of gridSources) {
    const file = typeof source?.fileName === "string" && FILE_ID.exec(source.fileName);
    requireValue(file && source.document?.isl_match_id === file[1] && !gridsById.has(file[1]),
      "nombre, ID o duplicado en un archivo de rejillas.");
    const id = file[1]; gridsById.add(id);
    requireValue(matchesById.has(id), "el archivo " + source.fileName + " no tiene partido en la evidencia espacial validada.");
    const sources = validateStudySourcePaths({spatial: spatialPath, grids: "./data/verified/" + source.fileName}, id);
    const model = buildAvailableMatchStudy(spatial, source.document, id);
    available.push({id: model.match.islId, providerMatchId: model.match.id, date: model.match.date,
      home: model.match.home, away: model.match.away, score: [...model.match.score], sources: {...sources},
      coverage: {...model.coverage}, capabilities: structuredClone(model.capabilities)});
  }
  available.sort(order);
  const unavailableMatches = [...matchesById.values()].filter(match => !gridsById.has(match.isl_match_id)).map(match => ({
    id: match.isl_match_id, providerMatchId: match.id, date: match.date, home: match.home, away: match.away,
    reason: "missing_player_grids",
    message: "Falta el archivo de rejillas individuales validado y compatible con este partido. Esta ausencia no acredita que no existan datos en otras fuentes."
  })).sort(order);
  const defaultMatchId = available.some(entry => entry.id === preferredDefaultMatchId) ? preferredDefaultMatchId : available[0]?.id;
  // Keep the prepared demo prominent; subsequent entries are chronological.
  available.sort((a, b) => (a.id === b.id ? 0 : a.id === defaultMatchId ? -1 : b.id === defaultMatchId ? 1 : order(a, b)));
  return validateMatchStudyCatalog({schema: "fa360.isl.match-study-catalog-v1", competition: "IND_1_super-league", season: "2026/27",
    updatedAt: spatial.updated_at, defaultMatchId,
    scope: "Solo partidos con evidencia espacial y rejillas individuales validadas y compatibles. No representa todos los partidos de la liga ni una actualización automática del proveedor.",
    matches: available, unavailableMatches});
}

/** The default command writes only after the entire catalog has validated.
 * --check is a read-only gate: source changes must regenerate the committed file. */
export async function run({rootDir = DEFAULT_ROOT, check = false} = {}) {
  const root = path.resolve(rootDir), directory = path.join(root, "data/verified");
  const spatial = JSON.parse(await fs.readFile(path.join(root, SPATIAL_PATH), "utf8"));
  const discovered = (await fs.readdir(directory, {withFileTypes: true}))
    .filter(entry => entry.name.startsWith("isl-player-action-heatmaps-") && entry.name.endsWith(".json"))
    .sort((a, b) => a.name.localeCompare(b.name));
  const gridSources = await Promise.all(discovered.map(async entry => {
    requireValue(entry.isFile() && FILE_ID.test(entry.name), "archivo de rejillas no regular o nombre no admitido: " + entry.name);
    return {fileName: entry.name, document: JSON.parse(await fs.readFile(path.join(directory, entry.name), "utf8"))};
  }));
  const catalog = buildISLStudyCatalog({spatial, gridSources}), output = JSON.stringify(catalog, null, 2) + "\n";
  const destination = path.join(root, CATALOG_PATH);
  if (check) {
    const saved = await fs.readFile(destination, "utf8");
    requireValue(saved === output, "el catálogo guardado no coincide con la evidencia. Ejecuta node pipeline/build-isl-study-catalog.mjs.");
  } else {
    await fs.writeFile(destination, output);
  }
  return catalog;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const args = process.argv.slice(2);
  requireValue(args.every(argument => argument === "--check") && args.length <= 1, "uso: node pipeline/build-isl-study-catalog.mjs [--check]");
  const catalog = await run({check: args.includes("--check")});
  console.log(JSON.stringify({catalog: CATALOG_PATH, checked: args.includes("--check"), matches: catalog.matches.length,
    unavailableMatches: catalog.unavailableMatches.length, ids: catalog.matches.map(entry => entry.id)}));
}
