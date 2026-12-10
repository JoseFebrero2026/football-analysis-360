import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildMatchStudy} from "../fa360/match-study-engine.js";
const read=name=>JSON.parse(readFileSync(new URL("../data/verified/"+name,import.meta.url),"utf8"));
const source=read("isl-current-spatial-evidence-2026-12-07.json"),grids=read("isl-player-action-heatmaps-194669.json");
const selected=spatial=>spatial.matches.find(m=>m.isl_match_id==="194669");
const fixture=()=>[structuredClone(source),structuredClone(grids)];

test("caso real: remates, xG, área y partes conservan los dos equipos y el marcador",()=>{
 const result=buildMatchStudy(source,grids);
 assert.deepEqual(result.match,{id:"m_2FQjQr",islId:"194669",date:"2026-11-29",home:"FC Goa",away:"Kerala Blasters FC",score:[2,3],sourceUrl:"https://www.indiansuperleague.com/matchcentre/194669"});
 assert.deepEqual(result.teams.map(t=>[t.name,t.shots,t.goals,t.xg,t.inside,t.outside,t.actions]),[["FC Goa",18,2,1.36,11,7,661],["Kerala Blasters FC",12,3,.73,7,5,547]]);
 assert.deepEqual(result.teams.map(t=>t.periods.map(p=>[p.id,p.shots,p.xg])),[[["FirstHalf",9,.33],["SecondHalf",9,1.03]],[["FirstHalf",8,.44],["SecondHalf",4,.29]]]);
 assert.equal(result.events.length,30);assert.equal(result.events.filter(e=>e.goal).length,5);
 assert.equal(result.events.find(e=>e.minute===90&&e.addedMinutes===4).minuteLabel,"90+4′");
 assert.equal(result.events.find(e=>e.minute===45).minuteLabel,"45′");
 assert.equal(result.provenance.termsUrl,"https://pitchapi.dev/terms");
});

test("caso real: Nemil y Chiki se vinculan por ID, con situaciones documentadas",()=>{
 const result=buildMatchStudy(source,grids),goa=result.teams[0];
 assert.deepEqual(["p_0irspC","p_3DlFFr"].map(id=>{const p=goa.players.find(x=>x.id===id);return [p.id,p.shots,p.goals,p.xg,p.inside,p.outside,p.actions];}),[["p_0irspC",7,1,.56,4,3,50],["p_3DlFFr",3,1,.31,2,1,37]]);
 assert.deepEqual(goa.situations.map(s=>[s.id,s.shots,s.xg]),[["RegularPlay",14,1.26],["FastBreak",1,.02],["FromCorner",1,.01],["FreeKick",2,.07]]);
 assert.equal(goa.players.find(p=>p.shots===0).xg,0);
 assert.equal(goa.players.find(p=>p.shots===0).xgPerShot,null);
 assert.ok(result.limits.some(x=>x.includes("Minutos individuales N/D")));
 assert.ok(result.limits.some(x=>x.includes("No hay vídeo visionado")));
});

test("un xG ausente permanece N/D en jugador, parte, situación y equipo afectados",()=>{
 const [spatial,heat]=fixture(),shot=selected(spatial).shots.find(s=>s.player_id==="p_0irspC");delete shot.xg;
 const result=buildMatchStudy(spatial,heat),goa=result.teams[0];
 assert.equal(result.events.find(e=>e.id===shot.id).xg,null);
 assert.equal(goa.xg,null);assert.equal(goa.xgPerShot,null);
 assert.equal(goa.players.find(p=>p.id===shot.player_id).xg,null);
 assert.equal(goa.periods[0].xg,null);assert.equal(goa.periods[1].xg,1.03);
 assert.equal(goa.situations.find(s=>s.id===shot.situation).xg,null);
 assert.equal(result.teams[1].xg,.73);assert.equal(goa.shots,18);
});

test("rechaza origen, permiso, temporada, partido y marcador incompatibles",()=>{
 const mutations=[
  s=>{s.source.permission="pending";},s=>{s.source.permission_url="https://example.com/terms";},
  s=>{s.provider="Other";},s=>{s.season="2021/22";},
  s=>{selected(s).score=[3,3];},s=>{s.matches.push(structuredClone(selected(s)));},
  (s,g)=>{g.pitchapi_match_id="m_wrong";},(s,g)=>{g.season="2025/26";},
  (s,g)=>{g.source.provider="Other";},(s,g)=>{g.official_match_url="https://www.indiansuperleague.com/matchcentre/194658";}
 ];
 for(const mutate of mutations){const [s,g]=fixture();mutate(s,g);assert.throws(()=>buildMatchStudy(s,g));}
 assert.throws(()=>buildMatchStudy(source,grids,"194658"));
});

test("IDs sin vínculo, duplicados, coordenadas y recuentos corruptos bloquean el estudio",()=>{
 const mutations=[
  s=>{selected(s).shots[0].player_id="p_unknown";},
  s=>{selected(s).shots[0].team_id=selected(s).home_id;},
  s=>{selected(s).shots[0].match_id="m_other";},
  s=>{selected(s).shots.push(structuredClone(selected(s).shots[0]));},
  s=>{selected(s).shots[0].x=101;},s=>{selected(s).shots[0].xg=-.1;},
  s=>{selected(s).shots[0].goal=true;},s=>{selected(s).shots[0].period="SecondHalf";},
  (s,g)=>{g.teams[0].players[1].pitchapi_player_id=g.teams[0].players[0].pitchapi_player_id;},
  (s,g)=>{g.teams[0].players[0].cells[0][2]++;},
  (s,g)=>{g.coverage.documented_actions++;},
  (s,g)=>{g.grid.frame="home_ltr";},
  s=>{const heat=selected(s).heatmaps[selected(s).home_id];heat.cells[0][2]++;heat.cells[1][2]--;}
 ];
 for(const mutate of mutations){const [s,g]=fixture();mutate(s,g);assert.throws(()=>buildMatchStudy(s,g));}
});

test("el área usa sus límites geométricos, y no utiliza nombres o flags brutos para inferir identidad",()=>{
 const [s,g]=fixture(),shots=selected(s).shots;
 shots[0].x=100*(105-16.5)/105;shots[0].y=100*(34-20.16)/68;
 shots[1].x=shots[0].x-.00001;shots[1].y=50;
 shots[0].player_name="Nombre alternativo en la fuente";
 shots.forEach(x=>{x.is_on_target_raw=!x.goal;x.is_blocked_raw=true;});
 const result=buildMatchStudy(s,g);
 assert.equal(result.events[0].inside,true);assert.equal(result.events[1].inside,false);
 assert.equal(result.events[0].playerName,"Adrián Luna");
 assert.equal(result.teams[0].goals,2);assert.equal(result.teams[1].goals,3);
 assert.ok(result.events.every(e=>!("is_on_target_raw" in e)&&!("is_blocked_raw" in e)));
});

test("el estudio no modifica ni expone por referencia las evidencias recibidas",()=>{
 const before=JSON.stringify([source,grids]),result=buildMatchStudy(source,grids);
 result.teams[0].players[0].cells[0][2]++;result.match.score[0]++;
 assert.equal(JSON.stringify([source,grids]),before);
});
