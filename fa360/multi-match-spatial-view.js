import {loadSpatialEvidence} from "./isl-team-tactics.js?v=1227";
import {addRecovered,agrees,spatialFixture} from "./isl-recovered-grids.js?v=1227";
import {fromReports} from "./isl-summary.js";
import {shotCode,shotSet,shotControl,shotCaption} from "./isl-shot-filter.js?v=20261217-1";
let targetOnly=false;
import {buildSpatialSelectionIndex, selectSpatialMatches, aggregateSpatialSelection} from "./multi-match-spatial-engine.js?v=1227";
import {enrichSpatialSelection,attackingThirdLaneActivity} from "./isl-advanced-spatial-engine.js?v=1227";
import {validatePlayerMapCatalog, validatePlayerMapEvidence} from "./isl-player-map-catalog.js?v=20261210-player-map-coverage";
import {validateMatchStudyCatalog} from "./match-study-catalog.js?v=20261210-selectable-study";
import {CURRENT_RESULTS_URLS, validateCurrentResults, validateCurrentStatus, currentResultsContext, formatCurrentStamp} from "./isl-current-results-engine.js";
import {STUDY_SCHEDULE_URL, validateStudySchedule} from "./match-study-fixtures.js?v=20261211-team-fixtures";
import {canonicalStudyTeam, readStudyTeamRoute} from "./team-study-context.js?v=20261211-multi-scope";
import {ANALYSIS_COMPETITIONS, getAnalysisCompetition} from "./analysis-competition-catalog.js?v=20261211-competition-scope";

const INDIA="IND_1_super-league", LIBYA="LBY_1_premier-league", SEASON="2026/27", ARCHIVE_SEASON="2021/22";
const archiveURL="./warehouse-season.html?"+new URLSearchParams({season:ARCHIVE_SEASON,from:"season-selector"});
const EMPTY_INDEX=buildSpatialSelectionIndex();
const MAP_CATALOG="./data/verified/isl-player-map-catalog.json", STUDY_CATALOG="./data/verified/isl-match-study-catalog.json";
const NS="http://www.w3.org/2000/svg", byId=id=>document.getElementById(id);
const make=(tag,text,className)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=String(text);if(className)node.className=className;return node};
const svg=(tag,attrs={})=>{const node=document.createElementNS(NS,tag);for(const [key,value] of Object.entries(attrs))node.setAttribute(key,String(value));return node};
const number=(value,places=0)=>Number.isFinite(value)?value.toLocaleString("es-ES",{maximumFractionDigits:places}):"N/D";
const day=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value)?value.slice(8)+"/"+value.slice(5,7)+"/"+value.slice(2,4):"Fecha N/D";
const option=(select,value,label)=>{const node=make("option",label);node.value=value;select.append(node)};
const state={...readRoute(),index:null,mapCatalog:null,studyCatalog:null,results:null,schedule:null,resultStatus:null,baseWarnings:[],baseLoading:false,
 selection:null,model:null,playerKey:"",selectedShotId:"",selectedPassingMatch:"",bundle:null,evidenceFailures:[],evidenceVersion:0,baseVersion:0,controller:null,baseController:null,mapCache:new Map(),spatialCache:new Map()};

function readRoute(){
 const params=new URLSearchParams(location.search), keys=["league","season","team","mode","matches","mapBasis"];
 let routeError=location.search.length>8192||keys.some(key=>params.getAll(key).length>1)?"El enlace contiene una selección duplicada o no válida.":null;
 const league=params.get("league")||INDIA, season=params.get("season")||SEASON, mode=params.get("mode")||"played";
 const requestedTeam=params.get("team")||"", team=requestedTeam?canonicalStudyTeam(requestedTeam):"";
 const matchKeys=params.has("matches")&&params.get("matches")!==""?params.get("matches").split(","):[];
 const basis=params.get("mapBasis")||"total";
 if(!getAnalysisCompetition(league)||!(season===SEASON||league===INDIA&&season===ARCHIVE_SEASON)||!["single","selected","all","played","last5","last3"].includes(mode)||!["total","per_match"].includes(basis)||requestedTeam&&!team||matchKeys.some(key=>!/^[A-Za-z0-9][A-Za-z0-9_:.-]{0,170}$/.test(key)))routeError="El enlace no corresponde a una competición, temporada o selección disponible. Elige un nuevo ámbito en los controles.";
 return {league,season,team:team||"",mode,matchKeys,basis,routeError};
}

async function readFile(url,{signal,bytes=false}={}){
 const controller=new AbortController(),abort=()=>controller.abort();
 if(signal?.aborted)controller.abort();else signal?.addEventListener("abort",abort,{once:true});
 const timer=setTimeout(()=>controller.abort(),12000);
 try{
  const response=await fetch(url,{cache:"no-store",signal:controller.signal});
  if(!response.ok)throw Error("No se pudo consultar la fuente.");
  return bytes?new Uint8Array(await response.arrayBuffer()):await response.json();
 }finally{clearTimeout(timer);signal?.removeEventListener("abort",abort)}
}

function scopedRows(){
 if(state.routeError||!state.index||state.league!==INDIA||state.season!==state.index.season)return [];
 return state.index.matches.filter(row=>row.competition===state.league&&row.season===state.season&&(!state.team||row.home===state.team||row.away===state.team));
}
function rowLabel(row){return row.home+" "+(row.score?row.score.join("–"):"–")+" "+row.away+" · "+day(row.date)}
const hasMap=row=>Boolean(row.mapId||row.recoveredId);
const evidenceId=row=>row.mapId||row.studyId||row.spatialId;
function resolveKey(key){
 const match=state.index?.matches.find(row=>row.key===key||row.fixtureId&&"fixture:"+row.fixtureId===key||
  row.spatialId&&(key===row.spatialId||key==="fixture:"+row.spatialId));
 return match?.key||key;
}
function availability(row){return hasMap(row)&&(row.studyId||row.spatialId)?"mapas y remates disponibles":row.mapId?"mapas disponibles":(row.studyId||row.spatialId)?"remates disponibles":row.kind==="played"?"solo resultado":"calendario"}
function setStatus(kind,text){const node=byId("analysisStatus");node.dataset.state=kind;node.textContent=text}

function renderControls(){
 const matchList=byId("analysisMatchList"),listScroll=matchList.scrollTop;
 const focusedMatch=document.activeElement?.matches?.("#analysisMatchList input[data-match-key]")?document.activeElement.value:null;
 const definition=getAnalysisCompetition(state.league),competition=byId("analysisCompetition");competition.replaceChildren();
 for(const item of ANALYSIS_COMPETITIONS)option(competition,item.id,item.name+(item.project==="india"&&!item.dataAvailable?" · Sin datos incorporados":item.kind==="league"?" · Liga":""));
 if(![...competition.options].some(item=>item.value===state.league))option(competition,state.league,"Competición del enlace no disponible");
 competition.value=state.league;
 const season=byId("analysisSeason");season.replaceChildren();option(season,SEASON,SEASON+" · Actual");
 if(state.league===INDIA)option(season,ARCHIVE_SEASON,ARCHIVE_SEASON+" · Archivo histórico");
 if(![...season.options].some(item=>item.value===state.season))option(season,state.season,"Temporada del enlace no disponible");
 season.value=state.season;
 byId("analysisSeasonHeading").textContent="ANÁLISIS POR PARTIDOS · TEMPORADA "+state.season;
 byId("analysisSeasonNote").textContent=state.league===INDIA?"Cada selección pertenece a una sola temporada. El archivo 2021/22 abre su propio visor de equipos.":state.league===LIBYA?"Cada selección pertenece a una sola temporada. La temporada pública incorporada para Libia es 2026/27.":"Ámbito de consulta: 2026/27. Los partidos de otras temporadas se consultan por separado.";
 byId("analysisMode").value=["single","selected","all","played","last5","last3"].includes(state.mode)?state.mode:"all";
 byId("analysisBasis").value=state.basis==="per_match"?"per_match":"total";
 byId("analysisMode").disabled=!!state.routeError||!definition?.dataAvailable;
 byId("analysisBasis").disabled=!!state.routeError||!definition?.dataAvailable;
 const team=byId("analysisTeam");team.replaceChildren();option(team,"","Toda la competición");
 if(!state.routeError&&definition?.project==="india"&&state.season===SEASON)for(const item of (state.index||EMPTY_INDEX).teams)option(team,item.name,item.name);
 team.value=state.team;team.disabled=state.baseLoading||!!state.routeError||definition?.project!=="india"||state.season!==SEASON;
 const rows=scopedRows(),single=byId("analysisMatch");single.replaceChildren();option(single,"","Elige un partido");
 const documented=make("optgroup"),played=make("optgroup"),pending=make("optgroup");documented.label="Con mapas o remates";played.label="Con resultado · sin campogramas";pending.label="Sin resultado registrado";
 for(const row of rows)option(evidenceId(row)?documented:row.kind==="played"?played:pending,row.key,rowLabel(row)+" · "+availability(row));
 for(const group of [documented,played,pending])if(group.children.length)single.append(group);
 single.value=state.matchKeys.length===1?state.matchKeys[0]:"";single.disabled=state.baseLoading||!rows.length;
 byId("analysisSingleControl").hidden=state.mode!=="single";
 byId("analysisMultipleControl").hidden=state.mode!=="selected";
 const list=matchList;list.replaceChildren();
 if(state.mode==="selected")for(const row of rows){
  const label=make("label"),check=make("input"),text=make("span");check.type="checkbox";check.value=row.key;check.dataset.matchKey=row.key;check.checked=state.matchKeys.includes(row.key);
  text.append(make("strong",rowLabel(row)),make("small",availability(row)));label.append(check,text);list.append(label);
 }
 if(state.mode==="selected"){
  if(focusedMatch)[...list.querySelectorAll("input")].find(input=>input.value===focusedMatch)?.focus({preventScroll:true});
  list.scrollTop=listScroll;
 }
 byId("analysisSelectedCount").textContent=state.matchKeys.length+" de "+rows.length+" marcados";
 for(const id of ["analysisAllMatches","analysisClearMatches","analysisWithMaps"])byId(id).disabled=state.baseLoading||!rows.length;
 const scope=state.team||"Toda la competición";
 byId("analysisScopeNote").textContent=state.routeError?"Elige una competición y una temporada disponibles para consultar sus encuentros.":state.season===ARCHIVE_SEASON?"ISL 2021/22 · Archivo histórico independiente. La selección de partidos actuales se limpia al abrir el archivo.":state.league===LIBYA?"Libia · "+state.season+". El módulo de equipos ofrece sus resultados; los campogramas actuales no tienen evidencia espacial incorporada.":!definition?.dataAvailable?scope+" · "+definition?.name+" · "+state.season+" · Sin datos incorporados de este torneo.":scope+" · "+definition.name+" · "+state.season+" · "+rows.length+" encuentros de esta competición y temporada. "+(state.mode==="all"?"Se incluyen los encuentros sin resultado; cada gráfico declara su propia cobertura.":["played","last5","last3"].includes(state.mode)?"Solo partidos disputados; cada gráfico declara su propia cobertura.":"La selección se aplica al cambiar un encuentro.");
 byId("analysisCompetitionNote").textContent=definition?.project==="india"&&!definition.dataAvailable?"El club se conserva como equipo de estudio. Sus partidos y mapas de la ISL quedan fuera de esta selección. La participación en este torneo está pendiente de incorporar sus registros.":"«Todos» se limita a la competición y temporada elegidas. Puedes conservar el mismo club al cambiar entre liga, copa y torneos continentales.";
 byId("analysisLeagueLink").hidden=state.league!==LIBYA||state.season!==SEASON||!!state.routeError;
 const source=byId("analysisCompetitionSource");source.hidden=!!state.routeError||!definition?.sourceUrl||definition.dataAvailable||definition.project!=="india";
 if(!source.hidden)source.href=definition.sourceUrl;else source.removeAttribute("href");
}

function updateURL(){
 const url=new URL(location.href),query=url.searchParams;
 query.set("league",state.league);query.set("season",state.season);query.set("mode",state.mode);
 if(state.team)query.set("team",state.team);else query.delete("team");
 if(["single","selected"].includes(state.mode)&&state.matchKeys.length)query.set("matches",state.matchKeys.map(key=>state.index?.matches.find(row=>row.key===key)?.spatialId||key).join(","));else query.delete("matches");
 if(state.basis!=="total")query.set("mapBasis",state.basis);else query.delete("mapBasis");
 if(getAnalysisCompetition(state.league)?.project!=="india"){query.delete("studyTeam");query.delete("studyFrom")}
 history.replaceState(null,"",url.pathname+url.search+url.hash);
}

function updateLinks(selection){
 const deep=byId("analysisDeepStudy"),back=byId("analysisBackTeam"),original=new URLSearchParams(location.search);
 deep.hidden=true;deep.removeAttribute("href");back.hidden=true;back.removeAttribute("href");
 if(state.league!==INDIA||state.season!==SEASON||state.routeError)return;
 if(state.team&&["piloto-isl","rival"].includes(original.get("studyFrom"))){
  const route=readStudyTeamRoute("?"+new URLSearchParams({studyTeam:state.team,studyFrom:original.get("studyFrom")}));
  if(route.returnContext){back.href=route.returnContext.href;back.textContent=route.returnContext.label;back.hidden=false}
 }
 if(selection?.matches.length!==1||!selection.matches[0].studyId)return;
 const query=new URLSearchParams({match:selection.matches[0].studyId});
 for(const key of ["compare","metric","basis","from"])if(original.getAll(key).length===1)query.set(key,original.get(key));
 if(state.team)query.set("studyTeam",state.team);
 if(state.team&&["piloto-isl","rival"].includes(original.get("studyFrom")))query.set("studyFrom",original.get("studyFrom"));
 deep.href="./estudio-partido.html?"+query;deep.hidden=false;
}

function clearOutput(){
 state.model=null;state.selection=null;
 for(const id of ["analysisHeat","analysisPlayerHeat","analysisShotsFor","analysisShotsAgainst","analysisPassing","analysisLanes","analysisCoverage","analysisSources","analysisShotsForDetail","analysisShotsAgainstDetail"])byId(id).replaceChildren();
 for(const id of ["analysisHeatSummary","analysisHeatNote","analysisPlayerSummary","analysisShotsForSummary","analysisShotsForNote","analysisShotsAgainstSummary","analysisShotsAgainstNote","analysisPassingSummary"])byId(id).textContent="";
 byId("analysisCharts").hidden=true;byId("analysisEvidence").hidden=true;byId("analysisPassingControls").hidden=true;
 byId("analysisAvailability").hidden=true;byId("analysisMissingMetrics").replaceChildren();byId("analysisChooseAvailable").hidden=true;
 const player=byId("analysisPlayer");player.replaceChildren();option(player,"","Elige un jugador");player.disabled=true;
 Object.assign(byId("analysisOutput").dataset,{season:state.season,competition:state.league,selectionCount:"0",heatMatches:"0",heatActions:"0",shotMatches:"0",shotsFor:"0",shotsAgainst:"0",passMatches:"0"});
}

function openArchive({replace=false}={}){
 // A season change invalidates pending responses before leaving this document.
 state.baseController?.abort();state.controller?.abort();++state.baseVersion;++state.evidenceVersion;
 state.baseController=null;state.controller=null;state.baseLoading=false;state.team="";state.matchKeys=[];state.playerKey="";state.selectedShotId="";
 clearOutput();renderControls();updateLinks(null);byId("analysisRetry").hidden=true;
 setStatus("loading","Abriendo el archivo independiente de ISL 2021/22…");
 if(replace)location.replace(archiveURL);else location.assign(archiveURL);
}
function empty(holder,label){holder.replaceChildren();const box=make("div",undefined,"analysis-empty");box.append(make("strong","N/D"),make("p",label));holder.append(box)}
function pitch(label,half=false){
 const root=svg("svg",{viewBox:half?"0 0 640 520":"0 0 640 400",role:"img","aria-label":label});
 root.append(svg("rect",{x:5,y:5,width:630,height:half?510:390,rx:12,fill:"#0b3541"}));
 return root;
}
function fieldLines(root,half=false){
 const lines=svg("g",{fill:"none",stroke:"#dceae9","stroke-width":1.8});
 if(half){
  for(const [tag,attrs] of [["rect",{x:46,y:31,width:548,height:424}],["rect",{x:157.4,y:31,width:325.2,height:133}],["rect",{x:246.2,y:31,width:147.6,height:44.3}],["circle",{cx:320,cy:119.7,r:2.7}],["path",{d:"M 260.5 164 Q 320 226 379.5 164"}],["path",{d:"M 246.4 455 A 73.6 73.6 0 0 1 393.6 455"}],["rect",{x:285,y:23,width:70,height:8}]])lines.append(svg(tag,attrs));
 }else{
  for(const [tag,attrs] of [["rect",{x:18,y:18,width:604,height:364}],["line",{x1:320,y1:18,x2:320,y2:382}],["circle",{cx:320,cy:200,r:52}],["rect",{x:18,y:120,width:104,height:160}],["rect",{x:518,y:120,width:104,height:160}],["rect",{x:18,y:160,width:32,height:80}],["rect",{x:590,y:160,width:32,height:80}]])lines.append(svg(tag,attrs));
 }
 root.append(lines);
}
function paintHeat(holder,field,matches,label){
 const divisor=state.basis==="per_match"?matches:1,values=field.map(value=>value/divisor),maximum=Math.max(0,...values);
 const root=pitch(label);root.dataset.matches=String(matches);root.dataset.basis=state.basis;
 field.forEach((count,index)=>{
  if(!count)return;
  const cell=svg("rect",{x:18+(index%16)*604/16,y:18+(11-Math.floor(index/16))*364/12,width:604/16+.2,height:364/12+.2,fill:"#ffd46c",opacity:(.15+.8*values[index]/maximum).toFixed(3),"data-cell-index":index,"data-count":count,"data-value":values[index]});
  const title=svg("title");title.textContent=number(values[index],state.basis==="per_match"?2:0)+" acciones"+(state.basis==="per_match"?" por partido con datos":"")+" · "+count+" en la selección";cell.append(title);root.append(cell);
 });
 fieldLines(root);holder.replaceChildren(root);return maximum;
}
function paintShots(holder,data,label,received=false){
 if(!data.available){empty(holder,"No hay remates localizados para los partidos seleccionados.");return 0}
 const root=pitch(label,true);let outside=0;
 for(const event of data.events){
  // Both teams attack the upper goal from the shooter’s perspective in
  // this view; the original event coordinates and identity remain untouched.
  const x=received?100-event.x:event.x,y=100-event.y,depth=received?x:100-x;
  if(depth>50){outside++;continue}
  const point=svg("circle",{cx:46+548*y/100,cy:31+424*Math.max(0,depth)/50,r:event.goal?9:6,fill:event.goal?"#ffd46c":"#e5f4f4",stroke:"#e6a543","stroke-width":1.5,"data-match-id":event.matchId,"data-event-id":event.id,"data-player-id":event.playerId||"","tabindex":0,role:"button","aria-label":"Consultar remate de "+(event.playerName||"jugador no identificado")+" en minuto "+(event.minuteLabel||"N/D")});
  const title=svg("title");title.textContent=(event.playerName||"Jugador N/D")+" · "+(event.minuteLabel||"Minuto N/D")+" · partido "+event.matchId+(event.goal?" · Gol":"")+" · Haz clic para abrir el registro";point.append(title);
  const activate=()=>showShotDetail(event,received);
  point.addEventListener("click",activate);
  point.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();activate()}});
  root.append(point);
 }
 fieldLines(root,true);const legend=svg("text",{x:320,y:492,"text-anchor":"middle",fill:"#dceae9","font-size":14});legend.textContent="Portería arriba · un punto por remate";root.append(legend);holder.replaceChildren(root);return outside;
}
function showShotDetail(event,received=false){
 const detail=byId(received?"analysisShotsAgainstDetail":"analysisShotsForDetail");
 for(const id of ["analysisShotsForDetail","analysisShotsAgainstDetail"])if(id!==detail.id)byId(id).replaceChildren();
 detail.replaceChildren();state.selectedShotId=event.id;
 const header=make("h3",(event.playerName||"Rematador N/D")+" · "+(event.minuteLabel||"Minuto N/D"));
 const team=make("p",event.teamName+" · "+day(event.matchDate)+" · ISL 2026/27","analysis-shot-meta");
 const status=shotCode(event)==="B"?"Remate bloqueado":shotCode(event)==="L"?"Despejado sobre la línea":event.ownGoal?"Gol en propia puerta":event.goal?"Gol":event.outcome==="AttemptSaved"?"Intento detenido":event.outcome==="Miss"?"Remate fuera":event.outcome==="Post"?"Remate al poste":"Remate registrado";
 const facts=make("p",status+" · xG "+number(event.xg,3)+" · remate "+event.sourceEventId+" · partido "+event.matchId);
 const source=make("a","Abrir acta oficial del partido");source.href=event.sourceUrl;
 source.target="_blank";source.rel="noopener noreferrer";
 detail.append(header,team,facts,source);
 const player=state.model?.players.find(p=>p.teamId===event.teamId&&p.matchIds.includes(event.matchId)&&(p.identities?.find(i=>i.matchId===event.matchId)?.providerId??p.id)===event.playerId);
 if(player){
  const button=make("button","Ver mapa individual de "+player.name);
  button.type="button";button.addEventListener("click",()=>{
   state.playerKey=player.key;byId("analysisPlayer").value=player.key;renderPlayer();
   byId("analysisPlayerCard").scrollIntoView({block:"start",behavior:"smooth"});
  });
  detail.append(button);
 }else detail.append(make("p","El rematador está identificado en la fuente; su mapa individual de este encuentro no está acreditado. No se asigna a otro futbolista por semejanza de nombre.","muted"));
 const box=byId(received?"analysisShotsAgainst":"analysisShotsFor");
 box.querySelectorAll("[data-event-id]").forEach(node=>node.setAttribute("aria-pressed",String(node.dataset.eventId===event.id)));
}
const passWindow=seconds=>seconds===null?"partido completo":number(seconds/60,1)+" min";
function paintPassing(holder,passing){
 // Missing data belong in the coverage summary, never in an empty football field.
 if(!passing.available){holder.replaceChildren();byId("analysisPassingControls").hidden=true;return}
 const select=byId("analysisPassingMatch");
 select.replaceChildren();
 const available=passing.perMatch||[];
 const aggregate=available.length>1?{matchId:"aggregate",nodes:passing.nodes,links:passing.links,totalPasses:passing.totalPasses,unlocatedPlayers:0}:null;
 if(aggregate)option(select,"aggregate","Red acumulada · "+available.length+" partidos");
 for(const sample of available)option(select,sample.matchId,sample.home+" – "+sample.away+" · "+day(sample.matchDate)+" · "+passWindow(sample.windowSeconds));
 if(state.selectedPassingMatch!=="aggregate"||!aggregate){if(!available.some(sample=>sample.matchId===state.selectedPassingMatch))state.selectedPassingMatch=aggregate?"aggregate":available[0]?.matchId||"";}
 select.value=state.selectedPassingMatch;select.disabled=!available.length;byId("analysisPassingControls").hidden=!available.length;
 const chosen=state.selectedPassingMatch==="aggregate"?aggregate:available.find(sample=>sample.matchId===state.selectedPassingMatch)||null;
 if(!chosen){holder.replaceChildren();return}
 const field=pitch(chosen.matchId==="aggregate"?"Red de pases acumulada del equipo seleccionado":"Red de pases del equipo seleccionado en un partido: "+chosen.matchId);
 field.dataset.passMatches=String(passing.matchIds.length);
 field.dataset.sampleMatch=chosen.matchId;
 field.dataset.edges=String(chosen.links.length);
 fieldLines(field);
 {
  const nodes=new Map(chosen.nodes.map(node=>[node.id,node]));
  const top=chosen.links.slice().sort((a,b)=>b.count-a.count).slice(0,42);
  const max=Math.max(1,...top.map(link=>link.count));
  for(const link of top){
   const from=nodes.get(link.from),to=nodes.get(link.to);
   if(!from||!to)continue;
   const line=svg("line",{x1:18+from.x*604/100,y1:18+(100-from.y)*364/100,x2:18+to.x*604/100,y2:18+(100-to.y)*364/100,stroke:"#ffd46c","stroke-width":(1+7*link.count/max).toFixed(2),"stroke-linecap":"round",opacity:".8"});
   const desc=svg("title");desc.textContent=from.name+" → "+to.name+": "+link.count+" pases";line.append(desc);field.append(line);
  }
  for(const node of chosen.nodes){
   const x=18+node.x*604/100,y=18+(100-node.y)*364/100,circle=svg("circle",{cx:x,cy:y,r:14,fill:"#cfe9e8",stroke:"#ffd46c","stroke-width":2});
   const tip=svg("title");tip.textContent=node.name+" · origen medio de "+node.passes+" pases completados";circle.append(tip);
   field.append(circle);
   const shirt=svg("text",{x,y:y+4,"text-anchor":"middle",fill:"#0b3541","font-size":11,"font-weight":800});
   shirt.textContent=node.shirt===null?"•":String(node.shirt);field.append(shirt);
   const label=svg("text",{x,y:y-19,fill:"#ffffff","font-size":11,"font-weight":"650","text-anchor":"middle"});
   label.textContent=node.name;field.append(label);
  }
 }
 holder.replaceChildren(field);
 byId("analysisPassingNote").textContent=(chosen.matchId==="aggregate"?"Muestra acumulada: "+available.length+" partidos":"Partido "+chosen.matchId)+" · "+number(chosen.totalPasses)+" pases registrados, "+(chosen===aggregate?"ventanas por partido":passWindow(chosen.windowSeconds))+". "+chosen.nodes.length+" jugadores localizados."+
  (chosen.unlocatedPlayers?" "+chosen.unlocatedPlayers+" sin origen medio acreditado.":"")+
  " Ataque → · izquierda arriba. Orientación inferida. Nodos: origen medio de pases completados.";
}
function denominatorLabel(count){return count+" partido"+(count===1?"":"s")+" con datos"}
function renderLanes(heat){
 const root=byId("analysisLanes");root.replaceChildren();
 const lanes=attackingThirdLaneActivity(heat);
 if(!lanes||lanes.total===0){root.append(make("p","N/D · Sin acciones con balón acreditadas en el último tercio de la selección."));return}
 for(const [i,label] of ["Banda izquierda","Carril central","Banda derecha"].entries()){
  const card=make("article",undefined,"analysis-lane");card.dataset.lane=String(i);
  const share=100*lanes.counts[2-i]/lanes.total;
  card.append(make("span",label),make("strong",number(share,1)+" %"),make("small",number(lanes.counts[2-i])+" acciones con balón en último tercio"));
  const track=make("div",undefined,"analysis-lane-track"),bar=make("div",undefined,"analysis-lane-progress");
  bar.style.width=share+"%";track.append(bar);card.append(track);root.append(card);
 }
 const note=make("p","Cobertura: "+heat.matchIds.length+" partido(s) con mapa. Actividad territorial acreditada en campo rival, NO trayectorias de ataque ni progresiones ofensivas.","analysis-lane-definition");
 root.append(note);
}
function renderPlayer(){
 const player=state.model?.players.find(item=>item.key===state.playerKey),holder=byId("analysisPlayerHeat");
 holder.hidden=!player;
 if(!player){byId("analysisPlayerSummary").textContent=(state.model?.players.length||0)+" jugadores con mapa en esta muestra. Elige uno para consultar sus acciones.";holder.replaceChildren();return}
 const link=player.identities?.[0];
 const identity=link?" · "+(link.candidate?"Posible correspondencia con ":"")+link.name+" (ISL "+link.islId+", "+player.identities.length+" partido(s) contrastados)":"";
 const count=player.matchIds.length,divisor=state.basis==="per_match"?count:1;
 const maximum=paintHeat(holder,player.field,count,"Acciones con balón de "+player.name+" · "+denominatorLabel(count));
 byId("analysisPlayerSummary").textContent=player.name+" · "+player.teamName+identity+" · "+number(player.actions/divisor,state.basis==="per_match"?2:0)+" acciones"+(state.basis==="per_match"?" / partido con registro":"")+" · "+count+" de "+state.selection.count+" partidos seleccionados con registro de este jugador. Intensidad máxima: "+number(maximum,2)+" acciones/celda.";
}
function renderSources(selection,model){
 const root=byId("analysisSources");root.replaceChildren();
 const note=make("p","Temporada "+selection.season+". "+(state.results?"Resultados consultados: "+formatCurrentStamp(state.results.checked_at)+". Última revisión de los mapas utilizados: "+day(model?.sources.filter(s=>s.family==="heat").map(s=>s.reviewedOn).sort().at(-1))+".":"Lista de muestras locales. No se ha podido confirmar el calendario completo."),"muted");root.append(note);
 const table=make("table"),head=make("thead"),hr=make("tr");
 for(const text of ["Encuentro seleccionado","Mapas utilizados","Remates utilizados","Red de pases","Fuente"])hr.append(make("th",text));head.append(hr);table.append(head);
 const body=make("tbody"),heatIds=new Set(model?.heat.matchIds||[]),shotIds=new Set(model?.shotsFor.matchIds||[]);
 for(const row of selection.matches){
  const tr=make("tr"),match=make("td",row.home+" "+(row.score?row.score.join("–"):"–")+" "+row.away);match.append(make("small",day(row.date)+" · "+(row.kind==="played"?"Con resultado":"Sin resultado registrado")+(evidenceId(row)?" · ID partido "+evidenceId(row):"")));
  tr.append(match,make("td",heatIds.has(evidenceId(row))?"Sí":"N/D"),make("td",shotIds.has(evidenceId(row))?"Sí":"N/D"),make("td",!selection.teamId?"Por club":model?.passing.matchIds.includes(evidenceId(row))?"Sí":"N/D"));
  const source=make("td"),a=make("a","Consultar");a.href=row.spatialSource||row.sourceUrl;a.target="_blank";a.rel="noopener noreferrer";source.append(a);
  if(row.mapId&&row.map?.provenance?.sourceUrl&&row.map.provenance.sourceUrl!==(row.spatialSource||row.sourceUrl)){const maps=make("a","Fuente del mapa");maps.href=row.map.provenance.sourceUrl;maps.target="_blank";maps.rel="noopener noreferrer";source.append(make("br"),maps)}
  tr.append(source);body.append(tr);
 }
 table.append(body);root.append(table);
 if(model?.limitations.length){const limits=make("ul");for(const text of model.limitations)limits.append(make("li",text));root.append(limits)}
 byId("analysisEvidence").hidden=!selection.count;
}
function renderCoverage(selection,model){
 const node=byId("analysisCoverage");node.replaceChildren();
 for(const [value,title,detail] of [[selection.count,"Partidos de "+getAnalysisCompetition(selection.competition).shortName+" · "+selection.season,selection.playedCount+" con resultado · "+selection.scheduledCount+" sin resultado"],[model.heat.matchIds.length+" / "+selection.count,"Con mapa de acciones",model.heat.available?number(model.heat.actions)+" acciones documentadas":"Acciones N/D"],[model.shotsFor.matchIds.length+" / "+selection.count,"Con remates localizados",model.shotsFor.available?number(model.shotsFor.events.length)+" remates documentados":"Remates N/D"],[selection.teamId?model.passing.matchIds.length+" / "+selection.count:"Por club","Con red de pases",!selection.teamId?"Elige un equipo para ver su red":model.passing.available?number(model.passing.links.length)+" conexiones documentadas":"Pases entre jugadores N/D"]]){
  const card=make("article");card.append(make("strong",value),make("span",title),make("small",detail));node.append(card);
 }
}
function availableRows(){return scopedRows().filter(evidenceId)}
function renderAvailability(selection,model,{loading=false}={}){
 const holder=byId("analysisAvailability"),list=byId("analysisMissingMetrics"),action=byId("analysisChooseAvailable");
 const missing=[
  ["Mapas de acciones",!model.heat.available,"Faltan registros espaciales validados."],
  ["Remates localizados",!model.shotsFor.available,"Faltan posiciones de remate validadas."],
  ["Red de pases",!!selection.teamId&&!model.passing.available,"No hay pases dirigidos verificables en esta selección o aún no se ha seleccionado un equipo."]
 ].filter(([,absent])=>absent);
 // A source still loading is not classified as missing.
 holder.hidden=loading||!selection.count||!missing.length;
 list.replaceChildren();
 if(holder.hidden){action.hidden=true;return}
 const hasCharts=model.heat.available||model.shotsFor.available||model.passing.available;
 holder.dataset.state=hasCharts?"partial":"empty";
 byId("analysisAvailabilityTitle").textContent=hasCharts?"Datos pendientes en esta selección":"Esta selección aún no tiene campogramas";
 byId("analysisAvailabilityNote").textContent=hasCharts?
  "Puedes trabajar con los gráficos disponibles. Los indicadores siguientes aún no tienen datos validados para esta muestra.":
  selection.playedCount?"Los resultados disponibles y sus fuentes se conservan en el detalle de cobertura.":"El calendario y las fuentes de estos encuentros están en el detalle de cobertura.";
 for(const [label,,reason] of missing){const item=make("li");item.append(make("strong",label),make("span",reason));list.append(item)}
 const rows=availableRows(),selected=new Set(selection.matches.map(row=>row.key));
 action.hidden=!rows.length||rows.length===selected.size&&rows.every(row=>selected.has(row.key));
 action.textContent="Seleccionar "+rows.length+" partido"+(rows.length===1?"":"s")+" con campogramas"+(state.team?" de "+state.team:"");
}
function renderModel(model,{failures=state.evidenceFailures,loading=false}={}){
 state.model=model;const selection=state.selection,heat=model.heat,forShots=model.shotsFor,against=model.shotsAgainst;
 Object.assign(byId("analysisOutput").dataset,{season:selection.season,competition:selection.competition,selectionCount:String(selection.count),heatMatches:String(heat.matchIds.length),heatActions:String(heat.actions),shotMatches:String(forShots.matchIds.length),shotsFor:String(forShots.events.length),shotsAgainst:String(against.events.length),passMatches:String(model.passing.matchIds.length)});
 renderCoverage(selection,model);renderSources(selection,model);renderAvailability(selection,model,{loading});
 byId("analysisCharts").hidden=!selection.count||!(heat.available||forShots.available||model.passing.available);
 byId("analysisHeatCard").hidden=!heat.available;
 byId("analysisPlayerCard").hidden=!model.players.length;
 byId("analysisShotsForCard").hidden=!forShots.available;
 byId("analysisPassingCard").hidden=!model.passing.available;
 byId("analysisLanesCard").hidden=!heat.available;
 const name=selection.teamName||"La competición",divisor=state.basis==="per_match"?heat.matchIds.length:1;
 byId("analysisHeatTitle").textContent=selection.teamName?"Mapa colectivo · "+name:"Mapa de la muestra de competición";
 if(heat.available){
  const maximum=paintHeat(byId("analysisHeat"),heat.field,heat.matchIds.length,"Acciones con balón de "+name);
  byId("analysisHeatSummary").textContent=number(heat.actions/divisor,state.basis==="per_match"?2:0)+" acciones"+(state.basis==="per_match"?" / partido con mapa":" en la muestra")+" · "+heat.matchIds.length+" de "+selection.count+" partidos seleccionados.";
  const unassigned=heat.actions-model.players.reduce((sum,p)=>sum+p.actions,0);
  byId("analysisHeatNote").textContent=(unassigned?number(unassigned)+" acciones de la muestra solo figuran en el mapa colectivo. ":"")+"Ataque hacia la derecha · izquierda arriba. Orientación inferida, sin validación por vídeo. Intensidad máxima: "+number(maximum,2)+" acciones por celda"+(state.basis==="per_match"?" y partido con mapa":"")+". No representa recorridos ni tiempo en zona.";
 }else{empty(byId("analysisHeat"),"No hay mapa acreditado en los partidos seleccionados.");byId("analysisHeatSummary").textContent="Acciones N/D · 0 de "+selection.count+" partidos con mapa.";byId("analysisHeatNote").textContent=""}
 const playerSelect=byId("analysisPlayer");playerSelect.replaceChildren();option(playerSelect,"","Elige un jugador");
 for(const player of model.players)option(playerSelect,player.key,player.name+" · "+player.teamName+" · "+player.matchIds.length+" partido(s)");
 if(!loading&&!model.players.some(player=>player.key===state.playerKey))state.playerKey="";
 playerSelect.value=state.playerKey;playerSelect.disabled=!model.players.length;renderPlayer();
 byId("analysisShotsForTitle").textContent=selection.teamName?"Remates a favor · "+selection.teamName:"Remates de la muestra de competición";
 byId("analysisShotsAgainstCard").hidden=!selection.teamName||!against.available;
 function drawShots(){
 for(const [original,holder,title,received] of [[forShots,"analysisShotsFor","Remates a favor",false],[against,"analysisShotsAgainst","Remates recibidos",true]]){
  if(received&&!selection.teamName){byId(holder).replaceChildren();continue}
  byId(holder+"Detail").replaceChildren();
  const set=shotSet(original.events,targetOnly);
  const control=shotControl(targetOnly,value=>{targetOnly=value;drawShots();byId(holder+"Card").querySelector("select").focus()});
  byId(holder+"Card").querySelector(".analysis-chart-kicker").replaceChildren(control);
  if(original.available&&!set.rows){
   empty(byId(holder),"Clasificación a portería N/D para esta muestra.");
   byId(holder+"Summary").textContent=shotCaption(set);byId(holder+"Note").textContent="";continue;
  }
  const data=targetOnly&&original.available?{...original,events:set.rows,xg:set.rows.every(s=>Number.isFinite(s.xg))?set.rows.reduce((n,s)=>n+s.xg,0):null}:original;
  const count=data.matchIds.length,den=state.basis==="per_match"?count:1,outside=paintShots(byId(holder),data,title,received);
  byId(holder+"Summary").textContent=data.available?number(data.events.length/den,state.basis==="per_match"?2:0)+(targetOnly?" a portería":" remates")+(state.basis==="per_match"?" / partido con datos":"")+" · "+number(data.xg===null?null:data.xg/den,2)+" xG"+(state.basis==="per_match"?" / partido con datos":"")+" · "+count+" de "+selection.count+" encuentros.":"Remates y xG N/D · sin cobertura en esta selección.";
  if(data.available)byId(holder+"Summary").textContent+=" Total de la muestra · "+shotCaption(set)+".";
  byId(holder+"Note").textContent=data.available?"Pulsa cualquier punto para identificar al rematador y acceder a su mapa individual acreditado; el dorado indica gol. Ambos campos se ven desde el rematador. "+(outside?outside+" remate(s) desde campo propio quedan fuera del medio campo ampliado. ":"")+(state.basis==="per_match"?"Las tasas se muestran arriba y usan "+denominatorLabel(count)+".":"Se conserva el partido de procedencia de cada punto."):"No se sustituyen los encuentros sin datos por los de otro equipo.";
 }
 }
 drawShots();
 paintPassing(byId("analysisPassing"),model.passing);
 byId("analysisPassingSummary").textContent=model.passing.available?model.passing.matchIds.length+" de "+selection.count+" partidos con red validada · "+model.passing.links.length+" conexiones dirigidas · hasta primera sustitución o partido completo si no hay cambios. Nodos: origen medio de pases, no posición media.":"Red de pases N/D · 0 de "+selection.count+" partidos con redes dirigidas verificadas; selecciona un equipo o revisa la cobertura.";
 if(!model.passing.available)byId("analysisPassingNote").textContent=
  "Para las redes dirigidas se necesita escoger un club. No se fabrican relaciones a partir de mapas de calor.";
 renderLanes(heat);
 const scope=selection.teamName||"Toda la competición",missing=heat.matchIds.length<selection.count||forShots.matchIds.length<selection.count||!!selection.teamId&&model.passing.matchIds.length<selection.count;
 const warnings=[...state.baseWarnings,...(model.notices||[]),...failures];
 byId("analysisRetry").hidden=loading||(!failures.length&&!state.baseWarnings.length);
 const message=scope+" · "+getAnalysisCompetition(selection.competition).name+" · Temporada "+selection.season+" · "+selection.count+" partidos seleccionados. Mapas: "+heat.matchIds.length+" de "+selection.count+". Remates: "+forShots.matchIds.length+" de "+selection.count+". "+(loading?"Comprobando las muestras restantes…":missing?"La cobertura es parcial; las medias solo usan los partidos con datos de cada indicador.":"Los campogramas corresponden a esta selección.");
 setStatus(loading?"loading":warnings.length||missing?"partial":"ready",message+(warnings.length?" "+[...new Set(warnings)].join(" "):""));
}

async function loadSelection({write=true}={}){
 const version=++state.evidenceVersion;state.controller?.abort();state.controller=null;state.evidenceFailures=[];state.selectedShotId="";state.selectedPassingMatch="";clearOutput();
 if(write)updateURL();renderControls();updateLinks(null);
 if(state.routeError){setStatus("error",state.routeError);byId("analysisRetry").hidden=true;return}
 if(state.league===INDIA&&state.season===ARCHIVE_SEASON){openArchive({replace:true});return}
 const definition=getAnalysisCompetition(state.league);
 if(!definition.dataAvailable){
  if(state.baseLoading){state.baseController?.abort();++state.baseVersion;state.baseController=null;state.baseLoading=false;renderControls()}
  try{state.selection=selectSpatialMatches(state.index||EMPTY_INDEX,{competition:state.league,season:state.season,team:state.team,mode:state.mode,matchKeys:state.matchKeys})}
  catch(error){setStatus("error",String(error.message||error));byId("analysisRetry").hidden=true;return}
  const coverage=byId("analysisCoverage");
  for(const [title,detail] of [["Partidos · "+definition.shortName,"Sin registros incorporados en este análisis"],["Mapas de acciones","Sin evidencia de este torneo"],["Remates localizados","Sin evidencia de este torneo"]]){
   const card=make("article");card.append(make("strong","N/D"),make("span",title),make("small",detail));coverage.append(card);
  }
  const message=(state.team?state.team+" · ":"")+definition.name+" · "+state.season+". N/D · Sin datos incorporados para analizar los partidos de esta competición.";
  setStatus("unavailable",message+(state.league===LIBYA?" Puedes consultar sus resultados y equipos en el enlace superior.":" Los campogramas aparecerán cuando se incorporen registros de este torneo."));
  byId("analysisRetry").hidden=true;return;
 }
 if(state.baseLoading||!state.index){setStatus("loading","Consultando partidos y cobertura…");return}
 try{state.selection=selectSpatialMatches(state.index,{competition:state.league,season:state.season,team:state.team,mode:state.mode,matchKeys:["single","selected"].includes(state.mode)?state.matchKeys:[]})}
 catch(error){setStatus("error",String(error.message||error));return}
 const selection=state.selection;updateLinks(selection);
 if(!selection.count){
  setStatus(state.league===LIBYA?"unavailable":"empty",state.league===LIBYA?"Libia · 2026/27. Campogramas N/D: no hay coordenadas de acciones ni remates incorporadas para esta competición. Puedes consultar sus resultados y equipos en el enlace superior.":"Selecciona al menos un partido para recalcular los campogramas.");
  byId("analysisRetry").hidden=!state.baseWarnings.length;return;
 }
 const controller=new AbortController();state.controller=controller;
 const mapEvidence=Object.create(null),failures=[];state.evidenceFailures=failures;let spatial=null;
 const mapIds=[...new Set(selection.matches.flatMap(row=>row.mapId?[row.mapId]:[]))];
 const spatialPaths=[...new Set(selection.matches.flatMap(row=>row.studyId?state.studyCatalog?.matches.filter(entry=>entry.id===row.studyId).map(entry=>entry.sources.spatial)||[]:[]))];
 const aggregate=()=>{
  const model=enrichSpatialSelection(
  aggregateSpatialSelection({selection,mapCatalog:state.mapCatalog,studyCatalog:state.studyCatalog,mapEvidence,spatial,groupReviewedPlayers:true}),
   state.bundle.advanced);
  addRecovered(model,state.bundle.recovered,state.bundle.advanced);
  model.players.sort((a,b)=>a.teamName.localeCompare(b.teamName,"es")||a.name.localeCompare(b.name,"es"));
  return model;
 };
 const current=()=>version===state.evidenceVersion&&!controller.signal.aborted;
 const repaint=loading=>{
  if(!current())return;
  try{
   let model;
   try{model=aggregate()}
   catch(error){
    if(spatial===null)throw error;
    // A corrupt shot file must not erase separately validated action maps.
    // Reject this source as a whole; never retain its partially read events.
    spatial=null;for(const path of spatialPaths)state.spatialCache.delete(path);
    const warning="No se han podido validar los remates localizados; sus campogramas quedan N/D.";
    if(!failures.includes(warning))failures.push(warning);
    model=aggregate();
   }
   renderModel(model,{failures,loading});
  }catch(error){clearOutput();setStatus("error",String(error.message||error));byId("analysisRetry").hidden=false}
 };
 setStatus("loading","Comprobando mapas y remates de la selección…");
 // Batch responses so the league view never redraws thousands of shots per file.
 let pending;
 const progress=()=>{if(selection.count>1&&current()&&!pending)pending=setTimeout(()=>{pending=null;repaint(true)},120)};
 const requests=mapIds.map(async id=>{
  const entry=state.mapCatalog?.matches.find(item=>item.id===id);if(!entry)return;
  try{
   const key=entry.path+"#"+entry.sha256;let doc=state.mapCache.get(key);
   if(!doc){
    const bytes=await readFile(entry.path,{signal:controller.signal,bytes:true});
    if(!crypto?.subtle)throw Error("No se puede comprobar la muestra en este navegador.");
    const digest=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(value=>value.toString(16).padStart(2,"0")).join("");
    if(digest!==entry.sha256)throw Error("La muestra no coincide con su revisión.");
    doc=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));validatePlayerMapEvidence(doc,entry);
    if(current())state.mapCache.set(key,doc);
   }
   validatePlayerMapEvidence(doc,entry);if(current())mapEvidence[id]=doc;
  }catch{if(current())failures.push("No se ha podido validar el mapa del partido "+id+".")}
  progress();
 });
 // A missing map catalog cannot accredit its additional samples. A complete
 // study still validates its own grids independently against its spatial file.
 // Never use this fallback to bypass a mismatching hash in a present catalog.
 if(!state.mapCatalog)for(const row of selection.matches.filter(item=>item.studyId))requests.push((async()=>{
  const entry=state.studyCatalog?.matches.find(item=>item.id===row.studyId);if(!entry)return;
  try{const doc=await readFile(entry.sources.grids,{signal:controller.signal});if(current())mapEvidence[entry.id]=doc}
  catch{if(current())failures.push("No se han podido consultar las rejillas del estudio "+entry.id+".")}
  progress();
 })());
 for(const path of spatialPaths)requests.push((async()=>{
  try{const doc=state.spatialCache.get(path)||await readFile(path,{signal:controller.signal});if(current()){spatial=doc;state.spatialCache.set(path,doc)}}
  catch{if(current())failures.push("No se han podido consultar los remates localizados.")}
  progress();
 })());
 await Promise.allSettled(requests);clearTimeout(pending);
 if(current()){state.controller=null;repaint(false)}
}

async function loadBase(){
 const version=++state.baseVersion;state.baseController?.abort();state.controller?.abort();++state.evidenceVersion;
 state.baseLoading=true;state.baseWarnings=[];state.bundle=null;clearOutput();renderControls();setStatus("loading","Consultando partidos y cobertura…");byId("analysisRetry").hidden=true;
 const controller=new AbortController();state.baseController=controller;
 const jobs=[
  ["mapCatalog",MAP_CATALOG,validatePlayerMapCatalog,"No se pudo consultar el catálogo de mapas."],
  ["studyCatalog",STUDY_CATALOG,validateMatchStudyCatalog,"No se pudo consultar el catálogo de estudios."],
  ["results",CURRENT_RESULTS_URLS.data,validateCurrentResults,"Resultados diarios N/D; el listado puede ser incompleto."],
  ["resultStatus",CURRENT_RESULTS_URLS.status,validateCurrentStatus,"No se pudo comprobar el estado de actualización de los resultados."],
  ["schedule",STUDY_SCHEDULE_URL,validateStudySchedule,"Calendario sin resultado N/D; el listado puede ser incompleto."],
 ];
 const [loaded,bundle]=await Promise.all([
  Promise.allSettled(jobs.map(async([,url,validate])=>validate(await readFile(url,{signal:controller.signal})))),
  loadSpatialEvidence()
 ]);
 if(version!==state.baseVersion)return;
 loaded.forEach((result,index)=>{state[jobs[index][0]]=result.status==="fulfilled"?result.value:null;if(result.status!=="fulfilled")state.baseWarnings.push(jobs[index][3])});
 state.bundle=bundle;
 if(bundle.advanced&&!bundle.complete)state.baseWarnings.push("No se han podido comprobar todos los archivos espaciales.");
 if(!state.results&&bundle.advanced){
  try{
   const results=fromReports(await readFile("./data/verified/isl-goal-events-2026-12-22.json",{signal:controller.signal}));
   if(version!==state.baseVersion)return;
   state.results=results;
   state.baseWarnings.push("Se utilizan las actas locales hasta el "+day(results.latest_result_date)+".");
  }catch{if(version!==state.baseVersion)return}
 }
 const context=currentResultsContext({data:state.results,status:state.resultStatus,dataError:!state.results,statusError:!state.resultStatus});
 if(context.warning&&context.message)state.baseWarnings.push(context.message);
 try{
  state.index=buildSpatialSelectionIndex({mapCatalog:state.mapCatalog,studyCatalog:state.studyCatalog,results:state.results,schedule:state.schedule});
  for(const row of state.index.matches){
   const m=spatialFixture(row,bundle.advanced);
   if(!m)continue;
   row.spatialId=m.id;row.spatialSource=m.sourceUrl;
   if(!row.mapId&&bundle.recovered.some(f=>agrees(f,m)))row.recoveredId=m.id;
  }
  state.matchKeys=state.matchKeys.map(resolveKey);
 }catch(error){state.index=null;state.baseWarnings.push(String(error.message||error))}
 state.baseLoading=false;state.baseController=null;
 if(!state.index){renderControls();setStatus("error",state.baseWarnings.join(" "));byId("analysisRetry").hidden=false;return}
 await loadSelection({write:false});
}

function changeScope({keepTeam=false}={}){
 if(!keepTeam)state.team="";
 state.matchKeys=[];state.playerKey="";state.selectedShotId="";state.selectedPassingMatch="";state.mode="all";state.routeError=null;
 if(state.league===INDIA&&state.season===ARCHIVE_SEASON){openArchive();return}
 updateURL();
 if(!getAnalysisCompetition(state.league)?.dataAvailable){
  state.baseController?.abort();++state.baseVersion;state.baseController=null;state.baseLoading=false;
  void loadSelection({write:false});return;
 }
 if(!state.index&&!state.baseLoading)void loadBase();else void loadSelection({write:false});
}
byId("analysisCompetition").addEventListener("change",()=>{
 const previous=getAnalysisCompetition(state.league);state.league=byId("analysisCompetition").value;state.season=SEASON;
 changeScope({keepTeam:previous?.project==="india"&&getAnalysisCompetition(state.league)?.project==="india"});
});
byId("analysisSeason").addEventListener("change",()=>{state.season=byId("analysisSeason").value;changeScope()});
byId("analysisTeam").addEventListener("change",()=>{state.team=byId("analysisTeam").value;state.matchKeys=[];state.playerKey="";state.routeError=null;void loadSelection()});
byId("analysisMode").addEventListener("change",()=>{
 const previous=state.mode;state.mode=byId("analysisMode").value;
 if(state.mode==="selected"&&["all","played","last5","last3"].includes(previous))state.matchKeys=state.selection?.matches.map(row=>row.key)||[];
 if(["all","played","last5","last3"].includes(state.mode))state.matchKeys=[];
 if(state.mode==="single"&&state.matchKeys.length!==1)state.matchKeys=[];
 state.routeError=null;void loadSelection();
});
byId("analysisMatch").addEventListener("change",()=>{const key=byId("analysisMatch").value;state.matchKeys=key?[key]:[];state.routeError=null;void loadSelection()});
byId("analysisMatchList").addEventListener("change",event=>{
 if(!event.target.matches("input[data-match-key]"))return;
 state.matchKeys=[...byId("analysisMatchList").querySelectorAll("input:checked")].map(input=>input.value);state.routeError=null;void loadSelection();
});
for(const [id,predicate] of [["analysisAllMatches",()=>true],["analysisWithMaps",hasMap],["analysisClearMatches",()=>false]])byId(id).addEventListener("click",()=>{state.mode="selected";state.matchKeys=scopedRows().filter(predicate).map(row=>row.key);state.routeError=null;void loadSelection()});
byId("analysisBasis").addEventListener("change",()=>{state.basis=byId("analysisBasis").value;updateURL();if(state.model)renderModel(state.model,{loading:!!state.controller})});
byId("analysisPlayer").addEventListener("change",()=>{state.playerKey=byId("analysisPlayer").value;renderPlayer()});
byId("analysisPassingMatch").addEventListener("change",()=>{state.selectedPassingMatch=byId("analysisPassingMatch").value;if(state.model)paintPassing(byId("analysisPassing"),state.model.passing)});
byId("analysisChooseAvailable").addEventListener("click",()=>{
 state.mode="selected";state.matchKeys=availableRows().map(row=>row.key);state.routeError=null;
 byId("analysisStatus").focus({preventScroll:true});void loadSelection();
});
byId("analysisRetry").addEventListener("click",()=>{state.mapCache.clear();state.spatialCache.clear();void loadBase()});
function restoreRoute(){
 Object.assign(state,readRoute());state.matchKeys=state.matchKeys.map(resolveKey);state.playerKey="";
 if(!state.routeError&&state.league===INDIA&&state.season===SEASON&&!state.index&&!state.baseLoading)void loadBase();else void loadSelection({write:false});
}
window.addEventListener("popstate",restoreRoute);
window.addEventListener("pageshow",event=>{if(event.persisted)restoreRoute()});
renderControls();
if(state.routeError){clearOutput();setStatus("error",state.routeError)}
else if(state.league===INDIA&&state.season===ARCHIVE_SEASON)openArchive({replace:true});
else if(!getAnalysisCompetition(state.league)?.dataAvailable)void loadSelection({write:false});
else void loadBase();
