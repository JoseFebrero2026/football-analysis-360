/* FOOTBALL ANALYSIS 360° — Comparativa independiente multiclub ISL 2026/27
 * Corte colectivo validado y fechado, NO eventos posicionales.
 * No usa datos de la temporada 2021/22 ni depende de FC Goa.
 */
(function(w){
"use strict";
const d=w.document, LEAGUE="IND_1_super-league", SEASON="2026/27";
const el=id=>d.getElementById(id);
const normal=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const integer=n=>Number.isSafeInteger(n)&&n>=0;
let snapshot=null,loadState=null,contextInitialized=false,contextError="",contextWarning="";
const CONTEXT_FIELDS=Object.freeze(["compareTeams","compareCompetition","compareSeason"]);
function contextPair(data,ids){
 if(!audit(data)||!Array.isArray(ids)||ids.length!==2||ids[0]===ids[1]||
  ids.some(id=>typeof id!=="string"||!/^[1-9]\d{0,8}$/.test(id)))return null;
 const pair=ids.map(id=>data.clubs.find(club=>String(club.isl_club_id)===id));
 return pair.every(Boolean)?pair:null;
}
function readComparisonContext(search,data){
 if(typeof search!=="string"||search.length>4096)return {ids:[],invalid:true};
 const params=new URLSearchParams(search);
 if(!CONTEXT_FIELDS.some(key=>params.has(key)))return {ids:[],invalid:false};
 if(CONTEXT_FIELDS.some(key=>params.getAll(key).length!==1)||
  params.get("compareCompetition")!==LEAGUE||params.get("compareSeason")!==SEASON)return {ids:[],invalid:true};
 const ids=params.get("compareTeams").split(",");
 return contextPair(data,ids)?{ids,invalid:false}:{ids:[],invalid:true};
}
function comparisonContextUrl(href,data,ids,{team,clearTeam=false}={}){
 const url=new URL(href);
 if(!["http:","https:"].includes(url.protocol))throw Error("URL de comparación incompatible.");
 if(!Array.isArray(ids)||(ids.length&&!contextPair(data,ids)))throw Error("La pareja requiere dos IDs oficiales distintos de la ISL 2026/27.");
 for(const key of CONTEXT_FIELDS)url.searchParams.delete(key);
 if(ids.length){url.searchParams.set("compareTeams",ids.join(","));url.searchParams.set("compareCompetition",LEAGUE);url.searchParams.set("compareSeason",SEASON)}
 if(clearTeam)url.searchParams.delete("team");
 else if(team!==undefined){
  if(!audit(data)||!data.clubs.some(club=>club.name===team))throw Error("Equipo de análisis no documentado en esta colección.");
  url.searchParams.set("team",team);
 }
 return url.href;
}
function selectedIds(){return [el("compareClubA")?.value||"",el("compareClubB")?.value||""]}
function syncComparisonContext(options={}){
 if(!w.location?.href||!w.history)return;
 const ids=selectedIds();
 try{
  const href=comparisonContextUrl(w.location.href,snapshot,contextPair(snapshot,ids)?ids:[],options);
  if(href!==w.location.href)w.history.replaceState(w.history.state,"",href);
  contextWarning="";
 }catch{
  contextWarning="La selección sigue disponible en esta página, pero no se pudo actualizar su enlace.";
 }
}
function resetComparisonContext(){
 if(el("competition")?.value===LEAGUE)return;
 contextInitialized=true;contextError="";w.FA360ComparePendingTeam=null;
 for(const id of ["compareClubA","compareClubB"]){const select=el(id);if(select)select.value=""}
 syncComparisonContext({clearTeam:true});render();
}
function syncRivalTeamContext(){
 const team=el("team");
 if(!snapshot||!team||team.disabled||el("competition")?.value!==LEAGUE||
  w.FA360ActiveLeagueId!==LEAGUE||team.dataset.season!==SEASON)return;
 const club=snapshot.clubs.find(item=>normal(item.name)===normal(team.value));
 syncComparisonContext(club?{team:club.name}:{clearTeam:true});
}
function audit(data){
 return !!w.FA360ClubTotals?.audit(data).ok;
}
function metric(c,key){return w.FA360ClubTotals?.perMatch(c,key)??null}
function format(n){return n===null?"N/D":n.toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})}
function clear(root){if(root)root.replaceChildren()}
function tag(t,text,cls){const node=d.createElement(t);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text);return node}
function setStatus(msg,ready=false){
 const elStatus=el("compareStatus");if(elStatus){elStatus.textContent=msg;elStatus.dataset.ready=String(ready)}
}
function populate(){
 const previous=selectedIds();
 const requested=contextInitialized?null:readComparisonContext(w.location?.search||"",snapshot);
 const restored=requested?requested.ids:previous;
 contextInitialized=true;
 if(requested?.invalid)contextError="El enlace no contiene una pareja válida de esta competición y temporada. ";
 for(const id of ["compareClubA","compareClubB"]){
  const select=el(id);if(!select)return;
  clear(select);
  const placeholder=tag("option","Selecciona club…");placeholder.value="";select.append(placeholder);
  for(const club of [...snapshot.clubs].sort((a,b)=>a.name.localeCompare(b.name,"es"))){
   const opt=tag("option",club.name);opt.value=String(club.isl_club_id);select.append(opt);
  }
  select.disabled=false;
  const value=restored[id==="compareClubA"?0:1]||"";
  select.value=snapshot.clubs.some(club=>String(club.isl_club_id)===value)?value:"";
 }
}
function summary(root,club,label){
 const panel=tag("section",undefined,"compare-team"),head=tag("div",undefined,"compare-team-header");
 head.append(tag("small",label),tag("strong",club.name));panel.append(head);
 const indicators=tag("div",undefined,"compare-team-indicators");
 for(const [name,value] of [
  ["Clasificación",club.official_rank+"º"],
  ["PJ",club.played],
  ["V / E / D",club.won+" / "+club.drawn+" / "+club.lost],
  ["Puntos",club.points],
  ["GF / GC",club.gf+" / "+club.ga]
 ]){const item=tag("div",undefined,"compare-indicator");item.append(tag("small",name),tag("strong",value));indicators.append(item)}
 panel.append(indicators);root.append(panel);
}
const FIELDS=[
 ["Puntos / partido","points",true],
 ["Goles a favor / partido","gf",true],
 ["Goles recibidos / partido","ga",false],
 ["Remates / partido","shots",true],
 ["Ocasiones creadas / partido","chances_created",true]
];
function bars(root,a,b){
 for(const [title,key,more] of FIELDS){
  const va=metric(a,key),vb=metric(b,key),max=Math.max(.001,va||0,vb||0);
  const card=tag("section",undefined,"compare-metric"),label=tag("div",undefined,"compare-metric-head");
  label.append(tag("strong",title),tag("small","Normalizado por PJ"));card.append(label);
  const aRows=[[a,va,"a"],[b,vb,"b"]];
  for(const [club,val,side] of aRows){
   const container=tag("div",undefined,"compare-metric-row");
   const line=tag("div",undefined,"compare-metric-label");line.append(tag("span",club.name),tag("strong",format(val)));
   const track=tag("div",undefined,"compare-metric-track"),fill=tag("span",undefined,"compare-metric-fill compare-"+side);
   fill.style.width=val===null?"0%":(100*val/max).toFixed(2)+"%";
   if(val!==null&&va!==null&&vb!==null){
    const ahead=more?(val>= (side==="a"?vb:va)):(val<= (side==="a"?vb:va));
    if(ahead)line.dataset.lead="true";
   }
   track.append(fill);container.append(line,track);card.append(container);
  }
  root.append(card);
 }
}

/* Radar colectivo. Escala porcentual respecto al máximo de la liga en el MISMO corte.
   No es un percentil; en GC se invierte para que hacia fuera signifique mejor. */
const RADAR_FIELDS=Object.freeze([
 {key:"points",label:"Puntos/PJ",higher:true},
 {key:"gf",label:"Goles/PJ",higher:true},
 {key:"ga",label:"Menos GC/PJ",higher:false},
 {key:"shots",label:"Remates/PJ",higher:true},
 {key:"chances_created",label:"Ocasiones/PJ",higher:true}
]);
function radarValues(data,club){
 if(!data||!club||!audit(data))return null;
 const matches=RADAR_FIELDS.map(field=>{
  const all=data.clubs.map(c=>metric(c,field.key));
  if(all.some(v=>v===null))return null;
  const max=Math.max(...all),val=metric(club,field.key);
  if(max<=0||val===null)return null;
  const norm=field.higher?val/max:1-val/max;
  return {key:field.key,label:field.label,raw:val,relative:Math.max(0,Math.min(1,norm))};
 });
 return matches.some(v=>v===null)?null:matches;
}
function renderRadar(first,second){
 const host=el("compareRadar");if(!host)return;
 clear(host);
 host.append(tag("h3","Radar comparativo · indicadores ISL 2026/27"));
 if(!first||!second||!snapshot||first.isl_club_id===second.isl_club_id){
  host.append(tag("p","Selecciona dos clubes distintos para construir el radar con el mismo corte y fuente.","compare-radar-note"));return;
 }
 const aa=radarValues(snapshot,first),bb=radarValues(snapshot,second);
 if(!aa||!bb){host.append(tag("p","N/D · faltan indicadores comparables de la liga para construir el radar.","compare-radar-note"));return}
 const ns="http://www.w3.org/2000/svg";
 const svg=(name,attrs={})=>{const x=d.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));return x};
 const diagram=svg("svg",{viewBox:"0 0 640 450",role:"img","aria-label":"Radar de cinco indicadores por partido, relativos a los 13 clubes: "+first.name+" y "+second.name});
 const cx=320,cy=226,r=176,N=RADAR_FIELDS.length,angle=i=>-Math.PI/2+i*2*Math.PI/N;
 const pt=(i,value)=>[cx+r*value*Math.cos(angle(i)),cy+r*value*Math.sin(angle(i))];
 const polygon=(points,attrs)=>svg("polygon",{points:points.map(p=>p.join(",")).join(" "),...attrs});
 for(const step of [.25,.5,.75,1])diagram.append(polygon(RADAR_FIELDS.map((_,i)=>pt(i,step)),{fill:"none",stroke:"#b6cdd6","stroke-width":1,"stroke-dasharray":step===1?"none":"4 5"}));
 RADAR_FIELDS.forEach((field,i)=>{
  const end=pt(i,1);
  diagram.append(svg("line",{x1:cx,y1:cy,x2:end[0],y2:end[1],stroke:"#b6cdd6","stroke-width":1}));
  const place=pt(i,1.18),label=svg("text",{x:place[0],y:place[1],"text-anchor":"middle",fill:"#164054","font-size":15,"font-weight":700});
  label.textContent=field.label;diagram.append(label);
 });
 for(const [vals,color] of [[aa,"#1b5879"],[bb,"#e2a72c"]]){
  const coords=vals.map((v,i)=>pt(i,v.relative));
  diagram.append(polygon(coords,{fill:color,"fill-opacity":".20",stroke:color,"stroke-width":3,"stroke-linejoin":"round"}));
  coords.forEach(([x,y])=>diagram.append(svg("circle",{cx:x,cy:y,r:4.5,fill:color,stroke:"#fff","stroke-width":1.5})));
 }
 host.append(diagram);
 const legend=tag("div",undefined,"compare-radar-legend");
 for(const [club,color] of [[first,"#1b5879"],[second,"#e2a72c"]]){
  const entry=tag("span",club.name);entry.style.setProperty("--radar-team",color);legend.append(entry);
 }
 host.append(legend);
 const detail=tag("p","Normalización descriptiva: 100 % = mayor tasa observada entre los 13 clubes en este corte; en goles encajados se invierte (0 = mayor GC/PJ). Una posición cercana al centro NO significa 0 goles reales. No es un radar de métricas tácticas ni de eventos espaciales.","compare-radar-note");
 host.append(detail);
}
function interpretation(first,second){
 const host=el("compareInterpretation");if(!host)return;
 clear(host);
 host.append(tag("h3","Interpretación para el cuerpo técnico · comparación A/B"));
 if(!first||!second||first.isl_club_id===second.isl_club_id){
  host.append(tag("p","Selecciona dos equipos distintos para obtener una lectura estadística de los indicadores disponibles."));return;
 }
 const observed=tag("p",undefined,"compare-observation");
 const keys=[["points","puntos/PJ"],["gf","GF/PJ"],["ga","GC/PJ"],["shots","remates/PJ"],["chances_created","ocasiones creadas/PJ"]];
 const segments=keys.map(([key,label])=>label+": "+first.name+" "+format(metric(first,key))+", "+second.name+" "+format(metric(second,key)));
 observed.textContent="Datos observados · corte "+snapshot.results_cutoff+". "+segments.join(" · ")+".";
 host.append(observed);
 const advantages=keys.filter(([key])=>{
  const a=metric(first,key),b=metric(second,key);
  return a!==null&&b!==null&&(key==="ga"?a<b:a>b);
 }).map(([,label])=>label);
 const summary=tag("p",advantages.length?
  first.name+" presenta mejor valor que "+second.name+" en "+advantages.length+" de los cinco indicadores observados ("+advantages.join(", ")+"). Esto describe diferencias de rendimiento, no causas tácticas."
  :"No se observa una ventaja uniforme del equipo A en estos cinco indicadores; conviene examinar cada tasa antes de concluir.", "compare-observation");
 host.append(summary);
 host.append(tag("p","Hipótesis por contrastar con vídeo y eventos: origen de los remates, comportamiento en presión, zonas de progresión, relaciones de pase y estructura defensiva. No se infieren de esta tabla.","compare-interpretive-caution"));
 host.append(tag("p","Decisión para el cuerpo técnico: utilizar estas cifras como guía para seleccionar secuencias de vídeo, no para recomendar un sistema, un ajuste de presión o una debilidad por carril sin evidencia táctica.","compare-interpretive-caution"));
}

function byId(value){return snapshot?.clubs.find(x=>String(x.isl_club_id)===String(value))||null}
function render(){
 const first=byId(el("compareClubA")?.value),second=byId(el("compareClubB")?.value);
 const s=el("compareSummary"),b=el("compareBars");
 clear(s);clear(b);
 renderRadar(first,second);interpretation(first,second);w.FA360TeamGoals?.render?.();
 for(const id of ["compareOpenA","compareOpenB","comparePrint"]){const button=el(id);if(button)button.disabled=true}
 if(!snapshot){setStatus("Todavía no se ha validado la clasificación de los 13 clubes.",false);return}
 if(!first||!second){setStatus(contextError+"Selecciona dos clubes distintos de la ISL para comparar sus cifras de 2026/27."+(contextWarning?" "+contextWarning:""),false);return}
 if(first.isl_club_id===second.isl_club_id){setStatus("Selecciona dos equipos distintos. La comparación no puede hacerse contra el mismo club.",false);return}
 summary(s,first,"EQUIPO A");summary(s,second,"EQUIPO B");bars(b,first,second);
 for(const id of ["compareOpenA","compareOpenB","comparePrint"]){const button=el(id);if(button)button.disabled=false}
 setStatus("ISL 2026/27 · corte colectivo "+w.FA360ClubTotals.formatDay(snapshot.results_cutoff)+" · "+first.name+" frente a "+second.name+". Mismo alcance y métricas por partido."+(loadState?.warning?" "+loadState.warning:"")+(contextWarning?" "+contextWarning:""),true);
}
function openAnalysis(side){
 const club=byId(el(side==="a"?"compareClubA":"compareClubB")?.value);
 const current=el("team"),competition=el("competition");
 if(!club||!current||!competition)return;
 // Update the explicit club before any asynchronous league load reads it.
 syncComparisonContext({team:club.name});
 // El nombre visible no certifica que el almacen corresponda a ISL:
 // contrastar competencia realmente cargada y temporada.
 const option=[...current.options].find(opt=>normal(opt.value)===normal(club.name));
 const ready=w.FA360ActiveLeagueId===LEAGUE&&competition.value===LEAGUE&&
  current.dataset.season===SEASON&&!current.disabled&&!!option;
 w.FA360ComparePendingTeam=ready?null:club.name;
 if(![...competition.options].some(opt=>opt.value===LEAGUE)){
  const opt=tag("option","Indian Super League · 2026/27");opt.value=LEAGUE;competition.append(opt);
 }
 competition.value=LEAGUE;competition.disabled=false;
 if(ready){
  current.value=option.value;current.dispatchEvent(new Event("change",{bubbles:true}));
 }else{
  setStatus("Abriendo "+club.name+" · verificando datos ISL 2026/27…",false);
  competition.dispatchEvent(new Event("change",{bubbles:true}));
 }
 d.querySelector('[data-tab="rival"]')?.click();
 el("rivalVisualReport")?.scrollIntoView?.({behavior:"smooth",block:"start"});
}
async function load(){
 try{
  if(!w.FA360ClubTotals)throw Error("Contrato de estadísticas colectivas no disponible");
  loadState=await w.FA360ClubTotals.loadCurrent();
  const d=loadState.snapshot;
  if(!audit(d))throw Error("Temporada, cobertura o totales incompatibles");
  snapshot=d;populate();syncComparisonContext();syncRivalTeamContext();render();
  const heading=el("compareCutoff");if(heading)heading.textContent="INDIAN SUPER LEAGUE · TEMPORADA "+SEASON+" · CORTE COLECTIVO "+w.FA360ClubTotals.formatDay(d.results_cutoff);
  const link=el("compareSource");if(link){
   link.replaceChildren();
   link.append(tag("span","Fuente documental ISL · corte "+d.results_cutoff+" · fecha de recopilación "+d.snapshot_date+". Datos colectivos: no implican cobertura de eventos de pase o posición. Las cronologías de goles conservan su propio corte. "+(loadState.warning||"")+" "));
   const a=tag("a","Clasificación oficial ISL");a.href=d.sources?.standings||"https://www.indiansuperleague.com/standings";a.target="_blank";a.rel="noopener noreferrer";link.append(a);
  }
 }catch(err){setStatus("Comparativa no disponible: "+err.message+"; no se mostrarán métricas de muestra parcial.",false)}
}
function init(){
 ["compareClubA","compareClubB"].forEach(id=>el(id)?.addEventListener("change",()=>{contextError="";syncComparisonContext();render()}));
 el("competition")?.addEventListener("change",resetComparisonContext);
 el("team")?.addEventListener("change",syncRivalTeamContext);
 el("compareOpenA")?.addEventListener("click",()=>openAnalysis("a"));
 el("compareOpenB")?.addEventListener("click",()=>openAnalysis("b"));
 el("comparePrint")?.addEventListener("click",()=>{d.body.classList.add("fa360-print-comparison");w.print()});
 w.addEventListener("afterprint",()=>d.body.classList.remove("fa360-print-comparison"));
 load();
}
w.FA360TeamCompare={audit,metric,radarValues,readComparisonContext,comparisonContextUrl,render,load};
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
