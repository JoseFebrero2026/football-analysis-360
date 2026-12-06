import {HISTORY_SEASONS,loadPlayerHistory,observedMetric,metricPer90} from "./player-history-engine.js";
const make=(tag,txt)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;return e};
const fmt=v=>v==null||!Number.isFinite(v)?"N/D":v.toLocaleString("es-ES",{maximumFractionDigits:2});
const seasonLabel=s=>s.slice(0,4)+"/"+s.slice(-2);
const statusText=a=>a.finished===null?"Calendario no disponible":a.finished===0?"Sin partidos finalizados almacenados":a.withRows+" / "+a.finished+" partidos con alguna fila individual válida · "+a.withBothTeams+" con registros de ambos clubes · "+a.unreadable+" con error de lectura";
export function renderPlayerHistory(container,{client}){
 let data=null,controller=null,disposed=false;
 const panel=make("section");panel.className="panel";
 const intro=make("p","ISL 2025/26 y 2026/27. Sigue el mismo ID de PitchAPI aunque cambie de equipo. Lectura de Supabase; no importa ni modifica registros.");intro.className="small";
 const load=make("button","Cargar histórico de jugadores"),cancel=make("button","Cancelar lectura");cancel.hidden=true;
 const status=make("div","Pendiente de consulta.");status.className="status";status.setAttribute("role","status");
 const coverage=make("div");coverage.className="small";
 const picker=make("div");picker.hidden=true;
 const search=make("input");search.type="search";search.placeholder="Buscar por nombre o ID";search.setAttribute("aria-label","Buscar jugador");search.style.cssText="width:100%;padding:10px;border:1px solid #9aacc2;border-radius:7px;margin:12px 0";
 const select=make("select");select.setAttribute("aria-label","Jugador de la trayectoria");picker.append(search,select);
 const result=make("div");result.className="table-wrap";
 const note=make("p","Los valores pertenecen a los partidos leídos del almacén, no son totales oficiales de temporada. Los registros sin minutos conocidos se excluyen. N/D indica dato ausente o cobertura incompleta de las filas observadas.");note.className="small";
 const visual=make("a","Estudio visual de eventos históricos · 2021/22 (no corresponde a esta trayectoria)");visual.href="./estudio-individual.html";visual.style.display="block";visual.style.marginTop="12px";
 panel.append(make("h3","Trayectoria individual · dos temporadas"),intro,load,cancel,status,coverage,picker,result,note,visual);container.append(panel);
 function draw(){
  result.replaceChildren();
  const p=data?.players.find(x=>x.key===select.value);if(!p)return;
  result.append(make("h3",p.name),make("p","ID original: "+p.id+" · "+p.source));
  const table=make("table"),head=make("thead"),tr=make("tr");
  ["Temporada","Club","Registros","Minutos","Goles","Asist.","Pases /90","Recup. /90"].forEach(x=>tr.append(make("th",x)));
  head.append(tr);table.append(head);
  const body=make("tbody");
  for(const season of HISTORY_SEASONS){
   const stints=p.stints.filter(x=>x.season===season);
   if(!stints.length){const row=make("tr");row.append(make("td",seasonLabel(season)));const td=make("td","Sin registro individual observado (no implica que no jugara)");td.colSpan=7;row.append(td);body.append(row);continue}
   for(const s of stints){
    const row=make("tr");
    [seasonLabel(season),s.team,fmt(s.appearances),fmt(s.minutes),fmt(observedMetric(s,"goals")),fmt(observedMetric(s,"assists")),fmt(metricPer90(s,"passes")),fmt(metricPer90(s,"recoveries"))].forEach(v=>row.append(make("td",v)));body.append(row);
   }
  }
  table.append(body);result.append(table);
 }
 function refresh(){
  const previous=select.value,q=search.value.trim().toLocaleLowerCase("es");
  select.replaceChildren(new Option("Seleccionar jugador",""));
  for(const p of data?.players||[]){
   if(!q||[p.name,p.id].some(x=>x.toLocaleLowerCase("es").includes(q)))select.add(new Option(p.name+" · "+p.id,p.key));
  }
  if([...select.options].some(o=>o.value===previous))select.value=previous;
  draw();
 }
 search.oninput=refresh;select.onchange=draw;cancel.onclick=()=>controller?.abort();
 load.onclick=async()=>{
  if(controller||disposed)return;
  controller=new AbortController();load.disabled=true;cancel.hidden=false;picker.hidden=true;result.replaceChildren();coverage.replaceChildren();data=null;
  status.textContent="Consultando dos temporadas almacenadas…";
  try{
   data=await loadPlayerHistory(client,{signal:controller.signal,onProgress:a=>{if(!disposed)status.textContent=seasonLabel(a.season)+" · "+statusText(a)}});
   if(disposed)return;
   for(const a of data.coverage)coverage.append(make("p",seasonLabel(a.season)+" · "+statusText(a)));
   status.textContent=data.players.length+" identidades con registros de minutos observados. No se enlazan nombres entre fuentes.";
   picker.hidden=!data.players.length;refresh();
  }catch(e){if(!disposed)status.textContent=controller.signal.aborted?"Lectura cancelada. No se muestran resultados de una consulta interrumpida.":"No se pudo completar la trayectoria: "+String(e.message||e)}
  finally{controller=null;load.disabled=false;cancel.hidden=true}
 };
 return ()=>{disposed=true;controller?.abort();panel.remove()};
}
