/* Liga proyecto Libia. Un corte documentado, separado de los motores ISL. */
export const COMPETITION_ID = "LBY_1_premier-league";
export const SEASON = "2026/27";
export const POSITION_LABELS = Object.freeze({GK:"Portero",DF:"Defensa",MF:"Centrocampista",FW:"Delantero","Left winger":"Extremo izquierdo","Centre-Forward":"Delantero centro"});
const COUNTRY_LABELS = Object.freeze({ALG:"Argelia",ANG:"Angola",BDI:"Burundi",BFA:"Burkina Faso",BRA:"Brasil",CIV:"Costa de Marfil",CMR:"Camerún",COD:"RD Congo",EGY:"Egipto",EQG:"Guinea Ecuatorial",FRA:"Francia",GAB:"Gabón",GHA:"Ghana",JOR:"Jordania",LBR:"Liberia",LBY:"Libia",MAR:"Marruecos",MTN:"Mauritania",NGA:"Nigeria",NIG:"Níger",PAL:"Palestina",RSA:"Sudáfrica",RWA:"Ruanda",SEN:"Senegal",SUD:"Sudán",TOG:"Togo",TUN:"Túnez",UGA:"Uganda",ZAM:"Zambia",ZIM:"Zimbabue"});
const isNumber = n => typeof n === "number" && Number.isFinite(n);
const normalize = s => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("es").trim();
const integer = (n, field, nullable = false, negative = false) => {
  if (nullable && n === null) return;
  if (!Number.isInteger(n) || (!negative && n < 0)) throw Error("Dato inválido: " + field);
};
export function sourceURL(value) {
  try { const u = new URL(value); return u.protocol === "https:" && !u.username && !u.password ? u.href : null; }
  catch { return null; }
}
function unique(items, field, label) {
  const ids = new Set();
  for (const x of items) {
    if (typeof x[field] !== "string" || !x[field].trim() || ids.has(x[field])) throw Error("Identidad duplicada o ausente: " + label);
    ids.add(x[field]);
  }
  return ids;
}
function scope(row) {
  if (row.competition_id !== COMPETITION_ID || row.season !== SEASON) throw Error("Competición o temporada incompatible");
  if (!sourceURL(row.source_url) || !/^\d{4}-\d{2}-\d{2}(?:T[\d:.]+Z)?$/.test(row.retrieved_at || "") || !Number.isFinite(Date.parse(row.retrieved_at))) throw Error("Registro sin procedencia verificable");
}
function validateMinutesMetadata(player) {
  if (player.minutes_status !== undefined) {
    if (!["reconciled", "published-unreconciled", "unavailable"].includes(player.minutes_status)) throw Error("Estado de minutos inválido");
    if ((player.minutes_status === "unavailable") !== (player.minutes === null)) throw Error("Estado de minutos incompatible con el valor publicado");
  }
  if (player.rates_allowed !== undefined && typeof player.rates_allowed !== "boolean") throw Error("Permiso de tasas inválido");
  if (player.rates_allowed === true && (player.minutes_status !== "reconciled" || !isNumber(player.minutes) || player.minutes <= 0)) throw Error("Las tasas requieren minutos conciliados positivos");
  if (player.minutes_note !== undefined && (typeof player.minutes_note !== "string" || !player.minutes_note.trim())) throw Error("Nota de minutos inválida");
  if (player.minutes_source_urls !== undefined && (!Array.isArray(player.minutes_source_urls) || player.minutes_source_urls.some(url => !sourceURL(url)) || new Set(player.minutes_source_urls).size !== player.minutes_source_urls.length)) throw Error("Fuentes de minutos inválidas o duplicadas");
}
const reconciledMinutes = player => player?.minutes_status === "reconciled" && player?.rates_allowed === true && isNumber(player?.minutes) && player.minutes > 0;
export function validateLeagueData(data) {
  if (!data || data.schema !== "fa360.libya-project-v1" || data.competition?.id !== COMPETITION_ID || data.competition?.season !== SEASON)
    throw Error("Archivo incompatible con Liga Libia 2026/27");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.retrieved_date || "")) throw Error("Falta la fecha de consulta");
  for (const key of ["teams", "standings", "player_stats", "matches", "sources", "video_resources", "conflicts"])
    if (!Array.isArray(data[key])) throw Error("Falta el conjunto " + key);
  const teams = unique(data.teams, "id", "equipo");
  const groups = unique(data.competition.groups || [], "id", "grupo");
  if (!teams.size || teams.size !== data.competition.team_count || teams.size !== data.standings.length) throw Error("Catálogo y clasificación incompletos");
  for (const t of data.teams) {
    scope(t);
    if (!t.name || !groups.has(t.group)) throw Error("Equipo sin nombre o grupo");
  }
  for (const group of data.competition.groups) {
    if (data.teams.filter(t => t.group === group.id).length !== group.team_count) throw Error("Recuento de grupo incompatible");
  }
  unique(data.standings, "team_id", "clasificación");
  for (const s of data.standings) {
    scope(s);
    const team = data.teams.find(t => t.id === s.team_id);
    if (!team || team.group !== s.group) throw Error("Clasificación con equipo ajeno o grupo incompatible");
    for (const field of ["rank", "played", "won", "drawn", "lost", "goals_for", "goals_against"]) integer(s[field], field);
    for (const field of ["goal_difference", "points", "points_adjustment"]) integer(s[field], field, false, true);
    if (s.rank < 1 || s.won + s.drawn + s.lost !== s.played || s.goal_difference !== s.goals_for - s.goals_against || s.points !== 3 * s.won + s.drawn + s.points_adjustment)
      throw Error("Balance de clasificación incompatible: " + s.team_id);
  }
  for (const group of data.competition.groups) {
    const ranks = data.standings.filter(t => t.group === group.id).map(t => t.rank).sort((a,b) => a-b);
    if (ranks.some((r,i) => r !== i+1)) throw Error("Orden de clasificación duplicado o incompleto");
  }
  for (const rows of [data.player_stats, data.roster_players || []]) {
    unique(rows, "id", "jugador");
    for (const p of rows) {
      scope(p);
      if (!p.name || (p.team_id !== null && !teams.has(p.team_id))) throw Error("Jugador con equipo ajeno");
      for (const field of ["appearances", "minutes", "goals", "assists"]) integer(p[field], field, true);
      if (p.appearances === 0 && isNumber(p.minutes) && p.minutes > 0) throw Error("Minutos sin participación");
      validateMinutesMetadata(p);
    }
  }
  const allPlayerIds = [...data.player_stats, ...(data.roster_players || [])];
  unique(allPlayerIds, "id", "jugador entre fuentes");
  unique(data.matches, "id", "partido");
  for (const match of data.matches) {
    scope(match);
    if (!teams.has(match.home_team_id) || !teams.has(match.away_team_id) || match.home_team_id === match.away_team_id) throw Error("Partido con equipo ajeno");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(match.date || "")) throw Error("Partido sin fecha");
    integer(match.home_goals, "goles local", true); integer(match.away_goals, "goles visitante", true);
    if (match.status === "finished" && (match.home_goals === null || match.away_goals === null)) throw Error("Resultado final incompleto");
  }
  return data;
}
export function teamMetrics(standing) {
  const s = standing || {}, n = s.played;
  const rate = value => isNumber(n) && n > 0 && isNumber(value) ? value / n : null;
  return {played: isNumber(n) ? n : null, points_per_match: rate(s.points), goals_for_per_match: rate(s.goals_for),
    goals_against_per_match: rate(s.goals_against), win_percentage: rate(s.won) === null ? null : rate(s.won) * 100};
}
export function playerRate(player, metric = "goals") {
  const v = player?.[metric], minutes = player?.minutes;
  return ["goals", "assists"].includes(metric) && player?.competition_id === COMPETITION_ID && player?.season === SEASON && reconciledMinutes(player) && isNumber(v) && v >= 0 ? v * 90 / minutes : null;
}
/** A comparison has one statistical scope and one provider. Individually valid
 * rates are suppressed across every row if one selected denominator is unverified.
 * Retrieval timestamps are not treated as a common cutoff of matches. */
export function compareLeaguePlayers(rows) {
  if (!Array.isArray(rows) || rows.length < 2 || rows.length > 5) throw Error("Selecciona entre dos y cinco jugadores");
  unique(rows, "id", "selección de jugadores");
  const providers = new Set();
  for (const row of rows) {
    scope(row);
    for (const field of ["appearances", "minutes", "goals", "assists"]) integer(row[field], field, true);
    if (row.appearances === 0 && isNumber(row.minutes) && row.minutes > 0) throw Error("Minutos sin participación");
    validateMinutesMetadata(row);
    const url = sourceURL(row.stats_source_url || row.source_url);
    if (!url || typeof row.source_name !== "string" || !row.source_name.trim()) throw Error("Comparación sin proveedor estadístico acreditado");
    providers.add(normalize(row.source_name) + "|" + new URL(url).hostname.replace(/^www\./, ""));
  }
  if (providers.size !== 1) throw Error("No se comparan métricas de proveedores estadísticos diferentes");
  const ratesAvailable = rows.every(reconciledMinutes);
  const warnings = ["Comparación descriptiva de la muestra disponible; no establece un ranking de rendimiento.", "El corte común de partidos no está acreditado: la fecha de consulta no equivale al cierre de los datos."];
  if (!ratesAvailable) warnings.push("Tasas /90 bloqueadas para todos los seleccionados: alguna ficha carece de minutos positivos con un criterio de cómputo conciliado.");
  if (new Set(rows.map(row => row.retrieved_at)).size > 1) warnings.push("Las fuentes se consultaron en momentos distintos; sus cifras pueden cubrir ventanas diferentes.");
  if (new Set(rows.map(row => row.appearances).filter(value => value !== null)).size > 1) warnings.push("Los PJ publicados difieren; los totales no corresponden a igual participación.");
  if (rows.some(row => ["appearances", "minutes", "goals", "assists"].some(key => row[key] === null))) warnings.push("N/D indica un dato ausente o pendiente de conciliar; no equivale a cero.");
  return {rows:rows.map(row => ({...structuredClone(row), goals_per90_calculated:ratesAvailable ? playerRate(row) : null, assists_per90_calculated:ratesAvailable ? playerRate(row, "assists") : null})), ratesAvailable, warnings};
}
/** Coverage counts source records, not unique people or registered squad sizes.
 * Roster and statistical IDs remain separate until identity is evidenced.
 * A retrieval date is never interpreted as a common cutoff of matches. */
export function buildPlayerCoverage(data) {
  validateLeagueData(data);
  const statistics = data.player_stats, rosters = data.roster_players || [];
  const latest = rows => rows.map(row => row?.retrieved_at).filter(value => typeof value === "string" && Number.isFinite(Date.parse(value))).sort((a,b) => Date.parse(b)-Date.parse(a))[0] || null;
  const hasMinutes = player => isNumber(player.minutes);
  const hasReconciledMinutes = player => hasMinutes(player) && player.minutes_status === "reconciled";
  const teams = data.teams.map(team => {
    const stats = statistics.filter(player => player.team_id === team.id);
    const roster = rosters.filter(player => player.team_id === team.id);
    const observation = (data.roster_coverage || []).find(row => row.team_id === team.id);
    const evidence = [...stats, ...roster, ...(observation ? [observation] : [])];
    return {team_id:team.id, name:team.name, group:team.group,
      roster_records:roster.length, stat_records:stats.length,
      published_minutes:stats.filter(hasMinutes).length,
      reconciled_minutes:stats.filter(hasReconciledMinutes).length,
      roster_status:roster.length ? "partial" : "no_records",
      stats_status:stats.length ? "partial" : "no_records",
      roster_note:observation?.observation || null,
      source_urls:[...new Set(evidence.map(row => sourceURL(row.source_url)).filter(Boolean))],
      retrieved_at:latest(evidence)};
  }).sort((a,b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name, "es"));
  return {teams, totals:{teams:teams.length,
    teams_with_roster:teams.filter(team => team.roster_records > 0).length,
    teams_with_stats:teams.filter(team => team.stat_records > 0).length,
    roster_records:rosters.length, stat_records:statistics.length,
    stats_without_team:statistics.filter(player => player.team_id === null).length,
    rosters_without_team:rosters.filter(player => player.team_id === null).length,
    published_minutes:statistics.filter(hasMinutes).length,
    reconciled_minutes:statistics.filter(hasReconciledMinutes).length}};
}
export function buildLeagueModel(data) {
  validateLeagueData(data);
  const standings = data.standings.slice().sort((a,b) => a.group.localeCompare(b.group) || a.rank-b.rank);
  const teams = data.teams.map(t => ({...t, standing: standings.find(s => s.team_id === t.id)}));
  const enrich = p => ({...p, team_name: teams.find(t => t.id === p.team_id)?.name || null,
    position_label: POSITION_LABELS[p.position] || p.position || null, nationality_label: COUNTRY_LABELS[p.nationality] || p.nationality || null,
    goals_per90_calculated: playerRate(p), assists_per90_calculated: playerRate(p, "assists")});
  return {data, competition: data.competition, season: SEASON, asOf: data.retrieved_date, groups: data.competition.groups,
    teams, standings, players: data.player_stats.map(enrich), rosterPlayers: (data.roster_players || []).map(enrich),
    matches: data.matches.slice().sort((a,b) => b.date.localeCompare(a.date)),
    counts: {teams: teams.length, groups: data.competition.groups.length, players: data.player_stats.length,
      rosterPlayers: (data.roster_players || []).length, matches: data.matches.length,
      playersWithMinutes: data.player_stats.filter(p => isNumber(p.minutes)).length}};
}
export function filterPlayers(players, {query = "", teamId = "", position = "", minMinutes = null, sortBy = "goals"} = {}) {
  const q = normalize(query), minimum = minMinutes === "" || minMinutes === null ? null : Number(minMinutes);
  if (minimum !== null && (!Number.isFinite(minimum) || minimum < 0)) throw Error("Minutos mínimos inválidos");
  const rows = players.filter(p => (!teamId || (teamId === "unknown" ? !p.team_id : p.team_id === teamId)) &&
    (!position || (position === "unknown" ? !p.position : p.position === position)) &&
    (!q || normalize([p.name, p.team_name, p.nationality, p.nationality_label, ...(p.aliases || [])].join(" ")).includes(q)) &&
    (minimum === null || (isNumber(p.minutes) && p.minutes >= minimum)));
  const value = p => sortBy === "goals_per90" ? playerRate(p) : p[sortBy];
  rows.sort((a,b) => {
    if (sortBy !== "name") {
      const x = value(a), y = value(b);
      if (isNumber(x) && isNumber(y) && x !== y) return y-x;
      if (isNumber(x) !== isNumber(y)) return isNumber(x) ? -1 : 1;
    }
    return a.name.localeCompare(b.name, "es");
  });
  return rows;
}
export function playersCSV(players) {
  const headers = ["id", "name", "competition_id", "season", "team_id", "team_name", "position", "nationality", "age", "age_as_of", "date_of_birth", "height_cm", "preferred_foot", "appearances", "minutes", "minutes_status", "rates_allowed", "minutes_note", "minutes_source_urls", "goals", "assists", "goals_per90_calculated", "assists_per90_calculated", "profile_url", "team_assignment_status", "source_url", "bio_source_url", "retrieved_at"];
  const cell = v => {
    let s = v === null || v === undefined ? "" : String(v);
    if (/^[=+@\-\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replaceAll('"', '""') + '"';
  };
  const read = (player,key) => key === "goals_per90_calculated" ? playerRate(player) : key === "assists_per90_calculated" ? playerRate(player,"assists") : key === "minutes_source_urls" && Array.isArray(player[key]) ? player[key].join(" | ") : player[key];
  return headers.map(cell).join(",") + "\r\n" + players.map(p => headers.map(k => cell(read(p,k))).join(",")).join("\r\n");
}
