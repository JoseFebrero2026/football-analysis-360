/* Node 22 tests: deterministic, offline, no network keys. */
import test from "node:test";
import assert from "node:assert/strict";
import {parseCSV,normalizeLeague,spatialSummary} from "../pipeline/normalize.mjs";
import {parseOfficialFeed} from "../pipeline/videos.mjs";
import {aggregateSpatialMatches} from "../pipeline/aggregate-spatial.mjs";
test("CSV parser preserves quoted fields and commas",()=>{
 const rows=parseCSV('date,home,away,score\n2026-12-01,"Atlético, Madrid",Getafe,2\n');
 assert.equal(rows.length,1);assert.equal(rows[0].home,"Atlético, Madrid");
});
test("Open Matchday counts matches, teams, fixture, goals without invented scorers",()=>{
 const rows=[
 "gw,date,time,home,away,ft_home,ft_away,home_shots,away_shots,home_target,away_target,home_corners,away_corners,source",
 "1,2026-10-10,15:00,Goa,Mumbai,2,1,15,10,5,4,7,2,fixture",
 "2,2026-10-15,15:00,Mumbai,Goa,0,0,,8,,2,,3,fixture",
 ""].join("\n");
 const fixtures="gw,date,time,home,away\n3,2026-12-10,15:00,Mumbai,Goa\n";
 const goal="gw,date,home,away,minute,scorer\n1,2026-10-10,Goa,Mumbai,30,\n1,2026-10-10,Goa,Mumbai,62,Real Player\n";
 const v=normalizeLeague("IND_1_super-league",rows,fixtures,goal,"2026-12-05T00:00:00Z");
 assert.equal(v.coverage.matches,2);assert.equal(v.coverage.teams,2);
 assert.equal(v.coverage.fixtures,1);assert.equal(v.coverage.players_identified,1);
 assert.equal(v.scorers[0].name,"Real Player");
 assert.equal(v.scorers[0].team,null,"Never guess the team from a scorer name");
 const goa=v.teams.find(x=>x.team==="Goa"),mumbai=v.teams.find(x=>x.team==="Mumbai");
 assert.equal(goa.points,4);assert.equal(mumbai.points,1);
 assert.equal(goa.shots_matches,2);
 assert.equal(v.matches[1].stats.home_shots,null,"No null->zero conversion");
 assert.match(v.provenance.license,/non-commercial/);
});
test("Spatial event processor calculates true lane shares and pass network",()=>{
 const match={match_id:42,match_date:"2022-01-03",home_team:{home_team_name:"Goa"},away_team:{away_team_name:"Mumbai City"},home_score:1,away_score:0};
 const e=[
  {type:{name:"Pass"},team:{name:"Goa"},player:{id:1,name:"P1"},position:{name:"Defender"},location:[42,10],
   pass:{recipient:{id:2,name:"P2"},end_location:[68,11]}},
  {type:{name:"Pass"},team:{name:"Goa"},player:{id:2,name:"P2"},location:[70,35],
   pass:{recipient:{id:1,name:"P1"},end_location:[96,40]}},
  {type:{name:"Pass"},team:{name:"Goa"},player:{id:1,name:"P1"},location:[82,71],
   pass:{recipient:{id:2,name:"P2"},end_location:[92,68],outcome:{name:"Incomplete"}}},
  {type:{name:"Carry"},team:{name:"Goa"},player:{id:2,name:"P2"},location:[84,70],
   carry:{end_location:[100,72]}},
  {type:{name:"Shot"},team:{name:"Goa"},player:{id:2,name:"P2"},location:[105,40],
   shot:{statsbomb_xg:0.37,outcome:{name:"Goal"}}},
  {type:{name:"Pass"},team:{name:"Mumbai City"},player:{id:3,name:"Opponent"},location:[36,30],
   pass:{end_location:[50,36]}},
  ...Array.from({length:35},()=>({type:{name:"Pressure"},team:{name:"Mumbai City"},location:[60,40]}))
 ];
 const d=spatialSummary(match,e,"2026-12-05T00:00:00Z");
 const goa=d.teams.find(x=>x.team==="Goa");
 assert.equal(goa.passes,3);assert.equal(goa.passes_success,2);
 assert.equal(goa.shots,1);assert.equal(goa.goals,1);
 assert.equal(goa.xg,0.37);assert.equal(goa.carries,1);
 assert.equal(goa.progressions,3);
 assert.equal(goa.progression_lanes.reduce((s,x)=>s+x.count,0),3);
 assert.equal(goa.pass_network.links.length,2);
 assert.equal(goa.pass_network.links.reduce((s,x)=>s+x.passes,0),2);
 assert.equal(goa.heat_grid.length,96);
 const scorer=goa.players.find(x=>x.name==="P2");
 assert.equal(scorer.goals,1);assert.equal(scorer.passes,1);assert.ok(scorer.mean_location);
 assert.match(d.provenance.attribution,/StatsBomb/);
 assert.equal(d.season,"2021/22","Historical events never presented as current-season stats");
});
test("YouTube Atom feed stores official link metadata without video media",()=>{
 const xml='<feed xmlns="http://www.w3.org/2005/Atom" xmlns:yt="http://www.youtube.com/xml/schemas/2015"><entry><yt:videoId>Ay1gYmJoFMk</yt:videoId><yt:channelId>UCJk-aQ7NZtqYtpcqKDt_vZg</yt:channelId>'+
 '<title>FC Goa vs Mumbai &amp; replay</title><published>2026-12-01T10:00:00Z</published>'+
 '</entry></feed>';
 const rows=parseOfficialFeed(xml,"2026-12-05T11:00:00Z");
 assert.equal(rows.length,1);assert.equal(rows[0].title,"FC Goa vs Mumbai & replay");
 assert.equal(rows[0].url,"https://www.youtube.com/watch?v=Ay1gYmJoFMk");
 assert.equal(rows[0].match_candidate,true);
 assert.equal(rows[0].video_data,undefined);
});

test("ISL 2021/22: season aggregates combine real match maps, players and directed passes",()=>{
 const match={match_id:42,match_date:"2022-01-03",home_team:{home_team_name:"Goa"},away_team:{away_team_name:"Mumbai City"},home_score:1,away_score:0};
 const e=[
  {type:{name:"Pass"},team:{name:"Goa"},player:{id:1,name:"Central A"},location:[45,10],
   pass:{recipient:{id:2,name:"Striker B"},end_location:[71,20]}},
  {type:{name:"Carry"},team:{name:"Goa"},player:{id:2,name:"Striker B"},location:[83,44],
   carry:{end_location:[101,43]}},
  {type:{name:"Shot"},team:{name:"Goa"},player:{id:2,name:"Striker B"},location:[107,40],
   shot:{statsbomb_xg:0.36,outcome:{name:"Goal"}}},
  ...Array.from({length:34},()=>({type:{name:"Pressure"},team:{name:"Mumbai City"},location:[60,40]}))
 ];
 const first=spatialSummary(match,e,"2026-12-05T00:00:00Z");
 const second=spatialSummary({...match,match_id:43},e,"2026-12-05T00:00:00Z");
 const season=aggregateSpatialMatches([first,second,first],"2026-12-05T00:00:00Z");
 assert.equal(season.source_matches,2,"Duplicate source matches must not double count");
 assert.equal(season.clubs,2);
 const goa=season.teams.find(x=>x.team==="Goa");
 assert.equal(goa.matches,2);
 assert.equal(goa.passes,2);
 assert.equal(goa.goals,2);
 assert.equal(goa.xg,0.72);
 assert.equal(goa.progressions,4);
 assert.equal(goa.heat_grid.reduce((n,x)=>n+x,0),6);
 assert.equal(goa.pass_network.links[0].passes,2);
 assert.equal(goa.players.find(x=>x.name==="Striker B").goals,2);
 assert.ok(goa.players.find(x=>x.name==="Striker B").mean_location[0]>80);
 assert.equal(goa.progression_lanes.reduce((n,x)=>n+x.count,0),4);
 assert.match(season.provenance.season_scope,/Only matches imported/);
});

test("Team ID 7289 prevents the SC Delhi/Hyderabad renaming error in actual 2021/22 events",()=>{
 const match={match_id:3827767,match_date:"2022-03-20",home_score:1,away_score:1,
  home_team:{home_team_id:7289,home_team_name:"SC Delhi"},
  away_team:{away_team_id:7283,away_team_name:"Kerala Blasters"}};
 const events=Array.from({length:45},(_,i)=>({
   team:{id:7289,name:"Hyderabad"},type:{name:"Pass"},player:{id:1001,name:"Historic Midfielder"},
   location:[40,i%5*14+4],pass:{recipient:{id:1002,name:"Historic Forward"},end_location:[70,i%5*14+7]}
 }));
 const report=spatialSummary(match,events,"2026-12-05");
 assert.equal(report.match.identity_version,2);
 assert.equal(report.match.home,"Hyderabad FC");
 assert.equal(report.match.source_home_team_name,"SC Delhi");
 assert.equal(report.match.home_team_id,7289);
 const hyderabad=report.teams.find(t=>t.team==="Hyderabad FC");
 assert.ok(hyderabad,"historical identity must be stable");
 assert.equal(hyderabad.team_id,7289);
 assert.equal(hyderabad.passes,45);
 assert.equal(hyderabad.passes_success,45);
 assert.equal(hyderabad.progressions,45);
 assert.equal(hyderabad.pass_network.links[0].passes,45);
 assert.equal(report.teams.some(t=>t.team==="SC Delhi"),false);
});
test("Team ID 7282 keeps historical ATK Mohun Bagan instead of post-season label",()=>{
 const match={match_id:3827336,match_date:"2022-03-16",home_score:1,away_score:0,
  home_team:{home_team_id:7282,home_team_name:"Mohun Bagan Super Giant"},
  away_team:{away_team_id:7289,away_team_name:"SC Delhi"}};
 const events=Array.from({length:35},()=>({
  team:{id:7282,name:"Mohun Bagan Super Giant"},type:{name:"Pass"},
  player:{id:1,name:"ATK Member"},location:[80,30],
  pass:{recipient:{id:2,name:"Teammate"},end_location:[101,33]}
 }));
 const report=spatialSummary(match,events,"2026-12-05");
 assert.equal(report.match.home,"ATK Mohun Bagan");
 assert.equal(report.match.away,"Hyderabad FC");
 assert.equal(report.teams.find(t=>t.team==="ATK Mohun Bagan").passes,35);
});
