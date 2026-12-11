// Contextual access to the same validated studies from ISL Piloto and Rival.
// This catalog request is independent of each page's results and source loading.
import {validateMatchStudyCatalog} from "./match-study-catalog.js?v=20261210-selectable-study";
import {canonicalStudyTeam,selectTeamStudies,buildTeamStudyLink,buildTeamMatchListLink} from "./team-study-context.js?v=20261211-team-fixtures";

const CATALOG="./data/verified/isl-match-study-catalog.json";
const mounted=new WeakMap();
const formatDay=value=>new Intl.DateTimeFormat("es-ES",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(value+"T12:00:00Z"));
const number=value=>value.toLocaleString("es-ES");

export function readTeamStudyViewContext(doc,origin){
 if(origin==="piloto-isl"){
  const team=doc.getElementById("currentClub");
  return {team:team&&!team.disabled?team.value:"",competition:"IND_1_super-league",season:"2026/27"};
 }
 if(origin==="rival"){
  const team=doc.getElementById("team"),competition=doc.getElementById("competition");
  return {team:team&&!team.disabled?team.value:"",competition:competition&&!competition.disabled?competition.value:"",season:team?.dataset.season||""};
 }
 return {team:"",competition:"",season:""};
}

export function mountTeamStudyAccess(host,{origin=host?.dataset.teamStudyAccess,fetcher=globalThis.fetch,catalogUrl=CATALOG}={}){
 if(mounted.has(host))return mounted.get(host);
 if(!host?.ownerDocument||!["piloto-isl","rival"].includes(origin))throw Error("No hay un contexto válido para los estudios de partido.");
 const doc=host.ownerDocument,win=doc.defaultView||globalThis;
 const make=(tag,text,className)=>{const element=doc.createElement(tag);if(text!==undefined)element.textContent=String(text);if(className)element.className=className;return element};
 const state={catalog:null,error:false,loading:false,sequence:0,destroyed:false,controller:null};
 host.classList.add("team-study-access");host.replaceChildren();
 const heading=make("div",undefined,"tsa-heading"),title=make("div");
 title.append(make("span","DEL PARTIDO AL ANÁLISIS","tsa-eyebrow"),make("h2","Estudios de partido"),make("p","Remates, mapas individuales y preguntas de análisis de los encuentros con evidencia avanzada.","tsa-intro"));
 heading.append(title);host.append(heading);
 const status=make("p","Selecciona un equipo para consultar sus estudios.","tsa-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");host.append(status);
 const matchActions=make("div",undefined,"tsa-match-actions");host.append(matchActions);
 const allMatches=make("a",undefined,"tsa-all-matches");allMatches.hidden=true;matchActions.append(allMatches);
 const multiAnalysis=make("a","Analizar uno o varios partidos","tsa-multi-analysis");multiAnalysis.hidden=true;matchActions.append(multiAnalysis);
 const retry=make("button","Volver a consultar estudios","tsa-retry");retry.type="button";retry.hidden=true;host.append(retry);
 const cards=make("div",undefined,"tsa-cards"),scope=make("p",undefined,"tsa-catalog-scope");host.append(cards,scope);
 function setStatus(kind,message){host.dataset.state=kind;status.textContent=message}
 function card(entry,team){
  const element=make("article",undefined,"tsa-card");element.dataset.studyMatch=entry.id;
  const cap=entry.capabilities,c=entry.coverage,partial=!cap.periods.available||!cap.scoreContext.available||!cap.playerLinks.available;
  const top=make("div",undefined,"tsa-card-top"),date=make("time",formatDay(entry.date),"tsa-date");date.dateTime=entry.date;
  top.append(date,make("span",partial?"Cobertura parcial":"Remates y mapas disponibles","tsa-badge"+(partial?" tsa-partial":"")));
  element.append(top,make("h3",entry.home+" "+entry.score.join("–")+" "+entry.away));
  element.append(make("p","Partido completo · ambos equipos","tsa-match-scope"));
  const counts=make("dl",undefined,"tsa-counts");
  for(const [label,value] of [["Remates localizados",c.shots],["Jugadores con mapa",c.totalPlayers],["Acciones con balón",c.documentedActions]]){
   const item=make("div");item.append(make("dt",label),make("dd",number(value)));counts.append(item);
  }
  element.append(counts);
  const capabilities=make("p",undefined,"tsa-capabilities");
  capabilities.textContent="Mitades: "+(cap.periods.available?"disponibles":"N/D")+" · Marcador por acción: "+(cap.scoreContext.available?"según orden acreditado":"N/D")+" · Remates vinculados a mapas: "+c.linkedShots+"/"+c.shots+".";
  element.append(capabilities);
  if(partial){
   const limits=make("ul",undefined,"tsa-limits");
   if(!cap.periods.available)limits.append(make("li",cap.periods.reason));
   else if(!cap.scoreContext.available)limits.append(make("li",cap.scoreContext.reason));
   if(!cap.playerLinks.available)limits.append(make("li",cap.playerLinks.reason));
   element.append(limits);
  }else element.append(make("p","Los marcadores sin orden acreditado se mantienen N/D. La lectura táctica se contrasta con las acciones.","tsa-limit-note"));
  const open=make("a","Abrir estudio","tsa-open");open.href=buildTeamStudyLink(entry,team,origin);
  open.setAttribute("aria-label","Abrir estudio de "+entry.home+"–"+entry.away+" · "+formatDay(entry.date));element.append(open);
  return element;
 }
 function render(){
  if(state.destroyed)return;
  const context=readTeamStudyViewContext(doc,origin);
  // Rebuild from the current controls even if a catalog response arrives late.
  cards.replaceChildren();scope.textContent="";retry.hidden=true;retry.disabled=state.loading;
  allMatches.hidden=true;allMatches.textContent="";allMatches.removeAttribute("href");delete allMatches.dataset.allTeamMatches;
  multiAnalysis.hidden=true;multiAnalysis.removeAttribute("href");delete multiAnalysis.dataset.teamMultiAnalysis;
  host.setAttribute("aria-busy",String(state.loading));delete host.dataset.team;
  if(context.competition!=="IND_1_super-league"||context.season!=="2026/27"){
   setStatus("not-supported","N/D · Los estudios de este catálogo corresponden a la ISL 2026/27. Elige esa competición y temporada para consultarlos.");return;
  }
  const team=canonicalStudyTeam(context.team);
  if(team){
   allMatches.textContent="Ver todos los partidos de "+team;allMatches.href=buildTeamMatchListLink(team,origin);
   allMatches.dataset.allTeamMatches=team;allMatches.hidden=false;host.dataset.team=team;
   multiAnalysis.href="./analisis-partidos.html?"+new URLSearchParams({league:"IND_1_super-league",season:"2026/27",team,mode:"all",studyTeam:team,studyFrom:origin});
   multiAnalysis.dataset.teamMultiAnalysis=team;multiAnalysis.hidden=false;
  }
  if(state.error){setStatus("error",(context.team?"":"Selecciona un equipo para consultar sus estudios. ")+"No se pudo consultar el catálogo de estudios. Puedes reintentarlo; los resultados del equipo mantienen su propia consulta.");retry.hidden=false;return}
  if(!context.team){setStatus("select-team","Selecciona un equipo para consultar sus estudios de partido.");return}
  if(state.loading){setStatus("loading","Consultando los estudios disponibles para "+context.team+"…");return}
  if(!state.catalog){setStatus("error","No se pudo consultar el catálogo de estudios. Puedes reintentarlo; los resultados del equipo mantienen su propia consulta.");retry.hidden=false;return}
  const selection=selectTeamStudies(state.catalog,context);host.dataset.team=selection.team||"";
  if(!selection.matches.length){setStatus("unavailable",selection.team?"N/D · No hay estudios con remates localizados para "+selection.team+" en este catálogo. Los mapas individuales tienen su propia cobertura en el análisis del equipo.":selection.reason||"Selecciona un equipo reconocido de la ISL.");return}
  setStatus("ready",selection.matches.length+(selection.matches.length===1?" estudio disponible de ":" estudios disponibles de ")+selection.team+" · ISL 2026/27.");
  for(const entry of selection.matches)cards.append(card(entry,selection.team));
  scope.textContent="Los recuentos de cada tarjeta incluyen a ambos equipos del encuentro. Estas muestras conservan la fecha indicada; no equivalen a toda la temporada ni necesariamente al último partido del club. Catálogo revisado el "+formatDay(state.catalog.updatedAt)+".";
 }
 async function refresh(){
  const sequence=++state.sequence;state.controller?.abort();state.controller=new AbortController();state.catalog=null;state.error=false;state.loading=true;render();
  try{
   const response=await fetcher(catalogUrl,{cache:"no-store",signal:state.controller.signal});
   if(sequence!==state.sequence||state.destroyed)return;
   if(!response.ok)throw Error("Catálogo no disponible.");
   const catalog=validateMatchStudyCatalog(await response.json());
   if(sequence!==state.sequence||state.destroyed)return;
   state.catalog=catalog;
  }catch(_){if(sequence!==state.sequence||state.destroyed)return;state.catalog=null;state.error=true}
  finally{if(sequence===state.sequence&&!state.destroyed){state.loading=false;render()}}
 }
 const controls=(origin==="piloto-isl"?[doc.getElementById("currentClub")]:[doc.getElementById("competition"),doc.getElementById("team")]).filter(Boolean);
 for(const control of controls)control.addEventListener("change",render);
 // The existing pages fill options and certify data-season asynchronously.
 // Observe those controls, not the report, so our own rendering cannot loop.
 const observer=typeof win.MutationObserver==="function"?new win.MutationObserver(render):null;
 for(const control of controls)observer?.observe(control,{childList:true,subtree:true,attributes:true,attributeFilter:["disabled","data-season","selected","value"]});
 retry.addEventListener("click",refresh);
 const api={refresh,render,destroy(){state.destroyed=true;state.sequence++;state.controller?.abort();observer?.disconnect();for(const control of controls)control.removeEventListener("change",render);retry.removeEventListener("click",refresh);mounted.delete(host);host.replaceChildren();delete host.dataset.team;delete host.dataset.state;host.removeAttribute("aria-busy")}};
 mounted.set(host,api);void refresh();return api;
}

if(typeof document!=="undefined"){
 const boot=()=>{for(const host of document.querySelectorAll("[data-team-study-access]"))mountTeamStudyAccess(host)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
}
