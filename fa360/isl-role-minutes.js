import { fourReviews } from './isl-four-reviews.js';
import { halfReviews } from './isl-half-reviews.js';
import { relayReviews } from './isl-relay-reviews.js';
import { depthReviews } from './isl-depth-reviews.js';
import { corridorReviews } from './isl-corridor-reviews.js';
import { axisReviews } from './isl-axis-reviews.js';
import { attackReviews } from './isl-attack-reviews.js';
import { startsOfThree, wideAndMidfield } from './isl-buildup.js';
import { structureReviews, units } from './isl-structure-reviews.js';
import { pairReviews } from './isl-pair-reviews.js';
import { alertReviews, companionCounts } from './isl-alert-reviews.js';
import { phaseReviews, phaseCounts, phaseAlert } from './isl-phase-reviews.js';
import { reviews } from './isl-role-reviews.js';
import { data } from './isl-progression-data.js';
import { context, slots } from './isl-tactics.js';
import { evidence } from './isl-role-evidence.js';

const editorial = 'https://khelnow.com/football/indian-football-isl-';
const reference = [null,'GK','CB0','LB','RB','LWB','RWB','DM0','CM0','AM','LM','RM','LW','RW','LF','RF','CF','ST'];
export const label = key => slots[key]?.[1] ?? ({
  CB0:'Central', DM0:'Medio defensivo', CM0:'Mediocentro', ST:'Delantero', ND:'Sin puesto'
})[key];

// Puesto, minutos nominales, límites observados, progresivos acertados/intentos y pases al área acertados/intentos.
const records = {
  ...reviews,
  ...phaseReviews,
  ...alertReviews,
  ...pairReviews,
  ...structureReviews,
  ...wideAndMidfield,
  ...attackReviews,
  ...axisReviews,
  ...corridorReviews,
  ...depthReviews,
  ...relayReviews,
  ...halfReviews,
  ...fourReviews,
  '194656/26765': {
    sources:[editorial+'inter-kashi-vs-fc-goa-player-ratings',editorial+'2026-27-inter-kashi-vs-fc-goa-key-takeaways'],
    note:'Al salir Akash Singh en el 31:34, Udanta bajó al lateral derecho. Tras el descanso ocupó el izquierdo. Se redondea el primer tramo a 32 minutos.',
    segments:[['RW',32,'Inicio – 31:34',1,2,0,1],['RB',13,'31:34 – descanso',1,1,0,0],['LB',45,'Segunda parte',0,0,0,0]]
  },
  '194672/154633': {
    sources:[editorial+'2026-27-totw-matchweek-7'],
    note:'Rabeeh cambió de lateral en el descanso. En la primera parte inició 10 de 13 pases en la derecha y en la segunda, 12 de 17 en la izquierda.',
    segments:[['RB',45,'Primera parte',2,4,0,1],['LB',45,'Segunda parte',0,6,1,4]]
  }
};
export const recordFor = (mid,pid) => records[mid+'/'+pid];
const uncertain = new Set([194637,194685,194688,194689,194691,194693,194697]);
function wing([l,c,r]){
  const n=l+c+r;
  if(n<5)return '';
  if(l>=4 && l>=n*.6)return 'Izquierda';
  if(r>=4 && r>=n*.6)return 'Derecha';
  return '';
}
export function appearance(p,a){
  const [mid,minutes]=a, fixture=data.matches[mid], t=context(mid,p.club,p.pid);
  const raw=evidence[p.pid]?.[mid], doc=recordFor(mid,p.pid);
  const channels=raw && !uncertain.has(mid) ? raw.slice(1) : null;
  const from=channels && wing(channels), to=channels && wing(channels.slice(3));
  const bins=channels ? phaseCounts[mid+'/'+p.pid] ?? companionCounts[mid+'/'+p.pid] ?? doc?.counts : null;
  const alert=doc ? '' : phaseAlert(bins) || (from && to && from!==to ? from+' → '+to.toLowerCase() : '');
  const keeper=t.slot==='GK' && raw?.[0]===1;
  const role=t.slot || reference[raw?.[0]] || 'ND';
  const segments=doc?.segments || [[role,minutes]];
  if(segments.reduce((n,s)=>n+s[1],0)!==minutes)throw Error('Minutos sin conciliar');
  const unit=doc?.unit || (doc?.phase && (mid===194640 || (mid===194684 && p.pid===63446)) ? units[mid+'/'+p.club] : undefined);
  const triangle=startsOfThree[mid+'/'+p.club];
  const buildup=triangle?.players.includes(p.pid)?triangle:null;
  return {p,mid,minutes,unit,buildup,fixture,t,channels,bins,alert,origin:doc?.signal?phaseAlert(bins):'',doc,segments,keeper,
    kind:doc?.method??(doc?.video?'Reconstrucción audiovisual':doc?'Crónica y acta':keeper?'Portería':t.slot?'Puesto inicial':role==='ND'?'Sin puesto':'Referencia StepOut')};
}
export const all=data.rows.flatMap(p=>p.apps.map(a=>appearance(p,a)));
export const assigned=(game,role)=>role!=='ND' && Boolean(game.doc||game.keeper);
export function sample({club='',pid='',role='',limit=0,mid='',status='',formation='',venue=''}={}){
  const result=[];
  for(const p of data.rows){
    if((pid && p.pid!==Number(pid))||(club && p.club!==club))continue;
    const games=all.filter(r=>r.p===p).sort((a,b)=>b.fixture.date.localeCompare(a.fixture.date));
    for(const game of games.slice(0,Number(limit)||games.length)){
      if(mid && game.mid!==Number(mid))continue;
      if(formation&&game.t.fm!==formation)continue;
      if(venue&&venue!==(game.fixture.h===p.club?'home':'away'))continue;
      if(status==='review'&&!game.doc?.focus)continue;
      if(status==='phase'&&!game.doc?.phase)continue;
      const byFour=status==='back4';
      if(byFour&&!game.doc?.fourReview)continue;
      const byHalf=['halves','half1','half2'].includes(status);
      if(byHalf&&(!game.doc?.halfReview||status==='half1'&&game.doc.halfReview[0]>=45||status==='half2'&&game.doc.halfReview[0]<45))continue;
      if(status==='relay'&&!game.doc?.relayReview)continue;
      if(status==='depth'&&!game.doc?.depthReview)continue;
      if(status==='corridor'&&!game.doc?.corridor)continue;
      if(status==='entrants'&&game.doc?.corridor!=='in')continue;
      if(status==='axis'&&!game.doc?.axis)continue;
      if(status==='axisMid'&&game.doc?.axis!=='medio')continue;
      if(status==='axisCB'&&game.doc?.axis!=='central')continue;
      if(status==='attack'&&!game.doc?.attack)continue;
      if(status==='attackSubs'&&!['relevo','permuta'].includes(game.doc?.attack))continue;
      if(status==='wave'&&!game.doc?.wave)continue;
      if(status==='flanks'&&game.doc?.wave!=='flank')continue;
      if(status==='middle'&&game.doc?.wave!=='middle')continue;
      if(status==='buildup'&&!game.buildup)continue;
      if(status==='wideSubs'&&!(game.doc?.wave==='flank'&&game.doc.relay))continue;
      if(status==='defense'&&!game.doc?.unit)continue;
      if(status==='switch'&&!game.unit?.switch)continue;
      if(status==='dismissal'&&!game.unit?.red)continue;
      if(status==='timing'&&!(game.doc?.clockIssue||game.doc?.check))continue;
      if(status==='pairs'&&!game.doc?.line)continue;
      if(status==='central'&&game.doc?.line!=='CB')continue;
      if(status==='pivots'&&game.doc?.line!=='DM')continue;
      if(status==='relays'&&!game.doc?.incident)continue;
      if(status==='swaps'&&!(game.doc?.line&&game.doc.change))continue;
      if(status==='conflict'&&!game.doc?.check)continue;
      if(status==='signals'&&!game.doc?.signal)continue;
      if(status==='batch'&&!game.doc?.batch)continue;
      if(status==='unclear'&&!(game.doc?.signal&&!game.doc.change))continue;
      if(status==='video'&&!game.doc?.video)continue;
      if(status==='change'&&(!game.doc || game.doc.change===false))continue;
      const segments=game.segments.filter(([key],index)=>
        (!byFour||key!=='ND')&&(!byHalf||index===Number(game.doc.halfReview[0]>0))&&(!role||role===key) &&
        (status!=='documented'||assigned(game,key)) && (status!=='pending'||!assigned(game,key)));
      if(segments.length)result.push({...game,segments});
    }
  }
  return result.sort((a,b)=>b.fixture.date.localeCompare(a.fixture.date)||a.p.name.localeCompare(b.p.name,'es'));
}
export function totals(rows){
  const roles=new Map();
  let minutes=0,documented=0,unknown=0;
  for(const r of rows)for(const [role,n] of r.segments){
    minutes+=n;
    if(role==='ND')unknown+=n;
    const entry=roles.get(role)||{role,confirmed:0,pending:0};
    if(assigned(r,role)){documented+=n;entry.confirmed+=n;}
    else entry.pending+=n;
    roles.set(role,entry);
  }
  return {minutes,documented,unknown,pending:minutes-documented,roles:Array.from(roles.values()).sort((a,b)=>b.confirmed+b.pending-a.confirmed-a.pending)};
}
