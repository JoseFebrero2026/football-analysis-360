import test from "node:test";
import assert from "node:assert/strict";
import {collect, finishedMatches, spatialMatch} from "../pipeline/pitchapi-isl.mjs";

// Synthetic values, shaped like the official SDK and MCP examples linked in the QA report.
const league = {id:"l_1qpFVw",name:"Indian Super League",season:"2026/2027"};
const home = {id:"t_000001",name:"Fixture A",image_url:"https://example.org/a.png"};
const away = {id:"t_000002",name:"Fixture B",image_url:null};
const match = {id:"m_000001",date:"2026-10-01",status:"finished",home_team:home,away_team:away,score_home:1,score_away:0};
const grid = {length:16,width:12,frame:"acting_ltr",cell_length_m:105/16,cell_width_m:68/12};
const teamGrid = {team:away,side:"away",actions:2,cells:[[15,11,2]]};
const heatmaps = {match_id:match.id,grid,teams:[teamGrid],players:[]};
const shot = {id:"s_000001",team_id:away.id,x:105,y:68,event_type:"Goal",expected_goals:0.1,player:{name:"B"}};
const shots = {match_id:match.id,periods:[{period:"FirstHalf",shots:[]},{period:"SecondHalf",shots:[shot]}]};
const a = {id:"p_000001",name:"A"}, b = {id:"p_000002",name:"B"};
const network = {match_id:match.id,networks:[{team:home,window:{kind:"first_substitution",until_seconds:3721.5},
  nodes:[{player:a,avg_x:44,avg_y:20},{player:b,avg_x:null,avg_y:null}],edges:[{from:a,to:b,passes:3}]}]};

test("el calendario exige el ámbito devuelto y el estado final incluso si hay marcador",()=>{
  for (const bad of [{}, {league:{...league,season:"2021/2022"},matches:[match]}, {league:{...league,id:"l_other"},matches:[match]},
    {league,matches:[match,match]}, {league,matches:[{...match,date:"2026-02-31"}]}]) {
    assert.throws(()=>finishedMatches(bad));
  }
  assert.deepEqual(finishedMatches({league,matches:[{...match,status:"started"},match]}),[match]);
});
test("la cuadrícula del partido conserva la esquina (15,11) del visitante en acting_ltr",()=>{
  const result=spatialMatch(match,{heatmaps,shots,network});
  assert.deepEqual(result.heatmaps[away.id].cells,[[15,11,2]]);
  assert.equal(result.heatmaps[home.id],undefined);
  assert.deepEqual(result.shots.map(s=>[s.period,s.team_id,s.x,s.y]),[["SecondHalf",away.id,100,100]]);
  assert.deepEqual(result.networks[home.id].edges,[{from:a.id,to:b.id,count:3}]);
  assert.equal(result.networks[home.id].window.until_seconds,3721.5);
  assert.equal(result.coverage.passes,false);
});
test("una dimensión, orientación, identidad o celda incompatibles impiden dibujar el mapa",()=>{
  for(const bad of [{...heatmaps,match_id:"m_other"}, {...heatmaps,grid:{...grid,width:16}},
    {...heatmaps,grid:{...grid,frame:"home_ltr"}},{...heatmaps,grid:{}},
    ...[{cells:[[16,11,2]]},{cells:[[2,1,1],[2,1,1]]},{actions:3},{side:"home"},{cells:null}]
      .map(change=>({...heatmaps,teams:[{...teamGrid,...change}]}))]){
    assert.equal(spatialMatch(match,{heatmaps:bad}).heatmaps,null);
  }
  const bad={...network,networks:[{...network.networks[0],edges:[{from:a,to:{id:"p_unknown"},passes:1}]}]};
  assert.equal(spatialMatch(match,{network:bad}).networks,null);
});
test("los periodos vacíos válidos se distinguen de periodos ausentes, ajenos o malformados",()=>{
  assert.deepEqual(spatialMatch(match,{shots:{...shots,periods:[{period:"FirstHalf",shots:[]}]}}).shots,[]);
  for(const bad of [null,{...shots,match_id:"m_other"},{...shots,periods:[]},
    ...[[{}],[{period:"FirstHalf",shots:[shot,shot]}],[{period:"FirstHalf",shots:[{...shot,x:null}]}],
      [{period:"FirstHalf",shots:[{...shot,team_id:"t_other"}]}]].map(periods=>({...shots,periods}))]){
    assert.equal(spatialMatch(match,{shots:bad}).shots,null);
  }
});
test("la captura usa el calendario documentado, conserva image_url y registra permisos pendientes",async()=>{
  const routes=new Map([
    ["/leagues/l_1qpFVw/matches?season=2026%2F2027&status=played",{league,matches:[match]}],
    ["/matches/m_000001/shots",shots], ["/matches/m_000001/heatmaps?frame=acting_ltr",heatmaps],
    ["/matches/m_000001/advanced/network",null]
  ]);
  const result=await collect(async path=>{assert.ok(routes.has(path));return routes.get(path)});
  assert.equal(result.team_catalog[0].image_url,home.image_url);
  assert.equal(result.team_catalog[1].image_url,null);
  assert.equal(result.source.permission,"unverified");
  assert.equal(result.matches[0].source_url,"https://api.pitchapi.dev/v1/matches/m_000001");
});
