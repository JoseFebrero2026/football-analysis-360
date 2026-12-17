/* FOOTBALL ANALYSIS 360° — source-grounded set-piece observations.
 * Labels are provider-reported shot situations, NEVER video-observed tactics,
 * exhaustive ABP events, or clips. Metadata-only replays are NOT synced.
 */
const CATEGORIES=Object.freeze([
 {id:"FromCorner",label:"Tras córner"},
 {id:"FreeKick",label:"Falta directa"},
 {id:"SetPiece",label:"Otra acción a balón parado"},
 {id:"ThrowInSetPiece",label:"Tras saque de banda"},
 {id:"Penalty",label:"Penalti"}
]);
const requireValid=(ok,msg)=>{if(!ok)throw Error("Evidencia ABP y vídeo: "+msg)};
const isUrl=url=>typeof url==="string"&&/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(url);
const byShot=shot=>({
 id:shot.id,matchId:shot.matchId,minute:shot.minute,addedMinutes:shot.addedMinutes,
 playerName:shot.playerName,playerId:shot.playerId,teamId:shot.teamId,
 situation:shot.situation,outcome:shot.outcome,goal:shot.goal,
 x:shot.x,y:shot.y,xg:shot.xg,sourceUrl:shot.sourceUrl
});
function validateMedia(media,advanced){
 if(media===null)return {videos:[],descriptions:[],notes:["No hay catálogo de vídeo contrastado para este club."]};
 requireValid(media?.schema==="fa360.rival-media-evidence-v1"&&media.competition===advanced.competition&&
  media.season===advanced.season&&media.team==="Odisha FC"&&media.checkedOn==="2026-12-06"&&
  Array.isArray(media.videos)&&Array.isArray(media.describedEvents),"catálogo de metadatos incompatible");
 const references=new Map(),fixtureIds=new Set(),videos=[];
 for(const raw of media.videos){
  const game=advanced.matches.find(m=>m.id===raw.matchId);
  requireValid(game&&game.date===raw.date&&(game.home.name===media.team||game.away.name===media.team)&&
   !fixtureIds.has(raw.matchId)&&isUrl(raw.url)&&raw.channel==="MG Indian Super League"&&
   raw.verifiedOn===media.checkedOn&&raw.verification==="metadata-only"&&
   ["full-replay","broadcast-link"].includes(raw.kind),"enlace con identidad o verificación inconsistente");
  fixtureIds.add(raw.matchId);references.set(raw.matchId,raw.url);
  videos.push({matchId:raw.matchId,date:raw.date,url:raw.url,kind:raw.kind,channel:raw.channel,
   verification:"metadata-only",verifiedOn:raw.verifiedOn,playbackSeconds:null,clipVerified:false});
 }
 const descriptions=[];
 for(const e of media.describedEvents){
  const game=advanced.matches.find(m=>m.id===e.matchId);
  requireValid(game&&references.get(e.matchId)===e.source&&Number.isSafeInteger(e.minute)&&e.minute>=0&&e.minute<=90&&
   Number.isSafeInteger(e.added)&&e.added>=0&&typeof e.description==="string"&&e.description.length>0&&
   ["attacking-corner-goal","opponent-missed-penalty"].includes(e.kind),"descripción o partido sin sustento");
  const category=e.kind==="attacking-corner-goal"?"FromCorner":"Penalty";
  const type=e.kind==="attacking-corner-goal"?"Goal":"Post";
  const expectedId=e.kind==="attacking-corner-goal"?
   (game.home.name===media.team?game.home.id:game.away.id):
   (game.home.name===media.team?game.away.id:game.home.id);
  const hits=game.shots.filter(s=>s.teamId===expectedId&&s.situation===category&&s.outcome===type&&s.minute===e.minute&&
   (e.added===0||(s.addedMinutes??0)===e.added));
  requireValid(hits.length===1,"acción descrita sin correspondencia inequívoca en el acta espacial");
  descriptions.push({matchId:e.matchId,source:e.source,kind:e.kind,description:e.description,
   playerName:hits[0].playerName,sourceShotId:hits[0].id,minute:hits[0].minute,
   addedMinutes:hits[0].addedMinutes,verified:"description-plus-shot-event",clipVerified:false});
 }
 return {videos,descriptions,notes:["Los enlaces se comprobaron por metadatos el 06/12/2026; no se ha verificado la reproducción.",
  "El minuto de partido no es un segundo de YouTube. No se ofrecen enlaces temporizados sin comprobación.",
  "La descripción oficial y el evento espacial concuerdan para acciones individuales; no se ha observado un mecanismo táctico mediante vídeo."]};
}
export function buildSetPieceAndMediaEvidence({advanced,report,media=null}={}){
 requireValid(advanced?.schema==="fa360.isl-advanced-spatial-v1"&&advanced.season==="2026/27"&&
  report?.schema==="fa360.isl.dynamic-rival-dossier-v1"&&report.cutoff===advanced.cutoff&&
  report.competition===advanced.competition,"corte o informe incompatible");
 const club=report.team,all=advanced.matches.filter(m=>m.home.id===club||m.away.id===club);
 const ids=report.selection?new Set(report.selection.matches.map(x=>x.id)):new Set(all.map(x=>x.id));
 const fixtures=all.filter(m=>ids.has(m.id));
 requireValid(fixtures.length===report.coverage.fixtures&&ids.size===fixtures.length,"muestra de partidos no conciliada");
 const sourceShots=fixtures.flatMap(m=>m.shots.map(s=>({...s,matchId:m.id,sourceUrl:m.sourceUrl})));
 const own=sourceShots.filter(s=>s.teamId===club),against=sourceShots.filter(s=>s.teamId!==club);
 const summarize=rows=>CATEGORIES.map(c=>{
  const selected=rows.filter(s=>s.situation===c.id);
  return {id:c.id,label:c.label,shots:selected.length,goals:selected.filter(s=>s.goal&&!s.ownGoal).length,
   events:selected.map(byShot).sort((a,b)=>a.matchId.localeCompare(b.matchId)||a.minute-b.minute)};
 });
 requireValid(media===null||media.team===report.name,"catálogo audiovisual de un club distinto");
 const observations=validateMedia(media,advanced);
 return {schema:"fa360.isl.set-piece-and-video-evidence-v1",team:club,season:report.season,
  cutoff:report.cutoff,source:"PitchAPI · clasificación de situación del remate",matches:fixtures.length,
  for:summarize(own),against:summarize(against),
  selectedMatchId:report.selection?null:report.sample.id,
  selectedFor:summarize(own.filter(s=>ids.has(s.matchId))),
  selectedAgainst:summarize(against.filter(s=>ids.has(s.matchId))),
  videos:observations.videos.filter(v=>fixtures.some(m=>m.id===v.matchId)),
  descriptions:observations.descriptions.filter(e=>fixtures.some(m=>m.id===e.matchId)),
  notes:observations.notes,limitations:[
   "Se cuentan exclusivamente REMATES clasificados por el proveedor. No equivalen al total de córners, faltas, saques ni ABP defendidas.",
   "El proveedor clasifica situaciones como FromCorner, FreeKick, SetPiece, ThrowInSetPiece y Penalty. Son familias distintas; no se reasigna SetPiece a una falta directa.",
   "El origen espacial del remate no describe lanzador, movimiento, tipo de marcaje ni trayectoria de la jugada.",
   "Vídeos con metadatos no son clips sincronizados ni visionados. No inferir el segundo de reproducción a partir del minuto de partido."
  ]};
}
