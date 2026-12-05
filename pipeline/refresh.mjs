/* FOOTBALL ANALYSIS 360 — public-source weekly warehouse.
 * Runs on Node 22 in GitHub Actions. Never downloads YouTube video bytes.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {normalizeLeague,spatialSummary} from "./normalize.mjs";
import {ingestVideoLinks} from "./videos.mjs";
import {ingestRosters} from "./rosters.mjs";
import {ingestAdvanced} from "./advanced.mjs";
import {aggregateSpatialMatches} from "./aggregate-spatial.mjs";
const args=process.argv.slice(2);
const arg=(flag,def)=>{const i=args.indexOf(flag);return i>=0&&i<args.length-1?args[i+1]:def};
const output=path.resolve(arg("--output","warehouse"));
const maxEvents=Math.max(0,Math.min(150,Number(arg("--max-event-matches",process.env.MAX_EVENT_MATCHES||"12"))||0));
const leaguesLimit=Math.max(0,Number(arg("--leagues-limit","0"))||0);
const started=new Date(), now=started.toISOString();
const ROOT_OM="https://raw.githubusercontent.com/oladeeayo/open-matchday/master/";
const ROOT_SB="https://raw.githubusercontent.com/hudl/open-data/master/";
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
export async function fetchText(url,{maxBytes=20000000,timeout=30000,retries=2}={}){
 let last;
 for(let attempt=0;attempt<=retries;attempt++){
  try{
   const res=await fetch(url,{headers:{"user-agent":"FA360-Academic-Research/1.0; source-attributed; noncommercial",
      accept:"application/json,text/csv,text/plain,application/atom+xml,*/*"},signal:AbortSignal.timeout(timeout)});
   if(res.status===404)return null;
   if(!res.ok)throw Error("Source HTTP "+res.status+" on "+new URL(url).hostname+" (request parameters omitted)");
   const length=Number(res.headers.get("content-length")||0);
   if(length>maxBytes)throw Error("Oversized source: "+length+" bytes");
   const text=await res.text();
   if(text.length>maxBytes)throw Error("Oversized response: "+text.length+" chars");
   return text;
  }catch(e){last=e;if(attempt<retries)await wait(800*(attempt+1))}
 }
 throw last;
}
const file=(...parts)=>path.join(output,...parts);
async function readJson(p,def=null){try{return JSON.parse(await fs.readFile(p,"utf8"))}catch{return def}}
export async function writeJson(p,obj){await fs.mkdir(path.dirname(p),{recursive:true});await fs.writeFile(p,JSON.stringify(obj,null,2)+"\n","utf8")}
async function limitedMap(inputs,limit,worker){
 const result=Array(inputs.length),cursor={i:0};
 await Promise.all(Array.from({length:Math.min(limit,inputs.length)},async()=>{
  while(cursor.i<inputs.length){const i=cursor.i++;result[i]=await worker(inputs[i],i)}
 }));
 return result;
}
const statuses=[], leagueCounts={matches:0,fixtures:0,teams:0,scorer_records:0};
async function ingestLeagues(){
 const idx=await fetchText(ROOT_OM+"LEAGUE_INDEX.md",{maxBytes:200000});
 if(!idx)throw Error("open-matchday registry unavailable");
 const all=[...new Set([...idx.matchAll(/\|\s*\x60([A-Za-z0-9_-]+)\x60\s*\|/g)].map(m=>m[1]))];
 if(!all.includes("IND_1_super-league")||!all.includes("ESP_1_la-liga"))
  throw Error("Source index changed; India/Spain not found. Stop rather than invent data");
 const leagues=leaguesLimit?all.slice(0,leaguesLimit):all;
 const result=await limitedMap(leagues,5,async slug=>{
  const prefix=ROOT_OM+"data/"+encodeURIComponent(slug)+"/";
  try{
   const results=await fetchText(prefix+"results_2627.csv",{maxBytes:3000000});
   if(!results)throw Error("Result CSV missing");
   const [fixtures,goals]=await Promise.all([
    fetchText(prefix+"fixtures_2627.csv",{maxBytes:3000000}).catch(()=>null),
    fetchText(prefix+"goals_2627.csv",{maxBytes:3000000}).catch(()=>null)
   ]);
   const normalized=normalizeLeague(slug,results,fixtures,goals,now);
   if(normalized.coverage.matches===0)throw Error("No finished matches; retain previous snapshot");
   await writeJson(file("live","leagues",slug+".json"),normalized);
   return {id:slug,status:"ok",...normalized.coverage,
    coverage_flags:{fixture_files:!!fixtures,goal_files:!!goals,player_scorers:normalized.coverage.players_identified>0},
    source:"open-matchday",updated_at:now};
  }catch(e){
   const old=await readJson(file("live","leagues",slug+".json"));
   return {id:slug,status:old?"stale":"unavailable",error:String(e.message||e).slice(0,260),
    matches:old?.coverage?.matches||0,fixtures:old?.coverage?.fixtures||0,
    teams:old?.coverage?.teams||0,players_identified:old?.coverage?.players_identified||0};
  }
 });
 const active=result.filter(x=>x.status==="ok");
 if(!active.length)throw Error("All leagues failed — old warehouse retained");
 for(const r of result){
  leagueCounts.matches+=r.matches||0;leagueCounts.fixtures+=r.fixtures||0;
  leagueCounts.teams+=r.teams||0;leagueCounts.scorer_records+=r.players_identified||0;
 }
 const list=result.sort((a,b)=>a.id.localeCompare(b.id));
 await writeJson(file("live","index.json"),{
  schema:"fa360.league-catalog-v1",updated_at:now,season:"2026/27",
  provider:"open-matchday",license:"informational-non-commercial",upstream:"https://github.com/oladeeayo/open-matchday",
  available:list.filter(x=>x.status==="ok").length,stale:list.filter(x=>x.status==="stale").length,
  failed:list.filter(x=>x.status==="unavailable").length,competitions:list
 });
 statuses.push({source:"open-matchday",status:"ok",success:active.length,stale:list.filter(x=>x.status==="stale").length,unavailable:list.filter(x=>x.status==="unavailable").length});
 return list;
}
async function ingestOpenFootball(){
 const files=["es.1","en.1","en.2","de.1","it.1","fr.1","nl.1","pt.1"];
 const rows=await limitedMap(files,4,async code=>{
  try{
   const src=await fetchText("https://raw.githubusercontent.com/openfootball/football.json/master/2026-27/"+code+".json",{maxBytes:1500000});
   if(!src)throw Error("not available");
   const data=JSON.parse(src);
   if(!Array.isArray(data.matches))throw Error("Invalid matches array");
   return {id:code,name:data.name||code,
    matches:data.matches.filter(m=>m.team1&&m.team2&&m.date).map(m=>({
     date:m.date,home:m.team1,away:m.team2,round:m.round||null,
     home_score:Array.isArray(m.score?.ft)?m.score.ft[0]:null,
     away_score:Array.isArray(m.score?.ft)?m.score.ft[1]:null
    })),status:"ok"};
  }catch(e){return {id:code,status:"unavailable",error:String(e.message||e).slice(0,100),matches:[]}}
 });
 await writeJson(file("live","crosscheck-openfootball.json"),{
  schema:"fa360.source-crosscheck-v1",as_of:now,
  provider:"openfootball/football.json",license:"CC0-1.0",url:"https://github.com/openfootball/football.json",
  note:"Independent comparison dataset; never match teams using fuzzy names without review.",
  leagues:rows
 });
 statuses.push({source:"openfootball",status:rows.some(r=>r.status==="ok")?"ok":"unavailable",success:rows.filter(r=>r.status==="ok").length});
 return rows;
}
async function ingestSpatial(){
 const list=await fetchText(ROOT_SB+"data/matches/1238/108.json",{maxBytes:700000});
 if(!list)throw Error("No StatsBomb ISL 2021/22 match list");
 const matches=JSON.parse(list).filter(m=>m.match_id && m.home_team?.home_team_name && m.away_team?.away_team_name)
  .sort((a,b)=>String(b.match_date).localeCompare(String(a.match_date)));
 const dir=file("historic","isl-2021-22");
 const existing=await readJson(path.join(dir,"index.json"),{matches:[]});
 const known=new Map((existing.matches||[]).map(m=>[m.id,m]));
 const toProcess=matches.filter(m=>{const prev=known.get(String(m.match_id));return !prev||prev.identity_version!==2}).slice(0,maxEvents);
 let completed=0,errors=0;
 for(const match of toProcess){
  try{
   const src=await fetchText(ROOT_SB+"data/events/"+match.match_id+".json",{maxBytes:13000000,timeout:60000});
   if(!src)throw Error("events not found");
   const events=JSON.parse(src);
   const analysis=spatialSummary(match,events,now),id=String(match.match_id);
   await writeJson(path.join(dir,id+".json"),analysis);
   known.set(id,{id,date:match.match_date,home:analysis.match.home,
    away:analysis.match.away,home_team_id:analysis.match.home_team_id,away_team_id:analysis.match.away_team_id,
    identity_version:2,home_goals:match.home_score,away_goals:match.away_score,
    events:events.length,players:analysis.teams.reduce((s,t)=>s+t.players.length,0),
    source:"StatsBomb Open Data / Hudl",season:"2021/22",updated_at:now});
   completed++;
  }catch(e){errors++;statuses.push({source:"StatsBomb "+match.match_id,status:"error",error:String(e.message||e).slice(0,150)})}
 }
 const index={schema:"fa360.spatial-catalog-v1",season:"2021/22",updated_at:now,provider:"StatsBomb / Hudl",
  source:"https://github.com/hudl/open-data",attribution:"StatsBomb",
  coverage_note:"Historical season 2021/22; team identity is normalized by StatsBomb numeric ID, preserving historical names. Not current 2026/27.",
  available_matches:known.size,source_matches:matches.length,processed_this_run:completed,
  events_total:[...known.values()].reduce((s,m)=>s+(m.events||0),0),
  matches:[...known.values()].sort((a,b)=>b.date.localeCompare(a.date))};
 await writeJson(path.join(dir,"index.json"),index);
 // Persist a true team-season layer over all available source-identified match reports.
 // Retain the old valid aggregate if some match report is missing.
 const matchReports=await Promise.all(
  [...known.values()].map(m=>readJson(path.join(dir,m.id+".json")))
 );
 const valid=matchReports.filter(x=>x?.schema==="fa360.spatial-events-v1"&&x.season==="2021/22");
 if(valid.length){
  const aggregated=aggregateSpatialMatches(valid,now);
  await writeJson(path.join(dir,"teams.json"),aggregated);
  index.aggregated_clubs=aggregated.clubs;
  index.player_season_records=aggregated.players_with_events;
  index.aggregated_matches=aggregated.source_matches;
  await writeJson(path.join(dir,"index.json"),index);
 }
 statuses.push({source:"StatsBomb historical ISL",status:"ok",available_matches:known.size,
  total_matches:matches.length,processed_this_run:completed,
  aggregated_clubs:index.aggregated_clubs||0,player_season_records:index.player_season_records||0,errors});
 return index;
}
async function main(){
 await fs.mkdir(output,{recursive:true});
 const league=await ingestLeagues();
 const [open,spatial,video,rosters,advanced]=await Promise.allSettled([
  ingestOpenFootball(),
  ingestSpatial(),
  ingestVideoLinks({output,now,fetchText,readJson,writeJson,youtubeKey:process.env.YOUTUBE_API_KEY||""}),
  ingestRosters({output,now,fetchText,readJson,writeJson}),
  ingestAdvanced({output,now,fetchText,readJson,writeJson})
 ]);
 for(const [name,state] of [["openfootball",open],["StatsBomb",spatial],["YouTube",video],["Club rosters",rosters],["Advanced snapshots",advanced]])
  if(state.status==="rejected")statuses.push({source:name,status:"error",error:String(state.reason?.message||state.reason).slice(0,240)});
 if(video.status==="fulfilled")statuses.push(video.value.status);
 if(rosters.status==="fulfilled")statuses.push(rosters.value.status);
 if(advanced.status==="fulfilled")statuses.push(advanced.value.status);
 const index={
  schema:"fa360.warehouse-manifest-v1",generated_at:now,run_started_at:started.toISOString(),
  storage:"GitHub branch data/weekly (separate from site main)",public_only:true,academic_use:true,
  competitions:league.filter(x=>x.status!=="unavailable").length,
  matches:leagueCounts.matches,fixtures:leagueCounts.fixtures,
  club_season_records:leagueCounts.teams,players_with_named_goals:leagueCounts.scorer_records,
  current_player_roster_records:rosters.status==="fulfilled"?rosters.value.index.player_records:null,
  roster_clubs:rosters.status==="fulfilled"?rosters.value.index.available_clubs:null,
  archived_advanced_team_records:advanced.status==="fulfilled"?advanced.value.index.teams_total:null,
  historical_spatial_matches:spatial.status==="fulfilled"?spatial.value.available_matches:null,
  historical_spatial_events:spatial.status==="fulfilled"?spatial.value.events_total:null,
  historical_spatial_clubs:spatial.status==="fulfilled"?spatial.value.aggregated_clubs??null:null,
  historical_player_records:spatial.status==="fulfilled"?spatial.value.player_season_records??null:null,
  recent_official_video_links:video.status==="fulfilled"?video.value.count:null,
  sources:statuses,
  limits:["Current player rosters and xG snapshots are archived copies, not confirmed weekly original-provider updates","Not all competitions have player data","Spatial events refer to Indian Super League 2021/22, not current 2026/27",
    "Video links are metadata, not copies or analysed footage","Provider data can be stale; inspect source and update date"]
 };
 await writeJson(file("manifest.json"),index);
 console.log(JSON.stringify({ok:true,manifest:index},null,2));
}
main().catch(e=>{console.error("FA360 ingest FAILED:",e.stack||e);process.exitCode=1});
