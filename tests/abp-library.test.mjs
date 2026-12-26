import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {recordingBatch,archivedCorners,cornerCoverage,goals,actions,playlist,windows,broadcasts,cut,goalLabel,recordingCuts} from "../fa360/abp-library.js";
const matches=JSON.parse(readFileSync(new URL("../data/verified/isl-advanced-spatial-2026-12-16.json",import.meta.url))).matches;
test("ABP · tiempos independientes del minuto y sin duplicar registros",()=>{
 const teams=new Set(matches.flatMap(m=>[m.home.id,m.away.id]));
 const rows=[...teams].flatMap(t=>actions(matches,t,"","for"));
 assert.equal(rows.filter(r=>r.minute!=null).length,371);
 assert.equal(playlist(rows).length,535);
 assert.equal(new Set(rows.map(r=>r.key)).size,rows.length);
 for(const [id,byId] of Object.entries(windows)){
  assert.match(broadcasts[id],/^[A-Za-z0-9_-]{11}$/);
  for(const [shot,[start,end]] of Object.entries(byId)){
   assert.ok(rows.some(r=>r.match.id===id&&r.id===shot));
   assert.ok(start>0&&end>start&&end-start<=30);
  }
 }
 for(const team of teams){
  for(const r of actions(matches,team,"","against"))assert.notEqual(r.teamId,team);
 }
});
test("Cortes de 30 s como máximo · final por referencia y sentido del gol",()=>{
 assert.deepEqual(cut(100,111),[100,119]);
 assert.deepEqual(cut(100,127),[100,130]);
 assert.throws(()=>cut(100,130));
 const rows=playlist(actions(matches,"496"));
 for(const {times:[start,end]} of rows)assert.ok(end>start&&end-start<=30);
 assert.equal(goalLabel({goal:true,side:"for",ownGoal:true}),"GOL EN CONTRA");
 assert.equal(goalLabel({goal:false,side:"against"}),"");
});
test("Una grabación autorizada cubre las acciones del partido sin mezclar encuentros",()=>{
 const match=matches.find(m=>m.id==="194685");
 const map=recordingCuts(match,5,10000);
 assert.equal(map.size,13);
 assert.deepEqual(map.get("194685-s_4f1kmQ"),[3524,3546]);
 for(const [key,[a,b]] of map){
  assert.ok(key.startsWith(match.id+"-"));
  assert.ok(a>=0&&b-a<=30);
 }
 assert.throws(()=>recordingCuts(match,-4000,10000));
 assert.throws(()=>recordingCuts(match,0,500));
 assert.throws(()=>recordingCuts(match,NaN,10000));
 assert.throws(()=>recordingCuts(matches.find(m=>m.id==="194635"),0,7900));
});
test("Goa · los cortes narrados no se convierten en remates",()=>{
 const rows=actions(matches.filter(m=>m.date>="2026-11-06"),"496","FromCorner","against");
 assert.equal(playlist(rows).length,24);
 assert.equal(rows.filter(r=>r.minute!=null).length,9);
 for(const [id,n] of [["194685",2],["194669",5],["194675",5],["194659",2],["194665",7],["194679",3]]){
  assert.equal(playlist(rows.filter(r=>r.match.id===id)).length,n);
 }
});
test("Octubre · cortes por partido, sin contar dos veces el saque del 40′ de Kerala",()=>{
 for(const [id,n] of [["194642",10],["194643",4],["194649",10]]){
  const m=matches.find(x=>x.id===id);
  const a=playlist(actions([m],m.home.id,"FromCorner"));
  const b=playlist(actions([m],m.away.id,"FromCorner"));
  assert.equal(a.length,n);
  a.forEach((r,i)=>{
   assert.equal(r.key,b[i].key);
   assert.notEqual(r.side,b[i].side);
   assert.ok(r.times[1]-r.times[0]<=30);
  });
 }
});

test("Goa · Mumbai, perspectiva y saques consecutivos del 31′ y 32′",()=>{
 const ms=matches.filter(m=>m.id==="194675");
 for(const [team,side] of [["496","for"],["506","against"]]){
  assert.deepEqual(playlist(actions(ms,team,"FromCorner",side)).map(r=>r.times[0]),[3717,3773,4285]);
 }
 assert.deepEqual(playlist(actions(ms,"496","FromCorner","against")).map(r=>r.times[0]),[2228,2625,6476,6986,7863]);
});
test("Goa · cobertura de las nueve jornadas y dos saques distintos en el 59′",()=>{
 const team="496";
 for(const [id,nFor,nAgainst] of [["194635",7,2],["194651",4,5],["194656",5,3]]){
  const m=matches.find(x=>x.id===id);
  const opponent=m.home.id===team?m.away.id:m.home.id;
  const clips=(club,side)=>playlist(actions([m],club,"FromCorner",side));
  assert.equal(clips(team,"for").length,nFor);
  assert.equal(clips(team,"against").length,nAgainst);
  assert.deepEqual(clips(team,"against").map(x=>x.key),clips(opponent,"for").map(x=>x.key));
  const all=playlist(actions([m],team,"FromCorner"));
  all.forEach(({times:[a,b]},i)=>{
   assert.ok(a>=0&&b>a&&b-a<=30);
   if(i)assert.ok(a>=all[i-1].times[1]);
  });
  assert.equal(recordingCuts(m,0,10000).size,nFor+nAgainst);
 }
 const against=playlist(actions(matches,team,"FromCorner","against"));
 assert.equal(against.length,34);
 assert.equal(new Set(against.map(x=>x.match.id)).size,9);
 assert.equal(playlist(actions(matches,team,"FromCorner","for")).length,41);
});
test("Goa · el número de intervalos a favor coincide por jornada con el registro de saques",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 for(const m of matches.filter(m=>[m.home.id,m.away.id].includes("496"))){
  const clips=playlist(actions([m],"496","FromCorner","for"));
  const c=ledger[m.id];
  assert.equal(clips.length,(c.home==="496"?c.h:c.a).length);
  clips.forEach((r,i)=>{
   assert.ok(r.times[1]-r.times[0]<=30);
   if(i)assert.ok(r.times[0]>=clips[i-1].times[1]);
  });
 }
});
test("Odisha · remate de Eze y gol en propia puerta, una sola secuencia",()=>{
 const m=matches.filter(m=>m.id==="194641");
 for(const [club,side,label] of [["1499","for","GOL A FAVOR"],["2354","against","GOL EN CONTRA"]]){
  const queue=playlist(actions(m,club,"FromCorner",side));
  assert.equal(queue.length,5);
  assert.deepEqual(queue.filter(r=>goalLabel(r)).map(goalLabel),[label]);
  assert.equal(queue.find(r=>r.resultingOwnGoal).goal,false);
 }
});
test("Odisha · minutos independientes y cobertura de vídeo sin inventar remates",()=>{
 const recent={date:"2026-12-16",id:"IND_1_super-league_7b05fe823a9b9bc4bf7b",home:{id:"1499"},away:{id:"3234"},shots:null};
 for(const [m,a,b] of [[recent,6,2],...[[194639,4,4],[194641,5,3],[194647,4,6],[194658,7,12],[194673,2,8],[194679,3,2]].map(([id,f,c])=>[matches.find(x=>x.id===String(id)),f,c])]){
  for(const [side,total] of [["for",a],["against",b]]){
   const q=playlist(actions([m],"1499","FromCorner",side));
   assert.equal(q.length,total);
   q.forEach((r,i)=>{
    if(!m.shots)assert.ok(r.minute==null);
    assert.ok(r.times[1]-r.times[0]<=30);
    if(i)assert.ok(r.times[0]>=q[i-1].times[1]);
   });
  }
 }
});
test("Mohun Bagan–Odisha · un intervalo por saque, sin duplicar rechaces",()=>{
 const m=matches.filter(m=>m.id==="194658");
 const all=playlist(actions(m,"1499","FromCorner"));
 assert.equal(all.length,19);
 assert.equal(all.filter(r=>r.minute===23).length,1);
 assert.equal(all.filter(r=>r.minute===26).length,1);
 assert.equal(all.filter(r=>r.minute===90&&r.addedMinutes===1).length,1);
 for(let i=1;i<all.length;i++)assert.ok(all[i-1].times[1]<=all[i].times[0]);
 assert.deepEqual(all.map(r=>r.key),playlist(actions(m,"1874","FromCorner")).map(r=>r.key));
});
test("Diciembre · intervalos de córner por equipo, sin duplicar la segunda jugada",()=>{
 const daily={id:"IND_1_super-league_25d0456c2c38f4294fb1",date:"2026-12-16",home:{id:"505"},away:{id:"2354"},shots:null};
 for(const [id,h,a] of [[194681,4,7],[194682,3,6],[194683,1,6],[194684,3,4],[194686,5,3],[daily.id,1,3]]){
  const m=id===daily.id?daily:matches.find(x=>x.id===String(id));
  const all=playlist(actions([m],m.home.id,"FromCorner"));
  const reverse=playlist(actions([m],m.away.id,"FromCorner"));
  assert.equal(all.filter(r=>r.side==="for").length,h);
  assert.equal(all.length,h+a);
  assert.deepEqual(all.map(r=>r.key),reverse.map(r=>r.key));
  for(const [i,r] of all.entries()){
   assert.notEqual(r.side,reverse[i].side);
   assert.ok(r.times[0]>0&&r.times[1]-r.times[0]<=30);
   if(i)assert.ok(all[i-1].times[1]<=r.times[0]);
  }
  if(id===194682||id===194683){
   const goal=all.findIndex(r=>r.goal);
   assert.equal(goalLabel(all[goal]),id===194682?"GOL A FAVOR":"GOL EN CONTRA");
   assert.notEqual(goalLabel(reverse[goal]),goalLabel(all[goal]));
  }
 }
});
test("Mumbai · dos saques de Puipuia y un solo remate de Majcen en el 49′",()=>{
 const ms=matches.filter(m=>m.id==="194684");
 for(const [club,side] of [["506","for"],["1102","against"]]){
  const q=playlist(actions(ms,club,"FromCorner",side));
  assert.deepEqual(q.map(r=>r.times[0]),[2497,5821,5850]);
  assert.equal(q[1].playerName,"Luka Majcen");
  assert.equal(q[1].minute,49);
  assert.ok(q[2].minute==null);
  assert.match(q[2].description,/Segundo córner de Mumbai · Puipuia/);
  assert.equal(q[2].video,"BFg89hcudy4");
 }
});
test("Kerala–Mumbai · señal horizontal, dos remates en el 40′ y diez saques",()=>{
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const m=matches.find(x=>x.id==="194649");
 assert.equal(catalog.matches.find(x=>x.id===m.id).video,broadcasts[m.id]);
 assert.equal(broadcasts[m.id],"FgVvdqYDmW4");
 const rows=actions([m],m.home.id,"FromCorner");
 assert.equal(rows.filter(x=>x.minute===40).length,2);
 for(const [side,starts] of [["for",[2263,2359,2535,3836]],["against",[1631,2838,3540,6061,6836,7834]]]){
  const clips=playlist(rows.filter(r=>r.side===side));
  assert.deepEqual(clips.map(r=>r.times[0]),starts);
  assert.ok(clips.every(r=>r.video===broadcasts[m.id]&&r.times[1]-r.times[0]<=30));
 }
});

test("ISL · cada una de las 59 retransmisiones hasta el 20/12 tiene cortes para ambos clubes",()=>{
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const clubs=new Map(matches.flatMap(m=>[m.home,m.away]).map(t=>[t.name,t]));
 const games=catalog.matches.filter(m=>m.replay&&m.date<="2026-12-20");
 assert.equal(games.length,59);
 const keys=new Set();
 for(const item of games){
  const m=matches.find(x=>x.id===item.id)??{...item,home:clubs.get(item.home),away:clubs.get(item.away),shots:null};
  assert.equal(broadcasts[m.id],item.video);
  const home=playlist(actions([m],m.home.id)),away=playlist(actions([m],m.away.id));
  assert.ok(home.length>0,m.id);
  assert.deepEqual(home.map(r=>r.key),away.map(r=>r.key));
  for(const [i,r] of home.entries()){
   const [start,end]=r.times;
   assert.ok(start>0&&end>start&&end-start<=30);
   assert.ok([m.home.id,m.away.id].includes(r.teamId));
   assert.notEqual(r.side,away[i].side);
   if(goalLabel(r))assert.deepEqual([goalLabel(r),goalLabel(away[i])].sort(),["GOL A FAVOR","GOL EN CONTRA"]);
   const key=r.video+"-"+start;
   assert.ok(!keys.has(key),key);
   keys.add(key);
  }
  if(m.date==="2026-12-17")assert.deepEqual(home.map(goalLabel).filter(Boolean),["GOL EN CONTRA"]);
 }
 assert.ok(keys.size>=471);
});

test("19/12 · saques consecutivos y reparto de córners por equipo",()=>{
 for(const [id,home,away] of [["194637",4,10],["194644",9,7],["194661",8,9],["194674",14,4]]){
  const m=matches.find(x=>x.id===id);
  for(const [club,total] of [[m.home,home],[m.away,away]]){
   const clips=playlist(actions([m],club.id,"FromCorner","for"));
   assert.equal(clips.length,total,id+" "+club.name);
   assert.deepEqual(clips.map(c=>c.key),playlist(actions([m],club===m.home?m.away.id:m.home.id,"FromCorner","against")).map(c=>c.key));
  }
 }
});

test("ISL · siete partidos, intervalos separados para los saques sucesivos",()=>{
 for(const [id,h,a] of [["194638",4,8],["194650",7,7],["194652",1,11],["194654",7,6],["194662",9,3],["194667",9,5],["194670",7,5]]){
  const m=matches.find(x=>x.id===id);
  const corners=playlist(actions([m],m.home.id,"FromCorner"));
  assert.equal(corners.filter(r=>r.side==="for").length,h,id);
  assert.equal(corners.filter(r=>r.side==="against").length,a,id);
  for(let i=1;i<corners.length;i++)assert.ok(corners[i-1].times[1]<=corners[i].times[0],id);
 }
});

test("Cobertura · los cortes sin recuento y los excesos no compensan saques pendientes",()=>{
 const [m,other]=matches;
 const clip=(match,team)=>({match,teamId:team.id,video:"video",times:[10,30],situation:"FromCorner"});
 const report=cornerCoverage([m,other],[clip(m,m.home),clip(m,m.home),clip(other,other.away),{...clip(m,m.away),times:null}],x=>x===m?{h:["7"],a:["8","9"]}:null);
 assert.deepEqual([report.known,report.total,report.linked,report.missing,report.withoutCount],[1,3,1,2,1]);
 assert.equal(report.fixtures[1].missing,null);
});

test("Goles ISL · cada tanto se contabiliza una vez y cambia de sentido para el rival",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const games=Object.entries(ledger).filter(([,c])=>c.date<="2026-12-20").map(([id,c])=>matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score});
 const clips=[];
 for(const m of games){
  const home=goals([m],m.home.id),away=goals([m],m.away.id);
  assert.deepEqual(["for","against"].map(side=>home.filter(r=>r.side===side).length),m.score,m.id);
  assert.deepEqual(home.map(r=>r.key),away.map(r=>r.key));
  for(const [i,r] of home.entries())assert.notEqual(goalLabel(r),goalLabel(away[i]));
  clips.push(...playlist(home));
 }
 assert.equal(games.length,59);
 assert.equal(clips.length,168);
 assert.equal(new Set(clips.map(r=>r.video+"-"+r.times[0])).size,clips.length);
 for(const {times:[a,b]} of clips)assert.ok(a>=0&&b>a&&b-a<=30);
});
test("Goa · las nueve jornadas tienen 17 goles a favor y 13 en contra con vídeo",()=>{
 for(const [side,n] of [["for",17],["against",13]]){
  const rows=goals(matches,"496","",side);
  assert.equal(rows.length,n);
  assert.equal(playlist(rows).length,n);
  for(const r of rows)assert.deepEqual(recordingCuts(r.match,0,12000,goals).get(r.key),r.times);
 }
 assert.equal(new Set(goals(matches,"496").map(r=>r.match.id)).size,9);
});

test("20/12 · cobertura de córneres y una sola grabación para goles y ABP",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const games=Object.entries(ledger).filter(([,c])=>c.date<="2026-12-20").map(([id,c])=>matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score});
 const rows=games.flatMap(m=>actions([m],m.home.id));
 const report=cornerCoverage(games,rows,m=>ledger[m.id]);
 assert.equal(report.total,569);
 assert.equal(report.linked,567);
 assert.equal(report.eligible,567);
 assert.equal(report.missing,0);
 for(const m of games){
  const corners=playlist(actions([m],m.home.id,"FromCorner"));
  for(let j=1;j<corners.length;j++){
   assert.ok(corners[j-1].times[1]<=corners[j].times[0],"Solapamiento en "+m.id+" · "+corners[j].key);
  }
  const local=recordingCuts(m,0,12000,(ms,t)=>[...actions(ms,t),...goals(ms,t)]);
  for(const g of goals([m],m.away.id)){
   assert.ok(g.times);
   assert.deepEqual(local.get(g.key),g.times);
  }
 }
});

test("Revisión móvil · separa las narraciones de los cortes y respeta edición, club y fase",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const games=Object.entries(ledger).filter(([,c])=>c.date<="2026-12-20").map(([id,c])=>matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score});
 const rows=games.flatMap(m=>actions([m],m.home.id));
 const report=cornerCoverage(games,rows,m=>ledger[m.id]);
 const all=archivedCorners(report);
 assert.equal(new Set(all.map(x=>x.match.id)).size,2);
 assert.equal(all.flatMap(x=>x.minutes).length,2);
 assert.equal(all.flatMap(x=>x.refs).length,9);
 assert.ok(all.find(x=>x.match.id==="194653").refs.some(r=>r[1]==="vertical"&&r[2]==="Jpa_6aQXkIA"));
 assert.equal(playlist(all).length,0);
 for(const entry of all)for(const [minute,lang,video,cue,,start=cue-12] of entry.refs){
  assert.ok(entry.minutes.includes(minute));
  assert.ok(Number.isInteger(start)&&start>=0&&start<=cue&&cue<start+30);
  assert.equal(video===broadcasts[entry.match.id],lang==="en");
  assert.ok(Number.isInteger(cue)&&cue>0);
 }
 assert.equal(archivedCorners(report,"496","for").length,0);
 assert.deepEqual(archivedCorners(report,"496","against").map(x=>x.match.id),["194679"]);
 const fixture=report.fixtures.find(x=>x.m.id==="194679");
 assert.equal(fixture.closed[0][7].status,"award_only");
 assert.deepEqual(report.fixtures.find(f=>f.m.id==="194653").closed[0][7],{status:"duplicate",duplicateOf:20,expected:10});
 const m=fixture.m;
 const partial=cornerCoverage([m],[],m=>ledger[m.id]);
 assert.deepEqual([partial.total,partial.eligible,partial.missing],[6,5,5]);
 const revised=cornerCoverage([m],[],m=>({...ledger[m.id],h:["45+2","61","71","85"]}));
 assert.deepEqual([revised.excluded,revised.missing],[0,6]);
});

test("20/12 · el penalti aparece en ambas vistas y los saques de Odisha tienen intervalos distintos",()=>{
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const clubs=new Map(matches.flatMap(m=>[m.home,m.away]).map(t=>[t.name,t]));
 const games=catalog.matches.filter(m=>m.date==="2026-12-20"&&m.replay).map(m=>({...m,home:clubs.get(m.home),away:clubs.get(m.away)}));
 const delhi=games.find(m=>m.home.id==="3234"),odisha=games.find(m=>m.home.id==="1499");
 const penalty=playlist(actions([delhi],delhi.away.id,"Penalty","for"));
 assert.equal(penalty.length,1);
 assert.equal(penalty[0].times[0],goals([delhi],delhi.home.id,"","against").at(-1).times[0]);
 assert.equal(goals([odisha],odisha.home.id).length,0);
 for(const [game,counts] of [[delhi,[2,7]],[odisha,[6,5]]]){
  assert.deepEqual(["for","against"].map(side=>playlist(actions([game],game.home.id,"FromCorner",side)).length),counts);
 }
});

test("Grabaciones por lote · omite duplicados, otros partidos y archivos ya vinculados",()=>{
 const [a,b,c,d]=matches;
 const video=m=>broadcasts[m.id];
 const files=[video(a),"Goa ["+video(b)+"]",video(b),video(c),video(d),"otro"+video(a)].map(name=>({name:name+".mp4"}));
 const {accepted,skipped}=recordingBatch(files,[a,b,c],new Map([[c.id,{}]]));
 assert.deepEqual(accepted,[{file:files[0],match:a}]);
 assert.equal(skipped.length,5);
 assert.equal(recordingBatch([files[1]],[b],new Map()).accepted[0].match,b);
});

test("East Bengal · los intervalos cubren la acción narrada y dejan fuera los intentos anteriores",()=>{
 const eb=goals(matches,"1102");
 for(const [id,call] of [["s_4BNy3S",2328],["s_137qyf",3963],["s_30Ujrj",8027],["s_3HOdxW",6635]]){
  const [start,end]=eb.find(g=>g.id===id).times;
  assert.ok(start<=call-10&&end>=call+6&&end-start<=30,id);
 }
 const match=matches.find(m=>m.id==="194661");
 const rows=playlist(actions([match],"1102","FromCorner","for"));
 assert.equal(rows.filter(r=>r.times[0]<=2707&&r.times[1]>=2733).length,1);
 assert.equal(rows.filter(r=>r.times[0]<=5787&&r.times[1]>5787).length,1);
});

test("21/12 · cinco secuencias por narración, tres con remate y dos sin remate atribuido",()=>{
 const examples=[
  ["194660","2354","s_2K2VW4",7439,7469,"Ayush Chhikara"],
  ["194664","505","cue5937",5937,5960],
  ["194666","1101","s_1j09AE",3618,3648,"Kingslee Fernandes"],
  ["194667","504","cue6056",6056,6086],
  ["194674","1102","s_4CDdo3",6697,6727,"P V Vishnu"]
 ];
 for(const [id,club,key,start,end,player] of examples){
  const m=matches.find(x=>x.id===id);
  const rival=club===m.home.id?m.away.id:m.home.id;
  for(const [team,side] of [[club,"for"],[rival,"against"]]){
   const clips=playlist(actions([m],team,"FromCorner",side)).filter(r=>r.times[0]===start);
   assert.equal(clips.length,1);
   assert.equal(clips[0].id,key);
   assert.equal(clips[0].playerName,player);
   assert.deepEqual(clips[0].times,[start,end]);
  }
 }
});

test("Goles tras córner · mismo vídeo y beneficiario que en goles, incluso en propia puerta",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const games=Object.entries(ledger).filter(([,c])=>c.date<="2026-12-20").map(([id,c])=>matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score});
 const sequences=games.flatMap(m=>actions([m],m.home.id,"CornerGoal"));
 assert.equal(sequences.length,18);
 assert.equal(new Set(sequences.map(r=>r.video+"-"+r.times[0])).size,18);
 assert.equal(sequences.filter(r=>r.resultingOwnGoal).length,1);
 for(const r of sequences){
  assert.equal(r.situation,"FromCorner");
  const m=r.match, other=m.home.id===r.teamId?m.away.id:m.home.id;
  const goal=goals([m],r.teamId,"","for").filter(g=>g.video===r.video&&g.times[0]===r.times[0]);
  assert.equal(goal.length,1);
  if(r.description)assert.equal(goal[0].description,r.description);
  const reverse=actions([m],other,"CornerGoal","against").find(x=>x.key===r.key);
  assert.deepEqual(reverse.times,r.times);
  assert.equal(goalLabel(reverse),"GOL EN CONTRA");
 }
 assert.deepEqual(["for","against"].map(side=>actions(games,"496","CornerGoal",side).length),[2,1]);
});

test("NorthEast–Punjab · falta del 72′, saques locales y visitantes separados",()=>{
 const m=matches.find(x=>x.id==="194672");
 const before=structuredClone(m.shots);
 const q=(kind,side)=>playlist(actions([m],"504",kind,side));
 const kick=q("SetPiece","for").find(x=>x.id==="s_1pJSG9");
 assert.equal(kick.reportedSituation,"FromCorner");
 assert.deepEqual(kick.times,[7187,7213]);
 assert.ok(!actions([m],"504","FromCorner").some(x=>x.id===kick.id));
 assert.deepEqual(q("FromCorner","for").map(x=>x.times[0]),[2039,6438,7226,7264,8478]);
 const visitors=q("FromCorner","against");
 assert.deepEqual(visitors.map(x=>x.times[0]),[6822,7657,8008]);
 assert.equal(visitors[1].playerName,"Muhammad Suhail");
 assert.equal(visitors[1].minute,80);
 assert.equal(visitors[2].playerName,undefined);
 assert.equal(actions([m],"1252","FromCorner","for").filter(x=>x.minute===86&&!x.times).length,2);
 assert.deepEqual(m.shots,before);
});

test("21/12 · 60 repeticiones y el acta de Mumbai sin inventar segundos de vídeo",()=>{
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const games=catalog.matches.filter(m=>m.replay&&m.date<="2026-12-21");
 assert.equal(games.length,60);
 assert.equal(new Set(games.map(m=>m.video)).size,60);
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const item=games.find(m=>m.video==="SxeRmJxI30c");
 const c=ledger[item.id];
 assert.deepEqual([c.home,c.away,c.score,c.h,c.a],["506","2354",[1,0],["3","89"],["90+4"]]);
 const m={...item,home:{id:c.home},away:{id:c.away},score:c.score,shots:null};
 const rows=goals([m],c.home);
 assert.equal(rows.length,1);
 assert.equal(rows[0].video,item.video);
 assert.equal(rows[0].side,"for");
 assert.match(rows[0].description,/38′ · Noufal/);
 assert.equal(goals([m],c.away)[0].side,"against");
 assert.deepEqual(playlist(rows)[0].times,[4140,4170]);
 assert.equal(playlist(actions([m],c.home)).length,3);
 const report=cornerCoverage([m],[],()=>c);
 assert.deepEqual([report.total,report.missing],[3,3]);
 assert.deepEqual(archivedCorners(report,c.home),[]);
});

import {cornerIntervals,cornerChecks} from "../fa360/isl-intervals-dec22.js";
test("ISL hasta el 22/12 · integridad por acta, equipo, marcador y edición de vídeo",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const games=Object.entries(ledger).filter(([,c])=>c.date<="2026-12-22").map(([id,c])=>matches.find(m=>m.id===id)??{id,date:c.date,home:{id:c.home},away:{id:c.away},score:c.score});
 const all=[...cornerIntervals,...cornerChecks];
 assert.equal(new Set(all.map(([,mid,num])=>mid+"/"+num)).size,85);
 assert.equal(cornerIntervals.length,83);
 assert.equal(cornerChecks.length,2);
 assert.deepEqual(cornerChecks.map(r=>r.slice(1,3)),[[194653,135],[194679,151]]);
 assert.equal(games.length,62);
 const report=cornerCoverage(games,games.flatMap(m=>actions([m],m.home.id)),m=>ledger[m.id]);
 assert.deepEqual([report.total,report.eligible,report.linked,report.missing,report.excluded],[596,594,594,0,2]);
 assert.equal(archivedCorners(report).length,2);
 for(const f of report.fixtures)for(const side of f.sides)
  assert.equal(side.n+cornerChecks.filter(([id,,,team])=>id===f.m.id&&team===side.team.id).length,side.total);
 let count=0;
 for(const m of games){
  const video=catalog.matches.find(v=>v.id===m.id&&v.replay);
  assert.equal(video.video,broadcasts[m.id]);
  const gs=playlist(goals([m],m.home.id));
  assert.deepEqual([gs.filter(g=>g.side==="for").length,gs.filter(g=>g.side==="against").length],m.score);
  count+=gs.length;
  const q=playlist(actions([m],m.home.id,"FromCorner"));
  for(const [i,r] of q.entries()){
   assert.ok(r.times[0]>0&&r.times[1]>r.times[0]&&r.times[1]-r.times[0]<=30);
   if(i)assert.ok(q[i-1].times[1]<=r.times[0],m.id);
  }
 }
 assert.equal(count,172);
 const goa=playlist(goals(games,"496"));
 assert.deepEqual(["for","against"].map(d=>goa.filter(x=>x.side===d).length),[19,14]);
});
test("Actas · el segundo contiguo y la falta de ejecutor no equivalen a un saque nuevo",()=>{
 const ledger=JSON.parse(readFileSync(new URL("./fixtures/isl-corner-clock-2026-12-22.json",import.meta.url)));
 const close=[],unknown=[];
 const clock=r=>60*(r[3]+r[5])+r[4];
 assert.equal(Object.keys(ledger).length,62);
 assert.equal(Object.values(ledger).flat().length,596);
 for(const [id,events] of Object.entries(ledger)){
  assert.equal(new Set(events.map(r=>r[0])).size,events.length);
  for(const [i,a] of events.entries()){
   if(!a[6])unknown.push([id,a[0]]);
   for(const b of events.slice(i+1)){
    if(a[1]===b[1] && a[2]===b[2] && Math.abs(clock(a)-clock(b))<=1)close.push([id,a[0],b[0]]);
   }
  }
 }
 assert.deepEqual(close,[["194653",135,20]]);
 assert.equal(unknown.length,22);
 assert.equal(unknown.filter(([m])=>m==="194679").length,3);
 for(const [id,,n] of cornerChecks)assert.ok(unknown.some(([m,k])=>m===id&&n===k));
});
test('Córneres · controles de separación y de añadido con relojes comparables',()=>{
 const ledger=JSON.parse(readFileSync(new URL("./fixtures/isl-corner-clock-2026-12-22.json",import.meta.url)));
 const timed=Object.values(ledger).flat().filter(r=>r[5]>0);
 assert.deepEqual([timed.length,timed.filter(r=>!r[6]).length],[53,3]);
 const gaps=[];let count=0;
 for(const [id,events] of Object.entries(ledger)){
  const list=events.filter(r=>![45,90].includes(r[3])&&r[5]===0);
  count+=list.length;
  for(const [i,a] of list.entries())for(const b of list.slice(i+1)){
   if(a[1]===b[1]&&a[2]===b[2])gaps.push([Math.abs(60*(a[3]-b[3])+a[4]-b[4]),id,a[0],b[0]]);
  }
 }
 assert.equal(count,540);
 assert.deepEqual(gaps.sort((a,b)=>a[0]-b[0]).slice(0,2),[[1,'194653',135,20],[3,'194696',67,19]]);
});
test('Córneres sin lanzador · contraste de campos ausentes y orden del acta',()=>{
 const ledger=JSON.parse(readFileSync(new URL('./fixtures/isl-corner-clock-2026-12-22.json',import.meta.url)));
 // OID, coordenadas del jugador, coordenadas del balón, motivo, siguiente córner si el OID es consecutivo y del mismo equipo.
 const detail=JSON.parse(readFileSync(new URL('./fixtures/isl-corner-unnamed.json',import.meta.url)));
 const absent=Object.entries(ledger).flatMap(([m,rows])=>rows.filter(r=>!r[6]).map(r=>m+'/'+r[0]));
 assert.deepEqual(Object.keys(detail).sort(),absent.sort());
 const empty=absent.filter(id=>detail[id].slice(1,4).every(x=>x===0));
 assert.equal(empty.length,18);
 for(const id of ['194653/135','194679/102','194679/143','194679/151'])assert.ok(empty.includes(id));
 const pairs=absent.filter(id=>detail[id][4]).map(id=>{
  const [m,num]=id.split('/'),a=ledger[m].find(r=>r[0]===Number(num)),b=ledger[m].find(r=>r[0]===detail[id][4]);
  assert.deepEqual(a.slice(1,3),b.slice(1,3));assert.equal(a[5]+b[5],0);
  return [id,b[0],60*(b[3]-a[3])+b[4]-a[4]];
 });
 assert.deepEqual(pairs,[['194653/135',20,1],['194673/46',47,22]]);
});
test('La etiqueta CN incluye acciones del portero y no certifica un saque',()=>{
 const read=file=>JSON.parse(readFileSync(new URL('./fixtures/'+file,import.meta.url)));
 const tags=read('isl-corner-stepout-2026-12-22.json');
 const log=read('isl-corner-clock-2026-12-22.json');
 assert.deepEqual(Object.keys(tags),Object.keys(log));
 const all=Object.values(tags).flat();
 assert.equal(all.length,595);
 assert.equal(all.filter(r=>['GHPA','GSPA'].includes(r[4])).length,16);
 for(const list of Object.values(tags))assert.equal(list.length,new Set(list.map(r=>r[0])).size);
 assert.deepEqual(tags[194653].filter(r=>r[2]===0&&r[3]>=980&&r[3]<=1060),[[519,'a',0,1001,'C',71],[532,'a',0,1025,'C',71]]);
 assert.deepEqual(tags[194679].at(-1),[2272,'a',1,4254,'C',1]);
});
test('Contraste espacial de córneres · origen de acciones CN y actas por partido',()=>{
 const read=key=>JSON.parse(readFileSync(new URL('./fixtures/isl-corner-'+key+'-2026-12-22.json',import.meta.url)));
 const tags=read('stepout'),log=read('clock');
 const origin=id=>tags[id].filter(r=>[1,71].includes(r[5]));
 const ids=Object.keys(log);
 assert.equal(ids.flatMap(origin).length,563);
 assert.equal(ids.filter(i=>origin(i).length===log[i].length).length,42);
 assert.equal(ids.filter(i=>origin(i).length<log[i].length).length,20);
 assert.deepEqual(log[194679].find(r=>r[0]===117),[117,1499,2,70,55,0,1]);
 assert.deepEqual(origin(194679).map(r=>r[0]),[913,1286,2272]);
 assert.deepEqual(origin(194653).filter(r=>r[3]>=980&&r[3]<=1060).map(r=>r[5]),[71,71]);
});

test("ISL · 62 partidos, 13 balances y 172 goles hasta el 22 de diciembre",()=>{
 // https://www.indiansuperleague.com/standings · 2026/27, PJ, G, E, P, GF, GC.
 const standings={"Bengaluru FC":[9,6,3,0,16,8],"Mohun Bagan Super Giant":[11,6,2,3,16,13],"NorthEast United FC":[10,5,3,2,17,7],"Chennaiyin FC":[10,5,3,2,18,9],"FC Goa":[10,5,3,2,19,14],"Kerala Blasters FC":[9,3,5,1,11,8],"Sporting Club Delhi":[10,3,4,3,16,14],"Punjab FC":[9,3,4,2,9,10],"East Bengal FC":[8,3,2,3,19,13],"Churchill Brothers SC":[10,3,1,6,11,23],"Mumbai City FC":[10,1,3,6,7,16],"Odisha FC":[8,0,3,5,8,14],"Inter Kashi":[10,0,2,8,5,23]};
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const streams=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url))).matches.filter(x=>x.replay&&x.date<="2026-12-22");
 const totals=Object.fromEntries(Object.keys(standings).map(name=>[name,[0,0,0,0,0,0]]));
 const cuts=new Set();
 assert.equal(new Set(streams.map(x=>x.video)).size,62);
 assert.equal(streams.length,62);
 for(const item of streams){
  const c=ledger[item.id];
  const m=matches.find(x=>x.id===item.id)??{...item,home:{id:c.home,name:item.home},away:{id:c.away,name:item.away},score:c.score,shots:null};
  assert.deepEqual([m.date,m.home.name,m.away.name,broadcasts[m.id]],[item.date,item.home,item.away,item.video]);
  assert.ok(playlist(actions([m],m.home.id)).length>0);
  for(const [i,team] of [m.home,m.away].entries()){
   const gf=m.score[i],ga=m.score[1-i],row=totals[team.name];
   row[0]++;row[gf>ga?1:gf===ga?2:3]++;row[4]+=gf;row[5]+=ga;
   const clips=playlist(goals([m],team.id));
   assert.deepEqual(["for","against"].map(side=>clips.filter(r=>r.side===side).length),[gf,ga],item.id);
   for(const r of clips){
    const [a,b]=r.times;
    assert.ok(a>=0&&b>a&&b-a<=30);
    cuts.add(r.video+":"+a);
   }
  }
 }
 assert.equal(cuts.size,172);
 assert.deepEqual(totals,standings);
});
