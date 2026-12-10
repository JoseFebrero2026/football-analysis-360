import {PLAYER_METRICS,validatePlayerMetricsManifest,validatePlayerMetricsPair,metricOf,positionOf,availablePlayerMetrics,filterPlayerMetrics,comparePlayerMetrics} from "./isl-player-current-engine.js?v=20261210-players";
export const PLAYER_METRICS_MANIFEST_URL="./data/verified/isl-player-metrics-current.json";
const mounted=new WeakMap();
const date=s=>s?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"N/D";
const stamp=s=>new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s))+" · Madrid";
const positionLabel=value=>({GK:"Portero",DEF:"Defensa",MID:"Centrocampista",FWD:"Delantero"}[value]||value);
export function mountCurrentPlayers(host,{fetcher=globalThis.fetch,manifestUrl=PLAYER_METRICS_MANIFEST_URL,pageSize=12}={}){
 if(mounted.has(host))return mounted.get(host);
 const doc=host.ownerDocument;
 const make=(tag,text,cls)=>{const n=doc.createElement(tag);if(text!==undefined)n.textContent=String(text);if(cls)n.className=cls;return n};
 const link=(url,label)=>{const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
 const state={data:null,selected:[],page:0,loading:false,error:null};
 host.classList.add("fa360-current-players");host.replaceChildren();
 const head=make("div",undefined,"icp-heading"),intro=make("div"),refresh=make("button","Recargar datos","icp-refresh");refresh.type="button";
 intro.append(make("small","ISL 2026/27 · RENDIMIENTO INDIVIDUAL","icp-eyebrow"),make("h2","Jugadores · estadísticas publicadas"),make("p","Explora cifras de la temporada y compara entre dos y cinco jugadores con su cobertura visible.","icp-note"));
 head.append(intro,refresh);host.append(head);
 const status=make("p","Consultando estadísticas individuales…","icp-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");host.append(status);
 const dates=make("div",undefined,"icp-dates");host.append(dates);
 const controls=make("div",undefined,"icp-controls");host.append(controls);
 const input=(key,label,type="select")=>{const box=make("label",label),control=make(type);control.id="icp-"+key;control.dataset.filter=key;if(type==="input"){control.type="search";control.placeholder="Nombre o ID oficial"}box.append(control);controls.append(box);return control};
 const metric=input("metric","Métrica"),club=input("club","Club"),query=input("query","Jugador / ID","input"),position=input("position","Posición documentada"),order=input("order","Orden");
 const option=(select,value,label)=>{const o=make("option",label);o.value=value;select.append(o)};
 option(order,"highest","Mayor total");option(order,"lowest","Menor total");option(order,"name","Nombre");
 const coverage=make("p",undefined,"icp-coverage");host.append(coverage);
 const chosen=make("div",undefined,"icp-chosen"),message=make("p",undefined,"icp-selection-status");message.setAttribute("role","status");message.setAttribute("aria-live","polite");host.append(chosen,message);
 const comparison=make("section",undefined,"icp-comparison");comparison.setAttribute("aria-label","Comparación de jugadores actuales");host.append(comparison);
 const resultCount=make("p",undefined,"icp-count"),list=make("div",undefined,"icp-list");host.append(resultCount,list);
 const pager=make("div",undefined,"icp-pager"),prev=make("button","Anterior"),next=make("button","Siguiente"),page=make("span");prev.type=next.type="button";prev.className="icp-prev";next.className="icp-next";pager.append(prev,page,next);host.append(pager);
 const limits=make("p","Esta colección reúne jugadores que aparecen en las categorías consultadas; no es el censo de futbolistas de la liga. Una cifra ausente significa N/D. Los PJ corresponden a cada métrica. Sin minutos acreditados no se calculan tasas por 90 minutos.","icp-limits");host.append(limits);
 function populate(){
  const data=state.data,old={metric:metric.value,club:club.value,position:position.value};
  metric.replaceChildren();for(const m of availablePlayerMetrics(data))option(metric,m.key,m.label);if([...metric.options].some(o=>o.value===old.metric))metric.value=old.metric;
  club.replaceChildren();option(club,"","Todos los clubes publicados");for(const [id,name] of [...new Map(data.players.map(p=>[p.club_id,p.club_name])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")))option(club,id,name);if([...club.options].some(o=>o.value===old.club))club.value=old.club;
  const positions=[...new Set(data.players.map(positionOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
  position.replaceChildren();option(position,"",positions.length?"Todas las posiciones":"N/D · sin posiciones acreditadas");positions.forEach(p=>option(position,p,positionLabel(p)));position.disabled=!positions.length;if([...position.options].some(o=>o.value===old.position))position.value=old.position;
 }
 function renderComparison(){
  chosen.replaceChildren();comparison.replaceChildren();
  const data=state.data;
  chosen.append(make("strong","Comparación: "+state.selected.length+" / 5"));
  for(const id of state.selected){const p=data.players.find(x=>x.isl_player_id===id),b=make("button",p.name+" ×","icp-chip");b.type="button";b.setAttribute("aria-label","Quitar a "+p.name);b.addEventListener("click",()=>toggle(id));chosen.append(b)}
  if(state.selected.length){const clear=make("button","Vaciar selección","icp-clear");clear.type="button";clear.addEventListener("click",()=>{state.selected=[];message.textContent="";render()});chosen.append(clear)}
  if(state.selected.length<2){comparison.append(make("p","Añade al menos dos jugadores desde la tabla para comparar sus cifras publicadas.","icp-note"));return}
  const model=comparePlayerMetrics(data,state.selected),wrap=make("div",undefined,"icp-table-scroll"),table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
  header.append(make("th","Métrica / cobertura"));
  for(const p of model.players){const th=make("th");th.scope="col";th.append(make("strong",p.name),make("small",p.club_name));header.append(th)}thead.append(header);
  for(const m of model.metrics){const row=make("tr"),th=make("th",m.label);th.scope="row";row.append(th);for(const v of m.values){const td=make("td",v.available?v.value+" · "+v.appearances+" PJ":"N/D");if(v.available)td.title="Consulta "+stamp(v.checked_at);row.append(td)}tbody.append(row)}
  const minutes=make("tr");minutes.append(make("th","Minutos acreditados"));model.players.forEach(()=>minutes.append(make("td","N/D")));tbody.append(minutes);
  table.append(thead,tbody);wrap.append(table);comparison.append(make("h3","Comparación de la colección documentada"),wrap);
  const chosenMetric=metric.value,definition=PLAYER_METRICS.find(m=>m.key===chosenMetric),values=model.players.map(p=>metricOf(p,chosenMetric));
  comparison.append(make("h4",definition.label+" · totales publicados"));
  const max=Math.max(1,...values.filter(x=>x.available).map(x=>x.value)),bars=make("div",undefined,"icp-bars");
  model.players.forEach((p,i)=>{const v=values[i],row=make("div",undefined,"icp-bar-row"),label=make("span",p.name),value=make("strong",v.available?v.value+" · "+v.appearances+" PJ":"N/D");row.append(label,value);if(v.available){const track=make("div",undefined,"icp-bar-track"),fill=make("div",undefined,"icp-bar-fill");fill.style.width=100*v.value/max+"%";track.setAttribute("aria-hidden","true");track.append(fill);row.append(track)}bars.append(row)});
  comparison.append(bars,make("p","La longitud de las barras representa el total de la misma métrica. Los PJ pueden diferir: revisa la exposición antes de valorar el rendimiento. N/D no equivale a cero.","icp-note"));
 }
 function toggle(id){
  if(state.selected.includes(id)){state.selected=state.selected.filter(x=>x!==id);message.textContent=""}
  else if(state.selected.length>=5){message.textContent="La comparación admite cinco jugadores. Quita uno para añadir otro.";return}
  else{state.selected.push(id);message.textContent=""}
  render();
 }
 function render(){
  refresh.disabled=state.loading;refresh.textContent=state.loading?"Consultando…":"Recargar datos";
  for(const control of [metric,club,query,order])control.disabled=!state.data;
  controls.hidden=chosen.hidden=comparison.hidden=list.hidden=pager.hidden=!state.data;
  const data=state.data;
  status.dataset.warning=String(!!state.error);
  if(!data){status.textContent=state.loading?"Consultando estadísticas individuales…":"N/D · No se pudo obtener una colección válida. "+(state.error||"");return}
  status.textContent=state.error?"No se pudo renovar la colección. Se conserva la última copia válida: "+stamp(data.checked_at)+".":data.players.length+" jugadores con al menos una métrica publicada · "+new Set(data.players.map(p=>p.club_id)).size+" clubes representados.";
  dates.replaceChildren();
  for(const [label,value] of [["Fecha de recopilación",stamp(data.checked_at)],["Temporada",data.season],["Corte de partidos",data.results_cutoff?date(data.results_cutoff):"N/D · no declarado por la fuente"]]){const x=make("div");x.append(make("small",label),make("strong",value));dates.append(x)}
  const source=data.sources[metric.value],def=PLAYER_METRICS.find(m=>m.key===metric.value);
  coverage.replaceChildren();coverage.append(make("span",def.label+": "+source.published_count+" filas recogidas · "+(source.pagination_exhausted?"paginación revisada hasta su final":"muestra parcial de la categoría")+". Consulta: "+stamp(source.checked_at)+". "+source.coverage_note+" "),link(source.source_url,"Ver tabla oficial"));
  const rows=filterPlayerMetrics(data,{metric:metric.value,clubId:club.value,query:query.value,position:position.value,order:order.value});
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));state.page=Math.min(state.page,pages-1);
  resultCount.textContent=rows.length+" jugadores encontrados · "+rows.filter(p=>metricOf(p,metric.value).available).length+" con "+def.label.toLowerCase()+" publicados. Los demás figuran como N/D.";
  list.replaceChildren();
  const table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
  for(const title of ["Jugador","Club",def.label,"PJ de la métrica","Fuente","Comparar"]){const th=make("th",title);th.scope="col";header.append(th)}thead.append(header);
  for(const p of rows.slice(state.page*pageSize,(state.page+1)*pageSize)){
   const value=metricOf(p,metric.value),tr=make("tr");tr.dataset.playerId=p.isl_player_id;
   const name=make("td"),identity=make("small","ID ISL "+p.isl_player_id);name.append(link(p.profile_url,p.name),identity);
   if(positionOf(p)){const pos=make("small");pos.append(link(p.position.source_url,positionLabel(positionOf(p))),doc.createTextNode(" · fuente "+date(p.position.checked_at)));name.append(pos)}else name.append(make("small","Posición N/D"));
   tr.append(name,make("td",p.club_name),make("td",value.available?value.value:"N/D"),make("td",value.available?value.appearances:"N/D"));
   const src=make("td");if(value.available)src.append(link(value.source_url,"Estadística oficial"));else src.textContent="N/D";tr.append(src);
   const select=make("td"),button=make("button",state.selected.includes(p.isl_player_id)?"Quitar":"Añadir");button.type="button";button.dataset.playerId=p.isl_player_id;button.setAttribute("aria-label",(state.selected.includes(p.isl_player_id)?"Quitar a ":"Añadir a ")+p.name);button.setAttribute("aria-pressed",String(state.selected.includes(p.isl_player_id)));button.addEventListener("click",()=>toggle(p.isl_player_id));select.append(button);tr.append(select);tbody.append(tr);
  }
  if(!rows.length){const tr=make("tr"),td=make("td","No hay jugadores que coincidan con estos filtros.");td.colSpan=6;tr.append(td);tbody.append(tr)}
  table.append(thead,tbody);const scroll=make("div",undefined,"icp-table-scroll");scroll.append(table);list.append(scroll);
  page.textContent="Página "+(state.page+1)+" / "+pages;prev.disabled=state.page===0;next.disabled=state.page>=pages-1;renderComparison();
 }
 let pending=null;
 function reload(){
  if(pending)return pending;state.loading=true;render();
  pending=Promise.resolve().then(async()=>{try{
   const indexResponse=await fetcher(manifestUrl,{cache:"no-store"});if(!indexResponse.ok)throw Error("Índice HTTP "+indexResponse.status);
   const manifest=validatePlayerMetricsManifest(await indexResponse.json());
   const r=await fetcher(manifest.path,{cache:"no-store"});if(!r.ok)throw Error("Archivo HTTP "+r.status);
   const data=validatePlayerMetricsPair(manifest,await r.json());
   if(state.data&&Date.parse(data.checked_at)<Date.parse(state.data.checked_at))throw Error("La colección recibida es anterior a la copia visible.");
   state.data=data;state.error=null;state.selected=state.selected.filter(id=>data.players.some(p=>p.isl_player_id===id));populate();
  }catch(e){state.error=String(e.message||e)}}).finally(()=>{state.loading=false;pending=null;render()});return pending;
 }
 for(const control of [metric,club,position,order])control.addEventListener("change",()=>{state.page=0;message.textContent="";render()});query.addEventListener("input",()=>{state.page=0;render()});
 prev.addEventListener("click",()=>{state.page--;render()});next.addEventListener("click",()=>{state.page++;render()});refresh.addEventListener("click",reload);
 const api={state,refresh:reload};mounted.set(host,api);reload();return api;
}
if(typeof document!=="undefined"){
 const start=()=>{const host=document.getElementById("islCurrentPlayers");if(host)mountCurrentPlayers(host)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
}
