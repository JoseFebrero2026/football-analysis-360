/* FA360 · player coverage audit: complete ISL ambition, honest gaps.
 * Reads verified match-level player heatmaps; does NOT invent squad membership,
 * minutes, tracking, player positions or season heatmaps.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";
const COMP="IND_1_super-league",SEASON="2026/27";
const ident=/^p_[A-Za-z0-9]+$/;
const validN=n=>Number.isSafeInteger(n)&&n>=0;
const normal=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
export function validateMatch(doc){
 if(!doc||doc.schema!=="fa360.isl.player-action-heatmaps-v1"||doc.competition!==COMP||
 doc.season!==SEASON||!/^194[0-9]+$/.test(doc.isl_match_id)||
 doc.grid?.columns!==16||doc.grid?.rows!==12||doc.grid?.frame!=="acting_ltr"||
 !Array.isArray(doc.teams)||doc.teams.length!==2)return false;
 let players=0,actions=0;
 const teamIDs=new Set();
 for(const club of doc.teams){
  if(!club.name||!club.pitchapi_team_id||teamIDs.has(club.pitchapi_team_id)||
    !validN(club.player_count)||!validN(club.team_actions)||
    !Array.isArray(club.players)||club.players.length!==club.player_count)return false;
  teamIDs.add(club.pitchapi_team_id);
  const seen=new Set();let subtotal=0;
  for(const p of club.players){
   if(!ident.test(p.pitchapi_player_id)||seen.has(p.pitchapi_player_id)||
      typeof p.name!=="string"||!p.name.trim()||!validN(p.actions)||!Array.isArray(p.cells))return false;
   seen.add(p.pitchapi_player_id);
   let count=0;const cells=new Set();
   for(const cell of p.cells){
    if(!Array.isArray(cell)||cell.length!==3||!cell.every(validN)||
        cell[0]>=16||cell[1]>=12||cells.has(cell[0]+":"+cell[1]))return false;
    cells.add(cell[0]+":"+cell[1]);count+=cell[2];
   }
   if(count!==p.actions)return false;
   subtotal+=count;players++;
  }
  if(subtotal!==club.team_actions)return false;
  actions+=subtotal;
 }
 return players===doc.coverage?.players_with_grid&&
   actions===doc.coverage?.documented_actions&&doc.coverage?.matches===1;
}
export function audit(clubs,matches,checkedAt){
 if(!Array.isArray(clubs)||!clubs.length)throw Error("Lista de clubes ISL vacia.");
 const roster=clubs.map(c=>typeof c==="string"?c:c.name).filter(Boolean);
 if(new Set(roster.map(normal)).size!==roster.length)throw Error("Club duplicado.");
 const byClub=new Map(roster.map(name=>[normal(name),{club:name,matches_with_player_heatmaps:0,
   players_with_heatmaps:0,player_match_records:0,action_count:0,player_ids:[]}]));
 const seenMatches=new Set(),identities=new Map();
 for(const doc of matches){
  if(!validateMatch(doc)||seenMatches.has(doc.isl_match_id))throw Error("Partido invalido o duplicado: "+doc?.isl_match_id);
  seenMatches.add(doc.isl_match_id);
  for(const club of doc.teams){
   const entry=byClub.get(normal(club.name));
   if(!entry)throw Error("Equipo del partido fuera del catalogo oficial: "+club.name);
   entry.matches_with_player_heatmaps++;
   entry.action_count+=club.team_actions;
   entry.player_match_records+=club.player_count;
   for(const p of club.players){
    const prev=identities.get(p.pitchapi_player_id);
    if(prev&&prev.name!==p.name)throw Error("ID de jugador con nombre discrepante.");
    identities.set(p.pitchapi_player_id,{name:p.name,team_id:club.pitchapi_team_id});
    if(!entry.player_ids.includes(p.pitchapi_player_id))entry.player_ids.push(p.pitchapi_player_id);
   }
  }
 }
 for(const v of byClub.values())v.players_with_heatmaps=v.player_ids.length;
 const teams=[...byClub.values()].map(v=>({...v,
  player_ids:v.player_ids.sort(),coverage:v.matches_with_player_heatmaps?"partial_match_sample":"not_available",
  squad_complete:false,minutes_complete:false}));
 return {schema:"fa360.isl.player-coverage-audit-v1",competition:COMP,season:SEASON,
   checked_at:checkedAt,scope:"match-level on-ball action samples, NOT season heatmaps or full squad roster",
   clubs_expected:roster.length,clubs_with_verified_player_maps:teams.filter(t=>t.matches_with_player_heatmaps).length,
   match_samples:seenMatches.size,unique_provider_player_ids:identities.size,
   player_match_records:teams.reduce((n,t)=>n+t.player_match_records,0),
   documented_actions:teams.reduce((n,t)=>n+t.action_count,0),
   pending:"Full active-squad census, all fixtures, player minutes and per-match heatmaps via licensed API",
   sources:matches.map(m=>({match_id:m.isl_match_id,provider:"PitchAPI",source_document:"data/verified/isl-player-action-heatmaps-"+m.isl_match_id+".json"})),
   teams};
}
export async function run(dir="data/verified",output="data/coverage/isl-player-coverage-2026-27.json"){
 const totals=JSON.parse(await fs.readFile(path.join(dir,"isl-club-totals-2026-12-07.json"),"utf8"));
 const catalog=totals.clubs.map(t=>t.name);
 const files=(await fs.readdir(dir)).filter(f=>/^isl-player-action-heatmaps-\d+\.json$/.test(f)).sort();
 const docs=await Promise.all(files.map(async f=>JSON.parse(await fs.readFile(path.join(dir,f),"utf8"))));
 const report=audit(catalog,docs,new Date().toISOString());
 await fs.mkdir(path.dirname(output),{recursive:true});
 await fs.writeFile(output,JSON.stringify(report,null,2)+"\n");
 console.log(JSON.stringify({clubs:report.clubs_expected,covered_clubs:report.clubs_with_verified_player_maps,
   samples:report.match_samples,player_match_records:report.player_match_records,
   unique_player_ids:report.unique_provider_player_ids,actions:report.documented_actions}));
 return report;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)await run(process.argv[2],process.argv[3]);
