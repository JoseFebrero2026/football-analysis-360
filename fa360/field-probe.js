// FA360 field schema profiler v1.0: read-only, structural details only.
// Do not transmit full player data, sessions or provider tokens.
const isObj=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const numericString=x=>typeof x==="string"&&x.trim()!==""&&/^[+-]?\d+(?:[.,]\d+)?\s*%?$/.test(x.trim());
const risky=x=>/(password|secret|authorization|access.?token|refresh.?token|api.?key|email|phone|address)/i.test(x);
function classify(value){
 if(value===null)return "null";
 if(Array.isArray(value))return "array";
 if(isObj(value))return "object";
 if(typeof value==="number")return Number.isFinite(value)?"number":"nonfinite";
 if(numericString(value))return "numeric_text";
 return typeof value;
}
export function profileArray(items,limit=110){
 if(!Array.isArray(items))return {type:classify(items),count:null,fields:[]};
 const paths=new Map();
 function walk(v,path,depth,seen){
  if(depth>7||!path||paths.size>250||risky(path))return;
  const type=classify(v);
  if(!seen.has(path))seen.set(path,new Set());
  seen.get(path).add(type);
  if(!paths.has(path))paths.set(path,{path,types:new Set(),records:0,examples:[]});
  const rec=paths.get(path);
  rec.types.add(type);
  if(type==="number"||type==="numeric_text"){
    const e=type==="number"?v:String(v).trim();
    if(rec.examples.length<2&&!rec.examples.includes(e))rec.examples.push(e);
  }
  if(isObj(v)){
   for(const [k,val] of Object.entries(v).slice(0,100)){
    if(risky(k))continue;
    walk(val,path+"."+k,depth+1,seen);
   }
  }else if(Array.isArray(v)){
   for(const part of v.slice(0,3))walk(part,path+"[]",depth+1,seen);
  }
 }
 for(const item of items.slice(0,60)){
  const seen=new Map();
  if(isObj(item)){
   for(const [k,val] of Object.entries(item).slice(0,100)){
    if(!risky(k))walk(val,k,0,seen);
   }
  }
  for(const [path,types] of seen){
   paths.get(path).records++;
  }
 }
 const fieldList=[...paths.values()].map(({path,types,records,examples})=>({
   path,types:[...types].sort(),records,examples
 }));
 fieldList.sort((a,b)=>{
   const av=a.types.includes("number")||a.types.includes("numeric_text");
   const bv=b.types.includes("number")||b.types.includes("numeric_text");
   return Number(bv)-Number(av)||b.records-a.records||a.path.localeCompare(b.path);
 });
 return {type:"array",count:items.length,fields:fieldList.slice(0,limit),
  omittedFieldCount:Math.max(0,fieldList.length-limit)};
}
export function prepareSchemaReport(matchId,rows){
 const byType=new Map((rows||[]).map(r=>[r.data_type,r.payload]));
 const basic=byType.get("players");
 const adv=byType.get("advancedPlayers");
 const heat=byType.get("heatmaps");
 const advanced=Array.isArray(adv?.players)?adv.players:[];
 const heatPlayers=Array.isArray(heat?.players)?heat.players:[];
 const hp=heatPlayers.length?profileArray(heatPlayers,25):null;
 return {
  matchId,
  source:"PitchAPI original saved in Supabase; schema inspection only",
  basicPlayers:profileArray(basic),
  advancedPlayers:profileArray(advanced),
  heatmap:{
   gridKeys:isObj(heat?.grid)?Object.keys(heat.grid):[],
   frame:typeof heat?.grid?.frame==="string"?heat.grid.frame:null,
   playerCount:heatPlayers.length,
   playerFields:hp?.fields||[]
  },
  note:"These are field names and types, not verified metric definitions. No player names, credentials or full payloads are exported."
 };
}
export function compactSchemaText(items){
 return JSON.stringify({source:"FOOTBALL ANALYSIS 360",schemaVersion:"1.0",sample:items},null,2);
}