/* FA360 · Match-level player-map coverage, never squad or season completeness.
 * Read the reviewed map catalog, verify exact source bytes, then resolve clubs
 * through the catalog's documented provider/official IDs. No name matching. */
import fs from "node:fs/promises";
import path from "node:path";
import {createHash} from "node:crypto";
import {pathToFileURL} from "node:url";
import {validatePlayerMapCatalog, validatePlayerMapEvidence, validatePlayerMapStructure} from "../fa360/isl-player-map-catalog.js";

const COMP="IND_1_super-league",SEASON="2026/27";
const officialId=value=>typeof value==="string"&&/^[1-9]\d*$/.test(value);
const text=value=>typeof value==="string"&&value.trim().length>0;
const fail=message=>{throw Error("Cobertura de mapas ISL: "+message);};
export function validateMatch(doc){
 try{validatePlayerMapStructure(doc);return true;}catch{return false;}
}

/** A subset is valid evidence of a subset. The catalog's totals never replace
 * the records actually supplied here. Clubs must carry official IDs; strings
 * alone are insufficient to resolve a provider identity. */
export function audit(clubs,matches,checkedAt,{catalog}={}){
 validatePlayerMapCatalog(catalog);
 if(!Array.isArray(clubs)||!clubs.length||!Array.isArray(matches))fail("faltan clubes con ID o muestras.");
 if(!text(checkedAt)||!Number.isFinite(Date.parse(checkedAt)))fail("fecha de revisión inválida.");
 const byClub=new Map();
 for(const club of clubs){
  if(!officialId(club?.isl_club_id)||!text(club.name))fail("cada club necesita su ID oficial y nombre.");
  if(byClub.has(club.isl_club_id))fail("Club duplicado.");
  byClub.set(club.isl_club_id,{isl_club_id:club.isl_club_id,pitchapi_club_id:null,club:club.name,
   matches_with_player_heatmaps:0,players_with_heatmaps:0,player_match_records:0,action_count:0,match_ids:[],player_ids:[]});
 }
 const entries=new Map(catalog.matches.map(entry=>[entry.id,entry]));
 for(const sample of catalog.matches)for(const team of sample.teams){
  const entry=byClub.get(team.islClubId);
  if(!entry)fail("ID de club del catálogo ajeno a la lista oficial: "+team.islClubId);
  if(entry.pitchapi_club_id!==null&&entry.pitchapi_club_id!==team.id)fail("equivalencia de club contradictoria.");
  entry.pitchapi_club_id=team.id;
 }
 const seenMatches=new Set(),identities=new Map(),sources=[];
 for(const doc of matches){
  if(seenMatches.has(doc?.isl_match_id))fail("Partido duplicado: "+doc?.isl_match_id);
  const sample=entries.get(doc?.isl_match_id);
  if(!sample)fail("Partido sin entrada revisada: "+doc?.isl_match_id);
  validatePlayerMapEvidence(doc,sample);
  seenMatches.add(sample.id);
  sources.push({match_id:sample.id,provider:"PitchAPI",source_document:sample.path.slice(2),sha256:sample.sha256});
  for(const providerTeam of doc.teams){
   const mapped=sample.teams.find(team=>team.id===providerTeam.pitchapi_team_id);
   if(!mapped)fail("equipo sin vínculo por ID.");
   const entry=byClub.get(mapped.islClubId);
   entry.matches_with_player_heatmaps++;entry.match_ids.push(sample.id);
   entry.action_count+=providerTeam.team_actions;entry.player_match_records+=providerTeam.player_count;
   for(const player of providerTeam.players){
    const previous=identities.get(player.pitchapi_player_id);
    if(previous&&previous!==player.name)fail("ID de jugador con nombre discrepante.");
    identities.set(player.pitchapi_player_id,player.name);
    if(!entry.player_ids.includes(player.pitchapi_player_id))entry.player_ids.push(player.pitchapi_player_id);
   }
  }
 }
 const teams=[...byClub.values()].map(entry=>({...entry,
  players_with_heatmaps:entry.player_ids.length,match_ids:entry.match_ids.sort(),player_ids:entry.player_ids.sort(),
  coverage:entry.matches_with_player_heatmaps?"partial_match_sample":"not_available",
  squad_complete:false,minutes_complete:false,season_complete:false}));
 return {schema:"fa360.isl.player-coverage-audit-v1",competition:COMP,season:SEASON,checked_at:checkedAt,
  scope:"match-level on-ball action samples, NOT season heatmaps, full squad roster, minutes or remate coverage",
  catalog_path:"data/verified/isl-player-map-catalog.json",catalog_matches_expected:catalog.matches.length,
  all_catalog_samples_loaded:seenMatches.size===catalog.matches.length,
  missing_catalog_match_ids:catalog.matches.filter(entry=>!seenMatches.has(entry.id)).map(entry=>entry.id).sort(),
  clubs_expected:byClub.size,clubs_with_verified_player_maps:teams.filter(team=>team.matches_with_player_heatmaps).length,
  match_samples:seenMatches.size,unique_provider_player_ids:identities.size,
  player_match_records:teams.reduce((total,team)=>total+team.player_match_records,0),
  documented_actions:teams.reduce((total,team)=>total+team.action_count,0),
  pending:"Complete active-squad census, all fixtures, individual minutes, remates and full-season coverage remain unverified. A map sample is not a complete match study.",
  sources:sources.sort((a,b)=>a.match_id.localeCompare(b.match_id)),teams};
}

/** All catalog files must exist, keep their recorded SHA-256 and pass evidence
 * validation before any existing audit is replaced. --check is read-only. */
export async function run(dir="data/verified",output="data/coverage/isl-player-coverage-2026-27.json",{check=false}={}){
 const directory=path.resolve(dir),root=path.resolve(directory,"../..");
 const manifest=JSON.parse(await fs.readFile(path.join(directory,"isl-club-totals-current.json"),"utf8"));
 if(manifest.competition!==COMP||manifest.season!==SEASON||
  !/^\.\/data\/verified\/isl-club-totals-\d{4}-\d{2}-\d{2}\.json$/.test(manifest.path))fail("manifiesto oficial de clubes incompatible.");
 const totals=JSON.parse(await fs.readFile(path.join(root,manifest.path),"utf8"));
 const catalog=validatePlayerMapCatalog(JSON.parse(await fs.readFile(path.join(directory,"isl-player-map-catalog.json"),"utf8")));
 const docs=await Promise.all(catalog.matches.map(async entry=>{
  const bytes=await fs.readFile(path.join(root,entry.path));
  if(createHash("sha256").update(bytes).digest("hex")!==entry.sha256)fail("SHA-256 no coincide: "+entry.id);
  const doc=JSON.parse(bytes.toString("utf8"));validatePlayerMapEvidence(doc,entry);return doc;
 }));
 const report=audit(totals.clubs,docs,catalog.updatedAt,{catalog});
 if(report.match_samples!==catalog.coverage.matches||report.clubs_with_verified_player_maps!==catalog.coverage.clubs||
  report.player_match_records!==catalog.coverage.playerMatchRecords||report.unique_provider_player_ids!==catalog.coverage.uniquePlayers||
  report.documented_actions!==catalog.coverage.documentedActions)fail("los totales del catálogo no corresponden a sus archivos.");
 const serialized=JSON.stringify(report,null,2)+"\n";
 if(check){if(await fs.readFile(output,"utf8")!==serialized)fail("el informe guardado no coincide; vuelve a generar la cobertura.");}
 else {await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,serialized);}
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
 const args=process.argv.slice(2),check=args.includes("--check"),paths=args.filter(arg=>arg!=="--check");
 if(paths.length>2||args.filter(arg=>arg==="--check").length>1||paths.some(arg=>arg.startsWith("--")))fail("uso: node pipeline/isl-player-coverage.mjs [directorio] [salida] [--check]");
 const report=await run(paths[0],paths[1],{check});
 console.log(JSON.stringify({checked:check,clubs:report.clubs_expected,covered_clubs:report.clubs_with_verified_player_maps,
  samples:report.match_samples,player_match_records:report.player_match_records,unique_player_ids:report.unique_provider_player_ids,actions:report.documented_actions}));
}
