/* FOOTBALL ANALYSIS 360° — reproducible, date-scoped dossier for any ISL club.
   A public record is not an interpretation of tactics. Every metric reports
   its population and provenance. Never infer tracking, full-game passes,
   attacking sequences, clips or minutes. */
import {validateAdvancedSpatial,attackingThirdLaneActivity} from "./isl-advanced-spatial-engine.js";
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from "./isl-player-map-catalog.js";
const fail=message=>{throw Error("Informe del rival: "+message)};
const must=(test,message)=>{if(!test)fail(message)};
const sum=arr=>arr.reduce((a,b)=>a+b,0);
const r3=n=>Math.round((n+Number.EPSILON)*1000)/1000;
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function rivalsAvailable(advanced){validateAdvancedSpatial(advanced);return [...new Map(advanced.matches.flatMap(m=>[[m.home.id,m.home],[m.away.id,m.away]])).values()].sort((a,b)=>a.name.localeCompare(b.name,"es"))}
export function buildDynamicRivalReport({advanced,totals,catalog,team,focusMatchId=null,mapEntry=null,mapDocument=null}={}){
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
 must(focusMatchId===null||fixtures.some(m=>m.id===focusMatchId),"partido seleccionado ajeno al club");
 let chosen=fixtures.find(m=>m.id===focusMatchId)||fixtures.find(m=>entries.some(e=>e.id===m.id))||fixtures[0];
 let chosenEntry=entries.find(e=>e.id===chosen.id)||null;
 if(mapEntry!==null||mapDocument!==null){
  must(mapEntry!==null&&mapDocument!==null&&chosenEntry&&chosenEntry.id===mapEntry.id,"mapa cargado de otra selección");
  validatePlayerMapEvidence(mapDocument,mapEntry);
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
 const window=chosen.networks.find(n=>n.teamId===id);
 must(window,"red del equipo seleccionada no acreditada");
 const sample=mapEntry&&mapDocument?mapDocument.teams.find(t=>t.pitchapi_team_id===chosenEntry.teams.find(t=>t.islClubId===id).id):null;
 let heat=null;
 if(sample){
  const cells=Array(192).fill(0);
  for(const p of sample.players)for(const [x,y,n] of p.cells)cells[y*16+x]+=n;
  const activity=attackingThirdLaneActivity({available:true,field:cells,matchIds:[chosen.id]});
  heat={available:true,cells,actions:sample.team_actions,players:sample.players.length,matchIds:[chosen.id],
   lanes:activity,source:chosenEntry.provenance.sourceUrl};
 }
 const passing={matchId:chosen.id,date:chosen.date,windowSeconds:window.windowSeconds,
  nodes:window.nodes.filter(p=>p.x!==null&&p.y!==null).map(p=>({id:p.id,name:p.name,shirt:p.shirt,x:p.x,y:p.y,passes:p.passes})),
  links:window.links.map(l=>({...l})),totalPasses:window.passCount,
  missingNodes:window.nodes.filter(p=>p.x===null||p.y===null).length};
 const sampleShots=chosen.shots.map(s=>({...s,matchId:chosen.id,sourceUrl:chosen.sourceUrl,side:s.teamId===id?"for":"against"}));
 return {
  schema:"fa360.isl.dynamic-rival-dossier-v1",team:id,name:club.name,competition:advanced.competition,season:advanced.season,
  cutoff:advanced.cutoff,reviewedOn:advanced.reviewedOn,official:{rank:club.official_rank,played:club.played,
   won:club.won,drawn:club.drawn,lost:club.lost,gf:club.gf,ga:club.ga,points:club.points,
   shots:club.shots,chancesCreated:club.chances_created},
  coverage:{fixtures:fixtures.length,shotMatches:fixtures.length,passingMatches:fixtures.length,
   onBallMapMatches:entries.length,selectedMapAvailable:!!heat,
   fullSeasonPlayerMinutes:false,videoEventsVerified:0},
  sample:{id:chosen.id,date:chosen.date,home:chosen.home.name,away:chosen.away.name,score:[...chosen.score],
   opponent:opponent(chosen).name,sourceUrl:chosen.sourceUrl,shots:sampleShots,passing,heat},
  events:{shotsFor:metricShots.length,shotsAgainst:metricAgainst.length,xgFor:r3(sum(metricShots.map(s=>s.xg))),
   xgAgainst:r3(sum(metricAgainst.map(s=>s.xg))),goalsFromShotsFor:scoring(metricShots),
   goalsFromShotsAgainst:scoring(metricAgainst),cornersShots:situation(metricShots,"FromCorner"),
   counterShots:situation(metricShots,"FastBreak"),topShooters},
  matches,
  sources:{standings:totals.sources.standings,shots:totals.sources.shots,chances:totals.sources.chances_created,
   sample:chosen.sourceUrl,provider:"https://pitchapi.dev/docs/matches",terms:"https://pitchapi.dev/terms"},
  constraints:["Las redes abarcan únicamente hasta la primera sustitución. Los nodos son orígenes medios de pases completados, no posiciones medias.",
   "Los carriles indican actividad con balón en último tercio de un partido con rejilla validada; no representan trayectorias ni porcentajes de ataques.",
   "Las cifras oficiales de temporada y los eventos de la muestra se muestran por separado. Sin minutos individuales no se publican tasas por 90.",
   "No hay vídeo sincronizado ni patrones de presión, transiciones o acciones a balón parado completos acreditados. Deben revisarse mediante visionado."]
 };
}
