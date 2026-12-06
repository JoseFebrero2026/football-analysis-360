// FA360 · Comparación espacial descriptiva de dos identidades PitchAPI.
import {loadClubSpatialSeason,summarizeClubSpatial} from "./player-season-spatial-engine.js";
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const positive=v=>finite(v)&&v>0;
const id=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{1,120}$/.test(v);
const validSource=s=>s?.schema==="fa360.club-spatial-sample-v1"&&s.source==="PitchAPI · Supabase";
const empty=()=>Array(192).fill(0);
export async function loadSpatialPair(client,{season,clubA,clubB,matches,signal,onProgress=()=>{}}={}){
 if(!clubA||!clubB||typeof client?.matchData!=="function")throw Error("Selecciona dos clubes y un cliente autorizado.");
 // Same calendar session, same match response for overlapping fixtures. No provider recovery.
 const cache=new Map();
 const reader={matchData:async (matchId,options)=>{
  if(cache.has(matchId))return cache.get(matchId);
  const blocks=await client.matchData(matchId,options);
  cache.set(matchId,blocks);return blocks;
 }};
 const a=await loadClubSpatialSeason(reader,{season,clubId:clubA,matches,signal,onProgress:p=>onProgress({...p,club:clubA,side:"A"})});
 if(clubA===clubB)return {a,b:a,season,source:a.source};
 if(a.stopped)throw Error("Lectura detenida antes de consultar el segundo club: "+a.stopped);
 const b=await loadClubSpatialSeason(reader,{season,clubId:clubB,matches,signal,onProgress:p=>onProgress({...p,club:clubB,side:"B"})});
 return {a,b,season,source:a.source};
}
function covered(p,key){return !!p&&!p.conflict&&(key==="heat"?p.heat?.total>0:Array.isArray(p.shots))}
function commonIds(a,b,idA,idB,key){
 const set=new Set(a.filter(f=>f.state==="read"&&covered(f.people.find(p=>p.id===idA),key)).map(f=>f.matchId));
 return new Set(b.filter(f=>f.state==="read"&&set.has(f.matchId)&&covered(f.people.find(p=>p.id===idB),key)).map(f=>f.matchId));
}
function observed(summary,id,key,ids){
 const p=summary.players.find(x=>x.id===id);
 const grid=empty();let total=0,located=0,minutes=0,unknown=0,records=0;
 for(const f of summary.fixtures){
  if(f.state!=="read"||(ids&&!ids.has(f.matchId)))continue;
  const r=f.people.find(x=>x.id===id);
  if(!covered(r,key))continue;
  records++;
  if(positive(r.minutes))minutes+=r.minutes;else unknown++;
  if(key==="heat"){
   r.heat.grid.forEach((v,i)=>{grid[i]+=v});total+=r.heat.total;located+=r.heat.total;
  }else{
   total+=r.shots.length;
   for(const s of r.shots){
    if(!Array.isArray(s.loc)||s.loc.length!==2||!s.loc.every(finite)||s.loc[0]>105||s.loc[1]>68)continue;
    const x=Math.min(15,Math.floor(s.loc[0]*16/105)),y=Math.min(11,Math.floor(s.loc[1]*12/68));
    grid[y*16+x]++;located++;
   }
  }
 }
 if(!grid.every(Number.isSafeInteger)||!Number.isSafeInteger(total))throw Error("Recuento espacial no válido.");
 return {id,name:p.name,club:summary.club,clubId:summary.clubId,observedMatches:p.observedMatches,conflicts:p.conflicts,records,minutes:minutes||null,unknown,raw:records?grid:null,total:records?total:null,located:records?located:null};
}
function normalize(p,mode,key){
 if(!p.records)return {...p,values:null,reason:"Sin partidos con dato espacial en la selección."};
 if(mode==="share"){
  if(!p.located)return {...p,values:null,reason:p.total===0?"Cero remates observados; distribución porcentual indefinida.":"Sin acciones con coordenadas."};
  return {...p,values:p.raw.map(x=>100*x/p.located),reason:null};
 }
 if(!positive(p.minutes)||p.unknown)return {...p,values:null,reason:"Minutos incompletos para los partidos de este indicador."};
 if(key==="shots"&&p.located!==p.total)return {...p,values:null,reason:"No todos los remates observados tienen coordenadas."};
 return {...p,values:p.raw.map(x=>90*x/p.minutes),reason:null};
}
export function compareSpatialPair(pair,{playerA,playerB,venue="all",mode="share",common=false}={}){
 if(!validSource(pair?.a)||!validSource(pair?.b)||pair.a.season!==pair.b.season||pair.season!==pair.a.season||pair.source!==pair.a.source||pair.a.source!==pair.b.source)throw Error("Fuente o temporada incompatible.");
 if(!id(playerA)||!id(playerB)||playerA===playerB||!["share","per90"].includes(mode)||!["all","home","away"].includes(venue))throw Error("Selecciona dos futbolistas distintos y un filtro válido.");
 if(common&&pair.a.clubId!==pair.b.clubId)throw Error("Partidos comunes disponible solo para compañeros del mismo club.");
 const a=summarizeClubSpatial(pair.a,venue),b=summarizeClubSpatial(pair.b,venue);
 if(!a.players.some(p=>p.id===playerA)||!b.players.some(p=>p.id===playerB))throw Error("Jugador no observado en la condición seleccionada.");
 const metrics=["heat","shots"].map(key=>{
  const ids=common?commonIds(a.fixtures,b.fixtures,playerA,playerB,key):null;
  const x=normalize(observed(a,playerA,key,ids),mode,key),y=normalize(observed(b,playerB,key,ids),mode,key);
  const comparable=x.values!==null&&y.values!==null;
  // A single shared scale; zero is a valid frequency, not an imputed missing value.
  const maximum=comparable?Math.max(...x.values,...y.values):null;
  return {key,players:[x,y],comparable,maximum,commonMatches:ids===null?null:ids.size};
 });
 return {season:a.season,source:pair.source,venue,mode,common,coverage:[{club:a.club,...a.coverage},{club:b.club,...b.coverage}],metrics};
}
