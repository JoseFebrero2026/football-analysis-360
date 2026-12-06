import {summarizeClubSpatial} from "./player-season-spatial-engine.js";
import {buildClubSpatialReport} from "./player-season-spatial-report.js";
import {openPlayerReport} from "./player-report-view.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):String(v);
const side=v=>v==="home"?"Local":v==="away"?"Visitante":"Todos";
function table(headers,rows){
 const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
 for(const values of rows){const r=make("tr");values.forEach(x=>r.append(make("td",fmt(x))));b.append(r)}t.append(b);wrap.append(t);return wrap;
}
function cards(entries){
 const box=make("div");box.className="choices";
 for(const [name,value] of entries){const c=make("div");c.style.cssText="background:#fff;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;padding:12px";const n=make("strong",fmt(value));n.style.cssText="display:block;font-size:23px";c.append(n,make("span",name));box.append(c)}return box;
}
export function drawClubSpatialSeason(host,sample,{heatChart,shotChart}){
 host.replaceChildren();host.hidden=false;
 const title=make("h3","Estudio espacial acumulado · "+sample.club+" · "+sample.season);
 const intro=make("p","Muestra del club seleccionado. La dirección de ataque se conserva de izquierda a derecha tal como la entrega PitchAPI. Las posiciones son acciones registradas, no GPS ni movimientos sin balón. No se combinan clubes, temporadas ni proveedores.");intro.className="small";
 const filters=make("div");filters.className="choices";const venue=make("select"),picker=make("select");
 for(const [v,t] of [["all","Todos los encuentros"],["home","Local"],["away","Visitante"]])venue.add(new Option(t,v));
 const vf=make("label","Condición");vf.append(venue);const pf=make("label","Jugador · ID original");pf.append(picker);filters.append(vf,pf);
 const coverage=make("div"),result=make("div"),audit=make("details");audit.append(make("summary","Detalle de la cobertura del calendario almacenado"));const auditBody=make("div");audit.append(auditBody);
 const note=make("p","Solo se suman cuadrículas positivas con marco espacial compatible y remates identificados en bloques reconocidos. Un jugador ausente del bloque no se considera suplente ni recibe un cero. Los partidos con errores o conflictos no se ocultan. Los valores /90 se calculan únicamente con minutos positivos conocidos de todos los partidos de ese indicador, y describen esa muestra, no la temporada oficial completa.");note.className="small";
 host.append(title,intro,filters,coverage,result,audit,note);
 let current=null;
 function player(){
  result.replaceChildren();const p=current.players.find(x=>x.id===picker.value);if(!p){result.append(make("p","Selecciona un jugador con registros observados."));return}
  result.append(make("h3",p.name),make("p",sample.club+" · "+p.id+" · "+sample.season+" · "+side(venue.value)));
  result.append(cards([["Partidos con evidencia individual",p.observedMatches],["Minutos conocidos",p.knownMinutes>0?p.knownMinutes:null],["Partidos sin minutos conocidos",p.minutesUnknown],["Partidos con conflicto excluidos",p.conflicts],["Mapas de calor",p.heatMatches],["Partidos con lista de remates observada",p.shotMatches]]));
  const grid=make("div");grid.className="choices";grid.style.margin="12px 0";
  const heat=heatChart(p),shots=shotChart(p);
  heat.append(make("p","Cobertura: "+p.heatMatches+" / "+p.observedMatches+" encuentros con evidencia individual · "+fmt(p.heatMinutes||null)+" min conocidos · "+p.heatMinutesUnknown+" sin minutos · acciones /90 de la muestra: "+fmt(p.heatPer90)));
  shots.append(make("p","Cobertura: "+p.shotMatches+" / "+p.observedMatches+" encuentros con evidencia individual · "+fmt(p.shotMinutes||null)+" min conocidos · "+p.shotMinutesUnknown+" sin minutos · remates observados /90: "+fmt(p.shotsPer90)));
  grid.append(heat,shots);result.append(grid);
  const print=make("button","Preparar informe visual de temporada (PDF)"),feedback=make("p");feedback.setAttribute("role","status");
  print.onclick=()=>{try{const {model}=buildClubSpatialReport(sample,{playerId:p.id,venue:venue.value});openPlayerReport(model,{charts:[heat,shots]});feedback.textContent=""}catch(e){feedback.textContent="Informe no disponible: "+String(e.message||e)}};result.append(print,feedback);
  const detail=make("details");detail.append(make("summary","Registro por encuentro · "+p.matchRows.length+" filas"),table(["Fecha","Rival","Condición","ID partido","Minutos","Acciones de calor","Remates observados","Incidencia"],p.matchRows.map(r=>[r.date,r.opponent,side(r.venue),r.matchId,r.minutes,r.heatActions,r.shots,r.conflict])));result.append(detail);
 }
 function refresh(){
  const previous=picker.value;
  current=summarizeClubSpatial(sample,venue.value);
  const c=current.coverage;
  coverage.replaceChildren(cards([["Partidos almacenados",c.stored],["Lecturas correctas",c.read],["Errores / sin leer",c.failed+" / "+c.unread],["Bloques de calor reconocidos",c.heatBlocks],["Bloques de remates reconocidos",c.shotBlocks],["IDs individuales observados",current.players.length]]));
  const status=make("p",(c.failed||c.unread?"MUESTRA PARCIAL · ":"")+"Consulta "+sample.consultedAt.slice(0,10)+". Los bloques reconocidos no certifican cobertura completa."+(sample.stopped?" "+sample.stopped:""));status.className="small";coverage.append(status);
  picker.replaceChildren(new Option("Seleccionar jugador",""));for(const p of current.players)picker.add(new Option(p.name+" · "+p.id+" · "+p.observedMatches+" partidos",p.id));if(current.players.some(p=>p.id===previous))picker.value=previous;picker.disabled=!current.players.length;
  auditBody.replaceChildren(table(["Fecha","Rival","Condición","ID","Lectura","Calor","Remates","Incidencia"],current.fixtures.map(f=>[f.date,f.opponent,side(f.venue),f.matchId,f.state==="read"?"Leído":f.state==="failed"?"Error":"Sin leer",f.blocks?.heatmaps??null,f.blocks?.shots??null,f.error??null])));player();
 }
 venue.onchange=refresh;picker.onchange=player;refresh();
}
