import {COMPETITION_ID, SEASON, validateLeagueData, teamMetrics, sourceURL} from "./libya-league-engine.js?v=20261210-libya-coverage";

const SCHEMA = "fa360.libya.team-comparison-report-v1";
const PUBLIC_ROOT = "https://josefebrero2026.github.io/football-analysis-360/";
const DATA_URL = PUBLIC_ROOT + "data/verified/libya-2026-27.json";
const STANDING_FIELDS = ["rank", "played", "won", "drawn", "lost", "goals_for", "goals_against", "goal_difference", "points", "points_adjustment"];
const METRICS = ["played", "points_per_match", "goals_for_per_match", "goals_against_per_match", "win_percentage"];
const nonempty = value => typeof value === "string" && value.trim().length > 0;
function freeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {Object.values(value).forEach(freeze); Object.freeze(value);}
  return value;
}
function validDate(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10) === value;
}
function validTimestamp(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d{1,3})?(?:Z|\+00:00)$/.test(value)) return false;
  return validDate(value.slice(0,10)) && Number.isFinite(Date.parse(value));
}
function comparisonURL(ids) {
  const url = new URL("liga-libia.html", PUBLIC_ROOT);
  url.searchParams.set("compareA", ids[0]); url.searchParams.set("compareB", ids[1]); url.hash = "comparar";
  return url.href;
}
function warningsFor(teams) {
  const [a,b] = teams;
  const warnings = ["Comparación descriptiva de balances de clasificación; no acredita superioridad táctica ni constituye un ranking de rendimiento."];
  warnings.push(a.group.id === b.group.id ? "Los equipos comparten grupo, pero pueden haber afrontado rivales diferentes." : "Los equipos pertenecen a grupos distintos y no comparten necesariamente rivales.");
  if (a.standing.played !== b.standing.played) warnings.push("Los acumulados corresponden a cantidades distintas de partidos. Las tasas se leen junto a los PJ de cada club.");
  if (teams.some(t => t.standing.points_adjustment !== 0)) warnings.push("Los puntos y sus tasas incluyen los ajustes publicados: " + teams.filter(t => t.standing.points_adjustment !== 0).map(t => t.name + " (" + t.standing.points_adjustment + ")").join("; ") + ".");
  if (teams.some(t => t.standing.played === 0)) warnings.push("Tasas por partido y porcentaje de victorias: N/D cuando el balance no registra partidos jugados.");
  warnings.push("La fecha de consulta no equivale al cierre de los partidos. Eventos espaciales y xG: N/D en esta captura.");
  return warnings;
}

/** Restore only exact catalog IDs. Ambiguous, partial and duplicate selections
 * remain neutral; names and cross-competition identifiers are never guessed. */
export function readLibyaTeamComparison(search, data) {
  validateLeagueData(data);
  const params = new URLSearchParams(search), a = params.getAll("compareA"), b = params.getAll("compareB");
  const present = a.length > 0 || b.length > 0;
  const ids = present && a.length === 1 && b.length === 1 ? [a[0], b[0]] : [];
  const known = new Set(data.teams.map(t => t.id));
  const valid = ids.length === 2 && ids[0] !== ids[1] && ids.every(id => known.has(id));
  return freeze({present, valid, teamIds: valid ? ids : [], reason: present && !valid ? "La comparación del enlace no es válida. Selecciona dos clubes distintos de Libia." : null});
}

/** Capture one validated classification and two clubs. No fixtures, results or
 * individual statistics are extrapolated into team metrics. */
export function buildLibyaTeamReport({data, teamIds, generatedAt = new Date().toISOString()} = {}) {
  validateLeagueData(data);
  if (!Array.isArray(teamIds) || teamIds.length !== 2 || new Set(teamIds).size !== 2 || teamIds.some(id => !nonempty(id))) throw Error("Selecciona dos equipos distintos para preparar el informe.");
  const teams = teamIds.map(id => {
    const team = data.teams.find(t => t.id === id), standing = data.standings.find(s => s.team_id === id);
    const group = data.competition.groups.find(g => g.id === team?.group);
    if (!team || !standing || !group) throw Error("Equipo ajeno al catálogo de Libia.");
    return {id: team.id, name: team.name, group: {id: group.id, name: group.name}, standing: structuredClone(standing), metrics: teamMetrics(standing)};
  });
  const report = {schema: SCHEMA, competition: {id: COMPETITION_ID, name: data.competition.display_name || data.competition.name, season: SEASON},
    generatedAt, retrievedDate: data.retrieved_date, teams, warnings: warningsFor(teams), sources: {dataUrl: DATA_URL, comparisonUrl: comparisonURL(teamIds)}};
  validateLibyaTeamReport(report);
  return freeze(report);
}

export function validateLibyaTeamReport(report) {
  if (!report || report.schema !== SCHEMA || report.competition?.id !== COMPETITION_ID || report.competition?.season !== SEASON || !nonempty(report.competition?.name)) throw Error("Informe incompatible con Liga Libia 2026/27.");
  if (!validDate(report.retrievedDate) || !validTimestamp(report.generatedAt) || Date.parse(report.generatedAt) < Date.parse(report.retrievedDate)) throw Error("Fechas del informe no válidas.");
  if (!Array.isArray(report.teams) || report.teams.length !== 2 || new Set(report.teams.map(t => t?.id)).size !== 2) throw Error("El informe requiere dos identidades distintas.");
  for (const team of report.teams) {
    const s = team?.standing;
    if (!nonempty(team?.id) || !nonempty(team?.name) || !nonempty(team?.group?.id) || !nonempty(team?.group?.name) || !s || s.team_id !== team.id || s.group !== team.group.id || s.competition_id !== COMPETITION_ID || s.season !== SEASON) throw Error("Identidad de equipo o clasificación incompatible.");
    for (const field of STANDING_FIELDS) {
      if (!Number.isSafeInteger(s[field]) || (!["goal_difference", "points", "points_adjustment"].includes(field) && s[field] < 0)) throw Error("Balance inválido: " + field);
    }
    if (s.rank < 1 || s.won + s.drawn + s.lost !== s.played || s.goal_difference !== s.goals_for - s.goals_against || s.points !== 3 * s.won + s.drawn + s.points_adjustment) throw Error("Balance de clasificación inconsistente.");
    if (!nonempty(s.source_name) || !sourceURL(s.source_url) || !(validDate(s.retrieved_at) || validTimestamp(s.retrieved_at)) || Date.parse(s.retrieved_at) > Date.parse(report.generatedAt) || s.retrieved_at.slice(0,10) > report.retrievedDate) throw Error("Clasificación sin procedencia válida.");
    const metrics = teamMetrics(s);
    if (!team.metrics || Object.keys(team.metrics).length !== METRICS.length || METRICS.some(key => team.metrics[key] !== metrics[key])) throw Error("Las tasas no corresponden al balance documentado.");
  }
  if (report.sources?.dataUrl !== DATA_URL || report.sources?.comparisonUrl !== comparisonURL(report.teams.map(t => t.id))) throw Error("Enlaces de informe incompatibles.");
  const warnings = warningsFor(report.teams);
  if (!Array.isArray(report.warnings) || warnings.length !== report.warnings.length || warnings.some((text,index) => text !== report.warnings[index])) throw Error("Falta el alcance de la comparación.");
  return report;
}
