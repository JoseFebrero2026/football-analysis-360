// FA360 · Encaje táctico basado en requisitos explícitos del entrenador.
// La cobertura no se convierte en rendimiento ni se presume la función real.
import {METRICS} from "./player-season-engine.js";
import {getRoleProfile} from "./player-role-profiles.js";
import {metricGroup} from "./candidate-search-engine.js";
import {MIN_MINUTES,POLICY_VERSION} from "./player-comparison-policy.js";
export const PHASES=Object.freeze([
 ["build","Fase ofensiva · inicio","Ej.: ofrecer una línea de pase libre en salida"],
 ["progress","Fase ofensiva · desarrollo","Ej.: progresar y superar líneas bajo presión"],
 ["finish","Fase ofensiva · finalización","Ej.: ocupar la zona de remate o asistir"],
 ["loss","Transición ataque-defensa","Ej.: reaccionar tras pérdida y proteger el carril interior"],
 ["defence","Fase defensiva","Ej.: ajustar altura, coberturas y cierres"],
 ["gain","Transición defensa-ataque","Ej.: ofrecer una salida segura o atacar espacio"],
 ["setFor","ABP a favor","Ej.: función asignada en córner ofensivo"],
 ["setAgainst","ABP en contra","Ej.: defender una zona o marca específica"]
].map(x=>Object.freeze(x)));
export const STATES=Object.freeze({pass:"Cumple umbral observado",fail:"No cumple umbral observado",unknown:"N/D · pendiente",supports:"Evidencia favorable del analista",contradicts:"Evidencia contraria del analista",mixed:"Evidencia no concluyente del analista",unreviewed:"Sin verificación"});
export const PRIORITIES=Object.freeze({essential:"Esencial",desirable:"Deseable"});
const text=v=>typeof v==="string"&&v.trim().length>0;
const bounded=(v,n)=>text(v)&&v.trim().length<=n;
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const id=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{1,120}$/.test(v);
const iso=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const priority=v=>Object.hasOwn(PRIORITIES,v);
const phase=v=>PHASES.some(x=>x[0]===v);
const phaseLabel=v=>PHASES.find(x=>x[0]===v)?.[1]||v;
const metricLabel=v=>METRICS.find(x=>x.key===v)?.label||v;
const fmt=v=>v==null?"N/D":v.toLocaleString("es-ES",{maximumFractionDigits:2});
const verdictLabels=Object.freeze({noEssential:"Sin requisitos esenciales definidos",contrary:"Requisito esencial con evidencia contraria",pending:"Requisitos esenciales pendientes",supported:"Evidencia favorable en los requisitos esenciales definidos; no certifica el encaje"});
export function fitContext(players){
 if(!Array.isArray(players)||players.length<2||players.length>5||new Set(players.map(p=>p?.id)).size!==players.length)throw Error("Selecciona de dos a cinco jugadores distintos.");
 for(const p of players){
  if(!id(p?.id)||!text(p.name)||p.source!=="PitchAPI"||p.competition!=="IND_1_super-league"||!["2025/2026","2026/2027"].includes(p.season)||p.scope!=="stored-match-sample"||!iso(p.asOf)||!text(p.minutesDefinition)||!finite(p.minutes)||p.minutes<=0||!Number.isSafeInteger(p.appearances)||p.appearances<1||!Array.isArray(p.teams)||!p.teams.length||!p.teams.every(t=>text(t.id)&&text(t.name)))throw Error("Identidad o muestra de candidato no acreditada.");
 }
 const p=players[0];
 if(players.some(x=>x.season!==p.season||x.asOf!==p.asOf||x.minutesDefinition!==p.minutesDefinition))throw Error("Los candidatos deben pertenecer a la misma sesión, temporada y convención de minutos.");
 return {source:p.source,competition:p.competition,season:p.season,asOf:p.asOf,scope:p.scope};
}
// A saved group can be absent in a new sample. Preserve it exactly; never infer equivalence.
export function validFitGroup(group){
 try{
  if(typeof group!=="string"||group.length>1600)return false;
  const outer=JSON.parse(group);
  if(!Array.isArray(outer)||outer.length!==2||outer[1]!=="PitchAPI:observed-match-minutes:v1"||JSON.stringify(outer)!==group)return false;
  const inner=JSON.parse(outer[0]);
  return Array.isArray(inner)&&inner.length===2&&inner[0]==="PitchAPI"&&bounded(inner[1],500)&&JSON.stringify(inner)===outer[0];
 }catch{return false}
}
export function normalizeFitTemplate(raw,roleId){
 const profile=getRoleProfile(roleId),allowed=new Set([...profile.base,...profile.advanced]);
 if(!raw||!bounded(raw.target,100)||!bounded(raw.system,60)||!bounded(raw.function,180)||!Array.isArray(raw.demands)||!Array.isArray(raw.criteria)||raw.demands.length>PHASES.length||raw.criteria.length>6||!raw.demands.length&&!raw.criteria.length)throw Error("Define equipo destino, sistema, función y al menos un requisito.");
 const seen=new Set(),demands=[];
 for(const d of raw.demands){
  if(!d||!phase(d.phase)||seen.has(d.phase)||!priority(d.priority)||!bounded(d.requirement,240))throw Error("Exigencia táctica de fase no válida o duplicada.");
  seen.add(d.phase);demands.push({phase:d.phase,priority:d.priority,requirement:d.requirement.trim()});
 }
 const keys=new Set(),criteria=[];
 for(const c of raw.criteria){
  const key=JSON.stringify([c?.phase,c?.metric]);
  if(!c||!phase(c.phase)||keys.has(key)||!priority(c.priority)||!allowed.has(c.metric)||!["min","max"].includes(c.direction)||!finite(c.threshold)||!validFitGroup(c.group))throw Error("Umbral no válido, repetido en la fase o con definición no reconocida.");
  keys.add(key);criteria.push({phase:c.phase,metric:c.metric,priority:c.priority,direction:c.direction,threshold:c.threshold,group:c.group});
 }
 return {target:raw.target.trim(),system:raw.system.trim(),function:raw.function.trim(),roleId:profile.id,demands,criteria};
}
export function normalizeFitModel(raw,players,roleId){
 const context=fitContext(players);
 return {...normalizeFitTemplate(raw,roleId),context};
}
function normalizedReviews(reviews,model,players){
 if(!Array.isArray(reviews)||reviews.length>PHASES.length*players.length)throw Error("Observaciones no válidas.");
 const demandMap=new Map(model.demands.map(d=>[d.phase,d])),ids=new Set(players.map(p=>p.id)),seen=new Set(),out=new Map();
 for(const r of reviews){
  const d=demandMap.get(r?.phase),key=JSON.stringify([r?.phase,r?.playerId]);
  if(!d||!ids.has(r.playerId)||seen.has(key)||r.requirement!==d.requirement||!["supports","contradicts","mixed","unreviewed"].includes(r.state)||typeof r.evidence!=="string"||r.evidence.length>300||r.state!=="unreviewed"&&!bounded(r.evidence,300))throw Error("Una observación requiere jugador, exigencia vigente y referencia de evidencia (partido, minuto o fuente).");
  seen.add(key);out.set(key,{state:r.state,evidence:r.evidence.trim()});
 }
 return out;
}
export function evaluateTacticalFit(players,{model:raw,roleId="general",reviews=[]}={}){
 const model=normalizeFitModel(raw,players,roleId),observations=normalizedReviews(reviews,model,players),profile=getRoleProfile(roleId);
 const candidates=players.map(p=>{
  const checks=[
   ...model.criteria.map(c=>{
    const g=metricGroup(p,c.metric),o=g.observation,compatible=g.key===c.group,value=compatible?o.value:null;
    return {kind:"metric",phase:c.phase,priority:c.priority,label:metricLabel(c.metric)+" /90 "+(c.direction==="min"?"≥ ":"≤ ")+fmt(c.threshold),state:value===null?"unknown":(c.direction==="min"?value>=c.threshold:value<=c.threshold)?"pass":"fail",value,reason:value===null?(o.reason||"Definición o convención distinta"):null,definition:compatible?p.metricDefinitions[c.metric][0]:null,reported:o.reported,records:o.records};
   }),
   ...model.demands.map(d=>{
    const r=observations.get(JSON.stringify([d.phase,p.id]))||{state:"unreviewed",evidence:""};
    return {kind:"review",phase:d.phase,priority:d.priority,label:d.requirement,state:r.state,evidence:r.evidence};
   })
  ];
  const essential=checks.filter(c=>c.priority==="essential"),adverse=essential.filter(c=>["fail","contradicts"].includes(c.state)).length,pending=essential.filter(c=>["unknown","mixed","unreviewed"].includes(c.state)).length;
  const verdict=!essential.length?"noEssential":adverse?"contrary":pending?"pending":"supported";
  return {id:p.id,name:p.name,clubs:p.teams.map(t=>t.name).join(" / "),minutes:p.minutes,records:p.appearances,shortSample:p.minutes<MIN_MINUTES,checks,verdict,verdictLabel:verdictLabels[verdict],essential:essential.length,adverse,pending};
 });
 return {schema:"fa360.tactical-fit-v1",model,profile:{position:profile.position,label:profile.label,reading:profile.reading,missing:[...profile.missing]},candidates};
}
const row=(...values)=>values.map(v=>finite(v)||text(v)?v:null);
const table=(title,headers,rows)=>({title,headers,rows});
export function buildFitReport(result,{generatedAt=new Date().toISOString()}={}){
 if(result?.schema!=="fa360.tactical-fit-v1"||!iso(generatedAt)||!iso(result.model?.context?.asOf)||generatedAt<result.model.context.asOf||!Array.isArray(result.candidates)||result.candidates.length<2||result.candidates.length>5)throw Error("Valoración no válida.");
 const m=result.model,p=result.profile,c=result.candidates;
 const tables=[
  table("Modelo de juego solicitado",["Campo","Definición del analista"],[row("Equipo destino",m.target),row("Sistema",m.system),row("Función requerida",m.function),row("Perfil de búsqueda",p.position+" · "+p.label),row("Pauta de lectura",p.reading)]),
  table("Identidad y exposición de los candidatos",["Jugador","ID","Clubes de la muestra","Registros","Minutos","Estado de requisitos esenciales"],c.map(x=>row(x.name,x.id,x.clubs,x.records,x.minutes,x.verdictLabel+(x.shortSample?" · muestra corta":"")))),
  table("Exigencias por fase",["Fase","Prioridad","Exigencia definida"],m.demands.map(d=>row(phaseLabel(d.phase),PRIORITIES[d.priority],d.requirement))),
  table("Umbrales definidos por el analista",["Fase","Prioridad","Indicador /90","Condición","Definición y minutos"],m.criteria.map(x=>row(phaseLabel(x.phase),PRIORITIES[x.priority],metricLabel(x.metric),(x.direction==="min"?"≥ ":"≤ ")+fmt(x.threshold),x.group)))
 ];
 for(const x of c){
  tables.push(table(x.name+" · comprobaciones de requisitos",["Fase / prioridad","Requisito","Resultado observado","Dato / referencia"],x.checks.map(q=>row(phaseLabel(q.phase)+" · "+PRIORITIES[q.priority],q.label,STATES[q.state],q.kind==="metric"?fmt(q.value)+" /90 · filas "+(q.reported??"N/D")+"/"+(q.records??"N/D")+(q.reason?" · "+q.reason:""):q.evidence||"Sin referencia aportada"))));
 }
 return {schema:"fa360.individual-report-v1",kind:"pitch-tactical-fit",visual:false,generatedAt,consultedAt:m.context.asOf,identity:{name:c.map(x=>x.name).join(" / "),id:c.map(x=>x.id).join(" / "),club:m.target,season:m.context.season,position:p.position+" · "+p.label+" (búsqueda)",source:"PitchAPI · Supabase y observación declarada por el analista"},
 scope:"Modelo de juego definido por el analista para "+m.target+" · "+m.system+". Estadísticas de todos los clubes observados de cada candidato en una misma muestra ISL; no acredita el rendimiento futuro ni un rol real.",
 kpis:[row("Candidatos",c.length),row("Exigencias por fase",m.demands.length),row("Umbrales /90",m.criteria.length),row("Requisitos esenciales",m.demands.filter(x=>x.priority==="essential").length+m.criteria.filter(x=>x.priority==="essential").length),row("Muestras < "+MIN_MINUTES+" min",c.filter(x=>x.shortSample).length)],
 tables,temporal:[],limits:["El sistema y las exigencias se introducen expresamente; no se atribuyen automáticamente al equipo real ni al entrenador.","Los umbrales son criterios de búsqueda del analista, no valores universales ni predicciones de éxito. Las métricas se usan únicamente con definición y convención de minutos equivalentes.","Cumplir un umbral de volumen no demuestra comportamiento táctico. Las valoraciones por fase y sus referencias son aportadas por el analista; la plataforma no ha verificado el vídeo.","Los datos ausentes o incompatibles quedan pendientes, no se penalizan. Los requisitos esenciales contrarios se distinguen de los no observados; no existe nota global ni ranking.","La muestra estadística incluye todos los clubes observados; no acredita calendario oficial completo, posición o rol real. "+MIN_MINUTES+" minutos es un umbral provisional de prudencia.","El informe no contiene coordenadas ni vídeos propios. No se exportan notas privadas guardadas, credenciales ni datos de terceros."],
 sources:[{label:"PitchAPI · almacén privado Supabase",url:null,detail:"Consulta estadística "+m.context.asOf+" · política FA360 "+POLICY_VERSION+"."},{label:"Requisitos y observaciones tácticas",url:null,detail:"Aportaciones del analista en esta sesión; evidencia declarada, no verificación automática."}]};
}
