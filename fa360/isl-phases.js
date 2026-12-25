import {cornerChecks} from './isl-intervals-dec22.js';

const integer=n=>Number.isInteger(n)&&n>=0;
function check(ok){if(!ok)throw Error('ISL · Registro de fases incompatible')}
export function validatePhases(doc){
 check(doc.schema==='fa360.isl-team-phases-v1'&&doc.competition==='IND_1_super-league'&&doc.season==='2026/27'&&
  doc.through==='2026-12-22'&&doc.matches.length===62&&doc.eventFields.join()==='no,club,player,name,half,minute,added,second,result,rawX,rawY');
 check(doc.cornerFields.join()==='no,club,player,name,minute,added,second');
 const ids=new Set();
 for(const f of doc.matches){
  check(/^\d+$/.test(f.id)&&!ids.has(f.id)&&f.sides.length===2&&f.sides[0].team!==f.sides[1].team&&
   f.fotmob.startsWith('https://www.fotmob.com/')&&f.espn.startsWith('https://www.espn.com/'));
  ids.add(f.id);
  const numbers=new Set();
  for(const [no,team,id,name,min,add,sec] of f.corners){
   check(integer(no)&&!numbers.has(no)&&f.sides.some(s=>s.team===team)&&
    (id===null&&name===null||/^\d+$/.test(id)&&typeof name==='string'&&name.trim())&&[min,add,sec].every(integer)&&sec<60);
   numbers.add(no);
  }
  for(const [no,team,id,name,half,min,add,sec,out,x,y] of f.events||[]){
   check(integer(no)&&!numbers.has(no)&&f.sides.some(s=>s.team===team)&&/^\d+$/.test(id)&&typeof name==='string'&&name.trim()&&
    [1,2].includes(half)&&[min,add,sec].every(integer)&&sec<60&&['Goal','Penalty','Saved','Miss','Block'].includes(out)&&
    (x===null&&y===null||Number.isFinite(x)&&Number.isFinite(y)));
   numbers.add(no);
  }
  for(const s of f.sides){
   check(/^\d+$/.test(s.team)&&[s.gf,s.attempts,s.completed,s.crosses,s.shots,s.target,s.corners,s.interceptions,s.penalties,
    s.scoredPenalties,s.tackles,s.clearances,s.saves].every(integer)&&s.target<=s.shots&&s.completed<=s.attempts&&
    s.scoredPenalties<=s.gf&&s.scoredPenalties<=s.penalties&&Number.isFinite(s.xg)&&s.xg>=0&&s.possession>=0&&s.possession<=100&&Array.isArray(s.differences));
   check(f.corners.filter(c=>c[1]===s.team).length===s.corners);
   if(!f.events)continue;
   const shots=f.events.filter(e=>e[1]===s.team);
   check(shots.length===s.shots&&shots.filter(e=>['Goal','Penalty','Saved'].includes(e[8])).length===s.target&&
    shots.filter(e=>['Goal','Penalty'].includes(e[8])).length+s.ownAwarded===s.gf&&shots.filter(e=>e[8]==='Penalty').length===s.scoredPenalties);
  }
 }
 return doc.matches;
}

function exclusions(id,side){
 return cornerChecks.filter(c=>c[0]===id&&c[3]===side.team&&['duplicate','award_only'].includes(c[7].status));
}
export function corners(id,side){
 const omitted=exclusions(id,side);
 return omitted.every(c=>c[7].expected===side.corners)?side.corners-omitted.length:null;
}
function clock(min,add,sec){
 return min+(add?'+'+add:'')+':'+String(sec).padStart(2,'0');
}
function islShot(f,[no,teamId,playerId,playerName,half,minute,added,second,out,x,y]){
 // Approximate projection from ISL's corner landmarks. Keep unlocated and reversed events list-only.
 const plot=x>=5&&x<=50&&y>=5&&y<=65;
 const goal=['Goal','Penalty'].includes(out);
 return {id:f.id+':isl-'+no,matchId:f.id,matchDate:f.date,sourceUrl:'https://www.indiansuperleague.com/matchcentre/'+f.id,
  teamId,playerId,playerName,half,minuteLabel:clock(minute,added,second),
  isl:true,goal,ownGoal:false,onTarget:goal||out==='Saved',outcome:goal?'Goal':out,
  x:plot?100*(100-x)/95:null,y:plot?100*(y-5)/60:null,xg:null,situation:out==='Penalty'?'Penalty':null};
}
export function attachPhases(m,ledger=[]){
 const groups=[m.shotsFor,m.shotsAgainst];
 for(const group of groups)group.matchIds=group.matchIds.slice();
 m.coverage.classifiedCount=m.coverage.shotCount;
 m.phaseGames=[];
 for(const row of m.covered){
  const f=ledger.find(g=>g.date===row.date&&g.sides[0].team===row.homeId&&g.sides[1].team===row.awayId);
  if(!f||row.conflictReason||!f.sides.every((s,i)=>s.gf===row.score[i]))continue;
  const sourceId=row.sourceUrl?.match(/indiansuperleague\.com\/matchcentre\/(\d+)/)?.[1];
  if([row.mapId,row.studyId,sourceId,row.fixtureId].some(id=>/^\d+$/.test(id)&&id!==f.id))continue;
  const sides=m.teamId===row.homeId?f.sides:f.sides.slice().reverse();
  row.phase=f;
  const taken=sides.map(side=>{
   const omit=exclusions(f.id,side);
   const events=f.corners.filter(c=>c[1]===side.team&&!omit.some(check=>check[2]===c[0]));
   check(events.length===corners(f.id,side));
   return events.map(([no,team,id,name,min,add,sec])=>({team,id,name,no,date:f.date,match:f.id,clock:clock(min,add,sec)}));
  });
  m.phaseGames.push({id:f.id,sides,taken});
  if(!f.events||row.spatial)continue;
  row.extra=true;
  row.sourceUrl='https://www.indiansuperleague.com/matchcentre/'+f.id;
  for(const e of f.events)groups[e[1]===m.teamId?0:1].events.push(islShot(f,e));
  groups.forEach((group,i)=>{
   group.matchIds.push(f.id);group.available=true;group.count=group.events.length;
   group.goals=group.events.filter(e=>e.goal&&!e.ownGoal).length;
   group.ownAwarded=(group.ownAwarded||0)+sides[i].ownAwarded;
   group.xg=group.xgPerShot=null;
  });
 }
 m.coverage.shotCount=m.shotsFor.matchIds.length;
 m.coverage.shotMissingKeys=m.covered.filter(r=>!r.spatial&&!r.extra).map(r=>r.key);
 return m;
}
export const setPiece=s=>['FromCorner','FreeKick','SetPiece','ThrowInSetPiece'].includes(s.situation);
export const fastBreak=s=>s.situation==='FastBreak';
export function comparison(m,phase){
 const games=m.phaseGames;
 const pair=(key,rows,read,percent=false)=>({key,n:rows.length,percent,values:[0,1].map(i=>rows.length?read(rows,i):null)});
 const stat=(key,read,rows=games,percent=false)=>pair(key,rows,(a,i)=>a.reduce((v,g)=>v+read(g.sides[i],g.sides[1-i],g.id),0)/a.length,percent);
 const noPen=games.filter(g=>g.sides.every(s=>!s.penalties));
 if(phase==='attack')return [
  stat('goals',s=>s.gf-s.scoredPenalties),stat('xg',s=>s.xg,noPen),stat('shots',s=>s.shots),
  stat('target',s=>s.target),stat('possession',s=>s.possession,games,true),
  pair('pass',games.filter(g=>g.sides.every(s=>s.attempts)),(a,i)=>100*a.reduce((v,g)=>v+g.sides[i].completed,0)/a.reduce((v,g)=>v+g.sides[i].attempts,0),true),
  stat('crosses',s=>s.crosses),stat('completed',s=>s.completed)];
 if(phase==='defence')return [
  stat('conceded',(_,s)=>s.gf-s.scoredPenalties),stat('xga',(_,s)=>s.xg,noPen),stat('faced',(_,s)=>s.shots),
  stat('on',(_,s)=>s.target),...['tackles','interceptions','clearances','saves'].map(k=>stat(k,s=>s[k]))];
 const samples=m.covered.filter(r=>r.spatial);
 const groups=[m.shotsFor,m.shotsAgainst].map(g=>g.events.filter(e=>!e.ownGoal&& (phase==='break'?fastBreak(e):setPiece(e))));
 const events=(key,fn)=>pair(key,samples,(a,i)=>fn(groups[i])/a.length);
 const metrics=[events('shots',r=>r.length),events('goals',r=>r.filter(s=>s.goal).length),events('xg',r=>r.reduce((v,s)=>v+s.xg,0))];
 if(phase==='set')metrics.unshift(stat('corners',(s,_,id)=>corners(id,s),games.filter(g=>g.sides.every(s=>corners(g.id,s)!=null))),
  events('after',r=>r.filter(e=>e.situation==='FromCorner').length));
 return metrics;
}

// Aggregate only identified players within the same team. The names in the
// corner log are official attributions, not video-confirmed contacts.
export function phasePlayers(m,phase,i){
 const rows=phase==='set'?m.phaseGames.flatMap(g=>g.taken[i]):
  (i?m.shotsAgainst:m.shotsFor).events.filter(fastBreak).map(e=>({
   team:e.teamId,id:e.playerId,name:e.playerName,match:e.matchId,date:e.matchDate,clock:e.minuteLabel,goal:e.goal
  }));
 const players=new Map();
 for(const row of rows){
  const key=row.team+'-'+row.id;
  if(!players.has(key))players.set(key,{name:row.name,team:row.team,events:[]});
  players.get(key).events.push(row);
 }
 return [...players.values()].sort((a,b)=>Number(!!b.name)-Number(!!a.name)||b.events.length-a.events.length);
}
