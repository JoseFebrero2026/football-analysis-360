import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildMatchStudy,scoreStateBeforeShot,filterMatchStudyEvents} from "../fa360/match-study-engine.js";
const read=name=>JSON.parse(readFileSync(new URL("../data/verified/"+name,import.meta.url),"utf8"));
const source=read("isl-current-spatial-evidence-2026-12-07.json"),grids=read("isl-player-action-heatmaps-194669.json");
const selected=spatial=>spatial.matches.find(m=>m.isl_match_id==="194669");
const fixture=()=>[structuredClone(source),structuredClone(grids)];

test("caso real: remates, xG, área y partes conservan los dos equipos y el marcador",()=>{
 const result=buildMatchStudy(source,grids);
 assert.deepEqual(result.match,{id:"m_2FQjQr",islId:"194669",competition:"IND_1_super-league",season:"2026/27",date:"2026-11-29",home:"FC Goa",away:"Kerala Blasters FC",score:[2,3],sourceUrl:"https://www.indiansuperleague.com/matchcentre/194669"});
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

test("los cinco goles documentados reconstruyen el marcador anterior y posterior",()=>{
 const result=buildMatchStudy(source,grids),goals=result.events.filter(e=>e.goal);
 assert.deepEqual(goals.map(e=>[e.id,e.minuteLabel,e.scoreContext.before,e.scoreContext.after]),[
  ["s_2PeLTy","37′",[0,0],[0,1]],
  ["s_4ZmiU8","46′",[0,1],[0,2]],
  ["s_1y72I1","67′",[0,2],[1,2]],
  ["s_1qINQa","80′",[1,2],[1,3]],
  ["s_0r5BuC","90+4′",[1,3],[2,3]]
 ]);
 assert.ok(goals.every(e=>e.scoreContext.status==="known"&&e.scoreContext.reason===null));
 const expected={s_26J6fJ:[0,0],s_0KbBVv:[0,0],s_0JOE9V:[0,1],s_1qDTKy:[0,2],s_4WoYe7:[0,2],s_1y72I1:[0,2],s_1zKU3m:[1,2],s_4GQ28g:[0,0],s_05Hdb1:[0,1],s_0r5BuC:[1,3]};
 for(const [id,before] of Object.entries(expected))assert.deepEqual(result.events.find(e=>e.id===id).scoreContext.before,before,id);
 assert.deepEqual(result.events.find(e=>e.id==="s_17dojp").scoreContext.before,[2,3]);
});

test("el contexto no depende del orden de las filas ni del orden entre acciones en el mismo minuto",()=>{
 const baseline=buildMatchStudy(source,grids),sanan=baseline.events.find(e=>e.id==="s_3kqtRE");
 assert.equal(sanan.scoreContext.status,"unresolved");
 assert.equal(sanan.scoreContext.before,null);assert.equal(sanan.scoreContext.after,null);
 assert.match(sanan.scoreContext.reason,/no hay segundos acreditados/);
 const [spatial,heat]=fixture(),shots=selected(spatial).shots;shots.reverse();
 // Extra unverified fields must not create sub-minute precision.
 shots.find(e=>e.id==="s_3kqtRE").second=1;
 shots.find(e=>e.id==="s_2PeLTy").second=59;
 const reversed=buildMatchStudy(spatial,heat);
 for(const event of baseline.events)assert.deepEqual(reversed.events.find(e=>e.id===event.id).scoreContext,event.scoreContext,event.id);
});

test("periodo y añadido acreditados prevalecen sobre sumar minutos de distintas mitades",()=>{
 const [spatial,heat]=fixture(),shots=selected(spatial).shots;
 Object.assign(shots.find(e=>e.id==="s_2PeLTy"),{minute:45,added_minutes:5});
 const result=buildMatchStudy(spatial,heat);
 assert.deepEqual(result.events.find(e=>e.id==="s_05Hdb1").scoreContext.before,[0,0]);
 assert.deepEqual(result.events.find(e=>e.id==="s_4ZmiU8").scoreContext.before,[0,1]);
 assert.deepEqual(result.events.find(e=>e.id==="s_4ZmiU8").scoreContext.after,[0,2]);
 // An event in 90+4 cannot be placed on either side of the goal in 90+4.
 Object.assign(shots.find(e=>e.id==="s_17dojp"),{added_minutes:4});
 const tied=buildMatchStudy(spatial,heat).events.find(e=>e.id==="s_17dojp");
 assert.equal(tied.scoreContext.status,"unresolved");assert.equal(tied.scoreContext.before,null);
});

test("un añadido ausente en 45 o 90 conserva la incertidumbre frente a un gol del mismo minuto",()=>{
 for(const missing of [null,undefined]){
  const [spatial,heat]=fixture(),shots=selected(spatial).shots;
  Object.assign(shots.find(e=>e.id==="s_2PeLTy"),{minute:45,added_minutes:5});
  shots.find(e=>e.id==="s_05Hdb1").added_minutes=missing;
  shots.find(e=>e.id==="s_17dojp").added_minutes=missing;
  const result=buildMatchStudy(spatial,heat);
  for(const id of ["s_05Hdb1","s_17dojp"]){
   const context=result.events.find(e=>e.id===id).scoreContext;
   assert.equal(context.status,"unresolved",id);assert.equal(context.before,null);assert.equal(context.after,null);
   assert.match(context.reason,/Falta el añadido/);
  }
  assert.deepEqual(result.events.find(e=>e.id==="s_4ZmiU8").scoreContext.before,[0,1]);
 }
});

test("dos goles en el mismo minuto dejan ambos contextos pendientes y los posteriores recuperan el total",()=>{
 const [spatial,heat]=fixture(),shots=selected(spatial).shots;
 Object.assign(shots.find(e=>e.id==="s_1qINQa"),{minute:67});
 const result=buildMatchStudy(spatial,heat);
 for(const id of ["s_1y72I1","s_1qINQa"]){
  const context=result.events.find(e=>e.id===id).scoreContext;
  assert.equal(context.status,"unresolved");assert.equal(context.before,null);assert.equal(context.after,null);
 }
 assert.deepEqual(result.events.find(e=>e.id==="s_1zKU3m").scoreContext.before,[1,3]);
 assert.deepEqual(result.events.find(e=>e.id==="s_0r5BuC").scoreContext.before,[1,3]);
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
 const event=result.events.find(e=>e.id==="s_1y72I1");event.scoreContext.after[0]++;
 assert.deepEqual(event.scoreContext.before,[0,2]);
 assert.equal(JSON.stringify([source,grids]),before);
});

test("el estado de un gol usa el marcador previo y la perspectiva del equipo que remata",()=>{
 const model=buildMatchStudy(source,grids),[home,away]=model.teams;
 const classify=event=>scoreStateBeforeShot(event,home.id,away.id);
 assert.deepEqual(model.events.filter(event=>event.goal).map(event=>[event.id,classify(event)]),[
  ["s_2PeLTy","level"],["s_4ZmiU8","ahead"],["s_1y72I1","behind"],["s_1qINQa","ahead"],["s_0r5BuC","behind"]
 ]);
 const opener=model.events.find(event=>event.id==="s_2PeLTy");
 assert.deepEqual(opener.scoreContext.before,[0,0]);assert.deepEqual(opener.scoreContext.after,[0,1]);
 assert.equal(classify({...opener,scoreContext:{...opener.scoreContext,after:[9,0]}}),"level");
 assert.equal(classify({...opener,teamId:home.id,scoreContext:{status:"known",before:[1,0],after:[1,0]}}),"ahead");
});

test("el filtro real conserva los recuentos, el xG y las localizaciones por estado de marcador",()=>{
 const model=buildMatchStudy(source,grids),[home,away]=model.teams;
 const expected=[
  [home.id,{level:[7,.26,4,3],ahead:[0,0,0,0],behind:[11,1.10,7,4],unknown:[0,0,0,0]}],
  [away.id,{level:[4,.18,1,3],ahead:[7,.45,5,2],behind:[0,0,0,0],unknown:[1,.10,1,0]}]
 ];
 for(const [teamId,states] of expected){
  const grouped=[];
  for(const [scoreState,values] of Object.entries(states)){
   const events=filterMatchStudyEvents(model,{teamId,scoreState});grouped.push(...events);
   assert.ok(events.every(event=>event.xg!==null));
   const xg=Number(events.reduce((total,event)=>total+event.xg,0).toFixed(2)),inside=events.filter(event=>event.inside).length;
   assert.deepEqual([events.length,xg,inside,events.length-inside],values,teamId+" · "+scoreState);
  }
  assert.deepEqual(grouped.map(event=>event.id).sort(),model.events.filter(event=>event.teamId===teamId).map(event=>event.id).sort());
 }
});

test("el remate incierto de Sanan al 37′ permanece separado del empate y de la ventaja",()=>{
 const model=buildMatchStudy(source,grids),[home,away]=model.teams,sanan=model.events.find(event=>event.id==="s_3kqtRE");
 assert.equal(scoreStateBeforeShot(sanan,home.id,away.id),"unknown");
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:away.id,scoreState:"unknown"}).map(event=>event.id),[sanan.id]);
 for(const scoreState of ["level","ahead","behind"])assert.ok(!filterMatchStudyEvents(model,{teamId:away.id,scoreState}).some(event=>event.id===sanan.id));
 assert.equal(scoreStateBeforeShot({...sanan,scoreContext:{status:"unresolved",before:[0,0],after:[0,1]}},home.id,away.id),"unknown");
 assert.equal(scoreStateBeforeShot({...sanan,scoreContext:{status:"known",before:null,after:[0,1]}},home.id,away.id),"unknown");
 assert.equal(scoreStateBeforeShot({...sanan,teamId:"t_other",scoreContext:{status:"known",before:[0,0]}},home.id,away.id),"unknown");
 assert.equal(scoreStateBeforeShot(sanan,home.id,home.id),"unknown");
});

test("equipo, jugador, mitad y marcador se combinan sin ampliar la selección ni modificar el estudio",()=>{
 const model=buildMatchStudy(source,grids),[home,away]=model.teams,before=JSON.stringify(model);
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:home.id,playerId:"p_3DlFFr",period:"SecondHalf",scoreState:"behind"}).map(event=>event.id),["s_0r5BuC"]);
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:home.id,playerId:"p_3DlFFr",period:"FirstHalf",scoreState:"behind"}).map(event=>event.id),["s_05Hdb1"]);
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:home.id,playerId:"p_0irspC",period:"SecondHalf",scoreState:"behind"}).map(event=>event.id),["s_1qDTKy","s_4WoYe7","s_1y72I1","s_1zKU3m"]);
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:home.id,period:"SecondHalf",scoreState:"level"}),[]);
 assert.deepEqual(filterMatchStudyEvents(model,{teamId:away.id,playerId:"p_3DlFFr",scoreState:"behind"}),[]);
 assert.deepEqual(filterMatchStudyEvents(model,{period:"FirstHalf",scoreState:"unknown"}).map(event=>event.id),["s_3kqtRE"]);
 const all=filterMatchStudyEvents(model);assert.deepEqual(all,model.events);assert.notEqual(all,model.events);all.pop();
 assert.equal(JSON.stringify(model),before);
});

test("el filtro rechaza opciones desconocidas y modelos sin identidad local/visitante",()=>{
 const model=buildMatchStudy(source,grids);
 for(const options of [{scoreState:"winning"},{scoreState:null},{period:"ThirdHalf"},{teamId:1},{playerId:1}])assert.throws(()=>filterMatchStudyEvents(model,options),/filtro/);
 assert.throws(()=>filterMatchStudyEvents({...model,teams:[model.teams[0]]}),/identidades/);
 assert.throws(()=>filterMatchStudyEvents({...model,events:null}),/eventos/);
});
