/* FA360 — official published squad snapshot, separate from registered/eligible lists.
 * Match statistics are joined only within the same club and by an unambiguous exact name.
 * Local snapshot IDs are not provider IDs. Missing leader rows never become zero.
 */
(function(root){
"use strict";
const LEAGUE="IND_1_super-league",SEASON="2026/27",DATE="2026-12-06";
const ids=Object.freeze({"Bengaluru FC":656,"Chennaiyin FC":505,"Churchill Brothers":1101,"East Bengal FC":1102,"FC GOA":496,"Inter Kashi":2354,"Kerala Blasters FC":498,"Mohun Bagan Super Giant":1874,"Mumbai City FC":506,"NorthEast United FC":504,"Odisha FC":1499,"Punjab FC":1252,"Sporting Club Delhi":3234});
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const key=s=>s.normalize("NFC").trim().replace(/\s+/g," ").toLowerCase();
function build(input,team,deps){
 const {audit,squads,clubStats}=input||{};
 if(!audit?.ok||audit.cut!=="2026-12-05"||!Object.hasOwn(audit.teams||{},team)||!Object.hasOwn(ids,team))throw Error("UNVALIDATED_CONTEXT");
 if(squads?.schema!=="fa360.isl-official-squad-snapshot-v1"||squads.competition!==LEAGUE||squads.season_context!==SEASON||squads.checked_on!==DATE||!Array.isArray(squads.clubs))throw Error("INVALID_SQUAD_SNAPSHOT");
 const found=squads.clubs.filter(c=>c?.team===team),c=found[0];
 if(found.length!==1||c.club_id!==ids[team]||!(new RegExp("^https://www\\.indiansuperleague\\.com/clubs/"+c.club_id+"-[a-z0-9-]+/squad$")).test(c.source)||!Array.isArray(c.players)||!c.players.length)throw Error("INVALID_CLUB_SQUAD");
 if(!c.players.every(p=>p&&typeof p.name==="string"&&p.name.trim()&&p.name.length<=180&&integer(p.number)&&p.number<=999&&["POR","DEF","MED","DEL"].includes(p.position)&&(p.provider_player_id===null||integer(p.provider_player_id)&&p.provider_player_id>0))||new Set(c.players.map(p=>key(p.name))).size!==c.players.length||new Set(c.players.map(p=>p.number)).size!==c.players.length)throw Error("AMBIGUOUS_SQUAD");
 const nonNullIds=c.players.map(p=>p.provider_player_id).filter(x=>x!==null);if(new Set(nonNullIds).size!==nonNullIds.length)throw Error("AMBIGUOUS_PROVIDER_IDS");
 const p=deps.profile.build({audit,clubStats},{team,scope:"all"},{reports:deps.reports,metrics:deps.metrics});
 if(p.clubId!==c.club_id)throw Error("CLUB_ID_MISMATCH");
 const sources=[c.source];
 const group=(kind)=>p[kind]?new Map(p[kind].players.map(x=>[key(x.name),x])):new Map();
 const goal=group("goals"),chance=group("chances");
 if(p.goals)sources.push(p.goals.source);if(p.chances)sources.push(p.chances.source);
 let matched=0,conflicts=0;
 const players=c.players.map(x=>{
  const g=goal.get(key(x.name)),cc=chance.get(key(x.name)),conflict=!!(g&&cc&&g.appearances!==cc.appearances);
  if(g||cc)matched++;if(conflict)conflicts++;
  return {id:"isl-snapshot-"+c.club_id+"-"+DATE+"-"+x.number,provider_player_id:x.provider_player_id,name:x.name,shirt_number:x.number,position:x.position,season:SEASON,original_snapshot_date:DATE,source_url:c.source,appearances:conflict?null:g?.appearances??cc?.appearances??null,goals:g?.value??null,chances_created:cc?.value??null,goals_appearances:g?.appearances??null,chances_appearances:cc?.appearances??null,minutes:null,statistical_scope:"official_leading_rows_only",appearance_conflict:conflict,goals_source:g?p.goals.source:null,chances_source:cc?p.chances.source:null};
 });
 return {schema:"fa360.club-roster-snapshot-v1",league:LEAGUE,team,club_id:c.club_id,original_snapshot_date:DATE,season_context:SEASON,stat_cut:audit.cut,record_count:players.length,with_individual_metrics:matched,appearance_conflicts:conflicts,source:{provider:"Indian Super League · plantilla web",url:c.source},scope:"published_squad_not_registration",sources,players};
}
const api=Object.freeze({build,LEAGUE,SEASON,DATE});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360ISLSquads=api;
})(typeof globalThis!=="undefined"?globalThis:this);
