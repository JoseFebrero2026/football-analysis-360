/* Browser navigation fixture only. Spatial documents are read unchanged from
 * the verified project files. The calendar copies their seven identities and
 * adds exactly two clearly synthetic Punjab rows, without inventing any events.
 */
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../..");
const read=relative=>JSON.parse(fs.readFileSync(path.join(root,relative),"utf8"));
const {catalog:mapCatalog,frozenPlayerMapCatalogSetup}=require("./isl-player-map-catalog.cjs");
const studyCatalog=read("data/verified/isl-match-study-catalog.json");
const CHECKED_AT="2026-12-11T00:00:00Z";
const SYNTHETIC_SOURCE="https://example.test/qa-only/multi-match-calendar";
const NO_MAP_KEY="fixture:qa-punjab-no-map",PENDING_KEY="fixture:qa-punjab-pending";
const PUNJAB_IDS=Object.freeze(["194648","194672"]);

function multiMatchFixture(){
 const names=new Map(mapCatalog.matches.flatMap(match=>match.teams.map(team=>[team.name,team.islClubId])));
 const teams=[...names].map(([team,isl_club_id])=>({team,isl_club_id,played:0,wins:0,draws:0,losses:0,goals_for:0,goals_against:0,points:0}));
 const matches=mapCatalog.matches.map(match=>({id:"qa-record-"+match.id,sourceMatchId:match.id,date:match.date,home:match.home,away:match.away,
  home_id:names.get(match.home),away_id:names.get(match.away),home_goals:match.score[0],away_goals:match.score[1],source_url:match.provenance.sourceUrl}));
 matches.push({id:"qa-punjab-no-map",date:"2026-12-09",home:"Punjab FC",away:"Kerala Blasters FC",home_id:"1252",away_id:"498",
  home_goals:1,away_goals:1,source_url:SYNTHETIC_SOURCE+"/synthetic-result"});
 for(const match of matches){
  for(const [id,gf,ga] of [[match.home_id,match.home_goals,match.away_goals],[match.away_id,match.away_goals,match.home_goals]]){
   const team=teams.find(item=>item.isl_club_id===id);team.played++;team.goals_for+=gf;team.goals_against+=ga;
   if(gf>ga){team.wins++;team.points+=3}else if(gf===ga){team.draws++;team.points++}else team.losses++;
  }
 }
 const daily={schema:"fa360.isl-current-results-v1",competition:"IND_1_super-league",season:"2026/27",checked_at:CHECKED_AT,
  latest_result_date:"2026-12-09",match_count:matches.length,provenance:{provider:"Synthetic browser calendar; verified map identities retained",url:SYNTHETIC_SOURCE},teams,matches};
 const status={schema:"fa360.isl-current-results-status-v1",competition:daily.competition,season:daily.season,status:"ok",checked_at:CHECKED_AT,
  last_success_at:CHECKED_AT,latest_result_date:daily.latest_result_date,match_count:matches.length,error:null,source_url:SYNTHETIC_SOURCE};
 const fixtures=matches.map(match=>({id:match.id,league:daily.competition,season:daily.season,date:match.date,home:match.home,away:match.away}));
 fixtures.push({id:"qa-punjab-pending",league:daily.competition,season:daily.season,date:"2026-12-20",home:"Punjab FC",away:"Odisha FC"});
 const schedule={schema:"fa360.league-v1",competition:daily.competition,season:daily.season,updated_at:CHECKED_AT,
  provenance:{provider:"Synthetic browser calendar; not a current fixture verification",url:SYNTHETIC_SOURCE},
  coverage:{matches:matches.length,fixtures:fixtures.length,teams:teams.length},matches:matches.map(match=>({...match,league:daily.competition,season:daily.season})),fixtures};
 return {daily,status,schedule};
}

// Independent expected counts, calculated directly from the original grid rows.
// No production aggregation function is used to calculate the browser oracle.
function expectedHeat(matchIds,teamName="Punjab FC",catalog=mapCatalog){
 const cells=Array(192).fill(0),sources=[];
 for(const id of matchIds){
  const entry=catalog.matches.find(match=>match.id===id);
  if(!entry)throw Error("Unknown fixture map "+id);
  const document=read(entry.path),teams=document.teams.filter(team=>!teamName||team.name===teamName);
  if(!teams.length)continue;
  for(const team of teams)for(const player of team.players)for(const [x,y,count] of player.cells)cells[y*16+x]+=count;
  sources.push({matchId:id,path:entry.path,sha256:entry.sha256});
 }
 return {cells,actions:cells.reduce((sum,value)=>sum+value,0),matches:sources.length,sources};
}

function multiMatchSetup({failMaps=[],holdMaps=[],corruptMaps=[],failMapCatalog=false,invalidSpatial=false,failDaily=false,failStatus=false,failSchedule=false,invalidHistoricSeason=false,keepSeasonRequests=false,publishedMaps=false,allowAdvanced=false}={}){
 return (publishedMaps?"":frozenPlayerMapCatalogSetup())+`(${function(payload,settings){
  const original=window.fetch.bind(window),base="/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
  const qa=window.__multiMatchQA={syntheticCalendar:true,...settings,requests:[],held:[],heldReads:0};
  const historyKey="fa360-season-qa-requests";
  qa.sessionRequests=qa.keepSeasonRequests?JSON.parse(sessionStorage.getItem(historyKey)||"[]"):[];
  window.__multiMatchCalendar=payload;
  const json=value=>Promise.resolve(new Response(JSON.stringify(value),{status:200,headers:{"Content-Type":"application/json"}}));
  const unavailable=label=>Promise.resolve(new Response("Multi-match test fixture: "+label,{status:503}));
  qa.releaseHeld=id=>Promise.all(qa.held.filter(item=>!item.released&&(!id||item.id===id)).map(item=>{item.released=true;return item.release()}));
  window.fetch=(input,init)=>{
   const url=new URL(typeof input==="string"?input:input.url||String(input),location.href);qa.requests.push(url.pathname);
   if(qa.keepSeasonRequests){qa.sessionRequests.push(url.pathname);sessionStorage.setItem(historyKey,JSON.stringify(qa.sessionRequests))}
   if(url.origin==="https://raw.githubusercontent.com"&&url.pathname.startsWith(base)){
    // Historical success uses the real published StatsBomb summary unchanged.
    // This deliberately invalid metadata fixture carries no sporting records.
    if(url.pathname===base+"historic/isl-2021-22/teams.json")return qa.invalidHistoricSeason?
     json({schema:"fa360.spatial-season-summary-v1",season:qa.invalidHistoricSeason==="team"?"2021/22":"2026/27",teams:[{team:"QA invalid metadata only",season:qa.invalidHistoricSeason==="team"?"2026/27":"2021/22"}]}):original(input,init);
    if(url.pathname===base+"current/isl-2026-27.json")return qa.failDaily?unavailable("daily unavailable"):json(payload.daily);
    if(url.pathname===base+"current/isl-2026-27-status.json")return qa.failStatus?unavailable("status unavailable"):json(payload.status);
    if(url.pathname===base+"live/leagues/IND_1_super-league.json")return qa.failSchedule?unavailable("calendar unavailable"):json(payload.schedule);
    if(url.pathname===base+"live/index.json")return json({competitions:[{id:"IND_1_super-league",status:"available"}]});
    return unavailable("other weekly source unavailable");
   }
   // Legacy synthetic calendar excludes the newer production archive unless explicitly enabled.
   if(url.origin===location.origin&&url.pathname.endsWith("/isl-advanced-spatial-current.json")&&!qa.allowAdvanced)
    return unavailable("advanced production evidence excluded from historical acceptance fixture");
   if(url.origin===location.origin&&url.pathname.endsWith("/isl-player-map-catalog.json")&&qa.failMapCatalog)return Promise.resolve(new Response("Map catalog deliberately unavailable",{status:500}));
   if(url.origin===location.origin&&url.pathname.endsWith("/isl-current-spatial-evidence-2026-12-07.json")&&qa.invalidSpatial)return json({});
   const map=/\/isl-player-action-heatmaps-(\d+)\.json$/.exec(url.pathname);
   if(url.origin===location.origin&&map){
    const id=map[1];
    if(qa.failMaps.includes(id))return unavailable("map "+id+" deliberately unavailable");
    if(qa.holdMaps.includes(id))return new Promise((resolve,reject)=>qa.held.push({id,released:false,release:()=>original(input).then(response=>{
     for(const method of ["json","arrayBuffer"]){
      const read=response[method].bind(response);
      response[method]=async()=>{const body=await read();qa.heldReads++;return body};
     }
     resolve(response);
    },reject)}));
    if(qa.corruptMaps.includes(id))return original(input,init).then(async response=>new Response((await response.text())+"\n ",{status:200,headers:{"Content-Type":"application/json"}}));
   }
   return original(input,init);
  };
 }.toString()})(${JSON.stringify(multiMatchFixture())},${JSON.stringify({failMaps,holdMaps,corruptMaps,failMapCatalog,invalidSpatial,failDaily,failStatus,failSchedule,invalidHistoricSeason,keepSeasonRequests,allowAdvanced})});`;
}

module.exports={mapCatalog,studyCatalog,PUNJAB_IDS,NO_MAP_KEY,PENDING_KEY,multiMatchFixture,multiMatchSetup,expectedHeat};
