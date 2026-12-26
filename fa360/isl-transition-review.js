// ISL timestamps are match clocks. They are never offsets into a broadcast.
export const isShot=type=>['On Target','Off Target','Blocked Shot'].includes(type);
export const stepUrl=ref=>'https://www.stepout.ai/tournament/Indian%20Super%20League%202026_27/2027/matches/'+ref;
const natural=n=>Number.isInteger(n)&&n>=0;
function check(v){if(!v)throw Error('ISL · Revisión incompatible')}
export function validateReview(doc){
 check(doc.schema==='fa360.isl-review-v1'&&doc.competition==='IND_1_super-league'&&doc.season==='2026/27'&&doc.through==='2026-12-22'&&doc.matches.length===62);
 const ids=new Set(),refs=new Set(),streams=new Set();
 for(const m of doc.matches){
  check(/^\d+$/.test(m.id)&&!ids.has(m.id)&&/^\d+$/.test(m.ref)&&!refs.has(m.ref)&&m.clubs.length===2&&
   m.clubs[0]!==m.clubs[1]&&m.score.length===2&&m.score.every(natural));
  ids.add(m.id);refs.add(m.ref);
  if(m.replay){
   const [id,home,away]=m.replay;
   check((id===m.id||/^IND_1_super-league_[a-f0-9]{20}$/.test(id))&&!streams.has(id)&&home&&away&&home!==away);
   streams.add(id);
  }
  if(m.zones){
   check(m.zones.length===2);
   for(const g of m.zones){
    for(const a of [g.passes,g.defence])check(a.length===80&&a.every(natural));
    if(g.nodes)check(g.nodes.length===11&&new Set(g.nodes.map(n=>n[0])).size===11&&
     g.nodes.every(([no,x,y,name])=>[no,x,y].every(natural)&&x<=1000&&y<=700&&name)&&
     g.weights.length===55&&g.weights.every(w=>natural(w)&&w<=40));
   }
  }
  const seen=new Set();
  for(const action of m.shots)check(isShot(action[8]));
  for(const [no,t,p,name,sec,add,x,y] of [...m.crosses,...m.shots]){
   check(natural(no)&&!seen.has(no)&&m.clubs.includes(t)&&p&&name&&natural(sec)&&natural(add)&&[x,y].every(n=>n===null||Number.isFinite(n)));
   seen.add(no);
  }
  seen.clear();
  for(const {team,end,previous,source,next,yellow} of m.reviews){
   check(m.clubs.includes(team)&&!seen.has(end[0])&&m.clubs.includes(end[1])&&natural(end[3])&&
    (end[2]==='Foul'?team!==end[1]:team===end[1]));
   for(const e of [previous,end].filter(Boolean))check(e.length===7&&e.slice(5).every(v=>v===null||Number.isFinite(v)));
   if(source)check(/^https:\/\/(khelnow\.com|www\.mykhel\.com)\/football\//.test(source));
   else check(previous&&previous[3]<end[3]&&end[3]-previous[3]<=15);
   if(previous)check(m.clubs.includes(previous[1])&&previous[1]!==team&&natural(previous[3]));
   if(next)check(next.length===6&&m.clubs.includes(next[1])&&natural(next[3])&&next[3]>=end[3]&&natural(next[5]));
   if(yellow!=null)check(end[2]==='Foul'&&natural(yellow)&&yellow>=end[3]&&yellow-end[3]<=70);
   seen.add(end[0]);
  }
 }
 return doc.matches;
}
// Approximate ISL coordinates. Do not project ambiguous shot/cross positions.
function fieldPoint(x,y,full=false){
 return x>=5&&x<=(full?100:50)&&y>=5&&y<=65?[(100-x)*1050/95,(65-y)*680/60]:null;
}
export function reviewPoints(r,teamId){
 return [r.previous,r.end].filter(Boolean).map(e=>{
  const point=fieldPoint(e[5],e[6],e[2]==='Foul');
  return !point||e[1]===teamId?point:[1050-point[0],680-point[1]];
 });
}
export function replayLink(r,local=false){
 if(!r.replay)return null;
 const q=new URLSearchParams({scope:r.replay[0],team:r.replay[1],view:'full'});
 if(local)q.set('source','local');
 return './partidos-isl.html?'+q;
}
// Manually reconciled shot IDs. Only the shot has a provider phase tag.
// No inference about a possession link to the preceding action in the ISL log.
const shotPairs=new Map([
 ['194650-74',['182722','p_1WXxsL','s_4Df8fL','FastBreak']],
 ['194653-124',['182722','p_1WXxsL','s_0qupaH','FastBreak']],
 ['194693-56',['34007','p_46n8dn','s_13rh5x','FastBreak']],
 ['194638-120',['154633','p_1ui4MG','s_1lkAfz','RegularPlay']],
 ['194652-43',['52532','p_0fg6es','s_0kQfpJ','RegularPlay']]
]);
export function linkedShot(key,r,f,shots){
 const ids=shotPairs.get(key);
 if(!ids||key!==f.id+'-'+r.end[0])return null;
 const [player,provider,event,phase]=ids;
 const logged=f.shots.find(e=>e[0]===r.end[0]&&e[1]===r.team&&e[2]===player&&e[4]===r.end[3]&&!e[5]&&e[8]===r.end[2]);
 if(!logged)return null;
 const candidates=shots.filter(s=>s.officialMatchId===f.id&&s.matchDate===f.date&&s.teamId===r.team&&
  s.playerId===provider&&s.minute===1+Math.floor(r.end[3]/60)&&!s.addedMinutes&&s.outcome===(r.end[2]==='On Target'?'AttemptSaved':'Miss'));
 return candidates.length===1&&candidates[0].sourceEventId===event&&candidates[0].situation===phase?candidates[0]:null;
}
export function linkedBreak(...args){
 const s=linkedShot(...args);
 return s?.situation==='FastBreak'?s:null;
}
export function reviewModel(m,records=[]){
 const games=[],zones=[],reviews=[],crosses=[],shots=[],replays=new Map();
 for(const row of m.covered){
  const f=records.find(g=>g.id===row.phase?.id);
  if(!f||row.conflictReason||f.date!==row.date||f.clubs[0]!==row.homeId||f.clubs[1]!==row.awayId||!row.score.every((s,i)=>s===f.score[i]))continue;
  const side=f.clubs.indexOf(m.teamId);
  if(side<0)continue;
  games.push(f.id);
  const info={match:f.id,date:f.date,opponent:side?row.home:row.away,url:'https://www.indiansuperleague.com/matchcentre/'+f.id};
  const replay=f.replay&&[f.replay[0],f.replay[side+1]];
  if(replay)replays.set(f.id,replay);
  for(const r of f.reviews){
   const key=f.id+'-'+r.end[0],attack=r.team===m.teamId;
   const matched=linkedShot(key,r,f,(attack?m.shotsFor:m.shotsAgainst)?.events||[]);
   reviews.push({...info,...r,replay,attack,key,classified:matched?.situation==='FastBreak'?matched:null,
    regular:matched?.situation==='RegularPlay'?matched:null,nextClub:r.next&&f.replay?.[1+f.clubs.indexOf(r.next[1])]});
  }
  for(const [no,t,p,name,sec,add,x,y,type] of [...f.crosses,...f.shots]){
   const dest=type?shots:crosses;
   dest.push({...info,key:f.id+'-'+no,no,attack:t===m.teamId,p,name,sec,add,type:type||'Cross',point:fieldPoint(x,y)});
  }
  const z=f.zones?.[side];if(!z)continue;
  // Both axes turn 180 degrees for the away team. StepOut uses top-left origin.
  const rotate=a=>side?a.slice().reverse():a.slice();
  const nodes=(z.nodes||[]).map(([number,x,y,name])=>({number,name,x:1.05*(side?1000-x:x),y:680*(side?700-y:y)/700}));
  const links=[];let k=0;
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
   const weight=z.weights[k++];if(weight)links.push({i,j,weight});
  }
  row.step=stepUrl(f.ref);
  zones.push({...info,url:row.step,passes:rotate(z.passes),defence:rotate(z.defence),nodes,links});
 }
 return {games,zones,networks:zones.filter(z=>z.nodes.length),reviews,crosses,shots,replays};
}
export function zoneSum(zones,mode){
 return Array.from({length:80},(_,i)=>zones.reduce((sum,z)=>sum+z[mode][i],0));
}

// Displace labels only. Edges and anchor dots stay at the provider coordinates.
export function shirtLabels(nodes){
 const labels=[];
 for(const n of nodes){
  let point=null;
  for(let r=0;r<=350&&!point;r+=5){
   for(let a=0;a<24;a++){
    const x=n.x+r*Math.cos(a*Math.PI/12),y=n.y+r*Math.sin(a*Math.PI/12);
    if(x<34||x>1016||y<34||y>646)continue;
    if(labels.every(l=>Math.hypot(x-l.x,y-l.y)>=68)){
     point={x,y};break;
    }
   }
  }
  labels.push(point||{x:n.x,y:n.y});
 }
 return labels;
}
