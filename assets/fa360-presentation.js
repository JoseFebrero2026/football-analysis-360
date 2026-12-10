/* FOOTBALL ANALYSIS 360° — Portada CSU 14 diciembre 2026.
   Solo datos públicos y procedencia por fuente. Sin ejemplos estadísticos ficticios.
 */
(function(window){
"use strict";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
const URLS=Object.freeze({
 videos:ROOT+"videos/isl-catalog.json",
 players:ROOT+"live/players/rosters/goa.json"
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
  td.colSpan=5;td.textContent=data.message||"Sin partidos finalizados documentados en la fuente.";tr.append(td);table.append(tr);return}
 for(const g of games){
  const tr=document.createElement("tr");
  for(const s of [dateSpanish(g.date),g.home+" – "+g.away,g.homeGoals+"–"+g.awayGoals,g.result]){
   const td=document.createElement("td");td.textContent=String(s);tr.append(td);
  }
  const source=document.createElement("td"),a=document.createElement("a");a.href=g.source_url;a.target="_blank";a.rel="noopener noreferrer";
  a.textContent=new URL(g.source_url).hostname.replace(/^www\./,"")==="indiansuperleague.com"?"ISL oficial":"Resultado";source.append(a);tr.append(source);table.append(tr);
 }
}
let currentEngine=null,currentStore=null,lastResultsConsult=0;
function renderCurrentLeague(state){
 const context=currentEngine.currentResultsContext(state),data=state.data,stats=currentEngine.currentTeam(data,"FC GOA"),button=$("homeResultsRefresh");
 if(button){button.disabled=state.loading;button.textContent=state.loading?"Consultando…":"Volver a consultar resultados";}
 const coverage=$("liveCoverage");coverage.classList.toggle("error",context.warning&&!state.loading);
 put("liveCoverage",context.message);
 if(!stats||!stats.played){
  for(const id of ["liveGames","liveWins","liveDraws","liveLosses"])put(id,"—");
  put("clubVerifiedTag",state.loading?"ISL 2026/27 · consultando":"Resultados · N/D");
  put("leagueAuditNote","No hay un balance verificable de FC Goa en el archivo recibido. Las cifras ausentes no se sustituyen por cero.");
  put("leagueSource","Fuente y fecha de resultados no disponibles.");renderMatches({games:[],message:state.loading?"Consultando resultados…":"N/D · No hay un archivo válido de resultados para FC Goa."});return;
 }
 put("liveGames",stats.played);put("liveWins",stats.wins);put("liveDraws",stats.draws);put("liveLosses",stats.losses);
 put("liveCoverage","Último resultado incluido: "+currentEngine.formatCurrentDay(context.cut)+" · copia consultada "+currentEngine.formatCurrentStamp(context.checkedAt)+". "+context.message);
 put("clubVerifiedTag","Resultados · "+currentEngine.formatCurrentDay(context.cut));
 put("leagueAuditNote","FC Goa · "+stats.played+" partidos incluidos, "+stats.points+" puntos, goles "+stats.goals_for+"–"+stats.goals_against+
  ". Balance calculado de estos marcadores, no posición oficial de liga. Cronologías y estadísticas avanzadas conservan sus propios cortes.");
 const games=currentEngine.latestCurrentMatches(data,"FC GOA",5).map(g=>{
  const home=String(g.home_id)===String(stats.isl_club_id),gf=home?g.home_goals:g.away_goals,ga=home?g.away_goals:g.home_goals;
  return {date:g.date,home:g.home,away:g.away,homeGoals:g.home_goals,awayGoals:g.away_goals,result:gf>ga?"V":gf===ga?"E":"D",source_url:g.source_url};
 });
 renderMatches({games});
 const source=$("leagueSource");source.replaceChildren();
 source.append(document.createTextNode("ISL 2026/27 · resultados incluidos hasta "+currentEngine.formatCurrentDay(context.cut)+
  " · último partido incluido de FC Goa "+currentEngine.formatCurrentDay(games[0]?.date)+
  " · último intento de consulta "+currentEngine.formatCurrentStamp(context.attemptAt)+". "));
 for(const entry of context.sources){const a=document.createElement("a");a.href=entry.url;a.target="_blank";a.rel="noopener noreferrer";
  a.textContent=(entry.provider||"Fuente de resultados")+(entry.verified_at?" · comprobada "+currentEngine.formatCurrentStamp(entry.verified_at):"");source.append(a,document.createTextNode(" · "));}
 if(data.source_results_through&&data.source_results_through!==data.latest_result_date)
  source.append(document.createTextNode("Archivo base hasta "+currentEngine.formatCurrentDay(data.source_results_through)+"; resultados posteriores acreditados en las fichas oficiales enlazadas, con comprobación propia."));
}
async function loadCurrentLeague(engine){
 if(!currentEngine)currentEngine=engine||await import("../fa360/isl-current-results-engine.js?v=20261210-daily-context");
 if(!currentStore)currentStore=currentEngine.createCurrentResultsStore({fetcher:window.fetch?.bind(window)||fetch,includeAdvanced:false,onUpdate:renderCurrentLeague});
 lastResultsConsult=Date.now();await currentStore.refresh();return currentStore.state;
}
function setWatermark(){
 const mark=$("homeWatermark");if(mark)mark.textContent="FA360";
 put("crestSource","Marca independiente FA360 · ISL como liga piloto · FC Goa solo como ejemplo.");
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
 $("homeResultsRefresh")?.addEventListener("click",()=>loadCurrentLeague().catch(e=>showErr("liveCoverage",e.message)));
 document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="visible"&&Date.now()-lastResultsConsult>=15*60*1000)loadCurrentLeague().catch(e=>showErr("liveCoverage",e.message))});
 const actions=[
  [null,loadCurrentLeague,"liveCoverage","No se pueden verificar los resultados diarios de FC Goa. El contador permanece vacío."],
  [URLS.videos,renderVideos,"videoItems","Catálogo de vídeos oficiales inaccesible."],
  [URLS.players,renderRoster,"rosterCoverage","Plantilla no accesible."]
 ];
 Promise.allSettled(actions.map(async ([url,render,id,fail])=>{
   try{if(url===null)await render();else render(await json(url))}catch(e){showErr(id,fail+" "+e.message)}
 }));
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
window.FA360Presentation={teamStats,loadCurrentLeague};
})(window);
