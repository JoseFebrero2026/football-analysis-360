// FA360 · Planificación de plantilla declarada por el analista, no censo oficial.
import {ROLE_PROFILES,getRoleProfile} from "./player-role-profiles.js";
import {validateRecentMatch} from "./player-recent-study-engine.js";
import {normalizeMatch} from "./player-season-engine.js";
export const SQUAD_KEY="scouting-squad-plans-v1";
export const SEASONS=Object.freeze(["2025/2026","2026/2027"]);
export const NEEDS=Object.freeze({unset:"Por valorar",covered:"Sin refuerzo previsto",monitor:"Monitorizar",reinforce:"Reforzar",urgent:"Prioritario"});
const positions={
 GK:["POR","Portero",50,91,"gk-protection"],LB:["LI","Lateral izquierdo",13,72,"fb-defence"],LCB:["CI","Central izquierdo",38,75,"cb-defence"],RCB:["CD","Central derecho",62,75,"cb-defence"],RB:["LD","Lateral derecho",87,72,"fb-defence"],
 CB:["C","Central",50,77,"cb-defence"],LWB:["CAI","Carrilero izquierdo",12,53,"wingback"],RWB:["CAD","Carrilero derecho",88,53,"wingback"],
 DM:["MCD","Mediocentro",50,57,"dm-organizer"],LDM:["MCI","Pivote izquierdo",36,58,"dm-recovery"],RDM:["MCD","Pivote derecho",64,58,"dm-organizer"],
 LCM:["II","Interior izquierdo",33,42,"cm-box"],RCM:["ID","Interior derecho",67,42,"cm-box"],CM:["MC","Mediocentro",50,43,"dm-organizer"],
 LM:["MI","Medio izquierdo",14,44,"wing-dribble"],RM:["MD","Medio derecho",86,44,"wing-dribble"],AM:["MP","Mediapunta",50,33,"am-creator"],
 LW:["EI","Extremo izquierdo",14,21,"wing-dribble"],RW:["ED","Extremo derecho",86,21,"wing-dribble"],ST:["DC","Delantero centro",50,13,"st-finisher"],LST:["DI","Delantero izquierdo",35,14,"st-link"],RST:["DD","Delantero derecho",65,14,"st-finisher"]
};
export const FORMATIONS=Object.freeze({
 "1-4-3-3":["GK","LB","LCB","RCB","RB","DM","LCM","RCM","LW","ST","RW"],
 "1-4-2-3-1":["GK","LB","LCB","RCB","RB","LDM","RDM","LW","AM","RW","ST"],
 "1-4-4-2":["GK","LB","LCB","RCB","RB","LM","LDM","RDM","RM","LST","RST"],
 "1-4-1-4-1":["GK","LB","LCB","RCB","RB","DM","LM","LCM","RCM","RM","ST"],
 "1-3-4-3":["GK","LCB","CB","RCB","LWB","LDM","RDM","RWB","LW","ST","RW"],
 "1-3-5-2":["GK","LCB","CB","RCB","LWB","LCM","DM","RCM","RWB","LST","RST"]
});
export const slotInfo=key=>{const a=positions[key];if(!a)throw Error("Posición desconocida.");return {key,abbr:a[0],label:a[1],x:a[2],y:a[3],suggestedRole:a[4]}};
const schema="fa360.squad-plans-v1",MAX_PLANS=20,MAX_CHARS=350000;
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const bounded=(v,n,empty=false)=>typeof v==="string"&&v===v.trim()&&v.length<=n&&(empty||v.length>0);
const iso=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const planId=v=>typeof v==="string"&&/^sp_[a-f0-9]{32}$/.test(v);
const profileId=v=>typeof v==="string"&&/^fm_[a-f0-9]{32}$/.test(v);
const manualId=v=>typeof v==="string"&&/^sm_[a-f0-9]{32}$/.test(v);
const playerId=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{1,120}$/.test(v);
const clubId=v=>typeof v==="string"&&/^t_[A-Za-z0-9]{1,120}$/.test(v);
const canon=v=>JSON.stringify(v);
const keyName=v=>String(v).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim().replace(/\s+/g," ");
export function newSquadId(prefix="sp"){if(!["sp","sm"].includes(prefix)||!globalThis.crypto?.randomUUID)throw Error("Identificador seguro no disponible.");return prefix+"_"+globalThis.crypto.randomUUID().replaceAll("-","")}
export function emptySquadLibrary(){return {schema,plans:[]}}
export function draftSquad(formation="1-4-3-3",season="2026/2027"){
 if(!Object.hasOwn(FORMATIONS,formation)||!SEASONS.includes(season))throw Error("Sistema o temporada no válido.");
 return {name:"",target:"",season,formation,sourceClubId:null,slots:FORMATIONS[formation].map(key=>({key,depth:2,need:"unset",roleId:"general",note:"",incumbents:[],candidateIds:[],profileRef:null}))};
}
export function normalizeSquad(raw){
 if(!raw||!bounded(raw.name?.trim?.(),100)||!bounded(raw.target?.trim?.(),100)||!SEASONS.includes(raw.season)||!Object.hasOwn(FORMATIONS,raw.formation)||!(raw.sourceClubId===null||clubId(raw.sourceClubId))||!Array.isArray(raw.slots)||raw.slots.length!==11)throw Error("Completa nombre, equipo, temporada y sistema válidos.");
 const allIncumbents=new Set(),manualNames=new Set(),byKey=new Map();
 for(const s of raw.slots){
  if(!s||!FORMATIONS[raw.formation].includes(s.key)||byKey.has(s.key)||!Number.isInteger(s.depth)||s.depth<1||s.depth>3||!Object.hasOwn(NEEDS,s.need)||!bounded(s.note?.trim?.(),500,true)||!Array.isArray(s.incumbents)||s.incumbents.length>3||!Array.isArray(s.candidateIds)||s.candidateIds.length>5||new Set(s.candidateIds).size!==s.candidateIds.length||!s.candidateIds.every(playerId))throw Error("Posición, cobertura o candidatos no válidos.");
  getRoleProfile(s.roleId);
  const incumbents=s.incumbents.map(p=>{
   if(!p||!bounded(p.name?.trim?.(),200)||!(p.kind==="manual"&&manualId(p.id)||p.kind==="pitch"&&playerId(p.id)&&raw.sourceClubId!==null&&p.clubId===raw.sourceClubId&&p.season===raw.season&&iso(p.asOf)))throw Error("Identidad de integrante no válida.");
   if(allIncumbents.has(p.id))throw Error("Un integrante no puede contar dos veces en la misma planificación.");
   allIncumbents.add(p.id);
   if(p.kind==="manual"){
    const k=keyName(p.name);if(manualNames.has(k))throw Error("Nombre manual repetido; usa una sola asignación principal.");manualNames.add(k);
    return {kind:"manual",id:p.id,name:p.name.trim()};
   }
   return {kind:"pitch",id:p.id,name:p.name.trim(),clubId:p.clubId,season:p.season,asOf:p.asOf};
  });
  const pr=s.profileRef;
  if(pr!==null&&(!pr||!profileId(pr.id)||!Number.isSafeInteger(pr.version)||pr.version<1||pr.version>10))throw Error("Referencia de perfil no válida.");
  byKey.set(s.key,{key:s.key,depth:s.depth,need:s.need,roleId:s.roleId,note:s.note.trim(),incumbents,candidateIds:[...s.candidateIds],profileRef:pr===null?null:{id:pr.id,version:pr.version}});
 }
 for(const s of byKey.values())if(s.candidateIds.some(id=>allIncumbents.has(id)))throw Error("Un jugador asignado a la plantilla no puede figurar también como candidato externo.");
 return {name:raw.name.trim(),target:raw.target.trim(),season:raw.season,formation:raw.formation,sourceClubId:raw.sourceClubId,slots:FORMATIONS[raw.formation].map(k=>byKey.get(k))};
}
export function validateSquadLibrary(data){
 if(data?.schema!==schema||!Array.isArray(data.plans)||data.plans.length>MAX_PLANS||Object.keys(data).length!==2)throw Error("Biblioteca de planificación no válida.");
 const ids=new Set();
 for(const p of data.plans){
  if(!p||!planId(p.id)||ids.has(p.id)||!Number.isSafeInteger(p.version)||p.version<1||!iso(p.createdAt)||!iso(p.updatedAt)||p.updatedAt<p.createdAt)throw Error("Plan guardado no válido.");
  ids.add(p.id);
  if(canon({...normalizeSquad(p),id:p.id,version:p.version,createdAt:p.createdAt,updatedAt:p.updatedAt})!==canon(p))throw Error("Plan no canónico o alterado.");
 }
 if(canon(data).length>MAX_CHARS)throw Error("Capacidad de planificación alcanzada; no se ha sobrescrito ningún plan.");
 return data;
}
export function parseSquadLibrary(content){
 if(content==null)return emptySquadLibrary();
 if(typeof content!=="string"||!content.trim())throw Error("Biblioteca remota vacía o inválida.");
 try{return validateSquadLibrary(JSON.parse(content))}catch(e){throw Error("Planificación remota no válida: "+e.message)}
}
export function saveSquad(data,{id,expectedVersion,draft},now){
 const next=JSON.parse(canon(validateSquadLibrary(data))),model=normalizeSquad(draft);
 if(!planId(id)||!iso(now))throw Error("Identificador o fecha no válido.");
 const i=next.plans.findIndex(p=>p.id===id),old=next.plans[i];
 if(!old){if(expectedVersion!==null||next.plans.length>=MAX_PLANS)throw Error("Plan no encontrado o capacidad alcanzada.");next.plans.push({...model,id,version:1,createdAt:now,updatedAt:now})}
 else{
  if(expectedVersion!==old.version||now<old.updatedAt)throw Error("La versión del plan ha cambiado. Actualiza desde la nube.");
  if(canon(model)===canon(normalizeSquad(old)))return next;
  next.plans[i]={...model,id,version:old.version+1,createdAt:old.createdAt,updatedAt:now};
 }
 return validateSquadLibrary(next);
}
export function createSquadStore({getRow,writeRow}){
 if(typeof getRow!=="function"||typeof writeRow!=="function")throw Error("Falta almacenamiento privado.");
 let saving=false;
 return Object.freeze({read(){return parseSquadLibrary(getRow()?.content)},async change(transform){
  if(saving||typeof transform!=="function")throw Error("Guardado en curso u operación no válida.");
  saving=true;try{const old=getRow(),before=parseSquadLibrary(old?.content),next=validateSquadLibrary(transform(before));if(canon(before)!==canon(next))await writeRow({content:canon(next),expectedUpdatedAt:old?.updated_at??null});return next}finally{saving=false}
 }});
}
export function squadCoverage(slots){
 if(!Array.isArray(slots))throw Error("Posiciones no válidas.");
 const rows=slots.map(s=>({key:s.key,declared:s.incumbents.length,target:s.depth,gap:Math.max(0,s.depth-s.incumbents.length),need:s.need,candidates:s.candidateIds.length}));
 return {rows,assigned:rows.reduce((n,r)=>n+r.declared,0),target:rows.reduce((n,r)=>n+r.target,0),gap:rows.reduce((n,r)=>n+r.gap,0),priority:rows.filter(r=>r.need==="urgent").length,unreviewed:rows.filter(r=>r.need==="unset").length};
}
// Same saved match contract; these players appeared for the club, not a certified current roster.
export async function observedSquad(client,matches,{season,sourceClubId,signal,onProgress=()=>{}}={}){
 if(!SEASONS.includes(season)||!clubId(sourceClubId)||!Array.isArray(matches)||typeof client?.matchData!=="function")throw Error("Selecciona club y temporada.");
 const calendar=matches.filter(m=>m.status==="finished"&&[m.home_team_id,m.away_team_id].includes(sourceClubId));
 if(!calendar.length)throw Error("No hay encuentros finalizados almacenados del club.");
 const seen=new Set(),people=new Map(),errors=[];let read=0;
 for(const m of calendar){
  validateRecentMatch(m,season);if(seen.has(m.match_id))throw Error("Calendario duplicado.");seen.add(m.match_id);
  if(signal?.aborted)throw new DOMException("Cancelada","AbortError");
  try{
   const blocks=await client.matchData(m.match_id,{signal});
   if(signal?.aborted)throw new DOMException("Cancelada","AbortError");
   const rows=normalizeMatch(m,blocks,season);
   for(const p of rows.filter(r=>r.teamId===sourceClubId&&playerId(r.id)&&finite(r.minutes)&&r.minutes>0)){
    const old=people.get(p.id)||{id:p.id,name:p.name,minutes:0,records:0};old.minutes+=p.minutes;old.records++;people.set(p.id,old);
   }
   read++;
  }catch(e){if(signal?.aborted)throw e;errors.push(m.match_id);if([401,403,429].includes(e.status)||/HTTP\s+(401|403|429)\b/.test(String(e.message)))break}
  onProgress({done:read+errors.length,total:calendar.length});
 }
 if(signal?.aborted)throw new DOMException("Cancelada","AbortError");
 return {season,clubId:sourceClubId,asOf:new Date().toISOString(),stored:calendar.length,read,errors,players:[...people.values()].sort((a,b)=>a.name.localeCompare(b.name,"es")||a.id.localeCompare(b.id))};
}
export function planningHandoff(plan,key,incumbentId,candidateId){
 const p=normalizeSquad(plan),s=p.slots.find(x=>x.key===key),inc=s?.incumbents.find(x=>x.id===incumbentId&&x.kind==="pitch");
 if(!inc||!s.candidateIds.includes(candidateId)||inc.id===candidateId)throw Error("La comparación requiere un integrante con ID PitchAPI y un candidato externo vinculado.");
 return {season:p.season,roleId:s.roleId,incumbentId:inc.id,incumbentClubId:inc.clubId,candidateId,profileRef:s.profileRef,target:p.target,slot:slotInfo(key).label};
}
export function resolvePlanningPair(h,players){
 if(!h||!SEASONS.includes(h.season)||!playerId(h.incumbentId)||!playerId(h.candidateId)||h.incumbentId===h.candidateId||!Array.isArray(players))throw Error("Selección de planificación no válida.");
 const find=id=>players.find(p=>p.id===id&&p.source==="PitchAPI"&&p.season===h.season);
 const a=find(h.incumbentId),b=find(h.candidateId);
 const current=a?.teams?.find(t=>t.id===h.incumbentClubId);
 return {incumbent:current?{id:a.id,clubId:current.id}:null,candidate:b?.teams?.length===1?{id:b.id,clubId:b.teams[0].id}:null,candidateFound:!!b,candidateClubs:b?.teams?.map(t=>t.name)||[]};
}
