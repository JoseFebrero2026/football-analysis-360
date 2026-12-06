/* FOOTBALL ANALYSIS 360° — Conciliación de resultados ISL con corte oficial.
 * Nunca equipara un almacén parcial con la clasificación real. Sin mezcla de
 * copas, otras ligas o temporadas. La verificación oficial tiene fecha y fuente.
 */
(function(global){
"use strict";
const LEAGUE="IND_1_super-league",SEASON="2026/27",TEAM="FC GOA";
const number=x=>Number.isSafeInteger(x)&&x>=0;
function scores(records,team){
 const seen=new Set(),out=[];
 for(const m of records){
  if(m?.league!==LEAGUE||m.season!==SEASON||!m.date||m.date>"2026-12-06"||
   !(m.home===team||m.away===team)||!number(m.home_goals)||!number(m.away_goals))continue;
  const key=[m.date,m.home,m.away].join("|");
  if(seen.has(key))throw Error("Encuentros duplicados en la fuente: "+key);
  seen.add(key);
  const own=m.home===team?m.home_goals:m.away_goals;
  const opp=m.home===team?m.away_goals:m.home_goals;
  out.push({...m,result:own>opp?"V":own===opp?"E":"D",our_goals:own,opp_goals:opp});
 }
 return out.sort((a,b)=>a.date.localeCompare(b.date));
}
function totals(records){
 const wins=records.filter(m=>m.result==="V").length,draws=records.filter(m=>m.result==="E").length;
 return {played:records.length,wins,draws,losses:records.length-wins-draws,
  goals_for:records.reduce((n,m)=>n+m.our_goals,0),
  goals_against:records.reduce((n,m)=>n+m.opp_goals,0),points:3*wins+draws};
}
function sane(standings){
 if(!standings||!["played","wins","draws","losses","goals_for","goals_against","points"].every(k=>number(standings[k])))return false;
 return standings.wins+standings.draws+standings.losses===standings.played&&standings.points===3*standings.wins+standings.draws;
}
function audit(league,official,team=TEAM){
 const base={ok:false,reason:"No se puede reconciliar el archivo con la fuente oficial",league:LEAGUE,season:SEASON,
   archive:null,verified:null,added:0,records:[],cut:null};
 if(team!==TEAM)return {...base,reason:"Solo se ha validado FC Goa, no otro club"};
 if(league?.schema!=="fa360.league-v1"||league.competition!==LEAGUE||league.season!==SEASON||
    !Array.isArray(league.matches))return {...base,reason:"Competiciones o temporadas incompatibles"};
 if(official?.schema!=="fa360.official-club-verification-v1"||official.competition!==LEAGUE||
    official.season!==SEASON||official.club!==TEAM||official.as_of!=="2026-12-06"||
    !sane(official.standings)||!official.ranking_source?.url?.startsWith("https://www.indiansuperleague.com/"))
  return {...base,reason:"Clasificación oficial ausente o sin identificación suficiente"};
 let archive;try{archive=scores(league.matches,TEAM)}catch(e){return {...base,reason:e.message}}
 if(league.matches.some(m=>(m.home===TEAM||m.away===TEAM)&&
    (m.league!==LEAGUE||m.season!==SEASON)))return {...base,reason:"El almacén mezcla partidos de distintas competiciones"};
 const archiveTotal=totals(archive),target=official.standings;
 const existingKeys=new Set(archive.map(m=>[m.date,m.home,m.away].join("|")));
 const additions=[];
 for(const game of official.recent_matches||[]){
  if(game.competition!==LEAGUE||game.season!==SEASON||game.date>official.as_of||
     !number(game.home_goals)||!number(game.away_goals)||!(game.home===TEAM||game.away===TEAM))continue;
  const key=[game.date,game.home,game.away].join("|");
  if(existingKeys.has(key)){
   const original=archive.find(m=>[m.date,m.home,m.away].join("|")===key);
   if(original.home_goals!==game.home_goals||original.away_goals!==game.away_goals)
    return {...base,reason:"Resultado diferente en la fuente oficial y el almacén: "+key,archive:archiveTotal};
   continue;
  }
  if(game.status!=="FT"||!game.source_url?.startsWith("https://www.indiansuperleague.com/"))
   return {...base,reason:"El resultado adicional carece de fuente oficial",archive:archiveTotal};
  additions.push({...game,league:LEAGUE,source:"official-verified",original_provider:"Indian Super League"});
  existingKeys.add(key);
 }
 const rows=scores([...archive,...additions],TEAM),sum=totals(rows);
 const metricKeys=["played","wins","draws","losses","goals_for","goals_against","points"];
 const match=metricKeys.every(k=>sum[k]===target[k]);
 if(!match)return {...base,archive:archiveTotal,verified:target,added:additions.length,
   reason:"El resultado consolidado no coincide con la clasificación oficial; no se publican cifras combinadas"};
 return {ok:true,reason:"Conciliado con la clasificación oficial al 06/12/2026",
   league:LEAGUE,season:SEASON,cut:official.as_of,archive:archiveTotal,verified:sum,
   official_position:target.position,added:additions.length,records:rows,
   source:official.ranking_source.url,archived_at:league.updated_at,
   flags:{archive_partial:additions.length>0,stale_after_cut:league.matches.some(m=>
     (m.home===TEAM||m.away===TEAM)&&m.date>official.as_of)}};
}
global.FA360LeagueAudit=Object.freeze({audit,scores,totals});
})(typeof window!=="undefined"?window:globalThis);
