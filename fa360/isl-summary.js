import {validateCurrentResults} from './isl-current-results-engine.js';

// Keep the accepted results separate from the analytical archive and the official table.
export function leagueOverview(input){
 const data=validateCurrentResults(input);
 const played=data.matches.length;
 const goals=data.matches.reduce((n,m)=>n+m.home_goals+m.away_goals,0);
 const teams=data.teams.map(t=>({...t,gf:t.played?t.goals_for/t.played:null,
   ga:t.played?t.goals_against/t.played:null})).sort((a,b)=>b.points-a.points||a.team.localeCompare(b.team));
 for(const [index,team] of teams.entries())
   team.rank=index&&teams[index-1].points===team.points?teams[index-1].rank:index+1;
 return {played,goals,average:goals/played,teams,date:data.latest_result_date,source:data.provenance.url};
}
