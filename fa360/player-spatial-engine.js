// FA360 · Eventos individuales. Solo StatsBomb Open Data, ISL 2021/22.
export const SEASON="2021/22";
export const KINDS=Object.freeze(["passes","shots","defence","carries","receipts","keeper"]);
const num=n=>typeof n==="number"&&Number.isFinite(n);
const sid=x=>x==null?"":String(x);
export const point=p=>Array.isArray(p)&&num(p[0])&&num(p[1])&&p[0]>=0&&p[0]<=120&&p[1]>=0&&p[1]<=80?[p[0],p[1]]:null;
export function validateMatch(events,match){
 if(match?.season!==SEASON||!/^\d{5,12}$/.test(sid(match?.id))||
   !Number.isSafeInteger(match.events)||match.events<=0||!Array.isArray(events)||events.length!==match.events)
  throw Error("El número de eventos o la temporada no coincide con el catálogo archivado.");
 const clubs=new Set([sid(match.home_team_id),sid(match.away_team_id)]);
 if(clubs.has("")||clubs.size!==2)throw Error("Identidad de clubes no válida.");
 const xi=new Set(events.filter(e=>e?.type?.name==="Starting XI").map(e=>sid(e.team?.id)));
 if([...clubs].some(id=>!xi.has(id)))throw Error("Los IDs de ambos clubes no coinciden con la fuente original.");
 const ids=new Set();
 for(const e of events){
  if(typeof e?.id!=="string"||!e.id||ids.has(e.id))throw Error("Evento sin identificador único.");
  ids.add(e.id);
  if(e.player?.id&&!clubs.has(sid(e.team?.id)))throw Error("Evento individual de un club ajeno al partido.");
 }
 return events;
}
export function eventWindow(e){
 if(!num(e.minute)||e.minute<0)return null;
 if(e.period===1)return e.minute<15?"1-15":e.minute<30?"16-30":"31-45+";
 if(e.period===2)return e.minute<60?"46-60":e.minute<75?"61-75":"76-90+";
 if(e.period===3||e.period===4)return "extra";
 return null; // No mezclar tanda de penaltis con el juego.
}
export function classify(e,matchId){
 const type=e?.type?.name,loc=point(e?.location);
 let kind=null,end=null,outcome=null,success=null,label=type;
 if(type==="Pass"&&e.pass){
  kind="passes";end=point(e.pass.end_location);outcome=e.pass.outcome?.name||"Complete";success=e.pass.outcome?"no":"yes";
 }else if(type==="Shot"&&e.shot){
  kind="shots";end=point(e.shot.end_location);outcome=e.shot.outcome?.name||null;
  success=outcome===null?null:outcome==="Goal"?"yes":"no";
 }else if(type==="Carry"&&e.carry){
  kind="carries";end=point(e.carry.end_location);label="Carry";
 }else if(type==="Dribble"&&e.dribble){
  kind="carries";outcome=e.dribble.outcome?.name||null;success=outcome==="Complete"?"yes":outcome==="Incomplete"?"no":null;
 }else if(type==="Ball Receipt*"){
  kind="receipts";outcome=e.ball_receipt?.outcome?.name||"Complete";success=e.ball_receipt?.outcome?"no":"yes";
 }else if(type==="Goal Keeper"&&e.goalkeeper){
  kind="keeper";end=point(e.goalkeeper.end_location);label=e.goalkeeper.type?.name||type;outcome=e.goalkeeper.outcome?.name||null;
 }else if(["Pressure","Interception","Ball Recovery","Clearance","Block"].includes(type)||(type==="Duel"&&e.duel?.type?.name==="Tackle")){
  kind="defence";label=type==="Duel"?"Tackle":type;outcome=e.duel?.outcome?.name||e.interception?.outcome?.name||(e.ball_recovery?.recovery_failure===true?"Recovery failure":null);
  if(["Won","Success","Success In Play","Success Out"].includes(outcome))success="yes";
  if(["Lost In Play","Lost Out","Lost","Recovery failure"].includes(outcome))success="no";
 }
 if(!kind)return null;
 const xg=kind==="shots"&&num(e.shot.statsbomb_xg)&&e.shot.statsbomb_xg>=0&&e.shot.statsbomb_xg<=1?e.shot.statsbomb_xg:null;
 return {id:e.id,matchId:sid(matchId),kind,type:label,loc,end,period:e.period,minute:num(e.minute)?e.minute:null,second:num(e.second)?e.second:null,window:eventWindow(e),pattern:e.play_pattern?.name||null,outcome,success,xg,recipient:e.pass?.recipient?.name||null,position:e.position?.name||null};
}
export function collectPlayer(events,match,teamId,playerId){
 if(![sid(match.home_team_id),sid(match.away_team_id)].includes(sid(teamId))||!sid(playerId))throw Error("Selección de jugador o club no válida.");
 validateMatch(events,match);
 return events.filter(e=>sid(e.player?.id)===sid(playerId)&&sid(e.team?.id)===sid(teamId)&&[1,2,3,4].includes(e.period)).map(e=>classify(e,match.id)).filter(Boolean);
}
export function summarize(actions,filters={}){
 const chosen=actions.filter(a=>(!filters.window||filters.window==="all"||
   (filters.window==="first"?a.period===1:filters.window==="second"?a.period===2:a.window===filters.window))&&
   (!filters.pattern||filters.pattern==="all"||a.pattern===filters.pattern)&&
   (!filters.outcome||filters.outcome==="all"||(filters.outcome==="unknown"?a.success===null:a.success===filters.outcome)));
 const groups=Object.fromEntries(KINDS.map(k=>[k,chosen.filter(a=>a.kind===k)]));
 const heatActions=chosen.filter(a=>["passes","shots","carries","receipts"].includes(a.kind));
 const grid=Array(96).fill(0);
 for(const a of heatActions){if(!a.loc)continue;const col=Math.min(11,Math.floor(a.loc[0]/10)),row=Math.min(7,Math.floor(a.loc[1]/10));grid[row*12+col]++}
 const passes=groups.passes,shots=groups.shots;
 return {actions:chosen,groups,heatActions,grid,passRate:passes.length?passes.filter(a=>a.success==="yes").length/passes.length:null,
  goals:shots.filter(a=>a.outcome==="Goal").length,xg:shots.length&&shots.every(a=>a.xg!==null)?shots.reduce((s,a)=>s+a.xg,0):null};
}
export function drawable(a){return !!a.loc&&(!["passes"].includes(a.kind)&&!(a.kind==="carries"&&a.type==="Carry")||!!a.end)}
