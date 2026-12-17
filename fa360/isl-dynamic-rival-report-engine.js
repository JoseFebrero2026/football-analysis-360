/* FOOTBALL ANALYSIS 360° — reproducible, date-scoped dossier for any ISL club.
   A public record is not an interpretation of tactics. Every metric reports
   its population and provenance. Never infer tracking, full-game passes,
   attacking sequences, clips or minutes. */
import {validateAdvancedSpatial,attackingThirdLaneActivity} from "./isl-advanced-spatial-engine.js";
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from "./isl-player-map-catalog.js";
import {validateCurrentResults} from "./isl-current-results-engine.js";
const fail=message=>{throw Error("Informe del rival: "+message)};
const must=(test,message)=>{if(!test)fail(message)};
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const r3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function rivalsAvailable(advanced){validateAdvancedSpatial(advanced);return [...new Map(advanced.matches.flatMap(m=>[[m.home.id,m.home],[m.away.id,m.away]])).values()].sort((a,b)=>a.name.localeCompare(b.name,"es"))}

/** Distinguish the daily result population from the older spatial evidence.
 * Post-cutoff results occupy a place in recent samples, never a zero event.
 */
export function selectRivalSampleFixtures({advanced,team,catalog,sampleMode="single",focusMatchId=null,results=null}){
 must(advanced.competition==="IND_1_super-league"&&advanced.season==="2026/27","solo liga ISL 2026/27");
 const base=advanced.matches.filter(m=>[m.home.name,m.away.name].includes(team));
 const id=base[0]?.home.name===team?base[0].home.id:base[0]?.away.id;
 must(id&&["single","all","last5","last3","last1"].includes(sampleMode),"equipo o muestra desconocidos");
 const sort=(a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id);
 base.sort(sort);
 if(sampleMode==="single"){
  must(focusMatchId===null||base.some(m=>m.id===focusMatchId),"partido seleccionado ajeno al club");
  return [base.find(m=>m.id===focusMatchId)||base.find(m=>catalog.matches.some(e=>e.id===m.id))||base[0]];
 }
 must(focusMatchId===null,"partido individual incompatible con muestra acumulada");
 const played=[...base];
 if(results!==null){
  validateCurrentResults(results);
  for(const row of results.matches.filter(m=>[m.home_id,m.away_id].includes(id))){
   const match=base.find(m=>m.date===row.date&&m.home.id===row.home_id&&m.away.id===row.away_id);
   if(match){
    must(same(match.score,[row.home_goals,row.away_goals]),"resultado diario y acta espacial contradictorios");
    continue;
   }
   if(row.date<=advanced.cutoff)continue;
   played.push({id:row.sourceMatchId||row.id,date:row.date,home:{id:row.home_id,name:row.home},away:{id:row.away_id,name:row.away},
    score:[row.home_goals,row.away_goals],sourceUrl:row.source_url,shots:null,networks:null,resultOnly:true});
  }
 }
 played.sort(sort);
 return sampleMode==="all"?played:played.slice(0,sampleMode==="last5"?5:sampleMode==="last3"?3:1);
}
export function buildDynamicRivalReport({advanced,totals,catalog,team,focusMatchId=null,sampleMode="single",mapEntry=null,mapDocument=null,mapEvidence=[],results=null}={}){
 validateAdvancedSpatial(advanced);
 must(totals?.schema==="fa360.isl.club-totals-v1"&&totals.competition===advanced.competition&&totals.season===advanced.season&&
 totals.results_cutoff===advanced.cutoff&&Array.isArray(totals.clubs)&&totals.clubs.length===13,"tabla oficial de otro corte o competición");
 validatePlayerMapCatalog(catalog);
 must(catalog.season===advanced.season&&catalog.competition===advanced.competition&&catalog.updatedAt>=advanced.cutoff,"catálogo de acciones incompatible");
 const club=totals.clubs.find(c=>c.name===team),teams=rivalsAvailable(advanced);
 must(club&&teams.some(t=>t.id===club.isl_club_id&&t.name===club.name),"equipo no identificado por ID en ambas fuentes");
 const id=club.isl_club_id,fixtures=advanced.matches.filter(m=>m.home.id===id||m.away.id===id)
  .sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 must(fixtures.length>0&&fixtures.length===club.played,"diferencia entre actas y partidos jugados publicados");
 const entries=catalog.matches.filter(m=>m.teams.some(t=>t.islClubId===id));
 for(const entry of entries){
  const m=fixtures.find(m=>m.id===entry.id);
  must(m&&m.date===entry.date&&same(m.score,entry.score)&&m.home.name===entry.home&&m.away.name===entry.away,"mapa sin acta coincidente");
 }
 must(["single","all","last5","last3","last1"].includes(sampleMode),"ámbito de la muestra desconocido");
 must(focusMatchId===null||sampleMode==="single"&&fixtures.some(m=>m.id===focusMatchId),"partido seleccionado ajeno al club o incompatible con la muestra");
 const preferred=fixtures.find(m=>m.id===focusMatchId)||fixtures.find(m=>entries.some(e=>e.id===m.id))||fixtures[0];
 const selected=selectRivalSampleFixtures({advanced,team,catalog,sampleMode,focusMatchId,results});
 const chosen=sampleMode==="last1"?selected[0]:preferred;
 const selectedIds=selected.map(m=>m.id), title=sampleMode==="single"?chosen.home.name+" – "+chosen.away.name:sampleMode==="all"?"Todos los partidos de liga":sampleMode==="last5"?"Últimos 5 partidos":sampleMode==="last3"?"Últimos 3 partidos":"Último partido de liga · "+chosen.home.name+" – "+chosen.away.name;
 must(Array.isArray(mapEvidence),"mapas de muestra inválidos");
 const docs=[...mapEvidence];
 if(mapEntry!==null||mapDocument!==null){
  must(sampleMode==="single"&&mapEntry!==null&&mapDocument!==null&&selectedIds.includes(mapEntry.id),"mapa cargado de otra selección");
  docs.push({entry:mapEntry,document:mapDocument});
 }
 const mapIds=new Set();
 for(const item of docs){
  const entry=entries.find(e=>e.id===item.entry?.id);
  must(entry&&selectedIds.includes(entry.id)&&!mapIds.has(entry.id)&&same(entry,item.entry),"mapa repetido o ajeno a la muestra");
  validatePlayerMapEvidence(item.document,entry);
  mapIds.add(entry.id);
 }
 const opponent=m=>m.home.id===id?m.away:m.home;
 const self=m=>m.home.id===id?m.home:m.away;
 const matches=fixtures.map(m=>{
  const isHome=m.home.id===id,forShots=m.shots.filter(s=>s.teamId===id),againstShots=m.shots.filter(s=>s.teamId!==id);
  const ownGoalsFor=againstShots.filter(s=>s.goal&&s.ownGoal).length;
  const ownGoalsAgainst=forShots.filter(s=>s.goal&&s.ownGoal).length;
  const gf=isHome?m.score[0]:m.score[1],ga=isHome?m.score[1]:m.score[0];
  must(gf===forShots.filter(s=>s.goal&&!s.ownGoal).length+ownGoalsFor&&
   ga===againstShots.filter(s=>s.goal&&!s.ownGoal).length+ownGoalsAgainst,"goles y rematadores contradictorios");
  return {id:m.id,date:m.date,opponent:opponent(m).name,home:isHome,source:m.sourceUrl,
   result:gf>ga?"V":gf===ga?"E":"D",score:[gf,ga],shotsFor:forShots.length,shotsAgainst:againstShots.length,
   xgFor:r3(sum(forShots.map(s=>s.xg))),xgAgainst:r3(sum(againstShots.map(s=>s.xg)))};
 });
 const metricShots=fixtures.flatMap(m=>m.shots.filter(s=>s.teamId===id)),metricAgainst=fixtures.flatMap(m=>m.shots.filter(s=>s.teamId!==id));
 const scoring=shots=>shots.filter(s=>s.goal&&!s.ownGoal).length;
 const situation=(shots,key)=>shots.filter(s=>s.situation===key).length;
 const topShooters=[...metricShots.reduce((acc,s)=>{
  const x=acc.get(s.playerId)||{id:s.playerId,name:s.playerName,shots:0,goals:0,xg:0};
  must(x.name===s.playerName,"un mismo ID de jugador tiene nombres distintos");
  x.shots++;x.goals+=Number(s.goal&&!s.ownGoal);x.xg+=s.xg;acc.set(s.playerId,x);return acc;
 },new Map()).values()].map(x=>({...x,xg:r3(x.xg)})).sort((a,b)=>b.shots-a.shots||b.xg-a.xg).slice(0,8);
 const covered=selected.filter(m=>!m.resultOnly);
 const windows=covered.map(m=>({match:m,network:m.networks.find(n=>n.teamId===id)}));
 must(windows.every(w=>w.network),"red del equipo seleccionada no acreditada");
 const passNodes=new Map(),edges=new Map();
 let missingNodes=0;
 for(const {network:n} of windows){
  for(const p of n.nodes){
   if(p.x===null||p.y===null){missingNodes++;continue}
   const node=passNodes.get(p.id)||{id:p.id,name:p.name,shirt:p.shirt,x:0,y:0,passes:0,weight:0};
   must(node.name===p.name,"un mismo ID de jugador tiene nombres distintos en las redes");
   const weight=p.passes||1;
   node.x+=p.x*weight;node.y+=p.y*weight;node.passes+=p.passes;node.weight+=weight;passNodes.set(p.id,node);
  }
  for(const e of n.links){
   const key=e.from+":"+e.to,edge=edges.get(key)||{from:e.from,to:e.to,count:0};
   edge.count+=e.count;edges.set(key,edge);
  }
 }
 const passing={matchId:sampleMode==="single"?chosen.id:null,matchIds:covered.map(m=>m.id),date:chosen.date,
  windowSeconds:sum(windows.map(w=>w.network.windowSeconds)),
  windows:windows.map(w=>({matchId:w.match.id,seconds:w.network.windowSeconds})),
  nodes:[...passNodes.values()].map(({weight,...p})=>({...p,x:p.x/weight,y:p.y/weight})),
  links:[...edges.values()],totalPasses:sum(windows.map(w=>w.network.passCount)),missingNodes};
 let heat=null;
 if(docs.length){
  const cells=Array(192).fill(0),players=new Set();let actions=0;
  for(const {entry,document} of docs){
   const reference=entry.teams.find(t=>t.islClubId===id);
   const sample=document.teams.find(t=>t.pitchapi_team_id===reference.id);
   must(sample,"mapa sin registro del club");
   actions+=sample.team_actions;
   for(const p of sample.players){
    players.add(p.pitchapi_player_id);
    for(const [x,y,n] of p.cells)cells[y*16+x]+=n;
   }
  }
  const matchIds=selectedIds.filter(mid=>mapIds.has(mid));
  heat={available:true,cells,actions,players:players.size,matchIds,
   lanes:attackingThirdLaneActivity({available:true,field:cells,matchIds}),source:docs[0].entry.provenance.sourceUrl};
 }
 const sampleShots=covered.flatMap(m=>m.shots.map(s=>({...s,matchId:m.id,sourceUrl:m.sourceUrl,side:s.teamId===id?"for":"against"})));
 const sampleFor=sampleShots.filter(s=>s.side==="for"), sampleAgainst=sampleShots.filter(s=>s.side==="against");
 const sampleShooters=[...sampleFor.reduce((acc,s)=>{
  const x=acc.get(s.playerId)||{id:s.playerId,name:s.playerName,shots:0,goals:0,xg:0};
  must(x.name===s.playerName,"un mismo ID de jugador tiene nombres distintos");
  x.shots++;x.goals+=Number(s.goal&&!s.ownGoal);x.xg+=s.xg;acc.set(s.playerId,x);return acc;
 },new Map()).values()].map(x=>({...x,xg:r3(x.xg)})).sort((a,b)=>b.shots-a.shots||b.xg-a.xg).slice(0,8);
 const sampleEvents={matchIds:covered.map(m=>m.id),shotsFor:covered.length?sampleFor.length:null,shotsAgainst:covered.length?sampleAgainst.length:null,xgFor:covered.length?r3(sum(sampleFor.map(s=>s.xg))):null,xgAgainst:covered.length?r3(sum(sampleAgainst.map(s=>s.xg))):null,topShooters:sampleShooters};
 return {
  schema:"fa360.isl.dynamic-rival-dossier-v1",team:id,name:club.name,competition:advanced.competition,season:advanced.season,
  cutoff:advanced.cutoff,reviewedOn:advanced.reviewedOn,official:{rank:club.official_rank,played:club.played,
   won:club.won,drawn:club.drawn,lost:club.lost,gf:club.gf,ga:club.ga,points:club.points,
   shots:club.shots,chancesCreated:club.chances_created},
  coverage:{fixtures:fixtures.length,shotMatches:fixtures.length,passingMatches:fixtures.length,
   onBallMapMatches:entries.length,selectedMapAvailable:!!heat,
   fullSeasonPlayerMinutes:false,videoEventsVerified:0},
  sample:{resultCutoff:results?.latest_result_date||advanced.cutoff,id:sampleMode==="single"?chosen.id:null,mode:sampleMode,matchIds:selectedIds,title,date:chosen.date,home:chosen.home.name,away:chosen.away.name,score:[...chosen.score],
   opponent:opponent(chosen).name,sourceUrl:chosen.sourceUrl,shots:sampleShots,passing,heat,events:sampleEvents,
   matches:selected.map(m=>matches.find(row=>row.id===m.id)||{id:m.id,date:m.date,opponent:opponent(m).name,home:m.home.id===id,source:m.sourceUrl,result:(m.home.id===id?m.score[0]-m.score[1]:m.score[1]-m.score[0])>0?"V":m.score[0]===m.score[1]?"E":"D",score:m.home.id===id?[...m.score]:[...m.score].reverse(),shotsFor:null,shotsAgainst:null,xgFor:null,xgAgainst:null,resultOnly:true})},
  events:{shotsFor:metricShots.length,shotsAgainst:metricAgainst.length,xgFor:r3(sum(metricShots.map(s=>s.xg))),
   xgAgainst:r3(sum(metricAgainst.map(s=>s.xg))),goalsFromShotsFor:scoring(metricShots),
   goalsFromShotsAgainst:scoring(metricAgainst),cornersShots:situation(metricShots,"FromCorner"),
   counterShots:situation(metricShots,"FastBreak"),topShooters},
  matches,
  sources:{standings:totals.sources.standings,shots:totals.sources.shots,chances:totals.sources.chances_created,
   sample:chosen.sourceUrl,provider:"https://pitchapi.dev/docs/matches",terms:"https://pitchapi.dev/terms"},
  constraints:["Las redes abarcan únicamente hasta la primera sustitución. Los nodos son orígenes medios de pases completados, no posiciones medias.",
   "Los carriles indican actividad con balón en último tercio de los partidos con rejilla validada; no representan trayectorias ni porcentajes de ataques.",
   "Las cifras oficiales de temporada y los eventos de la muestra se muestran por separado. Sin minutos individuales no se publican tasas por 90.",
   "No hay vídeo sincronizado ni patrones de presión, transiciones o acciones a balón parado completos acreditados. Deben revisarse mediante visionado."]
 };
}
