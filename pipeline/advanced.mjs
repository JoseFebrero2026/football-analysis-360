/* FOOTBALL ANALYSIS 360 — advanced team snapshots for academic inspection.
 * Explicitly archived; checking the source CSV/JSON every week is NOT a refresh
 * of the original third-party provider. Never infer player/positional events.
 */
import path from "node:path";
const ORIGIN="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/codex/csu-demo-14-diciembre-2026/csu-demo/datos-publicos/";
export const SNAPSHOTS=[
 {id:"ESP_1_la-liga",file:"advanced-laliga-2026-27.json",expectedMinimum:20},
 {id:"IND_1_super-league",file:"advanced-isl-2026-27.json",expectedMinimum:2}
];
const num=(x,min=0)=>typeof x==="number"&&Number.isFinite(x)&&x>=min?x:null;
const str=(x,max=150)=>String(x??"").trim().slice(0,max);
const cleanSrc=(s)=>s&&typeof s==="object"?{
  id:str(s.id),name:str(s.name),url:/^https:\/\//.test(s.url||"")?String(s.url):null,
  kind:str(s.kind),fields:Array.isArray(s.fields)?s.fields.filter(x=>typeof x==="string").slice(0,40):[]
}:null;
export function validateAdvancedSnapshot(def,raw,checkedAt){
 const data=typeof raw==="string"?JSON.parse(raw):raw;
 if(data?.schema!=="FA360-advanced-team-snapshot/v1"||data.competition!==def.id)throw Error("Unexpected competition/advanced schema");
 if(!/^\d{4}-\d{2}-\d{2}$/.test(data.captured_at||""))throw Error("Original capture date missing");
 if(!Array.isArray(data.advanced)||data.advanced.length<def.expectedMinimum)throw Error("Team advanced stats coverage too small");
 const sources=(data.sources||[]).map(cleanSrc).filter(Boolean);
 const players=[];const teams=[],seen=new Set();
 for(const x of data.advanced){
  const team=str(x.team);
  if(!team||seen.has(team))continue;seen.add(team);
  const source=sources.find(s=>s.id===x.source_id);
  if(!source?.url)throw Error("Missing named provider and source URL for "+team);
  const games=num(x.games,1);
  if(!Number.isInteger(games))throw Error("Invalid games for "+team);
  const xg=num(x.xg),shots=num(x.shots),goals=num(x.goals);
  teams.push({
   team,competition:def.id,season:data.season||"2026/27",
   sample_matches:games,sample_scope:str(x.as_of,160),
   goals,expected_goals:xg,shots,shots_on_target:num(x.shots_on_target),
   big_chances:num(x.big_chances),possession_pct:num(x.possession),
   goals_per_match:goals===null?null:Number((goals/games).toFixed(3)),
   xg_per_match:xg===null?null:Number((xg/games).toFixed(3)),
   shots_per_match:shots===null?null:Number((shots/games).toFixed(3)),
   source_id:source.id,source_url:source.url,
   original_capture_date:data.captured_at,
   video_analyzed:false,passing_network_available:false
  });
 }
 if(teams.length<def.expectedMinimum)throw Error("Unexpected team count after deduplication");
 return {
  schema:"fa360.advanced-team-snapshot-v1",competition:def.id,season:data.season||"2026/27",
  checked_at:checkedAt,original_capture_date:data.captured_at,source_id:ORIGIN+encodeURIComponent(def.file),
  archive_only:true,refresh_semantics:"Weekly check of FA360 archived copy, NOT live retrieval from original provider.",
  coverage:{teams:teams.length,samples:teams.reduce((n,t)=>n+t.sample_matches,0),with_xg:teams.filter(t=>t.expected_goals!==null).length},
  sources,teams,players,notes:[
    "Provider xG models differ and must not be aggregated across providers without calibration.",
    "ISL sample of 6 games is BEFORE Goa-Mumbai 2026-12-05; standings after that game use 7 games.",
    "No individual positions, passing networks or heatmaps are inferred from aggregate xG."
  ]
 };
}
export async function ingestAdvanced({output,now,fetchText,readJson,writeJson}){
 const base=path.join(output,"advanced"),statuses=[];
 for(const cfg of SNAPSHOTS){
  const dest=path.join(base,cfg.id+".json");
  try{
   const raw=await fetchText(ORIGIN+encodeURIComponent(cfg.file),{maxBytes:200000});
   if(!raw)throw Error("Snapshot source not found");
   const normalized=validateAdvancedSnapshot(cfg,raw,now);
   await writeJson(dest,normalized);
   statuses.push({competition:cfg.id,status:"archived-snapshot",team_count:normalized.teams.length,
     checked_at:now,original_capture_date:normalized.original_capture_date,url:cfg.id+".json",sample_games:normalized.coverage.samples});
  }catch(e){
   const old=await readJson(dest);
   statuses.push({competition:cfg.id,status:old?"stale":"unavailable",team_count:old?.coverage?.teams||0,
     checked_at:now,original_capture_date:old?.original_capture_date||null,url:old?cfg.id+".json":null,
     error:str(e.message||e,240)});
  }
 }
 const index={schema:"fa360.advanced-catalog-v1",checked_at:now,source:"Archived FA360 source-attributed public aggregate snapshots",
  original_data_refresh:"No original-provider refresh: manual dated snapshots, checked weekly for availability.",
  competitions:statuses,teams_total:statuses.reduce((n,x)=>n+x.team_count,0)};
 await writeJson(path.join(base,"index.json"),index);
 return {index,status:{source:"Archived advanced football aggregates",status:index.teams_total?"ok":"unavailable",
   teams:index.teams_total,competitions:statuses.filter(x=>x.team_count).length,
   note:"xG, shots and possession kept with source, sample size and original snapshot date."}};
}
