// FA360 · Acumulación espacial por identidad original, club y temporada.
// Lectura de almacenamiento autenticado; no solicita nuevas descargas al proveedor.
import {RECENT_SEASONS,validateRecentMatch,readRecentBlocks,buildRecentStudy} from "./player-recent-study-engine.js";
const text=v=>typeof v==="string"&&v.trim().length>0;
const uint=v=>Number.isSafeInteger(v)&&v>=0;
const abort=signal=>{if(signal?.aborted)throw new DOMException("Consulta cancelada","AbortError")};
const venue=(m,clubId)=>m.home_team_id===clubId?"home":"away";
export function clubCalendar(matches,season,clubId){
 if(!RECENT_SEASONS.includes(season)||!text(clubId)||!Array.isArray(matches))throw Error("Selección de temporada o club no válida.");
 const seen=new Set(),out=[];
 for(const m of matches){
  validateRecentMatch(m,season);
  if(seen.has(m.match_id))throw Error("Partido duplicado en el calendario.");
  seen.add(m.match_id);
  if([m.home_team_id,m.away_team_id].includes(clubId))out.push(m);
 }
 if(!out.length)throw Error("No hay partidos finalizados almacenados del club seleccionado.");
 return out;
}
function fixture(m,clubId){
 const side=venue(m,clubId);
 return {matchId:m.match_id,venue:side,club:side==="home"?m.home_team_name:m.away_team_name,opponent:side==="home"?m.away_team_name:m.home_team_name,date:m.date??m.match_date??m.kickoff_utc??null};
}
export function compactMatchSpatial(m,season,clubId,blocks){
 validateRecentMatch(m,season);
 if(![m.home_team_id,m.away_team_id].includes(clubId))throw Error("Encuentro ajeno al club.");
 const audited=readRecentBlocks(m,blocks,season),study=buildRecentStudy(m,season,audited);
 const hasShotList=audited.some(b=>b.type==="shots"&&b.status==="validated"&&b.data.length>0);
 const people=[];
 for(const p of study.people.filter(p=>p.teamId===clubId)){
  const heat=p.heat?.total>0?p.heat:null;
  // A list with no shots at all does not certify a zero for any individual.
  // A player with positive exposure and no attributed shots in a nonempty
  // match list has an observed zero, not an official certified season zero.
  const shots=Array.isArray(p.shots)&&(p.shots.length>0||p.ownGoals>0||hasShotList&&p.minutes>0)?p.shots:null;
  const inconsistent=p.minutes===0&&(heat!==null||(shots?.length??0)>0||p.ownGoals>0);
  const conflict=p.conflict||(inconsistent?"Acciones atribuidas con cero minutos.":null);
  if(p.minutes===0&&!conflict)continue; // No atribuir una aparición a un suplente sin exposición.
  if(p.minutes===null&&!heat&&!(shots?.length>0)&&!p.ownGoals&&!conflict)continue;
  people.push({id:p.id,name:p.name,minutes:conflict?null:p.minutes,conflict,
   heat:conflict?null:heat,shots:conflict?null:shots?.map(s=>({id:s.id,matchId:m.match_id,loc:s.loc,xg:s.xg,minute:s.minute,added:s.added,result:s.result,onTarget:s.onTarget}))??null,
   ownGoals:conflict||shots===null?null:p.ownGoals});
 }
 return {...fixture(m,clubId),state:"read",blocks:Object.fromEntries(study.blocks.map(b=>[b.type,b.status])),people};
}
export async function loadClubSpatialSeason(client,{season,clubId,matches,signal,onProgress=()=>{}}={}){
 if(typeof client?.matchData!=="function")throw Error("Falta cliente de lectura autorizada.");
 const calendar=clubCalendar(matches,season,clubId);
 const fixtures=[];let stopped=null;
 for(const m of calendar){
  abort(signal);
  onProgress({done:fixtures.length,total:calendar.length,matchId:m.match_id});
  if(stopped){fixtures.push({...fixture(m,clubId),state:"unread",error:stopped,blocks:null,people:[]});continue}
  try{
   const blocks=await client.matchData(m.match_id,{signal});
   abort(signal);
   fixtures.push(compactMatchSpatial(m,season,clubId,blocks));
  }catch(e){
   abort(signal);
   const error=String(e.message||e);
   fixtures.push({...fixture(m,clubId),state:"failed",error,blocks:null,people:[]});
   if([401,403,429].includes(e.status)||/HTTP\s+(401|403|429)\b/.test(error))stopped="Lectura detenida por autenticación, permisos o límite de servicio.";
  }
 }
 abort(signal);
 onProgress({done:fixtures.length,total:calendar.length,matchId:null});
 return {schema:"fa360.club-spatial-sample-v1",source:"PitchAPI · Supabase",season,clubId,club:fixtures[0].club,consultedAt:new Date().toISOString(),fixtures,stopped};
}
export function summarizeClubSpatial(sample,filter="all"){
 if(sample?.schema!=="fa360.club-spatial-sample-v1"||!RECENT_SEASONS.includes(sample.season)||!text(sample.clubId)||!Array.isArray(sample.fixtures)||!["all","home","away"].includes(filter))throw Error("Muestra espacial o filtro no válido.");
 const seen=new Set(),players=new Map();
 const fixtures=sample.fixtures.filter(f=>filter==="all"||f.venue===filter);
 for(const f of fixtures){
  if(!text(f.matchId)||seen.has(f.matchId)||!["home","away"].includes(f.venue)||!["read","failed","unread"].includes(f.state)||!Array.isArray(f.people))throw Error("Encuentro duplicado o informe inválido.");
  seen.add(f.matchId);
  if(f.state!=="read"){if(f.people.length)throw Error("Lectura fallida con datos publicados.");continue}
  const ids=new Set();
  for(const p of f.people){
   if(!text(p.id)||ids.has(p.id))throw Error("Identidad individual duplicada.");
   ids.add(p.id);
   let a=players.get(p.id);
   if(!a){a={id:p.id,name:p.name,team:sample.club,teamId:sample.clubId,observedMatches:0,knownMinutes:0,minutesUnknown:0,conflicts:0,heatMatches:0,heatMinutes:0,heatMinutesUnknown:0,shotMatches:0,shotMinutes:0,shotMinutesUnknown:0,grid:Array(192).fill(0),shots:[],ownGoals:0,matchRows:[]};players.set(p.id,a)}
   if(p.conflict){a.conflicts++;a.matchRows.push({matchId:f.matchId,date:f.date,opponent:f.opponent,venue:f.venue,conflict:p.conflict,minutes:null,heatActions:null,shots:null});continue}
   a.observedMatches++;
   const mins=typeof p.minutes==="number"&&Number.isFinite(p.minutes)&&p.minutes>0?p.minutes:null;
   if(mins===null)a.minutesUnknown++;else a.knownMinutes+=mins;
   if(p.heat!==null){
    if(!Array.isArray(p.heat.grid)||p.heat.grid.length!==192||!p.heat.grid.every(uint)||!uint(p.heat.total)||p.heat.total<=0||p.heat.grid.reduce((x,y)=>x+y,0)!==p.heat.total)throw Error("Cuadrícula individual inconsistente.");
    a.heatMatches++;if(mins===null)a.heatMinutesUnknown++;else a.heatMinutes+=mins;
    p.heat.grid.forEach((v,i)=>{a.grid[i]+=v;if(!uint(a.grid[i]))throw Error("Recuento acumulado fuera de rango.")});
   }
   if(p.shots!==null){
    if(!Array.isArray(p.shots)||!uint(p.ownGoals))throw Error("Registro de remates inconsistente.");
    a.shotMatches++;if(mins===null)a.shotMinutesUnknown++;else a.shotMinutes+=mins;
    const shotIds=new Set();
    for(const s of p.shots){
     if(s.matchId!==f.matchId||!text(s.id)||shotIds.has(s.id))throw Error("Remate duplicado o ajeno al encuentro.");
     shotIds.add(s.id);a.shots.push(s);
    }
    a.ownGoals+=p.ownGoals;
   }
   a.matchRows.push({matchId:f.matchId,date:f.date,opponent:f.opponent,venue:f.venue,minutes:mins,heatActions:p.heat?.total??null,shots:p.shots?.length??null,conflict:null});
  }
 }
 const list=[...players.values()].map(a=>{
  const heatTotal=a.grid.reduce((x,y)=>x+y,0);
  if(!uint(heatTotal))throw Error("Total acumulado fuera de rango.");
  return {...a,heat:a.heatMatches?{grid:a.grid,total:heatTotal}:null,shots:a.shotMatches?a.shots:null,ownGoals:a.shotMatches?a.ownGoals:null,
   heatPer90:a.heatMatches&&a.heatMinutes>0&&!a.heatMinutesUnknown?90*heatTotal/a.heatMinutes:null,
   shotsPer90:a.shotMatches&&a.shotMinutes>0&&!a.shotMinutesUnknown?90*a.shots.length/a.shotMinutes:null};
 }).sort((a,b)=>a.name.localeCompare(b.name,"es")||a.id.localeCompare(b.id));
 return {season:sample.season,club:sample.club,clubId:sample.clubId,consultedAt:sample.consultedAt,filter,fixtures,players:list,
  coverage:{stored:fixtures.length,read:fixtures.filter(f=>f.state==="read").length,failed:fixtures.filter(f=>f.state==="failed").length,unread:fixtures.filter(f=>f.state==="unread").length,heatBlocks:fixtures.filter(f=>f.state==="read"&&f.blocks?.heatmaps==="validated").length,shotBlocks:fixtures.filter(f=>f.state==="read"&&f.blocks?.shots==="validated").length}};
}
