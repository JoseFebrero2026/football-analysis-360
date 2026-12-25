/* FOOTBALL ANALYSIS 360° — Liga piloto: ISL. 
 * Balance de actas conciliado al 22/12/2026; catálogo de clubes recuperable desde el diario.
 * Los resultados diarios, los goles y el histórico mantienen sus cortes propios.
 * No usa datos sintéticos ni infiere información de eventos ausentes.
 */
(function(global){
"use strict";
const LEAGUE="IND_1_super-league",CURRENT="2026/27",PAST="2021/22";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
const URLS=Object.freeze({
 live:ROOT+"live/leagues/"+LEAGUE+".json",
 official:"./data/verified/fc-goa-isl-2026-12-06.json",
 historical:ROOT+"historic/isl-2021-22/teams.json",
 videos:ROOT+"videos/isl-catalog.json",
 roster:ROOT+"live/players/rosters/goa.json",
 manifest:ROOT+"manifest.json"
});
const $=id=>global.document.getElementById(id);
const state={live:null,official:null,history:null,videos:null,roster:null,manifest:null,selected:"FC GOA",historic:"Goa",audit:null};
function safeInt(n){return Number.isSafeInteger(n)&&n>=0}
function fmt(n,d=0){return typeof n==="number"&&Number.isFinite(n)?n.toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:d}):"Sin dato"}
function el(tag,cls,text){const x=global.document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x}
function put(id,v){const x=$(id);if(x)x.textContent=String(v)}
function clear(id){const x=typeof id==="string"?$(id):id;if(x)x.replaceChildren()}
async function get(url){
 const signal=url.startsWith(ROOT)&&global.AbortSignal?.timeout?.(4500);
 const response=await global.fetch(url,{cache:"no-store",...(signal?{signal}:{})});
 if(!response.ok)throw Error("Fuente HTTP "+response.status);
 return response.json();
}
function isRecord(m,club,cut){
 return m&&m.league===LEAGUE&&m.season===CURRENT&&typeof m.date==="string"&&m.date<=cut&&
 (m.home===club||m.away===club)&&safeInt(m.home_goals)&&safeInt(m.away_goals);
}
function tally(rows,club){
 let wins=0,draws=0,losses=0,gf=0,ga=0;
 for(const m of rows){
  const home=m.home===club,a=home?m.home_goals:m.away_goals,b=home?m.away_goals:m.home_goals;
  gf+=a;ga+=b;
  if(a>b)wins++;else if(a<b)losses++;else draws++;
 }
 return {played:rows.length,wins,draws,losses,goals_for:gf,goals_against:ga,points:wins*3+draws};
}
function sampleForTeam(league,official,club){
 if(!league||league.schema!=="fa360.league-v1"||league.competition!==LEAGUE||
  league.season!==CURRENT||!Array.isArray(league.matches))return {ok:false,reason:"El almacén no corresponde a la ISL 2026/27"};
 const isGoa=club==="FC GOA",rows=league.matches.filter(m=>isRecord(m,club,"2026-12-06"));
 if(isGoa){
  const audit=global.FA360LeagueAudit?.audit?.(league,official,club);
  if(!audit?.ok)return {ok:false,reason:audit?.reason||"No se pudo contrastar el balance del FC Goa"};
  return {ok:true,rows:audit.records,totals:audit.verified,scope:"official-verified",date:audit.cut,
   source:audit.source,provenance:"Clasificación oficial ISL + "+audit.archive.played+
    " resultados de almacén y "+audit.added+" resultado oficial adicional; mismo torneo y temporada."};
 }
 const unique=new Set();
 for(const m of rows){const key=[m.date,m.home,m.away].join("|");if(unique.has(key))return {ok:false,reason:"Partidos duplicados en el archivo: "+key};unique.add(key)}
 return {ok:true,rows,totals:tally(rows,club),scope:"partial-snapshot",
  date:String(league.updated_at||"").slice(0,10),source:league.provenance?.url||"",
  provenance:"Muestra parcial archivada; sin conciliación con la clasificación oficial de este club."};
}
function historicTeam(catalog,team){
 if(catalog?.schema!=="fa360.spatial-season-summary-v1"||catalog.season!==PAST||
   catalog.competition!==LEAGUE||!Array.isArray(catalog.teams))return null;
 const t=catalog.teams.find(x=>x.team===team&&x.season===PAST);
 if(!t||!safeInt(t.matches)||!safeInt(t.passes)||!safeInt(t.shots)||
    !safeInt(t.passes_success)||t.passes_success>t.passes||
    !Number.isFinite(t.xg)||t.xg<0||!safeInt(t.progressions)||
    !Array.isArray(t.heat_grid)||t.heat_grid.length!==96||!t.heat_grid.every(safeInt)||
    !Array.isArray(t.pass_network?.links)||!Array.isArray(t.pass_network?.nodes))return null;
 return t;
}
function officialVideos(catalog){
 if(catalog?.schema!=="fa360.video-links-v1"||catalog.status!=="ok"||!Array.isArray(catalog.items))return [];
 return catalog.items.filter(v=>v.channel==="Indian Super League official"&&
  /^https:\/\/www\.youtube\.com\/watch\?v=[a-zA-Z0-9_-]+$/.test(v.url||"")&&
  typeof v.metadata_reverified_at==="string").sort((a,b)=>String(b.published).localeCompare(String(a.published)));
}
function sourceLink(root,href,title){
 if(typeof href!=="string"||!/^https:\/\//.test(href))return;
 const a=el("a","source-link",title);a.href=href;a.target="_blank";a.rel="noopener noreferrer";root.append(a);
}
function fillSelect(id,names,current){
 const s=$(id);clear(s);
 if(id==="currentClub"){const placeholder=el("option","","Seleccionar equipo de la ISL…");placeholder.value="";s.append(placeholder)}
 names.forEach(name=>{const x=el("option","",name);x.value=name;s.append(x)});
 s.value=id==="currentClub"?"":(names.includes(current)?current:names[0]||"");
 s.disabled=!names.length;
}
function requestedClub(names,search){
 if(typeof search!=="string"||!search.length||search.length>8192)return "";
 const values=new URLSearchParams(search).getAll("team");
 return values.length===1&&names.includes(values[0])?values[0]:"";
}
function setTheme(team){
 const theme=global.FA360ClubTheme?.identify?.(LEAGUE,team);
 global.FA360ClubTheme?.apply?.(LEAGUE,team);
 const mark=$("clubWatermark");
 if(!team&&mark)mark.textContent="ISL";
 if(!theme){
  const root=global.document.documentElement;
  root.style.setProperty("--club-primary","#144654");root.style.setProperty("--club-accent","#458a93");
  root.style.setProperty("--navy","#144654");root.style.setProperty("--gold","#458a93");
 }
 const preview=$("selectedClubIdentity");
 if(preview){
  preview.replaceChildren();
  if(!team){
   preview.textContent="Selecciona un equipo para mostrar su identidad";
  }else if(theme?.crest){
   const image=global.document.createElement("img");
   image.alt="Escudo de "+team;
   image.loading="lazy";
   image.decoding="async";
   image.addEventListener("error",()=>{
    if(image.isConnected){
     image.replaceWith(Object.assign(global.document.createElement("strong"),{textContent:team}));
     const info=$("themeEvidence");if(info)info.textContent="No se ha podido cargar el escudo externo. Identidad mostrada con el nombre del club.";
    }
   },{once:true});
   const label=global.document.createElement("strong");label.textContent=team;
   preview.append(image,label);
   image.src=theme.crest;
  }else{
   const label=global.document.createElement("strong");label.textContent=team;preview.append(label);
  }
 }
 const direct=$("openSelectedRival");
 if(direct){
  if(team){
   direct.href="./demo-csu5.html?team="+encodeURIComponent(team)+"#rival";
   direct.textContent="Abrir análisis y mapas actuales de "+team;
   direct.removeAttribute("aria-disabled");
   direct.removeAttribute("tabindex");
  }else{
   direct.href="#actual";
   direct.textContent="Selecciona un club para abrir sus mapas 2026/27";
   direct.setAttribute("aria-disabled","true");
  }
 }
 put("themeEvidence",theme?("Identidad de "+theme.name+" · "+(theme.crest.startsWith("data:")?"escudo local":"imagen enlazada de ISL (sujeta a disponibilidad)")+". Colores del club."):
  team?"Escudo no disponible en el catálogo, sin atribuir identidad falsa.":"Vista neutral de la liga; ningún club elegido.");
}
function renderCurrent(){
 const club=$("currentClub").value;state.selected=club;setTheme(club);
 if(!club){
  ["metricMatches","metricPoints","metricRecord","metricGoals"].forEach(id=>put(id,"—"));
  put("currentStatus","Selecciona un club: sus estadísticas, colores y escudo se mostrarán solo dentro de su análisis.");
  put("currentDetails","Vista de competición: no se asigna a un club ninguna identidad por defecto.");
  put("officialScope","Sin equipo seleccionado.");
  const rows=$("resultRows");if(rows)rows.replaceChildren();
  return;
 }
 const data=state.balances?.get(club)||sampleForTeam(state.live,state.official,club),box=$("currentStatus");
 for(const h of global.document.querySelectorAll?.("[data-balance-heading]")||[])h.textContent=h.dataset.balanceHeading+" · "+(data.ok?data.date.split("-").reverse().join("/"):"N/D");
 const ids=["metricMatches","metricPoints","metricRecord","metricGoals"];
 if(!data.ok){
  ids.forEach(id=>put(id,"—"));
  box.dataset.warning="true";box.textContent="No disponible · "+data.reason;
  put("currentDetails","No se representan comparativas, porcentajes ni rachas sin una muestra contrastada.");
  clear("resultRows");return;
 }
 box.dataset.warning=data.scope==="official-verified"?"false":"true";
 box.textContent=data.scope==="official-verified"?
 "CLASIFICACIÓN OFICIAL CONCILIADA · ISL 2026/27 · corte "+data.date:
 "MUESTRA PARCIAL · ISL 2026/27 · archivo "+data.date+" · no equivale al total de partidos disputados.";
 put("metricMatches",data.totals.played);
 put("metricPoints",data.totals.points);
 put("metricRecord",data.totals.wins+"V · "+data.totals.draws+"E · "+data.totals.losses+"D");
 put("metricGoals",data.totals.goals_for+" / "+data.totals.goals_against);
 put("currentDetails",club+" · "+data.provenance);
 const rows=$( "resultRows");clear(rows);
 data.rows.slice().sort((a,b)=>String(b.date).localeCompare(String(a.date))).forEach(m=>{
  const tr=el("tr");
  const values=[m.date,m.home+" – "+m.away,m.home_goals+"–"+m.away_goals,m.source==="official-verified"?"ISL oficial":"Archivo de resultados"];
  values.forEach(v=>tr.append(el("td","",v)));rows.append(tr);
 });
 if(!data.rows.length){const tr=el("tr");const td=el("td","","Sin encuentros documentados para este equipo.");td.colSpan=4;tr.append(td);rows.append(tr)}
 const link=$("currentSource");link.href=data.source&&data.source.startsWith("https://")?data.source:"https://www.indiansuperleague.com/standings";
 link.textContent=data.scope==="official-verified"?"Consultar clasificación oficial ISL":"Consultar procedencia del archivo (muestra parcial)";
 const officialBadge=$("officialScope");officialBadge.textContent=data.scope==="official-verified"?
  data.rows.length+" partidos contrastados · "+data.date:"Resultados registrados; no clasificados como temporada completa";
}
const SVG="http://www.w3.org/2000/svg";
function svgnode(tag,attributes={},text){
 const n=global.document.createElementNS(SVG,tag);
 Object.entries(attributes).forEach(([key,value])=>n.setAttribute(key,String(value)));
 if(text!==undefined)n.textContent=String(text);
 return n;
}
function svgField(){const svg=svgnode("svg",{viewBox:"0 0 640 390",role:"img","aria-label":"Campograma de eventos históricos 2021/22"}),g=svgnode("g",{"stroke":"#dcebe8",fill:"none","stroke-width":1.5});
 svg.append(svgnode("rect",{x:5,y:5,width:630,height:380,rx:11,fill:"#103d46"}));
 g.append(svgnode("rect",{x:20,y:20,width:600,height:350}),svgnode("line",{x1:320,y1:20,x2:320,y2:370}),
  svgnode("circle",{cx:320,cy:195,r:52}),svgnode("rect",{x:20,y:92,width:102,height:205}),
  svgnode("rect",{x:518,y:92,width:102,height:205}));
 svg.append(g);return svg}
function drawHeat(t){
 const holder=$("heatPitch");clear(holder);
 const svg=svgField(),max=Math.max(...t.heat_grid,1),w=600/12,h=350/8;
 t.heat_grid.forEach((v,i)=>{const x=20+(i%12)*w,y=20+Math.floor(i/12)*h;
  svg.append(svgnode("rect",{x,y,width:w,height:h,fill:"var(--club-accent)",opacity:(.045+.76*v/max).toFixed(3)}))
 });
 holder.append(svg);
}
function drawPasses(t){
 const holder=$("networkPitch");clear(holder);
 const net=t.pass_network,nodes=new Map(net.nodes.filter(x=>Array.isArray(x.location)&&
 x.location.length>=2&&x.location.every(Number.isFinite)).map(x=>[String(x.id),x]));
 const links=net.links.filter(l=>nodes.has(String(l.from))&&nodes.has(String(l.to))&&safeInt(l.passes)&&l.passes>0).sort((a,b)=>b.passes-a.passes).slice(0,18);
 if(!links.length){holder.textContent="Sin enlaces de pase completos disponibles.";return}
 const svg=svgField(),max=links[0].passes;
 const involved=new Set();
 links.forEach(l=>{
  const a=nodes.get(String(l.from)),b=nodes.get(String(l.to));
  involved.add(String(l.from));involved.add(String(l.to));
  const ax=20+a.location[0]*5,ay=20+a.location[1]*(350/80);
  const bx=20+b.location[0]*5,by=20+b.location[1]*(350/80);
  const line=svgnode("line",{x1:ax,y1:ay,x2:bx,y2:by,stroke:"var(--club-accent)","stroke-width":(1+5*l.passes/max).toFixed(2),opacity:.7});
  line.append(svgnode("title",{},a.name+" → "+b.name+": "+l.passes+" pases completados"));svg.append(line);
 });
 for(const n of net.nodes.filter(x=>involved.has(String(x.id)))){
  const [x,y]=[20+n.location[0]*5,20+n.location[1]*(350/80)];
  const node=svgnode("circle",{cx:x,cy:y,r:5,fill:"#e8f6ee",stroke:"var(--club-accent)","stroke-width":1.5});
  node.append(svgnode("title",{},n.name));svg.append(node);
 }
 holder.append(svg);
 const top=links[0],a=nodes.get(String(top.from)),b=nodes.get(String(top.to));
 put("networkScope","ISL 2021/22 · "+t.team+" · "+links.length+" conexiones más frecuentes de la temporada · "+
 a.name+" → "+b.name+": "+top.passes+" pases. No representa posiciones ni asociación de la plantilla actual.");
}
function historicalPlayerRanks(players){
 if(!Array.isArray(players))return [];
 return players.filter(p=>p&&p.id!=null&&typeof p.name==="string"&&
  safeInt(p.passes_success)&&safeInt(p.passes)&&p.passes_success<=p.passes&&
  safeInt(p.matches_with_events)&&safeInt(p.shots)&&safeInt(p.goals)&&
  typeof p.xg==="number"&&Number.isFinite(p.xg)&&p.xg>=0)
  .sort((a,b)=>b.passes_success-a.passes_success||b.matches_with_events-a.matches_with_events).slice(0,8);
}
function renderHistoricPlayers(t){
 const list=$("historicalPlayers");clear(list);
 const players=historicalPlayerRanks(t.players);
 if(!players.length){const tr=el("tr");const td=el("td","","Sin jugadores con eventos individuales contrastables.");td.colSpan=5;tr.append(td);list.append(tr);return}
 for(const p of players){
  const tr=el("tr");
  [p.name,p.matches_with_events,fmt(p.passes_success),p.goals,fmt(p.xg,2)]
   .forEach(x=>tr.append(el("td","",x)));list.append(tr);
 }
 put("playersScope",t.team+" · eventos históricos "+PAST+" · "+players.length+
  " futbolistas con más pases completados en el conjunto disponible (no ranking actual).");
}
function renderHistoric(){
 const name=$("historicClub").value;state.historic=name;
 const t=historicTeam(state.history,name);
 if(!t){
  ["historicMatches","historicPasses","historicShots","historicXg"].forEach(id=>put(id,"—"));
  put("historicStatus","No disponible: faltan registros históricos completos para este equipo.");
  clear("heatPitch");clear("networkPitch");clear("lanePitch");clear("historicalPlayers");put("playersScope","Sin datos individuales históricos verificables.");return;
 }
 put("historicMatches",fmt(t.matches));put("historicPasses",fmt(t.passes_success));
 put("historicShots",fmt(t.shots));put("historicXg",fmt(t.xg,2));
 put("historicStatus",t.team+" · Indian Super League 2021/22 · "+t.matches+
 " partidos con eventos StatsBomb. NO corresponde a la temporada 2026/27.");
 drawHeat(t);drawPasses(t);renderHistoricPlayers(t);
 const ok=global.FA360ThreeLanePitch?.render?.($("lanePitch"),t.progression_lanes,t.progressions,t.matches);
 if(!ok)put("laneStatus","No disponible: la suma de progresiones del archivo no cuadra.");
 else put("laneStatus","ISL 2021/22 · tres carriles sumados del registro histórico · 100 % de progresiones del conjunto de partidos disponible.");
}
function renderVideos(){
 const list=officialVideos(state.videos),root=$("officialVideos");clear(root);
 put("videoCount",list.length+" enlaces oficiales con metadatos revalidados · no equivalen a partidos completos");
 if(!list.length){root.append(el("p","quiet","No hay enlaces oficiales verificables."));return}
 for(const v of list.slice(0,6)){
  const item=el("a","video-item");
  item.href=v.url;item.target="_blank";item.rel="noopener noreferrer";
  item.append(el("strong","",v.title),el("small","",String(v.published||"").slice(0,10)+
   " · canal ISL oficial · tipo de vídeo no clasificado"));
  root.append(item);
 }
 put("videoScope","Metadatos del canal oficial capturados "+String(state.videos.updated_at||"").slice(0,10)+
  ". No hay sincronización verificada con acciones y no se conserva una copia del vídeo.");
}
function renderRoster(){
 const d=state.roster;
 if(d?.schema!=="fa360.club-roster-snapshot-v1"||d.team!=="FC GOA"||d.league!==LEAGUE)return;
 put("rosterCount",d.record_count+" fichas archivadas de FC Goa");
 put("rosterMetrics",d.with_individual_metrics+" / "+d.record_count+" con métricas individuales verificadas");
 put("rosterScope","Copia fechada "+d.original_snapshot_date+
  ". No confirma altas, bajas o minutos actuales ni permite generar radares fiables.");
}
function showSummary(){
 put("coverageCurrent",(safeInt(state.live?.coverage?.matches)?
 fmt(state.live.coverage.matches):"Sin dato")+" marcadores archivados ISL 2026/27 · "+
 (safeInt(state.live?.coverage?.teams)?state.live.coverage.teams:"sin dato")+" clubes · corte parcial.");
 const match=state.manifest?.historical_spatial_matches;
 put("coverageEvents",(safeInt(match)?fmt(match):"Sin dato")+" partidos ISL 2021/22 con eventos espaciales archivados");
 put("coverageTeams",state.history?.teams?.length??"Sin dato");
 put("coverageVideo",officialVideos(state.videos).length+" enlaces oficiales YouTube");
 put("coverageUpdated","Almacén generado "+String(state.manifest?.generated_at||"fecha no indicada").slice(0,16).replace("T"," ")+" UTC.");
}
async function boot(){
 const req=[["live","live"],["official","official"],["videos","videos"],["roster","roster"],["manifest","manifest"]];
 const results=await Promise.allSettled(req.map(([,key])=>get(URLS[key])));
 for(let i=0;i<results.length;i++){
  const name=req[i][0],r=results[i];
  state[name]=r.status==="fulfilled"?r.value:null;
  if(r.status!=="fulfilled")put("sourceErrors","Hay fuentes inaccesibles. Se omiten los campos afectados sin sustituirlos por datos simulados.");
 }
 let names=[];
 if(state.live?.schema==="fa360.league-v1"&&state.live.competition===LEAGUE&&state.live.season===CURRENT&&Array.isArray(state.live.matches))
  names=[...new Set(state.live.matches.flatMap(x=>[x?.home,x?.away]).filter(x=>typeof x==="string"&&x.trim()))].sort((a,b)=>a.localeCompare(b,"es"));
  state.balances=new Map();
  try{
   const engine=await import("../fa360/isl-current-goals-engine.js?v=20261225-fixture");
   const goals=engine.validateOfficialGoals(await get("./data/verified/isl-goal-events-2026-12-22.json"));
   if(goals.references?.length===13){
    names=goals.references.map(r=>({"FC Goa":"FC GOA","Churchill Brothers SC":"Churchill Brothers"})[r.club]||r.club).sort((a,b)=>a.localeCompare(b,"es"));
   }
   for(const club of names){
    const s=engine.clubGoalSummary(goals,club);
    const ref=goals.references?.find(r=>r.club===s?.team&&r.checkedOn===goals.checkedOn);
    if(!s||!engine.referenceMatches(s,ref))continue;
    const rows=s.matches.map(m=>({...m,home_goals:m.homeGoals,away_goals:m.awayGoals,source:"official-verified"}));
    state.balances.set(club,{ok:true,rows,totals:{...s,played:rows.length,goals_for:s.gf,goals_against:s.ga},
     scope:"official-verified",date:goals.checkedOn,source:ref.source,provenance:"Actas de la ISL contrastadas con la clasificación oficial."});
   }
  }catch{put("sourceErrors","No se han podido conciliar las actas de gol con la clasificación.")}
 if(!names.length){
  // Un archivo sin catálogo utilizable tampoco acredita el balance archivado.
  state.live=null;
  try{
   const daily=await import("../fa360/isl-current-results-engine.js?v=20261210-daily-context");
   const snapshot=daily.validateCurrentResults(await get(daily.CURRENT_RESULTS_URLS.data));
   names=snapshot.teams.map(daily.currentSelectorName).sort((a,b)=>a.localeCompare(b,"es"));
   put("sourceErrors","Catálogo de clubes recuperado de los resultados diarios, con partidos incluidos hasta "+daily.formatCurrentDay(snapshot.latest_result_date)+
    ". No hay una copia semanal válida: el balance se comprueba con las actas.");
  }catch(e){
   put("sourceErrors","No se ha podido obtener un catálogo de clubes válido. Los selectores siguen deshabilitados. Vuelve a cargar la página para consultar de nuevo los clubes.");
  }
 }
 if(names.length){
  fillSelect("currentClub",names,"");
  const visual=$("visualCurrentClub");
  if(visual){
   clear(visual);const empty=el("option","","Seleccionar equipo de la ISL…");empty.value="";visual.append(empty);
   for(const name of names){const opt=el("option","",name);opt.value=name;visual.append(opt)}
   visual.disabled=false;
  }
  const requested=requestedClub(names,global.location?.search||"");
  if(requested){$("currentClub").value=requested;if(visual)visual.value=requested}
 }
 const r=$("currentClub");setTheme("");if(r&&!r.disabled)renderCurrent();
 renderVideos();renderRoster();showSummary();
 r?.addEventListener("change",renderCurrent);
 const visual=$("visualCurrentClub"),link=$("visualCurrentOpen"),report=$("visualCurrentReport");
 function updateVisual(){
  if(!visual||!link)return;
  const club=visual.value;
  link.href=club?"./demo-csu5.html?team="+encodeURIComponent(club)+"#rival":"#analisis-visual-actual";
  link.textContent=club?"Abrir análisis visual 2026/27 de "+club+" ›":"Selecciona un equipo para consultar el análisis visual";
  link.setAttribute("aria-disabled",club?"false":"true");
  link.tabIndex=club?0:-1;
  if(report){report.href=club?"./informe-rival-isl.html?team="+encodeURIComponent(club):"#analisis-visual-actual";report.textContent=club?"Generar informe profesional y PDF de "+club+" ›":"Selecciona un equipo para generar su informe profesional";report.setAttribute("aria-disabled",club?"false":"true");report.tabIndex=club?0:-1;}
 }
 visual?.addEventListener("change",updateVisual);updateVisual();
 // Notify the independent daily-results and study panels after a return link
 // restores a club. No explicit, valid team means the neutral league view.
 if(r?.value)r.dispatchEvent(new Event("change",{bubbles:true}));
}

global.FA360ISLPilot=Object.freeze({sampleForTeam,historicTeam,officialVideos,tally,historicalPlayerRanks});
if(global.document.readyState==="loading")global.document.addEventListener("DOMContentLoaded",boot);else boot();
})(window);
