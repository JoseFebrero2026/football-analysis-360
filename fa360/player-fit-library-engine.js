// FA360 · Private, reusable recruitment profiles. No candidate data or reviews.
import {normalizeFitTemplate} from "./player-tactical-fit-engine.js";
export const FIT_LIBRARY_KEY="scouting-fit-library-v1";
export const LIBRARY_LIMITS=Object.freeze({models:30,revisions:10,characters:180000});
const schema="fa360.fit-library-v1";
const uuid=v=>typeof v==="string"&&/^fm_[a-f0-9]{32}$/.test(v);
const iso=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const bounded=(v,max,allowEmpty=false)=>typeof v==="string"&&v===v.trim()&&v.length<=max&&(allowEmpty||v.length>0);
const own=(o,keys)=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
const canonical=v=>JSON.stringify(v);
export function emptyFitLibrary(){return {schema,entries:[]}}
function normalizeRevision(raw,version,savedAt){
 if(!bounded(raw?.name?.trim?.(),100)||!bounded(raw?.coach?.trim?.()??"",100,true)||!iso(savedAt)||!Number.isSafeInteger(version)||version<1)throw Error("Nombre, entrenador o fecha de perfil no válido.");
 const model=normalizeFitTemplate(raw.model,raw.model?.roleId);
 return {version,savedAt,name:raw.name.trim(),coach:(raw.coach??"").trim(),model};
}
export function validateFitLibrary(data){
 if(!own(data,["schema","entries"])||data.schema!==schema||!Array.isArray(data.entries)||data.entries.length>LIBRARY_LIMITS.models)throw Error("Formato de biblioteca no válido.");
 const ids=new Set();
 for(const entry of data.entries){
  if(!own(entry,["id","revisions"])||!uuid(entry.id)||ids.has(entry.id)||!Array.isArray(entry.revisions)||!entry.revisions.length||entry.revisions.length>LIBRARY_LIMITS.revisions)throw Error("Perfil guardado inválido o duplicado.");
  ids.add(entry.id);let previous="";
  for(let i=0;i<entry.revisions.length;i++){
   const r=entry.revisions[i];
   if(!own(r,["version","savedAt","name","coach","model"])||r.version!==i+1||!iso(r.savedAt)||r.savedAt<previous)throw Error("Historial de versiones inválido.");
   const normalized=normalizeRevision(r,r.version,r.savedAt);
   if(canonical(normalized)!==canonical(r))throw Error("Perfil no canónico o contiene campos no permitidos.");
   if(i&&r.model.roleId!==entry.revisions[0].model.roleId)throw Error("No se cambia el perfil táctico de una serie de versiones.");
   previous=r.savedAt;
  }
 }
 if(canonical(data).length>LIBRARY_LIMITS.characters)throw Error("Capacidad de la biblioteca alcanzada; no se ha borrado ningún perfil.");
 return data;
}
export function parseFitLibrary(content){
 if(content==null)return emptyFitLibrary();
 if(typeof content!=="string"||!content.trim())throw Error("Biblioteca guardada vacía o inválida; no se sobrescribirá.");
 try{return validateFitLibrary(JSON.parse(content))}catch(e){throw Error("Biblioteca remota no válida: "+e.message)}
}
const clone=v=>JSON.parse(canonical(validateFitLibrary(v)));
export function newFitId(){
 if(!globalThis.crypto?.randomUUID)throw Error("El navegador no permite crear un identificador seguro.");
 return "fm_"+globalThis.crypto.randomUUID().replaceAll("-","");
}
export function addFitModel(data,{id,name,coach="",model},now){
 const next=clone(data);
 if(!uuid(id)||next.entries.some(e=>e.id===id)||next.entries.length>=LIBRARY_LIMITS.models)throw Error("Identificador duplicado o límite de perfiles alcanzado.");
 next.entries.push({id,revisions:[normalizeRevision({name,coach,model},1,now)]});
 return validateFitLibrary(next);
}
export function reviseFitModel(data,{id,expectedVersion,name,coach="",model},now){
 const next=clone(data),entry=next.entries.find(e=>e.id===id);
 if(!entry)throw Error("Perfil no encontrado.");
 const last=entry.revisions.at(-1);
 if(expectedVersion!==last.version)throw Error("La versión cargada ya no es la última. Carga la actual o guarda una copia nueva.");
 if(entry.revisions.length>=LIBRARY_LIMITS.revisions)throw Error("Límite de versiones alcanzado; guarda una copia nueva.");
 const r=normalizeRevision({name,coach,model},last.version+1,now);
 if(r.savedAt<last.savedAt||r.model.roleId!==last.model.roleId)throw Error("Fecha o perfil de revisión incompatible.");
 if(canonical([r.name,r.coach,r.model])===canonical([last.name,last.coach,last.model]))return next;
 entry.revisions.push(r);
 return validateFitLibrary(next);
}
export function fitLibraryEntries(data,roleId){
 return validateFitLibrary(data).entries.filter(e=>e.revisions.at(-1).model.roleId===roleId).map(e=>({id:e.id,latest:e.revisions.at(-1),versions:e.revisions.map(r=>({version:r.version,savedAt:r.savedAt}))})).sort((a,b)=>a.latest.name.localeCompare(b.latest.name,"es")||a.id.localeCompare(b.id));
}
export function getFitRevision(data,id,version){
 const r=validateFitLibrary(data).entries.find(e=>e.id===id)?.revisions.find(r=>r.version===version);
 if(!r)throw Error("Versión no disponible.");
 return JSON.parse(canonical(r));
}
export function createFitLibraryStore({getRow,writeRow}){
 if(typeof getRow!=="function"||typeof writeRow!=="function")throw Error("Falta almacenamiento privado.");
 let saving=false;
 return Object.freeze({
  read(){return parseFitLibrary(getRow()?.content)},
  async change(transform){
   if(saving||typeof transform!=="function")throw Error("Guardado en curso u operación no válida.");
   saving=true;
   try{
    const old=getRow(),current=parseFitLibrary(old?.content),next=validateFitLibrary(transform(current));
    if(canonical(next)!==canonical(current))await writeRow({content:canonical(next),expectedUpdatedAt:old?.updated_at??null});
    return next;
   }finally{saving=false}
  }
 });
}
// Blank starting point, not an asserted model of FC Goa or of any coach.
export function goaDraft(roleId){
 return {name:"FC Goa · perfil por definir",coach:"",model:{target:"FC Goa",system:"",function:"",roleId,demands:[],criteria:[]}};
}
