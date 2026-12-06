// FA360 · Normalización de estadísticas de PitchAPI almacenadas en Supabase.
// No inventa ceros: null indica dato ausente. Fuente y temporada quedan separadas.
export const METRICS=Object.freeze([
 {key:"goals",label:"Goles",group:"Finalización"},
 {key:"assists",label:"Asistencias",group:"Creación"},
 {key:"xg",label:"xG",group:"Finalización"},
 {key:"xa",label:"xA",group:"Creación"},
 {key:"shots",label:"Tiros",group:"Finalización"},
 {key:"chances",label:"Ocasiones creadas",group:"Creación"},
 {key:"passes",label:"Pases",group:"Distribución"},
 {key:"keyPasses",label:"Pases clave",group:"Creación"},
 {key:"progressivePasses",label:"Pases progresivos",group:"Distribución"},
 {key:"progressiveCarries",label:"Conducciones progresivas",group:"Progresión"},
 {key:"tackles",label:"Entradas",group:"Defensa"},
 {key:"interceptions",label:"Intercepciones",group:"Defensa"},
 {key:"recoveries",label:"Recuperaciones",group:"Defensa"},
 {key:"touches",label:"Toques",group:"Participación"}
]);
const isObj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const number=x=>typeof x==="number"&&Number.isFinite(x)?x:null;
const s=x=>typeof x==="string"?x.trim():"";
const pick=(o,path)=>path.reduce((a,k)=>a?.[k],o);
const pickNumber=(o,path)=>number(pick(o,path));
const BASIC=Object.freeze({
 goals:"Goals",assists:"Assists",xg:"Expected goals (xG)",xa:"Expected assists (xA)",
 shots:"Total shots",chances:"Chances created",
 interceptions:"Interceptions",tackles:"Tackles",recoveries:"Recoveries",touches:"Touches"
});
const ADV=Object.freeze({
 assists:["passing","assists"],chances:["creation","chances_created"],
 passes:["passing","passes"],keyPasses:["passing","key_passes"],
 progressivePasses:["passing","progressive_passes"],
 progressiveCarries:["carrying","progressive_carries"],
 tackles:["defending","tackles"],interceptions:["defending","interceptions"]
});
function basicStat(row,label){
 if(!isObj(row)||!Array.isArray(row.stats))return null;
 const matches=row.stats.flatMap(section=>{
  const stats=section?.stats;
  if(!isObj(stats))return [];
  const item=stats[label];
  return item?[item]:[];
 });
 if(!matches.length)return null;
 const nums=matches.map(item=>number(item?.stat?.value)).filter(x=>x!==null);
 return nums.length?nums[0]:null; // Do not sum duplicate display groups.
}
function identity(row){
 const p=row?.player;
 const id=s(p?.id);
 return /^p_[A-Za-z0-9]+$/.test(id)?{id,name:s(p?.name),shirt:number(p?.shirt_number)}:null;
}
export function normalizeMatch(match,blocks,season="2025/2026"){
 if(!match||typeof match.match_id!=="string"||!Array.isArray(blocks))throw Error("Partido o bloques no válidos.");
 const data=new Map(blocks.map(x=>[x?.data_type,x?.payload]));
 const basics=Array.isArray(data.get("players"))?data.get("players"):[];
 const advanced=data.get("advancedPlayers");
 const adv=Array.isArray(advanced?.players)?advanced.players:[];
 const heat=data.get("heatmaps");
 const heatPlayers=Array.isArray(heat?.players)?heat.players:[];
 const map=new Map();
 function record(row){
  const who=identity(row);
  if(!who)return null;
  let p=map.get(who.id);
  if(!p){
   p={id:who.id,name:who.name||"Jugador "+who.id,teamId:s(row.team_id||row.team?.id),shirt:who.shirt,
    matches:new Set(),minutes:null,metrics:{},metricDefinitions:{},heatmapCount:0,advanced:false,basic:false};
   map.set(who.id,p);
  }else{
   if(who.name&&p.name.startsWith("Jugador "))p.name=who.name;
   if(!p.teamId)p.teamId=s(row.team_id||row.team?.id);
  }
  return p;
 }
 for(const row of basics){
  const p=record(row);if(!p)continue;
  p.basic=true;p.matches.add(match.match_id);
  const mins=basicStat(row,"Minutes played");
  if(mins!==null&&mins>=0)p.minutes=mins;
  for(const [key,label] of Object.entries(BASIC)){
   const v=basicStat(row,label);
   if(v!==null&&v>=0){p.metrics[key]=v;p.metricDefinitions[key]="PitchAPI:basic:"+label;}
  }
  const accuratePasses=Array.isArray(row?.stats)?row.stats.map(section=>section?.stats?.["Accurate passes"]?.stat).find(x=>x&&number(x.total)!==null):null;
  if(accuratePasses&&number(accuratePasses.total)>=0){p.metrics.passes=number(accuratePasses.total);p.metricDefinitions.passes="PitchAPI:basic:Accurate passes.total";}
 }
 for(const row of adv){
  const p=record(row);if(!p)continue;
  p.advanced=true;p.matches.add(match.match_id);
  const minutes=number(row.minutes_played);
  if(minutes!==null&&minutes>=0)p.minutes=minutes;
  for(const [key,path] of Object.entries(ADV)){
   if(p.metrics[key]!==undefined)continue; // basic, when present, stays primary
   const v=pickNumber(row,path);
   if(v!==null&&v>=0){p.metrics[key]=v;p.metricDefinitions[key]="PitchAPI:advanced:"+path.join(".");}
  }
 }
 for(const row of heatPlayers){
  const p=map.get(s(row?.player?.id));
  if(p&&Array.isArray(row.cells))p.heatmapCount=row.cells.length;
 }
 const teams=new Map([[s(match.home_team_id),s(match.home_team_name)],[s(match.away_team_id),s(match.away_team_name)]]);
 return [...map.values()].filter(p=>p.minutes!==null&&p.minutes>=0&&teams.has(p.teamId)).map(p=>({
   id:p.id,name:p.name,teamId:p.teamId,team:teams.get(p.teamId),shirt:p.shirt,
   season,source:"PitchAPI",matchId:match.match_id,minutes:p.minutes,metrics:p.metrics,metricDefinitions:p.metricDefinitions,
   heatmapAvailable:p.heatmapCount>0,fromBasic:p.basic,fromAdvanced:p.advanced
 }));
}
export function aggregatePlayers(matchRows){
 if(!Array.isArray(matchRows))throw Error("Datos no válidos.");
 const byId=new Map(),seen=new Set();
 for(const r of matchRows){
  const key=[r.source,r.season,r.matchId,r.id].join("|");
  if(seen.has(key))throw Error("Duplicado de jugador y partido: "+key);
  seen.add(key);
  const globalKey=[r.source,r.season,r.id].join("|");
  let p=byId.get(globalKey);
  if(!p){
   p={id:r.id,name:r.name,team:r.team,teamId:r.teamId,season:r.season,source:r.source,
    appearances:0,minutes:0,metrics:{},coverage:{},metricDefinitions:{},matches:0,hasHeatmap:0,teams:[]};
   byId.set(globalKey,p);
  }
  p.appearances++;p.minutes+=r.minutes;p.matches++;if(r.heatmapAvailable)p.hasHeatmap++;
  if(!p.teams.some(t=>t.id===r.teamId))p.teams.push({id:r.teamId,name:r.team});
  p.team=p.teams.map(t=>t.name).join(" / ");
  if(r.name&&p.name.startsWith("Jugador "))p.name=r.name;
  for(const metric of METRICS){
   const value=number(r.metrics?.[metric.key]);
   if(value===null)continue; // Unreported is never zero.
   if(metric.key==="xg"||metric.key==="xa"){} // same additive game-based convention
   if(value<0)continue;
   p.metrics[metric.key]=(p.metrics[metric.key]??0)+value;
   p.coverage[metric.key]=(p.coverage[metric.key]??0)+1;
   const defs=p.metricDefinitions[metric.key]??(p.metricDefinitions[metric.key]=[]);
   const def=r.metricDefinitions?.[metric.key]??null;
   if(!defs.includes(def))defs.push(def);
  }
 }
 return [...byId.values()].sort((a,b)=>a.team.localeCompare(b.team)||a.name.localeCompare(b.name));
}
export function metricPer90(p,key){
 const v=number(p?.metrics?.[key]);
 const coverage=p?.coverage?.[key]??0;
 if(v===null||p.minutes<=0||coverage!==p.appearances)return null;
 const defs=p.metricDefinitions?.[key];
 if(defs&&(defs.length!==1))return null; // No sumar definiciones diferentes.
 return 90*v/p.minutes;
}
export function compareScale(players,keys){
 const selected=keys.map(key=>{
  const observed=players.map(p=>metricPer90(p,key)).filter(v=>v!==null);
  const max=observed.length?Math.max(...observed):null;
  return {key,max,known:observed.length,comparable:observed.length===players.length&&max!==null&&max>0};
 });
 return selected;
}
