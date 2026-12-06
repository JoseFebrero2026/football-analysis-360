import {loadSpatialPair} from "./player-spatial-comparison-engine.js";
import {buildComparisonReport} from "./player-comparison-report.js";
import {comparisonReportCharts} from "./player-spatial-comparison-view.js";
import {openPlayerReport} from "./player-report-view.js";
const make=(t,s)=>{const x=document.createElement(t);if(s!==undefined)x.textContent=String(s);return x};
const select=items=>{const x=make("select");for(const [v,t] of items)x.add(new Option(t,v));return x};
const field=(name,control)=>{const l=make("label",name);l.append(control);return l};
export function renderComparisonReportActions(host,{client,profiles,clubIds,matches,roleId}){
 if(profiles.length!==2)return ()=>{};
 let pair=null,controller=null,disposed=false;
 const root=make("section");root.className="panel";
 const intro=make("p","Genera un informe comparativo de dos candidatos. Las estadísticas incluyen todos los clubes observados en la temporada. Los mapas, si los solicitas, se limitan a los clubes seleccionados y se consultan aparte desde Supabase.");intro.className="small";
 const controls=make("div");controls.className="choices";
 const venue=select([["all","Todos los encuentros"],["home","Local"],["away","Visitante"]]),mode=select([["share","Distribución porcentual"],["per90","Acciones /90"]]),scope=select([["all","Muestras observadas"],["common","Partidos comunes por indicador"]]);
 scope.disabled=clubIds[0]!==clubIds[1];if(!scope.disabled)scope.value="common";
 controls.append(field("Condición de mapas",venue),field("Normalización",mode),field("Alcance espacial",scope));
 const read=make("button","Cargar mapas para el informe"),cancel=make("button","Cancelar lectura"),print=make("button","Preparar informe comparativo PDF"),discard=make("button","Omitir mapas");
 cancel.hidden=true;discard.disabled=true;
 const buttons=make("div");buttons.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0";buttons.append(read,cancel,discard,print);
 const status=make("p","Informe estadístico disponible. Los mapas son opcionales.");status.setAttribute("role","status");status.className="small";
 root.append(make("h3","Informe profesional de captación · A / B"),intro,controls,buttons,status);host.append(root);
 function sync(){const busy=!!controller;read.disabled=print.disabled=busy;cancel.hidden=!busy;discard.disabled=busy||!pair;venue.disabled=mode.disabled=busy;scope.disabled=busy||clubIds[0]!==clubIds[1]}
 cancel.onclick=()=>controller?.abort();
 discard.onclick=()=>{pair=null;status.textContent="Informe estadístico sin campogramas.";sync()};
 read.onclick=async()=>{
  if(controller||disposed)return;
  pair=null;const ctl=new AbortController();controller=ctl;sync();status.textContent="Consultando los partidos de los clubes seleccionados…";
  try{
   const next=await loadSpatialPair(client,{season:profiles[0].season,clubA:clubIds[0],clubB:clubIds[1],matches,signal:ctl.signal,onProgress:p=>{if(!disposed)status.textContent="Club "+p.side+" · "+p.done+" / "+p.total+" partidos"}});
   if(disposed||ctl.signal.aborted)return;
   pair=next;status.textContent="Lectura espacial preparada. El informe conservará la cobertura y las ausencias de cada mapa.";
  }catch(e){if(!disposed)status.textContent=ctl.signal.aborted?"Lectura cancelada. Informe estadístico disponible.":"Mapas no disponibles: "+String(e.message||e)+". Puedes preparar el informe estadístico."}
  finally{if(controller===ctl){controller=null;if(!disposed)sync()}}
 };
 print.onclick=()=>{
  if(disposed||controller)return;
  try{
   const {model,spatial}=buildComparisonReport(profiles,{clubIds,roleId,pair,venue:venue.value,mode:mode.value,common:scope.value==="common"});
   openPlayerReport(model,{charts:spatial?comparisonReportCharts(spatial):[]});
   status.textContent=spatial?"Vista previa comparativa preparada con el alcance espacial seleccionado.":"Vista previa preparada. El alcance indica por qué no incluye mapas.";
  }catch(e){status.textContent="Informe no disponible: "+String(e.message||e)}
 };
 sync();
 return ()=>{disposed=true;controller?.abort();pair=null;root.remove()};
}
