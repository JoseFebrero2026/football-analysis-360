/* CSU 9: campogramas del rival actual. No lee ni acepta eventos históricos.
 * Un dato espacial solo aparece con fuente declarada, permiso y cobertura completa
 * para esa familia de eventos. Los ejemplos sintéticos viven solo en tests.
 */
(function(global){
"use strict";
const SEASON="2026/27", LEAGUE="IND_1_super-league";
const PITCH_NS="http://www.w3.org/2000/svg";
const SPATIAL="./data/verified/isl-spatial-2026-27.json";
const TOTALS="./data/verified/isl-club-totals-2026-12-07.json";
const KINDS=["actions","passes","shots","progressions"];
const cache={spatial:null,totals:null,error:null,loaded:false};
const byId=id=>global.document.getElementById(id);
function number(n){return typeof n==="number"&&Number.isFinite(n)}
function coords(e){return e&&number(e.x)&&number(e.y)&&e.x>=0&&e.x<=100&&e.y>=0&&e.y<=100}
function endCoords(e){return e&&number(e.end_x)&&number(e.end_y)&&e.end_x>=0&&e.end_x<=100&&e.end_y>=0&&e.end_y<=100}
function okUrl(u){return typeof u==="string"&&/^https:\/\//.test(u)}
function normalize(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function audit(doc){
 if(!doc||doc.schema!=="fa360.isl.current-spatial-v1"||doc.competition!==LEAGUE||doc.season!==SEASON)
  return {ok:false,reason:"Temporada o formato de eventos incompatible: se excluyen por completo los datos anteriores."};
 if(!Array.isArray(doc.matches)||doc.coordinate_system!=="attacking_left_to_right_0_100")
  return {ok:false,reason:"Falta la normalización de coordenadas o el listado de partidos."};
 if(!doc.source||doc.source.usage_permission!=="authorized"||!okUrl(doc.source.url))
  return {ok:false,reason:"No existe un proveedor con permiso de uso documental acreditado."};
 if(doc.matches.some(m=>!m||typeof m.id!=="string"||!m.id||!m.date||!m.home||!m.away||
   m.home===m.away||!okUrl(m.source_url)||!Array.isArray(m.events)||m.status!=="final"))
  return {ok:false,reason:"Alguno de los partidos no cumple los requisitos de identidad, fuente y estado final."};
 return {ok:true,reason:"Fuente documentada; cada gráfico se limita a partidos y familias de eventos con cobertura declarada."};
}
function auditMatchEvents(match,kind){
 const events=match.events;
 for(const e of events){
  if(!e||!e.type||!e.team)continue;
  const relevant=kind==="shots"?e.type==="shot":
   kind==="passes"?e.type==="pass":
   kind==="progressions"?(e.type==="pass"||e.type==="carry"):
   ["touch","pass","carry","shot"].includes(e.type);
  if(!relevant)continue;
  if(!coords(e))return false;
  if(kind==="progressions"&&!endCoords(e))return false;
  if(kind==="passes"&&e.success===true&&(!e.player_id||!e.recipient_id))return false;
 }
 return true;
}
function teamEvents(doc,team,kind){
 const check=audit(doc);if(!check.ok)return {available:false,reason:check.reason,matches:[],events:[]};
 const matched=doc.matches.filter(m=>(normalize(m.home)===normalize(team)||normalize(m.away)===normalize(team)));
 const eligible=matched.filter(m=>m.coverage&&m.coverage[kind]==="complete");
 if(!eligible.length)return {available:false,reason:"No hay partidos de "+SEASON+" con cobertura completa de "+kind+".",matches:[],events:[]};
 if(eligible.some(m=>!auditMatchEvents(m,kind)))return {available:false,reason:"Coordenadas o identificadores incompletos; se bloquea el dibujo para evitar un gráfico sesgado.",matches:[],events:[]};
 const all=eligible.flatMap(m=>m.events.map(e=>Object.assign({match_id:m.id},e)));
 return {available:true,reason:"Partidos con cobertura completa de "+kind+": "+eligible.length+". No equivale necesariamente a la temporada completa.",
  matches:eligible,events:all};
}
function subset(e,team){return normalize(e.team)===normalize(team)}
function currentModel(doc,team){
 const kind={};for(const k of KINDS)kind[k]=teamEvents(doc,team,k);
 const heat=Array(96).fill(0);
 if(kind.actions.available)for(const e of kind.actions.events){
  if(!subset(e,team)||!["touch","pass","carry","shot"].includes(e.type))continue;
  const xi=Math.min(11,Math.floor(e.x/100*12)),yi=Math.min(7,Math.floor(e.y/100*8));
  heat[yi*12+xi]++;
 }
 const positions=new Map(),edges=new Map();
 if(kind.passes.available)for(const e of kind.passes.events){
  if(!subset(e,team)||e.type!=="pass"||e.success!==true)continue;
  const f=String(e.player_id),t=String(e.recipient_id),key=f+"|"+t;
  edges.set(key,(edges.get(key)||0)+1);
  function add(id,name,x,y){
   const record=positions.get(id)||{id,name:name||id,x:0,y:0,n:0};
   record.x+=x;record.y+=y;record.n++;if(name)record.name=name;positions.set(id,record);
  }
  add(f,e.player_name,e.x,e.y);
  if(endCoords(e))add(t,e.recipient_name,e.end_x,e.end_y);
 }
 const nodes=[...positions.values()].map(n=>({id:n.id,name:n.name,x:n.x/n.n,y:n.y/n.n}));
 const ids=new Set(nodes.map(n=>n.id));
 const links=[...edges].map(([key,count])=>{const [from,to]=key.split("|");return {from,to,count}}).filter(x=>ids.has(x.from)&&ids.has(x.to)).sort((a,b)=>b.count-a.count);
 const shotsFor=[],shotsAgainst=[];
 if(kind.shots.available)for(const e of kind.shots.events){
  if(e.type!=="shot")continue;
  const row={x:e.x,y:e.y,goal:e.outcome==="goal",player:e.player_name||"N/D"};
  if(subset(e,team))shotsFor.push(row);
  else if(kind.shots.matches.some(m=>normalize(m.home)===normalize(e.team)||normalize(m.away)===normalize(e.team)))shotsAgainst.push(row);
 }
 const lanes=[0,0,0];
 if(kind.progressions.available)for(const e of kind.progressions.events){
  if(!subset(e,team)||!["pass","carry"].includes(e.type)||e.success===false)continue;
  if(e.end_x-e.x<10)continue;
  const idx=e.y<100/3?0:e.y>200/3?2:1;
  lanes[idx]++;
 }
 return {kind,heat,nodes,links,shotsFor,shotsAgainst,lanes};
}
function svg(tag,props){const x=global.document.createElementNS(PITCH_NS,tag);for(const [k,v] of Object.entries(props||{}))x.setAttribute(k,String(v));return x}
function basePitch(label){
 const root=svg("svg",{viewBox:"0 0 640 400",role:"img","aria-label":label});
 root.append(svg("rect",{x:5,y:5,width:630,height:390,rx:9,fill:"#0b3541"}));
 const g=svg("g",{stroke:"#d8e9e9","stroke-width":1.5,fill:"none"});
 [
 svg("rect",{x:18,y:18,width:604,height:364}),
 svg("line",{x1:320,y1:18,x2:320,y2:382}),
 svg("circle",{cx:320,cy:200,r:52}),
 svg("rect",{x:18,y:120,width:104,height:160}),
 svg("rect",{x:518,y:120,width:104,height:160}),
 svg("rect",{x:18,y:160,width:32,height:80}),
 svg("rect",{x:590,y:160,width:32,height:80})
 ].forEach(x=>g.append(x));root.append(g);return root;
}
const px=x=>18+604*x/100,py=y=>18+364*y/100;
function clear(id){const e=byId(id);if(e)e.replaceChildren();return e}
function text(id,v){const el=byId(id);if(el)el.textContent=String(v)}
function stamp(svgRoot,msg){const t=svg("text",{x:320,y:204,"text-anchor":"middle",fill:"#e5f4ed","font-size":19,"font-weight":750});t.textContent=msg;svgRoot.append(t)}
function paint(id,title,draw,available,count,reason){
 const holder=clear(id);if(!holder)return;
 const pitch=basePitch(title);
 if(available){draw(pitch);if(count===0)stamp(pitch,"0 acciones registradas")}
 else stamp(pitch,"DATOS NO DISPONIBLES");
 holder.append(pitch);
 const foot=byId(id+"Foot");if(foot)foot.textContent=available?reason:("N/D · "+reason);
}
function visual(id,title,model,kind,draw,count){
 const d=model.kind[kind];paint(id,title,draw,d.available,count,d.reason);
}
function drawHeat(p,m){
 const max=Math.max(0,...m.heat);if(!max)return;
 for(let i=0;i<96;i++){
  const n=m.heat[i];if(!n)continue;
  p.append(svg("rect",{x:px(i%12*100/12),y:py(Math.floor(i/12)*100/8),
   width:604/12+.3,height:364/8+.3,fill:"#f1cb63",opacity:(.14+.77*n/max).toFixed(3)}));
 }
}
function drawNetwork(p,m){
 const byId=new Map(m.nodes.map(n=>[n.id,n]));
 const top=m.links.slice(0,40),max=Math.max(1,...top.map(x=>x.count));
 for(const l of top){
  const a=byId.get(l.from),b=byId.get(l.to);
  p.append(svg("line",{x1:px(a.x),y1:py(a.y),x2:px(b.x),y2:py(b.y),stroke:"#f5c955",
   "stroke-width":(1+5*l.count/max).toFixed(2),opacity:.8}));
 }
 for(const n of m.nodes.slice(0,35)){
  p.append(svg("circle",{cx:px(n.x),cy:py(n.y),r:5,fill:"#fdf9dd",stroke:"#b57d26","stroke-width":1.5}));
  const title=svg("title");title.textContent=n.name;p.lastChild.append(title);
 }
}
function drawShots(p,arr){
 for(const s of arr){const c=svg("circle",{cx:px(s.x),cy:py(s.y),r:s.goal?7:4,fill:s.goal?"#ffd762":"#e7f6f7",stroke:"#ed8746","stroke-width":1.5});const title=svg("title");title.textContent=s.player+(s.goal?" · Gol":" · Remate");c.append(title);p.append(c)}
}
function drawLanes(p,m){
 const counts=m.lanes,total=counts.reduce((a,b)=>a+b,0);
 if(!total)return;
 for(let i=0;i<3;i++){
  const x=72+i*198,y=260;
  p.append(svg("rect",{x:x-22,y:90,width:180,height:240,rx:7,fill:"#f9d56d",opacity:.04+.32*counts[i]/total}));
  const label=svg("text",{x:x+68,y:170,"text-anchor":"middle",fill:"#ffffff","font-size":14,"font-weight":650});
  label.textContent=["Izquierdo","Central","Derecho"][i];p.append(label);
  const n=svg("text",{x:x+68,y:215,"text-anchor":"middle",fill:"#ffd46c","font-size":27,"font-weight":850});
  n.textContent=(100*counts[i]/total).toLocaleString("es-ES",{maximumFractionDigits:1})+" %";p.append(n);
 }
}
function teamTotals(){
 const d=cache.totals,team=byId("team")?.value||"";
 if(d?.schema!=="fa360.isl.club-totals-v1"||d.season!==SEASON||d.competition!==LEAGUE)return null;
 return d.clubs.find(c=>normalize(c.name)===normalize(team))||null;
}
function renderTotals(){
 const root=clear("currentRivalTotals");if(!root)return;
 const team=byId("team")?.value||"",d=teamTotals();
 if(!team){root.textContent="Selecciona un equipo para consultar estadísticas de 2026/27.";return}
 if(!d){root.textContent="No se dispone de una captura verificable de estadísticas de este club.";return}
 const items=[["PJ",d.played],["Puntos",d.points],["GF / GC",d.gf+" / "+d.ga],["Tiros",d.shots],["Ocasiones creadas",d.chances_created]];
 for(const [name,value] of items){
  const cell=global.document.createElement("div");cell.className="rival-total";
  const label=global.document.createElement("small");label.textContent=name;
  const strong=global.document.createElement("strong");strong.textContent=String(value);
  cell.append(label,strong);root.append(cell);
 }
 text("rivalTotalsSource","Corte documental ISL 06/12/2026, recopilado 07/12; estadísticas colectivas del proveedor oficial, pendientes de comprobación independiente por fila. No son eventos espaciales.");
}
function render(){
 const team=byId("team")?.value||"";
 const competition=byId("competition")?.value||"";
 text("rivalVisualTeam",team?team+" · "+SEASON:"Selecciona un equipo · "+SEASON);
 renderTotals();
 if(!team||competition!==LEAGUE){text("rivalVisualStatus","Selecciona Indian Super League 2026/27 y un equipo.");for(const id of ["currentHeat","currentNetwork","currentShotsFor","currentShotsAgainst","currentLanes"])paint(id,id,()=>{},false,0,"Sin equipo ISL 2026/27 seleccionado.");return}
 const doc=cache.spatial,model=currentModel(doc,team);
 const sourceOk=audit(doc);
 text("rivalVisualStatus",sourceOk.ok?("Datos espaciales de "+SEASON+" disponibles por cobertura acreditada. No representan partidos ausentes."):"SIN DATOS ESPACIALES ACTUALES · "+sourceOk.reason);
 const source=byId("rivalVisualSource");if(source){
  source.replaceChildren();
  const t=global.document.createElement("span");t.textContent="Fuente espacial: "+(sourceOk.ok?(doc.source.name||"No identificada"):"No incorporada")+" · Temporada "+SEASON+" · ";
  source.append(t);
  if(sourceOk.ok){const a=global.document.createElement("a");a.href=doc.source.url;a.target="_blank";a.rel="noopener noreferrer";a.textContent="Consultar fuente";source.append(a)}
 }
 const sum=a=>a.reduce((x,y)=>x+y,0);
 visual("currentHeat","Densidad de acciones actuales de "+team,model,"actions",p=>drawHeat(p,model),sum(model.heat));
 visual("currentNetwork","Conexiones de pase actuales de "+team,model,"passes",p=>drawNetwork(p,model),model.links.length);
 visual("currentShotsFor","Remates realizados por "+team,model,"shots",p=>drawShots(p,model.shotsFor),model.shotsFor.length);
 visual("currentShotsAgainst","Remates recibidos por "+team,model,"shots",p=>drawShots(p,model.shotsAgainst),model.shotsAgainst.length);
 visual("currentLanes","Progresiones por carril de "+team,model,"progressions",p=>drawLanes(p,model),sum(model.lanes));
}
async function load(){
 const reads=await Promise.allSettled([SPATIAL,TOTALS].map(async url=>{
  const response=await global.fetch(url+"?v=20261207",{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status);return response.json();
 }));
 cache.spatial=reads[0].status==="fulfilled"?reads[0].value:null;
 cache.totals=reads[1].status==="fulfilled"?reads[1].value:null;
 cache.loaded=true;cache.error=reads.filter(r=>r.status==="rejected").map(r=>r.reason.message).join(" · ");
 render();
}
const API=Object.freeze({audit,teamEvents,currentModel,coords,normalize,render,load});
global.FA360CurrentRivalVisuals=API;
if(global.document&&global.document.readyState==="loading")global.document.addEventListener("DOMContentLoaded",load);
else if(global.document)load();
})(typeof window!=="undefined"?window:globalThis);
