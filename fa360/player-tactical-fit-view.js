import {METRICS} from "./player-season-engine.js";
import {getRoleProfile} from "./player-role-profiles.js";
import {metricDefinitions} from "./candidate-search-engine.js";
import {PHASES,STATES,PRIORITIES,evaluateTacticalFit,buildFitReport} from "./player-tactical-fit-engine.js";
import {openPlayerReport} from "./player-report-view.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const select=items=>{const el=make("select");for(const [v,t] of items)el.add(new Option(t,v));return el};
const field=(label,control)=>{const e=make("label",label);e.append(control);return e};
const input=(placeholder,max)=>{const x=make("input");x.type="text";x.placeholder=placeholder;x.maxLength=max;return x};
const area=(placeholder,max)=>{const x=make("textarea");x.placeholder=placeholder;x.maxLength=max;return x};
const fmt=v=>typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):"N/D";
const phaseLabel=k=>PHASES.find(x=>x[0]===k)?.[1]||k;
const label=k=>METRICS.find(m=>m.key===k)?.label||k;
const priority=()=>select(Object.entries(PRIORITIES));
const css=".fa-fit{margin-top:18px}.fa-fit input,.fa-fit textarea{display:block;width:100%;border:1px solid #aebacc;border-radius:7px;padding:9px;color:#061747;background:white;font:inherit;box-sizing:border-box;min-height:44px}.fa-fit textarea{min-height:65px;resize:vertical}.fa-fit details{margin:12px 0;border:1px solid #d6e0ea;border-radius:8px;padding:12px}.fa-fit summary{font-weight:750;cursor:pointer}.fa-fit .fit-row{border:1px solid #dce5ef;border-radius:8px;padding:10px;margin:10px 0}.fa-fit .fit-review{background:#f4f7fb;padding:8px;border-radius:6px;min-width:0}.fa-fit .fit-matrix td{white-space:normal!important;text-align:left!important;vertical-align:top;min-width:140px}.fa-fit .fit-matrix td:first-child{min-width:210px}.fa-fit .fit-matrix strong{display:block}.fa-fit .fit-pass{background:#edf7ef;color:#185b38}.fa-fit .fit-fail{background:#fff0eb;color:#913b35}.fa-fit .fit-pending{background:#fff6e2;color:#76531d}.fa-fit .fit-status{white-space:pre-wrap;overflow-wrap:anywhere}.fa-fit .fit-actions{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0}.fa-fit .fit-card{padding:10px;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;overflow-wrap:anywhere}.fa-fit [hidden]{display:none!important}";
export function renderTacticalFit(host,{profiles,roleId}){
 const profile=getRoleProfile(roleId),keys=[...new Set([...profile.base,...profile.advanced])];
 const root=make("section");root.className="panel fa-fit";const style=make("style");style.textContent=css;
 const target=input("Equipo o proyecto de destino",100),system=input("Ej.: 1-4-3-3",60),func=input("Función concreta requerida por el entrenador",180);
 const intro=make("p","Define tu modelo de juego y comprueba la evidencia de los candidatos seleccionados. No se asigna automáticamente un sistema ni un estilo al club destino. Perfil de búsqueda: "+profile.position+" · "+profile.label+". El borrador es temporal: exporta el informe antes de cambiar la selección.");intro.className="small";
 const top=make("div");top.className="choices";top.append(field("Equipo destino",target),field("Sistema",system),field("Función requerida",func));
 const phases=make("details");phases.open=true;phases.append(make("summary","1. Exigencias tácticas por fase y revisión de evidencia"));
 const guide=make("p","Escribe solo las exigencias que necesitas. La valoración favorable, contraria o mixta exige una referencia de evidencia introducida por ti (partido, minuto, vídeo o informe). No es una comprobación automática del vídeo.");guide.className="small";phases.append(guide);
 const rows=[];
 const metrics=make("details");metrics.append(make("summary","2. Requisitos estadísticos opcionales /90"));
 metrics.append(make("p","Elige definición, umbral y prioridad. El dato de volumen no demuestra por sí solo el comportamiento de la fase. No hay umbrales automáticos."));
 const criterionHost=make("div"),add=make("button","Añadir requisito estadístico"),criterionRows=[];metrics.append(criterionHost,add);
 const buttons=make("div");buttons.className="fit-actions";const evaluate=make("button","Evaluar requisitos definidos"),print=make("button","Preparar informe de encaje PDF");print.disabled=true;buttons.append(evaluate,print);
 const status=make("p","Completa el modelo y al menos un requisito.");status.className="fit-status";status.setAttribute("role","status");const result=make("div");
 root.append(style,make("h3","Encaje en el modelo de juego"),intro,top,phases,metrics,buttons,status,result);host.append(root);
 let current=null,disposed=false;
 function dirty(){current=null;print.disabled=true;result.replaceChildren();status.textContent="Requisitos o evidencias modificados. Pulsa Evaluar requisitos definidos."}
 for(const x of [target,system,func])x.oninput=dirty;
 for(const [key,title,placeholder] of PHASES){
  const block=make("div");block.className="fit-row";
  const controls=make("div");controls.className="choices";const requirement=area(placeholder,240),prio=priority();controls.append(field("Exigencia (opcional)",requirement),field("Prioridad",prio));
  const evidenceHost=make("div");evidenceHost.className="choices";evidenceHost.hidden=true;
  const reviews=profiles.map(p=>{
   const box=make("div");box.className="fit-review";const state=select([["unreviewed","Sin verificar"],["supports","Observado favorable"],["contradicts","Observado contrario"],["mixed","No concluyente"]]),evidence=area("Partido, minuto o referencia de evidencia",300);
   box.append(make("strong",p.name),field("Valoración declarada",state),field("Evidencia",evidence));evidenceHost.append(box);state.onchange=evidence.oninput=dirty;return {id:p.id,state,evidence};
  });
  let prior="";
  requirement.oninput=()=>{const next=requirement.value.trim();if(next!==prior){for(const r of reviews){r.state.value="unreviewed";r.evidence.value=""}prior=next}evidenceHost.hidden=!next;dirty()};prio.onchange=dirty;
  block.append(make("strong",title),controls,evidenceHost);phases.append(block);rows.push({key,requirement,prio,reviews});
 }
 function addCriterion(){
  if(criterionRows.length>=6)return;
  const block=make("div");block.className="fit-row";const controls=make("div");controls.className="choices";
  const phase=select(PHASES.map(([k,t])=>[k,t])),metric=select([["","Seleccionar indicador"],...keys.map(k=>[k,label(k)])]),definition=select([["","Seleccionar definición"]]),direction=select([["min","Al menos (≥)"],["max","Como máximo (≤)"]]),threshold=make("input"),prio=priority();
  threshold.type="number";threshold.min="0";threshold.step="any";threshold.placeholder="Valor /90";
  const remove=make("button","Eliminar requisito");
  controls.append(field("Fase de referencia",phase),field("Indicador",metric),field("Definición y fuente",definition),field("Condición",direction),field("Umbral /90",threshold),field("Prioridad",prio));block.append(controls,remove);criterionHost.append(block);
  const c={block,phase,metric,definition,direction,threshold,prio};criterionRows.push(c);
  function refresh(){definition.replaceChildren(new Option("Seleccionar definición",""));for(const g of metricDefinitions(profiles,metric.value))definition.add(new Option(g.label+" · "+g.records+" jugadores",g.key));definition.disabled=!metric.value||definition.options.length<2;dirty()}
  metric.onchange=refresh;for(const x of [phase,definition,direction,prio])x.onchange=dirty;threshold.oninput=dirty;
  remove.onclick=()=>{criterionRows.splice(criterionRows.indexOf(c),1);block.remove();add.disabled=criterionRows.length>=6;dirty()};
  add.disabled=criterionRows.length>=6;refresh();
 }
 add.onclick=addCriterion;
 function read(){
  const demands=rows.filter(r=>r.requirement.value.trim()).map(r=>({phase:r.key,priority:r.prio.value,requirement:r.requirement.value.trim()})),criteria=criterionRows.map(r=>({phase:r.phase.value,metric:r.metric.value,priority:r.prio.value,direction:r.direction.value,threshold:r.threshold.value.trim()===""?NaN:Number(r.threshold.value),group:r.definition.value}));
  const reviews=rows.filter(r=>r.requirement.value.trim()).flatMap(r=>r.reviews.map(x=>({phase:r.key,playerId:x.id,requirement:r.requirement.value.trim(),state:x.state.value,evidence:x.evidence.value.trim()})));
  return {model:{target:target.value,system:system.value,function:func.value,demands,criteria},roleId,reviews};
 }
 function draw(e){
  result.replaceChildren();const cards=make("div");cards.className="choices";
  for(const p of e.candidates){const c=make("div");c.className="fit-card";c.append(make("h3",p.name),make("p",p.clubs+" · "+p.minutes+" min observados"),make("strong",p.verdictLabel),make("p",p.essential+" esenciales · "+p.adverse+" contrarios · "+p.pending+" pendientes"+(p.shortSample?" · muestra corta":"")));cards.append(c)}result.append(cards);
  const matrix=make("div");matrix.className="table-wrap fit-matrix";const t=make("table"),h=make("thead"),tr=make("tr");["Fase / requisito",...e.candidates.map(p=>p.name)].forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
  for(let i=0;i<e.candidates[0].checks.length;i++){
   const ref=e.candidates[0].checks[i],r=make("tr"),head=make("td");head.append(make("strong",phaseLabel(ref.phase)+" · "+PRIORITIES[ref.priority]),make("div",ref.label));r.append(head);
   for(const p of e.candidates){
    const q=p.checks[i],cell=make("td");cell.className=["pass","supports"].includes(q.state)?"fit-pass":["fail","contradicts"].includes(q.state)?"fit-fail":"fit-pending";cell.append(make("strong",STATES[q.state]));
    if(q.kind==="metric")cell.append(make("div",fmt(q.value)+" /90 · filas "+(q.reported??"N/D")+"/"+(q.records??"N/D")),make("div",q.reason||q.definition||""));
    else cell.append(make("div",q.evidence||"Sin referencia aportada"));r.append(cell)
   }b.append(r);
  }t.append(b);matrix.append(t);result.append(matrix,make("p","La matriz representa los requisitos explícitos, no una nota de encaje. El verde no acredita adecuación global; el amarillo indica evidencia pendiente o mixta y el rojo un resultado contrario observado."));
 }
 evaluate.onclick=()=>{if(disposed)return;dirty();try{current=evaluateTacticalFit(profiles,read());draw(current);print.disabled=false;status.textContent="Comprobación de requisitos preparada. Verifica los datos y las referencias antes de compartir."}catch(e){status.textContent=String(e.message||e)}};
 print.onclick=()=>{if(disposed||!current)return;try{openPlayerReport(buildFitReport(current));status.textContent="Vista previa del informe de encaje preparada."}catch(e){status.textContent="Informe no disponible: "+String(e.message||e)}};
 return ()=>{disposed=true;current=null;root.remove()};
}
