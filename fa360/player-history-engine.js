// FA360: Trayectoria longitudinal; la identidad es proveedor + ID original.
import {normalizeMatch,aggregatePlayers,metricPer90} from "./player-season-engine.js";
export const HISTORY_SEASONS=Object.freeze(["2025/2026","2026/2027"]);
const validId=v=>typeof v==="string"&&v.trim().length>0;
const key=(...v)=>JSON.stringify(v);
const abort=signal=>{if(signal?.aborted)throw new DOMException("Consulta cancelada","AbortError")};
export function buildPlayerHistory(rows,seasons=HISTORY_SEASONS){
 if(!Array.isArray(rows))throw Error("Registros no válidos.");
 const players=new Map(),seen=new Set(),allowed=new Set(seasons);
 for(const r of rows){
  if(!r||![r.source,r.id,r.teamId,r.matchId].every(validId)||!allowed.has(r.season)||!Number.isFinite(r.minutes)||r.minutes<0)throw Error("Identidad, temporada o minutos no válidos.");
  const matchKey=key(r.source,r.season,r.matchId,r.id);
  if(seen.has(matchKey))throw Error("Duplicado de jugador y partido: "+matchKey);
  seen.add(matchKey);
  const playerKey=key(r.source,r.id),clubKey=key(r.season,r.teamId);
  let p=players.get(playerKey);
  if(!p){p={key:playerKey,id:r.id,source:r.source,name:r.name||r.id,groups:new Map()};players.set(playerKey,p)}
  if(r.name&&p.name.startsWith("Jugador "))p.name=r.name;
  if(!p.groups.has(clubKey))p.groups.set(clubKey,[]);
  p.groups.get(clubKey).push(r);
 }
 return [...players.values()].map(({groups,...p})=>({...p,stints:[...groups.values()].map(g=>aggregatePlayers(g)[0]).sort((a,b)=>a.season.localeCompare(b.season)||a.team.localeCompare(b.team,"es"))}))
  .sort((a,b)=>a.name.localeCompare(b.name,"es")||a.key.localeCompare(b.key));
}
export function observedMetric(p,k){
 const v=p?.metrics?.[k];
 const defs=p.metricDefinitions?.[k];
 return Number.isFinite(v)&&p.coverage?.[k]===p.appearances&&(!defs||defs.length===1)?v:null;
}
export {metricPer90};
export async function loadPlayerHistory(client,{seasons=HISTORY_SEASONS,leagueId="l_1qpFVw",signal,onProgress=()=>{}}={}){
 const rows=[],coverage=[];
 for(const season of seasons){
  abort(signal);
  const audit={season,finished:null,read:0,withBothTeams:0,withRows:0,unreadable:0,status:"unavailable"};
  coverage.push(audit);
  let matches;
  try{matches=(await client.matches(leagueId,season,{signal})).filter(m=>m.status==="finished")}
  catch(e){abort(signal);onProgress({...audit});continue}
  abort(signal);audit.finished=matches.length;onProgress({...audit});
  for(const m of matches){
   abort(signal);
   try{
    const blocks=await client.matchData(m.match_id,{signal});
    abort(signal);
    const valid=normalizeMatch(m,blocks,season);
    rows.push(...valid);audit.read++;
    if(valid.length)audit.withRows++;
    const clubs=new Set(valid.map(r=>r.teamId));
    if(clubs.has(m.home_team_id)&&clubs.has(m.away_team_id))audit.withBothTeams++;
   }catch(e){abort(signal);audit.unreadable++}
   onProgress({...audit});
  }
  audit.status=!audit.withRows?"unavailable":audit.withBothTeams===audit.finished?"observed":"partial";
  onProgress({...audit});
 }
 abort(signal);
 return {players:buildPlayerHistory(rows,seasons),coverage};
}
