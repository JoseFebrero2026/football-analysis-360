import {validateOfficialGoals} from "./isl-current-goals-engine.js";
const int=(n,min=0,max=Infinity)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const text=v=>typeof v==="string"&&v.trim().length>0;
const unique=a=>new Set(a).size===a.length;
const metricKeys=["possession","shots","onTarget","corners","passes","accuratePasses"];
const source=s=>s&&text(s.label)&&/^https:\/\//.test(s.url||"")&&["official","secondary"].includes(s.kind);
const numbers=a=>Array.isArray(a)&&a.every(n=>int(n,1,99));
function checkStats(s){
 if(!source(s?.source)||s.source.kind!=="secondary"||!s.values||!metricKeys.every(k=>Array.isArray(s.values[k])&&s.values[k].length===2&&s.values[k].every(v=>v===null||(Number.isFinite(v)&&v>=0&&(k==="possession"?v<=100:int(v))))))throw Error("Estadística no válida.");
 const v=s.values;
 for(let j=0;j<2;j++){if(v.shots[j]!==null&&v.onTarget[j]!==null&&v.onTarget[j]>v.shots[j]||v.passes[j]!==null&&v.accuratePasses[j]!==null&&v.accuratePasses[j]>v.passes[j])throw Error("Estadística incompatible.")}
 if(v.possession.every(x=>x!==null)&&Math.abs(v.possession[0]+v.possession[1]-100)>1)throw Error("Posesión incompatible.");
}
export function studyLineups(data,goals){
 const s=validateOfficialGoals(goals);
 if(data?.schema!=="fa360.isl-lineup-evidence-v1"||data.competition!==s.competition||data.season!==s.season||data.checkedOn!==s.checkedOn||!text(data.team)||!data.people||!Array.isArray(data.matches)||!data.matches.length||!Array.isArray(data.notes)||!data.notes.every(text))throw Error("Ámbito de evidencia no válido.");
 const selected=s.matches.filter(m=>[m.home,m.away].includes(data.team));
 if(data.matches.length!==selected.length||!unique(data.matches.map(m=>m.id)))throw Error("Muestra no conciliada.");
 const player=n=>int(n,1,99)&&text(data.people[n]);
 const rows=data.matches.map(m=>{
  const g=selected.find(x=>x.id===m.id);if(!g||!source(m.xiSource)||!numbers(m.xi)||m.xi.length!==11||!unique(m.xi)||!m.xi.every(player)||!Array.isArray(m.forms)||!m.forms.length)throw Error("Once no válido.");
  for(const f of m.forms){
   if(!source(f.source)||!["lineup","squad"].includes(f.kind)||!/^\d(?:-\d){1,4}$/.test(f.system)||f.system.split("-").reduce((n,x)=>n+Number(x),0)!==10)throw Error("Sistema no válido.");
   if(f.rows!==null){
    const sizes=[1,...f.system.split("-").map(Number)],flat=f.rows.flat();
    if(!Array.isArray(f.rows)||f.rows.length!==sizes.length||!f.rows.every((r,i)=>numbers(r)&&r.length===sizes[i])||!unique(flat)||flat.some(n=>!m.xi.includes(n)))throw Error("Líneas incompatibles con XI.");
   }
  }
  const systems=[...new Set(m.forms.map(f=>f.system))];
  const votes=new Map();
  for(const f of m.forms){
   // El consenso se calcula entre publicaciones, nunca por cantidad de filas.
   // Un empate se marca como incierto y se muestra la fuente oficial como referencia.
   const v=votes.get(f.system)||{count:0,official:0};
   v.count++;if(f.source.kind==="official")v.official++;
   votes.set(f.system,v);
  }
  const ranked=[...votes].sort((a,b)=>b[1].count-a[1].count||b[1].official-a[1].official||a[0].localeCompare(b[0]));
  const lead=ranked[0],runner=ranked[1];
  const consensus=lead&&(!runner||lead[1].count>runner[1].count)?lead[0]:null;
  const preferred=consensus||ranked.find(([system,score])=>score.official)?.[0]||null;
  const lineup=preferred?m.forms.find(f=>f.system===preferred&&f.rows!==null&&f.kind==="lineup"):null;
  if(m.changes===null){if(m.changesSource!==null)throw Error("Fuente de cambios incompatible.")}
  else{
   if(!source(m.changesSource)||m.changesSource.kind!=="official"||m.changesSource.url!==g.source||!Array.isArray(m.changes)||m.changes.length>5)throw Error("Cambios no válidos.");
   const active=new Set(m.xi),used=new Set(m.xi);let prev=0;
   for(const c of m.changes){
    if(!int(c.minute,1,90)||!int(c.added,0,30)||c.added>0&&![45,90].includes(c.minute)||c.minute*100+c.added<prev||!player(c.out)||!player(c.into)||!active.has(c.out)||used.has(c.into))throw Error("Cambio incompatible con alineación.");
    active.delete(c.out);active.add(c.into);used.add(c.into);prev=c.minute*100+c.added;
   }
  }
  if(m.stats!==null)checkStats(m.stats);
  if(!Array.isArray(m.otherStats))throw Error("Fuentes alternativas no válidas.");
  m.otherStats.forEach(checkStats);
  const side=g.home===data.team?"home":"away";
  const changes=m.changes?.map(c=>{
   const t=c.minute*100+c.added,same=g.goals.some(x=>x.minute*100+x.added===t);
   const before=g.goals.filter(x=>x.minute*100+x.added<t);
   return {...c,score:same?null:[before.filter(x=>x.side===side).length,before.filter(x=>x.side!==side).length]};
  })??null;
  return {...m,match:g,systems,systemVotes:Object.fromEntries([...votes].map(([k,v])=>[k,v.count])),consensusSystem:consensus,preferredSystem:preferred,disputed:systems.length>1,lines:lineup?.rows??null,linesSource:lineup?.source??null,changes};
 }).sort((a,b)=>a.match.date.localeCompare(b.match.date));
 const frequency=Object.entries(data.people).map(([number,name])=>({number:Number(number),name,listed:rows.filter(r=>r.xi.includes(Number(number))).length})).filter(x=>x.listed).sort((a,b)=>b.listed-a.listed||a.number-b.number);
 const observed=rows.filter(r=>r.changes!==null),changes=observed.flatMap(r=>r.changes);
 return {team:data.team,cut:data.checkedOn,rows,frequency,observedChanges:observed.length,totalChanges:changes.length,lateChanges:changes.filter(c=>c.minute>=76).length,statMatches:rows.filter(r=>r.stats!==null).length,disagreements:rows.filter(r=>r.systems.length>1).length};
}
