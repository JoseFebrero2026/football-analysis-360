import {COMPETITION_ID, POSITION_LABELS, buildLeagueModel, filterPlayers, teamMetrics, playerRate, playersCSV, sourceURL} from "./libya-league-engine.js";

const $ = id => document.getElementById(id);
const node = (tag, text, cls) => {const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e;};
const fmt = (v, digits = 0) => typeof v === "number" && Number.isFinite(v) ? v.toLocaleString("es-ES", {maximumFractionDigits: digits}) : "N/D";
const day = value => /^\d{4}-\d{2}-\d{2}/.test(value || "") ? value.slice(0,10).split("-").reverse().join("/") : "Fecha no publicada";
const state = {model: null, filtered: [], page: 0, selected: new Set(), scope: "stats"};
const PAGE_SIZE = 20;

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
  } else people.append(empty("Este club no tiene jugadores en la muestra de rankings importada. No significa que carezca de plantilla o estadísticas en otras fuentes."));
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
  $("libyaPlayerCoverage").textContent = state.scope === "stats" ? state.model.counts.players + " jugadores recogidos en los rankings públicos de GioScore. " + state.model.counts.playersWithMinutes + " disponen de minutos publicados. Los ceros se muestran únicamente cuando la fuente los publica." :
    state.model.rosterPlayers.length + " registros de plantillas consultadas. Los datos biográficos se separan de los rankings estadísticos; coincidencias de nombre entre proveedores no se fusionan automáticamente.";
  const t = table([["Comparar"], ["Jugador",true], ["Club publicado",true], ["Posición",true], ["PJ"], ["Min"], ["G"], ["A"], ["G/90′"]]);
  for (const p of rows.slice(state.page*PAGE_SIZE, (state.page+1)*PAGE_SIZE)) {
    const tr = t.body.insertRow(), check = node("input"); check.type = "checkbox"; check.checked = state.selected.has(p.id);
    check.setAttribute("aria-label", "Comparar " + p.name); check.dataset.playerId = p.id;
    check.addEventListener("change", () => {
      if (check.checked && state.selected.size >= 4) {check.checked = false; $("libyaPlayerSummary").textContent = "Puedes comparar hasta cuatro jugadores. Desmarca uno para añadir otro."; return;}
      if (check.checked) state.selected.add(p.id); else state.selected.delete(p.id); renderPlayerComparison();
    });
    cell(tr, check, "check-cell");
    const nameCell = cell(tr, button(p.name, () => showPlayer(p), "player-link"), "left");
    if (p.nationality) nameCell.append(node("small", p.nationality_label || p.nationality, "player-sub"));
    const clubCell=cell(tr, p.team_name || "Club N/D", "left");
    if(playerConflicts(p).length)clubCell.append(node("small","Consultar diferencias en ficha","player-sub"));
    cell(tr, p.position_label || p.position || "N/D", "left");
    for (const key of ["appearances", "minutes", "goals", "assists"]) cell(tr, fmt(p[key]));
    cell(tr, fmt(playerRate(p),2));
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
  const links = node("div", undefined, "metric-links"); links.append(link(p.source_url, "Fuente · " + p.source_name));
  if (p.profile_url && p.profile_url !== p.source_url) links.append(link(p.profile_url,"Ficha del jugador"));
  if (p.team_source_url && p.team_source_url !== p.source_url) links.append(link(p.team_source_url,"Evidencia del club")); root.append(links);
  root.append(node("p", "Consulta " + day(p.retrieved_at) + ". " + (p.observation || "La ficha conserva el alcance de su fuente."), "source-note"));
  for (const conflict of playerConflicts(p)) root.append(node("p", conflict.observation, "notice"));
  queryUpdate({player:p.id,team:p.team_id},"jugadores"); root.focus({preventScroll:true});
}
function renderPlayerComparison() {
  const box = $("libyaPlayerComparison"), root = $("libyaPlayerCompareTable"); root.replaceChildren();
  const rows = pool().filter(p => state.selected.has(p.id)); box.hidden = !rows.length;
  if (!rows.length) return;
  if (rows.length < 2) {root.append(empty("Marca un segundo jugador para ver la comparación.")); return;}
  const t = table([["Indicador",true], ...rows.map(p => [p.name])]);
  const specs = [["Club",p=>p.team_name||"N/D"],["Posición",p=>p.position_label||p.position||"N/D"],["Edad publicada",p=>fmt(p.age)],["Partidos",p=>fmt(p.appearances)],["Minutos",p=>fmt(p.minutes)],
    ["Goles",p=>fmt(p.goals)],["Asistencias",p=>fmt(p.assists)],["Goles / 90′",p=>fmt(playerRate(p),2)],["Asistencias / 90′",p=>fmt(playerRate(p,"assists"),2)],
    ["Consulta",p=>day(p.retrieved_at)],["Fuente",p=>link(p.source_url,p.source_name)]];
  for (const [label,read] of specs) {const tr=t.body.insertRow(); cell(tr,label,"left"); for (const p of rows) cell(tr,read(p));}
  root.append(t.table);
}
function renderComparison() {
  const root = $("libyaComparison"); root.replaceChildren();
  const a=team($("libyaCompareA").value), b=team($("libyaCompareB").value);
  if (!a || !b) {root.append(empty("Selecciona dos clubes para comparar su rendimiento en la clasificación.")); return;}
  if (a.id===b.id) {root.append(empty("Selecciona dos equipos distintos.")); return;}
  const ma=teamMetrics(a.standing),mb=teamMetrics(b.standing),legend=node("div",undefined,"compare-legend");
  for(const [t,color] of [[a,""],[b,"gold"]]) {const s=node("span");s.append(node("i",undefined,"dot "+color),document.createTextNode(t.name+" · "+groupLabel(t.group)+" · "+t.standing.played+" PJ"));legend.append(s);}
  root.append(legend);
  for (const [key,label,digits] of [["points_per_match","Puntos / partido",2],["goals_for_per_match","Goles a favor / partido",2],["goals_against_per_match","Goles en contra / partido",2],["win_percentage","Victorias (%)",1]]) {
    const row=node("div",undefined,"compare-row"),bars=node("div",undefined,"bars"); row.append(node("span",label,"compare-label"));
    const max=Math.max(ma[key]||0,mb[key]||0,1);
    for (const [value,color,t] of [[ma[key],"",a],[mb[key],"gold",b]]) {
      const line=node("div",undefined,"bar-row"),track=node("div",undefined,"bar-track"),fill=node("div",undefined,"bar-fill "+color);
      fill.style.width=value===null?"0%":Math.max(0,value/max*100)+"%";track.append(fill); track.setAttribute("aria-hidden","true");
      const num=node("span",fmt(value,digits),"bar-value"); num.setAttribute("aria-label",t.name+": "+fmt(value,digits));line.append(track,num);bars.append(line);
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
function renderSources() {
  const d=state.model.data;
  $("libyaVideos").replaceChildren();
  for(const v of d.video_resources) $("libyaVideos").append(resource(v.name,(v.season? v.season+" · ":"") + ({broadcaster_channel:"CANAL",official_channel:"CANAL OFICIAL",highlights_aggregator:"VÍDEOS PUBLICADOS",historical_match:"ARCHIVO HISTÓRICO",historical_match_broadcast:"ARCHIVO HISTÓRICO",analysis_program:"ANÁLISIS DE JORNADA",publisher_video_article:"CRÓNICA CON VÍDEO ANUNCIADO",match_highlights:"RESUMEN",full_match:"PUBLICACIÓN DE PARTIDO"}[v.type]||"RECURSO DE VÍDEO"),v.observation,v.url,"Abrir vídeo o canal ↗"));
  const coverage = [["Clasificación",state.model.counts.teams+" equipos · "+state.model.counts.groups+" grupos","Incorporada"],
    ["Resultados",state.model.counts.matches+" encuentros documentados","Muestra parcial"],["Métricas individuales",state.model.counts.players+" jugadores de rankings","Muestra parcial"],
    ["Plantillas",state.model.rosterPlayers.length+" registros documentados","Cobertura por equipo"],["Eventos espaciales","Pases, remates, mapas y carriles","N/D"],["Vídeo por partido","Sin sincronización verificada","N/D"]];
  $("libyaCoverage").replaceChildren();for(const [name,note,status] of coverage) {const c=node("div",undefined,"coverage-item");c.append(node("strong",name),node("span",note),node("b",status,status==="N/D"?"unavailable":""));$("libyaCoverage").append(c);}
  const sources=$("libyaSources");sources.replaceChildren();
  for(const s of d.resources||[]) sources.append(resource(s.fuente,s.tipo+" · "+s.acceso,s.datos+" "+s.limite,s.url));
  if (!(d.resources||[]).length) for(const s of d.sources) sources.append(resource(s.name,"DATOS", "Consulta "+day(s.retrieved_at),s.url));
  const conflicts=$("libyaConflicts");conflicts.replaceChildren();
  for(const c of [...d.conflicts,...(d.roster_conflicts||[]),...(d.potential_alias_conflicts||[])]) {const a=node("article");a.append(node("p",(c.player_name?c.player_name+": ":"")+c.observation));for(const url of c.source_urls||[]) {let label="Fuente";try{label=new URL(url).hostname.replace(/^www\./,"");}catch{}a.append(link(url,label));}conflicts.append(a);}
}
function wire() {
  $("libyaGroup").addEventListener("change",renderStandings);
  $("libyaTeam").addEventListener("change",()=>{queryUpdate({team:$("libyaTeam").value,player:null},"equipos");renderTeam();renderStandings();});
  $("libyaPlayerScope").addEventListener("change",changeScope);
  for(const id of ["libyaPlayerClub","libyaPlayerPosition","libyaPlayerSort"]) $(id).addEventListener("change",applyPlayers);
  for(const id of ["libyaPlayerQuery","libyaPlayerMinutes"]) $(id).addEventListener("input",applyPlayers);
  $("libyaPlayerReset").addEventListener("click",()=>{for(const id of ["libyaPlayerClub","libyaPlayerPosition","libyaPlayerQuery","libyaPlayerMinutes"])$(id).value="";applyPlayers();});
  $("libyaPlayerPrev").addEventListener("click",()=>{state.page--;renderPlayers();});
  $("libyaPlayerNext").addEventListener("click",()=>{state.page++;renderPlayers();});
  $("libyaClearPlayers").addEventListener("click",()=>{state.selected.clear();renderPlayerComparison();renderPlayers();});
  for(const id of ["libyaCompareA","libyaCompareB"]) $(id).addEventListener("change",renderComparison);
  $("libyaPrintTeam").addEventListener("click",()=>{document.body.classList.add("print-team");window.print();});
  window.addEventListener("afterprint",()=>document.body.classList.remove("print-team"));
  $("libyaExportPlayers").addEventListener("click",()=>{
    const blob=new Blob(["\ufeff",playersCSV(state.filtered)],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=node("a");
    a.href=url;a.download="FA360_Libia_2026-27_"+state.scope+"_"+state.model.asOf+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  });
}
async function init() {
  try {
    const response=await fetch("./data/verified/libya-2026-27.json",{cache:"no-cache"});
    if(!response.ok)throw Error("No se pudo leer el archivo de liga (HTTP "+response.status+").");
    state.model=buildLeagueModel(await response.json());
    const m=state.model,params=new URLSearchParams(location.search),requested=params.get("team");
    const initial=m.teams.find(t=>t.id===requested||t.name===requested||t.aliases?.includes(requested))?.id||"";
    $("libyaDate").textContent="Consulta "+day(m.asOf);
    $("libyaStatus").textContent="Captura documentada · "+day(m.asOf)+" · clasificación GSA, contraste Sofascore y métricas GioScore. Actualización mediante nuevas capturas verificadas.";
    const rosterTeams=new Set(m.rosterPlayers.map(p=>p.team_id).filter(Boolean)).size;
    const kpis=metrics([["Equipos",String(m.counts.teams),m.counts.groups+" grupos de competición"],["Jugadores con métricas",String(m.counts.players),m.counts.playersWithMinutes+" con minutos publicados"],["Registros de plantilla",String(m.counts.rosterPlayers),rosterTeams+" de "+m.counts.teams+" equipos · parcial"],["Resultados incorporados",String(m.counts.matches),"Muestra con fuente y fecha"]],"kpis");
    $("libyaKPIs").replaceChildren(...kpis.childNodes);
    for(const g of m.groups)$("libyaGroup").append(new Option(g.name,g.id));
    setTeamOptions($("libyaTeam"),"Selecciona un equipo",initial);
    setTeamOptions($("libyaPlayerClub"),"Todos los equipos",location.hash==="#jugadores"?initial:"");$("libyaPlayerClub").append(new Option("Club pendiente de verificar","unknown"));
    setTeamOptions($("libyaCompareA"),"Selecciona el equipo A",initial);setTeamOptions($("libyaCompareB"),"Selecciona el equipo B");
    $("libyaStandingsSource").append(link(m.data.competition.source_url,"Global Sports Archive"),document.createTextNode(" · consulta "+day(m.asOf)+". * Ajuste de −2 puntos publicado para Al Watan y Shabab Al Ghar, corroborado en "),link("https://www.sofascore.com/football/tournament/libya/premier-league/16641","Sofascore"),document.createTextNode(". Las diferencias con GioScore se documentan al pie."));
    wire();renderStandings();renderTeam();updatePositions();applyPlayers();renderComparison();renderSources();
    $("libyaContent").hidden=false;
    const requestedPlayer=params.get("player"),player=[...m.players,...m.rosterPlayers].find(p=>p.id===requestedPlayer);
    if(player) {if(m.rosterPlayers.some(p=>p.id===player.id)){$("libyaPlayerScope").value="rosters";changeScope();}showPlayer(player);}
    if(requested&&!initial)$("libyaStatus").textContent+=" El equipo del enlace no pertenece al catálogo de Libia; selecciona uno de sus clubes.";
    if(location.hash && document.getElementById(location.hash.slice(1))) requestAnimationFrame(()=>document.getElementById(location.hash.slice(1))?.scrollIntoView());
  } catch(e) {
    $("libyaContent").hidden=true;$("libyaDate").textContent="Datos no disponibles";
    $("libyaStatus").classList.add("error");$("libyaStatus").textContent="No se han podido validar los datos de Libia: "+e.message+" Recarga la página para volver a intentarlo.";
  }
}
init();
