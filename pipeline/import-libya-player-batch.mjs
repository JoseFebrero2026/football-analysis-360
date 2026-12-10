#!/usr/bin/env node
/** Add a declared, normalized source batch to a reviewable candidate. No network,
 * fuzzy identity joins, destructive updates, publication or implicit zeroes.
 * Authorization is a supplied reference, not an automatic licence certification.
 */
import {createHash} from "node:crypto";
import {readFile, realpath, lstat, open, unlink} from "node:fs/promises";
import {resolve, dirname, basename} from "node:path";
import {pathToFileURL} from "node:url";
import {COMPETITION_ID, SEASON, sourceURL, validateLeagueData} from "../fa360/libya-league-engine.js";

const SCHEMA = "fa360.libya-player-batch-v1";
const QUANTITIES = ["appearances", "starts", "minutes", "goals", "assists"];
const BATCH_FIELDS = ["schema", "record_type", "competition_id", "season", "source_name", "source_url", "retrieved_at", "reuse_authorization", "players"];
const PLAYER_FIELDS = ["provider_player_id", "profile_url", "name", "team_id", "position", "nationality", ...QUANTITIES, "competition_id", "season"];
const blank = value => value === undefined || value === null || (typeof value === "string" && !value.trim());
const normalizedName = value => String(value).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
const hash = value => createHash("sha256").update(value).digest("hex").slice(0, 24);
function object(value, label) {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.getPrototypeOf(value) !== Object.prototype) throw Error(`${label}: se requiere un objeto JSON`);
}
function fields(value, allowed, label) {
  object(value, label);
  for (const key of Object.keys(value)) if (!allowed.includes(key)) throw Error(`${label}: campo no admitido ${key}`);
}
function text(value, label) {
  if (typeof value !== "string" || !value.trim() || /[\u0000-\u001f\u007f]/.test(value)) throw Error(`${label}: texto obligatorio inválido`);
  return value.trim();
}
function https(value, label) {
  const url = typeof value === "string" && sourceURL(value.trim());
  if (!url) throw Error(`${label}: se requiere una URL HTTPS sin credenciales`);
  return url;
}
function date(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z)?$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value.slice(0, 10)) throw Error("retrieved_at: fecha ISO real requerida (fecha o instante UTC con segundos)");
  return value;
}
function quantity(value, field) {
  if (blank(value)) return null;
  if (!Number.isSafeInteger(value) || value < 0) throw Error(`${field}: entero no negativo o null requerido`);
  return value;
}
function profile(value) {
  if (blank(value)) return null;
  const url = new URL(https(value, "profile_url"));
  const match = url.pathname.match(/\/(?:players?|athletes?|profiles?)\/([^/]+)(?:\/[^/]+)*\/?$/i);
  if (url.search || url.hash || !match || /^(?:search|all|index|list|rankings?|stats|statistics)$/i.test(match[1])) throw Error("profile_url: se requiere un perfil individual canónico, sin consulta ni fragmento");
  return url.href.replace(/\/$/, "");
}
function namespace(row) {
  const url = sourceURL(row.source_url);
  if (!url || typeof row.source_name !== "string" || !row.source_name.trim()) return null;
  const host = new URL(url).hostname.replace(/^www\./, "");
  const provider = ["gioscore.com", "globalsportsarchive.com"].includes(host) ? host : row.source_name.normalize("NFKC").trim().toLowerCase();
  return JSON.stringify([provider, host]);
}
// Existing source records may expose their stable numeric ID only in a profile.
// These two known URL formats are exact provider identities, never name joins.
function providerId(row) {
  if (!blank(row.provider_player_id)) return row.provider_player_id;
  if (!sourceURL(row.profile_url) || !sourceURL(row.source_url)) return null;
  const url = new URL(row.profile_url), host = new URL(row.source_url).hostname.replace(/^www\./, "");
  if (url.hostname.replace(/^www\./, "") !== host) return null;
  const pattern = host === "gioscore.com" ? /\/football\/player\/[^/]+\/(\d+)\/?$/ : host === "globalsportsarchive.com" ? /\/soccer\/athlete\/[^/]+\/(\d+)\/?$/ : null;
  return pattern ? url.pathname.match(pattern)?.[1] || null : null;
}
function keys(row, type) {
  const ns = namespace(row);
  if (!ns) return [];
  const id = providerId(row), url = sourceURL(row.profile_url);
  return [id && [type, ns, "provider_id", id], url && [type, ns, "profile_url", url.replace(/\/$/, "")]].filter(Boolean).map(key => JSON.stringify(key));
}
function sameObservation(a, b) {
  return a.name === b.name && a.team_id === b.team_id && namespace(a) === namespace(b) && sourceURL(a.source_url) === b.source_url && Date.parse(a.retrieved_at) === Date.parse(b.retrieved_at) &&
    [...QUANTITIES, "position", "nationality"].every(key => (a[key] ?? null) === b[key]) &&
    (sourceURL(a.profile_url)?.replace(/\/$/, "") || null) === b.profile_url && (providerId(a) || null) === (providerId(b) || null);
}

export function importLibyaPlayerBatch(snapshot, batch) {
  validateLeagueData(snapshot);
  fields(batch, BATCH_FIELDS, "Lote");
  if (batch.schema !== SCHEMA || batch.competition_id !== COMPETITION_ID || batch.season !== SEASON) throw Error("Lote de otra competición, temporada o esquema");
  if (!["statistics", "roster"].includes(batch.record_type)) throw Error("record_type debe ser statistics o roster");
  if (!Array.isArray(batch.players) || batch.players.length < 1 || batch.players.length > 1000) throw Error("players debe contener entre 1 y 1000 registros");
  const source = {source_name:text(batch.source_name, "source_name"), source_url:https(batch.source_url, "source_url"), retrieved_at:date(batch.retrieved_at)};
  fields(batch.reuse_authorization, ["kind", "reference"], "reuse_authorization");
  if (!["club-supplied", "league-supplied", "provider-licensed", "open-license"].includes(batch.reuse_authorization.kind)) throw Error("reuse_authorization.kind no admitido");
  const authorization = {kind:batch.reuse_authorization.kind, reference:text(batch.reuse_authorization.reference, "reuse_authorization.reference")};
  const candidate = structuredClone(snapshot), type = batch.record_type, destination = type === "statistics" ? "player_stats" : "roster_players";
  candidate.roster_players ||= [];
  const teams = new Set(candidate.teams.map(team => team.id)), identities = new Map(), ids = new Map(), names = new Map();
  const addIndex = (row, recordType) => {
    ids.set(row.id, row);
    for (const key of keys(row, recordType)) {
      const matches = identities.get(key) || new Set(); matches.add(row); identities.set(key, matches);
    }
    const name = normalizedName(row.name), matches = names.get(name) || new Map(); matches.set(row.id, row); names.set(name, matches);
  };
  for (const row of candidate.player_stats) addIndex(row, "statistics");
  for (const row of candidate.roster_players) addIndex(row, "roster");
  const records = [], inputIds = new Set(), before = {statistics:snapshot.player_stats.length, roster:(snapshot.roster_players || []).length};
  for (const [index, raw] of batch.players.entries()) {
    fields(raw, PLAYER_FIELDS, `Jugador ${index + 1}`);
    if ((raw.competition_id !== undefined && raw.competition_id !== COMPETITION_ID) || (raw.season !== undefined && raw.season !== SEASON)) throw Error(`Jugador ${index + 1}: competición o temporada incompatible`);
    if (!Object.hasOwn(raw, "team_id")) throw Error(`Jugador ${index + 1}: team_id debe ser explícito (ID del catálogo o null)`);
    const suppliedId = blank(raw.provider_player_id) ? null : text(raw.provider_player_id, "provider_player_id");
    if (suppliedId && !/^[A-Za-z0-9][A-Za-z0-9._:-]{0,159}$/.test(suppliedId)) throw Error("provider_player_id: identificador estable inválido");
    const row = {...source, competition_id:COMPETITION_ID, season:SEASON, name:text(raw.name, "name"), team_id:raw.team_id === null ? null : text(raw.team_id, "team_id"),
      provider_player_id:suppliedId, profile_url:profile(raw.profile_url), position:blank(raw.position) ? null : text(raw.position, "position"), nationality:blank(raw.nationality) ? null : text(raw.nationality, "nationality")};
    if (!row.provider_player_id && !row.profile_url) throw Error(`Jugador ${index + 1}: falta ID de proveedor o perfil individual inequívoco`);
    const profileId = providerId({...row, provider_player_id:null});
    if (suppliedId && profileId && suppliedId !== profileId) throw Error("provider_player_id contradice el ID explícito del perfil de la fuente");
    if (row.team_id !== null && !teams.has(row.team_id)) throw Error(`Jugador ${index + 1}: team_id ajeno al catálogo`);
    for (const field of QUANTITIES) row[field] = quantity(raw[field], field);
    if (type === "roster" && QUANTITIES.some(field => row[field] !== null)) throw Error("Un lote roster debe mantener todas las cantidades estadísticas en null");
    if (type === "statistics" && QUANTITIES.every(field => row[field] === null)) throw Error("Un registro statistics debe acreditar al menos una cantidad; use roster para una ficha sin estadísticas");
    if (row.starts !== null && row.appearances !== null && row.starts > row.appearances) throw Error("starts no puede superar appearances");
    if (row.appearances === 0 && QUANTITIES.some(field => field !== "appearances" && row[field] > 0)) throw Error("Cantidades positivas sin participación");
    const identityKeys = keys(row, type);
    row.id = `ly-import-${type}-${hash(JSON.stringify([COMPETITION_ID, SEASON, identityKeys[0]]))}`;
    Object.assign(row, {minutes_status:row.minutes === null ? "unavailable" : "published-unreconciled", rates_allowed:false,
      minutes_note:row.minutes === null ? "La fuente importada no aporta minutos; tasas por 90 no disponibles." : "Minutos publicados en el lote, pendientes de conciliar con las actas y el criterio de cómputo; tasas por 90 bloqueadas.",
      minutes_source_urls:[source.source_url], goals_per90:null, assists_per90:null, goals_per90_calculated:null, assists_per90_calculated:null,
      identity_verified:false, reuse_authorization:{...authorization}});
    const matches = new Set(identityKeys.flatMap(key => [...(identities.get(key) || [])]));
    if (matches.size > 1) throw Error(`Jugador ${index + 1}: identidad de fuente ambigua o contradictoria; lote rechazado`);
    const existing = [...matches][0];
    if (ids.has(row.id) && ids.get(row.id) !== existing) throw Error(`Jugador ${index + 1}: colisión de ID local; lote rechazado`);
    if (existing && !sameObservation(existing, row)) throw Error(`Jugador ${index + 1}: identidad existente con datos contradictorios; requiere revisión, sin sobrescritura`);
    if (!existing) {candidate[destination].push(row); addIndex(row, type);}
    const effective = existing || row;
    records.push({input_index:index, id:effective.id, status:existing ? "identical" : "added", team_id:effective.team_id});
    inputIds.add(effective.id);
  }
  const added = records.filter(record => record.status === "added").length;
  if (added) {
    const importSource = {id:`ly-import-source-${hash(JSON.stringify([type, source, authorization]))}`, name:source.source_name, url:source.source_url, retrieved_at:source.retrieved_at, season:SEASON, record_type:type, reuse_authorization:{...authorization}};
    if (!candidate.sources.some(item => item.id === importSource.id)) candidate.sources.push(importSource);
    candidate.player_imports ||= [];
    if (!Array.isArray(candidate.player_imports)) throw Error("player_imports: historial incompatible");
    candidate.player_imports.push({schema:SCHEMA, record_type:type, ...source, reuse_authorization:{...authorization}, added_records:added});
    if (candidate.coverage && typeof candidate.coverage === "object" && !Array.isArray(candidate.coverage)) Object.assign(candidate.coverage, {
      players_in_stat_rankings:candidate.player_stats.filter(row => Array.isArray(row.ranking_memberships) && row.ranking_memberships.length > 0).length,
      players_with_minutes:candidate.player_stats.filter(row => row.minutes !== null).length,
      players_with_resolved_team:candidate.player_stats.filter(row => row.team_id !== null).length,
      players_with_reconciled_minutes:candidate.player_stats.filter(row => row.minutes_status === "reconciled" && row.minutes !== null).length,
      roster_membership_records:candidate.roster_players.length, teams_with_roster_records:new Set(candidate.roster_players.filter(row => row.team_id !== null).map(row => row.team_id)).size});
  }
  validateLeagueData(candidate);
  const selected = [...inputIds].map(id => ids.get(id));
  const report = {schema:"fa360.libya-player-import-report-v1", competition_id:COMPETITION_ID, season:SEASON, record_type:type, source, reuse_authorization:authorization,
    counts:{input_records:batch.players.length, added_records:added, identical_records:records.length - added, before, after:{statistics:candidate.player_stats.length, roster:candidate.roster_players.length}},
    records,
    identity_review:[...names.values()].filter(matches => matches.size > 1 && [...matches.keys()].some(id => inputIds.has(id))).map(matches => ({reason:"same-name-distinct-records", name:[...matches.values()][0].name, record_ids:[...matches.keys()], incoming_ids:[...matches.keys()].filter(id => inputIds.has(id))})),
    data_review:{missing_quantities:Object.fromEntries(QUANTITIES.map(field => [field, selected.filter(row => row[field] === null || row[field] === undefined).length])),
      without_team:selected.filter(row => row.team_id === null).map(row => row.id), starts_without_appearances:selected.filter(row => row.starts != null && row.appearances === null).map(row => row.id),
      minutes_unreconciled:selected.filter(row => row.minutes_status === "published-unreconciled").map(row => row.id)},
    warnings:["La autorización de reutilización es una referencia aportada; no certifica automáticamente la licencia.",
      "Los recuentos corresponden a registros de fuente, no a personas únicas ni a plantillas completas. Coincidir en nombre no une identidades.",
      "La fecha de consulta no acredita un corte común de partidos. Las filas añadidas mantienen bloqueadas las tasas por 90.",
      "El candidato requiere revisión; este proceso no consulta fuentes ni publica o sustituye el archivo original."]};
  return {candidate, report};
}

async function cli(args) {
  const options = {}, expected = ["--snapshot", "--batch", "--output", "--report"];
  for (let i = 0; i < args.length; i += 2) {
    if (!expected.includes(args[i]) || options[args[i]] !== undefined || !args[i + 1] || args[i + 1].startsWith("--")) throw Error("Uso: --snapshot archivo.json --batch lote.json --output candidato.json --report informe.json");
    options[args[i]] = args[i + 1];
  }
  if (expected.some(key => !options[key])) throw Error("Se requieren --snapshot, --batch, --output y --report");
  const inputs = await Promise.all(["--snapshot", "--batch"].map(key => realpath(resolve(options[key]))));
  const outputs = await Promise.all(["--output", "--report"].map(async key => {
    const target = resolve(options[key]);
    return resolve(await realpath(dirname(target)), basename(target));
  }));
  if (new Set(outputs).size !== 2 || outputs.some(path => inputs.includes(path))) throw Error("Los destinos deben ser distintos entre sí y de las entradas");
  for (const path of outputs) {
    try {await lstat(path);} catch (error) {if (error.code === "ENOENT") continue; throw error;}
    throw Error("El destino ya existe; no se sobrescribe ningún archivo");
  }
  const [snapshot, batch] = await Promise.all(inputs.map(async path => JSON.parse(await readFile(path, "utf8"))));
  const {candidate, report} = importLibyaPlayerBatch(snapshot, batch);
  const payloads = [candidate, report].map(value => JSON.stringify(value, null, 2) + "\n"), created = [], handles = [];
  try {
    for (const path of outputs) {handles.push(await open(path, "wx", 0o600)); created.push(path);}
    for (let i = 0; i < handles.length; i++) await handles[i].writeFile(payloads[i], "utf8");
    for (const handle of handles) await handle.close();
  } catch (error) {
    await Promise.allSettled(handles.map(handle => handle.close()));
    await Promise.allSettled(created.map(path => unlink(path)));
    throw error;
  }
  process.stdout.write(JSON.stringify(report.counts) + "\n");
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  cli(process.argv.slice(2)).catch(error => {process.stderr.write(`${error.message}\n`); process.exitCode = 1;});
}
