/* Datos sintéticos solo para probar contratos; no se publican en el almacén. */
function fixture(){
 const teams=Array.from({length:13},(_,i)=>({isl_club_id:String(i+1),team:i===0?"FC Goa":i===1?"Odisha FC":"Club de prueba "+(i+1),played:0,wins:0,draws:0,losses:0,goals_for:0,goals_against:0,points:0}));
 Object.assign(teams[0],{played:1,wins:1,goals_for:2,goals_against:1,points:3});
 Object.assign(teams[1],{played:1,losses:1,goals_for:1,goals_against:2});
 const source="https://example.com/test-results.csv";
 return {schema:"fa360.isl-current-results-v1",competition:"IND_1_super-league",season:"2026/27",checked_at:"2026-12-10T07:17:00Z",latest_result_date:"2026-12-09",match_count:1,provenance:{provider:"Test only",url:source},teams,matches:[{id:"test-match",date:"2026-12-09",home:"FC Goa",away:"Odisha FC",home_id:"1",away_id:"2",home_goals:2,away_goals:1,source_url:source}]};
}
const status=()=>({schema:"fa360.isl-current-results-status-v1",competition:"IND_1_super-league",season:"2026/27",status:"ok",checked_at:"2026-12-10T07:17:00Z",last_success_at:"2026-12-10T07:17:00Z",latest_result_date:"2026-12-09",match_count:1,error:null,source_url:"https://example.com/test-results.csv"});
const archivedAdvanced=require("../../data/verified/isl-club-totals-2026-12-07.json");
function advanced(){
 const d=structuredClone(archivedAdvanced);d.snapshot_date="2026-12-10";d.checked_at="2026-12-10T07:17:00Z";
 for(const c of d.clubs)c.metric_provenance=Object.fromEntries(["standings","shots","chances_created"].map(k=>[k,{games_played:c.played,source_url:d.sources[k],checked_at:d.checked_at,source_updated_at:null}]));
 return d;
}
const advancedManifest=()=>({schema:"fa360.isl.club-totals-manifest-v1",competition:"IND_1_super-league",season:"2026/27",path:"./data/verified/isl-club-totals-2026-12-10.json",results_cutoff:"2026-12-06",snapshot_date:"2026-12-10",checked_at:"2026-12-10T07:17:00Z",evidence:Object.values(archivedAdvanced.sources)});
module.exports={fixture,status,advanced,advancedManifest};
