import {COMPETITION_ID, POSITION_LABELS, buildLeagueModel, buildPlayerCoverage, filterPlayers, teamMetrics, playerRate, compareLeaguePlayers, playersCSV, sourceURL} from "./libya-league-engine.js?v=20261210-libya-coverage";
import {buildLibyaTeamReport, readLibyaTeamComparison} from "./libya-team-report.js?v=20261210-comparison-delivery";

const $ = id => document.getElementById(id);
const node = (tag, text, cls) => {const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e;};
const fmt = (v, digits = 0) => typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("es-ES", {maximumFractionDigits: digits}) : "N/D";
const day = value => /^\d{4}-\d{2}-\d{2}/.test(value || "") ? value.slice(0,10).split("-").reverse().join("/") : "Fecha no publicada";
const state = {model: null, playerCoverage: null, filtered: [], page: 0, selected: new Set(), scope: "stats"};
const PAGE_SIZE = 20;
let teamReportModule = null, teamReportPending = false;

function selectedTeamPair() {
  if (!state.model) return null;
  const ids = [$("libyaCompareA")?.value, $("libyaCompareB")?.value];
  return ids[0] !== ids[1] && ids.every(id => state.model.teams.some(t => t.id === id)) ? ids : null;
}
function syncTeamReportAction() {
  $("libyaPrepareTeamReport").disabled = teamReportPending || !selectedTeamPair();
}
function restoreTeamReportFocus() {
  syncTeamReportAction();
  const control = $("libyaPrepareTeamReport").disabled ? $("libyaCompareA") : $("libyaPrepareTeamReport");
  control.focus({preventScroll:true});
}
async function prepareTeamReport() {
  if (teamReportPending) return;
  const teamIds = selectedTeamPair(), status = $("libyaTeamReportStatus");
  if (!teamIds) {syncTeamReportAction(); return;}
  let report;
  try {report = buildLibyaTeamReport({data:state.model.data, teamIds, generatedAt:new Date().toISOString()});}
  catch (error) {status.textContent = "Informe N/D. " + error.message; return;}
  teamReportPending = true; syncTeamReportAction();
  status.textContent = "Preparando la vista previa de la comparación…";
  try {
    if (!teamReportModule) teamReportModule = import("./libya-team-report-view.js?v=20261210-comparison-delivery").catch(error => {teamReportModule = null; throw error;});
    const view = await teamReportModule;
    view.openLibyaTeamReport(report, {doc:document, onClose:restoreTeamReportFocus});
    status.textContent = "";
  } catch (error) {status.textContent = "No se pudo preparar el informe. " + error.message + " Puedes volver a intentarlo.";}
  finally {teamReportPending = false; syncTeamReportAction();}
}

function minutesLabel(p) {
  if (typeof p.minutes !== "number" || !Number.isFinite(p.minutes)) return "N/D · minutos no acreditados";
  return p.minutes_status === "reconciled" ? "Minutos conciliados" : "Publicados · conciliación pendiente";
}
function minutesNote(p) {
  if(p.minutes_status==="reconciled"&&!p.minutes_note)return "La ficha declara minutos conciliados; las tasas dependen de la compatibilidad de los datos.";
  return p.minutes_note || (typeof p.minutes === "number" ? "La cifra publicada se conserva; falta acreditar su conciliación antes de utilizar tasas por 90 minutos." : "No hay minutos acreditados para calcular tasas por 90 minutos.");
}
function minutesEvidence(parent,p) {
  const urls=[...new Set(Array.isArray(p.minutes_source_urls)?p.minutes_source_urls:[])];
  if (!urls.length) return;
  const links=node("div",undefined,"metric-links minutes-evidence");
  urls.forEach((url,i)=>links.append(link(url,"Evidencia de minutos"+(urls.length>1?" · "+(i+1):""))));parent.append(links);
}

function link(url, label, cls) {
  const safe = sourceURL(url);
  if (!safe) return node("span", label + " · enlace no disponible", cls);
  const a = node("a", label, cls); a.href = safe; a.target = "_blank"; a.rel = "noopener noreferrer"; return a;
}
function button(text, run, cls) { const b = node("button", text, cls); b.type = "button"; b.addEventListener("click", run); return b; }
function empty(text) { return node("p", text, "empty"); }
function team(id) { return state.model.teams.find(t => t.id === id); }
function groupLabel(id) { return state.model.groups.find(g => g.id === id)?.name || "Grupo N/D"; }
function teamName(id) { return team(id)?.name || "Club pendiente de verificar"; }
function playerConflicts(p) {
  const d=state.model.data;
  return [...d.conflicts,...(d.roster_conflicts||[]),...(d.potential_alias_conflicts||[])].filter(c=>c.player_ids?.includes(p.id)||c.roster_player_id===p.id||c.stat_record_id===p.id);
}
function sourceSummary(rows) {
  const counts=new Map();
  for(const p of rows) {const name=typeof p.source_name==="string"&&p.source_name.trim()?p.source_name.trim():"Fuente no identificada";counts.set(name,(counts.get(name)||0)+1);}
  return [...counts].sort(([a],[b])=>a.localeCompare(b,"es")).map(([name,count])=>name+" ("+count+")").join(", ");
}
function statisticsProvenance(rows) {
  const hasRanking=p=>Array.isArray(p.ranking_memberships)&&p.ranking_memberships.length>0;
  const ranked=rows.filter(hasRanking),other=rows.filter(p=>!hasRanking(p));
  const notes=[];
  if(ranked.length)notes.push("Rankings públicos: "+ranked.length+" registros · "+sourceSummary(ranked)+".");
  if(other.length)notes.push("Otros registros estadísticos incorporados: "+other.length+" · "+sourceSummary(other)+".");
  return {ranked,other,summary:notes.join(" ")||"No hay registros estadísticos incorporados."};
}
function sourceLine(parent, url, text, retrieved) {
  const p = node("p", undefined, "source-note"); p.append(link(url, text));
  if (retrieved) p.append(document.createTextNode(" · consulta " + day(retrieved)));
  parent.append(p);
}
function setTeamOptions(select, placeholder, initial = "") {
  select.replaceChildren(new Option(placeholder, ""));
  for (const group of state.model.groups) {
    const opt = node("optgroup"); opt.label = group.name;
    for (const t of state.model.teams.filter(x => x.group === group.id).sort((a,b) => a.name.localeCompare(b.name, "es"))) opt.append(new Option(t.name, t.id));
    select.append(opt);
  }
  if (team(initial)) select.value = initial;
  select.disabled = false;
}
function table(headers) {
  const t = node("table"), head = t.createTHead().insertRow();
  for (const [label, left] of headers) head.append(node("th", label, left ? "left" : ""));
  return {table: t, body: t.createTBody()};
}
function cell(row, value, cls) { const td = row.insertCell(); if (value instanceof Node) td.append(value); else td.textContent = value; if (cls) td.className = cls; return td; }
function metrics(items, cls = "team-metrics") {
  const div = node("div", undefined, cls);
  for (const [label, value, note] of items) {
    const item = node("div", undefined, cls === "kpis" ? "kpi" : "metric-tile");
    if (cls === "kpis") item.append(node("strong", value), node("span", label));
    else item.append(node("span", label), node("strong", value));
    if (note) item.append(node("small", note)); div.append(item);
  }
  return div;
}
function queryUpdate(values, hash) {
  const url = new URL(location.href);
  url.searchParams.set("league", COMPETITION_ID);
  for (const [key,value] of Object.entries(values)) { if (value) url.searchParams.set(key, value); else url.searchParams.delete(key); }
  if (hash) url.hash = hash;
  history.replaceState(null, "", url);
}
function goTeam(id, scroll = true) {
  if (!team(id)) return;
  $("libyaTeam").value = id;
  queryUpdate({team: id, player: null}, "equipos"); renderTeam(); renderStandings();
  if (scroll) $("equipos").scrollIntoView({behavior: "smooth"});
}
function goPlayers(id, scope = "stats") {
  $("libyaPlayerClub").value = id;
  $("libyaPlayerScope").value = scope;
  changeScope(); queryUpdate({team: id, player: null}, "jugadores");
  $("jugadores").scrollIntoView({behavior: "smooth"});
}
function renderStandings() {
  const root = $("libyaStandings"); root.replaceChildren();
  const selectedGroup = $("libyaGroup").value;
  root.style.gridTemplateColumns = selectedGroup ? "1fr" : "";
  for (const group of state.model.groups.filter(g => !selectedGroup || g.id === selectedGroup)) {
    const part = node("div"), title = node("div", undefined, "group-header");
    title.append(node("h3", group.name), node("span", group.team_count + " equipos")); part.append(title);
    const wrap = node("div", undefined, "table-scroll");
    const t = table([["#"], ["Equipo", true], ["PJ"], ["V"], ["E"], ["D"], ["GF"], ["GC"], ["Pts"]]);
    for (const s of state.model.standings.filter(r => r.group === group.id)) {
      const tr = t.body.insertRow(); if ($("libyaTeam").value === s.team_id) tr.className = "selected";
      cell(tr, String(s.rank), "rank"); cell(tr, button(teamName(s.team_id), () => goTeam(s.team_id), "team-link"), "left");
      for (const key of ["played", "won", "drawn", "lost", "goals_for", "goals_against"]) cell(tr, fmt(s[key]));
      const points = cell(tr, fmt(s.points), "points");
      if (s.points_adjustment) {const tag = node("abbr", "*", "adjustment"); tag.title = "Ajuste publicado: " + s.points_adjustment + " puntos"; points.append(tag);}
    }
    wrap.append(t.table); part.append(wrap); root.append(part);
  }
}
function matchList(matches) {
  const div = node("div", undefined, "match-list");
  if (!matches.length) return empty("N/D · No hay resultados de este equipo en la muestra de encuentros incorporada.");
  for (const m of matches) {
    const row = node("div", undefined, "match-row");
    row.append(node("small", day(m.date)), link(m.source_url, teamName(m.home_team_id) + " — " + teamName(m.away_team_id)), node("b", fmt(m.home_goals) + "–" + fmt(m.away_goals)));
    div.append(row);
  }
  return div;
}
function renderTeam() {
  const root = $("libyaTeamDetail"); root.replaceChildren();
  const t = team($("libyaTeam").value); $("libyaPrintTeam").disabled = !t;
  if (!t) {root.append(empty("Elige uno de los 28 equipos o pulsa su nombre en la clasificación.")); return;}
  const s = t.standing, title = node("div", undefined, "team-title");
  const initials = t.name.split(/\s+/).filter(w => !/^(al|sc|sscc|scsc)$/i.test(w)).slice(0,2).map(w => w[0]).join("");
  const avatar = node("span", initials, "team-avatar"); avatar.setAttribute("aria-hidden", "true");
  const heading = node("div"); heading.append(node("h3", t.name), node("p", groupLabel(t.group) + " · " + s.rank + "º · Libia 2026/27")); title.append(avatar, heading); root.append(title);
  root.append(metrics([["Partidos", fmt(s.played)], ["Puntos", fmt(s.points)], ["Victorias", fmt(s.won)], ["Empates", fmt(s.drawn)], ["Goles a favor", fmt(s.goals_for)], ["Goles en contra", fmt(s.goals_against)]]));
  if (s.points_adjustment) root.append(node("p", "La clasificación incorpora un ajuste de " + s.points_adjustment + " puntos para este equipo.", "notice"));
  const columns = node("div", undefined, "detail-grid"), result = node("section"), people = node("section");
  const matches = state.model.matches.filter(m => m.home_team_id === t.id || m.away_team_id === t.id);
  result.append(node("h4", "Resultados documentados · " + matches.length + " encuentros", "subsection-title"), matchList(matches));
  result.append(node("p", "Muestra de partidos publicada por la fuente; el balance superior procede de su clasificación. Próximo partido: N/D en esta captura.", "source-note"));
  const players = state.model.players.filter(p => p.team_id === t.id), roster = state.model.rosterPlayers.filter(p => p.team_id === t.id);
  const rosterInfo = state.model.data.roster_coverage?.find(r => r.team_id === t.id);
  people.append(node("h4", "Jugadores disponibles", "subsection-title"));
  if (players.length) {
    const list = node("div", undefined, "match-list");
    for (const p of filterPlayers(players).slice(0,5)) {
      const row = node("div", undefined, "match-row");
      row.append(node("small", fmt(p.minutes) + " min"), button(p.name, () => {goPlayers(t.id); showPlayer(p);}, "text-button"), node("b", fmt(p.goals) + " G")); list.append(row);
    }
    people.append(list);
  } else people.append(empty("Este club no tiene registros estadísticos incorporados. No significa que carezca de plantilla o estadísticas en otras fuentes."));
  const actions = node("div", undefined, "actions");
  actions.append(button("Ver métricas · " + players.length, () => goPlayers(t.id), "secondary"));
  actions.append(button("Ver plantilla · " + roster.length, () => goPlayers(t.id, "rosters"), "secondary")); people.append(actions);
  if (rosterInfo?.observation) people.append(node("p", rosterInfo.observation, "source-note"));
  if (rosterInfo?.source_url || t.profile_url) sourceLine(people, rosterInfo?.source_url || t.profile_url, "Perfil del club y plantilla en la fuente", rosterInfo?.retrieved_at || t.retrieved_at);
  columns.append(result, people); root.append(columns);
  const unavailable = node("p", "Mapas de calor, red de pases, coordenadas de remates, xG y carriles: N/D para este corte. Los totales de goles no permiten generar esos gráficos.", "source-note"); root.append(unavailable);
  sourceLine(root, s.source_url, "Clasificación · " + s.source_name, s.retrieved_at);
}
function pool() { return state.scope === "rosters" ? state.model.rosterPlayers : state.model.players; }
function updatePositions() {
  const sel = $("libyaPlayerPosition"), old = sel.value;
  sel.replaceChildren(new Option("Todas", ""));
  [...new Set(pool().map(p => p.position).filter(Boolean))].sort().forEach(p => sel.append(new Option(POSITION_LABELS[p] || p,p)));
  sel.append(new Option("Posición N/D", "unknown"));
  if ([...sel.options].some(o => o.value === old)) sel.value = old;
}
function applyPlayers() {
  try {
    state.filtered = filterPlayers(pool(), {query: $("libyaPlayerQuery").value, teamId: $("libyaPlayerClub").value,
      position: $("libyaPlayerPosition").value, minMinutes: $("libyaPlayerMinutes").value, sortBy: $("libyaPlayerSort").value});
    state.page = 0; renderPlayers();
  } catch (e) {
    state.filtered = []; state.page = 0;
    $("libyaPlayerSummary").textContent = e.message; $("libyaPlayers").replaceChildren();
    $("libyaExportPlayers").disabled = true; $("libyaPlayerPrev").disabled = true; $("libyaPlayerNext").disabled = true;
    $("libyaPlayerPage").textContent = "Sin resultados válidos";
  }
}
function changeScope() {
  const next = $("libyaPlayerScope").value;
  if (state.scope !== next) {
    state.scope = next; state.selected.clear(); $("libyaPlayerDetail").hidden = true;
    $("libyaPlayerSort").value = next === "rosters" ? "name" : "goals";
    $("libyaPlayerMinutes").value = ""; renderPlayerComparison();
  }
  updatePositions(); applyPlayers();
}
function renderPlayers() {
  const root = $("libyaPlayers"), rows = state.filtered; root.replaceChildren();
  const pages = Math.max(1, Math.ceil(rows.length/PAGE_SIZE)); state.page = Math.min(state.page, pages-1);
  const unknownMinutes = pool().filter(p => p.minutes === null).length;
  $("libyaPlayerSummary").textContent = rows.length + " registros de " + pool().length + (state.scope === "stats" ? " con métricas publicadas" : " de plantillas documentadas") +
    ($("libyaPlayerMinutes").value !== "" ? " · " + unknownMinutes + " registros con minutos N/D no cumplen un mínimo verificable." : ".");
  $("libyaPlayerCoverage").textContent = state.scope === "stats" ? statisticsProvenance(state.model.players).summary+" "+state.model.counts.playersWithMinutes+" fichas disponen de minutos publicados; su conciliación se indica por separado. Las fichas de proveedores distintos se conservan separadas, aunque coincida el nombre." :
    state.model.rosterPlayers.length + " registros de plantillas consultadas. Los datos biográficos se separan de las fichas estadísticas; coincidencias de nombre entre proveedores no se fusionan automáticamente.";
  const coverageLink=node("a","Ver cobertura por equipo");coverageLink.href="#libyaPlayerCoverageDetails";
  coverageLink.addEventListener("click",()=>{$("libyaPlayerCoverageDetails").open=true;});
  $("libyaPlayerCoverage").append(document.createTextNode(" "),coverageLink);
  const t = table([["Comparar"], ["Jugador",true], ["Club publicado",true], ["Posición",true], ["PJ"], ["Min publicados"], ["G"], ["A"], ["G/90′"]]);
  for (const p of rows.slice(state.page*PAGE_SIZE, (state.page+1)*PAGE_SIZE)) {
    const tr = t.body.insertRow(), check = node("input"); tr.dataset.playerId=p.id;check.type = "checkbox"; check.checked = state.selected.has(p.id);
    check.setAttribute("aria-label", "Comparar " + p.name); check.dataset.playerId = p.id;
    check.addEventListener("change", () => {
      if (check.checked && state.selected.size >= 5) {check.checked = false; $("libyaPlayerSummary").textContent = "Puedes comparar hasta cinco jugadores. Desmarca uno para añadir otro."; return;}
      if (check.checked) state.selected.add(p.id); else state.selected.delete(p.id); renderPlayerComparison();
    });
    cell(tr, check, "check-cell");
    const nameCell = cell(tr, button(p.name, () => showPlayer(p), "player-link"), "left");
    if (p.nationality) nameCell.append(node("small", p.nationality_label || p.nationality, "player-sub"));
    const clubCell=cell(tr, p.team_name || "Club N/D", "left");
    if(playerConflicts(p).length)clubCell.append(node("small","Consultar diferencias en ficha","player-sub"));
    cell(tr, p.position_label || p.position || "N/D", "left");
    for (const key of ["appearances", "minutes", "goals", "assists"]) {
      const metricCell=cell(tr,fmt(p[key]));metricCell.dataset.metric=key;
      if(key==="minutes"&&typeof p.minutes==="number"&&p.minutes_status!=="reconciled") {
        const label=node("small","Pendiente de conciliar","minutes-state");label.title=minutesNote(p);metricCell.append(label);
      }
    }
    const rateCell=cell(tr, fmt(playerRate(p),2));rateCell.dataset.metric="goals_per90";
    if(playerRate(p)===null)rateCell.title="N/D · faltan goles o minutos conciliados para esta tasa.";
  }
  if (rows.length) root.append(t.table); else root.append(empty(state.scope === "rosters" && !pool().length ? "Las plantillas todavía no están incorporadas. Cada ficha de equipo enlaza a su perfil en la fuente." : "No hay jugadores que cumplan estos filtros en la muestra disponible."));
  $("libyaPlayerPrev").disabled = state.page === 0; $("libyaPlayerNext").disabled = state.page >= pages-1;
  $("libyaPlayerPage").textContent = "Página " + (state.page+1) + " / " + pages;
  $("libyaExportPlayers").disabled = !rows.length;
}
function showPlayer(p) {
  const root = $("libyaPlayerDetail"); root.replaceChildren(); root.hidden = false; root.className = "player-profile";
  const title = node("div", undefined, "section-heading"); title.append(node("h3", p.name), button("Cerrar ficha", () => {root.hidden = true; queryUpdate({player:null});}, "text-button")); root.append(title);
  root.append(node("p", (p.team_name || "Club pendiente de verificar") + " · Libia · " + p.season, "section-note"));
  const dl = node("dl");
  for (const [label,value] of [["Posición publicada",p.position_label||p.position||"N/D"], ["Nacionalidad",p.nationality_label||p.nationality||"N/D"], ["Edad publicada",fmt(p.age)], ["Nacimiento",p.date_of_birth ? day(p.date_of_birth):"N/D"], ["Altura (cm)",fmt(p.height_cm)],
    ["Partidos",fmt(p.appearances)], ["Minutos",fmt(p.minutes)], ["Goles",fmt(p.goals)], ["Asistencias",fmt(p.assists)], ["Goles / 90′",fmt(playerRate(p),2)], ["Asistencias / 90′",fmt(playerRate(p,"assists"),2)], ["Pie dominante",p.preferred_foot||"N/D"], ["Contrato vigente","N/D"]]) {
    const div = node("div"); div.append(node("dt",label), node("dd",value)); dl.append(div);
  }
  root.append(dl);
  const minuteState=node("p",minutesLabel(p)+". "+minutesNote(p),"notice minutes-notice");minuteState.dataset.minutesStatus=p.minutes_status||"unavailable";root.append(minuteState);minutesEvidence(root,p);
  const links = node("div", undefined, "metric-links"); links.append(link(p.source_url, "Fuente · " + p.source_name));
  if (p.profile_url && p.profile_url !== p.source_url) links.append(link(p.profile_url,"Ficha del jugador"));
  if (p.team_source_url && p.team_source_url !== p.source_url) links.append(link(p.team_source_url,"Evidencia del club")); root.append(links);
  root.append(node("p", "Consulta " + day(p.retrieved_at) + ". " + (p.observation || "La ficha conserva el alcance de su fuente."), "source-note"));
  for (const conflict of playerConflicts(p)) root.append(node("p", conflict.observation, "notice"));
  queryUpdate({player:p.id,team:p.team_id},"jugadores"); root.focus({preventScroll:true});
}
function renderPlayerComparison() {
  const box = $("libyaPlayerComparison"), root = $("libyaPlayerCompareTable"), bars=$("libyaPlayerCompareBars"), notes=$("libyaPlayerCompareNotes");
  root.replaceChildren();bars.replaceChildren();notes.replaceChildren();
  const selected = pool().filter(p => state.selected.has(p.id)); box.hidden = !selected.length;
  if (!selected.length) return;
  if (selected.length < 2) {root.append(empty("Marca un segundo jugador para ver la comparación.")); return;}
  let comparison;
  try {comparison=compareLeaguePlayers(selected);}
  catch(error) {notes.append(node("p","No se puede construir esta comparación: "+error.message,"notice"));return;}
  const rows=comparison.rows;
  notes.append(node("p",comparison.ratesAvailable ? "Tasas por 90 disponibles: todos los seleccionados tienen minutos positivos con un criterio de cómputo conciliado y un ámbito compatible." : "Goles y asistencias /90: N/D para toda la comparación. Algún jugador carece de minutos positivos con un criterio de cómputo conciliado.",comparison.ratesAvailable?"section-note":"notice"));
  if(comparison.warnings.length) {
    const scope=node("details",undefined,"comparison-minutes-audit"),list=node("ul",undefined,"comparison-warnings");scope.append(node("summary","Alcance de la comparación"));comparison.warnings.forEach(w=>list.append(node("li",w)));scope.append(list);notes.append(scope);
  }
  const detail=node("details",undefined,"comparison-minutes-audit"),list=node("ul");detail.append(node("summary","Estado y evidencia de minutos"));
  for(const p of rows) {const item=node("li");item.append(node("strong",p.name+": "),document.createTextNode(minutesLabel(p)+". "+minutesNote(p)));minutesEvidence(item,p);list.append(item);}
  detail.append(list);notes.append(detail);
  const t = table([["Indicador",true], ...rows.map(p => [p.name])]);
  const specs = [["Club",p=>p.team_name||"N/D"],["Posición",p=>p.position_label||p.position||"N/D"],["Edad publicada",p=>fmt(p.age)],["Partidos",p=>fmt(p.appearances)],["Minutos",p=>fmt(p.minutes)],
    ["Estado de minutos",p=>minutesLabel(p)],["Goles",p=>fmt(p.goals)],["Asistencias",p=>fmt(p.assists)],["Goles / 90′",p=>fmt(p.goals_per90_calculated,2)],["Asistencias / 90′",p=>fmt(p.assists_per90_calculated,2)],
    ["Consulta",p=>day(p.retrieved_at)],["Fuente",p=>link(p.source_url,p.source_name)]];
  for (const [label,read] of specs) {const tr=t.body.insertRow(); cell(tr,label,"left"); for (const p of rows) cell(tr,read(p));}
  root.append(t.table);
  for(const [key,label] of [["appearances","Partidos publicados"],["goals","Goles publicados"],["assists","Asistencias publicadas"]]) {
    const card=node("section",undefined,"compare-row");card.dataset.metric=key;card.append(node("h4",label,"compare-label"));
    const values=rows.map(p=>p[key]).filter(value=>typeof value==="number"&&Number.isFinite(value));
    if(!values.length) {card.append(node("p","N/D · no hay cifras acreditadas para esta métrica.","source-note"));bars.append(card);continue;}
    const scale=Math.max(...values)||1,lines=node("div",undefined,"bars");
    rows.forEach((p,index)=>{
      const item=node("div",undefined,"player-bar-item"),value=p[key],line=node("div",undefined,"bar-row");item.dataset.playerId=p.id;item.append(node("span",p.name,"player-bar-name"));
      if(typeof value==="number"&&Number.isFinite(value)) {
        const track=node("div",undefined,"bar-track"),fill=node("div",undefined,"bar-fill player-color-"+index);fill.style.width=(100*value/scale).toFixed(2)+"%";track.setAttribute("aria-hidden","true");track.append(fill);line.append(track);
      }else line.classList.add("is-missing");
      line.append(node("span",fmt(value),"bar-value"));item.append(line);lines.append(item);
    });
    card.append(lines);bars.append(card);
  }
}
function renderComparison() {
  syncTeamReportAction();
  const share = $("libyaTeamComparisonLink"), selected = selectedTeamPair();
  share.hidden = !selected;
  if (selected) share.href = "./liga-libia.html?" + new URLSearchParams({compareA:selected[0],compareB:selected[1]}) + "#comparar";
  else share.removeAttribute("href");
  if (!teamReportPending) $("libyaTeamReportStatus").textContent = "";
  const root = $("libyaComparison"); root.replaceChildren();
  const a=team($("libyaCompareA").value), b=team($("libyaCompareB").value);
  if (!a || !b) {root.append(empty("Selecciona dos clubes para comparar su rendimiento en la clasificación.")); return;}
  if (a.id===b.id) {root.append(empty("Selecciona dos equipos distintos.")); return;}
  const ma=teamMetrics(a.standing),mb=teamMetrics(b.standing),legend=node("div",undefined,"compare-legend");
  for(const [t,color] of [[a,""],[b,"gold"]]) {const s=node("span");s.append(node("i",undefined,"dot "+color),document.createTextNode(t.name+" · "+groupLabel(t.group)+" · "+t.standing.played+" PJ"));legend.append(s);}
  root.append(legend);
  const reading=node("section",undefined,"comparison-reading");reading.append(node("h3","Lectura del balance"));
  reading.append(node("p",[[a,ma],[b,mb]].map(([t,m])=>t.name+": "+fmt(t.standing.points)+" puntos en "+fmt(t.standing.played)+" PJ · "+fmt(m.points_per_match,2)+" puntos por partido.").join(" ")));
  const exposure=a.standing.played!==b.standing.played?"Los acumulados corresponden a cantidades distintas de partidos. Lee la tasa por partido junto a esa exposición.":"Ambos balances tienen el mismo número de PJ; la muestra de rivales sigue siendo relevante.";
  reading.append(node("p",exposure+(a.group!==b.group?" Son grupos distintos y no comparten necesariamente rivales.":" Comparten grupo, pero pueden haber afrontado rivales diferentes.")+" Estas cifras describen resultados y no acreditan superioridad táctica."));
  if(a.standing.points_adjustment||b.standing.points_adjustment)reading.append(node("p","Los puntos y sus tasas incluyen los ajustes publicados; no equivalen únicamente a puntos obtenidos en el campo.","source-note"));
  for(const t of [a,b])sourceLine(reading,t.standing.source_url,t.name+" · "+t.standing.source_name,t.standing.retrieved_at);
  root.append(reading);
  for (const [key,label,digits] of [["points_per_match","Puntos / partido",2],["goals_for_per_match","Goles a favor / partido",2],["goals_against_per_match","Goles en contra / partido",2],["win_percentage","Victorias (%)",1]]) {
    const row=node("div",undefined,"compare-row"),bars=node("div",undefined,"bars"); row.append(node("span",label,"compare-label"));
    const max=Math.max(ma[key]||0,mb[key]||0,1);
    for (const [value,color,t] of [[ma[key],"",a],[mb[key],"gold",b]]) {
      const line=node("div",undefined,"bar-row");
      if(value!==null) {const track=node("div",undefined,"bar-track"),fill=node("div",undefined,"bar-fill "+color);fill.style.width=Math.max(0,value/max*100)+"%";track.append(fill);track.setAttribute("aria-hidden","true");line.append(track);}
      else line.classList.add("is-missing");
      const num=node("span",fmt(value,digits),"bar-value"); num.setAttribute("aria-label",t.name+": "+fmt(value,digits));line.append(num);bars.append(line);
    }
    row.append(bars);root.append(row);
  }
  const tableRoot=table([["Balance de clasificación",true],[a.name],[b.name]]);
  for(const [k,label] of [["played","PJ"],["won","Victorias"],["drawn","Empates"],["lost","Derrotas"],["goals_for","Goles a favor"],["goals_against","Goles en contra"],["points","Puntos"],["points_adjustment","Ajuste de puntos"]]) {
    const tr=tableRoot.body.insertRow();cell(tr,label,"left");cell(tr,fmt(a.standing[k]));cell(tr,fmt(b.standing[k]));
  }
  const scroll=node("div",undefined,"table-scroll");scroll.append(tableRoot.table);root.append(scroll);
}
function resource(title, kind, description, url, label = "Abrir fuente ↗") {
  const item=node("article",undefined,"resource");item.append(node("span",kind,"tag"),node("h3",title),node("p",description),link(url,label));return item;
}
function renderPlayerCoverage() {
  const coverage=state.playerCoverage,totals=coverage.totals;
  const onlyMissing=$("libyaCoverageMissing").checked;
  const rows=coverage.teams.filter(t=>!onlyMissing||t.stat_records===0).slice().sort((a,b)=>a.name.localeCompare(b.name,"es"));
  $("libyaCoverageTeamsSummary").textContent=totals.teams_with_stats+" de "+totals.teams+" clubes con estadísticas";
  const summary=$("libyaCoverageTotals");summary.replaceChildren();
  const items=[["stat_records","registros con estadísticas"],["published_minutes","con minutos publicados"],["reconciled_minutes","con minutos conciliados"]];
  for(const [index,[key,label]] of items.entries()) {
    if(index)summary.append(document.createTextNode(" · "));
    const value=node("strong",fmt(totals[key]));value.dataset.coverageTotal=key;summary.append(value,document.createTextNode(" "+label));
  }
  const provenance=statisticsProvenance(state.model.players);
  const ranks=[["goals","goleadores"],["assists","asistentes"],["goals_per90","goles por 90′"]].map(([key,label])=>({count:provenance.ranked.filter(p=>p.ranking_memberships.includes(key)).length,label})).filter(row=>row.count>0).map(row=>row.count+" de "+row.label);
  $("libyaCoverageRankings").textContent=provenance.summary+(ranks.length?" Entradas en los rankings: "+ranks.join(", ")+". Un mismo jugador puede aparecer en varias listas.":"")+" Los registros de distintos proveedores no se suman como personas únicas. Las tasas por 90′ permanecen N/D cuando falta conciliar los minutos.";
  $("libyaCoverageRowsSummary").textContent=rows.length+" de "+totals.teams+" clubes"+(onlyMissing?" · sin estadísticas incorporadas":" · "+totals.teams_with_roster+" con registros de plantilla");
  const result=table([["Equipo",true],["Fichas de plantilla"],["Con estadísticas"],["Con minutos publicados"],["Estado de cobertura",true],["Fuentes y consulta",true]]);
  result.table.className="player-coverage-table";result.table.setAttribute("aria-describedby","libyaCoverageCountNote libyaCoverageUnassigned");
  for(const t of rows) {
    const tr=result.body.insertRow();tr.dataset.teamId=t.team_id;
    cell(tr,t.name,"left");
    for(const key of ["roster_records","stat_records","published_minutes"]) {const td=cell(tr,fmt(t[key]));td.dataset.coverageCount=key;}
    const status=cell(tr,node("span",t.stats_status==="partial"?"Estadísticas: muestra parcial":"Estadísticas: no incorporadas","coverage-status"),"left");
    status.append(node("span",t.roster_status==="partial"?"Plantilla: parcial":"Plantilla: no incorporada","coverage-status"));
    const evidence=node("details",undefined,"coverage-evidence");evidence.append(node("summary","Consultar fuentes"));
    evidence.append(node("p",t.retrieved_at?"Última consulta: "+day(t.retrieved_at):"Fecha de consulta no publicada"));
    if(t.roster_note)evidence.append(node("p",t.roster_note));
    const urls=t.source_urls||[];
    if(urls.length) {
      const links=node("ul");
      for(const url of urls) {const item=node("li");let label="Fuente";try{label=new URL(url).hostname.replace(/^www\./,"");}catch{}item.append(link(url,label));links.append(item);}
      evidence.append(links);
    } else evidence.append(node("p","No hay un enlace de cobertura documentado para este equipo."));
    cell(tr,evidence,"left");
  }
  const footer=result.table.createTFoot().insertRow();cell(footer,"Total de clubes mostrados","left");
  for(const key of ["roster_records","stat_records","published_minutes"]) {const td=cell(footer,fmt(rows.reduce((sum,t)=>sum+t[key],0)));td.dataset.coverageCount=key;}
  cell(footer,"","left");cell(footer,"","left");
  $("libyaPlayerCoverageTable").replaceChildren(result.table);
  const count=totals.stats_without_team;
  const notes=[count?count+" registro"+(count===1?" estadístico tiene":"s estadísticos tienen")+" el club pendiente de verificar: "+(count===1?"está incluido":"están incluidos")+" en el total general, pero fuera de las filas por equipo.":"Todos los registros estadísticos están asignados a un club."];
  const rosterCount=totals.rosters_without_team||0;
  if(rosterCount)notes.push(rosterCount+" ficha"+(rosterCount===1?" de plantilla tiene":"s de plantilla tienen")+" el club pendiente de verificar: "+(rosterCount===1?"está incluida":"están incluidas")+" en el total de plantillas, pero fuera de las filas por equipo.");
  notes.push("La fecha de consulta no equivale al último partido incluido.");
  $("libyaCoverageUnassigned").textContent=notes.join(" ");
}
function renderSources() {
  const d=state.model.data;
  $("libyaVideos").replaceChildren();
  for(const v of d.video_resources) $("libyaVideos").append(resource(v.name,(v.season? v.season+" · ":"") + ({broadcaster_channel:"CANAL",official_channel:"CANAL OFICIAL",highlights_aggregator:"VÍDEOS PUBLICADOS",historical_match:"ARCHIVO HISTÓRICO",historical_match_broadcast:"ARCHIVO HISTÓRICO",analysis_program:"ANÁLISIS DE JORNADA",publisher_video_article:"CRÓNICA CON VÍDEO ANUNCIADO",match_highlights:"RESUMEN",full_match:"PUBLICACIÓN DE PARTIDO"}[v.type]||"RECURSO DE VÍDEO"),v.observation,v.url,"Abrir vídeo o canal ↗"));
  const coverage = [["Clasificación",state.model.counts.teams+" equipos · "+state.model.counts.groups+" grupos","Incorporada"],
    ["Resultados",state.model.counts.matches+" encuentros documentados","Muestra parcial"],["Métricas individuales",state.model.counts.players+" registros con métricas","Muestra parcial"],
    ["Plantillas",state.model.rosterPlayers.length+" registros documentados","Cobertura por equipo"],["Eventos espaciales","Pases, remates, mapas y carriles","N/D"],["Vídeo por partido","Sin sincronización verificada","N/D"]];
  $("libyaCoverage").replaceChildren();for(const [name,note,status] of coverage) {const c=node("div",undefined,"coverage-item");c.append(node("strong",name),node("span",note),node("b",status,status==="N/D"?"unavailable":""));$("libyaCoverage").append(c);}
  const sources=$("libyaSources");sources.replaceChildren();
  for(const s of d.resources||[]) sources.append(resource(s.fuente,s.tipo+" · "+s.acceso,s.datos+" "+s.limite,s.url));
  if (!(d.resources||[]).length) for(const s of d.sources) sources.append(resource(s.name,"DATOS", "Consulta "+day(s.retrieved_at),s.url));
  const conflicts=$("libyaConflicts");conflicts.replaceChildren();
  for(const c of [...d.conflicts,...(d.roster_conflicts||[]),...(d.potential_alias_conflicts||[])]) {const a=node("article");a.append(node("p",(c.player_name?c.player_name+": ":"")+c.observation));for(const url of c.source_urls||[]) {let label="Fuente";try{label=new URL(url).hostname.replace(/^www\./,"");}catch{}a.append(link(url,label));}conflicts.append(a);}
}
function wire() {
  $("libyaCoverageMissing").addEventListener("change",renderPlayerCoverage);
  $("libyaGroup").addEventListener("change",renderStandings);
  $("libyaTeam").addEventListener("change",()=>{queryUpdate({team:$("libyaTeam").value,player:null},"equipos");renderTeam();renderStandings();});
  $("libyaPlayerScope").addEventListener("change",changeScope);
  for(const id of ["libyaPlayerClub","libyaPlayerPosition","libyaPlayerSort"]) $(id).addEventListener("change",applyPlayers);
  for(const id of ["libyaPlayerQuery","libyaPlayerMinutes"]) $(id).addEventListener("input",applyPlayers);
  $("libyaPlayerReset").addEventListener("click",()=>{for(const id of ["libyaPlayerClub","libyaPlayerPosition","libyaPlayerQuery","libyaPlayerMinutes"])$(id).value="";applyPlayers();});
  $("libyaPlayerPrev").addEventListener("click",()=>{state.page--;renderPlayers();});
  $("libyaPlayerNext").addEventListener("click",()=>{state.page++;renderPlayers();});
  $("libyaClearPlayers").addEventListener("click",()=>{state.selected.clear();renderPlayerComparison();renderPlayers();});
  for(const id of ["libyaCompareA","libyaCompareB"]) $(id).addEventListener("change",()=>{
    const ids = selectedTeamPair();
    queryUpdate({compareA:ids?.[0] || null,compareB:ids?.[1] || null,player:null},"comparar");
    renderComparison();
  });
  $("libyaPrepareTeamReport").addEventListener("click",()=>{void prepareTeamReport();});
  $("libyaPrintTeam").addEventListener("click",()=>{document.body.classList.add("print-team");window.print();});
  window.addEventListener("afterprint",()=>document.body.classList.remove("print-team"));
  $("libyaExportPlayers").addEventListener("click",()=>{
    const blob=new Blob(["\ufeff",playersCSV(state.filtered)],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=node("a");
    a.href=url;a.download="FA360_Libia_2026-27_"+state.scope+"_"+state.model.asOf+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
}
async function init() {
  try {
    const response=await fetch("./data/verified/libya-2026-27.json?v=20261210-libya-coverage",{cache:"no-store"});
    if(!response.ok)throw Error("No se pudo leer el archivo de liga (HTTP "+response.status+").");
    state.model=buildLeagueModel(await response.json());
    state.playerCoverage=buildPlayerCoverage(state.model.data);
    const m=state.model,params=new URLSearchParams(location.search),requested=params.get("team");
    const initial=m.teams.find(t=>t.id===requested||t.name===requested||t.aliases?.includes(requested))?.id||"";
    $("libyaDate").textContent="Consulta "+day(m.asOf);
    $("libyaStatus").textContent="Captura documentada · "+day(m.asOf)+" · clasificación GSA, contraste Sofascore. Estadísticas incorporadas: "+(sourceSummary(m.players)||"sin registros")+". Actualización mediante nuevas capturas documentadas.";
    const coverage=state.playerCoverage.totals;
    const statsNote=coverage.teams_with_stats+" de "+coverage.teams+" clubes"+(coverage.stats_without_team?" · "+coverage.stats_without_team+" con club pendiente":"");
    const kpis=metrics([["Equipos",String(m.counts.teams),m.counts.groups+" grupos de competición"],["Registros con métricas",String(coverage.stat_records),statsNote],["Registros de plantilla",String(coverage.roster_records),coverage.teams_with_roster+" de "+coverage.teams+" equipos · parcial"],["Resultados incorporados",String(m.counts.matches),"Muestra con fuente y fecha"]],"kpis");
    $("libyaKPIs").replaceChildren(...kpis.childNodes);
    for(const g of m.groups)$("libyaGroup").append(new Option(g.name,g.id));
    setTeamOptions($("libyaTeam"),"Selecciona un equipo",initial);
    setTeamOptions($("libyaPlayerClub"),"Todos los equipos",location.hash==="#jugadores"?initial:"");$("libyaPlayerClub").append(new Option("Club pendiente de verificar","unknown"));
    const comparisonContext = readLibyaTeamComparison(location.search,m.data);
    setTeamOptions($("libyaCompareA"),"Selecciona el equipo A",comparisonContext.present ? comparisonContext.teamIds[0] || "" : initial);
    setTeamOptions($("libyaCompareB"),"Selecciona el equipo B",comparisonContext.teamIds[1] || "");
    $("libyaStandingsSource").append(link(m.data.competition.source_url,"Global Sports Archive"),document.createTextNode(" · consulta "+day(m.asOf)+". * Ajuste de −2 puntos publicado para Al Watan y Shabab Al Ghar, corroborado en "),link("https://www.sofascore.com/football/tournament/libya/premier-league/16641","Sofascore"),document.createTextNode(". Las diferencias con GioScore se documentan al pie."));
    wire();renderStandings();renderTeam();updatePositions();applyPlayers();renderComparison();renderSources();renderPlayerCoverage();
    if (comparisonContext.reason) $("libyaTeamReportStatus").textContent = comparisonContext.reason;
    $("libyaContent").hidden=false;
    const requestedPlayer=params.get("player"),player=[...m.players,...m.rosterPlayers].find(p=>p.id===requestedPlayer);
    if(player && !(comparisonContext.present && location.hash === "#comparar")) {if(m.rosterPlayers.some(p=>p.id===player.id)){$("libyaPlayerScope").value="rosters";changeScope();}showPlayer(player);}
    if(requested&&!initial)$("libyaStatus").textContent+=" El equipo del enlace no pertenece al catálogo de Libia; selecciona uno de sus clubes.";
    if(location.hash && document.getElementById(location.hash.slice(1))) requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
  } catch(e) {
    $("libyaContent").hidden=true;$("libyaDate").textContent="Datos no disponibles";
    $("libyaStatus").classList.add("error");$("libyaStatus").textContent="No se han podido validar los datos de Libia: "+e.message+" Recarga la página para volver a intentarlo.";
  }
}
init();
