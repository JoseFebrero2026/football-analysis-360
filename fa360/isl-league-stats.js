/* FOOTBALL ANALYSIS 360° — ISL 2026/27. Métricas verificables, sin inferir eventos. */
(function(w){
"use strict";
const d=w.document,EXPECTED={schema:"fa360.isl.club-totals-v1",competition:"IND_1_super-league",season:"2026/27"};
const SOURCE="./data/verified/isl-club-totals-2026-12-07.json";
const METRICS=Object.freeze([
 {key:"points",name:"Puntos por partido",unit:"pts/PJ",direction:"higher"},
 {key:"gf",name:"Goles a favor por partido",unit:"GF/PJ",direction:"higher"},
 {key:"ga",name:"Goles en contra por partido",unit:"GC/PJ",direction:"lower"},
 {key:"shots",name:"Remates por partido",unit:"remates/PJ",direction:"higher"},
 {key:"chances_created",name:"Ocasiones creadas por partido",unit:"ocasiones/PJ",direction:"higher"}
]);
const $=id=>d.getElementById(id);
const validInt=x=>Number.isSafeInteger(x)&&x>=0;
function audit(doc){
 if(!doc||Object.keys(EXPECTED).some(k=>doc[k]!==EXPECTED[k])||
 !/^\d{4}-\d\d-\d\d$/.test(doc.results_cutoff||"")||
 !Array.isArray(doc.clubs)||doc.clubs.length!==13||
 !doc.sources||!["standings","shots","chances_created"].every(x=>/^https:\/\/www\.indiansuperleague\.com\//.test(doc.sources[x]||"")))return {ok:false,reason:"Esquema, temporada, fecha o procedencia incompatible"};
 const ids=new Set(),ranks=new Set();
 for(const club of doc.clubs){
  if(!club||!club.isl_club_id||typeof club.name!=="string"||!club.name.trim()||
  ids.has(String(club.isl_club_id))||ranks.has(club.official_rank)||
  !["played","points","gf","ga","shots","chances_created","official_rank","won","drawn","lost"].every(k=>validInt(club[k]))||
  club.played<1||club.official_rank<1||club.official_rank>13||
  club.played!==club.won+club.drawn+club.lost||club.points!==3*club.won+club.drawn)return {ok:false,reason:"Club duplicado o cifras internas incoherentes"};
  ids.add(String(club.isl_club_id));ranks.add(club.official_rank);
 }
 return {ok:true,reason:"Coherencia interna validada; contraste independiente de fuentes aún pendiente"};
}
function perMatch(club,key){return club&&validInt(club[key])&&validInt(club.played)&&club.played>0?club[key]/club.played:null}
function format(n,digits=2){return n===null||!Number.isFinite(n)?"N/D":n.toLocaleString("es-ES",{minimumFractionDigits:digits,maximumFractionDigits:digits})}
function ranks(doc,key,reverse=false){
 if(!audit(doc).ok) return [];
 const safe=METRICS.some(m=>m.key===key)||key==="official_rank";
 if(!safe)return [];
 return [...doc.clubs].sort((a,b)=>{
  const left=key==="official_rank"?a.official_rank:perMatch(a,key);
  const right=key==="official_rank"?b.official_rank:perMatch(b,key);
  return ((reverse?-1:1)*(left-right))||a.official_rank-b.official_rank;
 });
}
function element(tag,text,cls){
 const node=d.createElement(tag);if(cls)node.className=cls;
 if(text!==undefined)node.textContent=String(text);return node;
}
function link(text,href){const a=element("a",text);a.href=href;return a}
function createCell(row,text,heading=false){
 const cell=element(heading?"th":"td",text);if(heading)cell.scope="row";row.append(cell);
}
function makeTable(doc,clubs){
 const tbody=$("statsRows");if(!tbody)return;tbody.replaceChildren();
 for(const club of clubs){
  const tr=element("tr");
  createCell(tr,club.official_rank+"º");
  const name=element("th");name.scope="row";name.append(link(club.name,"./demo-csu5.html?team="+encodeURIComponent(club.name)+"#rival"));tr.append(name);
  for(const field of ["played","points","gf","ga","shots","chances_created"])createCell(tr,club[field]);
  for(const key of ["points","gf","ga","shots","chances_created"])createCell(tr,format(perMatch(club,key)));
  tbody.append(tr);
 }
 $("statsCount").textContent=clubs.length+" clubes · datos hasta "+doc.results_cutoff+" · "+doc.season;
}
function makeBars(doc,clubs,key){
 const host=$("statsBars");if(!host)return;host.replaceChildren();
 const definition=METRICS.find(m=>m.key===key)||METRICS[3];
 const max=Math.max(1,...clubs.map(c=>perMatch(c,key)||0));
 const title=element("h3",definition.name+" · comparación por partido");host.append(title);
 for(const club of clubs){
  const value=perMatch(club,key);
  const row=element("div",undefined,"stats-bar-row");
  const label=element("span",club.name);const val=element("strong",format(value));
  const track=element("div",undefined,"stats-bar-track");
  const fill=element("div",undefined,"stats-bar-fill");
  fill.style.width=value===null?"0%":(100*value/max).toFixed(2)+"%";
  track.append(fill);row.append(label,track,val);host.append(row);
 }
 const note=element("p","Barras normalizadas a la cifra máxima del conjunto. Compara tasas por partido, no calidad táctica ni rendimiento esperado.","stats-note");host.append(note);
}
function render(doc){
 const m=$("metricSelect")?.value||"shots";
 const sorting=$("sortSelect")?.value||"rank";
 const defaultOrder=sorting==="rank";
 const ordered=defaultOrder?ranks(doc,"official_rank"):ranks(doc,m,sorting==="highest");
 // For goals conceded, the low rate is favorable, but this view sorts by numeric value only.
 makeTable(doc,ordered);
 const forBars=ranks(doc,m,true);
 makeBars(doc,forBars,m);
 const context=$("statsContext");if(context)context.textContent="ISL "+doc.season+" · corte "+doc.results_cutoff+". Valores por partido = total documentado / PJ. El archivo declara importación documental y NO una segunda verificación independiente por nuestra parte.";
 const sources=$("statsSources");if(sources){
  sources.replaceChildren();
  for(const [field,label] of [["standings","Clasificación"],["shots","Remates"],["chances_created","Ocasiones creadas"]]){
   const a=link(label,doc.sources[field]);a.target="_blank";a.rel="noopener noreferrer";sources.append(a);
  }
 }
}
async function boot(){
 try{
  const response=await w.fetch(SOURCE,{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status);
  const doc=await response.json(),result=audit(doc);
  if(!result.ok)throw Error(result.reason);
  const status=$("statsStatus");if(status)status.textContent=result.reason+" · "+doc.results_cutoff;
  $("metricSelect")?.addEventListener("change",()=>render(doc));
  $("sortSelect")?.addEventListener("change",()=>render(doc));
  render(doc);
 }catch(e){if($("statsStatus"))$("statsStatus").textContent="N/D · No se puede verificar el archivo de la competición: "+e.message;}
}
w.FA360LeagueStats=Object.freeze({audit,perMatch,ranks,METRICS});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",boot);else boot();
})(window);
