// FA360 Semantic Inspection v1.0. Stored PitchAPI data only; no invented metrics.
// Schema inspection is not equivalent to independent statistical validation.
export const BLOCK_TYPES = Object.freeze([
 "stats","lineups","players","shots","heatmaps","network","advanced","advancedPlayers","momentum"
]);
const obj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const populated=x=>Array.isArray(x)?x.length>0:obj(x)?Object.keys(x).length>0:(typeof x==="string"?x.trim().length>0:x!==null&&x!==undefined);
const pId=item=>{
 if(!obj(item))return null;
 const candidates=[item.player_id,item.playerId,item.player?.id,item.player?.player_id,item.id];
 return candidates.find(v=>typeof v==="string"&&/^p_[A-Za-z0-9]+$/.test(v))||null;
};
function describe(value){
 if(Array.isArray(value))return {type:"array",count:value.length};
 if(obj(value))return {type:"object",keys:Object.keys(value).slice(0,20)};
 return {type:value===null?"null":typeof value};
}
function scanNumericPaths(items,limit=70){
 if(!Array.isArray(items))return [];
 const map=new Map();
 function walk(value,path,seen,depth){
  if(map.size>220||depth>5||value===null||value===undefined)return;
  if(finite(value)){
   const current=seen.get(path);
   if(current){current.count++; if(current.examples.length<2&&!current.examples.includes(value))current.examples.push(value)}
   else seen.set(path,{count:1,examples:[value]});
   return;
  }
  if(Array.isArray(value)){for(const x of value.slice(0,15))walk(x,path+"[]",seen,depth+1);return}
  if(obj(value)){for(const [k,v] of Object.entries(value).slice(0,80))walk(v,path?path+"."+k:k,seen,depth+1)}
 }
 for(const item of items.slice(0,60)){
  const seen=new Map();walk(item,"",seen,0);
  for(const [path,data] of seen){
   if(!path||/^(id|match_id|player_id|team_id|player\.id|team\.id)$/.test(path))continue;
   if(!map.has(path))map.set(path,{path,playersWithValue:0,example:[],count:0});
   const target=map.get(path);
   target.playersWithValue++;
   target.count+=data.count;
   for(const v of data.examples){if(target.example.length<2&&!target.example.includes(v))target.example.push(v)}
  }
 }
 return [...map.values()].sort((a,b)=>b.playersWithValue-a.playersWithValue||a.path.localeCompare(b.path)).slice(0,limit);
}
function sharedIdCount(a,b){
 const idsA=new Set(a.map(pId).filter(Boolean)),idsB=new Set(b.map(pId).filter(Boolean));
 if(!idsA.size||!idsB.size)return null;
 return {first:idsA.size,second:idsB.size,shared:[...idsA].filter(id=>idsB.has(id)).length};
}
export function auditStoredMatch(matchId,rows){
 if(typeof matchId!=="string"||!/^m_[A-Za-z0-9]{6}$/.test(matchId)||!Array.isArray(rows)){
  throw Error("Id de partido o registros no validos");
 }
 const blockMap=new Map(rows.map(row=>[row?.data_type,row]));
 const present=BLOCK_TYPES.filter(key=>blockMap.has(key));
 const missing=BLOCK_TYPES.filter(key=>!blockMap.has(key));
 const empty=present.filter(key=>!populated(blockMap.get(key).payload));
 const mismatches=present.filter(key=>{
  const p=blockMap.get(key).payload;
  return obj(p)&&p.match_id!=null&&p.match_id!==matchId;
 });
 const players=blockMap.get("players")?.payload;
 const advanced=blockMap.get("advancedPlayers")?.payload;
 const heatmap=blockMap.get("heatmaps")?.payload;
 const advPlayers=obj(advanced)&&Array.isArray(advanced.players)?advanced.players:[];
 const heatPlayers=obj(heatmap)&&Array.isArray(heatmap.players)?heatmap.players:[];
 const frame=obj(heatmap)&&obj(heatmap.grid)?heatmap.grid.frame:null;
 return {
  matchId,
  blocks:BLOCK_TYPES.map(key=>({
   type:key,present:blockMap.has(key),nonempty:blockMap.has(key)&&populated(blockMap.get(key).payload),
   status:blockMap.get(key)?.validation_status??null,shape:describe(blockMap.get(key)?.payload)
  })),
  missing,empty,matchIdMismatches:mismatches,
  players:{count:Array.isArray(players)?players.length:null,
   idExamples:Array.isArray(players)?players.map(pId).filter(Boolean).slice(0,3):[],
   shapeExample:Array.isArray(players)&&players.length?describe(players[0]):null,
   numericFields:scanNumericPaths(players)},
  advancedPlayers:{count:Array.isArray(advPlayers)?advPlayers.length:null,
   shapeExample:advPlayers.length?describe(advPlayers[0]):null,
   numericFields:scanNumericPaths(advPlayers)},
  heatmaps:{frame:typeof frame==="string"?frame:null,
   grid:describe(obj(heatmap)?heatmap.grid:null),
   teams:obj(heatmap)&&Array.isArray(heatmap.teams)?heatmap.teams.length:null,
   players:heatPlayers.length,
   playerShapeExample:heatPlayers.length?describe(heatPlayers[0]):null},
  joins:{
   basicAdvanced:Array.isArray(players)?sharedIdCount(players,advPlayers):null,
   basicHeat:Array.isArray(players)?sharedIdCount(players,heatPlayers):null
  }
 };
}
export function summariseAudits(audits){
 if(!Array.isArray(audits)||!audits.length)throw Error("Faltan muestras");
 const result={
  source:"PitchAPI blocks saved in Supabase; viewed through pitch-read",
  season:"2025/2026",
  matches:audits.length,
  presentAll:audits.filter(x=>x.missing.length===0&&x.empty.length===0).length,
  inconsistentMatchIds:audits.flatMap(x=>x.matchIdMismatches.map(type=>x.matchId+"/"+type)),
  heatmapFrames:[...new Set(audits.map(x=>x.heatmaps.frame??"unknown"))],
  basicPlayerCount:audits.map(x=>({matchId:x.matchId,count:x.players.count})),
  advancedPlayerCount:audits.map(x=>({matchId:x.matchId,count:x.advancedPlayers.count})),
  joins:audits.map(x=>({matchId:x.matchId,...x.joins})),
  numericFieldsPlayers:[...new Set(audits.flatMap(x=>x.players.numericFields.map(f=>f.path)))].sort(),
  numericFieldsAdvanced:[...new Set(audits.flatMap(x=>x.advancedPlayers.numericFields.map(f=>f.path)))].sort(),
  statisticalValidation:"PENDING — keys, units, denominators, player identity and cross-match comparability require a separate check."
 };
 return result;
}
