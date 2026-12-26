// FA360 · ISL 2026/27 · comparison from the phase ledger and verified official goal events.
// Neither missing samples nor penalties are imputed. Each metric exposes its own denominator.
import {validateOfficialGoals} from './isl-current-goals-engine.js';
import {validatePhases,corners} from './isl-phases.js';
export const clubs=Object.freeze({
 '656':'Bengaluru FC','505':'Chennaiyin FC','1101':'Churchill Brothers SC','1102':'East Bengal FC',
 '496':'FC Goa','2354':'Inter Kashi','498':'Kerala Blasters FC','1874':'Mohun Bagan Super Giant','506':'Mumbai City FC',
 '504':'NorthEast United FC','1499':'Odisha FC','1252':'Punjab FC','3234':'Sporting Club Delhi'
});
const entry=(value,n)=>({value:n?value:null,n});
const sum=(rows,read)=>rows.reduce((s,r)=>s+read(r),0);
const mean=(rows,read)=>entry(rows.length?sum(rows,read)/rows.length:null,rows.length);
const weighted=(rows,num,den)=> {
 const d=sum(rows,den);return entry(d?100*sum(rows,num)/d:null,d?rows.length:0);
};
// Keep scoreline goals intact. A missing match report cannot establish zero own goals.
function finishingGoals(m,i,report){
 const sides=['home','away'];
 if(!report||report.date!==m.date||sides.some((side,j)=>
  report[side]!==clubs[m.sides[j].team]||report[side+'Goals']!==m.sides[j].gf))return null;
 const goals=m.sides[i].gf-m.sides[i].scoredPenalties-report.goals.filter(g=>g.side===sides[i]&&g.ownGoal).length;
 return goals>=0?goals:null;
}
export function leagueRows(doc,{rival='',venue='',range='all',goalEvents=null,matchId=''}={}){
 const reports=new Map(goalEvents?validateOfficialGoals(goalEvents).matches.map(m=>[m.id,m]):[]);
 const matches=validatePhases(doc).slice().sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 if(matches.some(m=>m.sides.some(s=>!Object.hasOwn(clubs,s.team))))throw Error('Club ID not in ISL 2026/27');
 if(rival&&!Object.hasOwn(clubs,rival)||!['','home','away'].includes(venue)||!['all','5','3','1'].includes(range))throw Error('Invalid scope');
 return Object.entries(clubs).map(([id,name])=>{
  let rows=matches.flatMap(m=>{
   if(matchId&&matchId!==m.id)return [];
   const i=m.sides.findIndex(s=>s.team===id);
   if(i<0||(venue&&i!==(venue==='home'?0:1))||(rival&&m.sides[1-i].team!==rival))return [];
   return [{id:m.id,date:m.date,s:m.sides[i],opp:m.sides[1-i],finish:finishingGoals(m,i,reports.get(m.id))}];
  });
  if(range!=='all')rows=rows.slice(-Number(range));
  // The phase ledger has whole-match xG only. Restrict BOTH axes to penalty-free matches.
  const verified=rows.filter(r=>r.finish!==null);
  const noPen=verified.filter(r=>!r.s.penalties&&!r.opp.penalties);
  const noPenOwn=verified.filter(r=>!r.s.penalties);
  const passRows=rows.filter(r=>r.s.attempts>0);
  const cornerRows=rows.filter(r=>corners(r.id,r.s)!==null&&corners(r.id,r.opp)!==null);
  const metrics={
   attempts:mean(rows,r=>r.s.attempts),completed:mean(rows,r=>r.s.completed),
   passPct:weighted(passRows,r=>r.s.completed,r=>r.s.attempts),possession:mean(rows,r=>r.s.possession),
   shots:mean(rows,r=>r.s.shots),target:mean(rows,r=>r.s.target),goals:mean(verified,r=>r.finish),
   goalsMatched:mean(noPen,r=>r.finish),xg:mean(noPen,r=>r.s.xg),
   targetMatched:mean(noPenOwn,r=>r.s.target),goalsTargetMatched:mean(noPenOwn,r=>r.finish),
   against:mean(rows,r=>r.opp.gf-r.opp.scoredPenalties),faced:mean(rows,r=>r.opp.shots),
   tackles:mean(rows,r=>r.s.tackles),interceptions:mean(rows,r=>r.s.interceptions),
   clearances:mean(rows,r=>r.s.clearances),saves:mean(rows,r=>r.s.saves),
   corners:mean(cornerRows,r=>corners(r.id,r.s)),cornersAgainst:mean(cornerRows,r=>corners(r.id,r.opp)),
   crosses:mean(rows,r=>r.s.crosses),crossesAgainst:mean(rows,r=>r.opp.crosses)
  };
  return {id,name,n:rows.length,matchIds:rows.map(r=>r.id),metrics};
 });
}
export function median(values){const v=values.filter(Number.isFinite).sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:null}
export function ranking(rows,key,low=false){return rows.filter(r=>r.metrics[key]?.n>0&&Number.isFinite(r.metrics[key].value)).slice().sort((a,b)=>(low?1:-1)*(a.metrics[key].value-b.metrics[key].value)||a.name.localeCompare(b.name))}
export function scatterRows(rows,x,y){return rows.filter(r=>r.metrics[x]?.n>0&&r.metrics[x].n===r.metrics[y]?.n&&Number.isFinite(r.metrics[x].value)&&Number.isFinite(r.metrics[y].value))}
