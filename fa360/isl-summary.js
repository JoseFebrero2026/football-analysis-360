import {validateCurrentResults} from './isl-current-results-engine.js';
import {validateOfficialGoals} from './isl-current-goals-engine.js';

export const clubIds=['656','505','1101','1102','496','2354','498','1874','506','504','1499','1252','3234'];
export const clubs=['Bengaluru FC','Chennaiyin FC','Churchill Brothers SC','East Bengal FC','FC Goa','Inter Kashi','Kerala Blasters FC','Mohun Bagan Super Giant','Mumbai City FC','NorthEast United FC','Odisha FC','Punjab FC','Sporting Club Delhi'];
export const pilotName=name=>({'Churchill Brothers SC':'Churchill Brothers','FC Goa':'FC GOA'})[name]||name;
export const regulations='https://www.indiansuperleague.com/standings/leagues-table-regulations';
// If daily results cannot be read, use only a fully reconciled, dated set of match reports.
export function fromReports(raw){
 const s=validateOfficialGoals(raw),id=name=>clubIds[clubs.indexOf(name)];
 const teams=s.references.map(t=>({...t,team:t.club,isl_club_id:id(t.club),goals_for:t.goalsFor,goals_against:t.goalsAgainst}));
 const matches=s.matches.map(m=>({...m,home_id:id(m.home),away_id:id(m.away),home_goals:m.homeGoals,away_goals:m.awayGoals,source_url:m.source}));
 return validateCurrentResults({...s,schema:'fa360.isl-current-results-v1',teams,matches,match_count:matches.length,
  checked_at:s.checkedOn+'T00:00:00Z',latest_result_date:matches.map(m=>m.date).sort().at(-1),provenance:{url:'https://www.indiansuperleague.com/standings'}});
}
export function record(t,scope='all'){
 const games=scope==='all'?t.games:['5','3','1'].includes(scope)?t.games.slice(-Number(scope)):t.games.filter(g=>g.match.id===scope);
 const sum=k=>games.reduce((n,g)=>n+g[k],0);
 const played=games.length,points=sum('points'),scored=sum('scored'),conceded=sum('conceded');
 const count=p=>games.filter(g=>g.points===p).length;
 const wins=count(3),draws=count(1),losses=count(0);
 const rate=n=>played?n/played:null;
 return {games,played,points,scored,conceded,wins,draws,losses,ppg:rate(points),gf:rate(scored),ga:rate(conceded),winRate:rate(wins*100)};
}
export function production(games,key){
 const rows=games.map(g=>[g.match.stats?.['home_'+key],g.match.stats?.['away_'+key]]);
 const complete=rows.flatMap(([h,a],i)=>[h,a].every(n=>Number.isSafeInteger(n)&&n>=0)?[games[i].home?[h,a]:[a,h]]:[]);
 return {count:complete.length,values:[0,1].map(i=>complete.length?complete.reduce((s,r)=>s+r[i],0)/complete.length:null)};
}
export function leagueOverview(input){
 const data=validateCurrentResults(input);
 const matches=[...data.matches].sort((a,b)=>a.date.localeCompare(b.date));
 const played=matches.length,goals=matches.reduce((n,m)=>n+m.home_goals+m.away_goals,0);
 // In-season rule 1.1. Exact ties share a rank. Alphabetical order is presentation only.
 const order=(a,b)=>b.points-a.points||b.gd-a.gd||b.goals_for-a.goals_for;
 const teams=data.teams.map(t=>{
  const id=String(t.isl_club_id);
  const games=matches.filter(m=>[String(m.home_id),String(m.away_id)].includes(id)).map(match=>{
   const home=String(match.home_id)===id;
   const scored=home?match.home_goals:match.away_goals,conceded=home?match.away_goals:match.home_goals;
   return {match,home,scored,conceded,opponent:home?match.away:match.home,points:scored>conceded?3:scored===conceded?1:0};
  });
  return {...t,id,gd:t.goals_for-t.goals_against,...record({games})};
 }).sort((a,b)=>order(a,b)||a.team.localeCompare(b.team));
 for(const [index,t] of teams.entries())t.rank=index&&!order(teams[index-1],t)?teams[index-1].rank:index+1;
 return {played,goals,matches,average:goals/played,teams,date:data.latest_result_date,source:data.provenance.url};
}
// A league mean is weighted by appearances. No extrapolation of absent matches.
export function compareClubs(teams,metric,scope){
 const rows=teams.map(t=>({...t,...record(t,scope)})).filter(r=>r.played);
 const games=rows.reduce((s,r)=>s+r.played,0);
 const mean=games?rows.reduce((s,r)=>s+r[metric]*r.played,0)/games:null;
 rows.sort((a,b)=>(metric==='ga'?1:-1)*(a[metric]-b[metric])||a.team.localeCompare(b.team));
 rows.forEach((r,i)=>{r.position=i&&r[metric]===rows[i-1][metric]?rows[i-1].position:i+1});
 return {rows,mean,max:Math.max(1,...rows.map(r=>r[metric]))};
}
// Paired coverage for both clubs. Use attempts, not appearances, as denominator.
export function accuracy(games){
 const complete=games.filter(({match:{stats:s}})=>['home','away'].every(side=>{
  const shots=s?.[side+'_shots'],target=s?.[side+'_target'];
  return Number.isSafeInteger(shots)&&Number.isSafeInteger(target)&&shots>=target&&target>=0;
 }));
 const shots=production(complete,'shots'),targets=production(complete,'target');
 return {count:complete.length,values:shots.values.map((n,i)=>n?100*targets.values[i]/n:null)};
}
