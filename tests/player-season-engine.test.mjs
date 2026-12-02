import test from "node:test";
import assert from "node:assert/strict";
import {normalizeMatch,aggregatePlayers,metricPer90,compareScale} from "../fa360/player-season-engine.js";

const match={match_id:"m_15slFC",season:"2025/2026",
 home_team_id:"t_home",home_team_name:"Home FC",away_team_id:"t_away",away_team_name:"Away FC"};
const group=(key,value,total)=>({key:"Performance",stats:{[key]:{key,stat:{type:"integer",value,total}}}});
const basic=(id,teamId,stats)=>({player:{id,name:"Player "+id},team_id:teamId,stats});
const advanced=(id,teamId,minutes)=>({player:{id,name:"Player "+id},team_id:teamId,
 minutes_played:minutes,passing:{passes:31,key_passes:2,progressive_passes:7},
 carrying:{progressive_carries:3},defending:{tackles:2,interceptions:1},
 creation:{chances_created:3}});
const blocks=(basics,advs)=>[
 {data_type:"players",payload:basics},
 {data_type:"advancedPlayers",payload:{match_id:match.match_id,players:advs}},
 {data_type:"heatmaps",payload:{match_id:match.match_id,players:[]}}
];

test("reads numeric values nested under stats[].stats['name'].stat.value",()=>{
 const rows=normalizeMatch(match,blocks([
  basic("p_1","t_home",[group("Minutes played",90),group("Goals",1),group("Expected goals (xG)",0.68),group("Accurate passes",29,35)])
 ],[advanced("p_1","t_home",90)]));
 assert.equal(rows.length,1);
 assert.equal(rows[0].minutes,90);
 assert.equal(rows[0].metrics.goals,1);
 assert.equal(rows[0].metrics.xg,0.68);
 assert.equal(rows[0].metrics.passes,35);
 assert.equal(rows[0].metrics.progressivePasses,7);
});
test("missing is not converted into zero",()=>{
 const rows=normalizeMatch(match,blocks([basic("p_1","t_home",[group("Minutes played",65)])],[advanced("p_1","t_home",65)]));
 assert.equal(rows[0].metrics.goals,undefined);
 const agg=aggregatePlayers(rows);
 assert.equal(metricPer90(agg[0],"goals"),null);
 assert.equal(metricPer90(agg[0],"progressivePasses"),90*7/65);
});
test("zero recorded is distinct from missing",()=>{
 const rows=normalizeMatch(match,blocks([basic("p_1","t_home",[group("Minutes played",70),group("Goals",0)])],[advanced("p_1","t_home",70)]));
 assert.equal(rows[0].metrics.goals,0);
 assert.equal(metricPer90(aggregatePlayers(rows)[0],"goals"),0);
});
test("unreported matches suppress per90 instead of distorting the denominator",()=>{
 const first=normalizeMatch(match,blocks([basic("p_1","t_home",[group("Minutes played",90),group("Goals",2)])],[advanced("p_1","t_home",90)]));
 const second=normalizeMatch({...match,match_id:"m_second"},blocks([basic("p_1","t_home",[group("Minutes played",90)])],[advanced("p_1","t_home",90)]));
 const agg=aggregatePlayers([...first,...second]);
 assert.equal(agg[0].appearances,2);
 assert.equal(agg[0].minutes,180);
 assert.equal(agg[0].coverage.goals,1);
 assert.equal(metricPer90(agg[0],"goals"),null);
 assert.equal(metricPer90(agg[0],"progressivePasses"),7);
});
test("rejects duplicated same player within same match",()=>{
 const rows=normalizeMatch(match,blocks([basic("p_1","t_home",[group("Minutes played",90)])],[advanced("p_1","t_home",90)]));
 assert.throws(()=>aggregatePlayers([...rows,...rows]),/Duplicado/);
});
test("relative comparison requires complete coverage for all selected players",()=>{
 const first=aggregatePlayers(normalizeMatch(match,blocks([
  basic("p_1","t_home",[group("Minutes played",90),group("Goals",2)]),
  basic("p_2","t_away",[group("Minutes played",90)])
 ],[advanced("p_1","t_home",90),advanced("p_2","t_away",90)])));
 const axes=compareScale(first,["goals","progressivePasses"]);
 assert.equal(axes[0].comparable,false);
 assert.equal(axes[1].comparable,true);
});
