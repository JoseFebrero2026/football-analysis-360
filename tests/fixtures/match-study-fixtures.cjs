/* Synthetic navigation/calendar data only. Never published as sporting evidence.
 * The two advanced studies retain their real date, participants and score so the
 * real catalog/shot/grid files can be exercised without inventing their records.
 * All other dates, results and scheduled fixtures below are test-only examples.
 */
const CLUBS=Object.freeze([
 "FC Goa","Kerala Blasters FC","Odisha FC","Punjab FC","Inter Kashi",
 "NorthEast United FC","Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC",
 "Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"
]);
const CHECKED_AT="2026-12-10T20:36:24Z";
const RESULTS_URL="https://example.test/qa-only/isl-results.csv";
const SCHEDULE_URL="https://example.test/qa-only/isl-calendar";
const CLUB_IDS=Object.freeze({"FC Goa":"496","Kerala Blasters FC":"498","Odisha FC":"1499","Punjab FC":"1252","Inter Kashi":"2354",
 "NorthEast United FC":"504","Mohun Bagan Super Giant":"1874","Bengaluru FC":"656","Mumbai City FC":"506","Chennaiyin FC":"505",
 "Churchill Brothers SC":"1101","Sporting Club Delhi":"3234","East Bengal FC":"1102"});
const idOf=name=>CLUB_IDS[name];

function studyNavigationFixture(){
 const match=(id,date,home,away,home_goals,away_goals)=>({id,date,home,away,
  home_id:idOf(home),away_id:idOf(away),home_goals,away_goals,source_url:RESULTS_URL});
 const matches=[match("qa-goa-kerala","2026-11-29","FC Goa","Kerala Blasters FC",2,3)];
 for(const [index,opponent] of CLUBS.slice(2).entries()){
  const home=index%2===0?"FC Goa":opponent,away=index%2===0?opponent:"FC Goa";
  matches.push(match("qa-goa-result-"+String(index+1).padStart(2,"0"),"2026-10-"+String(index+1).padStart(2,"0"),home,away,index%3,(index+1)%3));
 }
 matches.push(match("qa-mohun-odisha","2026-11-05","Mohun Bagan Super Giant","Odisha FC",3,2));
 const teams=CLUBS.map(team=>({isl_club_id:idOf(team),team,played:0,wins:0,draws:0,losses:0,goals_for:0,goals_against:0,points:0}));
 for(const game of matches){
  for(const [id,gf,ga] of [[game.home_id,game.home_goals,game.away_goals],[game.away_id,game.away_goals,game.home_goals]]){
   const team=teams.find(item=>item.isl_club_id===id);team.played++;team.goals_for+=gf;team.goals_against+=ga;
   if(gf>ga){team.wins++;team.points+=3}else if(gf===ga){team.draws++;team.points++}else team.losses++;
  }
 }
 const daily={schema:"fa360.isl-current-results-v1",competition:"IND_1_super-league",season:"2026/27",checked_at:CHECKED_AT,
  latest_result_date:"2026-11-29",match_count:matches.length,provenance:{provider:"Synthetic browser fixture only",url:RESULTS_URL},teams,matches};
 const status={schema:"fa360.isl-current-results-status-v1",competition:daily.competition,season:daily.season,status:"ok",
  checked_at:CHECKED_AT,last_success_at:CHECKED_AT,latest_result_date:daily.latest_result_date,match_count:matches.length,error:null,source_url:RESULTS_URL};
 const fixtures=matches.map(game=>({id:game.id,league:daily.competition,season:daily.season,date:game.date,home:game.home,away:game.away}));
 for(const [index,opponent] of CLUBS.slice(1).entries()){
  fixtures.push({id:"qa-goa-scheduled-"+String(index+1).padStart(2,"0"),league:daily.competition,season:daily.season,
   date:"2026-12-"+String(index+12).padStart(2,"0"),home:index%2===0?"FC Goa":opponent,away:index%2===0?opponent:"FC Goa"});
 }
 const schedule={schema:"fa360.league-v1",competition:daily.competition,season:daily.season,updated_at:CHECKED_AT,
  provenance:{provider:"Synthetic browser fixture only",url:SCHEDULE_URL},coverage:{matches:matches.length,fixtures:fixtures.length,teams:teams.length},
  matches:matches.map(game=>({...game,league:daily.competition,season:daily.season})),fixtures};
 return {daily,status,schedule};
}

function studyFixtureSetup({failResults=false,failStatus=false,failSchedule=false,failCatalog=false,holdCatalog=false}={}){
 const payload=studyNavigationFixture();
 return `(${function(payload,settings){
  const original=window.fetch.bind(window),base="/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
  const qa=window.__studyFixtureQA={synthetic:true,...settings,requests:[],catalogRequests:0,blockedWeekly:0,catalogResponseFinished:false,releaseCatalog:null};
  // The existing navigation regression uses this alias for its late/error controls.
  window.__teamStudyQA=qa;window.__studyFixtureData=payload;
  const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}}));
  const unavailable=label=>Promise.resolve(new Response("Synthetic browser fixture: "+label,{status:503}));
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href);
   if(url.origin==="https://raw.githubusercontent.com"&&url.pathname.startsWith(base)){
    qa.requests.push(url.pathname);
    if(url.pathname===base+"current/isl-2026-27.json")return qa.failResults?unavailable("daily unavailable"):json(payload.daily);
    if(url.pathname===base+"current/isl-2026-27-status.json")return qa.failStatus?unavailable("status unavailable"):json(payload.status);
    if(url.pathname===base+"live/leagues/IND_1_super-league.json"){
     if(qa.failSchedule){qa.blockedWeekly++;return unavailable("weekly unavailable")}
     return json(payload.schedule);
    }
    if(url.pathname===base+"live/index.json")return json({competitions:[{id:"IND_1_super-league",status:"available"},{id:"ESP_1_la-liga",status:"available"}]});
    qa.blockedWeekly++;return unavailable("other weekly source unavailable");
   }
   if(url.origin===location.origin&&url.pathname.endsWith("/data/verified/isl-match-study-catalog.json")){
    qa.catalogRequests++;
    if(qa.failCatalog)return unavailable("catalog unavailable");
    if(qa.holdCatalog)return new Promise((resolve,reject)=>{
     qa.releaseCatalog=()=>{qa.holdCatalog=false;return original(input,init).then(response=>{qa.catalogResponseFinished=true;resolve(response);return true},reject)};
    });
   }
   return original(input,init);
  };
 }.toString()})(${JSON.stringify(payload)},${JSON.stringify({failResults,failStatus,failSchedule,failCatalog,holdCatalog})});`;
}

module.exports={CLUBS,studyNavigationFixture,studyFixtureSetup};
