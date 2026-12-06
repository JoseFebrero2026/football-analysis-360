// FA360 · Seguimiento privado. Identidad original, observación y evidencia separadas.
import {METRICS} from "./player-season-engine.js";
import {observeMetric} from "./player-comparison-policy.js";
export const WATCHLIST_KEY="scouting-watchlist-v1";
export const STAGES=Object.freeze([["watch","Seguimiento"],["priority","Prioritario"],["shortlist","Preselección"],["archived","Archivado"]].map(x=>Object.freeze(x)));
const schema="fa360.watchlist-v1",MAX_BYTES=500000,MAX_PLAYERS=100,MAX_NOTES=40,MAX_SNAPSHOTS=12;
const validMetric=new Set(METRICS.map(m=>m.key)),stageKeys=new Set(STAGES.map(x=>x[0]));
const str=(v,max=200)=>typeof v==="string"&&v.trim().length>0&&v.length<=max;
const number=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const timestamp=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const season=v=>["2025/2026","2026/2027"].includes(v);
const id=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{1,120}$/.test(v);
const fields=["facts","interpretation","recommendation","evidence"];
const fieldLimit={facts:1800,interpretation:1800,recommendation:1800,evidence:600};
const clean=(v,max)=>{if(typeof v!=="string"||v.length>max)throw Error("Texto no válido o demasiado largo.");return v.trim()};
export const playerKey=p=>JSON.stringify([p.source,p.id]);
export function emptyWatchlist(){return {schema,entries:[]}}
function validIdentity(p){
 return p?.source==="PitchAPI"&&id(p.id)&&str(p.name,200)&&str(p.team,500)&&season(p.season)&&timestamp(p.asOf)&&p.competition==="IND_1_super-league"&&p.scope==="stored-match-sample"&&p.minutesDefinition==="PitchAPI:observed-match-minutes:v1";
}
function validNote(n){
 return n&&timestamp(n.createdAt)&&date(n.observedOn)&&fields.every(k=>typeof n[k]==="string"&&n[k].length<=fieldLimit[k])&&["facts","interpretation","recommendation"].some(k=>n[k].trim());
}
function validSnapshot(s){
 if(!s||!validIdentity(s)||!timestamp(s.capturedAt)||s.capturedAt<s.asOf||!number(s.minutes)||!Number.isSafeInteger(s.records)||s.records<1||!Array.isArray(s.teamIds)||!s.teamIds.length||!s.teamIds.every(x=>str(x,200))||new Set(s.teamIds).size!==s.teamIds.length||!s.metrics||typeof s.metrics!=="object"||Array.isArray(s.metrics))return false;
 return Object.entries(s.metrics).every(([k,m])=>validMetric.has(k)&&number(m?.total)&&number(m?.per90)&&str(m?.definition,500)&&s.minutes>0&&Math.abs(m.per90-90*m.total/s.minutes)<=1e-8*Math.max(1,m.per90));
}
export function validateWatchlist(data){
 if(data?.schema!==schema||!Array.isArray(data.entries)||data.entries.length>MAX_PLAYERS)throw Error("Formato de seguimiento no válido.");
 const keys=new Set();
 for(const e of data.entries){
  if(!e||!validIdentity(e)||!stageKeys.has(e.stage)||!(e.reviewOn===null||date(e.reviewOn))||!timestamp(e.createdAt)||!timestamp(e.updatedAt)||e.updatedAt<e.createdAt||!Array.isArray(e.notes)||e.notes.length>MAX_NOTES||!e.notes.every(validNote)||!Array.isArray(e.snapshots)||e.snapshots.length>MAX_SNAPSHOTS||!e.snapshots.every(s=>validSnapshot(s)&&s.source===e.source&&s.id===e.id))throw Error("Registro de seguimiento inválido.");
  const key=playerKey(e);if(keys.has(key))throw Error("Identidad de seguimiento duplicada.");keys.add(key);
  const cuts=e.snapshots.map(s=>JSON.stringify([s.season,s.asOf]));if(new Set(cuts).size!==cuts.length)throw Error("Lecturas de muestra duplicadas.");
 }
 if(JSON.stringify(data).length>MAX_BYTES)throw Error("Límite del seguimiento alcanzado; no se ha sobrescrito ningún registro.");
 return data;
}
export function parseWatchlist(content){
 if(content===null||content===undefined)return emptyWatchlist();
 if(typeof content!=="string"||!content.trim())throw Error("El registro guardado está vacío o no es válido. No se sobrescribirá.");
 try{return validateWatchlist(JSON.parse(content))}catch(e){throw Error("Seguimiento remoto no válido: "+e.message)}
}
const clone=x=>JSON.parse(JSON.stringify(validateWatchlist(x)));
function identity(p){
 if(!validIdentity(p))throw Error("Jugador o muestra sin identidad acreditada.");
 return {source:p.source,id:p.id,name:p.name,team:p.team,season:p.season,asOf:p.asOf,competition:p.competition,scope:p.scope,minutesDefinition:p.minutesDefinition};
}
function ensure(data,p,now){
 if(!timestamp(now))throw Error("Fecha de registro no válida.");
 const base=identity(p);
 const key=playerKey(base);let entry=data.entries.find(e=>playerKey(e)===key);
 if(!entry){
  if(data.entries.length>=MAX_PLAYERS)throw Error("Límite de 100 jugadores de esta versión alcanzado.");
  entry={...base,stage:"watch",reviewOn:null,createdAt:now,updatedAt:now,notes:[],snapshots:[]};data.entries.push(entry);
 }else if(base.asOf>entry.asOf){
  Object.assign(entry,base,{updatedAt:now});
 }
 return entry;
}
export function trackPlayer(data,p,now){
 const next=clone(data);ensure(next,p,now);return validateWatchlist(next);
}
export function updateTracking(data,key,{stage,reviewOn=null,note=null},now){
 const next=clone(data),e=next.entries.find(x=>playerKey(x)===key);
 if(!e||!stageKeys.has(stage)||!(reviewOn===null||date(reviewOn))||!timestamp(now)||now<e.updatedAt)throw Error("Seguimiento, estado o fecha no válido.");
 if(note){
  if(e.notes.length>=MAX_NOTES)throw Error("Límite de observaciones alcanzado; se conserva el historial.");
  const n={observedOn:note.observedOn,createdAt:now,...Object.fromEntries(fields.map(k=>[k,clean(note[k]??"",fieldLimit[k])]))};
  if(!validNote(n)||n.observedOn>now.slice(0,10))throw Error("La observación requiere una fecha no futura y algún contenido.");
  e.notes.push(n);
 }
 e.stage=stage;e.reviewOn=reviewOn;e.updatedAt=now;
 return validateWatchlist(next);
}
export function makeSnapshot(p,now){
 const base=identity(p),metrics={};
 if(!timestamp(now)||now<base.asOf||!number(p.minutes)||!Number.isSafeInteger(p.appearances)||p.appearances<1)throw Error("Muestra no acreditada.");
 const teamIds=[...new Set((p.teams||[]).map(t=>t.id))].sort();
 for(const {key} of METRICS){
  const m=observeMetric(p,key);
  if(number(m.value)&&number(m.observedTotal)&&str(m.definition,500))metrics[key]={total:m.observedTotal,per90:m.value,definition:m.definition};
 }
 const s={...base,capturedAt:now,minutes:p.minutes,records:p.appearances,teamIds,metrics};
 if(!validSnapshot(s))throw Error("Lectura estadística no válida.");
 return s;
}
export function saveSnapshot(data,p,now){
 const next=clone(data),s=makeSnapshot(p,now),e=ensure(next,p,now);
 if(e.snapshots.some(x=>x.season===s.season&&x.asOf===s.asOf))return validateWatchlist(next);
 if(e.snapshots.length>=MAX_SNAPSHOTS)throw Error("Límite de 12 lecturas por jugador; no se eliminarán lecturas anteriores.");
 e.snapshots.push(s);e.snapshots.sort((a,b)=>a.asOf.localeCompare(b.asOf));e.updatedAt=now;
 return validateWatchlist(next);
}
export function filterTracked(data,{query="",stage="",due=false,today}={}){
 validateWatchlist(data);if(stage&&!stageKeys.has(stage)||due&&!date(today))throw Error("Filtro no válido.");
 const q=String(query).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
 return data.entries.filter(e=>(!stage||e.stage===stage)&&(!due||e.stage!=="archived"&&e.reviewOn&&e.reviewOn<=today)&&(!q||[e.name,e.id,e.team].join(" ").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().includes(q))).sort((a,b)=>a.name.localeCompare(b.name,"es")||a.id.localeCompare(b.id));
}
export function metricSeries(entry,key){
 if(!validMetric.has(key))throw Error("Indicador no válido.");
 const groups=new Map();
 for(const s of entry.snapshots){
  const m=s.metrics[key];if(!m)continue;
  const group=JSON.stringify([s.competition,s.season,s.scope,s.teamIds,s.minutesDefinition,m.definition]);
  if(!groups.has(group))groups.set(group,{season:s.season,team:s.team,definition:m.definition,points:[]});
  groups.get(group).points.push({date:s.asOf,value:m.per90,minutes:s.minutes,records:s.records});
 }
 return [...groups.values()].map(g=>({...g,points:g.points.sort((a,b)=>a.date.localeCompare(b.date))}));
}
// The transport must enforce owner and optimistic revision on every write.
export function createWatchlistStore({getRow,writeRow}){
 if(typeof getRow!=="function"||typeof writeRow!=="function")throw Error("Falta almacenamiento privado.");
 let saving=false;
 return Object.freeze({
  read(){const row=getRow();return parseWatchlist(row?.content)},
  async change(transform){
   if(saving)throw Error("Ya hay un guardado en curso.");
   if(typeof transform!=="function")throw Error("Operación de seguimiento no válida.");
   saving=true;
   try{
    const old=getRow(),current=parseWatchlist(old?.content),next=validateWatchlist(transform(current));
    const content=JSON.stringify(next);
    if(content!==JSON.stringify(current))await writeRow({content,expectedUpdatedAt:old?.updated_at??null});
    return next;
   }finally{saving=false}
  }
 });
}
