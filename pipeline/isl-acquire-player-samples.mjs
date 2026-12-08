#!/usr/bin/env node
/* FA360 · Acquire current ISL player heatmaps from licensed PitchAPI.
 * Never equate official ISL numeric match ID to PitchAPI's opaque m_ ID.
 * Secrets stay in GitHub Actions; ambiguous crosswalks are rejected.
 * Data artefacts are match-level only, never season heatmaps.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {finishedMatches} from "./pitchapi-isl.mjs";
const API="https://api.pitchapi.dev/v1",LEAGUE="l_1qpFVw",SEASON="2026/2027";
const norm=s=>String(s??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases=new Map([["churchillbrotherssc","churchillbrothers"],["sportingclubdelhifc","sportingclubdelhi"],["scdelhi","sportingclubdelhi"]]);
const canonical=s=>aliases.get(norm(s))??norm(s);
const int=n=>Number.isSafeInteger(n)&&n>=0;
const idMatch=s=>/^m_[a-zA-Z0-9]{6}$/.test(s);
const idPlayer=s=>/^p_[a-zA-Z0-9]{6}$/.test(s);
const idTeam=s=>/^t_[a-zA-Z0-9]{6}$/.test(s);
const date=m=>m.date??m.time_utc?.slice(0,10);
export function resolveTargets(calendar,queue){
 const matches=finishedMatches(calendar);
 if(queue?.competition!=="IND_1_super-league"||queue.season!=="2026/27"||!Array.isArray(queue.priority_matches))
  throw Error("Lista oficial de partidos incompatible con ISL 2026/27");
 return queue.priority_matches.map(target=>{
  const options=matches.filter(m=>date(m)===target.date&&
    canonical(m.home_team.name)===canonical(target.home)&&
    canonical(m.away_team.name)===canonical(target.away)&&
    (!Array.isArray(target.verified_score)||(m.score_home===target.verified_score[0]&&m.score_away===target.verified_score[1])));
  if(options.length!==1||!idMatch(options[0].id))
   return {official_match_id:target.id,status:options.length?"ambiguous_match_mapping":"no_provider_match_mapping",found:options.length};
  const match=options[0];
  return {official_match_id:target.id,status:"mapped",pitchapi_match_id:match.id,
    date:date(match),home:match.home_team.name,away:match.away_team.name,
    home_id:match.home_team.id,away_id:match.away_team.id,score:[match.score_home,match.score_away]};
 });
}
function cellsValid(cells){
 if(!Array.isArray(cells))return false;
 const seen=new Set();
 return cells.every(c=>{
  if(!Array.isArray(c)||c.length!==3||!c.every(int)||c[0]>15||c[1]>11)return false;
  const k=c[0]+":"+c[1];if(seen.has(k))return false;seen.add(k);return true;
 });
}
function parseHeatmap(raw,match){
 if(raw?.grid?.frame!=="acting_ltr"||raw.grid.length!==16||raw.grid.width!==12)
  throw Error("Unexpected heatmap grid coordinates/size");
 // PitchAPI may return the player arrays at root or grouped inside teams.
 const teams=raw.teams??[];
 const players=Array.isArray(raw.players)?raw.players:teams.flatMap(t=>
  Array.isArray(t.players)?t.players.map(p=>({...p,team:p.team??t.team,side:p.side??t.side})):[]);
 const expectedSides=new Map([[match.home_id,"home"],[match.away_id,"away"]]);
 const out=new Map([...expectedSides].map(([id,side])=>[id,{pitchapi_team_id:id,
  name:side==="home"?match.home:match.away,side,team_actions:0,player_count:0,players:[]}]));
 if(!players.length)throw Error("Provider returned no player heatmaps");
 const unique=new Set();
 for(const p of players){
  const pid=p.player?.id??p.player_id,tid=p.team?.id??p.team_id;
  const name=p.player?.name??p.player_name;
  const cells=p.cells;
  const actions=p.actions;
  if(!idPlayer(pid)||!idTeam(tid)||!out.has(tid)||!name||typeof name!=="string"||
   !cellsValid(cells)||!int(actions)||cells.reduce((n,c)=>n+c[2],0)!==actions||unique.has(pid))
    throw Error("Invalid player grid / identity in provider payload");
  unique.add(pid);
  if(p.side!=null&&p.side!==expectedSides.get(tid))throw Error("Player side does not match official match");
  const shirt=p.player?.shirt_number??p.shirt_number??null;
  if(shirt!==null&&!int(shirt))throw Error("Invalid shirt number");
  const team=out.get(tid);
  team.players.push({pitchapi_player_id:pid,name,shirt_number:shirt,actions,cells});
  team.team_actions+=actions;
  team.player_count++;
 }
 if([...out.values()].some(t=>t.player_count<11))throw Error("Less than 11 players with evidence for a team");
 return {teams:[...out.values()],count:unique.size,actions:[...out.values()].reduce((n,t)=>n+t.team_actions,0)};
}
export function normalizeHeatmap(raw,mapping,acquiredAt){
 if(mapping?.status!=="mapped"||!idMatch(mapping.pitchapi_match_id))throw Error("Match not mapped");
 const parsed=parseHeatmap(raw,mapping);
 return {schema:"fa360.isl.player-action-heatmaps-v1",season:"2026/27",competition:"IND_1_super-league",
  isl_match_id:mapping.official_match_id,pitchapi_match_id:mapping.pitchapi_match_id,
  match_date:mapping.date,official_match_url:"https://www.indiansuperleague.com/matchcentre/"+mapping.official_match_id,
  source:{provider:"PitchAPI",endpoint_documentation:"https://pitchapi.dev/docs/matches",
    source_exported_at:acquiredAt,terms:"https://pitchapi.dev/terms"},
  measurement:"documented_on_ball_actions",grid:{frame:"acting_ltr",columns:16,rows:12,
    field_length_m:105,field_width_m:68,cell_encoding:["x_index","y_index","action_count"],index_origin:0},
  coverage:{matches:1,players_with_grid:parsed.count,documented_actions:parsed.actions},
  teams:parsed.teams,
  limitations:["One match only, not season coverage.","No off-ball tracking, no inferred positions or movement.","Each team already attacks left to right."]};
}
async function request(apiPath,key,{optional=false}={}){
 const res=await fetch(API+apiPath,{headers:{"X-API-KEY":key,"Accept":"application/json"},redirect:"error",signal:AbortSignal.timeout(25000)});
 if(optional&&res.status===404)return {status:"unavailable",http_status:404};
 if(!res.ok)throw Error("PitchAPI HTTP "+res.status+" for "+apiPath);
 const env=await res.json();
 if(env.error||!env.data)throw Error("Invalid API envelope");
 return {status:"ok",data:env.data};
}
export async function collect({targets,api,outDir,clock=()=>new Date().toISOString()}){
 const calendar=(await api("/leagues/"+LEAGUE+"/matches?season=2026%2F2027&status=played")).data;
 const mapped=resolveTargets(calendar,targets);
 await fs.mkdir(outDir,{recursive:true});
 const manifest={schema:"fa360.isl.player-acquisition-result-v1",checked_at:clock(),
  provider:"PitchAPI",season:"2026/27",targets:mapped,results:[],note:"Per-match data only. Unavailable or schema-unrecognized responses never count as coverage."};
 for(const target of mapped){
  if(target.status!=="mapped"){manifest.results.push({id:target.official_match_id,status:target.status,provider_matches:target.found});continue}
  try{
   const [heatmaps,playerStats]=await Promise.all([
    api("/matches/"+target.pitchapi_match_id+"/heatmaps?frame=acting_ltr",{optional:true}),
    api("/matches/"+target.pitchapi_match_id+"/players",{optional:true})
   ]);
   if(heatmaps.status!=="ok"){
    manifest.results.push({id:target.official_match_id,status:"heatmaps_unavailable",pitchapi_match_id:target.pitchapi_match_id});continue;
   }
   const normalized=normalizeHeatmap(heatmaps.data,target,clock());
   const targetFile="isl-player-action-heatmaps-"+target.official_match_id+".json";
   await fs.writeFile(path.join(outDir,targetFile),JSON.stringify(normalized,null,2)+"\n");
   const statsFile="isl-player-stats-"+target.official_match_id+".json";
   // Record only metadata about individual stats until the provider contract
   // and redistribution permission for the payload have been verified.
   // The heatmap itself is an internal research artifact, NOT published here.
   const statsAvailable=playerStats.status==="ok";
   if(statsAvailable){
    await fs.writeFile(path.join(outDir,statsFile),JSON.stringify({
      competition:"IND_1_super-league",season:"2026/27",match_id:target.official_match_id,
      pitchapi_match_id:target.pitchapi_match_id,provider:"PitchAPI",
      endpoint:API+"/matches/"+target.pitchapi_match_id+"/players",
      fetched_at:clock(),status:"endpoint_available",
      storage_policy:"Player statistics payload omitted pending schema and reuse rights review"
    },null,2)+"\n");
   }
   manifest.results.push({id:target.official_match_id,status:"verified_match_heatmaps",
    heatmap_file:targetFile,player_stats_file:playerStats.status==="ok"?statsFile:null,
    teams:normalized.teams.map(t=>({name:t.name,players:t.player_count,actions:t.team_actions})),
    unique_players:normalized.coverage.players_with_grid,actions:normalized.coverage.documented_actions});
  }catch(e){manifest.results.push({id:target.official_match_id,status:"verification_failed",detail:String(e.message||e).slice(0,180)})}
 }
 await fs.writeFile(path.join(outDir,"acquisition-report.json"),JSON.stringify(manifest,null,2)+"\n");
 console.log("CSU10_ACQUISITION:"+JSON.stringify({
  mapped:mapped.filter(x=>x.status==="mapped").length,
  verified:manifest.results.filter(x=>x.status==="verified_match_heatmaps").length,
  results:manifest.results.map(x=>({match:x.id,status:x.status,players:x.unique_players??0,actions:x.actions??0,detail:x.detail}))}));
 return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const key=process.env.PITCHAPI_API_KEY;
 if(!key){console.log("CSU10_ACQUISITION_BLOCKED: GitHub Actions secret PITCHAPI_API_KEY absent");process.exit(3)}
 const qpath=process.argv[2]??"data/coverage/isl-player-acquisition-queue-2026-27.json";
 const outDir=process.argv[3]??"/tmp/csu10-pitchapi";
 const targets=JSON.parse(await fs.readFile(qpath,"utf8"));
 await collect({targets,api:(p,opts)=>request(p,key,opts),outDir});
}