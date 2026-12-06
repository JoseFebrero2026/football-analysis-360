/* FOOTBALL ANALYSIS 360° — Portada CSU 14 diciembre 2026.
   Solo datos públicos y procedencia por fuente. Sin ejemplos estadísticos ficticios.
 */
(function(window){
"use strict";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
const URLS=Object.freeze({
 leagues:ROOT+"live/leagues/IND_1_super-league.json",
 history:ROOT+"historic/isl-2021-22/teams.json",
 videos:ROOT+"videos/isl-catalog.json",
 players:ROOT+"live/players/rosters/goa.json",
 official:"./data/verified/fc-goa-isl-2026-12-06.json"
});
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function put(id,v){if($(id))$(id).textContent=String(v)}
function showErr(id,reason){const e=$(id);if(!e)return;e.textContent="No disponible · "+reason;e.classList.add("error");}
async function json(url){
 const response=await fetch(url,{cache:"no-store"});
 if(!response.ok)throw Error("Fuente HTTP "+response.status);
 return response.json();
}
function teamStats(snapshot,name){
 if(!snapshot||snapshot.schema!=="fa360.league-v1"||snapshot.season!=="2026/27"||!Array.isArray(snapshot.matches))return null;
 const matches=snapshot.matches.filter(m=>(m.home===name||m.away===name)&&
  typeof m.home_goals==="number"&&typeof m.away_goals==="number");
 const scores=matches.map(m=>{
  const home=m.home===name;
  const our=home?m.home_goals:m.away_goals,opp=home?m.away_goals:m.home_goals;
  return {date:m.date,home:m.home,away:m.away,homeGoals:m.home_goals,awayGoals:m.away_goals,
   result:our>opp?"V":our===opp?"E":"D"};
 });
 return {played:scores.length,wins:scores.filter(x=>x.result==="V").length,
  draws:scores.filter(x=>x.result==="E").length,losses:scores.filter(x=>x.result==="D").length,
  games:scores.sort((a,b)=>String(b.date||"").localeCompare(String(a.date||""))),
  source:snapshot.provenance,updated:snapshot.updated_at};
}
function dateSpanish(value){
 if(!/^\d{4}-\d\d-\d\d/.test(String(value||"")))return "Fecha no disponible";
 const m=String(value).slice(0,10).split("-");
 return m[2]+"/"+m[1]+"/"+m[0];
}
function renderMatches(data){
 const table=$("matchRows");table.replaceChildren();
 const games=data.games.slice(0,5);
 if(!games.length){const tr=document.createElement("tr");const td=document.createElement("td");
  td.colSpan=4;td.textContent="Sin partidos finalizados documentados en la fuente.";tr.append(td);table.append(tr);return}
 for(const g of games){
  const tr=document.createElement("tr");
  for(const s of [dateSpanish(g.date),g.home+" – "+g.away,g.homeGoals+"–"+g.awayGoals,g.result]){
   const td=document.createElement("td");td.textContent=String(s);tr.append(td);
  }table.append(tr);
 }
}
function renderLeague(audit){
 if(!audit?.ok||!audit.verified)throw Error(audit?.reason||"Conciliación no verificada");
 const stats=audit.verified;
 put("liveGames",stats.played);put("liveWins",stats.wins);
 put("liveDraws",stats.draws);put("liveLosses",stats.losses);
 put("liveCoverage","Clasificación ISL oficial a "+dateSpanish(audit.cut)+
  " · Archivo automático: "+audit.archive.played+" partidos · "+audit.added+
  " resultado"+(audit.added===1?"":"s")+" incorporado"+(audit.added===1?"":"s")+
  " tras contraste. No representa encuentros posteriores a esa fecha.");
 put("leagueSource","ISL 2026/27 · clasificación oficial contrastada ("+
  stats.played+" partidos, "+stats.points+" puntos, goles "+stats.goals_for+"–"+
  stats.goals_against+") · "+
  "Archivo automático de "+dateSpanish(audit.archived_at)+". Sólo resultados de liga.");
 const games=[...audit.records].sort((a,b)=>String(b.date).localeCompare(String(a.date)))
  .map(g=>({date:g.date,home:g.home,away:g.away,homeGoals:g.home_goals,awayGoals:g.away_goals,result:g.result}));
 renderMatches({games});
 const link=$("officialSourceLink");if(link)link.href=audit.source;
 const label=$("clubVerifiedTag");if(label)label.textContent="ISL oficial · "+dateSpanish(audit.cut);
 const status=$("leagueAuditNote");
 if(status)status.textContent="Verificación cruzada: "+stats.played+" partidos oficiales; "+
  audit.archive.played+" en el almacén; "+audit.added+" resultado"+
  (audit.added===1?"":"s")+" añadido"+(audit.added===1?"":"s")+
  ". Fuente y fecha siempre visibles. No incluye copas ni amistosos.";
}
async function loadReconciledLeague(){
 const [league,official]=await Promise.all([json(URLS.leagues),json(URLS.official)]);
 const audit=window.FA360LeagueAudit?.audit?.(league,official,"FC GOA");
 if(!audit?.ok)throw Error(audit?.reason||"Auditoría de liga no disponible");
 renderLeague(audit);
}
function setWatermark(){
 const theme=window.FA360ClubTheme?.identify?.("IND_1_super-league","FC GOA");
 if(!theme?.crest){const mark=$("homeWatermark");if(mark)mark.textContent="FC GOA";
  put("crestSource","Escudo no disponible. Identidad tipográfica alternativa.");return}
 const img=new Image();img.src=theme.crest;img.alt="";img.setAttribute("aria-hidden","true");img.decoding="async";
 const mark=$("homeWatermark");mark.replaceChildren(img);
 const crest=$("clubCrest");crest.src=theme.crest;crest.hidden=false;
 const nav=$("navCrest");nav.src=theme.crest;nav.hidden=false;
 put("crestSource","Escudo: recurso FC Goa ya guardado en la biblioteca FA360.");
}
function renderPitch(data){
 const target=$("previewPitch");
 const team=data?.teams?.find(x=>x.team==="Goa"&&x.season==="2021/22");
 if(!team||data.season!=="2021/22"||data.schema!=="fa360.spatial-season-summary-v1")
  throw Error("Eventos históricos no contrastables");
 const valid=window.FA360ThreeLanePitch?.render?.(target,team.progression_lanes,team.progressions,team.matches,document,team.team);
 if(!valid)throw Error("Totales de carriles incoherentes");
 put("pitchScope","Goa · ISL 2021/22 · "+team.matches+" partidos · "+team.progressions+
 " progresiones de eventos StatsBomb. Ejemplo histórico; no representa el equipo actual.");
}
function renderVideos(data){
 const root=$("videoItems");root.replaceChildren();
 if(data?.schema!=="fa360.video-links-v1"||data.status!=="ok"||!Array.isArray(data.items))throw Error("Catálogo oficial no verificable");
 const links=data.items.filter(x=>x?.url?.startsWith("https://www.youtube.com/watch?v=")&&
   x.channel==="Indian Super League official"&&x.metadata_reverified_at).slice(0,3);
 if(!links.length){showErr("videoItems","sin enlaces oficiales verificados");return}
 for(const v of links){
  const a=document.createElement("a");a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";
  const name=document.createElement("strong");name.textContent=v.title;
  const small=document.createElement("small");small.textContent="ISL oficial · "+dateSpanish(v.published)+
   " · enlace externo, no alojamos ni editamos el vídeo";
  a.append(name,small);root.append(a);
 }
 put("videosSource","Fuente: canal oficial ISL en YouTube · "+data.items.length+" enlaces archivados · corte "+dateSpanish(data.updated_at));
}
function renderRoster(data){
 if(data?.schema!=="fa360.club-roster-snapshot-v1"||data.team!=="FC GOA")throw Error("Origen de plantilla incorrecto");
 const verified=data.players?.length||0;
 put("rosterCount",verified+" nombres registrados");
 put("rosterCoverage",(data.with_individual_metrics||0)+" con métricas individuales verificadas; no se generan radares sin datos.");
}
function boot(){
 setWatermark();
 const actions=[
  [null,loadReconciledLeague,"liveCoverage","No se puede confirmar la clasificación oficial de FC Goa. El contador permanece vacío."],
  [URLS.history,renderPitch,"previewPitch","Eventos espaciales históricos no disponibles."],
  [URLS.videos,renderVideos,"videoItems","Catálogo de vídeos oficiales inaccesible."],
  [URLS.players,renderRoster,"rosterCoverage","Plantilla no accesible."]
 ];
 Promise.allSettled(actions.map(async ([url,render,id,fail])=>{
   try{if(url===null)await render();else render(await json(url))}catch(e){showErr(id,fail+" "+e.message)}
 }));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
window.FA360Presentation={teamStats};
})(window);
