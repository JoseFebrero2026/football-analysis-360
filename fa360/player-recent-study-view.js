import {RECENT_SEASONS,LEAGUE_ID,RECOVERABLE,validateRecentMatch,readRecentBlocks,recoverMissing,buildRecentStudy,exportValidatedStudy} from "./player-recent-study-engine.js";
import {loadClubSpatialSeason} from "./player-season-spatial-engine.js";
import {drawClubSpatialSeason} from "./player-season-spatial-view.js";
import {loadSpatialPair} from "./player-spatial-comparison-engine.js";
import {drawSpatialComparison} from "./player-spatial-comparison-view.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):String(v);
const select=items=>{const el=make("select");for(const [v,t] of items)el.add(new Option(t,v));return el};
const setOptions=(el,items,value)=>{el.replaceChildren();for(const [v,t] of items)el.add(new Option(t,v));if(items.some(x=>x[0]===value))el.value=value};
const field=(label,control)=>{const e=make("label",label);e.append(control);return e};
const names={players:"Estadísticas individuales",advancedPlayers:"Estadísticas avanzadas",heatmaps:"Mapa de calor",shots:"Remates"};
const states={missing:"Ausente",empty:"Sin registros",invalid:"Estructura no válida",validated:"Estructura validada"};
const ns="http://www.w3.org/2000/svg";
function svg(tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e}
function pitch(label){
 const s=svg("svg",{viewBox:"0 0 105 74",role:"img","aria-label":label});
 s.style.cssText="display:block;width:100%;height:auto;max-height:300px";
 s.append(svg("rect",{width:105,height:74,rx:1.5,fill:"#103f49"}));
 for(let i=0;i<8;i+=2)s.append(svg("rect",{x:i*105/8,y:0,width:105/8,height:68,fill:"#fff",opacity:.035}));
 return s;
}
function markings(s){
 const g=svg("g",{stroke:"#dcefed","stroke-width":.28,fill:"none"});
 g.append(svg("rect",{x:.5,y:.5,width:104,height:67}),svg("path",{d:"M52.5 .5V67.5 M.5 13.84H16.5V54.16H.5 M104.5 13.84H88.5V54.16H104.5 M.5 24.84H5.5V43.16H.5 M104.5 24.84H99.5V43.16H104.5"}),svg("circle",{cx:52.5,cy:34,r:9.15}),svg("circle",{cx:11,cy:34,r:.35,fill:"#fff"}),svg("circle",{cx:94,cy:34,r:.35,fill:"#fff"}));
 s.append(g,svg("text",{x:52.5,y:72,"font-size":2.5,"text-anchor":"middle",fill:"#fff"},"Dirección de ataque →"));return s;
}
function chart(title){const c=make("article");c.className="card";c.style.cssText="border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:9px;padding:13px;min-width:0;background:#fff";c.append(make("h3",title));return c}
function heatChart(p){
 const c=chart("Mapa de calor · 16 × 12");
 if(!p.heat){c.append(make("p","N/D · No hay cuadrícula individual validada."));return c}
 const s=pitch("Mapa de calor de acciones registradas"),max=Math.max(...p.heat.grid,1);
 for(let i=0;i<p.heat.grid.length;i++){const n=p.heat.grid[i];if(!n)continue;const q=n/max,r=svg("rect",{x:i%16*105/16,y:Math.floor(i/16)*68/12,width:105/16,height:68/12,fill:q>.75?"#ff6554":q>.4?"#ffb42c":"#f4df73",opacity:.25+.7*q});r.append(svg("title",{},n+" acciones"));s.append(r)}
 c.append(markings(s),make("p",fmt(p.heat.total)+" acciones registradas · densidad relativa de esta muestra. No es GPS ni ocupación sin balón."));return c;
}
function shotChart(p){
 const c=chart("Mapa de finalización");
 if(p.shots===null){c.append(make("p","N/D · No hay listado de remates validado."));return c}
 if(!p.shots.length){c.append(make("p","Sin remates atribuidos al ID en los bloques observados. No acredita por sí solo un cero oficial."));return c}
 const s=pitch("Localización de remates"),usable=p.shots.filter(x=>x.loc);
 for(const x of usable){
  const r=svg("circle",{cx:x.loc[0],cy:x.loc[1],r:x.xg===null?1.2:1.1+2.7*Math.sqrt(x.xg),fill:x.result==="Goal"?"#ffbc00":x.onTarget===true?"#6de0bf":"#ecf0f3",stroke:"#092e37","stroke-width":.35});
  r.append(svg("title",{},(x.matchId?"Partido "+x.matchId+" · ":"")+"Min "+fmt(x.minute)+(x.added?"+"+x.added:"")+" · "+fmt(x.result)+" · xG "+fmt(x.xg)+" · "+x.id));s.append(r)
 }
 c.append(markings(s));
 const xg=p.shots.every(x=>x.xg!==null)?p.shots.reduce((a,b)=>a+b.xg,0):null;
 c.append(make("p",usable.length+" / "+p.shots.length+" remates con coordenadas · goles registrados "+p.shots.filter(x=>x.result==="Goal").length+" · xG "+fmt(xg)+". Amarillo: gol; verde: a puerta; blanco: resto o sin clasificación. Autogoles separados: "+fmt(p.ownGoals)+"."));
 return c;
}
export function renderRecentStudy(container,{client,recoverRequest}={}){
 let matches=[],selected=null,results=null,study=null,controller=null,sequence=0,disposed=false;
 const root=make("section");root.className="panel";
 const intro=make("p","Consulta un encuentro finalizado de la temporada reciente, sin cargar toda la liga. Se leen primero los bloques existentes en Supabase. Si faltan los tres bloques individuales conocidos, se pueden recuperar a petición expresa, solo para esta sesión.");intro.className="small";
 const season=select(RECENT_SEASONS.map(s=>[s,s.slice(0,4)+"/"+s.slice(-2)]));season.value="2026/2027";
 const club=select([["","Todos los clubes"]]),match=select([["","Seleccionar encuentro"]]),clubB=select([["same","Mismo club que A"]]);club.disabled=match.disabled=clubB.disabled=true;
 const filters=make("div");filters.className="choices";filters.append(field("Temporada",season),field("Club A / estudio individual",club),field("Encuentro finalizado",match),field("Club B / comparación",clubB));
 const loadCalendar=make("button","Cargar calendario almacenado"),loadMatch=make("button","Leer estadísticas del partido"),loadSeason=make("button","Acumular mapas de temporada por club"),compare=make("button","Comparar mapas de dos jugadores"),recover=make("button","Recuperar bloques ausentes"),cancel=make("button","Cancelar"),download=make("button","Exportar bloques validados JSON");
 loadMatch.disabled=loadSeason.disabled=compare.disabled=recover.disabled=download.disabled=true;cancel.hidden=true;
 const buttons=make("div");buttons.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:10px 0";buttons.append(loadCalendar,loadMatch,loadSeason,compare,recover,cancel,download);
 const status=make("div","Selecciona una temporada y carga el calendario.");status.className="status";status.setAttribute("role","status");
 const audit=make("div");audit.className="table-wrap";
 const picker=select([["","Seleccionar jugador"]]);picker.disabled=true;const pfield=field("Futbolista identificado por ID original",picker);pfield.hidden=true;
 const result=make("div"),seasonHost=make("section");seasonHost.hidden=true;seasonHost.className="panel";const comparisonHost=make("section");comparisonHost.hidden=true;comparisonHost.className="panel";const note=make("p","Esta validación comprueba estructuras, identificadores y coordenadas, no certifica la exhaustividad ni exactitud del proveedor. Los datos recuperados no se escriben en la base ni se agregan al comparador de temporada. Los pases, acciones defensivas y recepciones requieren eventos con coordenadas; no se deducen a partir de recuentos.");note.className="small";
 root.append(make("h3","Estudio individual reciente · ISL"),intro,filters,buttons,status,audit,pfield,result,seasonHost,comparisonHost,note);container.append(root);
 function setStatus(s){status.textContent=s}
 function clearStudy(){comparisonHost.hidden=true;comparisonHost.replaceChildren();seasonHost.hidden=true;seasonHost.replaceChildren();selected=null;results=null;study=null;recover.disabled=download.disabled=true;audit.replaceChildren();result.replaceChildren();picker.replaceChildren();picker.disabled=true;pfield.hidden=true}
 function invalidate(){sequence++;controller?.abort();controller=null;cancel.hidden=true;loadCalendar.disabled=false;season.disabled=false;club.disabled=clubB.disabled=!matches.length;match.disabled=!matches.length;clearStudy();loadMatch.disabled=!match.value;compare.disabled=!club.value||!matches.length}
 function fillMatches(){
  const list=matches.filter(m=>!club.value||m.home_team_id===club.value||m.away_team_id===club.value);
  setOptions(match,[["","Seleccionar encuentro"],...list.map(m=>[m.match_id,(m.date||m.match_date||m.kickoff_utc||"")+" · "+m.home_team_name+" – "+m.away_team_name+" · "+m.match_id])]);match.disabled=!list.length;loadMatch.disabled=true;loadSeason.disabled=compare.disabled=!club.value||!list.length;
 }
 function fillCalendar(){
  const teams=new Map(matches.flatMap(m=>[[m.home_team_id,m.home_team_name],[m.away_team_id,m.away_team_name]]));
  setOptions(club,[["","Todos los clubes"],...[...teams].sort((a,b)=>a[1].localeCompare(b[1],"es"))]);setOptions(clubB,[["same","Mismo club que A"],...[...teams].sort((a,b)=>a[1].localeCompare(b[1],"es"))]);club.disabled=clubB.disabled=!teams.size;fillMatches();
 }
 function drawPlayer(){
  result.replaceChildren();const p=study?.people.find(x=>x.id===picker.value);if(!p)return;
  result.append(make("h3",p.name),make("p",p.team+" · "+p.id+" · "+study.season+" · "+study.matchId));
  if(p.conflict)result.append(make("p","Advertencia de consistencia: "+p.conflict+" No se combinan sus estadísticas."));
  const kpis=make("div");kpis.className="choices";
  for(const [name,value] of [["Minutos",p.minutes],...["goals","assists","passes","recoveries"].map(key=>{const x=p.metrics.find(m=>m.key===key);return [x?.label||key,x?.value]})]){
   const card=make("div");card.style.cssText="background:#fff;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;padding:12px";const n=make("strong",fmt(value));n.style.cssText="display:block;font-size:23px";card.append(n,make("span",name));kpis.append(card)
  }
  result.append(kpis);
  const grid=make("div");grid.className="choices";grid.style.margin="12px 0";grid.append(heatChart(p),shotChart(p));result.append(grid);
  const details=make("details");details.append(make("summary","Indicadores y definiciones originales"));
  const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");["Indicador","Valor observado","Definición"].forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
  for(const x of p.metrics){const r=make("tr");[x.label,fmt(x.value),fmt(x.definition)].forEach(v=>r.append(make("td",v)));b.append(r)}t.append(b);wrap.append(t);details.append(wrap);result.append(details);
 }
 function draw(){
  if(!selected||!results)return;
  const previous=picker.value;
  study=buildRecentStudy(selected,season.value,results);
  audit.replaceChildren();const table=make("table"),head=make("thead"),tr=make("tr");["Bloque","Estado de lectura","Origen","Validación previa","Consulta fuente","Observación"].forEach(x=>tr.append(make("th",x)));head.append(tr);table.append(head);const body=make("tbody");
  for(const x of study.blocks){const r=make("tr");[names[x.type],states[x.status],x.origin,fmt(x.validationStatus),fmt(x.checkedAt),fmt(x.reason)].forEach(v=>r.append(make("td",v)));body.append(r)}table.append(body);audit.append(table);
  setOptions(picker,[["","Seleccionar jugador"],...study.people.map(p=>[p.id,p.team+" · "+p.name+" · "+fmt(p.minutes)+" min"])],previous);
  picker.disabled=!study.people.length;pfield.hidden=!study.people.length;
  recover.disabled=typeof recoverRequest!=="function"||!results.some(r=>RECOVERABLE.includes(r.type)&&r.status!=="validated");download.disabled=!results.some(r=>r.status==="validated");drawPlayer();
 }
 async function run(task){
  if(controller||disposed)return;const seq=++sequence,ctl=new AbortController();controller=ctl;
  for(const x of [loadCalendar,loadMatch,loadSeason,compare,recover,download,season,club,clubB,match])x.disabled=true;cancel.hidden=false;
  try{await task(ctl.signal,()=>!disposed&&sequence===seq&&!ctl.signal.aborted)}
  catch(e){if(!disposed&&sequence===seq)setStatus(ctl.signal.aborted?"Consulta cancelada. No se guardan ni agregan lecturas interrumpidas.":"No disponible: "+String(e.message||e))}
  finally{if(!disposed&&sequence===seq){controller=null;cancel.hidden=true;loadCalendar.disabled=season.disabled=false;club.disabled=clubB.disabled=!matches.length;match.disabled=!matches.length;loadMatch.disabled=!match.value;loadSeason.disabled=compare.disabled=!club.value||!matches.some(m=>[m.home_team_id,m.away_team_id].includes(club.value));if(results)draw()}}
 }
 season.onchange=()=>{invalidate();matches=[];fillCalendar();setStatus("Temporada modificada. Carga el calendario.")};
 club.onchange=()=>{invalidate();fillMatches();setStatus("Selecciona el encuentro.")};
 match.onchange=()=>{invalidate();setStatus("Pulsa Leer estadísticas del partido.")};
 clubB.onchange=()=>{comparisonHost.hidden=true;comparisonHost.replaceChildren()};
 picker.onchange=drawPlayer;cancel.onclick=()=>controller?.abort();
 loadCalendar.onclick=()=>{clearStudy();matches=[];fillCalendar();run(async(signal,active)=>{
  setStatus("Consultando calendario almacenado…");
  const all=await client.matches(LEAGUE_ID,season.value,{signal});if(!active())return;
  matches=all.filter(m=>m.status==="finished").map(m=>validateRecentMatch(m,season.value));fillCalendar();
  setStatus(matches.length+" encuentros finalizados en el calendario almacenado. No se ha consultado al proveedor.");
 })};
 loadMatch.onclick=()=>{const m=matches.find(x=>x.match_id===match.value);if(!m)return;clearStudy();run(async(signal,active)=>{
  setStatus("Leyendo bloques de "+m.match_id+" desde Supabase…");const blocks=await client.matchData(m.match_id,{signal});if(!active())return;
  const audited=readRecentBlocks(m,blocks,season.value);selected=m;results=audited;draw();
  setStatus("Leídos "+audited.filter(x=>x.status==="validated").length+"/"+audited.length+" bloques con estructura reconocida · "+study.people.length+" identidades encontradas. Selecciona un jugador.");
 })};
 loadSeason.onclick=()=>{if(!club.value||loadSeason.disabled)return;const clubId=club.value,selectedSeason=season.value;clearStudy();match.value="";run(async(signal,active)=>{
  const sample=await loadClubSpatialSeason(client,{season:selectedSeason,clubId,matches,signal,onProgress:p=>setStatus("Lectura espacial del club · "+p.done+" / "+p.total+" partidos almacenados")});if(!active())return;
  drawClubSpatialSeason(seasonHost,sample,{heatChart,shotChart});setStatus("Acumulado del club preparado · "+sample.fixtures.filter(f=>f.state==="read").length+" / "+sample.fixtures.length+" partidos leídos. Selecciona un jugador. No se han solicitado nuevas descargas al proveedor.");
 })};
 compare.onclick=()=>{if(compare.disabled||!club.value)return;const a=club.value,b=clubB.value==="same"?a:clubB.value,s=season.value;clearStudy();match.value="";run(async(signal,active)=>{
  const pair=await loadSpatialPair(client,{season:s,clubA:a,clubB:b,matches,signal,onProgress:p=>setStatus("Comparación · club "+p.side+" · "+p.done+" / "+p.total+" partidos")});if(!active())return;
  drawSpatialComparison(comparisonHost,pair);setStatus("Muestras preparadas. Selecciona dos jugadores. Solo lectura del almacén; sin descargas directas al proveedor.");
 })};
 recover.onclick=()=>{if(!selected||!results||recover.disabled)return;run(async(signal,active)=>{
  const recovered=await recoverMissing(selected,season.value,results,recoverRequest,{signal,onProgress:t=>setStatus("Recuperando "+names[t]+" · máximo tres consultas directas.")});if(!active())return;
  results=recovered.results;draw();setStatus("Consultas directas realizadas: "+recovered.requests+". "+(recovered.stopped||"Lectura finalizada.")+" Los datos solo están en esta sesión.");
 })};
 download.onclick=()=>{
  if(!selected||!results||controller)return;
  const data=exportValidatedStudy(selected,season.value,results),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=make("a");a.href=url;a.download="FA360-"+selected.match_id+"-bloques-validados.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return ()=>{disposed=true;sequence++;controller?.abort();root.remove();matches=[];results=study=selected=null};
}
