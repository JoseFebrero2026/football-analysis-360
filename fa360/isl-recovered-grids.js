import {attackingThirdLaneActivity} from './isl-advanced-spatial-engine.js';

const sum=a=>a.reduce((x,y)=>x+y,0);
const natural=n=>Number.isSafeInteger(n)&&n>=0;
function check(ok){if(!ok)throw Error('ISL · Cuadrícula no conciliada')}
export function validateRecovered(doc){
 const count=({16942343964:7,17878461601:7,17878327480:2})[doc.artifact];
 check(doc.schema==='fa360.isl-recovered-v1'&&doc.competition==='IND_1_super-league'&&doc.season==='2026/27'&&
  Number.isSafeInteger(doc.artifact)&&count&&doc.matches.length===count&&new Set(doc.matches.map(m=>m.id)).size===count);
 for(const m of doc.matches){
  check(m.sides.length===2&&m.score.length===2&&m.score.every(natural)&&/^m_/.test(m.provider));
  for(const side of m.sides){
   check(side.field.length===192&&side.field.every(natural)&&sum(side.field)===side.actions);
   const rest=side.field.slice(),ids=new Set();
   for(const [id,name,n,cells] of side.players){
    check(/^p_/.test(id)&&!ids.has(id)&&name&&natural(n)&&n>0&&cells.length===new Set(cells.map(e=>e[0])).size);
    ids.add(id);
    for(const [i,v] of cells){check(natural(i)&&i<192&&natural(v)&&v>0);rest[i]-=v}
    check(sum(cells.map(e=>e[1]))===n);
   }
   check(rest.every(natural)&&natural(side.unattributed)&&side.unmatched.every(([id,n])=>!ids.has(id)&&natural(n)));
   check(sum(rest)===side.unattributed+sum(side.unmatched.map(r=>r[1])));
  }
 }
 return doc.matches;
}
export function agrees(f,m){
 return f.id===m.id&&f.provider===m.providerMatchId&&f.date===m.date&&f.score.every((n,i)=>n===m.score[i])&&
  [m.home,m.away].every((t,i)=>t.id===f.sides[i].club&&t.providerId===f.sides[i].provider);
}
// Keep the calendar key for saved URLs. Resolve the official ID independently.
export function spatialFixture(row,advanced){
 if(row.kind!=='played'||row.conflictReason)return null;
 return advanced?.matches.find(m=>m.date===row.date&&m.home.id===row.homeId&&m.away.id===row.awayId&&
  row.score?.every((v,i)=>v===m.score[i])&&
  [row.officialId,row.mapId,row.studyId].every(id=>!id||id===m.id))||null;
}
export function addRecovered(model,records,advanced){
 if(!advanced||!records)return;
 const h=model.heat;
 const players=new Map(model.players.map(p=>[p.key,p]));
 model.covered??=model.selection.matches.map(row=>({...row,grid:h.matchIds.includes(row.mapId||row.studyId)}));
 for(const row of model.covered){
  if(row.grid||row.mapId)continue;
  const m=spatialFixture(row,advanced);
  const f=m&&records.find(x=>agrees(x,m));
  if(!f||!model.shotsFor.matchIds.includes(m.id)||h.matchIds.includes(f.id))continue;
  const sides=f.sides.filter(t=>!model.teamId||t.club===model.teamId);
  if(!sides.length)continue;
  row.grid=true;row.recovered=true;row.unassigned=0;
  // Both teams contribute to a league map, but its denominator is fixtures.
  h.available=true;h.matchIds.push(f.id);
  model.sources.push({matchId:f.id,family:'heat',provider:'PitchAPI',sourceUrl:m.sourceUrl,
   path:m.supplementPath||'./data/verified/isl-recovered-grids-2026-12-25.json',
   reviewedOn:m.supplementPath?advanced.supplement:'2026-12-25'});
  for(const s of sides){
   row.unassigned+=s.actions-sum(s.players.map(p=>p[2]));
   h.actions+=s.actions;
   s.field.forEach((v,i)=>{h.field[i]+=v});
   for(const [id,name,n,cells] of s.players){
    const key=s.club+':'+id;
    let p=players.get(key);
    if(!p){
     p={id,key,name,teamName:s.club===row.homeId?row.home:row.away,teamId:s.club,
      providerTeamId:s.provider,actions:0,field:Array(192).fill(0),matchIds:[]};
     players.set(key,p);model.players.push(p);
    }
    check(p.providerTeamId===s.provider&&!p.matchIds.includes(f.id));
    for(const [i,v] of cells)p.field[i]+=v;
    p.actions+=n;p.matchIds.push(f.id);
   }
  }
 }
 model.coverage.heatCount=h.matchIds.length;
 model.coverage.heatMissingKeys=model.covered.filter(r=>!r.grid).map(r=>r.key);
 const lanes=attackingThirdLaneActivity(h);
 model.lanes=lanes?.total?{counts:lanes.counts.slice().reverse(),total:lanes.total}:null;
}
