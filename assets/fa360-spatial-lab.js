/* FOOTBALL ANALYSIS 360° — Análisis espacial con trazabilidad estricta.
 * Estadísticas actuales: no fabricamos coordenadas. ISL 2021/22: StatsBomb Open Data.
 * Red de pases agregada de events por temporada; remates únicamente de un encuentro
 * seleccionado y de los eventos originales validados contra el resumen del almacén.
 */
(function(global){
"use strict";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/historic/isl-2021-22/";
const RAW="https://raw.githubusercontent.com/hudl/open-data/master/data/events/";
const $=id=>document.getElementById(id);
const V={index:null,team:null,match:null,shotRequest:0,loadingIndex:null,rawCache:new Map(),matchSample:null};
const SVG="http://www.w3.org/2000/svg";
function number(v){return typeof v==="number"&&Number.isFinite(v)}
function count(n){return number(n)?n.toLocaleString("es-ES"):"Sin dato"}
function decimal(n){return number(n)?n.toLocaleString("es-ES",{maximumFractionDigits:2}):"Sin dato"}
function pathSafe(id){return /^\d{5,12}$/.test(String(id))}
function el(tag,props={},text){
 const x=document.createElement(tag);Object.entries(props).forEach(([k,v])=>x.setAttribute(k,String(v)));if(text!==undefined)x.textContent=String(text);return x;
}
function svgEl(tag,props={},text){
 const x=document.createElementNS(SVG,tag);Object.entries(props).forEach(([k,v])=>x.setAttribute(k,String(v)));if(text!==undefined)x.textContent=String(text);return x;
}
function clear(root){root.replaceChildren()}
function put(id,v){const n=$(id);if(n)n.textContent=String(v)}
function setStatus(msg,warning=false){
 const x=$("spatialDataStatus");if(x){x.textContent=msg;x.dataset.warning=warning?"true":"false"}
}
function fieldSVG(label){
 const svg=svgEl("svg",{viewBox:"0 0 760 476",role:"img","aria-label":label});
 svg.append(svgEl("rect",{x:10,y:12,width:740,height:455,rx:14,fill:"#0b3440"}));
 const field=svgEl("g",{stroke:"#d4e9e5","stroke-width":1.6,"stroke-opacity":.65,fill:"none"});
 [
  svgEl("rect",{x:40,y:28,width:680,height:400}),
  svgEl("line",{x1:380,y1:28,x2:380,y2:428}),
  svgEl("circle",{cx:380,cy:228,r:60}),
  svgEl("rect",{x:40,y:138,width:118,height:180}),
  svgEl("rect",{x:602,y:138,width:118,height:180}),
  svgEl("rect",{x:40,y:184,width:42,height:88}),
  svgEl("rect",{x:678,y:184,width:42,height:88})
 ].forEach(x=>field.append(x));
 svg.append(field);return svg;
}
function px(x){return 40+680*x/120}
function py(y){return 28+400*y/80}
function location(raw){return Array.isArray(raw)&&raw.length>=2&&number(raw[0])&&number(raw[1])&&raw[0]>=0&&raw[0]<=120&&raw[1]>=0&&raw[1]<=80?raw:null}
function emptyPitch(id,reason){
 const x=$(id);if(!x)return;clear(x);const box=el("div",{class:"empty-pitch"});
 box.append(el("span",{class:"empty-mark"},"—"),el("strong",{},"No disponible"),el("span",{},reason));x.append(box);
}
function getPlayers(){const info=networkData();return info?.nodes?.filter(n=>location(n.location)&&n.id!=null)||[]}
function periodAllowed(event,period){
 if(period==="all")return true;
 if(period==="extra")return event?.period===3||event?.period===4;
 return event?.period===Number(period);
}
function shotZone(p){
 if(!p?.loc)return null;
 const [x,y]=p.loc;
 if(x>=114&&y>=30&&y<=50)return "Área pequeña";
 if(x>=102&&y>=18&&y<=62)return "Área grande";
 return "Fuera del área";
}
function matchPassNetwork(events,id,period="all"){
 const byId=new Map(),edges=new Map();
 for(const e of events){
  if(e?.type?.name!=="Pass"||String(e.team?.id)!==String(id)||!periodAllowed(e,period)||e.pass?.outcome)continue;
  const from=e.player,to=e.pass?.recipient,loc=location(e.location);
  if(!from?.id||!to?.id||!loc)continue;
  const key=String(from.id)+"|"+String(to.id);
  edges.set(key,(edges.get(key)||0)+1);
  let p=byId.get(String(from.id));
  if(!p){p={id:String(from.id),name:from.name||"No identificado",passes:0,actions:0,sx:0,sy:0,n:0};byId.set(String(from.id),p)}
  p.passes++;p.sx+=loc[0];p.sy+=loc[1];p.n++;
  if(!byId.has(String(to.id)))byId.set(String(to.id),{id:String(to.id),name:to.name||"No identificado",passes:0,actions:0,sx:0,sy:0,n:0});
 }
 // Receptor sin acciones propias en esta muestra: posición desconocida, se omite del dibujo.
 const nodes=[...byId.values()].filter(p=>p.n>0).map(p=>({
  id:p.id,name:p.name,passes:p.passes,location:[p.sx/p.n,p.sy/p.n]
 }));
 const validIds=new Set(nodes.map(n=>n.id));
 const links=[...edges].map(([key,passes])=>{const [from,to]=key.split("|");return {from,to,passes}})
  .filter(x=>validIds.has(x.from)&&validIds.has(x.to)).sort((a,b)=>b.passes-a.passes);
 return {nodes,links};
}
function networkData(){
 return $("networkScope")?.value==="match"?V.matchSample?.network:V.team?.pass_network;
}
function renderPassNetwork(){
 const target=$("passNetworkPitch");if(!target)return;
 const data=networkData();
 if(!data||!Array.isArray(data.nodes)||!Array.isArray(data.links)||!data.links.length){
  emptyPitch("passNetworkPitch","No existen conexiones verificadas de pases para el club histórico.");put("passFoot","");return;
 }
 const nodes=getPlayers(),nodesById=new Map(nodes.map(n=>[String(n.id),n]));
 const only=$("passPlayer").value;
 const isMatch=$("networkScope")?.value==="match";
 const raw=data.links.filter(l=>nodesById.has(String(l.from))&&nodesById.has(String(l.to))&&number(l.passes)&&l.passes>0);
 const filtered=raw.filter(l=>!only||String(l.from)===only||String(l.to)===only).sort((a,b)=>b.passes-a.passes);
 if(!filtered.length){emptyPitch("passNetworkPitch",isMatch?"No hay conexiones completas verificadas en este partido y periodo.":"No existen conexiones para el filtro elegido.");put("passFoot","");clear($("passLinks"));return}
 const subset=filtered.slice(0,40),max=Math.max(...subset.map(l=>l.passes),1),svg=fieldSVG("Red de pases completados: "+V.team.team+" · "+(isMatch?"partido "+V.match?.date:"temporada")+" · ISL 2021/22");
 const defs=svgEl("defs"),marker=svgEl("marker",{id:"f360Arrow",viewBox:"0 0 10 10",refX:9,refY:5,markerWidth:4,markerHeight:4,orient:"auto-start-reverse"});
 marker.append(svgEl("path",{d:"M0 0 L10 5 L0 10 z",fill:"#ffd46c"}));defs.append(marker);svg.prepend(defs);
 for(const l of subset){
  const from=nodesById.get(String(l.from)),to=nodesById.get(String(l.to));
  const ax=px(from.location[0]),ay=py(from.location[1]),bx=px(to.location[0]),by=py(to.location[1]);
  const line=svgEl("line",{x1:ax,y1:ay,x2:bx,y2:by,stroke:"#ffc548","stroke-width":(1.0+5*l.passes/max).toFixed(2),"stroke-opacity":.54,"marker-end":"url(#f360Arrow)"});
  line.append(svgEl("title",{},from.name+" → "+to.name+" · "+count(l.passes)+" pases completados"));svg.append(line);
 }
 const involved=new Set(subset.flatMap(l=>[String(l.from),String(l.to)]));
 for(const n of nodes.filter(n=>!only||String(n.id)===only||involved.has(String(n.id)))){
  const [x,y]=[px(n.location[0]),py(n.location[1])],size=Math.min(13,Math.max(6,5+Math.sqrt(number(n.passes)?n.passes:0)/6));
  const circle=svgEl("circle",{cx:x,cy:y,r:size,fill:"#eff9f6",stroke:"#ffd46c","stroke-width":1.6});
  circle.append(svgEl("title",{},n.name+" · "+count(n.passes)+" intentos de pase · posición media de acciones"));svg.append(circle);
  svg.append(svgEl("text",{x,y:y-size-5,"text-anchor":"middle",fill:"#fff","font-size":10,"font-weight":750},n.name.split(" ").slice(-1)[0].slice(0,13)));
 }
 clear(target);target.append(svg);
 const top=subset.slice(0,3).map(l=>nodesById.get(String(l.from)).name+" → "+nodesById.get(String(l.to)).name+": "+count(l.passes)).join(" · ");
 put("passFoot",(isMatch?"Partido seleccionado · "+periodLabel($("matchPeriod").value):"Temporada 2021/22")+" · "+count(subset.length)+" conexiones visibles (máximo 40) de "+count(raw.length)+" disponibles. "+top+". Posición media de eventos de pase, NO formación táctica ni tracking.");
 renderPassTable(subset,nodesById);
}
function renderPassTable(links,nodes){
 const target=$("passLinks");clear(target);
 const top=links.slice(0,6);
 for(const [i,l] of top.entries()){
  const line=el("div",{class:"connection-row"}),title=el("span",{},String(i+1)+". "+nodes.get(String(l.from)).name+" → "+nodes.get(String(l.to)).name);
  const c=el("strong",{},count(l.passes));line.append(title,c);target.append(line);
 }
}
function initPlayerFilter(){
 const select=$("passPlayer");clear(select);select.append(el("option",{value:""},"Todas las conexiones"));
 const nodes=getPlayers().sort((a,b)=>(b.passes||0)-(a.passes||0));
 nodes.forEach(p=>select.append(el("option",{value:p.id},p.name)));
 select.disabled=!nodes.length;
}
function matchesForTeam(team){
 if(!team||!V.index?.matches)return [];
 return V.index.matches.filter(m=>m.season==="2021/22"&&(m.home===team.team||m.away===team.team)&&pathSafe(m.id)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
}
function renderTeam(){
 const team=V.team;
 if(!team)return;
 put("historicalTeam",team.team+" · ISL 2021/22");
 put("historyCoverage",count(team.matches)+" partidos con eventos · "+count(team.ball_actions)+" acciones con balón · "+count(team.passes_success)+" pases completados");
 V.matchSample=null;
 const ticker=$("historicBadge");
 if(ticker)ticker.textContent=team.team;
 if($("networkScope").value==="season"){initPlayerFilter();renderPassNetwork()}else{emptyPitch("passNetworkPitch","Selecciona un partido; se analizarán únicamente sus pases cotejados.");clear($("passLinks"))}
 const items=matchesForTeam(team),select=$("histMatch"),prior=select.value;
 clear(select);select.append(el("option",{value:""},"Selecciona un partido documentado"));
 items.forEach(m=>select.append(el("option",{value:m.id},m.date+" · "+m.home+" "+m.home_goals+"-"+m.away_goals+" "+m.away)));
 select.disabled=!items.length;
 if(items.length){select.value=items.some(m=>m.id===prior)?prior:String(items[0].id);loadShots()}else{emptyPitch("shotsForPitch","No hay eventos de remate verificados.");emptyPitch("shotsAgainstPitch","No hay eventos de remate verificados.");setStatus("Sin partidos documentados para este equipo histórico.",true)}
}
async function requestJson(url){
 const response=await fetch(url,{cache:"force-cache"});if(!response.ok)throw Error("Fuente HTTP "+response.status);return response.json();
}
function renderMatchSelect(){
 const index=V.index;
 if(!index||index.schema!=="fa360.spatial-catalog-v1"||index.season!=="2021/22"||!Array.isArray(index.matches))throw Error("Catálogo histórico incompleto");
 renderTeam();
}
async function loadIndex(){
 try{V.index=await requestJson(ROOT+"index.json");renderMatchSelect()}
 catch(err){setStatus("No disponible el índice de partidos: "+err.message,true)}
}
function invalidateHistorical(){
 V.shotRequest++;
 V.team=null;V.match=null;V.matchSample=null;
 const select=$("histMatch");if(select){clear(select);select.disabled=true}
 const player=$("passPlayer");if(player){clear(player);player.disabled=true}
 for(const id of ["passNetworkPitch","shotsForPitch","shotsAgainstPitch","passLinks","shotsForZones","shotsAgainstZones"]){
  const n=$(id);if(n)clear(n);
 }
 for(const id of ["passFoot","shotsForCount","shotsAgainstCount","shotMethod"])put(id,"Sin datos del equipo seleccionado");
 setStatus("Sin correspondencia histórica verificada. No se muestran eventos del club anterior.",true);
}
function onTeamChange(team){
 if(!team||team.season!=="2021/22"){setStatus("Selecciona un club con eventos históricos.",true);return}
 V.team=team;V.match=null;V.shotRequest++;put("historyCoverage","Consultando catálogo histórico…");
 if(V.index)renderTeam();else setStatus("Consultando catálogo histórico StatsBomb…");
}
function periodLabel(value){return value==="1"?"1.ª parte":value==="2"?"2.ª parte":value==="extra"?"prórroga":"partido completo"}
function shotPoints(events,id,period="all"){
 return events.filter(e=>e?.type?.name==="Shot"&&String(e.team?.id)===String(id)&&periodAllowed(e,period))
  .map(e=>({id:e.id,player:e.player?.name||"Jugador no identificado",minute:e.minute,
   loc:location(e.location),period:e.period,xg:number(e.shot?.statsbomb_xg)?e.shot.statsbomb_xg:null,
   outcome:e.shot?.outcome?.name||"Desconocido"}));
}
function drawShots(id,shots,{attacking,team,date}){
 const box=$(id);clear(box);
 if(!shots.length){emptyPitch(id,"Ningún tiro registrado por el proveedor en el periodo elegido.");renderShotZones(attacking?"shotsForZones":"shotsAgainstZones",[]);return}
 if(shots.some(s=>!s.loc)){emptyPitch(id,"La fuente no aporta coordenadas para todos los tiros. Se omite el mapa para no aparentar cobertura completa.");renderShotZones(attacking?"shotsForZones":"shotsAgainstZones",[]);return}
 const svg=fieldSVG((attacking?"Remates efectuados por ":"Remates recibidos por ")+team+" · "+date);
 for(const s of shots){
  const x=attacking?s.loc[0]:120-s.loc[0],y=attacking?s.loc[1]:80-s.loc[1];
  const goal=s.outcome==="Goal",circle=svgEl("circle",{
   cx:px(x),cy:py(y),r:goal?8:5.5,stroke:"#123544","stroke-width":1.4,fill:goal?"#f9c84e":"#d4f6e5",opacity:.94
  });
  const title=s.player+" · "+s.outcome+" · "+(number(s.minute)?s.minute+"'":"minuto no indicado")+
   " · posición origen "+s.loc[0].toFixed(1)+","+s.loc[1].toFixed(1)+
   (s.xg!==null?" · xG "+decimal(s.xg):" · xG sin dato");circle.append(svgEl("title",{},title));svg.append(circle);
 }
 const legend=svgEl("g",{fill:"#d9eeeb","font-size":11});legend.append(svgEl("circle",{cx:38,cy:460,r:5,fill:"#d4f6e5"}),svgEl("text",{x:51,y:464},"Remate"),
  svgEl("circle",{cx:139,cy:460,r:6,fill:"#f9c84e"}),svgEl("text",{x:151,y:464},"Gol"));
 svg.append(legend);box.append(svg);
 const goals=shots.filter(s=>s.outcome==="Goal").length,xgCount=shots.filter(s=>s.xg!==null).length;
 put(attacking?"shotsForCount":"shotsAgainstCount",periodLabel($("matchPeriod").value)+" · "+count(shots.length)+" remates · "+count(goals)+" goles"+(xgCount===shots.length?" · xG total "+decimal(shots.reduce((sum,s)=>sum+s.xg,0)):" · xG incompleto"));
 renderShotZones(attacking?"shotsForZones":"shotsAgainstZones",shots);
}
function renderShotZones(id,shots){
 const root=$(id);if(!root)return;clear(root);
 if(!shots.length||shots.some(s=>!s.loc))return;
 const areas=["Área pequeña","Área grande","Fuera del área"];
 areas.forEach(name=>{
  const countInZone=shots.filter(s=>shotZone(s)===name).length;
  const box=el("div"),n=el("strong",{},count(countInZone)),title=el("span",{},name);
  box.append(n,title);root.append(box);
 });
}
function validateAndRender(match,summary,raw){
 if(!Array.isArray(raw)||raw.length<30)throw Error("Origen sin suficientes eventos");
 if(summary?.schema!=="fa360.spatial-events-v1"||summary.season!=="2021/22"||
    String(summary.match?.source_match_id)!==String(match.id))throw Error("El archivo de contraste no corresponde al partido");
 const teamId=match.home===V.team.team?match.home_team_id:match.away_team_id;
 const opponentId=match.home===V.team.team?match.away_team_id:match.home_team_id;
 const own=summary.teams?.find(t=>String(t.team_id)===String(teamId));
 const against=summary.teams?.find(t=>String(t.team_id)===String(opponentId));
 if(!own||!against)throw Error("Inconsistencia de identificadores originales del proveedor");
 const ours=shotPoints(raw,teamId),theirs=shotPoints(raw,opponentId);
 if(ours.length!==own.shots||theirs.length!==against.shots)throw Error("Recuento de tiros diferente entre fuente original y almacén. Diagrama bloqueado.");
 const period=$("matchPeriod").value;
 const subsetOurs=shotPoints(raw,teamId,period),subsetAgainst=shotPoints(raw,opponentId,period);
 V.matchSample={id:String(match.id),raw,network:matchPassNetwork(raw,teamId,period)};
 // No reutilizar la red agregada de temporada para un partido filtrado.
 if($("networkScope").value==="match"){initPlayerFilter();renderPassNetwork()}
 drawShots("shotsForPitch",subsetOurs,{attacking:true,team:V.team.team,date:match.date});
 drawShots("shotsAgainstPitch",subsetAgainst,{attacking:false,team:V.team.team,date:match.date});
 put("shotMethod","En ataque: el origen del remate en coordenadas 120×80 (portería rival a la derecha). En contra: coordenadas espejadas x'=120−x, y'=80−y para mostrar el área propia a la izquierda; no representa la orientación física del estadio. "+count(raw.length)+" eventos inspeccionados del partido.");
 setStatus("Eventos cotejados contra recuento COMPLETO del partido antes de filtrar · "+periodLabel($("matchPeriod").value)+" · "+match.date+" · "+match.home+" "+match.home_goals+"-"+match.away_goals+" "+match.away+" · StatsBomb 2021/22.");
}
async function loadShots(){
 const id=$("histMatch").value,seq=++V.shotRequest;
 if(!id||!pathSafe(id))return;
 const match=matchesForTeam(V.team).find(m=>String(m.id)===id);
 if(!match){setStatus("Partido no localizado en índice histórico.",true);return}
 V.match=match;V.matchSample=null;
 if($("networkScope").value==="match"){emptyPitch("passNetworkPitch","Verificando pases del partido seleccionado…");clear($("passLinks"))}
 setStatus("Contrastando eventos de "+match.home+"–"+match.away+" con StatsBomb 2021/22…");
 emptyPitch("shotsForPitch","Consultando ubicaciones originales de los tiros…");
 emptyPitch("shotsAgainstPitch","Contrastando con los recuentos del almacén…");
 put("shotsForCount","");put("shotsAgainstCount","");put("shotMethod","");clear($("shotsForZones"));clear($("shotsAgainstZones"));
 try{
  let pair=V.rawCache.get(id);
  if(!pair){
   pair=await Promise.all([requestJson(ROOT+id+".json"),requestJson(RAW+id+".json")]);
   V.rawCache.set(id,pair);
   if(V.rawCache.size>3)V.rawCache.delete(V.rawCache.keys().next().value);
  }
  if(seq!==V.shotRequest)return;
  validateAndRender(match,pair[0],pair[1]);
 }catch(e){if(seq!==V.shotRequest)return;
  emptyPitch("shotsForPitch","No disponible: "+e.message);
  emptyPitch("shotsAgainstPitch","No disponible: "+e.message);
  setStatus("No se pueden certificar los puntos del encuentro: "+e.message,true);
  V.matchSample=null;if($("networkScope").value==="match"){emptyPitch("passNetworkPitch","Datos de partido no contrastados.");clear($("passLinks"))}
 }
}
function updateCurrent(name,league){
 const team=String(name||"Equipo por seleccionar"),season="2026/27";
 put("currentSpatialTeam",team+" · "+season);put("currentSpatialLeague",String(league||"Competición no seleccionada"));
 put("currentCoverage","SIN EVENTOS ESPACIALES ACTUALES VERIFICADOS");
 if(global.FA360ClubTheme?.apply)global.FA360ClubTheme.apply(league,team);
 else {const crest=$("clubWatermark");if(crest)crest.textContent=team.slice(0,25).toUpperCase()}
}
function init(){
 $("histMatch").addEventListener("change",loadShots);
 $("passPlayer").addEventListener("change",renderPassNetwork);
 $("networkScope").addEventListener("change",()=>{
  if($("networkScope").value==="match"){
   if(V.matchSample){initPlayerFilter();renderPassNetwork()}else{emptyPitch("passNetworkPitch","Esperando datos cotejados del partido.");clear($("passLinks"))}
  }else{initPlayerFilter();renderPassNetwork()}
 });
 $("matchPeriod").addEventListener("change",()=>{
  // Se parte siempre del encuentro completo; nunca se divide un total agregado.
  if(V.matchSample?.raw&&V.match){
   try{
    const id=V.match.home===V.team.team?V.match.home_team_id:V.match.away_team_id;
    V.matchSample.network=matchPassNetwork(V.matchSample.raw,id,$("matchPeriod").value);
    if($("networkScope").value==="match"){initPlayerFilter();renderPassNetwork()}
    loadShots();
   }catch{loadShots()}
  }else loadShots();
 });
 const club=$("historic");if(club)club.addEventListener("change",()=>{const t=global.FA360HistoricTeam?.();if(t)onTeamChange(t)});
 updateCurrent($("team")?.value,$("competition")?.value);
 loadIndex();
}
global.FA360SpatialLab=Object.freeze({init,onTeamChange,updateCurrent,invalidateHistorical});
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})(window);
