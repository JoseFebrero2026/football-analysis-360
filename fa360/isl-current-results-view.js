/* FA360 — Vista del seguimiento diario. El motor también sirve a Rival y portada. */
import {CURRENT_RESULTS_URLS,createCurrentResultsStore,currentTeam,latestCurrentMatches,currentResultsContext,formatCurrentDay as shortDay,formatCurrentStamp as stamp} from "./isl-current-results-engine.js";
export {CURRENT_RESULTS_URLS,validateCurrentResults,validateCurrentStatus,createCurrentResultsStore,currentTeam,latestCurrentMatches} from "./isl-current-results-engine.js";
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const instant=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&Number.isFinite(Date.parse(s));
const safeURL=s=>{try{return new URL(s).protocol==="https:"}catch{return false}};
const mounted=new WeakMap();
export function mountCurrentResults(host,{fetcher=globalThis.fetch,urls=CURRENT_RESULTS_URLS,clock=()=>Date.now()}={}){
 if(mounted.has(host))return mounted.get(host);
 const doc=host.ownerDocument;
 const make=(tag,text,cls)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
 const anchor=(url,label)=>{const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
 host.classList.add("isl-current-results");host.replaceChildren();
 const heading=make("div",undefined,"icr-heading"),title=make("div"),refresh=make("button","Recargar datos","icr-refresh");
 title.append(make("h2","Seguimiento de resultados · ISL 2026/27"),make("p","Balances de los partidos incluidos y fechas de actualización. Sin seguimiento en directo.","icr-note"));
 refresh.type="button";heading.append(title,refresh);host.append(heading);
 const notice=make("p","Consultando resultados…","icr-status");notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");host.append(notice);
 const dates=make("dl",undefined,"icr-dates");host.append(dates);
 const external=doc.getElementById("currentClub"),selector=external||make("select"),selection=make("div",undefined,"icr-selection");
 if(!external){selector.id="islCurrentResultsClub";const label=make("label","Equipo");label.htmlFor=selector.id;selection.append(label,selector)}
 else selection.append(make("p","El balance sigue al equipo seleccionado en ISL Piloto.","icr-note"));
 host.append(selection);
 const balance=make("div",undefined,"icr-balance"),results=make("div",undefined,"icr-matches"),sources=make("div",undefined,"icr-sources");
 host.append(balance,results,sources);
 let lastConsult=0;
 function render(state){
  refresh.disabled=state.loading;refresh.textContent=state.loading?"Consultando…":"Recargar datos";
  const data=state.data,status=state.status;
  const context=currentResultsContext(state);
  notice.dataset.warning=String(context.warning);notice.textContent=context.message;
  dates.replaceChildren();
  for(const [label,value,detail] of [
   ["Consulta automática al proveedor",stamp(status?.checked_at||data?.checked_at),state.statusError?"Estado no disponible":status?.status==="ok"?"Consulta del archivo base completada":status?"Último intento sin actualización":"Consulta válida del archivo base"],
   ["Último resultado incluido",shortDay(data?.latest_result_date),"No equivale al último partido disputado"],
   ["Estadísticas avanzadas",shortDay(state.advanced?.cut),state.advanced?(state.advanced.warning||"Corte independiente · recopiladas "+shortDay(state.advanced.collected)):"Corte no disponible"]
  ]){const item=make("div");item.append(make("dt",label),make("dd",value),make("small",detail));dates.append(item)}
  selection.hidden=!data;
  if(!external&&data){
   const previous=selector.value;selector.replaceChildren();const all=make("option","Todos los resultados");all.value="";selector.append(all);
   for(const team of [...data.teams].sort((a,b)=>a.team.localeCompare(b.team,"es"))){const option=make("option",team.team);option.value=team.team;selector.append(option)}
   selector.value=currentTeam(data,previous)?.team||"";
  }
  balance.replaceChildren();results.replaceChildren();sources.replaceChildren();
  if(!data)return;
  const team=currentTeam(data,selector.value),rows=latestCurrentMatches(data,selector.value);
  if(team&&team.played>0){
   balance.append(make("h3",team.team+" · balance de resultados incluidos"));
   const indicators=make("div",undefined,"icr-indicators");
   for(const [label,value] of [["Partidos",team.played],["V / E / D",team.wins+" / "+team.draws+" / "+team.losses],["GF / GC",team.goals_for+" / "+team.goals_against],["Puntos",team.points]]){
    const item=make("div");item.append(make("small",label),make("strong",value));indicators.append(item);
   }
   balance.append(indicators,make("p","Último partido incluido del club: "+shortDay(rows[0]?.date)+". Balance calculado con estos marcadores; no es una posición oficial en la clasificación.","icr-note"));
  }else if(team)balance.append(make("h3",team.team),make("p","N/D · No hay resultados incluidos para calcular el balance de este equipo.","icr-note"));
  else if(external)balance.append(make("p","Selecciona un equipo para consultar su balance. Ahora se muestran los últimos resultados de la competición.","icr-note"));
  results.append(make("h3",team?"Últimos resultados incluidos del club":"Últimos resultados incluidos"));
  if(!rows.length)results.append(make("p","N/D · No hay resultados incluidos para este equipo.","icr-note"));
  else{
   const wrap=make("div",undefined,"icr-table-scroll"),table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
   for(const label of ["Fecha","Partido","Resultado","Fuente"]){const th=make("th",label);th.scope="col";header.append(th)}thead.append(header);
   for(const match of rows){const row=make("tr");row.append(make("td",shortDay(match.date)),make("td",match.home+" – "+match.away),make("td",match.home_goals+"–"+match.away_goals));
    const source=make("td");source.append(anchor(match.source_url,new URL(match.source_url).hostname.endsWith("indiansuperleague.com")?"ISL oficial":"Resultado"));row.append(source);tbody.append(row);
   }
   table.append(thead,tbody);wrap.append(table);results.append(wrap);
  }
  const list=data.provenance.sources||[{provider:data.provenance.provider,url:data.provenance.url}];
  for(const entry of list)if(safeURL(entry.url))sources.append(anchor(entry.url,(entry.provider||"Fuente de resultados")+(instant(entry.verified_at)?" · comprobado "+stamp(entry.verified_at):"")));
  if(day(data.source_results_through)&&data.source_results_through!==data.latest_result_date)sources.append(make("p","El archivo del proveedor incluye resultados hasta "+shortDay(data.source_results_through)+". Los resultados posteriores proceden de las fichas oficiales enlazadas; su fecha de comprobación es independiente de la consulta automática.","icr-note"));
  sources.append(make("p","Los balances de este bloque pueden incorporar partidos posteriores al corte de remates, ocasiones y radar. Cada análisis conserva su alcance.","icr-note"));
 }
 const store=createCurrentResultsStore({fetcher,urls,onUpdate:render});
 const reload=()=>{lastConsult=clock();return store.refresh()};
 refresh.addEventListener("click",reload);
 selector.addEventListener("change",()=>render(store.state));
 const visible=()=>{if(doc.visibilityState==="visible"&&clock()-lastConsult>=15*60*1000)reload()};
 doc.addEventListener("visibilitychange",visible);
 const api={refresh:reload,state:store.state};mounted.set(host,api);reload();return api;
}
if(typeof document!=="undefined"){
 const boot=()=>{const host=document.getElementById("islCurrentResults");if(host)mountCurrentResults(host)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
}
