import {privateDossier} from "./player-dossier-engine.js";
import {loadPlayerHistory,HISTORY_SEASONS} from "./player-history-engine.js";
import {observeMetric} from "./player-comparison-policy.js";
import {trackPlayer,saveSnapshot} from "./player-watchlist-engine.js";
import {buildDossierReport} from "./player-report-model.js";
import {openPlayerReport} from "./player-report-view.js";
const make=(t,s)=>{const x=document.createElement(t);if(s!==undefined)x.textContent=String(s);return x};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):String(v);
export function renderPrivateDossier(container,{client,watchlist}){
 let player=null,controller=null,seq=0,disposed=false,history=null;
 const root=make("section");root.className="panel";root.hidden=true;
 const title=make("h3"),identity=make("p"),close=make("button","Cerrar ficha"),status=make("div");status.className="status";
 const stat=make("div");stat.className="table-wrap";const timeline=make("div");timeline.className="table-wrap";
 const load=make("button","Consultar trayectoria 2025/26 y 2026/27"),cancel=make("button","Cancelar");cancel.hidden=true;
 const meta=make("p");meta.className="small";const visual=make("div");
 const follow=make("button","Añadir a seguimiento"),capture=make("button","Guardar lectura en seguimiento"),followStatus=make("p"),go=make("a","Abrir seguimiento privado");go.href="#4/2";
 const actions=make("div");actions.style.cssText="display:flex;flex-wrap:wrap;gap:9px;align-items:center;margin:10px 0";actions.append(follow,capture,go);followStatus.className="small";followStatus.setAttribute("role","status");actions.hidden=!watchlist;followStatus.hidden=!watchlist;
 const print=make("button","Preparar informe PDF");print.onclick=()=>{if(!player||disposed)return;try{openPlayerReport(buildDossierReport(privateDossier(player,history),{consultedAt:player.asOf||null}));}catch(e){status.textContent="Informe no disponible: "+String(e.message||e)}};
 root.append(title,identity,close,print,status,actions,followStatus,stat,make("h3","Trayectoria por temporada y club"),load,cancel,timeline,make("h3","Identidad, campogramas y vídeo"),visual,meta);container.append(root);
 function table(host,headers,rows){host.replaceChildren();const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");for(const row of rows){const r=make("tr");row.forEach(x=>r.append(make("td",fmt(x))));b.append(r)}t.append(b);host.append(t)}
 function draw(){
  if(!player)return;const d=privateDossier(player,history);
  title.textContent="Ficha integral · "+d.name;identity.textContent=d.source+" · "+d.id+" · ISL "+d.season+" · "+d.team;
  table(stat,["Indicador","Total observado","Por 90","Filas con dato / filas observadas"],[
   ["Minutos",d.minutes,null,null],["Registros de partido",d.records,null,null],
   ...d.metrics.map(m=>[m.label,m.observedTotal,m.value,fmt(m.reported)+" / "+fmt(m.records)])
  ]);
  visual.replaceChildren(make("p","Biografía, contrato, pie dominante y vídeo: N/D hasta verificar enlaces de identidad."),make("p","Bloques de calor detectados: "+fmt(d.heatmapRecords)+". Este recuento no certifica coordenadas ni geometría utilizable; no se dibuja un mapa artificial."));
  meta.textContent=d.limits.join(" ");
  timeline.replaceChildren();
  if(history){
   const rows=[];
   for(const s of HISTORY_SEASONS){
    const stints=d.history.filter(p=>p.season===s);
    if(!stints.length)rows.push([s,"Sin registro observado",null,null,null,null]);
    else for(const p of stints)rows.push([s,p.team,p.appearances,p.minutes,observeMetric(p,"goals").observedTotal,observeMetric(p,"passes").value]);
   }
   table(timeline,["Temporada","Club","Registros","Minutos","Goles","Pases /90"],rows);
   for(const c of d.historyCoverage)timeline.append(make("p",c.season+" · "+(c.finished===null?"Calendario no disponible":c.withRows+" / "+c.finished+" partidos con alguna fila válida · "+c.unreadable+" errores de lectura")));
  }
 }
 let trackingBusy=false;
 async function persistTracking(snapshot){
  if(!watchlist||!player||trackingBusy||disposed)return;const selected=player;trackingBusy=true;follow.disabled=capture.disabled=true;followStatus.textContent="Guardando en la lista privada…";
  try{await watchlist.change(data=>(snapshot?saveSnapshot:trackPlayer)(data,selected,new Date().toISOString()));if(player===selected&&!disposed)followStatus.textContent=snapshot?"Lectura guardada o ya existente en esta muestra.":"Jugador registrado en seguimiento."}
  catch(e){if(player===selected&&!disposed)followStatus.textContent="No guardado: "+String(e.message||e)}
  finally{trackingBusy=false;follow.disabled=capture.disabled=false}
 }
 follow.onclick=()=>persistTracking(false);capture.onclick=()=>persistTracking(true);
 function reset(){seq++;controller?.abort();controller=null;player=null;history=null;load.disabled=false;cancel.hidden=true;followStatus.textContent="";root.hidden=true}
 close.onclick=reset;cancel.onclick=()=>controller?.abort();
 load.onclick=async()=>{
  if(!player||controller||disposed)return;const current=++seq,ctl=new AbortController();controller=ctl;load.disabled=true;cancel.hidden=false;
  history=null;draw();status.textContent="Consultando partidos almacenados de ambas temporadas…";
  try{
   const h=await loadPlayerHistory(client,{signal:ctl.signal,onProgress:a=>{if(current===seq&&!disposed)status.textContent=a.season+" · "+a.read+" / "+(a.finished??"N/D")+" partidos leídos";}});
   if(current!==seq||disposed||ctl.signal.aborted)return;
   history=h;draw();status.textContent="Trayectoria consultada por el mismo ID PitchAPI. La cobertura se indica por temporada.";
  }catch(e){if(current===seq&&!disposed)status.textContent=ctl.signal.aborted?"Lectura cancelada.":"Trayectoria no disponible: "+String(e.message||e)}
  finally{if(current===seq){controller=null;load.disabled=false;cancel.hidden=true}}
 };
 return {show(p){reset();if(disposed)return;player=p;draw();root.hidden=false;status.textContent="Estadísticas de la muestra cargada. Consulta la trayectoria si necesitas ambas temporadas.";root.scrollIntoView({block:"start",behavior:"smooth"})},reset,dispose(){disposed=true;reset();root.remove()}};
}
