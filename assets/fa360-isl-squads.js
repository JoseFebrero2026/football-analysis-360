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

const OFFICIAL=Object.freeze({
 assists:"https://www.indiansuperleague.com/stats/944-153-assists-player-statistics",
 saves:"https://www.indiansuperleague.com/stats/944-140-saves-player-statistics",
 clean_sheets:"https://www.indiansuperleague.com/stats/944-141-clean-sheets-player-statistics"
});
const FB_FIELDS=Object.freeze(["goals","assists","fouls","crosses","interceptions","tackles_won","shots","shots_on_target"]);
const fbUrl=u=>typeof u==="string"&&/^https:\/\/fbref\.com\/en\/squads\/[0-9a-f]{8}\/(?:[a-zA-Z0-9-]+\/)*[a-zA-Z0-9-]+$/.test(u);
const norm=s=>key(s.normalize("NFD").replace(/[\u0300-\u036f]/g,""));
const playerId=s=>typeof s==="string"&&/^[a-f0-9]{8}$/.test(s);
const identityUrl=(url,id)=>playerId(id)&&typeof url==="string"&&url.startsWith("https://fbref.com/en/players/"+id+"/");
function enrich(review,recheck,audit,c){
 const official=new Map(),provider=new Map(),pending=new Set();
 if(review?.schema!=="fa360.isl-player-metric-review-v1"||review.competition!==LEAGUE||review.season!==SEASON||review.cutoff!==audit.cut||review.checked_on!==DATE)return {official,provider,pending};
 const roster=new Map(c.players.map(x=>[key(x.name),x])),team=audit.teams[c.team];
 function identity(r){const x=typeof r?.name==="string"?roster.get(key(r.name)):null;return x&&x.number===r.shirt_number?x:null}
 for(const [metric,source] of Object.entries(OFFICIAL)){
  const groups=(Array.isArray(review.official)?review.official:[]).filter(g=>g?.metric===metric);
  if(groups.length!==1)continue;
  const g=groups[0];if(g.source!==source||g.scope!=="visible_leading_rows_only"||!Array.isArray(g.rows))continue;
  const rows=g.rows.filter(r=>r?.team===c.team);
  for(const r of rows){
   const x=identity(r);
   if(!x||r.club_id!==c.club_id||rows.filter(v=>typeof v.name==="string"&&key(v.name)===key(r.name)).length!==1||!integer(r.appearances)||r.appearances<1||r.appearances>team.played||!integer(r.value)||metric!=="assists"&&x.position!=="POR"||metric==="clean_sheets"&&r.value>r.appearances||metric==="assists"&&r.value>team.gf)continue;
   const k=key(x.name),record=official.get(k)||{};
   record[metric]={value:r.value,appearances:r.appearances,source,status:"official_leading_rows_only"};
   official.set(k,record);
  }
 }
 const blocks=(Array.isArray(review.provider)?review.provider:[]).filter(b=>b?.team===c.team);
 if(blocks.length!==1)return {official,provider,pending};
 const b=blocks[0];
 if(b.club_id!==c.club_id||!fbUrl(b.source)||b.scope!=="selected_visible_rows_only"||!["played","gf","ga","points"].every(k=>b[k]===team[k])||!Array.isArray(b.rows))return {official,provider,pending};
 // Identity audit is linked to the two archived blobs and exact row fields.
 // The recorded SHAs are provenance pointers, not a runtime cryptographic check.
 const confirmed=recheck?.schema==="fa360.isl-player-evidence-recheck-v1"&&recheck.competition===LEAGUE&&recheck.season===SEASON&&recheck.cutoff===audit.cut&&recheck.checked_on===DATE&&recheck.review_blob_sha==="d150e97b789c422418b65ee65d393f63f8bd4f32"&&recheck.squad_blob_sha==="1d5d13a1b55afce1bcaf2741b1cc2657a302ea67"&&Array.isArray(recheck.identity_confirmed)?recheck.identity_confirmed:[];
 const allRows=(review.provider||[]).flatMap(t=>Array.isArray(t?.rows)?t.rows:[]);
 for(const r of b.rows){
  const x=identity(r);
  if(!x||b.rows.filter(v=>typeof v.name==="string"&&key(v.name)===key(r.name)).length!==1)continue;
  const k=key(x.name);
  const exact=r.identity_status==="exact_name_within_club"&&r.provider_name===x.name;
  const original=r.identity_status==="provider_profile_name_confirmed"&&identityUrl(r.identity_source,r.fbref_player_id)&&allRows.filter(y=>y.fbref_player_id===r.fbref_player_id).length===1;
  const entries=confirmed.filter(y=>y?.team===c.team&&y.club_id===c.club_id&&y.name===x.name&&y.shirt_number===x.number&&y.provider_name===r.provider_name&&y.metric_source===b.source&&y.status==="identity_confirmed_only"&&y.numeric_values_revalidated===false&&typeof y.provider_full_name==="string"&&norm(y.provider_full_name)===norm(x.name)&&identityUrl(y.identity_source,y.fbref_player_id));
  const checked=r.identity_status==="manual_name_variant_pending_id_confirmation"&&entries.length===1&&confirmed.filter(y=>y.fbref_player_id===entries[0].fbref_player_id).length===1&&!allRows.some(y=>y.fbref_player_id===entries[0].fbref_player_id);
  if(!exact&&!original&&!checked){pending.add(k);continue}
  if(!integer(r.appearances)||r.appearances<1||r.appearances>team.played||!integer(r.starts)||r.starts>r.appearances||!integer(r.minutes)||r.minutes<1||r.minutes>90*r.appearances||!FB_FIELDS.every(k=>r[k]===null||integer(r[k]))||r.goals>team.gf||r.assists>team.gf||r.shots!==null&&r.shots_on_target!==null&&r.shots_on_target>r.shots){pending.add(k);continue}
  const identityRecord=checked?entries[0]:original?r:null;
  provider.set(k,{name:r.provider_name,fbref_player_id:identityRecord?.fbref_player_id??null,identity_source:identityRecord?.identity_source??null,identity_status:exact?"exact_name_within_club":checked?"rechecked_full_name":"documented_name_variant",status:"provider_reported_club_cut_compatible",source:b.source,appearances:r.appearances,starts:r.starts,minutes:r.minutes,...Object.fromEntries(FB_FIELDS.map(k=>[k,r[k]]))});
 }
 return {official,provider,pending};
}

function build(input,team,deps){
 const {audit,squads,clubStats,playerReview,identityReview}=input||{};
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
 const enrichment=enrich(playerReview,identityReview,audit,c);
 let matched=0,conflicts=0,withMinutes=0,withOfficialExtra=0,providerPending=0;
 const players=c.players.map(x=>{
  const k=key(x.name),g=goal.get(k),cc=chance.get(k),o=enrichment.official.get(k)||{},fb=enrichment.provider.get(k)||null;
  const app=[g?.appearances,cc?.appearances,...Object.values(o).map(v=>v.appearances),fb?.appearances].filter(Number.isSafeInteger);
  const conflict=new Set(app).size>1,metricConflicts=[];
  if(conflict)metricConflicts.push("appearances");
  if(g&&fb?.goals!=null&&g.value!==fb.goals)metricConflicts.push("goals");
  if(o.assists&&fb?.assists!=null&&o.assists.value!==fb.assists)metricConflicts.push("assists");
  if(g||cc||Object.keys(o).length||fb)matched++;
  if(conflict)conflicts++;
  if(fb)withMinutes++;
  if(Object.keys(o).length)withOfficialExtra++;
  if(enrichment.pending.has(k))providerPending++;
  for(const item of Object.values(o))if(!sources.includes(item.source))sources.push(item.source);
  if(fb&&!sources.includes(fb.source))sources.push(fb.source);
  const goalValue=g?.value??fb?.goals??null,assistValue=o.assists?.value??fb?.assists??null;
  const per90=field=>fb&&fb[field]!==null&&!conflict&&!metricConflicts.includes(field)?fb[field]*90/fb.minutes:null;
  return {id:"isl-snapshot-"+c.club_id+"-"+DATE+"-"+x.number,provider_player_id:x.provider_player_id,name:x.name,shirt_number:x.number,position:x.position,season:SEASON,original_snapshot_date:DATE,source_url:c.source,appearances:conflict?null:app[0]??null,goals:metricConflicts.includes("goals")?null:goalValue,chances_created:cc?.value??null,assists:metricConflicts.includes("assists")?null:assistValue,saves:o.saves?.value??null,clean_sheets:o.clean_sheets?.value??null,goals_appearances:g?.appearances??null,chances_appearances:cc?.appearances??null,minutes:fb?.minutes??null,starts:fb?.starts??null,goals_per90:per90("goals"),assists_per90:per90("assists"),statistical_scope:"official_leading_rows_and_provider_selected_rows",appearance_conflict:conflict,metric_conflicts:metricConflicts,goals_source:g?p.goals.source:fb?.goals!=null?fb.source:null,chances_source:cc?p.chances.source:null,official_goals:g?.value??null,official_metric_rows:o,fbref_stats:fb,provider_identity_pending:enrichment.pending.has(k)};
 });
 return {schema:"fa360.club-roster-snapshot-v1",league:LEAGUE,team,club_id:c.club_id,original_snapshot_date:DATE,season_context:SEASON,stat_cut:audit.cut,record_count:players.length,with_individual_metrics:matched,with_minutes:withMinutes,with_official_extra:withOfficialExtra,provider_identity_pending:providerPending,appearance_conflicts:conflicts,source:{provider:"Indian Super League · plantilla web",url:c.source},scope:"published_squad_not_registration",sources,players};
}
const api=Object.freeze({build,LEAGUE,SEASON,DATE});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360ISLSquads=api;
})(typeof globalThis!=="undefined"?globalThis:this);
