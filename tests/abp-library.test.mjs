import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {cornerCoverage,actions,playlist,windows,broadcasts,cut,goalLabel,recordingCuts} from "../fa360/abp-library.js";
const matches=JSON.parse(readFileSync(new URL("../data/verified/isl-advanced-spatial-2026-12-16.json",import.meta.url))).matches;
test("ABP · tiempos independientes del minuto y sin duplicar registros",()=>{
 const teams=new Set(matches.flatMap(m=>[m.home.id,m.away.id]));
 const rows=[...teams].flatMap(t=>actions(matches,t,"","for"));
 assert.equal(rows.filter(r=>r.minute!=null).length,371);
 assert.equal(playlist(rows).length,448);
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
 for(const [id,n] of [["194642",7],["194643",2],["194649",10]]){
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
 for(const [m,a,b] of [[recent,6,2],...[[194639,4,4],[194641,5,3],[194647,4,6],[194658,7,11],[194673,2,8],[194679,3,2]].map(([id,f,c])=>[matches.find(x=>x.id===String(id)),f,c])]){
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
 assert.equal(all.length,18);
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

test("ISL · cada una de las 57 retransmisiones hasta el 17/12 tiene cortes para ambos clubes",()=>{
 const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-streams.json",import.meta.url)));
 const clubs=new Map(matches.flatMap(m=>[m.home,m.away]).map(t=>[t.name,t]));
 const games=catalog.matches.filter(m=>m.replay&&m.date<="2026-12-17");
 assert.equal(games.length,57);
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
 for(const [id,home,away] of [["194637",4,5],["194644",6,6],["194661",6,6],["194674",11,2]]){
  const m=matches.find(x=>x.id===id);
  for(const [club,total] of [[m.home,home],[m.away,away]]){
   const clips=playlist(actions([m],club.id,"FromCorner","for"));
   assert.equal(clips.length,total,id+" "+club.name);
   assert.deepEqual(clips.map(c=>c.key),playlist(actions([m],club===m.home?m.away.id:m.home.id,"FromCorner","against")).map(c=>c.key));
  }
 }
});

test("ISL · siete partidos, intervalos separados para los saques sucesivos",()=>{
 for(const [id,h,a] of [["194638",4,8],["194650",7,6],["194652",1,9],["194654",7,6],["194662",8,3],["194667",6,5],["194670",6,4]]){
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


test("17/12 · recuento final de los dos partidos sin inventar minutos ni remates",()=>{
 const ledger=JSON.parse(readFileSync(new URL("../fa360/abp-view.js",import.meta.url),"utf8").split("const cornerBook=")[1].split(";")[0]);
 const inputs=[["IND_1_super-league_bcec4f584b4bb143bdd8","506","1874",[2,2],[8,10],8],["IND_1_super-league_ff1a7d04921efd0f2628","656","1102",[3,3],[10,4],3]];
 const games=inputs.map(([id,h,a,score,totals,n])=>{
  const entry=ledger[id];assert.equal(entry.date,"2026-12-17");assert.equal(entry.home,h);assert.equal(entry.away,a);assert.deepEqual(entry.score,score);assert.deepEqual(entry.totals,totals);assert.equal(entry.h,undefined);assert.equal(entry.a,undefined);
  const m={id,date:entry.date,home:{id:h},away:{id:a},score,shots:null};assert.equal(playlist(actions([m],h,"FromCorner")).length,n);return m;
 });
 const report=cornerCoverage(games,games.flatMap(m=>playlist(actions([m],m.home.id))),m=>ledger[m.id]);
 assert.deepEqual([report.known,report.total,report.linked,report.missing],[2,32,11,21]);
});
test("Cobertura · duplicados exactos, exceso e intervalo inválido no ocultan pendientes",()=>{
 const m=matches[0];const clip=(team,start,end)=>({match:m,teamId:team.id,video:"video",times:[start,end],situation:"FromCorner"});
 const a=clip(m.home,100,120),b=clip(m.home,200,220),bad=clip(m.away,300,331);
 const report=cornerCoverage([m],[a,{...a},b,bad],()=>({totals:[1,2]}));
 assert.deepEqual([report.total,report.linked,report.missing,report.unmatched,report.duplicates,report.invalid],[3,1,2,1,1,1]);
 assert.equal(report.fixtures[0].unmatched,1);
});
test("Reproducción · agrupa por partido y mantiene el orden de cada retransmisión",()=>{
 const m={id:"a",date:"2026-12-17"},n={id:"b",date:m.date};
 const clip=(match,start)=>({match,video:"video",times:[start,start+10]});
 assert.deepEqual(playlist([clip(n,20),clip(m,40),clip(m,10),clip(n,5)]).map(r=>[r.match.id,r.times[0]]),[["a",10],["a",40],["b",5],["b",20]]);
});
