/* Synthetic fixtures for regression only; never used as production data. */
const checked="2026-12-10T08:30:00Z";
const URLs={goals:"https://www.indiansuperleague.com/stats/944-138-goals-player-statistics",assists:"https://www.indiansuperleague.com/stats/944-153-assists-player-statistics"};
function fixture(){
 const goals=[3,2,null,0,1,1],assists=[null,4,2,null,0,null];
 const players=["Álex Uno","Boris Dos","Ciro Tres","Dani Cuatro","Eva Cinco","Fede Seis"].map((name,i)=>({
  isl_player_id:String(1001+i),name,club_id:i%2?"1499":"496",club_name:i%2?"Odisha FC":"FC Goa",profile_url:"https://www.indiansuperleague.com/players/test-"+(1001+i)+"-profile",minutes:null,
  position:i<4?{value:i%2?"MID":"FWD",season:"2026/27",source_url:"https://www.indiansuperleague.com/clubs/"+(i%2?"1499-odisha-fc":"496-fc-goa")+"-profile/squad",checked_at:"2026-12-07"}:null,
  metrics:{goals:goals[i]===null?null:{value:goals[i],appearances:8-i,source_url:URLs.goals,checked_at:checked},assists:assists[i]===null?null:{value:assists[i],appearances:8-i,source_url:URLs.assists,checked_at:checked},shots:null,chances_created:null}
 }));
 return {schema:"fa360.isl.player-metrics-v1",competition:"IND_1_super-league",season:"2026/27",snapshot_date:"2026-12-10",checked_at:checked,results_cutoff:null,results_cutoff_note:"Test data",sources:{goals:{source_url:URLs.goals,checked_at:checked,published_count:5,pagination_exhausted:true,coverage_note:"Cinco filas sintéticas."},assists:{source_url:URLs.assists,checked_at:checked,published_count:3,pagination_exhausted:true,coverage_note:"Tres filas sintéticas."},shots:null,chances_created:null},players};
}
const manifest=()=>({schema:"fa360.isl.player-metrics-manifest-v1",competition:"IND_1_super-league",season:"2026/27",path:"./data/verified/isl-player-metrics-2026-12-10.json",snapshot_date:"2026-12-10",checked_at:checked,results_cutoff:null});
module.exports={fixture,manifest};
