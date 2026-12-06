// FA360 · Solo lectura: contraste de calendario PitchAPI con la copia privada.
// No inventa IDs; no ejecuta importCalendar ni importa bloques.
import {ISL_2526_REFERENCE,reconcileOfficialCalendar,officialClubName} from "./isl-official-calendar-engine.js";
const REF=ISL_2526_REFERENCE, MID=/^m_[A-Za-z0-9]{6}$/,TID=/^t_[A-Za-z0-9]{6}$/;
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const text=v=>typeof v==="string"&&v.trim().length>0;
const score=v=>Number.isSafeInteger(v)&&v>=0?v:null;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))?v:null;
const checkAbort=signal=>{if(signal?.aborted)throw new DOMException("Consulta cancelada","AbortError")};
export function normalizeProviderCalendar(response){
 if(!record(response)||response.error||response.action!==undefined&&response.action!=="matches"||response.leagueId!==undefined&&response.leagueId!==REF.leagueId||response.season!==undefined&&response.season!==REF.season)throw Error("Respuesta de calendario del proveedor incompatible.");
 const data=response.data;
 if(record(data)&&(data.league_id!==undefined&&data.league_id!==REF.leagueId||data.season!==undefined&&data.season!==REF.season||data.nextOffset!=null))throw Error("Ámbito o paginación del calendario del proveedor no acreditados.");
 const raw=Array.isArray(data)?data:record(data)&&Array.isArray(data.matches)?data.matches:null;
 if(!raw)throw Error("Formato de calendario PitchAPI no reconocido; no se presume ausencia de partidos.");
 const seen=new Set(),matches=[],nonFinal=[];
 for(const m of raw){
  if(!record(m)||!MID.test(m.id||"")||seen.has(m.id)||!text(m.status)||!record(m.home_team)||!record(m.away_team)||!TID.test(m.home_team.id||"")||!TID.test(m.away_team.id||"")||m.home_team.id===m.away_team.id||!text(m.home_team.name)||!text(m.away_team.name)||m.league?.id!==undefined&&m.league.id!==REF.leagueId||m.league_id!==undefined&&m.league_id!==REF.leagueId||m.season!==undefined&&m.season!==REF.season)throw Error("Registro PitchAPI inválido, duplicado o ajeno a la consulta. No se genera un plan parcial.");
  seen.add(m.id);
  const x={match_id:m.id,status:m.status,season:REF.season,league_id:REF.leagueId,home_team_id:m.home_team.id,away_team_id:m.away_team.id,home_team_name:m.home_team.name,away_team_name:m.away_team.name,match_date:date(m.date),score_home:score(m.score_home),score_away:score(m.score_away)};
  if(m.status==="finished")matches.push(x);else nonFinal.push(x);
 }
 return {matches,nonFinal,returned:raw.length,updatedAt:typeof response.updatedAt==="string"&&Number.isFinite(Date.parse(response.updatedAt))?response.updatedAt:null,quotaRemaining:Number.isSafeInteger(response.quotaRemaining)&&response.quotaRemaining>=0?response.quotaRemaining:null};
}
export function compareStoredProvider(stored,response){
 if(!Array.isArray(stored))throw Error("Calendario almacenado inválido.");
 const ids=new Map();
 for(const m of stored){if(!record(m)||!text(m.match_id)||ids.has(m.match_id)||m.league_id!==undefined&&m.league_id!==REF.leagueId||m.season!==undefined&&m.season!==REF.season||!text(m.status))throw Error("Identidad, estado o ámbito del calendario almacenado incompatible.");ids.set(m.match_id,m)}
 const current=normalizeProviderCalendar(response);
 const local=reconcileOfficialCalendar(stored.filter(m=>m.status==="finished"),REF.season);
 const provider=reconcileOfficialCalendar(current.matches,REF.season);
 const byProvider=new Map(current.matches.map(m=>[m.match_id,m]));
 const byClub=new Map(),byId=new Map();
 for(const m of [...stored.filter(x=>x.status==="finished"),...current.matches]){
  for(const [name,id] of [[m.home_team_name,m.home_team_id],[m.away_team_name,m.away_team_id]]){
   const club=officialClubName(name);
   if(!club||!text(id))continue;
   if(!byClub.has(club))byClub.set(club,new Set());byClub.get(club).add(id);
   if(!byId.has(id))byId.set(id,new Set());byId.get(id).add(club);
  }
 }
 const identityIssues=[...byClub].filter(([,v])=>v.size!==1).map(([name])=>"IDs diferentes para "+name).concat([...byId].filter(([,v])=>v.size!==1).map(([id])=>"ID de club ambiguo: "+id));
 const clean=local.clean&&provider.clean&&identityIssues.length===0;
 const compatible=(a,b)=>a.home_team_id===b.home_team_id&&a.away_team_id===b.away_team_id&&officialClubName(a.home_team_name)===officialClubName(b.home_team_name)&&officialClubName(a.away_team_name)===officialClubName(b.away_team_name);
 const rows=local.pairs.map((l,i)=>{
  const p=provider.pairs[i];
  const a=l.ids,b=p.ids,match=b.length===1?byProvider.get(b[0]):null;
  let state;
  if(a.length>1||b.length>1)state="review";
  else if(a.length===1&&b.length===1)state=a[0]===b[0]&&compatible(ids.get(a[0]),match)?"same":"review";
  else if(a.length===1)state="storedOnly";
  else if(b.length===1)state=clean&&!ids.has(b[0])?"candidate":"review";
  else state="notLocated";
  return {clubA:l.clubA,clubB:l.clubB,storedIds:a,providerIds:b,state,providerMatch:match?{id:match.match_id,home:match.home_team_name,away:match.away_team_name,date:match.match_date,homeGoals:match.score_home,awayGoals:match.score_away}:null};
 });
 // Any cross-source disagreement is reason to review before considering writes.
 const review=rows.some(r=>r.state==="review");
 const candidates=clean&&!review?rows.filter(r=>r.state==="candidate").map(r=>r.providerMatch):[];
 return {schema:"fa360.isl-calendar-recovery-preview-v1",season:REF.season,leagueId:REF.leagueId,official:REF.expected,stored:local,provider,providerReturned:current.returned,providerNonFinal:current.nonFinal.length,providerUpdatedAt:current.updatedAt,quotaRemaining:current.quotaRemaining,storedNonFinal:stored.length-local.stored,identityIssues,rows,candidates,clean:clean&&!review};
}
export async function inspectCalendarSources(client,providerRequest,{signal,onProgress=()=>{}}={}){
 if(typeof client?.matches!=="function"||typeof providerRequest!=="function")throw Error("No hay sesión de consulta autorizada.");
 checkAbort(signal);onProgress("Leyendo calendario almacenado…");
 const stored=await client.matches(REF.leagueId,REF.season,{signal});
 checkAbort(signal);onProgress("Consultando calendario PitchAPI (una solicitud)…");
 const response=await providerRequest({action:"matches",leagueId:REF.leagueId,season:REF.season},signal);
 checkAbort(signal);
 return compareStoredProvider(stored,response);
}
