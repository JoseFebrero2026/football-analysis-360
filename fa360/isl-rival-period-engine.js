/* FOOTBALL ANALYSIS 360°
 * One repeatable, strictly match-scoped source for all/last5/last3 rival reports.
 * Heatmaps only from SHA-verified complete per-match team grids; no interpolation.
 * Passing nodes are average ORIGINS of completed passes up to the first substitution.
 * They are NOT player positions. Aggregated links sum completed directed passes.
 */
import {buildDynamicRivalReport} from "./isl-dynamic-rival-report-engine.js";
import {attackingThirdLaneActivity} from "./isl-advanced-spatial-engine.js";
import {validatePlayerMapEvidence} from "./isl-player-map-catalog.js";
const fail=s=>{throw Error("Informe multiperiodo: "+s)};
const demand=(v,s)=>{if(!v)fail(s)};
const round=n=>Math.round((n+Number.EPSILON)*1000)/1000;
const sum=items=>items.reduce((a,b)=>a+b,0);
export const REPORT_PERIODS=Object.freeze(["all","last5","last3"]);
export function selectRivalPeriodMatches(advanced,clubId,period){
 demand(REPORT_PERIODS.includes(period),"periodo no reconocido");
 const eligible=advanced.matches.filter(m=>m.home.id===clubId||m.away.id===clubId)
   .sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 demand(eligible.length>0,"el club aún no tiene encuentros válidos");
 return eligible.slice(0,period==="all"?eligible.length:period==="last5"?5:3);
}
export function buildMultiPeriodRivalReport({advanced,totals,catalog,team,period="all",mapSamples=[]}={}){
 const base=buildDynamicRivalReport({advanced,totals,catalog,team});
 const selected=selectRivalPeriodMatches(advanced,base.team,period);
 const selectedIds=new Set(selected.map(m=>m.id));
 const sourceCatalog=new Map(catalog.matches.map(x=>[x.id,x]));
 const seen=new Set(),verified=[];
 demand(Array.isArray(mapSamples),"se necesitan registros revisados");
 for(const item of mapSamples){
   const entry=item?.entry,doc=item?.document;
   demand(entry&&doc&&selectedIds.has(entry.id)&&sourceCatalog.get(entry.id)===entry&&!seen.has(entry.id),
     "mapa ajeno, duplicado o fuera de selección");
   validatePlayerMapEvidence(doc,entry);
   const p=entry.teams.find(t=>t.islClubId===base.team);
   const t=doc.teams.find(t=>t.pitchapi_team_id===p?.id);
   demand(p&&t&&t.team_actions===p.actions,"las celdas no corresponden al equipo");
   seen.add(entry.id);verified.push({entry,document:doc,team:t});
 }
 const expected=selected.filter(m=>sourceCatalog.has(m.id));
 demand(expected.length===verified.length&&expected.every(m=>seen.has(m.id)),
  "falta un mapa verificado de la selección; no se publican porcentajes parciales sin aviso");
 const shotFor=[],shotAgainst=[],allShotEvents=[],matches=[];
 const totalNodes=new Map(),edges=new Map(),windows=[],cells=Array(192).fill(0);
 let documentedActions=0,allPasses=0,unlocated=0;
 const uniquePlayerIds=new Set();
 for(const m of selected){
   const isHome=m.home.id===base.team;
   const ours=m.shots.filter(s=>s.teamId===base.team),theirs=m.shots.filter(s=>s.teamId!==base.team);
   for(const s of m.shots){
    const row={...s,matchId:m.id,sourceUrl:m.sourceUrl,side:s.teamId===base.team?"for":"against"};
    allShotEvents.push(row);
    (row.side==="for"?shotFor:shotAgainst).push(row);
   }
   const gf=isHome?m.score[0]:m.score[1],ga=isHome?m.score[1]:m.score[0];
   matches.push({id:m.id,date:m.date,opponent:isHome?m.away.name:m.home.name,home:isHome,source:m.sourceUrl,
    result:gf>ga?"V":gf<ga?"D":"E",score:[gf,ga],shotsFor:ours.length,shotsAgainst:theirs.length,
    xgFor:round(sum(ours.map(x=>x.xg))),xgAgainst:round(sum(theirs.map(x=>x.xg)))});
   const window=m.networks.find(n=>n.teamId===base.team);
   demand(window&&window.windowKind==="first_substitution","red sin ventana acreditada");
   windows.push({matchId:m.id,seconds:window.windowSeconds,passCount:window.passCount});
   allPasses+=window.passCount;
   for(const n of window.nodes){
    if(n.x===null||n.y===null){unlocated++;continue}
    const existing=totalNodes.get(n.id)||{id:n.id,name:n.name,shirt:n.shirt,x:0,y:0,weight:0,
     passes:0,matchIds:new Set()};
    demand(existing.name===n.name,"un mismo ID tiene dos nombres en una selección");
    const weight=n.passes||1;
    existing.x+=n.x*weight;existing.y+=n.y*weight;existing.weight+=weight;
    existing.passes+=n.passes;existing.matchIds.add(m.id);
    totalNodes.set(n.id,existing);
   }
   for(const e of window.links){
    const k=e.from+":"+e.to,stored=edges.get(k)||{from:e.from,to:e.to,count:0,matchIds:new Set()};
    stored.count+=e.count;stored.matchIds.add(m.id);edges.set(k,stored);
   }
 }
 for(const v of verified){
   documentedActions+=v.team.team_actions;
   for(const p of v.team.players){
    uniquePlayerIds.add(p.pitchapi_player_id);
    for(const [x,y,n] of p.cells)cells[y*16+x]+=n;
   }
 }
 demand(documentedActions===sum(cells),"las celdas totales no coinciden con la suma de eventos");
 const nodes=[...totalNodes.values()].map(n=>({id:n.id,name:n.name,shirt:n.shirt,
  x:round(n.x/n.weight),y:round(n.y/n.weight),passes:n.passes,matches:n.matchIds.size}));
 const nodeIds=new Set(nodes.map(n=>n.id));
 const links=[...edges.values()].filter(e=>nodeIds.has(e.from)&&nodeIds.has(e.to))
  .map(e=>({from:e.from,to:e.to,count:e.count,matches:e.matchIds.size}))
  .sort((a,b)=>b.count-a.count);
 const lanes=verified.length?attackingThirdLaneActivity({available:true,field:cells,
  matchIds:verified.map(x=>x.entry.id)}):null;
 const heat=verified.length?{available:true,cells,actions:documentedActions,players:uniquePlayerIds.size,
  matchIds:verified.map(x=>x.entry.id),lanes,source:"PitchAPI · mapas de acciones de partido cotejados con SHA256"}:null;
 const topShooters=[...shotFor.reduce((a,s)=>{
  const old=a.get(s.playerId)||{id:s.playerId,name:s.playerName,shots:0,goals:0,xg:0};
  demand(old.name===s.playerName,"autor incoherente entre partidos");
  old.shots++;old.goals+=Number(s.goal&&!s.ownGoal);old.xg+=s.xg;a.set(s.playerId,old);return a;
 },new Map()).values()].map(x=>({...x,xg:round(x.xg)}))
 .sort((a,b)=>b.shots-a.shots||b.xg-a.xg).slice(0,8);
 const names={all:"Todos los partidos",last5:"Últimos cinco partidos",last3:"Últimos tres partidos"};
 const result={...base,
  selection:{period,label:names[period],count:selected.length,
   matches:selected.map(m=>({id:m.id,date:m.date,home:m.home.name,away:m.away.name,score:m.score,sourceUrl:m.sourceUrl})),
   dateFrom:selected.at(-1).date,dateTo:selected[0].date},
  coverage:{...base.coverage,fixtures:selected.length,seasonFixtures:base.coverage.fixtures,shotMatches:selected.length,
   passingMatches:selected.length,onBallMapMatches:verified.length,selectedMapAvailable:!!heat,
   missingOnBallMatchIds:selected.filter(m=>!seen.has(m.id)).map(m=>m.id)},
  sample:{id:"aggregate-"+period,matchIds:selected.map(m=>m.id),date:selected[0].date,
   home:base.name,away:"Varios rivales",score:null,opponent:"Muestra: "+selected.length+" encuentros",
   sourceUrl:selected[0].sourceUrl,shots:allShotEvents,
   passing:{nodes,links,totalPasses:allPasses,matchIds:selected.map(m=>m.id),
    windows,windowSeconds:null,missingNodes:unlocated,aggregation:"pass-weighted-origin"},
   heat},
  events:{shotsFor:shotFor.length,shotsAgainst:shotAgainst.length,
   xgFor:round(sum(shotFor.map(x=>x.xg))),xgAgainst:round(sum(shotAgainst.map(x=>x.xg))),
   goalsFromShotsFor:shotFor.filter(x=>x.goal&&!x.ownGoal).length,
   goalsFromShotsAgainst:shotAgainst.filter(x=>x.goal&&!x.ownGoal).length,
   cornersShots:shotFor.filter(x=>x.situation==="FromCorner").length,
   counterShots:shotFor.filter(x=>x.situation==="FastBreak").length,topShooters},
  matches,
  constraints:[...base.constraints,
   "Todos los gráficos y las métricas de muestra se recalculan con la misma selección de partidos.",
   "Los mapas con datos ausentes se excluyen y se indica su cobertura real; no se completan artificialmente.",
   "Los pases se suman por jugador y receptor en las ventanas previas a la primera sustitución de cada encuentro. Los orígenes medios se ponderan por pases y NO son posiciones reales.",
   "Las estadísticas oficiales de temporada completa se señalan aparte y no se confunden con las cifras de los partidos filtrados."]
 };
 demand(result.coverage.shotMatches===result.selection.count&&
  result.coverage.passingMatches===result.selection.count,"cobertura sin conciliar");
 return result;
}
