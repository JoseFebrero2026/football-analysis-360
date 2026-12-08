#!/usr/bin/env node
/* FOOTBALL ANALYSIS 360 - quarantine -> reviewed match-level ISL samples.
 * No generated cells, player IDs or season extrapolations.
 * Run in GitHub Actions only after authenticated provider acquisition.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {audit,validateMatch} from "./isl-player-coverage.mjs";

const source=process.argv[2];
if(!source)throw Error("Missing acquisition directory");
const dest="data/verified";
const queue=JSON.parse(await fs.readFile("data/coverage/isl-player-acquisition-queue-2026-27.json","utf8"));
const provider=JSON.parse(await fs.readFile(path.join(source,"acquisition-report.json"),"utf8"));
const league=JSON.parse(await fs.readFile(path.join(dest,"isl-club-totals-2026-12-07.json"),"utf8"));
const clubs=league.clubs.map(c=>c.name);
const normalize=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases={scdelhi:"sportingclubdelhi",sportingclubdelhifc:"sportingclubdelhi",northeastunitedfc:"northeastunitedfc",churchillbrotherssc:"churchillbrothers",fcgoa:"fcgoa"};
const canonical=s=>aliases[normalize(s)]||normalize(s);
const lookUp=new Map(clubs.map(c=>[canonical(c),c]));
if(clubs.length!==13||lookUp.size!==13)throw Error("13-club source catalogue invalid");
if(provider.schema!=="fa360.isl.player-acquisition-result-v1"||provider.season!=="2026/27")
 throw Error("Provider acquisition receipt incompatible");
if(queue.priority_matches.length!==5||provider.results.length!==5)
 throw Error("Five official match targets not covered");
const refs=new Map(provider.targets.map(x=>[x.official_match_id,x]));
const seen=new Set(),pending=[];
for(const fixture of queue.priority_matches){
 const result=provider.results.find(x=>x.id===fixture.id);
 const map=refs.get(fixture.id);
 if(!result||result.status!=="verified_match_heatmaps"||map?.status!=="mapped")
  throw Error("Acquisition incomplete for "+fixture.id);
 const filename="isl-player-action-heatmaps-"+fixture.id+".json";
 const doc=JSON.parse(await fs.readFile(path.join(source,filename),"utf8"));
 if(doc.isl_match_id!==fixture.id||doc.pitchapi_match_id!==map.pitchapi_match_id||
    doc.match_date!==fixture.date||doc.teams.length!==2||
    !validateMatch(doc)||seen.has(doc.isl_match_id))
  throw Error("Invalid original grid / match identity: "+fixture.id);
 seen.add(doc.isl_match_id);
 if(map.score[0]!==fixture.verified_score[0]||map.score[1]!==fixture.verified_score[1])
  throw Error("Score mismatch "+fixture.id);
 for(let i=0;i<2;i++){
  const team=doc.teams[i],name=i===0?fixture.home:fixture.away;
  const expectedId=i===0?map.home_id:map.away_id;
  if(team.pitchapi_team_id!==expectedId||team.side!==(i===0?"home":"away")||
   canonical(team.name)!==canonical(name))
   throw Error("PitchAPI club/side mismatch: "+fixture.id+"/"+name);
  const standardized=lookUp.get(canonical(name));
  if(!standardized)throw Error("Club not in 13-team catalogue "+name);
  if(team.name!==standardized){
   team.provider_original_name=team.name;team.name=standardized;
  }
 }
 if(!validateMatch(doc))throw Error("Normalized grid invalid "+fixture.id);
 pending.push({filename,doc});
}
const old=await Promise.all(["194658","194669"].map(async id=>
 JSON.parse(await fs.readFile(path.join(dest,"isl-player-action-heatmaps-"+id+".json"),"utf8"))));
const report=audit(clubs,[...old,...pending.map(x=>x.doc)],new Date().toISOString());
if(report.clubs_expected!==13||report.clubs_with_verified_player_maps!==13||
 report.match_samples!==7||report.documented_actions!==9375||report.player_match_records!==217)
 throw Error("Cross-match total or club coverage mismatch: "+JSON.stringify({
  clubs:report.clubs_with_verified_player_maps,matches:report.match_samples,
  actions:report.documented_actions,players:report.player_match_records
 }));
// Write only after ALL source files have passed validation.
for(const {filename,doc} of pending)
 await fs.writeFile(path.join(dest,filename),JSON.stringify(doc,null,2)+"\n");
await fs.mkdir("data/coverage",{recursive:true});
await fs.writeFile("data/coverage/isl-player-coverage-2026-27.json",JSON.stringify(report,null,2)+"\n");
console.log("CSU10_REVIEWED:"+JSON.stringify({
 clubs:report.clubs_with_verified_player_maps,
 matches:report.match_samples,player_match_records:report.player_match_records,
 unique_players:report.unique_provider_player_ids,actions:report.documented_actions
}));
