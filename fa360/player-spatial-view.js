import {SEASON,collectPlayer,summarize,drawable} from "./player-spatial-engine.js";
import {resolveHistoricalStudy,spatialDossierUrl,historicalDossier} from "./player-dossier-engine.js";
import {buildSpatialReport} from "./player-report-model.js";
import {openPlayerReport} from "./player-report-view.js";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/historic/isl-2021-22/";
const RAW="https://raw.githubusercontent.com/hudl/open-data/master/data/events/";
const $=id=>document.getElementById(id),make=(t,s)=>{const x=document.createElement(t);if(s!==undefined)x.textContent=s;return x};
const ns="http://www.w3.org/2000/svg";
const node=(t,a={},s)=>{const x=document.createElementNS(ns,t);for(const [k,v] of Object.entries(a))x.setAttribute(k,String(v));if(s!==undefined)x.textContent=s;return x};
const fmt=v=>v==null?"N/D":v.toLocaleString("es-ES",{maximumFractionDigits:2});
const sid=x=>String(x??"");
const names={Pass:"Pase",Shot:"Remate",Carry:"Conducción",Dribble:"Regate","Ball Receipt*":"Recepción",Pressure:"Presión",Interception:"Interceptación","Ball Recovery":"Recuperación",Clearance:"Despeje",Block:"Bloqueo",Tackle:"Entrada"};
const label=t=>names[t]||t;
const colors={Pressure:"#6fd4e7",Interception:"#ffbf39","Ball Recovery":"#8be2a5",Clearance:"#eceff4",Block:"#c3a2f5",Tackle:"#ff806f"};
const cfg=[["heat","Mapa de calor","Origen de acciones con balón: pases, recepciones, remates, conducciones y regates."],["shots","Finalización","Origen de los remates; círculo mayor = mayor xG registrado."],["passes","Distribución del balón","Pases desde su origen a su destino; flecha y resultado."],["defence","Intervenciones defensivas","Localización y tipo de acción, incluidas presiones."],["carries","Conducciones y regates","Trayectorias de conducción y puntos de regate."],["receipts","Mapa de recepciones","Lugar del evento de recepción, no inferido."],["keeper","Portería","Eventos propios del portero con ubicación registrada."]];
const state={index:null,teams:[],catalog:[],actions:[],loaded:null,controller:null,cache:new Map(),sequence:0};
function setStatus(s){$("status").textContent=s}
async function json(url,signal){const r=await fetch(url,{signal,cache:"force-cache"});if(!r.ok)throw Error("Fuente HTTP "+r.status);return r.json()}
function options(el,items,preferred){el.replaceChildren();for(const [v,t] of items)el.add(new Option(t,v));if(items.some(x=>x[0]===preferred))el.value=preferred;el.disabled=!items.length}
function matchesFor(name){return state.catalog.filter(m=>m.home===name||m.away===name)}
function clubData(){return state.teams.find(t=>t.team===$("club").value)}
function invalidate(){state.controller?.abort();state.sequence++;state.controller=null;state.loaded=null;state.actions=[];$("cancel").hidden=true;$("report").hidden=true;$("print").disabled=true;$("load").disabled=!$("player").value||!$("match").value;setStatus("Selección modificada · pulsa Actualizar estudio.")}
function fillClub(){
 const t=clubData(),matches=matchesFor(t?.team);const previous=$("player").value;
 options($("player"),(t?.players||[]).filter(p=>p.id!=null&&typeof p.name==="string").sort((a,b)=>a.name.localeCompare(b.name,"es")).map(p=>[sid(p.id),p.name]),t?.team==="Goa"?"26754":previous);
 options($("match"),[...matches.map(m=>[sid(m.id),m.date+" · "+m.home+" "+m.home_goals+"–"+m.away_goals+" "+m.away]),["season","Todos los encuentros archivados ("+matches.length+")"]],sid(matches[0]?.id));
 invalidate();
}
function pitch(title){
 const svg=node("svg",{viewBox:"0 0 120 86",role:"img","aria-label":title});
 svg.append(node("rect",{x:0,y:0,width:120,height:86,rx:2,fill:"#0f4650"}));
 const g=node("g",{stroke:"#e5f1ef","stroke-width":.28,fill:"none",opacity:.78});
 for(let i=0;i<12;i+=2)svg.append(node("rect",{x:i*10,y:0,width:10,height:80,fill:"#fff",opacity:.035}));
 g.append(node("rect",{x:0.6,y:.6,width:118.8,height:78.8}),node("line",{x1:60,y1:.6,x2:60,y2:79.4}),node("circle",{cx:60,cy:40,r:9.15}),node("rect",{x:.6,y:18,width:17.4,height:44}),node("rect",{x:102,y:18,width:17.4,height:44}),node("rect",{x:.6,y:30,width:5.4,height:20}),node("rect",{x:114,y:30,width:5.4,height:20}),node("circle",{cx:12,cy:40,r:.4,fill:"#fff"}),node("circle",{cx:108,cy:40,r:.4,fill:"#fff"}));
 svg.append(g,node("text",{x:60,y:84,"font-size":2.5,"text-anchor":"middle",fill:"#e5f1ef"},"Dirección de ataque →"));return svg
}
function tooltip(a){return label(a.type)+" · partido "+a.matchId+" · min "+(a.minute??"N/D")+" · "+(a.outcome||"resultado no clasificado")+(a.xg!=null?" · xG "+fmt(a.xg):"")+(a.recipient?" · "+a.recipient:"")+" · ID "+a.id}
function dot(svg,a,color,r=1.35){const e=node("circle",{cx:a.loc[0],cy:a.loc[1],r,fill:color,stroke:"#082f38","stroke-width":.22,opacity:.9});e.append(node("title",{},tooltip(a)));svg.append(e)}
function arrow(svg,a,color){const [x,y]=a.loc,[u,v]=a.end,d=Math.hypot(u-x,v-y);const g=node("g",{opacity:.68});g.append(node("line",{x1:x,y1:y,x2:u,y2:v,stroke:color,"stroke-width":.55,"stroke-linecap":"round"}));if(d>.5){const dx=(u-x)/d,dy=(v-y)/d,s=Math.min(2,d*.6);g.append(node("path",{d:"M"+u+","+v+" L"+(u-s*dx+.52*s*dy)+","+(v-s*dy-.52*s*dx)+" L"+(u-s*dx-.52*s*dy)+","+(v-s*dy+.52*s*dx)+" Z",fill:color}))}g.append(node("title",{},tooltip(a)));svg.append(g)}
function legend(card,items){const l=make("div");l.className="legend";for(const [name,color] of items){const s=make("span"),i=make("i");i.style.background=color;s.append(i,document.createTextNode(name));l.append(s)}card.append(l)}
function heatColor(q){return q>.75?"#ff6554":q>.4?"#ffb42c":"#f4df73"}
function renderChart(key,title,desc,s){
 const c=make("article");c.className="card";c.append(make("h3",title));const p=make("p",desc);p.className="muted";c.append(p);
 const a=key==="heat"?s.heatActions:s.groups[key],valid=key==="heat"?a.filter(x=>x.loc):a.filter(drawable);
 const maxDraw=key==="passes"||key==="carries"?900:3500;
 if(!a.length||!valid.length){const empty=make("div",a.length?"Sin coordenadas suficientes para dibujar.":"Sin eventos de este tipo en el filtro seleccionado.");empty.className="empty";c.append(empty)}
 else if(valid.length>maxDraw&&key!=="heat"){
  const empty=make("div","Muestra demasiado densa para un diagrama legible ("+valid.length+" acciones). Selecciona un partido o una franja.");empty.className="empty";c.append(empty)
 }else{
  const svg=pitch(title);
  if(key==="heat"){
   const max=Math.max(...s.grid,1);s.grid.forEach((v,i)=>{if(!v)return;const rect=node("rect",{x:i%12*10,y:Math.floor(i/12)*10,width:10,height:10,fill:heatColor(v/max),opacity:.22+.7*v/max,rx:.4});rect.append(node("title",{},v+" acciones registradas"));svg.append(rect)});
  }else for(const x of valid){
   if(key==="passes")arrow(svg,x,x.success==="yes"?"#6de0bf":"#ff8377");
   else if(key==="shots")dot(svg,x,x.outcome==="Goal"?"#ffbf39":"#dceff6",x.xg===null?1.2:1.05+2.6*Math.sqrt(x.xg));
   else if(key==="defence")dot(svg,x,colors[x.type]||"#fff");
   else if(key==="carries"){if(x.type==="Carry")arrow(svg,x,"#ffbf39");else dot(svg,x,x.success==="yes"?"#6de0bf":x.success==="no"?"#ff8377":"#dceff6")}
   else if(key==="receipts")dot(svg,x,x.success==="yes"?"#6de0bf":"#ff8377",1.25);
   else dot(svg,x,"#ffbf39",1.4);
  }
  c.append(svg);
 }
 const meta=make("p",fmt(valid.length)+" / "+fmt(a.length)+" acciones con geometría utilizable"+(valid.length<a.length?" · coordenadas incompletas":""));meta.className="meta";c.append(meta);
 if(key==="heat")legend(c,[["Menor densidad","#f4df73"],["Media","#ffb42c"],["Mayor","#ff6554"]]);
 if(key==="passes"||key==="receipts")legend(c,[["Completo","#6de0bf"],["No completo","#ff8377"]]);
 if(key==="shots")legend(c,[["Gol","#ffbf39"],["Otro remate","#dceff6"]]);
 if(key==="defence")legend(c,Object.entries(colors).map(([k,v])=>[label(k),v]));
 if(key==="carries")legend(c,[["Conducción","#ffbf39"],["Regate completo","#6de0bf"],["Regate incompleto","#ff8377"]]);
 return c;
}
function render(){
 if(!state.loaded)return;
 const s=summarize(state.actions,{window:$("window").value,outcome:$("outcome").value,pattern:$("pattern").value});
 $("kpis").replaceChildren();
 for(const [name,val] of [["Acciones del estudio",s.actions.length],["Pases",s.groups.passes.length],["Pases completos",s.passRate==null?"N/D":fmt(s.passRate*100)+" %"],["Remates",s.groups.shots.length],["Goles / xG",fmt(s.goals)+" / "+fmt(s.xg)],["Acciones defensivas",s.groups.defence.length]]){
  const k=make("div");k.className="kpi";k.append(make("strong",String(val)),make("span",name));$("kpis").append(k)
 }
 $("charts").replaceChildren();for(const [k,t,d] of cfg){if(k==="keeper"&&!s.groups.keeper.length&&!state.loaded.position?.includes("Goalkeeper"))continue;$("charts").append(renderChart(k,t,d,s))}
 const wins=["1-15","16-30","31-45+","46-60","61-75","76-90+","extra"],counts=wins.map(w=>s.actions.filter(a=>a.window===w).length),max=Math.max(...counts,1);
 $("timeline").replaceChildren();const tl=make("div");tl.className="timeline";
 wins.forEach((w,i)=>{const c=make("div");c.className="timecell";const track=make("div");track.className="bartrack";const bar=make("div");bar.className="bar";bar.style.height=counts[i]/max*100+"%";if(!counts[i])bar.style.border="0";track.append(bar);c.append(make("strong",String(counts[i])),track,make("span",w==="extra"?"Prórroga":w));tl.append(c)});$("timeline").append(tl);
 $("actions").replaceChildren();for(const a of s.actions.slice(0,60)){const row=make("tr");[a.matchId,(a.minute??"N/D")+(a.second==null?"":":"+String(a.second).padStart(2,"0")),label(a.type),a.loc?a.loc.join(", "):"N/D",a.end?a.end.join(", "):"N/D",a.outcome||"N/D",a.id].forEach(v=>row.append(make("td",String(v))));$("actions").append(row)}
}
async function load(){
 if(state.controller)return;const t=clubData(),p=t?.players.find(x=>sid(x.id)===$("player").value),scope=$("match").value;if(!p)return;
 const matches=matchesFor(t.team).filter(m=>scope==="season"||sid(m.id)===scope);if(!matches.length)return;
 const seq=++state.sequence,ctl=new AbortController();state.controller=ctl;$("load").disabled=true;$("cancel").hidden=false;$("report").hidden=true;$("print").disabled=true;
 const actions=[];let read=0,withActions=0;
 try{
  // Restrict concurrency and retain only selected match/player events in the report.
  for(const m of matches){
   if(ctl.signal.aborted)throw new DOMException("Cancelado","AbortError");
   setStatus("Cotejando eventos originales · "+read+"/"+matches.length+" partidos");
   const id=sid(m.id),teamId=m.home===t.team?m.home_team_id:m.away_team_id;
   let events=state.cache.get(id);if(!events){events=await json(RAW+id+".json",ctl.signal);state.cache.set(id,events);if(state.cache.size>3)state.cache.delete(state.cache.keys().next().value)}
   const a=collectPlayer(events,m,teamId,p.id);if(a.length)withActions++;actions.push(...a);read++;
  }
  if(seq!==state.sequence||ctl.signal.aborted)return;
  state.actions=actions;state.loaded={position:p.position,club:t.team,playerId:sid(p.id),matches:[...matches],consultedAt:new Date().toISOString()};
  $("name").textContent=p.name;const dossier=$("playerDossierLink");if(dossier)dossier.href=spatialDossierUrl(t.team,p.id);$("identity").textContent=t.team+" · ISL "+SEASON+" · ID StatsBomb "+p.id+(p.position?" · "+p.position:"");
  $("scope").textContent=read+" / "+matches.length+" encuentros cotejados con el archivo · "+withActions+" con acciones seleccionables del jugador"+(scope==="season"?" · muestra de club archivada, no equivale a todas las apariciones": " · "+matches[0].date+" · "+matches[0].home+" "+matches[0].home_goals+"–"+matches[0].away_goals+" "+matches[0].away);
  $("rawLink").href=scope==="season"?"https://github.com/hudl/open-data":RAW+scope+".json";
  options($("pattern"),[["all","Todos"],...[...new Set(actions.map(x=>x.pattern).filter(Boolean))].sort().map(x=>[x,x])],"all");
  $("report").hidden=false;$("print").disabled=false;render();setStatus("Validado · "+read+" encuentros · "+actions.length+" eventos del estudio antes de filtrar · fuente StatsBomb Open Data.");
 }catch(e){if(seq===state.sequence)setStatus(ctl.signal.aborted?"Consulta cancelada. No se publica una muestra incompleta.":"No disponible: "+String(e.message||e)+". No se publica una muestra incompleta.")}
 finally{if(seq===state.sequence){state.controller=null;$("cancel").hidden=true;$("load").disabled=false}}
}
async function init(){
 try{
  const [index,summary]=await Promise.all([json(ROOT+"index.json"),json(ROOT+"teams.json")]);
  if(index?.schema!=="fa360.spatial-catalog-v1"||index.season!==SEASON||summary?.schema!=="fa360.spatial-season-summary-v1"||summary.season!==SEASON||!Array.isArray(index.matches)||!Array.isArray(summary.teams))throw Error("Catálogo histórico no válido");
  state.catalog=index.matches.filter(m=>m.season===SEASON&&/^\d{5,12}$/.test(sid(m.id))&&Number.isSafeInteger(m.events)&&m.events>0);
  if(new Set(state.catalog.map(m=>sid(m.id))).size!==state.catalog.length)throw Error("Partidos duplicados en catálogo");
  state.catalog.sort((a,b)=>b.date.localeCompare(a.date));state.teams=summary.teams.filter(t=>t.season===SEASON&&Array.isArray(t.players)&&matchesFor(t.team).length);
  options($("club"),state.teams.map(t=>[t.team,t.team]).sort((a,b)=>a[1].localeCompare(b[1],"es")),"Goa");
  if(!state.teams.length)throw Error("No hay clubes con eventos");
  const target=resolveHistoricalStudy(state.teams,window.location.search);
  if(target){$("club").value=target.club;fillClub();$("player").value=target.id;$("match").value="season";invalidate();setStatus("Jugador solicitado seleccionado. Pulsa Actualizar estudio para cargar sus encuentros.");}
  else{fillClub();await load();}
 }catch(e){setStatus("No disponible: "+String(e.message||e))}
}
$("club").onchange=fillClub;$("player").onchange=invalidate;$("match").onchange=invalidate;
for(const id of ["window","outcome","pattern"])$(id).onchange=render;
$("load").onclick=load;$("cancel").onclick=()=>state.controller?.abort();$("print").textContent="Preparar informe PDF";
$("print").onclick=()=>{
 if(!state.loaded||state.controller||$("report").hidden)return;
 try{
  const d=historicalDossier({schema:"fa360.spatial-season-summary-v1",season:SEASON,teams:state.teams},{source:"statsbomb",club:state.loaded.club,id:state.loaded.playerId});
  const {model,summary}=buildSpatialReport(d,{matches:state.loaded.matches,actions:state.actions,filters:{window:$("window").value,outcome:$("outcome").value,pattern:$("pattern").value},consultedAt:state.loaded.consultedAt});
  const cards=cfg.filter(([k])=>k!=="keeper"||summary.groups.keeper.length||state.loaded.position?.includes("Goalkeeper")).map(([k,t,desc])=>renderChart(k,t,desc,summary));
  openPlayerReport(model,{charts:cards});
 }catch(e){setStatus("Informe no disponible: "+String(e.message||e))}
};init();
