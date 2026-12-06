import {METRICS} from "./player-season-engine.js";
import {getRoleProfile} from "./player-role-profiles.js";
import {candidateKey,metricDefinitions,searchCandidates} from "./candidate-search-engine.js";
const make=(t,s)=>{const x=document.createElement(t);if(s!==undefined)x.textContent=String(s);return x};
const fmt=v=>typeof v==="number"&&Number.isFinite(v)?v.toLocaleString("es-ES",{maximumFractionDigits:2}):"N/D";
const metricName=k=>METRICS.find(m=>m.key===k)?.label||k;
const setOptions=(el,items,value)=>{el.replaceChildren();for(const [v,t] of items)el.add(new Option(t,v));if(items.some(([v])=>v===value))el.value=value};
const select=(items=[])=>{const el=make("select");setOptions(el,items);return el};
const field=(label,control)=>{const box=make("label",label);box.append(control);return box};
const styles=".candidate{border:1px solid #d6e0ea;border-radius:12px;padding:16px;margin:16px 0;background:#f7f9fc}.candidate input:not([type=checkbox]){width:100%;min-height:44px;font:inherit;border:1px solid #9aacc2;border-radius:7px;padding:8px;color:#061747;background:white}.candidate .criteria{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:10px 0;padding:10px;border:1px solid #dce5ef;border-radius:8px;background:white}.candidate .definition{overflow-wrap:anywhere}.candidate .resultsbar,.candidate .actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:12px 0}.candidate .resultsbar button{background:#e5edf5;padding:8px 12px}.candidate .resultsbar button[aria-pressed=true]{background:#061747;color:white}.candidate .state{font-weight:700;font-size:12px}.candidate .included{color:#17643e}.candidate .pending{color:#845b18}.candidate .excluded{color:#a34740}.candidate th,.candidate td{white-space:normal;min-width:80px;text-align:left!important;vertical-align:top}.candidate td:first-child{min-width:160px}.candidate .shortlist{padding:9px;background:#eaf0f6;border-radius:8px;overflow-wrap:anywhere}.candidate .sub{font-size:11px;color:#526179}.candidate .navbtn{background:#e5edf5}.candidate .check{width:18px;height:18px;vertical-align:middle}";
const stateLabels={included:"Incluidos por filtros",pending:"Datos insuficientes",excluded:"No cumplen algún filtro"};
export function renderCandidateSearch(container,{onUse,onOpen}={}){
 let players=[],roleId="general",chosen=new Set(),search=null,tab="included",page=0;
 const PAGE_SIZE=25;
 const root=make("section");root.className="candidate";
 const style=make("style");style.textContent=styles;
 const intro=make("p","Busca en todos los clubes observados de la temporada cargada. El perfil seleccionado orienta los indicadores; no certifica posición, rol ni encaje. El filtro por club significa que el jugador tuvo registros en él; las estadísticas siguen siendo de toda la muestra de temporada.");intro.className="small";
 const roleText=make("p");roleText.className="small";
 const top=make("div");top.className="choices";
 const query=make("input");query.type="search";query.placeholder="Nombre o ID (opcional)";
 const club=select([["","Todos los clubes"]]);
 const minutes=make("input");minutes.type="number";minutes.min="0";minutes.step="1";minutes.value="0";
 top.append(field("Nombre / ID",query),field("Club observado",club),field("Mínimo de minutos observados",minutes));
 const criterionTitle=make("strong","Hasta tres requisitos estadísticos opcionales por 90 minutos");
 const criterionNote=make("p","Elige la métrica, su definición y el umbral. Una ausencia o definición distinta no equivale a incumplimiento.");criterionNote.className="small";
 const criterionHost=make("div"),criterionControls=[];
 for(let i=0;i<3;i++){
  const line=make("div");line.className="criteria";
  const metric=select([["","Sin requisito"]]),definition=select([["","Seleccionar definición"]]),direction=select([["min","Al menos (≥)"],["max","Como máximo (≤)"]]);
  const threshold=make("input");threshold.type="number";threshold.min="0";threshold.step="any";threshold.placeholder="Valor /90";
  line.append(field("Indicador "+(i+1),metric),field("Definición y fuente",definition),field("Condición",direction),field("Umbral",threshold));criterionHost.append(line);
  criterionControls.push({metric,definition,direction,threshold});
 }
 const buttons=make("div");buttons.className="actions";
 const apply=make("button","Buscar candidatos"),clear=make("button","Limpiar filtros");clear.className="navbtn";buttons.append(apply,clear);
 const status=make("div","Carga la temporada para empezar.");status.className="status";status.setAttribute("role","status");
 const tabs=make("div");tabs.className="resultsbar";
 const selected=make("div");selected.className="shortlist";
 const use=make("button","Llevar selección al comparador"),remove=make("button","Vaciar selección");remove.className="navbtn";
 const shortlistActions=make("div");shortlistActions.className="actions";shortlistActions.append(use,remove);
 const tableHost=make("div");tableHost.className="table-wrap";
 const nav=make("div");nav.className="actions";
 const prev=make("button","Anterior"),next=make("button","Siguiente"),pageLabel=make("span");prev.className=next.className="navbtn";nav.append(prev,pageLabel,next);
 root.append(style,make("h3","Buscador de candidatos · FA360"),intro,roleText,top,criterionTitle,criterionNote,criterionHost,buttons,status,tabs,selected,shortlistActions,tableHost,nav);container.append(root);
 function refreshDefinitions(c){
  const key=c.metric.value,groups=key?metricDefinitions(players,key):[];
  setOptions(c.definition,[["",groups.length?"Elegir definición":"Sin observaciones disponibles"],...groups.map(g=>[g.key,g.label+" ("+g.records+" jugadores)"])]);
  c.definition.disabled=!key||!groups.length;c.direction.disabled=!key;c.threshold.disabled=!key;
  if(!key)c.threshold.value="";
 }
 function dirty(){search=null;tableHost.replaceChildren();tabs.replaceChildren();nav.hidden=true;status.textContent="Filtros modificados. Pulsa Buscar candidatos.";}
 function refreshRole(id){
  roleId=id;const p=getRoleProfile(roleId);
  roleText.textContent="Perfil de búsqueda: "+p.position+" · "+p.label+". "+p.reading+" Las posiciones no están acreditadas en este almacén.";
  for(const c of criterionControls){setOptions(c.metric,[["","Sin requisito"],...[...p.base,...p.advanced].map(k=>[k,metricName(k)])]);c.threshold.value="";c.direction.value="min";refreshDefinitions(c)}
  dirty();
 }
 function drawSelection(){
  const items=players.filter(p=>chosen.has(candidateKey(p)));
  selected.textContent="Preselección ("+items.length+"/5): "+(items.length?items.map(p=>p.name||p.id).join(" · "):"sin jugadores");
  use.disabled=items.length<2||items.length>5;remove.disabled=!items.length;
 }
 function toggle(key,checked){
  if(checked){if(chosen.size>=5)return;chosen.add(key)}else chosen.delete(key);
  drawSelection();drawTable();
 }
 function drawTable(){
  tableHost.replaceChildren();nav.hidden=!search;if(!search)return;
  tabs.replaceChildren();
  for(const k of ["included","pending","excluded"]){
   const b=make("button",stateLabels[k]+" ("+search.counts[k]+")");b.setAttribute("aria-pressed",String(k===tab));b.onclick=()=>{tab=k;page=0;drawTable()};tabs.append(b);
  }
  const rows=search.found.filter(r=>r.status===tab),count=Math.max(1,Math.ceil(rows.length/PAGE_SIZE));
  page=Math.min(page,count-1);pageLabel.textContent="Página "+(page+1)+" / "+count+" · "+rows.length+" candidatos";prev.disabled=page===0;next.disabled=page>=count-1;
  if(!rows.length){tableHost.append(make("p","No hay jugadores en esta categoría para los filtros seleccionados."));return}
  const keys=search.profile.base,table=make("table"),head=make("thead"),tr=make("tr");
  for(const x of ["Jugador / club","Minutos","Fuente",...keys.map(k=>metricName(k)+" /90"),"Estado de los filtros","Preselección"])tr.append(make("th",x));
  head.append(tr);table.append(head);const body=make("tbody");
  for(const row of rows.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)){
   const p=row.player,r=make("tr"),identity=make("td"),name=make("strong",p.name||p.id),team=make("div",(p.teams||[]).map(t=>t.name).join(" / ")||"Club N/D");team.className="sub";identity.append(name,team);if(onOpen){const b=make("button","Ficha integral");b.style.cssText="display:block;font-size:12px;margin-top:6px;min-height:34px";b.onclick=()=>onOpen(p.id);identity.append(b)}r.append(identity,make("td",fmt(p.minutes)),make("td",p.source));
   for(const k of keys){
    const value=row.indicators[k],td=make("td",fmt(value.value));td.title=value.reason||String(p.metricDefinitions?.[k]?.[0]||"Definición original");r.append(td);
   }
   const verdict=make("td"),badge=make("div",stateLabels[row.status]);badge.className="state "+row.status;verdict.append(badge);
   if(row.checks.length){
    for(const c of row.checks){const text=(c.metric==="minutes"?"Minutos":metricName(c.metric))+": "+fmt(c.value)+" · "+(c.state==="pass"?"cumple":c.state==="fail"?"no cumple":c.reason||"pendiente");const d=make("div",text);d.className="sub";verdict.append(d)}
   }else{const d=make("div","Sin umbrales estadísticos. No acredita el rol.");d.className="sub";verdict.append(d)}
   r.append(verdict);
   const cell=make("td"),check=make("input");check.type="checkbox";check.className="check";check.checked=chosen.has(row.key);check.disabled=!check.checked&&chosen.size>=5;
   check.setAttribute("aria-label","Preseleccionar "+(p.name||p.id));check.onchange=()=>toggle(row.key,check.checked);cell.append(check);r.append(cell);body.append(r);
  }
  table.append(body);tableHost.append(table);
 }
 function run(){
  try{
   if(minutes.value.trim()==="")throw Error("Indica un mínimo de minutos, o 0 para no filtrar.");
   const criteria=criterionControls.filter(c=>c.metric.value).map(c=>{
    if(!c.definition.value||c.threshold.value.trim()==="")throw Error("Completa la definición y el umbral de cada indicador seleccionado.");
    return {metric:c.metric.value,group:c.definition.value,direction:c.direction.value,threshold:Number(c.threshold.value)};
   });
   search=searchCandidates(players,{roleId,query:query.value,clubId:club.value,minimumMinutes:Number(minutes.value),criteria});
   tab=search.counts.included?"included":search.counts.pending?"pending":"excluded";page=0;
   status.textContent=search.found.length+" candidatos en la muestra · "+search.criteriaCount+" requisitos aplicados · orden alfabético, sin ranking ni rol confirmado.";drawTable();
  }catch(e){dirty();status.textContent="No se ha aplicado la búsqueda: "+String(e.message||e)}
 }
 apply.onclick=run;
 clear.onclick=()=>{query.value="";club.value="";minutes.value="0";refreshRole(roleId);run()};
 remove.onclick=()=>{chosen.clear();drawSelection();drawTable()};
 use.onclick=()=>{const ids=players.filter(p=>chosen.has(candidateKey(p))).map(p=>p.id);if(ids.length>=2&&ids.length<=5)onUse?.(ids)};
 prev.onclick=()=>{page--;drawTable()};next.onclick=()=>{page++;drawTable()};
 query.oninput=dirty;club.onchange=dirty;minutes.oninput=dirty;
 for(const c of criterionControls){c.metric.onchange=()=>{refreshDefinitions(c);dirty()};c.definition.onchange=dirty;c.direction.onchange=dirty;c.threshold.oninput=dirty}
 refreshRole(roleId);drawSelection();
 return {setRole(id){refreshRole(id);run()},setData(nextPlayers,id){players=nextPlayers;chosen.clear();query.value="";minutes.value="0";setOptions(club,[["","Todos los clubes"],...[...new Map(players.flatMap(p=>(p.teams||[]).map(t=>[t.id,t.name]))).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es"))]);refreshRole(id);drawSelection();run()}};
}
