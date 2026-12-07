/* FOOTBALL ANALYSIS 360° — Comparativa independiente multiclub ISL 2026/27
 * Datos de corte auditado 06/12/2026, NO eventos posicionales.
 * No usa datos de la temporada 2021/22 ni depende de FC Goa.
 */
(function(w){
"use strict";
const d=w.document, LEAGUE="IND_1_super-league", SEASON="2026/27";
const URL="./data/verified/isl-club-totals-2026-12-07.json";
const el=id=>d.getElementById(id);
const normal=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const integer=n=>Number.isSafeInteger(n)&&n>=0;
let snapshot=null;
function audit(data){
 if(!data||data.schema!=="fa360.isl.club-totals-v1"||data.competition!==LEAGUE||data.season!==SEASON||
 !Array.isArray(data.clubs)||data.clubs.length!==13||data.results_cutoff!=="2026-12-06")return false;
 const seen=new Set();
 return data.clubs.every(x=>{
  if(!x||!x.isl_club_id||!x.name||seen.has(String(x.isl_club_id)))return false;
  seen.add(String(x.isl_club_id));
  return ["played","points","gf","ga","shots","chances_created","official_rank","won","drawn","lost"].every(k=>integer(x[k]))&&
  x.played>0&&x.played===x.won+x.drawn+x.lost&&x.official_rank>=1&&x.official_rank<=13;
 });
}
function metric(c,key){return c&&integer(c[key])&&integer(c.played)&&c.played>0?c[key]/c.played:null}
function format(n){return n===null?"N/D":n.toLocaleString("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})}
function clear(root){if(root)root.replaceChildren()}
function tag(t,text,cls){const node=d.createElement(t);if(cls)node.className=cls;if(text!==undefined)node.textContent=String(text);return node}
function setStatus(msg,ready=false){
 const elStatus=el("compareStatus");if(elStatus){elStatus.textContent=msg;elStatus.dataset.ready=String(ready)}
}
function populate(){
 for(const id of ["compareClubA","compareClubB"]){
  const select=el(id);if(!select)return;
  clear(select);
  const placeholder=tag("option","Selecciona club…");placeholder.value="";select.append(placeholder);
  for(const club of [...snapshot.clubs].sort((a,b)=>a.name.localeCompare(b.name,"es"))){
   const opt=tag("option",club.name);opt.value=String(club.isl_club_id);select.append(opt);
  }
  select.disabled=false;select.value="";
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
function byId(value){return snapshot?.clubs.find(x=>String(x.isl_club_id)===String(value))||null}
function render(){
 const first=byId(el("compareClubA")?.value),second=byId(el("compareClubB")?.value);
 const s=el("compareSummary"),b=el("compareBars");
 clear(s);clear(b);
 for(const id of ["compareOpenA","compareOpenB","comparePrint"]){const button=el(id);if(button)button.disabled=true}
 if(!snapshot){setStatus("Todavía no se ha validado la clasificación de los 13 clubes.",false);return}
 if(!first||!second){setStatus("Selecciona dos clubes distintos de la ISL para comparar sus cifras de 2026/27.",false);return}
 if(first.isl_club_id===second.isl_club_id){setStatus("Selecciona dos equipos distintos. La comparación no puede hacerse contra el mismo club.",false);return}
 summary(s,first,"EQUIPO A");summary(s,second,"EQUIPO B");bars(b,first,second);
 for(const id of ["compareOpenA","compareOpenB","comparePrint"]){const button=el(id);if(button)button.disabled=false}
 setStatus("ISL 2026/27 · corte oficial 06/12/2026 · "+first.name+" frente a "+second.name+". Mismo alcance y métricas por partido.",true);
}
function openAnalysis(side){
 const club=byId(el(side==="a"?"compareClubA":"compareClubB")?.value);
 const current=el("team"),competition=el("competition");
 if(!club||!current||!competition)return;
 // La comparativa procede del corte local auditado; el almacén semanal remoto
 // puede seguir cargándose o no estar accesible. No bloquear al usuario.
 const needsRemoteLoad=current.disabled||current.dataset.season!==SEASON;
 if(needsRemoteLoad)w.FA360ComparePendingTeam=club.name;
 else w.FA360ComparePendingTeam=null;
 if(![...competition.options].some(option=>option.value===LEAGUE)){
  const option=tag("option","Indian Super League · 2026/27");
  option.value=LEAGUE;competition.append(option);
 }
 competition.value=LEAGUE;competition.disabled=false;
 let option=[...current.options].find(opt=>normal(opt.value)===normal(club.name));
 if(!option||current.disabled||current.dataset.season!==SEASON){
  clear(current);
  const placeholder=tag("option","Selecciona un equipo");placeholder.value="";current.append(placeholder);
  for(const entry of [...snapshot.clubs].sort((a,b)=>a.name.localeCompare(b.name,"es"))){
   const opt=tag("option",entry.name);opt.value=entry.name;current.append(opt);
  }
  current.dataset.season=SEASON;current.disabled=false;
  option=[...current.options].find(opt=>normal(opt.value)===normal(club.name));
 }
 if(!option){setStatus("No se ha podido abrir el club en el módulo de análisis.",false);return}
 current.value=option.value;current.dispatchEvent(new Event("change",{bubbles:true}));
 d.querySelector('[data-tab="rival"]')?.click();
 el("rivalVisualReport")?.scrollIntoView?.({behavior:"smooth",block:"start"});
}
async function load(){
 try{
  const response=await w.fetch(URL+"?v=csu9-20261207-compare",{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status);
  const d=await response.json();
  if(!audit(d))throw Error("Temporada, cobertura o totales incompatibles");
  snapshot=d;populate();render();
  const link=el("compareSource");if(link){
   link.replaceChildren();
   link.append(tag("span","Fuente documental ISL · corte "+d.results_cutoff+" · fecha de recopilación "+d.snapshot_date+". Datos colectivos: no implican cobertura de eventos de pase o posición. "));
   const a=tag("a","Clasificación oficial ISL");a.href=d.sources?.standings||"https://www.indiansuperleague.com/standings";a.target="_blank";a.rel="noopener noreferrer";link.append(a);
  }
 }catch(err){setStatus("Comparativa no disponible: "+err.message+"; no se mostrarán métricas de muestra parcial.",false)}
}
function init(){
 ["compareClubA","compareClubB"].forEach(id=>el(id)?.addEventListener("change",render));
 el("compareOpenA")?.addEventListener("click",()=>openAnalysis("a"));
 el("compareOpenB")?.addEventListener("click",()=>openAnalysis("b"));
 el("comparePrint")?.addEventListener("click",()=>{d.body.classList.add("fa360-print-comparison");w.print()});
 w.addEventListener("afterprint",()=>d.body.classList.remove("fa360-print-comparison"));
 load();
}
w.FA360TeamCompare={audit,metric,render,load};
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
