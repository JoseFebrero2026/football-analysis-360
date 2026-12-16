#!/usr/bin/env node
/* FA360 · Publication of 2026/27 shot origins and directed passing connections.
 * All source responses are downloaded from one SHA256-verified Actions artifact.
 * Club crosswalk comes only from the published reviewed player-map catalog;
 * no name-only joins, derived attacks, estimated minutes or fabricated positions.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {fileURLToPath} from "node:url";
import {validateAdvancedSpatial} from "../fa360/isl-advanced-spatial-engine.js";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const archive=path.resolve(process.argv[2]||"");
const out=path.join(root,"data/verified");
const fail=(s)=>{throw Error("Datos espaciales avanzados: "+s)};
const assert=(ok,s)=>{if(!ok)fail(s)};
const read=async p=>JSON.parse(await fs.readFile(p,"utf8"));
const sha=b=>createHash("sha256").update(b).digest("hex");
const safeInt=n=>Number.isSafeInteger(n)&&n>=0;
const finite=n=>typeof n==="number"&&Number.isFinite(n);
const matchId=id=>typeof id==="string"&&/^[1-9]\d+$/.test(id);
const provider=(id,p)=>typeof id==="string"&&new RegExp("^"+p+"_[A-Za-z0-9]+$").test(id);
const canonicalByClub=new Map([["1874","Mohun Bagan Super Giant"],["656","Bengaluru FC"],["504","NorthEast United FC"],["505","Chennaiyin FC"],["498","Kerala Blasters FC"],["496","FC Goa"],["1252","Punjab FC"],["3234","Sporting Club Delhi"],["1102","East Bengal FC"],["1101","Churchill Brothers SC"],["1499","Odisha FC"],["506","Mumbai City FC"],["2354","Inter Kashi"]]);
const baseline=await read(path.join(root,"data/candidates/isl-acquisition-baseline-2026-12-16.json"));
const catalog=await read(path.join(root,"data/verified/isl-player-map-catalog.json"));
const report=await read(path.join(archive,"acquisition-report.json"));
assert(baseline.schema==="fa360.isl-acquisition-baseline-v1"&&baseline.season==="2026/27"&&baseline.matches.length===53&&catalog.coverage.matches===46,"cutoff or baseline mismatch");
assert(report.schema==="fa360.isl-acquisition-evidence-v1"&&report.status==="completed"&&report.mapped_matches===53&&report.results.length===53&&report.season==="2026/27"&&report.publication_status==="candidate_not_published","acquisition incomplete");
const cross=new Map();
for(const entry of catalog.matches)for(const team of entry.teams){
 assert(canonicalByClub.get(team.islClubId)===team.name&&(!cross.has(team.islClubId)||cross.get(team.islClubId)===team.id),"team crosswalk contradiction");
 cross.set(team.islClubId,team.id);
}
assert(cross.size===13,"all thirteen clubs must have stable identifiers");
const byOfficial=new Map(baseline.matches.map(m=>[m.official_match_id,m]));
const sources=new Map(report.results.map(m=>[m.official_match_id,m]));
const matches=[];
let totalShots=0,totalEdges=0,totalNetworks=0,partialNodes=0;
for(const m of baseline.matches){
 const r=sources.get(m.official_match_id),id=m.official_match_id;
 assert(matchId(id)&&r&&r.official_match_id===id&&r.date===m.date&&r.provider_match_id&&
  r.score[0]===m.score[0]&&r.score[1]===m.score[1]&&
  r.home?.id===cross.get(m.home_id)&&r.away?.id===cross.get(m.away_id),"official fixture does not reconcile "+id);
 const teamMap=new Map([[r.home.id,{id:m.home_id,name:canonicalByClub.get(m.home_id),providerId:r.home.id}],
   [r.away.id,{id:m.away_id,name:canonicalByClub.get(m.away_id),providerId:r.away.id}]]);
 assert(teamMap.size===2&&teamMap.get(r.home.id).name===m.home&&teamMap.get(r.away.id).name===m.away,"club names conflict "+id);
 const original=async layer=>{
  const l=r.layers?.[layer];
  assert(l?.status==="captured"&&/^[a-f0-9]{64}$/.test(l.sha256)&&typeof l.file==="string"&&
   new RegExp("^m_[A-Za-z0-9]+-"+layer+"\\.json$").test(l.file),"missing captured "+layer+" "+id);
  const bytes=await fs.readFile(path.join(archive,l.file));
  assert(sha(bytes)===l.sha256,"source SHA mismatch "+id+" "+layer);
  const envelope=JSON.parse(bytes.toString("utf8"));
  assert(envelope.provider==="PitchAPI"&&envelope.season==="2026/27"&&envelope.provider_match_id===r.provider_match_id&&envelope.data?.match_id===r.provider_match_id&&
   envelope.endpoint==="https://api.pitchapi.dev/v1/matches/"+r.provider_match_id+"/"+(layer==="network"?"advanced/network":"shots"),"envelope source mismatch "+id+" "+layer);
  return {data:envelope.data,sha256:l.sha256,fetchedAt:envelope.fetched_at};
 };
 const [shotSource,passSource]=await Promise.all([original("shots"),original("network")]);
 assert(Array.isArray(shotSource.data.periods)&&shotSource.data.periods.length===2&&Array.isArray(passSource.data.networks)&&passSource.data.networks.length===2,"invalid match layer shape "+id);
 const periods=new Set(),seenShots=new Set(),shots=[],scorers=new Map([[m.home_id,0],[m.away_id,0]]);
 for(const half of shotSource.data.periods){
  assert(["FirstHalf","SecondHalf"].includes(half.period)&&!periods.has(half.period)&&Array.isArray(half.shots),"invalid half "+id);
  periods.add(half.period);
  for(const s of half.shots){
   const team=teamMap.get(s.team_id),p=s.player;
   assert(team&&provider(s.id,"s")&&!seenShots.has(s.id)&&provider(p?.id,"p")&&typeof p.name==="string"&&p.name.trim()&&
    finite(s.x)&&s.x>=0&&s.x<=105&&finite(s.y)&&s.y>=0&&s.y<=68&&
    finite(s.expected_goals)&&s.expected_goals>=0&&s.expected_goals<=1&&safeInt(s.minute)&&
    (s.minute_added==null||safeInt(s.minute_added))&&
    ["Goal","Miss","AttemptSaved","Post"].includes(s.event_type),"invalid shot "+id);
   seenShots.add(s.id);
   const ownGoal=s.is_own_goal===true,goal=s.event_type==="Goal";
   if(goal){
    const credited=ownGoal?(team.id===m.home_id?m.away_id:m.home_id):team.id;
    scorers.set(credited,scorers.get(credited)+1);
   }
   shots.push({id:s.id,teamId:team.id,playerId:p.id,playerName:p.name,
    x:s.x,y:s.y,xg:s.expected_goals,minute:s.minute,addedMinutes:s.minute_added??null,
    period:half.period,outcome:s.event_type,goal,ownGoal,
    situation:typeof s.situation==="string"?s.situation:null});
  }
 }
 assert(scorers.get(m.home_id)===m.score[0]&&scorers.get(m.away_id)===m.score[1],"shots own-goal-adjusted score mismatch "+id);
 const teams=new Set(),networks=[];
 for(const raw of passSource.data.networks){
  const team=teamMap.get(raw.team?.id),window=raw.window;
  assert(team&&!teams.has(team.id)&&window?.kind==="first_substitution"&&safeInt(window.until_seconds)&&
   window.until_seconds>0&&Array.isArray(raw.nodes)&&raw.nodes.length>=10&&raw.nodes.length<=12&&Array.isArray(raw.edges)&&raw.edges.length>0,"invalid network/window "+id);
  teams.add(team.id);
  const nodes=[],nodeIds=new Set();
  for(const n of raw.nodes){
   const pid=n.player?.id;
   assert(provider(pid,"p")&&typeof n.player.name==="string"&&n.player.name.trim()&&!nodeIds.has(pid)&&safeInt(n.passes)&&safeInt(n.passes_received),"invalid passing player "+id);
   const coordinates=n.avg_x===null&&n.avg_y===null?null:
    finite(n.avg_x)&&n.avg_x>=0&&n.avg_x<=105&&finite(n.avg_y)&&n.avg_y>=0&&n.avg_y<=68?{x:n.avg_x,y:n.avg_y}:null;
   assert(coordinates||n.avg_x===null&&n.avg_y===null&&n.passes===0,"unverifiable node position "+id);
   if(!coordinates)partialNodes++;
   nodes.push({id:pid,name:n.player.name,shirt:safeInt(n.player.shirt_number)?n.player.shirt_number:null,
    x:coordinates?.x??null,y:coordinates?.y??null,passes:n.passes,received:n.passes_received});
   nodeIds.add(pid);
  }
  let edgeSum=0;
  const links=raw.edges.map(e=>{
   assert(nodeIds.has(e.from?.id)&&nodeIds.has(e.to?.id)&&safeInt(e.passes)&&e.passes>0,"non-directed/unknown passing link "+id);
   edgeSum+=e.passes;return {from:e.from.id,to:e.to.id,count:e.passes};
  });
  assert(safeInt(edgeSum),"pass totals overflow "+id);
  totalEdges+=links.length;totalNetworks++;
  networks.push({teamId:team.id,windowKind:"first_substitution",windowSeconds:window.until_seconds,nodes,links,passCount:edgeSum});
 }
 assert(teams.size===2,"must retain both team network identities "+id);
 totalShots+=shots.length;
 matches.push({id,providerMatchId:r.provider_match_id,date:m.date,home:teamMap.get(r.home.id),away:teamMap.get(r.away.id),
  score:m.score,sourceUrl:m.source_url,shots,networks,
  provenance:{provider:"PitchAPI",shotSha256:shotSource.sha256,networkSha256:passSource.sha256,
   shotsFetchedAt:shotSource.fetchedAt,networkFetchedAt:passSource.fetchedAt}});
}
matches.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
const output={
 schema:"fa360.isl-advanced-spatial-v1",competition:"IND_1_super-league",season:"2026/27",cutoff:"2026-12-14",
 reviewedOn:"2026-12-16",source:"PitchAPI",sourceArchiveArtifact:16943321421,
 measurement:{shots:"shot_origin_meters_105x68",networks:"directed_completed_passes_first_substitution",
 nodes:"average_origin_of_completed_passes_provider_105x68_not_player_average_position",
 orientation:"source_coordinate_frame_crosschecked_against_action_maps_not_tracking"},
 coverage:{matches:matches.length,shots:totalShots,teamNetworks:totalNetworks,links:totalEdges,unlocatedNodes:partialNodes},
 limitations:["Passing network ends at the first substitution of each team; do not aggregate it with full-match heatmaps as a single time window.",
  "Average passing origins are not average player positions or tracking locations.",
  "Shot location is not an attacking progression; lane shares from on-ball grids are descriptive only."],
 matches
};
validateAdvancedSpatial(output);
const content=JSON.stringify(output,null,2)+"\n",fileName="isl-advanced-spatial-2026-12-16.json";
const manifest={schema:"fa360.isl-advanced-spatial-manifest-v1",competition:output.competition,season:output.season,
 reviewedOn:output.reviewedOn,path:"./data/verified/"+fileName,sha256:sha(Buffer.from(content)),coverage:output.coverage,
 sourceArtifactId:16943321421,sourceArtifactSha256:"e2eb4b8da5b6fbbcfba7b6f0b7bad8ce9de75ccad4e262477fe02af63708ada8"};
await fs.writeFile(path.join(out,fileName),content);
await fs.writeFile(path.join(out,"isl-advanced-spatial-current.json"),JSON.stringify(manifest,null,2)+"\n");
console.log(JSON.stringify({published:output.coverage,checksum:manifest.sha256}));
