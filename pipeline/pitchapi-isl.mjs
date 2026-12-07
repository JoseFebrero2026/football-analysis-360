#!/usr/bin/env node
// Contrato de referencia y fixtures documentados en docs/qa/csu9-49/README.md.
import {mkdir, writeFile} from "node:fs/promises";
import {dirname} from "node:path";
import {pathToFileURL} from "node:url";

const API = "https://api.pitchapi.dev/v1";
const SEASON = "2026/2027";
const ISL = "l_1qpFVw";
const inRange = (v, max) => Number.isFinite(v) && v >= 0 && v <= max;
const count = v => Number.isSafeInteger(v) && v >= 0;
const percent = (v, max) => Number((v * 100 / max).toFixed(4));
const https = v => typeof v === "string" && /^https:\/\//.test(v);
const validTeam = t => /^t_[a-zA-Z0-9]+$/.test(t?.id) && typeof t.name === "string" && t.name.trim();

export function finishedMatches(doc) {
  if (doc?.league?.id !== ISL || doc.league.season !== SEASON || !Array.isArray(doc.matches)) {
    throw Error("Calendario de liga o temporada incompatible.");
  }
  const seen = new Set();
  return doc.matches.filter(m => {
    if (!m || typeof m.status !== "string") throw Error("Partido sin estado.");
    if (m.status !== "finished") return false;
    const date = m.date ?? m.time_utc?.slice(0, 10);
    if (!/^m_[a-zA-Z0-9]+$/.test(m.id) || seen.has(m.id) || !validTeam(m.home_team) ||
        !validTeam(m.away_team) || m.home_team.id === m.away_team.id ||
        (m.season != null && m.season !== SEASON) || (m.league?.id != null && m.league.id !== ISL) ||
        !/^202[67]-\d\d-\d\d$/.test(date) || !Number.isFinite(Date.parse(date)) ||
        new Date(date).toISOString().slice(0,10) !== date || !count(m.score_home) || !count(m.score_away)) {
      throw Error("Partido finalizado inválido, duplicado o ajeno al calendario.");
    }
    seen.add(m.id);
    return true;
  });
}

function shots(doc, teams) {
  if (!Array.isArray(doc?.periods) || !doc.periods.length) return null;
  const events = [], seen = new Set(), periods = new Set();
  for (const period of doc.periods) {
    if (!period?.period || periods.has(period.period) || !Array.isArray(period.shots)) return null;
    periods.add(period.period);
    for (const s of period.shots) {
      if (!s?.id || seen.has(s.id) || !teams.includes(s.team_id) ||
          !inRange(s.x,105) || !inRange(s.y,68) || typeof s.event_type !== "string") return null;
      seen.add(s.id);
      events.push({id:s.id, period:period.period, team_id:s.team_id, x:percent(s.x,105), y:percent(s.y,68),
        player_name:s.player?.name ?? null, goal:s.event_type === "Goal", own_goal:s.is_own_goal === true,
        xg:inRange(s.expected_goals,1) ? s.expected_goals : null});
    }
  }
  return events;
}

function heatmaps(doc, teams) {
  const grid = doc?.grid;
  if (grid?.length !== 16 || grid.width !== 12 || grid.frame !== "acting_ltr" || !Array.isArray(doc.teams)) return null;
  const maps = {}, seen = new Set();
  for (const t of doc.teams) {
    const id = t?.team?.id;
    if (!teams.includes(id)) continue;
    if (seen.has(id)) { delete maps[id]; continue; }
    seen.add(id);
    if (id !== teams[{home:0,away:1}[t.side]] || !Array.isArray(t.cells) || !count(t.actions)) continue;
    const cells = new Set();
    let sum = 0;
    const valid = t.cells.every(c => {
      if (!Array.isArray(c) || c.length !== 3 || !c.every(count) || c[0] >= 16 || c[1] >= 12) return false;
      const index = c[1]*16+c[0];
      if (cells.has(index)) return false;
      cells.add(index);
      sum += c[2];
      return true;
    });
    if (valid && sum === t.actions) maps[id] = {cols:16, rows:12, frame:grid.frame, cells:t.cells};
  }
  return Object.keys(maps).length ? maps : null;
}

function networks(doc, teams) {
  if (!Array.isArray(doc?.networks)) return null;
  const result = {}, seen = new Set();
  for (const n of doc.networks) {
    const id = n?.team?.id;
    if (!teams.includes(id)) continue;
    if (seen.has(id)) { delete result[id]; continue; }
    seen.add(id);
    if (!n.window?.kind || !Array.isArray(n.nodes) || !Array.isArray(n.edges)) continue;
    const nodes = n.nodes.map(p => ({id:p?.player?.id, name:p?.player?.name,
      avg_x:p?.avg_x ?? null, avg_y:p?.avg_y ?? null}));
    const ids = new Set(nodes.map(p => p.id));
    if (ids.size !== nodes.length || nodes.some(p => !p.id || !p.name)) continue;
    const edges = n.edges.map(e => ({from:e?.from?.id, to:e?.to?.id, count:e?.passes}));
    if (edges.some(e => !ids.has(e.from) || !ids.has(e.to) || !count(e.count))) continue;
    // El contrato no especifica unidad y orientación de avg_x/avg_y.
    result[id] = {window:n.window, nodes, edges, frame:null};
  }
  return Object.keys(result).length ? result : null;
}

export function spatialMatch(m, layers) {
  const teams = [m.home_team.id, m.away_team.id];
  const layer = name => layers[name]?.match_id === m.id ? layers[name] : null;
  const events = shots(layer("shots"), teams);
  const grids = heatmaps(layer("heatmaps"), teams);
  const passes = networks(layer("network"), teams);
  return {id:m.id, date:m.date ?? m.time_utc.slice(0,10), home:m.home_team.name, home_id:teams[0],
    away:m.away_team.name, away_id:teams[1], score:[m.score_home,m.score_away],
    shots:events, heatmaps:grids, networks:passes,
    coverage:{shots:events !== null, heatmaps:grids !== null, passes:false, progressions:false},
    source_url:API+"/matches/"+m.id};
}

export async function collect(api) {
  const calendar = await api("/leagues/"+ISL+"/matches?season=2026%2F2027&status=played");
  const finished = finishedMatches(calendar);
  if (!finished.length) throw Error("Calendario sin partidos finalizados.");
  const teams = new Map(), matches = [];
  for (const m of finished) {
    for (const t of [m.home_team,m.away_team]) {
      teams.set(t.id, {id:t.id, name:t.name, image_url:https(t.image_url) ? t.image_url : teams.get(t.id)?.image_url ?? null});
    }
    const root = "/matches/"+m.id+"/";
    const [shots,heatmaps,network] = await Promise.all([
      api(root+"shots",true),api(root+"heatmaps?frame=acting_ltr",true),api(root+"advanced/network",true)
    ]);
    matches.push(spatialMatch(m,{shots,heatmaps,network}));
  }
  return {schema:"fa360.isl.pitchapi-spatial-v2", competition:"IND_1_super-league", season:"2026/27",
    updated_at:new Date().toISOString(), provider:"PitchAPI", league_id:ISL,
    source:{url:API+"/leagues/"+ISL+"/matches?season=2026%2F2027",terms:"https://pitchapi.dev/terms",permission:"unverified"},
    team_catalog:[...teams.values()], matches};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const key = process.env.PITCHAPI_API_KEY;
  if (!key || process.env.GITHUB_ACTIONS !== "true") throw Error("Se requiere la clave protegida de GitHub Actions.");
  const output = process.argv[2] || "warehouse/pitchapi/isl-2026-27.json";
  const data = await collect(async (path, optional) => {
    const response = await fetch(API+path, {headers:{"X-API-KEY":key,Accept:"application/json"},redirect:"error"});
    if (optional && response.status === 404) return null;
    if (!response.ok) throw Error("PitchAPI HTTP "+response.status+" "+path);
    const body = await response.json();
    if (body.error || !body.data) throw Error("Respuesta PitchAPI inválida en "+path);
    return body.data;
  });
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,JSON.stringify(data,null,2)+"\n");
  console.log("Partidos finalizados:",data.matches.length);
}
