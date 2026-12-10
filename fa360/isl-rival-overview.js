/* FA360 CSU10 - Fallback visual verificado para clubes sin eventos espaciales.
 * Nunca transformar un total de remates en coordenadas ni inventar carriles.
 */
(function(w){
"use strict";
const d=w.document, LEAGUE="IND_1_super-league", SEASON="2026/27";
const SPATIAL="./data/verified/isl-current-spatial-evidence-2026-12-07.json";
let totals=null,spatial=null,ready=false,loadingError="",totalsWarning="";
const get=id=>d.getElementById(id);
const normal=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const number=n=>typeof n==="number"&&Number.isFinite(n);
function validTotals(doc){
 return !!w.FA360ClubTotals?.audit(doc).ok;
}
function hasSpatial(team){
 if(!team||!spatial||spatial.schema!=="fa360.isl.pitchapi-spatial-v2"||
 spatial.competition!==LEAGUE||spatial.season!==SEASON||
 spatial.source?.permission!=="verified"||!Array.isArray(spatial.matches))return false;
 return spatial.matches.some(m=>
  m.season===SEASON&&m.competition===LEAGUE&&
  [m.home,m.away].some(name=>normal(name)===normal(team))&&
  (m.coverage?.heatmaps===true||m.coverage?.shots===true||m.coverage?.passes===true));
}
function tag(name,klass,content){
 const e=d.createElement(name);if(klass)e.className=klass;
 if(content!==undefined)e.textContent=String(content);return e;
}
function fmt(v){return number(v)?v.toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:2}):"N/D"}
function render(){
 const report=get("rivalVisualReport");if(!report)return;
 let board=get("rivalAggregateDashboard");
 if(!board){board=tag("section","rival-aggregate-dashboard");board.id="rivalAggregateDashboard";
  const grid=report.querySelector(".rival-visual-grid");if(grid)grid.before(board);else report.append(board)}
 const team=get("competition")?.value===LEAGUE&&get("team")?.dataset.season===SEASON?
  get("team")?.value:"";
 const grid=report.querySelector(".rival-visual-grid");
 const covered=hasSpatial(team);
 if(grid)grid.hidden=!team||(!covered&&ready&&validTotals(totals));
 board.replaceChildren();
 board.hidden=!team||covered||!ready||!validTotals(totals);
 if(board.hidden)return;
 const entry=totals.clubs.find(c=>normal(c.name)===normal(team));
 if(!entry||entry.played<=0){
  board.append(tag("p","rival-aggregate-note","No existen estadísticas colectivas verificadas para este club en el corte documental."));
  return;
 }
 const intro=report.querySelector(".rival-report-heading p");
 if(intro)intro.textContent="Informe colectivo con estadísticas verificadas de 2026/27. Los campogramas se reservan para partidos con coordenadas reales.";
 const heading=tag("div","rival-aggregate-head");
 heading.append(tag("h3","", "Radiografía estadística · "+entry.name));
 const coverage=tag("p","rival-aggregate-note",
  "Temporada "+SEASON+" · corte hasta "+totals.results_cutoff+" · "+totals.clubs.length+
  " clubes con datos conciliados. Tasas por partido; no son mapas de calor.");
 heading.append(coverage);board.append(heading);
 const metrics=tag("div","rival-aggregate-metrics");
 const validClubs=totals.clubs.filter(c=>number(c.played)&&c.played>0);
 const perMatch=(c,key)=>w.FA360ClubTotals.perMatch(c,key);
 const leagueAvg=key=>{
  const clubs=validClubs.filter(c=>number(c[key]));
  return clubs.length?clubs.reduce((sum,c)=>sum+c[key],0)/clubs.reduce((sum,c)=>sum+c.played,0):null;
 };
 for(const [key,label] of [["shots","Remates / partido"],["chances_created","Ocasiones creadas / partido"],["gf","Goles a favor / partido"],["ga","Goles recibidos / partido"]]){
  const own=perMatch(entry,key),comparison=leagueAvg(key),max=Math.max(.01,own||0,comparison||0);
  const card=tag("article","rival-aggregate-card");card.append(tag("strong","rival-aggregate-title",label));
  for(const [name,value,cls] of [["Equipo",own,"club"],["Media de la muestra ISL",comparison,"reference"]]){
   const line=tag("div","rival-bar-row "+cls);
   const nameLabel=tag("span","",name),val=tag("b","",fmt(value));
   const track=tag("div","rival-bar-track"),fill=tag("i","rival-bar-fill "+cls);
   fill.style.width=(value===null?0:100*value/max).toFixed(2)+"%";
   track.append(fill);line.append(nameLabel,val,track);card.append(line);
  }
  metrics.append(card);
 }
 board.append(metrics);
 const results=tag("section","rival-aggregate-result"),stats=tag("div","rival-result-heading");
 stats.append(tag("strong","", "Balance documentado · "+entry.played+" partidos"));
 stats.append(tag("span","", "Puntos: "+entry.points+" · Puesto ISL: "+(entry.official_rank??"N/D")));
 results.append(stats);
 const wdl=[entry.won,entry.drawn,entry.lost];
 if(wdl.every(Number.isSafeInteger)&&wdl.reduce((a,b)=>a+b,0)===entry.played){
  const bar=tag("div","rival-result-bar");
  [["won",wdl[0]],["drawn",wdl[1]],["lost",wdl[2]]].forEach(([cls,n])=>{
   const seg=tag("i",cls);seg.style.width=(100*n/entry.played).toFixed(2)+"%";bar.append(seg);
  });
  const label=tag("p","",wdl[0]+" victorias · "+wdl[1]+" empates · "+wdl[2]+" derrotas");
  results.append(bar,label);
 }
 board.append(results);
 if(totalsWarning)board.append(tag("p","rival-aggregate-note",totalsWarning));
 board.append(tag("p","rival-aggregate-note",
  "Sin coordenadas espaciales verificadas para "+entry.name+". Mapas reales de un partido: Odisha FC, Mohun Bagan Super Giant, FC Goa y Kerala Blasters FC."));
 if(loadingError){const note=tag("p","rival-aggregate-note","Aviso técnico: "+loadingError);board.append(note)}
}
async function load(){
 const outcomes=await Promise.allSettled([
  w.FA360ClubTotals?w.FA360ClubTotals.loadCurrent():Promise.reject(Error("Contrato colectivo no disponible")),
  (async()=>{const response=await w.fetch(SPATIAL+"?v=csu10-visual-20261207",{cache:"no-store"});if(!response.ok)throw Error("Eventos espaciales HTTP "+response.status);return response.json()})()
 ]);
 totals=outcomes[0].status==="fulfilled"?outcomes[0].value.snapshot:null;
 totalsWarning=outcomes[0].status==="fulfilled"?(outcomes[0].value.warning||""):"";
 spatial=outcomes[1].status==="fulfilled"?outcomes[1].value:null;
 loadingError=outcomes.filter(x=>x.status==="rejected").map(x=>String(x.reason)).join(" · ");
 ready=true;render();
}
function init(){
 get("team")?.addEventListener("change",render);
 get("competition")?.addEventListener("change",render);
 load();
}
w.FA360RivalOverview=Object.freeze({render,hasSpatial,validTotals});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
