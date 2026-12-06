import {METRICS} from "./player-season-engine.js";
import {STAGES,playerKey,filterTracked,updateTracking,metricSeries} from "./player-watchlist-engine.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):String(v);
const today=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,"0"),String(d.getDate()).padStart(2,"0")].join("-")};
const stageLabel=s=>STAGES.find(x=>x[0]===s)?.[1]||s;
const select=items=>{const el=make("select");for(const [v,t] of items)el.add(new Option(t,v));return el};
const field=(label,control)=>{const e=make("label",label);e.append(control);return e};
const link=(url,label)=>{const a=make("a",label);a.href=url;return a};
const styles=".fa-watch{color:inherit}.fa-watch [hidden]{display:none!important}.fa-watch .w-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.fa-watch .w-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.fa-watch .w-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:9px;margin:12px 0}.fa-watch .w-entry{background:#fff;border:1px solid #dce5ef;border-left:4px solid #ffbc00;border-radius:10px;padding:12px;min-width:0;overflow-wrap:anywhere}.fa-watch .w-entry strong{display:block}.fa-watch .w-entry p{margin:4px 0}.fa-watch .w-entry button{margin-top:7px}.fa-watch label{display:block;font-size:13px;font-weight:650}.fa-watch input:not([type=checkbox]),.fa-watch select,.fa-watch textarea{display:block;width:100%;margin-top:4px;padding:9px;font:inherit;border:1px solid #aebacc;border-radius:8px;background:#fff;color:#061747;box-sizing:border-box}.fa-watch textarea{min-height:84px;resize:vertical}.fa-watch .w-muted{color:#53677b;font-size:12px}.fa-watch .w-count{font-size:25px;font-weight:800;display:block}.fa-watch .w-note{border-top:1px solid #e0e7ef;padding:10px 0;white-space:pre-wrap;overflow-wrap:anywhere}.fa-watch .w-bartrack{height:12px;background:#e8eef5;flex:1;border-radius:4px;overflow:hidden}.fa-watch .w-bar{height:100%;background:#124b59}.fa-watch .w-status{font-size:13px;margin:10px 0;min-height:20px;overflow-wrap:anywhere}.fa-watch .w-table{overflow:auto}.fa-watch table{border-collapse:collapse;min-width:580px;width:100%;font-size:12px}.fa-watch td,.fa-watch th{padding:9px;text-align:left;border-bottom:1px solid #dce5ef;white-space:normal}.fa-watch th{background:#061747;color:#fff}.fa-watch button:disabled{opacity:.5}.fa-watch .w-selected{border-color:#124b59;background:#f6fafb}";
export function renderWatchlist(container,{store}){
 let data=null,key=null,baseline="",pending=false,disposed=false;
 const root=make("section");root.className="fa-watch";const style=make("style");style.textContent=styles;
 const hero=make("div");hero.className="hero";hero.append(make("h2","Seguimiento de futbolistas"),make("p","Listas de interés, observaciones privadas y lecturas de rendimiento. Identidad por ID original de PitchAPI; no se unen proveedores por nombre."),link("#5/5","Abrir buscador y comparador"),document.createTextNode(" · "),link("#4/2/notes","Notas de seguimiento anteriores"));
 const p=make("section");p.className="panel";const stats=make("div");stats.className="w-grid";const filters=make("div");filters.className="w-grid";
 const query=make("input");query.type="search";query.placeholder="Nombre, ID o club observado";
 const stageFilter=select([["","Todos"],...STAGES]),dueFilter=select([["all","Todas las revisiones"],["due","Revisión pendiente o vencida"]]);
 filters.append(field("Buscar",query),field("Estado",stageFilter),field("Fecha de revisión",dueFilter));
 const list=make("div");list.className="w-list";const status=make("div");status.className="w-status";status.setAttribute("role","status");
 p.append(stats,filters,status,list);
 const detail=make("section");detail.className="panel";detail.hidden=true;
 const title=make("h2"),identity=make("p");identity.className="w-muted";
 const stage=select(STAGES),review=make("input");review.type="date";
 const observed=make("input");observed.type="date";
 const area=(limit)=>{const a=make("textarea");a.maxLength=limit;return a};
 const facts=area(1800),interpretation=area(1800),recommendation=area(1800),evidence=area(600);
 const form=make("div");form.className="w-grid";form.append(field("Estado de seguimiento",stage),field("Próxima revisión (opcional)",review),field("Fecha de observación",observed));
 const guide=make("p","Diferencia lo observado de su interpretación. Las notas son aportaciones del analista, no estadísticas automáticas verificadas.");guide.className="w-muted";
 const fields=make("div");fields.append(field("Hechos observados",facts),field("Interpretación táctica",interpretation),field("Recomendación / siguiente paso",recommendation),field("Partido, minuto o fuente de evidencia (opcional)",evidence));
 const save=make("button","Guardar seguimiento en la nube"),discard=make("button","Descartar borrador"),feedback=make("div");feedback.className="w-status";feedback.setAttribute("role","status");
 const buttons=make("div");buttons.className="w-actions";buttons.append(save,discard);
 const notes=make("div"),history=make("div"),graph=make("div");
 const metric=select(METRICS.map(x=>[x.key,x.label]));metric.value="passes";
 const limits=make("p","Las lecturas son instantáneas de la muestra acumulada disponible, no periodos de rendimiento equivalentes. Las diferencias pueden deberse a nuevos partidos o cobertura. No se calcula una mejora porcentual ni un ranking. Las observaciones y las lecturas se guardan por separado.");limits.className="w-muted";
 detail.append(title,identity,form,guide,fields,buttons,feedback,make("h3","Observaciones registradas"),notes,make("h3","Lecturas estadísticas guardadas"),limits,history,field("Indicador visual /90",metric),graph);
 root.append(style,hero,p,detail);container.append(root);
 const entry=()=>data?.entries.find(e=>playerKey(e)===key);
 const formValue=()=>JSON.stringify([stage.value,review.value,observed.value,facts.value,interpretation.value,recommendation.value,evidence.value]);
 const isDirty=()=>!!key&&formValue()!==baseline;
 function controls(locked){for(const x of [stage,review,observed,facts,interpretation,recommendation,evidence,save,discard])x.disabled=locked}
 function drawGraph(){
  graph.replaceChildren();const e=entry();if(!e)return;
  const groups=metricSeries(e,metric.value);
  if(!groups.length){graph.append(make("p","N/D · Sin lecturas con este indicador y definición acreditados."));return}
  for(const g of groups){
   graph.append(make("h4",g.season+" · "+g.team));
   const max=Math.max(1e-9,...g.points.map(x=>x.value));
   for(const pt of g.points){
    const row=make("div");row.className="w-actions";const label=make("span",pt.date.slice(0,10));label.style.cssText="font-size:12px;width:90px";
    const track=make("div");track.className="w-bartrack";const bar=make("div");bar.className="w-bar";bar.style.width=100*pt.value/max+"%";track.append(bar);
    const val=make("strong",fmt(pt.value));val.style.cssText="font-size:13px;min-width:45px";
    row.append(label,track,val);graph.append(row);const meta=make("p",fmt(pt.minutes)+" min observados · "+pt.records+" registros");meta.className="w-muted";graph.append(meta)
   }
   const def=make("p","Definición: "+g.definition+" · escala propia del grupo.");def.className="w-muted";graph.append(def);
  }
 }
 function drawEvidence(e){
  notes.replaceChildren();history.replaceChildren();
  if(!e.notes.length)notes.append(make("p","Sin observaciones guardadas."));
  for(const n of [...e.notes].reverse()){
   const card=make("div");card.className="w-note";card.append(make("strong",n.observedOn));
   for(const [label,k] of [["Hechos","facts"],["Interpretación","interpretation"],["Recomendación","recommendation"],["Evidencia","evidence"]])if(n[k])card.append(make("p",label+": "+n[k]));
   notes.append(card);
  }
  if(!e.snapshots.length)history.append(make("p","Sin lecturas. Desde la ficha privada, pulsa Guardar lectura en seguimiento."));
  else{
   const wrap=make("div");wrap.className="w-table";const t=make("table"),h=make("thead"),tr=make("tr");
   ["Fecha de consulta","Temporada","Club observado","Registros","Minutos","Goles /90","Pases /90","Recup. /90"].forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
   for(const s of e.snapshots){const r=make("tr");[s.asOf.slice(0,10),s.season,s.team,s.records,s.minutes,s.metrics.goals?.per90,s.metrics.passes?.per90,s.metrics.recoveries?.per90].forEach(x=>r.append(make("td",fmt(x))));b.append(r)}t.append(b);wrap.append(t);history.append(wrap)
  }
  drawGraph();
 }
 function populate(e){
  if(!e){key=null;detail.hidden=true;return}
  key=playerKey(e);title.textContent=e.name;identity.textContent=e.source+" · "+e.id+" · última muestra: "+e.season+" · "+e.team+" · consultada "+e.asOf.slice(0,10);
  stage.value=e.stage;review.value=e.reviewOn||"";observed.value=today();facts.value=interpretation.value=recommendation.value=evidence.value="";baseline=formValue();
  feedback.textContent="";detail.hidden=false;drawEvidence(e);
 }
 function drawList(){
  if(!data)return;
  stats.replaceChildren();const values=[["En seguimiento",data.entries.filter(e=>e.stage!=="archived").length],["Prioritarios",data.entries.filter(e=>e.stage==="priority").length],["Preselección",data.entries.filter(e=>e.stage==="shortlist").length],["Revisiones pendientes",data.entries.filter(e=>e.stage!=="archived"&&e.reviewOn&&e.reviewOn<=today()).length]];
  for(const [label,n] of values){const c=make("div");c.className="w-entry";const count=make("span",n);count.className="w-count";c.append(count,make("span",label));stats.append(c)}
  const rows=filterTracked(data,{query:query.value,stage:stageFilter.value,due:dueFilter.value==="due",today:today()});
  list.replaceChildren();status.textContent=rows.length+" / "+data.entries.length+" jugadores guardados en la lista privada.";
  if(!rows.length)list.append(make("p","No hay jugadores con estos filtros. Añade un candidato desde su ficha integral."));
  for(const e of rows){const c=make("article");c.className="w-entry"+(playerKey(e)===key?" w-selected":"");c.append(make("strong",e.name),make("p",stageLabel(e.stage)+" · "+e.team),make("p","Última muestra "+e.season+" · "+e.notes.length+" observaciones · "+e.snapshots.length+" lecturas"),make("p","Próxima revisión: "+(e.reviewOn||"sin fecha")));const btn=make("button","Abrir seguimiento");btn.disabled=pending;btn.onclick=()=>{if(pending)return;if(playerKey(e)!==key&&isDirty()&&!window.confirm("¿Descartar los cambios sin guardar?"))return;if(playerKey(e)!==key){populate(e);drawList();detail.scrollIntoView({block:"start",behavior:"smooth"})}};c.append(btn);list.append(c)}
 }
 save.onclick=async()=>{
  if(pending||!entry()||disposed)return;
  const noteText=[facts.value,interpretation.value,recommendation.value].some(v=>v.trim());
  if(!noteText&&evidence.value.trim()){feedback.textContent="Añade un hecho, interpretación o recomendación para guardar la evidencia.";return}
  const change={stage:stage.value,reviewOn:review.value||null,note:noteText?{observedOn:observed.value,facts:facts.value,interpretation:interpretation.value,recommendation:recommendation.value,evidence:evidence.value}:null};
  pending=true;controls(true);drawList();feedback.textContent="Guardando…";
  try{const next=await store.change(old=>updateTracking(old,key,change,new Date().toISOString()));if(disposed)return;data=next;populate(entry());feedback.textContent="Guardado en Supabase."}
  catch(e){if(!disposed)feedback.textContent="No guardado: "+String(e.message||e)+". Se conserva el borrador en esta vista."}
  finally{pending=false;if(!disposed){controls(false);drawList()}}
 };
 discard.onclick=()=>{if(!pending&&entry())populate(entry())};metric.onchange=drawGraph;query.oninput=drawList;stageFilter.onchange=drawList;dueFilter.onchange=drawList;
 try{data=store.read();drawList()}catch(e){status.textContent="No se puede cargar el seguimiento: "+String(e.message||e)}
 return {isDirty,dispose(){disposed=true;root.remove();data=null;key=null}};
}
