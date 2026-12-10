/* FOOTBALL ANALYSIS 360° — Franjas de gol ISL 2026/27.
   Solo fichas de evento oficiales; nunca convertir muestras en totales de temporada. */
import {BINS,clubGoalSummary,validateOfficialGoals} from "./isl-current-goals-engine.js";

const COMPETITION="IND_1_super-league",SEASON="2026/27";
const URL_GOALS="./data/verified/isl-goal-events-2026-12-06.json";
const URL_TOTALS="./data/verified/isl-club-totals-2026-12-07.json";

export function goalEvidenceForClub(goals,totals,clubId){
 const checked=validateOfficialGoals(goals);
 if(!totals||totals.schema!=="fa360.isl.club-totals-v1"||
   totals.competition!==COMPETITION||totals.season!==SEASON||
   totals.results_cutoff!==checked.checkedOn||!Array.isArray(totals.clubs)||
   totals.clubs.length!==13)throw Error("La muestra de goles no concuerda con la temporada o el corte de liga.");
 const club=totals.clubs.find(c=>String(c.isl_club_id)===String(clubId));
 if(!club||!Number.isSafeInteger(club.played)||club.played<1||
   !Number.isSafeInteger(club.gf)||!Number.isSafeInteger(club.ga))return null;
 const summary=clubGoalSummary(checked,club.name);
 const games=summary?.matches.length||0;
 if(games>club.played||(summary&&(summary.gf>club.gf||summary.ga>club.ga)))
   throw Error("Fichas de gol incompatibles con totales del club: "+club.name);
 const complete=!!summary&&games===club.played&&summary.gf===club.gf&&summary.ga===club.ga;
 return {club,summary,games,played:club.played,complete,cut:checked.checkedOn};
}

const create=(name,txt,className)=>{
 const item=document.createElement(name);
 if(className)item.className=className;
 if(txt!==undefined)item.textContent=String(txt);
 return item;
};
const state={goals:null,totals:null,error:null};

function teamCard(evidence,maximum){
 const card=create("article",undefined,"compare-goal-team");
 card.append(create("h4",evidence.club.name));
 const covered=evidence.games+"/"+evidence.played+" partidos con cronología oficial de goles";
 const coverage=create("p",covered,"compare-goal-coverage");
 card.append(coverage);
 if(!evidence.summary){
  card.append(create("p","N/D · No hay partidos con minutos de gol documentados para este equipo en las fichas disponibles. No significa que no haya marcado o recibido goles.","compare-goal-empty"));
  return card;
 }
 const status=evidence.complete
  ?"Cobertura de gol completa al corte indicado y conciliada con los totales de liga."
  :"MUESTRA PARCIAL. Los goles de los partidos no documentados NO están representados.";
 card.append(create("p",status,"compare-goal-note"));
 const legend=create("div","A favor · En contra","compare-goal-legend");
 card.append(legend);
 const bins=create("div",undefined,"compare-goal-bins");
 for(const group of evidence.summary.bins){
  const row=create("div",undefined,"compare-goal-bin");
  row.append(create("strong",group.label));
  for(const [type,amount] of [["for",group.for],["against",group.against]]){
   const item=create("div",undefined,"compare-goal-value");
   const track=create("div",undefined,"compare-goal-track");
   const fill=create("span",undefined,"compare-goal-fill "+type);
   fill.style.width=(100*amount/maximum).toFixed(2)+"%";
   track.append(fill);item.append(track,create("span",String(amount)));
   row.append(item);
  }
  bins.append(row);
 }
 card.append(bins);
 card.append(create("p","Goles observados en la muestra: "+evidence.summary.gf+" a favor y "+evidence.summary.ga+" en contra.","compare-goal-note"));
 const details=create("details",undefined,"compare-goal-sources");
 details.append(create("summary","Fichas oficiales: "+evidence.games));
 for(const match of evidence.summary.matches){
  const a=create("a",match.date+" · "+match.home+"–"+match.away);
  a.href=match.source;a.target="_blank";a.rel="noopener noreferrer";details.append(a);
 }
 card.append(details);
 return card;
}
function render(){
 const host=document.getElementById("compareGoalTimeline");
 if(!host)return;
 host.replaceChildren();
 const a=document.getElementById("compareClubA")?.value;
 const b=document.getElementById("compareClubB")?.value;
 const title=create("h3","Goles por franjas de 15 minutos · temporada 2026/27");
 host.append(title);
 if(!a||!b||a===b){host.append(create("p","Selecciona dos clubes distintos para consultar las cronologías oficiales disponibles.","compare-goal-note"));return;}
 if(state.error){host.append(create("p","N/D · "+state.error,"compare-goal-empty"));return;}
 if(!state.goals||!state.totals){host.append(create("p","Consultando fichas oficiales de goles…","compare-goal-note"));return;}
 try{
  const x=goalEvidenceForClub(state.goals,state.totals,a);
  const y=goalEvidenceForClub(state.goals,state.totals,b);
  if(!x||!y)throw Error("El club seleccionado no existe en el corte documentado.");
  const heading=create("p", "Fuente: "+state.goals.matches.length+" partidos con ficha oficial de gol · corte "+x.cut+". NO es una cronología completa de la liga; cada gráfico declara su cobertura.","compare-goal-note");
  host.append(heading);
  const maximum=Math.max(1,...[x,y].flatMap(evidence=>evidence.summary?.bins.flatMap(group=>[group.for,group.against])||[]));
  host.append(create("p","Escala común para ambos equipos y para los goles a favor y en contra: el mismo ancho representa el mismo número de goles observados.","compare-goal-note"));
  const grid=create("div",undefined,"compare-goal-grid");
  grid.append(teamCard(x,maximum),teamCard(y,maximum));host.append(grid);
  const bothComplete=x.complete&&y.complete;
  host.append(create("p",bothComplete
    ?"Ambos conjuntos disponen de la cronología completa en el corte documental; las franjas se pueden comparar con ese alcance."
    :"Cobertura desigual o incompleta: las franjas son evidencia descriptiva, NO permiten concluir qué equipo marca o encaja más por minuto en toda la temporada. Un cero de la muestra no es un cero de liga.","compare-goal-caution"));
 }catch(err){
  host.append(create("p","N/D · Error de conciliación: "+String(err.message||err),"compare-goal-empty"));
 }
}
async function boot(){
 window.FA360TeamGoals={render};
 for(const id of ["compareClubA","compareClubB"])document.getElementById(id)?.addEventListener("change",render);
 try{
  const responses=await Promise.all([
   fetch(URL_GOALS,{cache:"no-store"}),fetch(URL_TOTALS,{cache:"no-store"})
  ]);
  if(!responses.every(r=>r.ok))throw Error("No se pudieron consultar las fichas del corte 06/12/2026.");
  const [goals,totals]=await Promise.all(responses.map(r=>r.json()));
  validateOfficialGoals(goals);
  if(totals.results_cutoff!==goals.checkedOn||totals.season!==goals.season||
    !window.FA360TeamCompare?.audit?.(totals))throw Error("Totales y cronologías oficiales de distinto alcance.");
  state.goals=goals;state.totals=totals;
 }catch(err){state.error=String(err.message||err);}
 render();
}
if(typeof window!=="undefined"&&typeof document!=="undefined"){
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);
 else boot();
}
