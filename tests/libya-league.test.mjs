/* Libya acceptance: source scope, honest missing values and usable scouting filters. */
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {runInNewContext} from "node:vm";
import {parseCSV} from "../pipeline/normalize.mjs";
import {
  COMPETITION_ID, validateLeagueData, buildLeagueModel,
  teamMetrics, playerRate, filterPlayers, playersCSV
} from "../fa360/libya-league-engine.js";

const snapshot=JSON.parse(readFileSync(new URL("../data/verified/libya-2026-27.json",import.meta.url),"utf8"));
const copy=()=>structuredClone(snapshot);

test("Libia: el paquete identificado conserva 28 clubes en dos grupos y procedencia por registro",()=>{
  assert.equal(COMPETITION_ID,"LBY_1_premier-league");
  const data=validateLeagueData(copy());
  assert.equal(data.schema,"fa360.libya-project-v1");
  assert.equal(data.competition.id,COMPETITION_ID);
  assert.equal(data.competition.season,"2026/27");
  assert.equal(data.teams.length,28);
  assert.equal(new Set(data.teams.map(team=>team.id)).size,28);
  for(const group of data.competition.groups) {
    assert.equal(data.teams.filter(team=>team.group===group.id).length,14);
  }
  for(const row of [...data.teams,...data.standings,...data.player_stats,...(data.roster_players||[]),...data.matches]) {
    assert.equal(row.competition_id,COMPETITION_ID);
    assert.equal(row.season,"2026/27");
    assert.match(row.source_url,/^https:\/\//);
    assert.ok(row.retrieved_at);
  }
});

test("Libia: el modelo conserva grupos, identidades pendientes y originales al calcular métricas",()=>{
  const data=copy(),before=structuredClone(data),model=buildLeagueModel(data);
  assert.deepEqual(data,before,"Construir la vista no altera los registros documentados");
  assert.equal(model.counts.teams,data.teams.length);
  assert.equal(model.counts.players,data.player_stats.length);
  assert.equal(model.counts.rosterPlayers,(data.roster_players||[]).length);
  assert.equal(model.counts.matches,data.matches.length);
  assert.equal(model.counts.playersWithMinutes,data.player_stats.filter(player=>typeof player.minutes==="number").length);
  for(const team of model.teams) {
    assert.equal(team.standing.team_id,team.id);
    assert.equal(team.standing.group,team.group);
  }
  const houni=model.players.find(player=>player.id==="ly-player-hamdou-el-houni");
  assert.equal(houni.team_name,data.teams.find(team=>team.id===houni.team_id).name);
  assert.equal(houni.goals_per90_calculated,5*90/299);
  assert.equal(houni.assists_per90_calculated,2*90/299);
  const unassigned=model.players.find(player=>player.id==="ly-player-mohammed-al-tuhami");
  assert.equal(unassigned.team_id,null);
  assert.equal(unassigned.team_name,null);
  const missing=model.players.find(player=>player.id==="ly-player-anas-al-misrati");
  assert.equal(missing.minutes,null);
  assert.equal(missing.goals_per90_calculated,null);
  assert.deepEqual(model.matches.map(match=>match.date),model.matches.map(match=>match.date).sort().reverse());
});

test("Libia: rechaza otra competición o temporada antes de construir el modelo",()=>{
  for(const mutate of [
    data=>{data.competition.id="IND_1_super-league"},
    data=>{data.competition.season="2025/26"},
    data=>{data.teams[0].competition_id="IND_1_super-league"},
    data=>{data.standings[0].season="2025/26"},
    data=>{data.player_stats[0].competition_id="CAF_CHAMPIONS_LEAGUE"},
    data=>{data.matches[0].competition_id="LBY_CUP"}
  ]) {
    const data=copy();mutate(data);
    assert.throws(()=>validateLeagueData(data));
    assert.throws(()=>buildLeagueModel(data));
  }
});

test("Libia: IDs duplicados y referencias a clubes ajenos no se aceptan como cobertura",()=>{
  for(const mutate of [
    data=>{data.teams[1].id=data.teams[0].id},
    data=>{data.player_stats[1].id=data.player_stats[0].id},
    data=>{data.matches[1].id=data.matches[0].id},
    data=>{data.player_stats[0].team_id="goa"},
    data=>{data.matches[0].home_team_id="goa"},
    data=>{data.standings[0].team_id="goa"}
  ]) {
    const data=copy();mutate(data);
    assert.throws(()=>validateLeagueData(data));
  }
});

test("Libia: los puntos publicados y sus ajustes se conservan sin rehacer la clasificación",()=>{
  const data=validateLeagueData(copy());
  const watan=data.standings.find(row=>row.team_id==="ly-al-watan");
  const shabab=data.standings.find(row=>row.team_id==="ly-shabab-al-ghar");
  assert.equal(watan.points,5);
  assert.equal(watan.points_adjustment,-2);
  assert.equal(shabab.played,0);
  assert.equal(shabab.points,-2);
  for(const row of data.standings) {
    assert.equal(row.goal_difference,row.goals_for-row.goals_against);
    assert.equal(row.points,3*row.won+row.drawn+row.points_adjustment);
  }
  assert.deepEqual(teamMetrics(watan),{played:6,points_per_match:5/6,goals_for_per_match:5/6,goals_against_per_match:7/6,win_percentage:2/6*100});
  assert.deepEqual(teamMetrics(shabab),{played:0,points_per_match:null,goals_for_per_match:null,goals_against_per_match:null,win_percentage:null});
});

test("Libia: una tasa por 90 exige minutos positivos y métrica publicada, conservando el cero",()=>{
  assert.equal(playerRate({minutes:null,goals:6}),null);
  assert.equal(playerRate({minutes:0,goals:0}),null);
  assert.equal(playerRate({minutes:180,goals:null}),null);
  assert.equal(playerRate({minutes:180,goals:0}),0);
  assert.equal(playerRate({minutes:180,goals:2}),1);
  assert.equal(playerRate({minutes:180,assists:1},"assists"),0.5);
  const missing=snapshot.player_stats.find(player=>player.id==="ly-player-anas-al-misrati");
  assert.equal(missing.minutes,null);
  assert.equal(playerRate(missing),null);
});

test("Libia: filtros de club y minutos no asignan identidad ni exposición por inferencia",()=>{
  const players=buildLeagueModel(copy()).players,before=structuredClone(players);
  const expected=players.filter(player=>player.team_id==="ly-al-ahli-tripoli").map(player=>player.id).sort();
  assert.deepEqual(filterPlayers(players,{teamId:"ly-al-ahli-tripoli"}).map(player=>player.id).sort(),expected);
  const searched=filterPlayers(players,{query:"Houni"});
  assert.ok(searched.some(player=>player.id==="ly-player-hamdou-el-houni"));
  assert.ok(searched.every(player=>player.name.toLowerCase().includes("houni")));
  const enough=filterPlayers(players,{minMinutes:300});
  assert.ok(enough.length>0);
  assert.ok(enough.every(player=>typeof player.minutes==="number"&&player.minutes>=300));
  assert.ok(filterPlayers(players,{}).some(player=>player.team_id===null));
  assert.ok(!filterPlayers(players,{teamId:"ly-al-ittihad-tripoli"}).some(player=>player.id==="ly-player-mohammed-al-tuhami"));
  assert.ok(filterPlayers(players,{teamId:"unknown"}).every(player=>player.team_id===null));
  assert.ok(filterPlayers(players,{minMinutes:0}).every(player=>player.minutes!==null));
  assert.deepEqual(players,before,"Filtrar u ordenar no altera el conjunto original");
  for(const minMinutes of [-1,"incorrecto"]) assert.throws(()=>filterPlayers(players,{minMinutes}));
});

test("Libia: el archivo de scouting conserva nombres, fuentes y ausencias sin emitir NaN",()=>{
  const selected=snapshot.player_stats.filter(player=>["ly-player-anas-al-misrati","ly-player-hamdou-el-houni"].includes(player.id));
  const csv=playersCSV(selected);
  assert.equal(typeof csv,"string");
  assert.match(csv,/Anas Al-Misrati/);
  assert.match(csv,/Hamdou El Houni/);
  assert.match(csv,/https:\/\/gioscore.com/);
  assert.doesNotMatch(csv,/NaN|undefined|\[object Object\]/);
  const rows=parseCSV(csv),missing=rows.find(player=>player.id==="ly-player-anas-al-misrati"),houni=rows.find(player=>player.id==="ly-player-hamdou-el-houni");
  assert.equal(missing.minutes,"");
  assert.equal(missing.goals_per90_calculated,"");
  assert.equal(missing.goals,"6");
  assert.equal(houni.minutes,"299");
  assert.equal(Number(houni.goals_per90_calculated),5*90/299);
  const escaped=parseCSV(playersCSV([{...selected[0],name:'=Nombre, "literal"',goals:0,minutes:90}]))[0];
  assert.equal(escaped.name,'\'=Nombre, "literal"');
  assert.equal(escaped.goals_per90_calculated,"0");
});

const catalogSource=readFileSync(new URL("../fa360/league-project-catalog.js",import.meta.url),"utf8");
function catalogAt(location) {
  const context={URLSearchParams,location};
  runInNewContext(catalogSource,context);
  return context;
}

test("Libia: cambiar de liga abre su módulo sin heredar equipo o jugador de India",()=>{
  const catalog=catalogAt().FA360LeagueProjects;
  assert.equal(catalog.destination(COMPETITION_ID,{section:"scouting"}),"./liga-libia.html#jugadores");
  assert.equal(catalog.destination(COMPETITION_ID,{section:"compare"}),"./liga-libia.html#comparar");
  assert.equal(catalog.destination("IND_1_super-league",{section:"equipos"}),"./piloto-isl.html#actual");
  assert.equal(catalog.destination("not-a-league"),null);
  const leagues=catalog.withDedicatedLeagues([{id:COMPETITION_ID,status:"unavailable"},{id:"IND_1_super-league",status:"available"}]);
  assert.equal(leagues.filter(league=>league.id===COMPETITION_ID).length,1);
  assert.equal(leagues.find(league=>league.id===COMPETITION_ID).status,"project-module");
});

test("Libia: un enlace explícito a la liga redirige primero y conserva su club y sección",()=>{
  for(const page of ["demo-csu5.html","warehouse.html"]) {
    let replaced;
    const context=catalogAt({pathname:"/fa360/"+page,search:"?league="+COMPETITION_ID+"&team=ly-al-ahli-tripoli",hash:"#rival",replace:value=>{replaced=value},assign:()=>assert.fail("El enlace entrante debe reemplazar la ruta")});
    assert.equal(context.FA360LeagueProjectRedirecting,true);
    assert.equal(replaced,"./liga-libia.html?team=ly-al-ahli-tripoli#equipos");
  }
  let replaced=false;
  catalogAt({pathname:"/demo-csu5.html",search:"?team=Goa",hash:"#rival",replace:()=>{replaced=true}});
  assert.equal(replaced,false,"Un enlace que no solicita Libia conserva su competición original");
});

test("Libia: los recursos históricos de vídeo permanecen fuera de los partidos de liga actuales",()=>{
  const data=validateLeagueData(copy());
  const old=data.video_resources.find(resource=>resource.type==="historical_match_broadcast");
  assert.ok(old);
  assert.equal(old.eligible_for_current_league,false);
  assert.equal(old.full_90_minutes_verified,false);
  assert.ok(data.matches.every(match=>match.video_url===null));
  for(const key of ["heatmaps","pass_networks","shot_coordinates","attack_lane_percentages","video_timestamp_events"]) {
    assert.equal(data.coverage[key],null);
  }
});
