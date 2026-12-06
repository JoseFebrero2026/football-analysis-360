/* FA360 professional reports: dated ISL cut, no estimated tactical events. */
(function(root){
"use strict";
const LEAGUE="IND_1_super-league",SEASON="2026/27",CUT="2026-12-05";
const integer=v=>Number.isSafeInteger(v)&&v>=0;
const validDate=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&v<=CUT;
const url=v=>typeof v==="string"&&/^https:\/\/[a-z0-9.-]+(?:[/?#][^\s]*)?$/i.test(v)?v:null;
const same=(a,b)=>a.date===b.date&&a.home===b.home&&a.away===b.away&&a.home_goals===b.home_goals&&a.away_goals===b.away_goals;
const isDoc=(d,s)=>d?.schema===s&&d.competition===LEAGUE&&d.season===SEASON;
const identity=m=>JSON.stringify([m.date,m.home,m.away]);
const GOAL_BANDS=Object.freeze(["1–15′","16–30′","31–45+′","46–60′","61–75′","76–90+′"]);
function goalBand(minute,added=0){
 if(!integer(minute)||minute<1||minute>90||!integer(added)||(added!==0&&minute!==45&&minute!==90))return null;
 return Math.min(5,Math.floor((minute-1)/15));
}
function goalCoverage(doc,rows,team,addSource){
 if(!isDoc(doc,"fa360.isl-goal-events-v1")||doc.cutoff!==CUT||!Array.isArray(doc.matches))return null;
 const matches=[],events=[],bins=GOAL_BANDS.map(label=>({label,gf:0,ga:0})),replays=[];
 for(const m of rows){
  const found=doc.matches.filter(x=>x&&identity(x)===identity(m));
  if(found.length!==1)continue;
  const r=found[0];
  if(!same(r,m)||r.status!=="FT"||!integer(r.match_id)||r.match_id===0||doc.matches.filter(x=>x?.match_id===r.match_id).length!==1||r.source!=="https://www.indiansuperleague.com/matchcentre/"+r.match_id||!Array.isArray(r.goals))continue;
  const keys=new Set();
  if(!r.goals.every(g=>{
   if(!g||!["home","away"].includes(g.side)||goalBand(g.minute,g.added)===null||typeof g.scorer!=="string"||!g.scorer.trim()||typeof g.own_goal!=="boolean")return false;
   const key=JSON.stringify([g.side,g.minute,g.added,g.scorer.trim(),g.own_goal]);
   if(keys.has(key))return false;keys.add(key);return true;
  })||r.goals.filter(g=>g.side==="home").length!==m.home_goals||r.goals.filter(g=>g.side==="away").length!==m.away_goals)continue;
  const refs=[addSource(r.source),...(Array.isArray(r.additional_sources)?r.additional_sources.map(addSource).filter(Boolean):[])];
  const home=m.home===team,opponent=home?m.away:m.home;
  matches.push({date:m.date,opponent,refs,gf:home?m.home_goals:m.away_goals,ga:home?m.away_goals:m.home_goals});
  for(const g of r.goals){const side=(g.side==="home")===home?"for":"against";bins[goalBand(g.minute,g.added)][side==="for"?"gf":"ga"]++;events.push({date:m.date,opponent,side,minute:g.minute,added:g.added,scorer:g.scorer,ownGoal:g.own_goal,refs:[refs[0]]})}
  if(r.video_status==="official_replay_listed_not_viewed"&&/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(r.video_url||""))replays.push({date:m.date,opponent,url:r.video_url,status:r.video_status});
 }
 if(!matches.length)return null;
 const complete=matches.length===rows.length;
 return {covered:matches.length,total:rows.length,complete,bins:complete?bins:null,sampleBins:bins,events,matches,replays,refs:[...new Set(matches.flatMap(m=>m.refs))],captured:doc.checked_on};
}
function build(input,opts){
 const {audit,sourceAudit,shooting,lineups,logs,goalEvents}=input||{};
 if(!audit?.ok||audit.cut!==CUT||!Array.isArray(audit.records)||Object.keys(audit.teams||{}).length!==13)throw Error("UNVALIDATED_CUT");
 const team=opts?.team,type=opts?.type,scope=opts?.scope,lang=opts?.lang;
 if(!Object.hasOwn(audit.teams,team)||!["rival","post","own"].includes(type)||!["all","five","last","match"].includes(scope)||!["es","en"].includes(lang))throw Error("INVALID_SELECTION");
 if((type==="post")!==(scope==="match"))throw Error("INVALID_SCOPE");
 const all=audit.teams[team].rows.slice().sort((a,b)=>a.date.localeCompare(b.date)||a.home.localeCompare(b.home)||a.away.localeCompare(b.away));
 if(!all.length||all.some(m=>!validDate(m.date)||m.league!==LEAGUE||m.season!==SEASON||!integer(m.home_goals)||!integer(m.away_goals)||m.home===m.away||!(m.home===team||m.away===team))||new Set(all.map(identity)).size!==all.length)throw Error("INVALID_MATCHES");
 let rows=scope==="all"?all:scope==="five"?all.slice(-5):scope==="last"?all.slice(-1):all.filter(m=>identity(m)===opts.match);
 if(!rows.length)throw Error("EMPTY_SCOPE");
 const sources=new Map();
 function addSource(u){const v=url(u);if(v&&!sources.has(v))sources.set(v,sources.size+1);return v?sources.get(v):null}
 const official=addSource("https://www.indiansuperleague.com/");
 const warehouse=addSource("https://github.com/oladeeayo/open-matchday");
 const archive=addSource("https://github.com/JoseFebrero2026/football-analysis-360/blob/0dfb36b6ba3d5b79d23cd4f87ace4f766b0af8c5/data/snapshots/isl-archive-2026-12-05.json");
 addSource("https://github.com/JoseFebrero2026/football-analysis-360/blob/0dfb36b6ba3d5b79d23cd4f87ace4f766b0af8c5/data/verified/isl-results-cut-2026-12-05.json");
 const audited=isDoc(sourceAudit,"fa360.public-results-source-audit-v1")&&sourceAudit.cutoff===CUT&&Array.isArray(sourceAudit.matches)&&Array.isArray(sourceAudit.sources)&&sourceAudit.sources.some(x=>x.url==="https://www.indiansuperleague.com/schedule-fixtures");
 const recentSource=audited?addSource("https://www.indiansuperleague.com/schedule-fixtures"):null;
 const secondary=audited?addSource(sourceAudit.sources.find(x=>x.type==="secondary")?.url):null;
 const clubLogs=isDoc(logs,"fa360.team-match-review-v1")&&logs.team===team&&Array.isArray(logs.matches)&&Array.isArray(logs.sources)?logs:null;
 const clubLineups=isDoc(lineups,"fa360.isl.nominal-lineups-v1")&&lineups.team===team&&Array.isArray(lineups.matches)?lineups:null;
 const matches=rows.map(m=>{
  const home=m.home===team,opponent=home?m.away:m.home,gf=home?m.home_goals:m.away_goals,ga=home?m.away_goals:m.home_goals;
  const individual=!!(audited&&sourceAudit.matches.some(x=>x.status==="FT"&&same(x,m)));
  const review=clubLogs?.matches.filter(r=>r.date===m.date&&r.opponent===opponent&&r.venue===(home?"home":"away")&&r.gf===gf&&r.ga===ga&&["reported","official_matchcentre_confirmed"].includes(r.date_status));
  const l=review?.length===1?review[0]:null;
  const validLines=clubLineups?.matches.filter(r=>r.date===m.date&&r.opponent===opponent&&url(r.source)&&Array.isArray(r.lines)&&r.lines.length>=2&&r.lines.every(x=>Array.isArray(x)&&x.length>0&&x.every(integer))&&r.lines[0].length===1&&r.lines.flat().length===11&&new Set(r.lines.flat()).size===11&&r.lines.slice(1).map(x=>x.length).join("-")===r.formation);
  const lineup=validLines?.length===1?validLines[0]:null;
  const reviewRefs=l?clubLogs.sources.map(addSource).filter(Boolean):[];
  return {date:m.date,opponent,venue:home?"home":"away",gf,ga,outcome:gf>ga?"W":gf<ga?"L":"D",individual,refs:[official,warehouse,archive,...(individual?[recentSource,secondary].filter(Boolean):[]),...(m.source_url?[addSource(m.source_url)].filter(Boolean):[])],possession:l&&reviewRefs.length&&Number.isFinite(l.possession)&&l.possession>=0&&l.possession<=100?l.possession:null,formation:l&&reviewRefs.length&&/^\d(?:-\d){1,5}$/.test(l.formation||"")?l.formation:null,reviewRefs,lineup:lineup?{formation:lineup.formation,lines:lineup.lines.map(x=>x.slice()),conflict:!!lineup.alternate_formation||!!(l?.formation&&l.formation!==lineup.formation),alternate:typeof lineup.alternate_formation==="string"?(lineup.alternate_formation.match(/\d(?:-\d){1,5}/)||[])[0]||null:null,ref:addSource(lineup.source)}:null};
 });
 const totals=matches.reduce((v,m)=>({gf:v.gf+m.gf,ga:v.ga+m.ga,w:v.w+(m.outcome==="W"),d:v.d+(m.outcome==="D"),l:v.l+(m.outcome==="L"),cs:v.cs+(m.ga===0)}),{gf:0,ga:0,w:0,d:0,l:0,cs:0});
 const n=matches.length,full=n===all.length,ppg=(3*totals.w+totals.d)/n;
 let shot=null;
 if(full&&type!=="post"&&isDoc(shooting,"fa360.current-shooting-review-v1")&&shooting.status==="provisional_cross_source"&&Array.isArray(shooting.teams)&&Array.isArray(shooting.sources)&&shooting.sources.filter(url).length>=2){
  const found=shooting.teams.filter(x=>x.team===team&&x.status==="table_agreement_pending_match_audit"&&x.matches===n&&integer(x.shots)&&integer(x.shots_on_target)&&x.shots_on_target<=x.shots);
  if(found.length===1){const t=found[0];shot={total:t.shots,onTarget:t.shots_on_target,perGame:t.shots/n,accuracy:t.shots?100*t.shots_on_target/t.shots:null,captured:shooting.retrieved_at,refs:shooting.sources.map(addSource).filter(Boolean)}}
 }
 const goalTimes=goalCoverage(goalEvents,rows,team,addSource);
 return {team,type,scope,lang,recipient:String(opts.recipient||"").trim().slice(0,100),season:SEASON,cut:CUT,matches,n,full,totals,points:3*totals.w+totals.d,ppg,position:full&&type!=="post"?audit.teams[team].position:null,verified:matches.filter(m=>m.individual).length,shot,latestLineup:[...matches].reverse().find(m=>m.lineup)||null,sources:[...sources].map(([url,id])=>({id,url})),sections:{tactical:opts.tactical!==false},spatial:null,goalTimes,video:null};
}
const api=Object.freeze({build,identity,goalBand,GOAL_BANDS,LEAGUE,SEASON,CUT});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360Reports=api;
})(typeof globalThis!=="undefined"?globalThis:this);
