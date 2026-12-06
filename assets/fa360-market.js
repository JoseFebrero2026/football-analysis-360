/* FA360 market intake — strict current-season identities and provider provenance.
 * No inferred contracts, recruitment ratings, or missing-value imputation.
 * The demo is academic. Publication and reuse depend on source permissions.
 */
(function(root){
"use strict";
const LEAGUE="IND_1_super-league",SEASON="2026/27",positions=["GK","CB","FB","WB","DM","CM","AM","W","ST","UNKNOWN"],fields=["minutes","appearances","goals","assists","shots","shots_on_target","passes_attempted","passes_completed","duels","duels_won","recoveries","interceptions","tackles"];
const isText=x=>typeof x==="string"&&x.trim().length>0;
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&!isNaN(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const url=x=>typeof x==="string"&&/^https:\/\/[^\s/]+(?:\/|$)/.test(x);
const number=x=>Number.isSafeInteger(x)&&x>=0;
const missing=x=>x===undefined||x===null;
function validate(doc,clubs){
 if(doc?.schema!=="fa360.isl-market-v1"||doc.competition!==LEAGUE||doc.season!==SEASON||!date(doc.as_of)||!Array.isArray(doc.players))throw Error("Identidad del paquete incorrecta");
 if(!Array.isArray(clubs)||!clubs.length)throw Error("Catálogo de clubes ausente");
 const accepted=[],rejected=[],seen=new Set(),duplicates=new Set();
 for(const p of doc.players){if(isText(p?.id)){if(seen.has(p.id))duplicates.add(p.id);seen.add(p.id)}}
 for(const p of doc.players){
  let reason="";
  if(!p||!isText(p.id)||duplicates.has(p.id)||!isText(p.name)||!clubs.includes(p.club)||!positions.includes(p.position))reason="Identidad incompleta, duplicada o club desconocido";
  else if(p.identity_status!=="verified"||p.source?.scope!=="current_squad")reason="Plantilla actual sin confirmar";
  else if(!url(p.source?.url)||!isText(p.source?.provider)||!date(p.source?.checked_on)||p.source.checked_on>doc.as_of||!["academic_only","permission_confirmed","unknown"].includes(p.source?.reuse))reason="Fuente de identidad incompleta";
  else if(!missing(p.birth_date)&&(!date(p.birth_date)||p.birth_date>doc.as_of))reason="Fecha de nacimiento inválida";
  else if(!missing(p.contract_end)&&(!date(p.contract_end)||!url(p.contract_source)))reason="Contrato sin evidencia";
  const m=p?.metrics;
  if(!reason&&!missing(m)){
   if(m.season!==SEASON||m.competition!==LEAGUE||!isText(m.provider)||!url(m.url)||!date(m.checked_on)||m.checked_on>doc.as_of||!Object.hasOwn(m,"minutes")||!Object.hasOwn(m,"appearances")||fields.some(k=>!missing(m[k])&&!number(m[k])))reason="Métricas incompatibles o sin fuente";
   else if([["shots_on_target","shots"],["passes_completed","passes_attempted"],["duels_won","duels"]].some(([a,b])=>number(m[a])&&number(m[b])&&m[a]>m[b]))reason="Numerador superior al denominador";
   else if(m.minutes===0&&fields.slice(2).some(k=>number(m[k])&&m[k]>0))reason="Acciones positivas sin minutos";
  }
  if(reason){rejected.push({id:p?.id||null,reason});continue}
  accepted.push({...p,metrics:m??null});
 }
 return {accepted,rejected,as_of:doc.as_of};
}
function per90(metrics,key,min=450){
 if(!fields.slice(2).includes(key)||!number(min)||!number(metrics?.minutes)||metrics.minutes<Math.max(1,min)||!number(metrics[key]))return null;
 return 90*metrics[key]/metrics.minutes;
}
function compare(a,b,key,min=450){
 if(!a||!b||a.id===b.id||a.position==="UNKNOWN"||a.position!==b.position)return null;
 const x=a.metrics,y=b.metrics;
 if(!x||!y||x.provider!==y.provider||x.checked_on!==y.checked_on||x.competition!==LEAGUE||y.competition!==LEAGUE||x.season!==SEASON||y.season!==SEASON)return null;
 const left=per90(x,key,min),right=per90(y,key,min);
 return left===null||right===null?null:{left,right,minutes:[x.minutes,y.minutes],provider:x.provider,cut:x.checked_on};
}
const api=Object.freeze({validate,per90,compare,positions,fields});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360Market=api;
})(typeof globalThis!=="undefined"?globalThis:this);
