/* FA360 — common ISL club profile, independent of the UI.
 * Data is dated. Provider aggregates never leak into a smaller selection.
 * No tracking, xG, pass network or tactical phase is inferred from results.
 */
(function(root){
"use strict";
const LEAGUE="IND_1_super-league",SEASON="2026/27",CUT="2026-12-05";
const SCOPES=Object.freeze(["all","recent","home","away"]);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const rate=(v,n)=>n?v/n:null;
const own=(o,k)=>o&&Object.hasOwn(o,k);
const fbNames=Object.freeze({"Bengaluru FC":"Bengaluru","Chennaiyin FC":"Chennaiyin","Churchill Brothers":"Churchill Bros","East Bengal FC":"East Bengal","FC GOA":"Goa","Inter Kashi":"Inter Kashi","Kerala Blasters FC":"Kerala Blasters","Mohun Bagan Super Giant":"Mohun Bagan","Mumbai City FC":"Mumbai City","NorthEast United FC":"NorthEast United","Odisha FC":"Odisha","Punjab FC":"Punjab"});
const ids=Object.freeze({"Bengaluru FC":656,"Chennaiyin FC":505,"Churchill Brothers":1101,"East Bengal FC":1102,"FC GOA":496,"Inter Kashi":2354,"Kerala Blasters FC":498,"Mohun Bagan Super Giant":1874,"Mumbai City FC":506,"NorthEast United FC":504,"Odisha FC":1499,"Punjab FC":1252,"Sporting Club Delhi":3234});
function clubRecord(doc,audit,team){
 if(doc?.schema!=="fa360.isl-club-stat-review-v1"||doc.competition!==LEAGUE||doc.season!==SEASON||doc.cutoff!==audit.cut||!Array.isArray(doc.teams))return null;
 const matches=doc.teams.filter(x=>x?.team===team);
 const r=matches[0];
 return matches.length===1&&r.club_id===ids[team]&&r.played===audit.teams[team].played?r:null;
}
function leaders(group,kind,doc,audit,team){
 const src=doc?.sources?.[kind],r=group;
 const validSource=kind==="goals"?"https://www.indiansuperleague.com/stats/944-128-goals-club-statistics":"https://www.indiansuperleague.com/stats/944-198-chances-created-club-statistics";
 const expected=kind==="goals"?"team_total_matches_reconciled_cut":"official_table_match_count_compatible";
 if(!r||src!==validSource||r.status!==expected||r.coverage!=="visible_leading_rows_only"||!integer(r.total)||!Array.isArray(r.players)||r.players.length>5||!r.players.every(p=>p&&typeof p.name==="string"&&p.name.trim()&&integer(p.appearances)&&p.appearances>0&&p.appearances<=audit.teams[team].played&&integer(p.value)))return null;
 if(new Set(r.players.map(p=>p.name.trim())).size!==r.players.length||r.players.reduce((n,p)=>n+p.value,0)>r.total||kind==="goals"&&r.total!==audit.teams[team].gf)return null;
 return {total:r.total,perGame:rate(r.total,audit.teams[team].played),players:r.players.slice().sort((a,b)=>b.value-a.value),status:r.status,source:src,captured:doc.checked_on,scope:"visible_leading_rows_only"};
}
function misc(r,doc,n,team){
 if(!r||!own(fbNames,team)||r.provider_name!==fbNames[team]||r.status!=="single_provider_table_match_count_compatible"||doc?.sources?.fbref_standard!=="https://fbref.com/en/comps/82/Indian-Super-League-Stats"||doc?.sources?.fbref_misc!=="https://fbref.com/en/comps/82/2026-2027/2027-Indian-Super-League-Stats"||!Number.isFinite(r.possession_pct)||r.possession_pct<0||r.possession_pct>100||!["players_used","crosses","interceptions","tackles_won","fouls"].every(k=>integer(r[k])))return null;
 return {playersUsed:r.players_used,possession:r.possession_pct,crosses:r.crosses,crossesPG:rate(r.crosses,n),interceptions:r.interceptions,interceptionsPG:rate(r.interceptions,n),tacklesWon:r.tackles_won,tacklesWonPG:rate(r.tackles_won,n),fouls:r.fouls,foulsPG:rate(r.fouls,n),status:r.status,sources:[doc.sources.fbref_standard,doc.sources.fbref_misc],captured:doc.checked_on};
}
function build(input,opts,dependencies){
 const {audit,clubStats,goalEvents,shooting,sourceAudit}=input||{};
 const {reports,metrics}=dependencies||{};
 if(!audit?.ok||audit.cut!==CUT||!Array.isArray(audit.records)||Object.keys(audit.teams||{}).length!==13||!reports?.build||!metrics?.profile||!metrics?.benchmark)throw Error("UNVALIDATED_CUT");
 const team=opts?.team,scope=opts?.scope;
 if(!own(audit.teams,team)||!own(ids,team)||!SCOPES.includes(scope))throw Error("INVALID_SELECTION");
 const p=metrics.profile(audit,team),benchmark=metrics.benchmark(audit,scope);
 if(!p||!benchmark)throw Error("INVALID_PROFILE");
 const all=audit.teams[team].rows.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.home.localeCompare(b.home)||a.away.localeCompare(b.away));
 const rows=scope==="all"?all:scope==="recent"?all.slice(-5):all.filter(m=>scope==="home"?m.home===team:m.away===team);
 const selected=p[scope];if(rows.length!==selected.n)throw Error("INCOMPATIBLE_SCOPE");
 const bins=reports.GOAL_BANDS.map(label=>({label,gf:0,ga:0})),events=[],documented=[],matches=[];
 for(const m of rows){
  const one=reports.build({audit,goalEvents,sourceAudit},{team,type:"post",scope:"match",match:reports.identity(m),lang:"es"});
  const info=one.matches[0],g=one.goalTimes;
  const source=g?.complete?one.sources.find(s=>s.id===g.matches[0].refs[0])?.url||null:null;
  matches.push({...info,refs:undefined,reviewRefs:undefined,source,identity:reports.identity(m),goalCoverage:!!g?.complete});
  if(g?.complete){
   documented.push({date:info.date,opponent:info.opponent,source});
   g.bins.forEach((b,i)=>{bins[i].gf+=b.gf;bins[i].ga+=b.ga});
   for(const e of g.events)events.push({...e,refs:undefined,source});
  }
 }
 const timing={covered:documented.length,total:rows.length,complete:rows.length>0&&documented.length===rows.length,bins:documented.length?bins:null,events,documented,status:!documented.length?"unavailable":documented.length===rows.length?"complete":"partial"};
 let chances=null,goals=null,provider=null,shot=null;
 if(scope==="all"){
  const row=clubRecord(clubStats,audit,team);
  if(row){chances=leaders(row.chances,"chances",clubStats,audit,team);goals=leaders(row.goals,"goals",clubStats,audit,team);provider=misc(row.fbref,clubStats,rows.length,team)}
  const full=reports.build({audit,shooting},{team,type:"rival",scope:"all",lang:"es"});
  if(full.shot)shot={...full.shot,sources:full.sources.filter(s=>full.shot.refs.includes(s.id)).map(s=>s.url),status:"provisional_cross_source"};
 }
 return {team,clubId:ids[team],scope,season:SEASON,cut:audit.cut,position:scope==="all"?audit.teams[team].position:null,selected,benchmark,matches,timing,chances,goals,provider,shot,spatial:null,video:null};
}
function coverage(input,dependencies){
 const {audit}=input||{};
 if(!audit?.ok)throw Error("UNVALIDATED_CUT");
 return Object.keys(audit.teams).map(team=>{
  const r=build(input,{team,scope:"all"},dependencies);
  return {team,n:r.selected.n,goalEvents:r.timing.covered,chances:r.chances!==null,goals:r.goals!==null,provider:r.provider!==null,shot:r.shot!==null,spatial:false};
 });
}
const api=Object.freeze({build,coverage,SCOPES,LEAGUE,SEASON,CUT});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360ClubProfile=api;
})(typeof globalThis!=="undefined"?globalThis:this);
