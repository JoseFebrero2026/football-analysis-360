import {withReviewedPositions} from './isl-positions-dec26.mjs';
import {PLAYER_METRICS,GOALKEEPER_METRIC_KEYS,GOA_KERALA_COMPARISON_IDS,validatePlayerMetricsManifest,validatePlayerMetricsPair,metricOf,measuredMetricOf,formatMetricMeasure,positionOf,hasGoalkeeperMetrics,availablePlayerMetrics,filterPlayerMetrics,comparePlayerMetrics,buildPlayerComparisonReading} from "./isl-player-current-engine.js?v=20261211-per-appearance";
import {buildCurrentPlayerComparisonReport,openCurrentPlayerComparisonReport} from "./isl-player-comparison-report.js?v=210b";
import {readComparisonContext,comparisonQuery,buildComparisonLink} from "./isl-player-comparison-context.js?v=20261211-demo-ready";
import {mountPlayerScatter} from "./isl-player-scatter.js?v=20261211-per-appearance";
import {canonicalStudyTeam} from "./team-study-context.js?v=20261211-team-fixtures";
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
 const state={data:null,selected:[],group:"all",page:0,loading:false,error:null};
 const clubNames=new Map();
 const view=doc.defaultView,originPage=view?.location?.pathname.endsWith("/directorio-jugadores.html")?"directorio-jugadores":"scouting";
 host.classList.add("fa360-current-players");host.replaceChildren();
 const head=make("div",undefined,"icp-heading"),intro=make("div"),refresh=make("button","Recargar datos","icp-refresh");refresh.type="button";
 intro.append(make("small","ISL 2026/27 · RENDIMIENTO INDIVIDUAL","icp-eyebrow"),make("h2","Jugadores · estadísticas publicadas"),make("p","Explora cifras de la temporada y compara entre dos y cinco jugadores con su cobertura visible.","icp-note"));
 head.append(intro,refresh);host.append(head);
 const status=make("p","Consultando estadísticas individuales…","icp-status");status.setAttribute("role","status");status.setAttribute("aria-live","polite");host.append(status);
 const dates=make("div",undefined,"icp-dates");host.append(dates);
 const modes=make("div",undefined,"icp-collection-switch"),allMode=make("button","Todos los jugadores","icp-all-mode"),keepersMode=make("button","Comparar porteros","icp-goalkeepers-mode");
 allMode.type=keepersMode.type="button";modes.setAttribute("role","group");modes.setAttribute("aria-label","Grupo de jugadores");modes.append(allMode,keepersMode);modes.hidden=true;host.append(modes);
 const controls=make("div",undefined,"icp-controls");host.append(controls);
 if(doc.querySelector?.('.fa-workspace'))host.insertBefore(controls,status);
 const input=(key,label,type="select")=>{const box=make("label",label),control=make(type);control.id="icp-"+key;control.dataset.filter=key;if(type==="input"){control.type="search";control.placeholder="Nombre o ID oficial"}box.append(control);controls.append(box);return control};
 const metric=input("metric","Métrica"),basis=input("basis","Mostrar cifras"),club=input("club","Club"),query=input("query","Jugador / ID","input"),position=input("position","Posición documentada"),order=input("order","Orden");
 const option=(select,value,label)=>{const o=make("option",label);o.value=value;select.append(o)};
 option(basis,"total","Totales");option(basis,"per_appearance","Por partido jugado (PJ)");
 option(order,"highest","Valor más alto");option(order,"lowest","Valor más bajo");option(order,"name","Nombre");
 const basisNote=make("p",undefined,"icp-note icp-basis-note");host.append(basisNote);
 const isRate=()=>basis.value==="per_appearance";
 const measureText=v=>v.available?(isRate()?formatMetricMeasure(v.measuredValue,basis.value)+" por PJ · "+v.value+" / "+v.appearances+" PJ":v.value+" · "+v.appearances+" PJ"):"N/D";
 const coverage=make("p",undefined,"icp-coverage");host.append(coverage);
 const scatter=mountPlayerScatter(host,{onToggle:toggle});
 const chosen=make("div",undefined,"icp-chosen"),message=make("p",undefined,"icp-selection-status");message.setAttribute("role","status");message.setAttribute("aria-live","polite");host.append(chosen,message);
 const comparison=make("section",undefined,"icp-comparison");comparison.id="fa-comparison";comparison.setAttribute("aria-label","Comparación de jugadores actuales");host.append(comparison);
 const resultCount=make("p",undefined,"icp-count"),list=make("div",undefined,"icp-list");host.append(resultCount,list);
 const pager=make("div",undefined,"icp-pager"),prev=make("button","Anterior"),next=make("button","Siguiente"),page=make("span");prev.type=next.type="button";prev.className="icp-prev";next.className="icp-next";pager.append(prev,page,next);host.append(pager);
 const limits=make("p","Esta colección reúne jugadores que aparecen en las categorías consultadas; no es el censo de futbolistas de la liga. Una cifra ausente significa N/D. Los PJ corresponden a cada métrica. Sin minutos acreditados no se calculan tasas por 90 minutos.","icp-limits");host.append(limits);
 function syncComparisonContext(){
  if(!state.data)return;
  const query=comparisonQuery(state.selected,metric.value,basis.value);
  const caseHref=buildComparisonLink("caso-goa-kerala",state.selected,metric.value,{from:originPage,basis:basis.value});
  for(const anchor of doc.querySelectorAll("[data-current-comparison-case]"))anchor.setAttribute("href",caseHref);
  const studyTeam=club.value?canonicalStudyTeam(clubNames.get(club.value)):null;
  const studyHref=buildComparisonLink("estudio-partido",state.selected,metric.value,{from:originPage,basis:basis.value})+(studyTeam?"&studyTeam="+encodeURIComponent(studyTeam):"");
  for(const anchor of doc.querySelectorAll("[data-current-comparison-study]"))anchor.setAttribute("href",studyHref);
  if(!view?.location||!view.history)return;
  const url=new URL(view.location.href),params=new URLSearchParams(query);
  for(const key of ["compare","metric","basis"]){url.searchParams.delete(key);if(params.has(key))url.searchParams.set(key,params.get(key))}
  if(doc.querySelector?.('.fa-workspace')){
   const name=clubNames.get(club.value)||'';
   if(url.searchParams.get('squad')!==name)url.searchParams.delete('matchDate');
   url.searchParams.delete('clubId');
   if(name)url.searchParams.set('squad',name);else url.searchParams.delete('squad');
   try{if(url.href!==view.location.href)view.history.replaceState(view.history.state,"",url.href)}catch{message.textContent="Selección local. No se pudo actualizar el enlace."}
   view.dispatchEvent(new CustomEvent('fa360-context',{detail:{name,day:url.searchParams.get("matchDate")}}));
   return;
  }
  if(url.href===view.location.href)return;
  try{view.history.replaceState(view.history.state,"",url.href)}
  catch{message.textContent="La selección se conserva en esta página, pero no se pudo actualizar el enlace para recuperarla."}
 }
 function populateMetrics(preferred=metric.value){
  metric.replaceChildren();
  for(const m of availablePlayerMetrics(state.data).filter(m=>state.group!=="goalkeepers"||GOALKEEPER_METRIC_KEYS.includes(m.key)))option(metric,m.key,m.label);
  if([...metric.options].some(o=>o.value===preferred))metric.value=preferred;
 }
 function setGroup(group){
  state.group=group;state.page=0;club.value="";query.value="";position.value="";
  populateMetrics(group==="goalkeepers"?"saves":"goals");
  message.textContent=state.selected.length?"Se conserva tu selección. Puedes vaciarla para iniciar otra comparación.":"";
  syncComparisonContext();render();if(group==="goalkeepers")scatter.open();
 }
 function populate(){
  const data=state.data,old={metric:metric.value,club:club.value,position:position.value};
  populateMetrics(old.metric);
  clubNames.clear();for(const player of data.players)clubNames.set(player.club_id,player.club_name);
  club.replaceChildren();option(club,"","Todos los clubes publicados");for(const [id,name] of [...clubNames.entries()].sort((a,b)=>a[1].localeCompare(b[1],"es")))option(club,id,name);if([...club.options].some(o=>o.value===old.club))club.value=old.club;
  const positions=[...new Set(data.players.map(positionOf).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"es"));
  position.replaceChildren();option(position,"",positions.length?"Todas las posiciones":"N/D · sin posiciones acreditadas");positions.forEach(p=>option(position,p,positionLabel(p)));position.disabled=!positions.length;if([...position.options].some(o=>o.value===old.position))position.value=old.position;
 }
 function renderReading(reading){
  const section=make("section",undefined,"icp-reading");section.setAttribute("aria-label","Lectura para el cuerpo técnico");
  section.append(make("small","DEL DATO A LA OBSERVACIÓN","icp-eyebrow"),make("h3","Lectura para el cuerpo técnico"));
  section.append(make("p",(isRate()?"Por partido jugado · temporada ":"Totales de temporada ")+reading.season+" · Última consulta incluida: "+stamp(reading.checked_at)+" · Corte de partidos: "+(reading.results_cutoff?date(reading.results_cutoff):"no declarado")+"."+(reading.sourceDatesDiffer?" Las categorías tienen fechas de consulta distintas, indicadas en sus fuentes.":""),"icp-reading-meta"));
  const positions=reading.positions.map(positionLabel).join(" / ")||"N/D";
  const positionContext="Puestos publicados: "+positions+(reading.undocumentedPositions?" · "+reading.undocumentedPositions+" sin acreditar":"")+". Son categorías generales; el rol táctico requiere observación.";
  const exposure=reading.appearancesDiffer?"Los PJ publicados difieren; cada cifra conserva los suyos.":"Los PJ publicados coinciden; eso no acredita la misma cantidad de minutos.";
  section.append(make("p",(reading.clubCount===1?"Mismo club. ":reading.clubCount+" clubes representados. ")+positionContext+" "+exposure+" Minutos de temporada: N/D.","icp-reading-context"));
  const cards=make("div",undefined,"icp-reading-cards");
  for(const card of reading.cards){
   const article=make("article",undefined,"icp-reading-card");article.dataset.focus=card.key;article.dataset.coverage=card.coverage;
   article.append(make("h4",card.title),make("small","DATOS PUBLICADOS","icp-reading-label"));
   const facts=make("ul",undefined,"icp-reading-facts");
   for(const fact of card.facts){
    const row=make("li");row.dataset.playerId=fact.isl_player_id;row.append(make("strong",fact.name));
    const values=make("div",undefined,"icp-reading-values");
    for(const value of fact.metrics){
     const item=make("span",value.label+": ","icp-reading-metric");item.dataset.metric=value.key;item.dataset.available=String(value.available);
     item.append(make("b",measureText(value)));
     if(value.available)item.title="Consulta "+stamp(value.checked_at);
     values.append(item);
    }
    row.append(values);facts.append(row);
   }
   article.append(facts);
   if(card.coverage!=="complete")article.append(make("p",card.coverage==="none"?"Sin cifras documentadas en esta colección para estos jugadores. La pregunta orienta qué documentar.":"Hay cifras N/D: la ausencia de una fila no equivale a cero.","icp-reading-coverage"));
   const question=make("div",undefined,"icp-reading-question"),application=make("div",undefined,"icp-reading-application");
   question.append(make("strong","Pregunta para el visionado"),make("p",card.question));
   application.append(make("strong","Aplicación condicionada"),make("p",card.application));
   article.append(question,application);
   const sources=make("p",undefined,"icp-reading-sources");sources.append(doc.createTextNode("Fuentes ISL: "));
   card.sources.forEach((metric,i)=>{if(i)sources.append(doc.createTextNode(" · "));if(metric.source){const sourceLink=link(metric.source.source_url,metric.label+(metric.source.pagination_exhausted?"":" (cobertura parcial)"));sources.append(sourceLink,doc.createTextNode(" · consulta "+stamp(metric.source.checked_at)))}else sources.append(doc.createTextNode(metric.label+" N/D"))});
   article.append(sources);cards.append(article);
  }
  section.append(cards);
  if(reading.evidence){
   const evidence=make("aside",undefined,"icp-reading-evidence"),a=make("a","Abrir el análisis de este partido");a.href=buildComparisonLink("caso-goa-kerala",state.selected,metric.value,{from:originPage,basis:basis.value});
   evidence.append(make("small","EVIDENCIA DE "+reading.evidence.scope.toUpperCase(),"icp-reading-label"),make("strong",reading.evidence.title),make("p",reading.evidence.description),a);section.append(evidence);
  }
  comparison.append(section);
 }
 function renderComparison(){
  chosen.replaceChildren();comparison.replaceChildren();
  const data=state.data;
  chosen.append(make("strong","Comparación: "+state.selected.length+" / 5"));
  if(GOA_KERALA_COMPARISON_IDS.every(id=>data.players.some(player=>player.isl_player_id===id))){
   const preset=make("button","Comparar Nemil y Chiki","icp-case-preset");preset.type="button";
   preset.addEventListener("click",()=>{state.selected=[...GOA_KERALA_COMPARISON_IDS];state.group="all";populateMetrics(GOALKEEPER_METRIC_KEYS.includes(metric.value)?"goals":metric.value);message.textContent="Selección cargada: Nemil y Chiki.";syncComparisonContext();render()});chosen.append(preset);
  }
  for(const id of state.selected){const p=data.players.find(x=>x.isl_player_id===id),b=make("button",p.name+" ×","icp-chip");b.type="button";b.setAttribute("aria-label","Quitar a "+p.name);b.addEventListener("click",()=>toggle(id));chosen.append(b)}
  if(state.selected.length){const clear=make("button","Vaciar selección","icp-clear");clear.type="button";clear.addEventListener("click",()=>{state.selected=[];message.textContent="";syncComparisonContext();render()});chosen.append(clear)}
  if(state.selected.length<2){comparison.append(make("p","Añade al menos dos jugadores desde la tabla para comparar sus cifras publicadas.","icp-note"));return}
  const report=make("button","Preparar informe para el técnico","icp-report-open");report.type="button";
  report.addEventListener("click",()=>{
   try{
    const model=buildCurrentPlayerComparisonReport(state.source,state.selected,{metric:metric.value,basis:basis.value,generatedAt:new Date().toISOString()});
    openCurrentPlayerComparisonReport(model);
    message.textContent="Vista previa preparada. Puedes añadir tu valoración e imprimir o guardar PDF.";
   }catch(error){message.textContent="No se pudo preparar el informe. "+String(error.message||error)}
  });chosen.append(report);
  const model=comparePlayerMetrics(data,state.selected,{metric:metric.value,basis:basis.value}),wrap=make("div",undefined,"icp-table-scroll"),table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
  renderReading(buildPlayerComparisonReading(data,state.selected,{metric:metric.value,basis:basis.value}));
  header.append(make("th","Métrica / cobertura"));
  for(const p of model.players){const th=make("th");th.scope="col";th.append(make("strong",p.name),make("small",p.club_name+" · "+(positionOf(p)?positionLabel(positionOf(p)):"Posición N/D")));header.append(th)}thead.append(header);
  for(const m of model.metrics){const row=make("tr"),th=make("th",m.label+(isRate()?" / PJ":""));th.scope="row";if(m.source)th.append(make("small","Consulta "+stamp(m.source.checked_at)));row.append(th);for(const v of m.values){const td=make("td",measureText(v));if(v.available)td.title="Consulta "+stamp(v.checked_at);row.append(td)}tbody.append(row)}
  const minutes=make("tr");minutes.append(make("th","Minutos acreditados"));model.players.forEach(()=>minutes.append(make("td","N/D")));tbody.append(minutes);
  table.append(thead,tbody);wrap.append(table);comparison.append(make("h3","Comparación de la colección documentada"),wrap);
  const chosenMetric=model.metrics.some(m=>m.key===metric.value)?metric.value:model.metrics[0].key,definition=PLAYER_METRICS.find(m=>m.key===chosenMetric),values=model.players.map(p=>measuredMetricOf(p,chosenMetric,basis.value));
  comparison.append(make("h4",definition.label+(isRate()?" · por partido jugado":" · totales publicados")));
  if(chosenMetric!==metric.value)comparison.append(make("p",PLAYER_METRICS.find(m=>m.key===metric.value).label+": N/D para esta selección. La comparación muestra "+definition.label.toLowerCase()+" del grupo seleccionado.","icp-note"));
  const max=Math.max(0,...values.filter(x=>x.available).map(x=>x.measuredValue))||1,bars=make("div",undefined,"icp-bars");
  model.players.forEach((p,i)=>{const v=values[i],row=make("div",undefined,"icp-bar-row"),label=make("span",p.name),value=make("strong",measureText(v));row.append(label,value);if(v.available){const track=make("div",undefined,"icp-bar-track"),fill=make("div",undefined,"icp-bar-fill");fill.style.width=100*v.measuredValue/max+"%";track.setAttribute("aria-hidden","true");track.append(fill);row.append(track)}bars.append(row)});
  comparison.append(bars,make("p",isRate()?"Las barras representan el total dividido entre los PJ publicados para esa misma métrica. Las cifras se muestran con dos decimales; el cálculo conserva su precisión. Los minutos y el contexto pueden diferir. N/D no equivale a cero.":"La longitud de las barras representa el total de la misma métrica. Los PJ pueden diferir: revisa la exposición antes de valorar el rendimiento. N/D no equivale a cero.","icp-note"));
 }
 function toggle(id){
  if(state.selected.includes(id)){state.selected=state.selected.filter(x=>x!==id);message.textContent=""}
  else if(state.selected.length>=5){message.textContent="La comparación admite cinco jugadores. Quita uno para añadir otro.";return}
  else{state.selected.push(id);message.textContent=""}
  syncComparisonContext();render();
 }
 function render(){
  refresh.disabled=state.loading;refresh.textContent=state.loading?"Consultando…":"Recargar datos";
  for(const control of [metric,basis,club,query,order])control.disabled=!state.data;
  controls.hidden=chosen.hidden=comparison.hidden=list.hidden=pager.hidden=!state.data;
  const data=state.data;
  status.dataset.warning=String(!!state.error);
  if(!data){status.textContent=state.loading?"Consultando estadísticas individuales…":"N/D · No se pudo obtener una colección válida. "+(state.error||"");return}
  host.dataset.basis=basis.value;
  order.options[0].textContent=isRate()?"Mayor por PJ":"Valor más alto";order.options[1].textContent=isRate()?"Menor por PJ":"Valor más bajo";
  basisNote.textContent=isRate()?"Por PJ = total / partidos jugados publicados para esa misma métrica. Una aparición puede durar pocos minutos o el partido completo; esta tasa no equivale a una tasa por 90. Porterías a cero / PJ no es un porcentaje de paradas.":"Totales publicados. Puedes cambiar a «Por partido jugado» para tener en cuenta el número de apariciones de cada jugador.";
  modes.hidden=!GOALKEEPER_METRIC_KEYS.some(key=>data.sources[key]);
  allMode.setAttribute("aria-pressed",String(state.group==="all"));keepersMode.setAttribute("aria-pressed",String(state.group==="goalkeepers"));
  keepersMode.textContent="Comparar porteros · "+data.players.filter(hasGoalkeeperMetrics).length+" con datos";
  status.textContent=state.error?"No se pudo renovar la colección. Se conserva la última copia válida: "+stamp(data.checked_at)+".":data.players.length+" jugadores con al menos una métrica publicada · "+new Set(data.players.map(p=>p.club_id)).size+" clubes representados.";
  dates.replaceChildren();
  for(const [label,value] of [["Última consulta incluida",stamp(data.checked_at)],["Temporada",data.season],["Corte de partidos",data.results_cutoff?date(data.results_cutoff):"N/D · no declarado por la fuente"]]){const x=make("div");x.append(make("small",label),make("strong",value));dates.append(x)}
  const source=data.sources[metric.value],def=PLAYER_METRICS.find(m=>m.key===metric.value);
  coverage.replaceChildren();coverage.append(make("span",def.label+": "+source.published_count+" filas recogidas · "+(source.pagination_exhausted?"paginación revisada hasta su final":"muestra parcial de la categoría")+". Consulta: "+stamp(source.checked_at)+". "+source.coverage_note+" "),link(source.source_url,"Ver tabla oficial"));
  const rows=filterPlayerMetrics(data,{metric:metric.value,basis:basis.value,clubId:club.value,query:query.value,position:position.value,order:order.value,group:state.group});
  scatter.update(data,rows,state.selected,{scope:state.group,basis:basis.value});
  const pages=Math.max(1,Math.ceil(rows.length/pageSize));state.page=Math.min(state.page,pages-1);
  resultCount.textContent=rows.length+" jugadores encontrados · "+rows.filter(p=>metricOf(p,metric.value).available).length+" con "+def.label.toLowerCase()+" publicados. Los demás figuran como N/D.";
  list.replaceChildren();
  const table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
  for(const title of ["Jugador","Club",def.label+(isRate()?" / PJ":""),"PJ de la métrica","Fuente","Comparar"]){const th=make("th",title);th.scope="col";header.append(th)}thead.append(header);
  for(const p of rows.slice(state.page*pageSize,(state.page+1)*pageSize)){
   const value=measuredMetricOf(p,metric.value,basis.value),tr=make("tr");tr.dataset.playerId=p.isl_player_id;
   const name=make("td"),identity=make("small","ID ISL "+p.isl_player_id);name.append(link(p.profile_url,p.name),identity);
   if(positionOf(p)){const pos=make("small");pos.append(link(p.position.source_url,positionLabel(positionOf(p))),doc.createTextNode(" · fuente "+date(p.position.checked_at)));name.append(pos)}else name.append(make("small","Posición N/D"));
   const measured=make("td",formatMetricMeasure(value.measuredValue,basis.value));if(isRate()&&value.available)measured.append(make("small","Total: "+value.value));
   tr.append(name,make("td",p.club_name),measured,make("td",value.available?value.appearances:"N/D"));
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
   const context=readComparisonContext(state.data?comparisonQuery(state.selected,metric.value,basis.value):(view?.location?.search||""),data);
   const squad=!state.data&&canonicalStudyTeam(new URLSearchParams(view?.location?.search||"").get("squad"));
   state.source=data;state.data=withReviewedPositions(data);state.error=null;state.selected=context.selected;state.group=GOALKEEPER_METRIC_KEYS.includes(context.metric)?"goalkeepers":"all";populate();metric.value=context.metric;basis.value=context.basis;
   const match=squad&&[...clubNames].find(([,name])=>canonicalStudyTeam(name)===squad);
   if(match)club.value=match[0];
   if(state.group==="goalkeepers")scatter.open();
   message.textContent=squad&&!match?"N/D · No hay plantilla publicada de "+squad+". Se muestran todos los clubes.":context.notice||"";syncComparisonContext();
  }catch(e){state.error=String(e.message||e)}}).finally(()=>{state.loading=false;pending=null;render()});return pending;
 }
 for(const control of [metric,basis,club,position,order])control.addEventListener("change",()=>{state.page=0;message.textContent="";if(control===metric){state.group=GOALKEEPER_METRIC_KEYS.includes(metric.value)?"goalkeepers":"all";populateMetrics()}if(control===metric||control===basis||control===club)syncComparisonContext();render()});query.addEventListener("input",()=>{state.page=0;render()});
 allMode.addEventListener("click",()=>setGroup("all"));keepersMode.addEventListener("click",()=>setGroup("goalkeepers"));
 prev.addEventListener("click",()=>{state.page--;render()});next.addEventListener("click",()=>{state.page++;render()});refresh.addEventListener("click",reload);
 const api={state,refresh:reload};mounted.set(host,api);reload();return api;
}
if(typeof document!=="undefined"){
 const start=()=>{const host=document.getElementById("islCurrentPlayers");if(host)mountCurrentPlayers(host)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
}
