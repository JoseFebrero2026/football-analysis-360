// Run from the project root. Keep the ledger separate from counts and team averages.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {actions,broadcasts,windows} from '../fa360/abp-library.js';
import {logContext} from '../fa360/isl-review-log.js';
import {shotCode} from '../fa360/isl-shot-filter.js';
import {validateReview,isShot} from '../fa360/isl-transition-review.js';

const read=name=>JSON.parse(readFileSync(new URL('../data/verified/isl-'+name+'.json',import.meta.url)));
export const target=new URL('../data/verified/isl-review-index-2026-12-26.json',import.meta.url);
// Manually checked adjacent shots only. ISL match/event, player, provider player, shot.
// Barla/Mayakkannan, double Vallejo, Jordan outcome mismatch and two missing minutes excluded.
const links=new Map([
 ['194638-6',['25877','p_2NMfBV','s_1XliJS']],
 ['194638-22',['192667','p_40Imoc','s_3vASCZ']],
 ['194640-51',['142948','p_1rGWpd','s_0BghsF']],
 ['194642-108',['38960','p_1bvny1','s_2X8Yk3']],
 ['194643-83',['143792','p_0C1WJB','s_1UYGF1']],
 ['194645-59',['36860','p_0L4bH7','s_41a1I5']],
 ['194648-25',['176253','p_1TGFZt','s_01JfMZ']],
 ['194653-93',['229021','p_2itAub','s_3qa3r8']],
 ['194655-104',['233516','p_0OKnME','s_2zWRuP']],
 ['194656-65',['233500','p_19elqT','s_2BysfN']],
 ['194657-97',['188027','p_4M89em','s_3UlBqf']],
 ['194660-52',['163109','p_2g8Vzc','s_4JSpvS']],
 ['194660-106',['162191','p_2UopLv','s_0k6vtc']],
 ['194665-108',['154633','p_1ui4MG','s_2ori8i']],
 ['194670-76',['186743','p_1CrCh1','s_0zjsMx']],
 ['194672-7',['163619','p_0xkZJz','s_0t3Uk5']],
 ['194672-9',['53148','p_27SB54','s_2rzIa2']],
 ['194672-106',['154633','p_1ui4MG','s_0cUZCL']],
 ['194673-127',['54450','p_2W1LqL','s_1mKiKZ']],
 ['194676-20',['23029','p_0hXbG2','s_4ahcPD']],
 ['194676-102',['162831','p_4FdPun','s_0rGfiJ']],
 ['194676-51',['23029','p_0hXbG2','s_0Vkc4O']],
 ['194676-113',['178933','p_0KFdxp','s_2Uhpd2']],
 ['194676-116',['36315','p_4UKvsw','s_3xAac2']],
 ['194678-17',['31500','p_1N1cn6','s_3xpNTy']],
 ['194679-51',['186153','p_2exh3X','s_3rF0Fc']],
 ['194682-38',['154801','p_3jP3nb','s_43W4yx']],
 ['194687-12',['182722','p_1WXxsL','s_20RCDv']],
 ['194687-72',['182722','p_1WXxsL','s_4CVPt9']],
 ['194688-119',['232641','p_1dbm6B','s_0ZNY4z']],
 ['194689-25',['16507','p_3pgGme','s_3iU8L4']],
 ['194689-118',['63446','p_4QJw3z','s_0rzqWC']],
 ['194689-120',['32021','p_1uNtYe','s_2NUTvH']],
 ['194694-6',['63446','p_4QJw3z','s_3CeyKB']],
 ['194694-42',['16507','p_3pgGme','s_2IZjpq']],
]);
function adjacent(f,m,e){
 if(!e||!isShot(e[2]))return;
 const link=links.get(f.id+'-'+e[0]);
 if(!link)return {status:'unresolved'};
 const [player,provider,id]=link;
 assert(f.shots.some(([no,club,p,,sec,add,,,kind])=>no===e[0]&&club===e[1]&&p===player&&sec===e[3]&&!add&&kind===e[2]));
 const candidates=m.shots.filter(s=>s.teamId===e[1]&&s.playerId===provider&&!s.addedMinutes&&
  s.minute===1+Math.floor(e[3]/60)&&shotCode({...s,matchId:m.id})===(e[2]==='On Target'?'S':'B'));
 assert.equal(candidates.length,1,f.id+'-'+e[0]);
 const [s]=candidates;
 assert.equal(s.id,id);
 return {id,phase:s.situation};
}

function corner(f,all,e){
 const [no,club,,sec]=e;
 const deliveries=all.filter(x=>x[1]===club);
 const minute=Math.floor(sec/60);
 const same=deliveries.filter(x=>x[4]===minute&&!x[5]);
 assert(same.some(x=>x[0]===no&&x[6]===sec%60));
 const match={id:f.replay[0],home:{id:f.clubs[0]},away:{id:f.clubs[1]},date:f.date,shots:[]};
 const clips=actions([match],club,'FromCorner','for').sort((a,b)=>a.times[0]-b.times[0]);
 const exact=clips.filter(c=>c.eventNo===no&&String(c.officialId)===f.id);
 if(exact.length===1)return ['event',exact[0]];
 const byMinute=clips.filter(c=>!c.eventNo&&c.description.startsWith((minute+1)+'′'));
 if(same.length===1&&byMinute.length===1)return ['minute',byMinute[0]];
 if(f.id==='194647'&&no===40&&same.length===2&&same[1][0]===no&&byMinute.length===2&&
    byMinute.every((x,i)=>x.description.includes((i+1)+'.º')&&x.times[0]===[3034,3055][i]))
  return ['ordinal',byMinute[1]];
 if(f.id==='194658'&&no===3&&deliveries[0][0]===no&&clips[0].description.startsWith('Primer córner'))
  return ['ordinal',clips[0]];
 // Mumbai's last three corners. Intervals differ by 40/26 s in the log and 44/25 s on the broadcast.
 if(f.id==='194689'&&no===139&&deliveries.length===8&&clips.length===8&&
   deliveries.slice(-3).map(x=>x[0]).join()==='135,137,139'&&clips.slice(-3).map(x=>x.times[0]).join()==='7149,7193,7218')
  return ['sequence',clips.at(-1)];
 // 194664: the archive labels Punjab's delivery 22′. The ISL clock reads 20:59.
 return [];
}
// A jump to an earlier restart is only for orienting the analyst. Never
// extrapolate a video timestamp from the difference between match clocks.
function earlierCorner(f,records,previous,video){
 if(broadcasts[f.replay[0]]!==video)return;
 const choices=[];
 for(const [no,team,,,minute,extra,sec] of records.corners){
  if(extra||![minute,sec].every(Number.isInteger)||sec<0||sec>=60)continue;
  const stamp=60*minute+sec;
  if(stamp>=previous[3]||stamp>=5400||(stamp<2700)!==(previous[3]<2700))continue;
  const [method,clip]=corner(f,records.corners,[no,team,'Corner',stamp]);
  if(!clip||method==='sequence'||clip.video!==video||!clip.times)continue;
  const [start,stop]=clip.times;
  if(!Number.isInteger(start)||!Number.isInteger(stop)||start<0||stop<=start||stop-start>30)continue;
  choices.push({no,team,clock:stamp,start,method});
 }
 return choices.sort((a,b)=>b.clock-a.clock)[0];
}
export function build(){
 const matches=validateReview(read('transition-review-2026-12-22'));
 const phases=read('team-phases-2026-12-22').matches,streams=read('streams').matches;
 const spatial=['advanced-spatial-2026-12-16','spatial-17878461601','spatial-17878327480'].flatMap(k=>read(k).matches);
 const rows=[];
 for(const f of matches){
  const [stream,home,away]=f.replay;
  const m=spatial.find(x=>x.id===f.id||x.id===stream);
  assert(m&&m.date===f.date&&m.home.id===f.clubs[0]&&m.away.id===f.clubs[1]);
  const records=phases.find(x=>x.id===f.id&&x.date===f.date);
  const film=streams.find(x=>x.id===stream&&x.date===f.date&&x.home===home&&x.away===away);
  assert(film?.replay&&records);
  for(const r of f.reviews){
   const {previous:p,end:e,next:n}=r;
   if(r.source||isShot(e[2]))continue;
   assert(['Foul','Cross'].includes(e[2]));
   const before=adjacent(f,m,p),after=e[2]==='Cross'?adjacent(f,m,n):undefined;
   let cue;
   if(p[2]==='Corner'){
    const [method,c]=corner(f,records.corners,p);
    if(c)cue={method,id:c.id,times:c.times};
   }else if(before?.id&&windows[stream]?.[before.id]){
    cue={method:'shot',id:before.id,times:windows[stream][before.id]};
   }
   const earlier=logContext[f.id+'-'+e[0]]?.restart;
   if(!cue&&earlier?.[2]==='Corner'){
    const [method,c]=corner(f,records.corners,earlier);
    if(method==='event')cue={method,id:c.id,times:c.times,reference:earlier[0]};
   }
   if(cue){
    assert.equal(broadcasts[stream],film.video);
    const [a,b]=cue.times;
    assert(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&b>a&&b-a<=30);
    cue.edition=film.video;
   }
   const key=f.id+'-'+e[0];
   assert(/^[A-Za-z0-9_-]{11}$/.test(film.video));
   const anchor=cue||key==='194664-28'||key==='194689-119'?undefined:earlierCorner(f,records,p,film.video);
   rows.push({key,match:f.id,date:f.date,home:f.clubs[0],away:f.clubs[1],clubs:Object.fromEntries(f.clubs.map((id,i)=>[id,f.replay[i+1]])),
    ...r,before,after,cue,edition:film.video,anchor});
  }
 }
 assert.equal(new Set(rows.map(x=>x.key)).size,108);
 return JSON.stringify({season:'2026/27',through:'2026-12-22',rows}).replaceAll('},{"key":','},\n{"key":')+'\n';
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url)writeFileSync(target,build());
