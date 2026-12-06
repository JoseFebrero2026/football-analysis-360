/* FA360 — rates calculated exclusively from the reconciled results cut.
 * Home/away means nominal fixture designation, not physical venue.
 * No xG, pressure, tactics, tracking or event locations inferred from results.
 */
(function(root){
"use strict";
const scopes=["all","recent","home","away"];
function tally(rows,team){
 const n=rows.length;let gf=0,ga=0,w=0,d=0,clean=0,scored=0;
 for(const m of rows){
  const home=m.home===team,f=home?m.home_goals:m.away_goals,a=home?m.away_goals:m.home_goals;
  gf+=f;ga+=a;w+=Number(f>a);d+=Number(f===a);clean+=Number(a===0);scored+=Number(f>0);
 }
 const points=3*w+d,rate=x=>n?x/n:null,pct=x=>n?100*x/n:null;
 return {n,gf,ga,wins:w,draws:d,losses:n-w-d,points,ppg:rate(points),gfpg:rate(gf),gapg:rate(ga),scoredPct:pct(scored),cleanPct:pct(clean),winPct:pct(w)};
}
function profile(audit,team){
 if(!audit?.ok||!Array.isArray(audit.records)||!audit.teams||!Object.hasOwn(audit.teams,team))return null;
 const rows=audit.records.filter(m=>m.home===team||m.away===team).slice().sort((a,b)=>a.date.localeCompare(b.date));
 if(rows.some(m=>m.season!=="2026/27"||m.league!=="IND_1_super-league"||m.date>audit.cut||!Number.isSafeInteger(m.home_goals)||m.home_goals<0||!Number.isSafeInteger(m.away_goals)||m.away_goals<0))return null;
 const all=tally(rows,team),t=audit.teams[team];
 if(all.n!==t.played||all.gf!==t.gf||all.ga!==t.ga||all.points!==t.points)return null;
 return {team,cut:audit.cut,all,recent:tally(rows.slice(-5),team),home:tally(rows.filter(m=>m.home===team),team),away:tally(rows.filter(m=>m.away===team),team)};
}
function benchmark(audit,scope="all"){
 if(!audit?.ok||!scopes.includes(scope)||!audit.teams)return null;
 const values=Object.keys(audit.teams).map(team=>profile(audit,team)?.[scope]);
 if(!values.length||values.some(v=>!v))return null;
 const n=values.reduce((s,v)=>s+v.n,0);if(!n)return null;
 const sum=k=>values.reduce((s,v)=>s+v[k],0);
 const weighted=k=>values.reduce((s,v)=>s+(v[k]??0)*v.n,0)/n;
 return {n,ppg:sum("points")/n,gfpg:sum("gf")/n,gapg:sum("ga")/n,scoredPct:weighted("scoredPct"),cleanPct:weighted("cleanPct"),winPct:weighted("winPct")};
}
const api=Object.freeze({profile,benchmark});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360RivalMetrics=api;
})(typeof globalThis!=="undefined"?globalThis:this);
