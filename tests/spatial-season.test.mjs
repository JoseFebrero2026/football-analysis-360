/* FA360 season summary smoke checks, synthetic match summaries only */
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {aggregateSpatialMatches} from "../pipeline/aggregate-spatial.mjs";
const html=readFileSync(new URL("../warehouse-season.html",import.meta.url),"utf8");
test("Aggregate season reports have exact documented provenance and distinct teams",()=>{
 const record=(matchId,goals)=>({
  schema:"fa360.spatial-events-v1",season:"2021/22",match:{source_match_id:matchId},
  provenance:{provider:"StatsBomb Open Data / Hudl"},
  teams:[{team:"Goa",passes:10,passes_success:8,goals,xg:.2,shots:2,carries:3,ball_actions:13,
   progressions:8,attacking_third_actions:5,
   progression_lanes:[{count:1},{count:2},{count:3},{count:1},{count:1}],
   attacking_third_lanes:[{count:0},{count:0},{count:2},{count:2},{count:1}],
   heat_grid:Array.from({length:96},(_,i)=>i%7===0?1:0),
   players:[
    {id:22,name:"Player A",actions:6,passes:5,passes_success:4,receives:1,shots:0,goals:0,xg:0,carries:1,mean_location:[55,40]},
    {id:7,name:"Player B",actions:7,passes:5,passes_success:4,receives:1,shots:2,goals,xg:.2,carries:2,mean_location:[100,18]}
   ],
   pass_network:{nodes:[{id:"22",location:[55,40]},{id:"7",location:[100,18]}],links:[{from:"22",to:"7",passes:4}]}
  }]
 });
 const report=aggregateSpatialMatches([record(101,1),record(102,0),record(101,1)],"2026-12-05T00:00:00Z");
 assert.equal(report.source_matches,2);
 assert.equal(report.clubs,1);
 assert.equal(report.players_with_events,2);
 const goa=report.teams[0];
 assert.equal(goa.matches,2);
 assert.equal(goa.passes,20);
 assert.equal(goa.passes_success,16);
 assert.equal(goa.goals,1);
 assert.equal(goa.xg,.4);
 assert.equal(goa.progressions,16);
 assert.equal(goa.progression_lanes[2].fraction,.375);
 assert.equal(goa.heat_grid.length,96);
 assert.equal(goa.pass_network.links[0].passes,8);
 assert.deepEqual(goa.players.find(p=>p.name==="Player B").mean_location,[100,18]);
 assert.match(report.provenance.season_scope,/Only matches imported/);
});
test("New viewer has truthful sources, coordinates and all three real charts",()=>{
 for(const term of ["warehouse/historic/isl-2021-22/","teams.json","function heatPitch","function lanesPitch","function passNet",
  "function render","id=\"club\"","StatsBomb","2021/22"])assert.ok(html.includes(term),term);
 const script=html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
 assert.doesNotThrow(()=>new Function(script));
 assert.doesNotMatch(html,/synthetic-data-source|random\(\)|Math\.random\(/);
});
