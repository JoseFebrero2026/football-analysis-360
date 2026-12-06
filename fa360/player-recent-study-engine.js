// FA360 · Validación por partido de registros PitchAPI recientes.
// Contrato documentado el 06/12/2026. No modifica Supabase ni consume la API automáticamente.
import {normalizeMatch,METRICS} from "./player-season-engine.js";
export const RECENT_SEASONS=Object.freeze(["2025/2026","2026/2027"]);
export const LEAGUE_ID="l_1qpFVw";
export const TYPES=Object.freeze(["players","advancedPlayers","heatmaps","shots"]);
export const RECOVERABLE=Object.freeze(["players","advancedPlayers","heatmaps"]);
const obj=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const id=(v,prefix)=>typeof v==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9]{1,120}$").test(v);
const finite=v=>typeof v==="number"&&Number.isFinite(v);
const uint=v=>Number.isSafeInteger(v)&&v>=0;
const text=v=>typeof v==="string"&&v.trim().length>0;
const abort=signal=>{if(signal?.aborted)throw new DOMException("Consulta cancelada","AbortError")};
export function validateRecentMatch(m,season){
 if(!RECENT_SEASONS.includes(season)||!m||m.status!=="finished"||!id(m.match_id,"m")||!text(m.home_team_id)||!text(m.away_team_id)||m.home_team_id===m.away_team_id||!text(m.home_team_name)||!text(m.away_team_name)||m.season!==undefined&&m.season!==season||m.league_id!==undefined&&m.league_id!==LEAGUE_ID)throw Error("El encuentro no pertenece al calendario finalizado seleccionado.");
 return m;
}
function teamOf(row,m){
 const explicit=row.team_id??row.team?.id??null;
 const bySide=row.side==="home"?m.home_team_id:row.side==="away"?m.away_team_id:null;
 if(row.side!==undefined&&!bySide)throw Error("Lado del jugador no reconocido.");
 if(explicit&&bySide&&explicit!==bySide)throw Error("Club y lado del jugador incompatibles.");
 const teamId=explicit||bySide;
 if(![m.home_team_id,m.away_team_id].includes(teamId))throw Error("Jugador de un club ajeno al partido.");
 return teamId;
}
function person(row,m){
 if(!obj(row)||!id(row.player?.id,"p"))throw Error("ID de jugador no válido.");
 return {id:row.player.id,name:text(row.player.name)?row.player.name:row.player.id,teamId:teamOf(row,m)};
}
function uniquePeople(rows,m,check){
 if(!Array.isArray(rows))throw Error("Se esperaba un listado de jugadores.");
 const seen=new Set(),out=[];
 for(const raw of rows){
  const who=person(raw,m);
  if(seen.has(who.id))throw Error("Jugador duplicado en un bloque.");
  seen.add(who.id);out.push({who,...check(raw,who)});
 }
 return out;
}
function checkPayloadId(payload,m){
 if(obj(payload)&&payload.match_id!==undefined&&payload.match_id!==m.match_id)throw Error("ID de partido incompatible.");
}
export function validateBlock(m,type,payload){
 checkPayloadId(payload,m);
 if(type==="players"){
  return uniquePeople(payload,m,(r,w)=>{
   if(!Array.isArray(r.stats))throw Error("Estadísticas individuales sin grupos.");
   return {row:{...r,team_id:w.teamId}};
  });
 }
 if(type==="advancedPlayers"){
  if(!obj(payload))throw Error("Bloque avanzado no válido.");
  return uniquePeople(payload.players,m,(r,w)=>{
   if(r.minutes_played!=null&&(!finite(r.minutes_played)||r.minutes_played<0))throw Error("Minutos avanzados no válidos.");
   return {row:{...r,team_id:w.teamId}};
  });
 }
 if(type==="heatmaps"){
  // La cuadrícula 16×12 y el marco acting_ltr están documentados por el proveedor.
  // No rotar home_ltr ni asumir un marco cuando falta.
  if(!obj(payload?.grid)||payload.grid.frame!=="acting_ltr")throw Error("Marco espacial no acreditado: se requiere acting_ltr.");
  for(const [k,n] of [["cols",16],["columns",16],["rows",12],["width",16],["height",12]]){
   // Solo las dimensiones discretas declaradas como cols/columns/rows son contrato obligatorio.
   // width/height pueden corresponder a dimensiones métricas: no se interpretan.
   if(["cols","columns","rows"].includes(k)&&payload.grid[k]!==undefined&&payload.grid[k]!==n)throw Error("Dimensión de cuadrícula incompatible.");
  }
  return uniquePeople(payload.players,m,r=>{
   if(!Array.isArray(r.cells))throw Error("Celdas de calor no válidas.");
   const seen=new Set(),grid=Array(192).fill(0);
   for(const c of r.cells){
    if(!Array.isArray(c)||c.length!==3||!uint(c[0])||c[0]>15||!uint(c[1])||c[1]>11||!uint(c[2]))throw Error("Celda de calor fuera del contrato 16×12.");
    const k=c[1]*16+c[0];if(seen.has(k))throw Error("Celda de calor duplicada.");seen.add(k);grid[k]=c[2];
   }
   const total=grid.reduce((a,b)=>a+b,0);if(!Number.isSafeInteger(total))throw Error("Recuento de calor no válido.");
   return {grid,total};
  });
 }
 if(type==="shots"){
  if(!Array.isArray(payload?.periods))throw Error("Periodos de remates no reconocidos.");
  const seen=new Set(),out=[];
  for(const p of payload.periods){
   if(!Array.isArray(p?.shots))throw Error("Periodo sin listado de remates.");
   for(const s of p.shots){
    if(!text(s?.id)||seen.has(s.id))throw Error("Identificador de remate ausente o duplicado.");
    seen.add(s.id);
    // Autogoles sin identidad compatible no se interpretan como remates del futbolista.
    const who=person(s,m);
    const loc=finite(s.x)&&s.x>=0&&s.x<=105&&finite(s.y)&&s.y>=0&&s.y<=68?[s.x,s.y]:null;
    const xg=finite(s.expected_goals)&&s.expected_goals>=0&&s.expected_goals<=1?s.expected_goals:null;
    out.push({who,id:s.id,loc,xg,minute:uint(s.minute)?s.minute:null,added:uint(s.minute_added)?s.minute_added:null,result:text(s.event_type)?s.event_type:null,ownGoal:s.is_own_goal===true,onTarget:typeof s.is_on_target==="boolean"?s.is_on_target:null});
   }
  }
  return out;
 }
 throw Error("Tipo de bloque no reconocido.");
}
function assess(m,type,payload,origin,meta={}){
 try{
  const data=validateBlock(m,type,payload);
  const empty=type!=="shots"&&data.length===0;
  return {type,status:empty?"empty":"validated",origin,reason:empty?"Lista sin registros":null,data,payload,checkedAt:meta.checkedAt??null,validationStatus:meta.validationStatus??null};
 }catch(e){return {type,status:"invalid",origin,reason:String(e.message||e),data:null,payload:null,checkedAt:meta.checkedAt??null,validationStatus:meta.validationStatus??null}}
}
export function readRecentBlocks(m,blocks,season){
 validateRecentMatch(m,season);
 if(!Array.isArray(blocks))throw Error("Bloques almacenados no válidos.");
 const seen=new Set(),map=new Map();
 for(const b of blocks){
  if(b?.match_id!==m.match_id||!text(b.data_type)||seen.has(b.data_type))throw Error("Bloque de otro partido o duplicado.");
  seen.add(b.data_type);map.set(b.data_type,b);
 }
 return TYPES.map(type=>{
  const b=map.get(type);
  return b?assess(m,type,b.payload,"Supabase",{checkedAt:b.fetched_at,validationStatus:b.validation_status}):{type,status:"missing",origin:"Supabase",reason:"No existe bloque almacenado",data:null,payload:null,checkedAt:null,validationStatus:null};
 });
}
export async function recoverMissing(m,season,results,request,{signal,onProgress=()=>{}}={}){
 validateRecentMatch(m,season);
 if(!Array.isArray(results)||results.length!==TYPES.length||new Set(results.map(r=>r.type)).size!==TYPES.length||results.some(r=>!TYPES.includes(r.type)))throw Error("Auditoría de bloques no válida.");
 if(typeof request!=="function")throw Error("No hay conector directo autorizado.");
 const next=results.map(r=>({...r}));let requests=0,stopped=null;
 for(const type of RECOVERABLE){
  abort(signal);
  const idx=next.findIndex(r=>r.type===type),old=next[idx];
  if(old.status==="validated")continue; // No vuelve a consumir cuota si el bloque existente es estructuralmente válido.
  onProgress(type);
  try{
   requests++;
   const r=await request({action:type,matchId:m.match_id},signal);abort(signal);
   if(!obj(r)||r.error||!Object.hasOwn(r,"data")||r.action!==undefined&&r.action!==type||r.matchId!==undefined&&r.matchId!==m.match_id)throw Error("Respuesta directa no reconocida.");
   next[idx]=assess(m,type,r.data,"PitchAPI · consulta directa",{checkedAt:r.updatedAt});
   // No realizar una solicitud adicional si el proveedor declara cuota agotada.
   if(r.quotaRemaining===0||r.quotaRemaining==="0"){stopped="Cuota restante 0. No se realizan más consultas.";break}
  }catch(e){abort(signal);stopped="Consulta detenida en "+type+": "+String(e.message||e);break}
 }
 return {results:next,requests,stopped};
}
export function buildRecentStudy(m,season,results){
 validateRecentMatch(m,season);
 const valid=type=>results.find(r=>r.type===type&&r.status==="validated");
 const byId=new Map(),blocked=new Set();
 function get(w){
  if(!byId.has(w.id))byId.set(w.id,{...w,basic:null,advanced:null,heat:null,shots:[],conflict:null});
  const p=byId.get(w.id);
  if(p.teamId!==w.teamId){blocked.add(w.id);p.conflict="Club incompatible entre bloques."}
  if(p.name===p.id&&w.name!==w.id)p.name=w.name;
  return p;
 }
 for(const r of valid("players")?.data||[])get(r.who).basic=r.row;
 for(const r of valid("advancedPlayers")?.data||[])get(r.who).advanced=r.row;
 for(const r of valid("heatmaps")?.data||[])get(r.who).heat={grid:r.grid,total:r.total};
 for(const r of valid("shots")?.data||[])get(r.who).shots.push(r);
 const people=[];
 for(const p of byId.values()){
  const b=p.basic?[{data_type:"players",payload:[p.basic]}]:[];
  const a=p.advanced?[{data_type:"advancedPlayers",payload:{players:[p.advanced]}}]:[];
  const basic=normalizeMatch(m,b,season)[0],advanced=normalizeMatch(m,a,season)[0];
  const conflict=blocked.has(p.id)||basic&&advanced&&basic.minutes!==advanced.minutes;
  const row=conflict?null:normalizeMatch(m,[...b,...a],season)[0]||null;
  // No se publica una combinación si los minutos o la identidad del club discrepan.
  if(conflict&&!p.conflict)p.conflict="Minutos básicos y avanzados discrepantes.";
  people.push({id:p.id,name:p.name,teamId:p.teamId,team:p.teamId===m.home_team_id?m.home_team_name:m.away_team_name,conflict:p.conflict,
   minutes:row?.minutes??null,metrics:METRICS.map(k=>({key:k.key,label:k.label,value:row?.metrics[k.key]??null,definition:row?.metricDefinitions[k.key]??null})),
   heat:blocked.has(p.id)?null:p.heat,shots:blocked.has(p.id)||!valid("shots")?null:p.shots.filter(s=>!s.ownGoal),ownGoals:blocked.has(p.id)||!valid("shots")?null:p.shots.filter(s=>s.ownGoal).length});
 }
 return {season,matchId:m.match_id,people:people.sort((a,b)=>a.team.localeCompare(b.team,"es")||a.name.localeCompare(b.name,"es")),blocks:results.map(({type,status,origin,reason,checkedAt,validationStatus})=>({type,status,origin,reason,checkedAt,validationStatus}))};
}
export function exportValidatedStudy(m,season,results){
 validateRecentMatch(m,season);
 return {schema:"fa360.pitchapi-match-validation-v1",source:"PitchAPI",leagueId:LEAGUE_ID,season,matchId:m.match_id,match:{home_team_id:m.home_team_id,away_team_id:m.away_team_id,home_team_name:m.home_team_name,away_team_name:m.away_team_name},generatedAt:new Date().toISOString(),blocks:results.filter(r=>r.status==="validated").map(r=>({data_type:r.type,match_id:m.match_id,origin:r.origin,source_checked_at:r.checkedAt,payload:r.payload})),note:"Validación de estructura e identidad; no certifica cobertura o exactitud deportiva. Exportación local, no importación en Supabase."};
}
