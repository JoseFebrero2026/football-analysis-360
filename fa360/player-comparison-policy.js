// FA360 · Contrato de comparación multifuente v1.0.
// La cobertura no puntúa el rendimiento. No se imputan métricas ni se clasifican futbolistas.
export const POLICY_VERSION="1.0";
export const MIN_MINUTES=450; // Umbral inicial de prudencia, no validado estadísticamente.
export const CORE=Object.freeze(["goals","assists","shots","passes","tackles","interceptions","recoveries"]);
export const ADVANCED=Object.freeze(["xg","xa","chances","keyPasses","progressivePasses","progressiveCarries","touches"]);
// Solo entradas contrastadas documentalmente, versionadas y con fuente.
// Actualmente no existe ninguna equivalencia INTERPROVEEDOR auditada en FA360.
export const APPROVED_EQUIVALENCES=Object.freeze([]);
const finite=n=>typeof n==="number"&&Number.isFinite(n)&&n>=0;
const text=s=>typeof s==="string"&&s.trim().length>0;
const seasonKey=s=>typeof s==="string"?s.replace(/^(\d{4})\/(\d{4})$/,(_,a,b)=>a+"/"+b.slice(-2)):"";
function token(p,key,registry){
 const defs=p.metricDefinitions?.[key];
 if(!Array.isArray(defs)||defs.length!==1||!text(defs[0])||!text(p.source))return null;
 const definition=defs[0];
 const matches=registry.filter(x=>x.key===key&&x.source===p.source&&x.definition===definition&&text(x.canonical)&&text(x.evidence));
 if(matches.length>1)return null;
 return matches.length===1?"canonical:"+matches[0].canonical:JSON.stringify([p.source,definition]);
}
export function observeMetric(p,key,registry=APPROVED_EQUIVALENCES){
 const raw=p.metrics?.[key],reported=p.coverage?.[key],total=p.appearances;
 const definition=token(p,key,registry);
 const exposure=finite(p.minutes)&&p.minutes>0;
 const known=finite(raw)&&Number.isSafeInteger(total)&&total>0&&reported===total;
 // Show only a total which refers to all observed player rows; it is not an official season total.
 const value=known&&definition&&exposure?90*raw/p.minutes:null;
 const reason=!finite(raw)?"Dato ausente":!known?"Cobertura individual incompleta":!definition?"Definición no acreditada o mezclada":!exposure?"Sin minutos contrastados":null;
 return {value,observedTotal:known&&definition?raw:null,definition,reported:finite(reported)?reported:null,records:finite(total)?total:null,reason};
}
export function compareProfiles(players,{keys=CORE,registry=APPROVED_EQUIVALENCES}={}){
 if(!Array.isArray(players)||players.length<2||!Array.isArray(keys)||!Array.isArray(registry))throw Error("Comparación no válida");
 const context=players.every(p=>text(p.competition)&&text(p.season)&&text(p.scope)&&text(p.asOf))&&
 new Set(players.map(p=>JSON.stringify([p.competition,seasonKey(p.season),p.scope,p.asOf]))).size===1;
 // Rates require same exposure convention. An audit can approve a shared convention.
 const exposureCompatible=players.every(p=>text(p.minutesDefinition))&&new Set(players.map(p=>p.minutesDefinition)).size===1;
 const roleCompatible=players.every(p=>text(p.role))&&new Set(players.map(p=>p.role)).size===1;
 const sampleAdequate=players.every(p=>finite(p.minutes)&&p.minutes>=MIN_MINUTES);
 const fullCoverage=players.every(p=>p.coverageVerified===true);
 const rows=keys.map(key=>{
  const cells=players.map(p=>observeMetric(p,key,registry));
  const equivalent=cells.every(c=>c.definition!==null)&&new Set(cells.map(c=>c.definition)).size===1;
  const comparable=context&&exposureCompatible&&equivalent&&cells.every(c=>c.value!==null);
  const reason=comparable?null:!context?"Competición, temporada, corte o alcance distintos":!exposureCompatible?"Convención de minutos no equivalente":!equivalent?"Definición no equivalente o no acreditada":"Faltan datos o minutos";
  return {key,cells,comparable,reason};
 });
 const common=rows.filter(r=>r.comparable).length;
 return {version:POLICY_VERSION,rows,context,exposureCompatible,roleCompatible,sampleAdequate,fullCoverage,common,requested:keys.length,
  coverage:keys.length?common/keys.length:null,
  // This is an eligibility flag for future role-based evaluation, NOT a score or rank.
  assessmentEligible:context&&exposureCompatible&&roleCompatible&&sampleAdequate&&fullCoverage&&keys.length>0&&common===keys.length,
  minMinutes:MIN_MINUTES};
}
// Adapter for the currently stored PitchAPI match sample. Does not certify season completeness.
export function pitchSampleProfile(p,{competition,asOf}={}){
 return {...p,competition,asOf,scope:"stored-match-sample",minutesDefinition:"PitchAPI:observed-match-minutes:v1",role:null,coverageVerified:false};
}
