/* FOOTBALL ANALYSIS 360° — CSU 5
 * Adaptador único para la rama pública data/weekly.
 * Los datos actuales nunca se mezclan con eventos espaciales de 2021/22.
 * Este archivo no contiene secretos ni datos profesionales privados.
 */
(function (global) {
  "use strict";
  const KEY = "fa360_shared_context_v1";
  const ROOT = "https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
  const LEAGUE_ID = /^[A-Za-z0-9_-]{1,80}$/;
  function text(value) { return typeof value === "string" ? value.trim() : ""; }
  function cleanContext(value) {
    if (!value || typeof value !== "object") return null;
    const league = text(value.league);
    if (!LEAGUE_ID.test(league)) return null;
    return {
      league,
      team: text(value.team).slice(0, 130),
      opponent: text(value.opponent).slice(0, 130),
      view: text(value.view).slice(0, 30)
    };
  }
  function readContext() {
    try { return cleanContext(JSON.parse(global.localStorage.getItem(KEY))); }
    catch { return null; }
  }
  function saveContext(patch) {
    const old = readContext() || {league: "ESP_1_la-liga", team: "", opponent: "", view: ""};
    const next = cleanContext({...old, ...patch});
    if (!next) return old;
    if (JSON.stringify(next) === JSON.stringify(old)) return next;
    try { global.localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    return next;
  }
  function madridDate(date = new Date()) {
    // ISO 8601 date without locale-dependent day/month ordering.
    try {
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(date);
      const get = type => parts.find(x => x.type === type)?.value;
      return [get("year"), get("month"), get("day")].join("-");
    } catch { return date.toISOString().slice(0,10); }
  }
  function canonicalTeam(team) {
    return text(team).normalize("NFD").replace(/[\u0300-\u036f]/g,"")
      .toLocaleLowerCase("es").replace(/\s+/g," ").trim();
  }
  function validScore(value) {
    if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0;
    return typeof value === "string" && /^\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value));
  }
  function completedMatch(fixture, results = []) {
    if (!fixture || !Array.isArray(results)) return false;
    return results.some(r => r?.date === fixture.date &&
      canonicalTeam(r.home) === canonicalTeam(fixture.home) &&
      canonicalTeam(r.away) === canonicalTeam(fixture.away) &&
      ((validScore(r.home_goals) && validScore(r.away_goals)) ||
       (validScore(r.ft_home) && validScore(r.ft_away))));
  }
  function fixtureStatus(fixture, results = [], day = madridDate()) {
    if (!fixture || !/^\d{4}-\d{2}-\d{2}$/.test(fixture.date || "")) return "invalid";
    if (completedMatch(fixture, results)) return "completed";
    if (fixture.date < day) return "result-pending";
    if (fixture.date === day) return "today-unconfirmed";
    return "upcoming";
  }
  function isUpcoming(fixture, results = [], day = madridDate()) {
    return fixtureStatus(fixture, results, day) === "upcoming";
  }
  function isFiniteScore(value) { return typeof value === "number" && validScore(value); }
  function field(value) { return value === null || value === undefined ? "" : value; }
  function toLegacyMatch(r) {
    const stats = r.stats || {};
    return {
      id: r.id, date: text(r.date), time: text(r.time), gw: field(r.round),
      home: text(r.home), away: text(r.away),
      ft_home: isFiniteScore(r.home_goals) ? r.home_goals : "",
      ft_away: isFiniteScore(r.away_goals) ? r.away_goals : "",
      home_shots: field(stats.home_shots), away_shots: field(stats.away_shots),
      home_target: field(stats.home_target), away_target: field(stats.away_target),
      home_corners: field(stats.home_corners), away_corners: field(stats.away_corners),
      home_fouls: field(stats.home_fouls), away_fouls: field(stats.away_fouls),
      source: text(r.original_provider)
    };
  }
  function toLegacyFixture(f) {
    return {id: f.id, date: text(f.date), time: text(f.time), gw: field(f.round),
      home: text(f.home), away: text(f.away)};
  }
  function normalizeLeague(raw) {
    if (!raw || raw.schema !== "fa360.league-v1" ||
        !Array.isArray(raw.matches) || !Array.isArray(raw.fixtures) ||
        !LEAGUE_ID.test(raw.competition || "")) throw new Error("Esquema de liga inesperado");
    if (raw.season !== "2026/27") throw new Error("Temporada de fuente no coincidente");
    const results = raw.matches.filter(m => m.home && m.away &&
      isFiniteScore(m.home_goals) && isFiniteScore(m.away_goals)).map(toLegacyMatch);
    if (results.length === 0) throw new Error("Fuente sin resultados terminados");
    const fixtures = raw.fixtures.filter(f => f.home && f.away && f.date).map(toLegacyFixture);
    const teams = [...new Set(results.concat(fixtures).flatMap(m => [m.home, m.away]))].sort((a,b) => a.localeCompare(b,"es"));
    return {
      competition: raw.competition, season: raw.season, updated_at: raw.updated_at,
      provider: raw.provenance?.provider || "No indicado",
      results, fixtures, teams
    };
  }
  async function fetchLeague(league) {
    if (!LEAGUE_ID.test(league || "")) throw new Error("ID de competición no válido");
    if (typeof global.fetch !== "function") throw new Error("Navegador sin conexión HTTP");
    const result = await global.fetch(ROOT + "live/leagues/" + league + ".json?v=" + Date.now(),
      {cache:"no-store"});
    if (!result.ok) throw new Error("Error HTTP " + result.status);
    const raw = await result.json();
    if (raw.competition !== league) throw new Error("Respuesta de otra competición");
    return normalizeLeague(raw);
  }
  global.FA360WarehouseBridge = Object.freeze({
    KEY, ROOT, madridDate, isUpcoming, fixtureStatus, completedMatch, normalizeLeague,
    readContext, saveContext, fetchLeague
  });
})(typeof window !== "undefined" ? window : globalThis);
