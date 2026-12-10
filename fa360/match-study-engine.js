// FA360 · Estudio descriptivo de un partido documentado, sin valoración automática.
// Los dos archivos se vinculan únicamente mediante IDs originales de PitchAPI.
const COMPETITION="IND_1_super-league",SEASON="2026/27",MATCH_ID="194669";
const PERIODS=Object.freeze({FirstHalf:"Primera parte",SecondHalf:"Segunda parte"});
const SITUATIONS=Object.freeze({RegularPlay:"Juego regular",FastBreak:"Contraataque",FromCorner:"Tras córner",FreeKick:"Tiro libre",SetPiece:"Acción a balón parado",Penalty:"Penalti"});
const text=v=>typeof v==="string"&&v.trim().length>0;
const whole=v=>Number.isSafeInteger(v)&&v>=0;
const finite=v=>typeof v==="number"&&Number.isFinite(v);
const providerId=(v,prefix)=>typeof v==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9]+$").test(v);
const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const instant=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
// Original exports may encode UTC as Z or +00:00. Accept both without accepting
// local timestamps, non-zero offsets or a date normalized from an invalid day.
const utcInstant=v=>{
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|\+00:00)$/.test(v)||!Number.isFinite(Date.parse(v)))return false;
 const canonical=new Date(v).toISOString(),normalized=v.replace(/\+00:00$/,"Z").replace(/(?:\.(\d{1,3}))?Z$/,(all,fraction)=>"."+(fraction||"").padEnd(3,"0")+"Z");
 return canonical===normalized;
};
const fail=message=>{throw Error("Estudio de partido no disponible: "+message);};
const requireValue=(condition,message)=>{if(!condition)fail(message);};
const round=v=>Math.round((v+Number.EPSILON)*1e10)/1e10;

// Clasificación geométrica, no etiqueta táctica del proveedor: campo 105 × 68 m,
// ataque hacia x=100; área de 16,5 m de profundidad y 40,32 m de anchura.
function insideArea(x,y){
 return x>=100*(105-16.5)/105&&y>=100*(34-20.16)/68&&y<=100*(34+20.16)/68;
}
function gridField(cells,label){
 requireValue(Array.isArray(cells),label+": faltan celdas.");
 const field=Array(192).fill(0),seen=new Set();let total=0;
 for(const cell of cells){
  requireValue(Array.isArray(cell)&&cell.length===3&&cell.every(whole),label+": celda no válida.");
  const [x,y,n]=cell,key=y*16+x;
  requireValue(x<16&&y<12&&!seen.has(key),label+": coordenadas de celda inválidas o duplicadas.");
  seen.add(key);field[key]=n;total+=n;
  requireValue(Number.isSafeInteger(total),label+": total fuera de rango.");
 }
 return {field,total};
}
function summarize(events){
 const shots=events.length,xg=events.some(e=>e.xg===null)?null:round(events.reduce((sum,e)=>sum+e.xg,0));
 const inside=events.filter(e=>e.inside).length;
 return {shots,goals:events.filter(e=>e.goal).length,xg,xgPerShot:shots&&xg!==null?round(xg/shots):null,inside,outside:shots-inside};
}
function groups(events,definitions,key,includeEmpty=false){
 return Object.entries(definitions).flatMap(([id,label])=>{
  const selected=events.filter(e=>e[key]===id);
  if(!includeEmpty&&!selected.length)return [];
  const summary=summarize(selected);return [{id,label,shots:summary.shots,xg:summary.xg}];
 });
}

// Only the documented match clock establishes order. A minute has no seconds;
// at 45/90 a missing added time is unknown, never an implicit zero.
function goalOrder(goal,event){
 if(goal.period!==event.period)return {order:goal.period==="FirstHalf"?-1:1};
 if(goal.minute!==event.minute)return {order:Math.sign(goal.minute-event.minute)};
 if(goal.minute===45||goal.minute===90){
  if(goal.addedMinutes===null||event.addedMinutes===null)return {order:null,reason:"missing_added_time"};
  if(goal.addedMinutes!==event.addedMinutes)return {order:Math.sign(goal.addedMinutes-event.addedMinutes)};
 }
 return {order:null,reason:"same_recorded_minute"};
}
function scoreContext(event,goals,homeId){
 const before=[0,0],unresolved=new Set();
 for(const goal of goals){
  if(goal.id===event.id)continue;
  const {order,reason}=goalOrder(goal,event);
  if(order===null){unresolved.add(reason);continue;}
  if(order<0)before[goal.teamId===homeId?0:1]++;
 }
 if(unresolved.size)return {status:"unresolved",before:null,after:null,reason:unresolved.has("missing_added_time")?"Falta el añadido de una acción del mismo minuto; no se puede acreditar su orden respecto al gol.":"Hay otro gol en el mismo minuto registrado y no hay segundos acreditados para ordenar las acciones."};
 const after=[...before];
 if(event.goal)after[event.teamId===homeId?0:1]++;
 return {status:"known",before,after,reason:null};
}

/** State immediately before the shot, from its team's perspective. An unresolved
 * score stays unknown; the final score, minute and score after the shot are not used.
 */
export function scoreStateBeforeShot(event,homeTeamId,awayTeamId){
 const before=event?.scoreContext?.before;
 if(!text(homeTeamId)||!text(awayTeamId)||homeTeamId===awayTeamId||event?.scoreContext?.status!=="known"||!Array.isArray(before)||before.length!==2||!whole(before[0])||!whole(before[1]))return "unknown";
 const side=event.teamId===homeTeamId?0:event.teamId===awayTeamId?1:-1;
 if(side<0)return "unknown";
 const difference=before[side]-before[1-side];
 return difference===0?"level":difference>0?"ahead":"behind";
}

/** Filter an already built study. Empty strings leave that dimension open.
 * This selection does not imply equal time spent in the different score states.
 */
export function filterMatchStudyEvents(model,{teamId="",playerId="",period="",scoreState=""}={}){
 requireValue(Array.isArray(model?.events)&&Array.isArray(model.teams)&&model.teams.length===2&&text(model.teams[0]?.id)&&text(model.teams[1]?.id)&&model.teams[0].id!==model.teams[1].id,"faltan los eventos o las identidades local y visitante para filtrar.");
 requireValue(typeof teamId==="string"&&typeof playerId==="string"&&(period===""||Object.hasOwn(PERIODS,period))&&["","level","ahead","behind","unknown"].includes(scoreState),"filtro de equipo, jugador, mitad o marcador no válido.");
 const [home,away]=model.teams;
 return model.events.filter(event=>(!teamId||event.teamId===teamId)&&(!playerId||event.playerId===playerId)&&(!period||event.period===period)&&(!scoreState||scoreStateBeforeShot(event,home.id,away.id)===scoreState));
}

/** Compatibility entry point for the fully accredited Goa–Kerala case.
 * Its stricter identity and completeness contract remains unchanged.
 */
export function buildMatchStudy(spatial,grids,matchId=MATCH_ID){
 return buildStudy(spatial,grids,matchId,true);
}

/** Build a study from compatible verified exports, retaining documented partial
 * coverage. Missing periods never become inferred halves; missing player-grid
 * links never remove a shot or get repaired by a matching name.
 */
export function buildAvailableMatchStudy(spatial,grids,matchId){
 return buildStudy(spatial,grids,matchId,false);
}

function buildStudy(spatial,grids,matchId,strict){
 requireValue(typeof matchId==="string"&&/^[1-9]\d*$/.test(matchId),"identificador oficial de partido inválido.");
 if(strict)requireValue(matchId===MATCH_ID,"solo está acreditado el caso ISL 194669.");
 requireValue(spatial?.schema==="fa360.isl.pitchapi-spatial-v2"&&spatial.competition===COMPETITION&&spatial.season===SEASON&&spatial.provider==="PitchAPI"&&spatial.league_id==="l_1qpFVw"&&spatial.snapshot_type==="validated_original_library_export","origen, competición o temporada espacial incompatibles.");
 requireValue(spatial.source?.permission==="verified"&&spatial.source.url==="https://pitchapi.dev/leagues/indian-super-league-india"&&spatial.source.permission_url==="https://pitchapi.dev/terms"&&day(spatial.source.terms_date)&&day(spatial.source.raw_export_checked)&&day(spatial.updated_at),"falta evidencia de procedencia, permiso o revisión.");
 requireValue(Array.isArray(spatial.matches),"falta la colección de partidos.");
 const candidates=spatial.matches.filter(m=>m?.isl_match_id===matchId);
 requireValue(candidates.length===1,"partido ausente o duplicado.");
 const m=candidates[0],officialUrl="https://www.indiansuperleague.com/matchcentre/"+matchId;
 requireValue(providerId(m.id,"m")&&m.competition===COMPETITION&&m.season===SEASON&&m.status==="final"&&day(m.date)&&m.source_url===officialUrl&&["original_pitchapi_responses_saved_by_user","library_saved_pitchapi_authenticated_export"].includes(m.raw_source_type)&&utcInstant(m.raw_export_date),"identidad, fecha, fuente o cierre del partido no acreditados.");
 if(strict)requireValue(m.id==="m_2FQjQr"&&m.date==="2026-11-29"&&m.raw_source_type==="original_pitchapi_responses_saved_by_user"&&instant(m.raw_export_date),"identidad, fecha o procedencia del caso de referencia no acreditadas.");
 requireValue(providerId(m.home_id,"t")&&providerId(m.away_id,"t")&&m.home_id!==m.away_id&&text(m.home)&&text(m.away)&&Array.isArray(m.score)&&m.score.length===2&&m.score.every(whole),"equipos o marcador inválidos.");
 requireValue(m.coverage?.shots===true&&m.coverage.heatmaps===true&&Array.isArray(m.shots)&&m.heatmaps&&typeof m.heatmaps==="object","faltan remates o rejillas documentados.");
 requireValue(grids?.schema==="fa360.isl.player-action-heatmaps-v1"&&grids.competition===COMPETITION&&grids.season===SEASON&&grids.isl_match_id===matchId&&grids.pitchapi_match_id===m.id&&grids.match_date===m.date&&grids.official_match_url===officialUrl&&grids.source?.provider==="PitchAPI"&&grids.source.endpoint_documentation==="https://pitchapi.dev/docs/matches"&&(strict?instant(grids.source.fetched_at):utcInstant(grids.source.fetched_at))&&day(grids.source.verified_on_utc)&&grids.measurement==="documented_on_ball_actions","rejillas de otro partido, temporada, proveedor o alcance.");
 requireValue(spatial.source.terms_date<=spatial.updated_at&&spatial.source.raw_export_checked<=spatial.updated_at&&m.raw_export_date.slice(0,10)>=m.date&&m.raw_export_date.slice(0,10)<=spatial.source.raw_export_checked&&grids.source.fetched_at.slice(0,10)>=m.date&&grids.source.fetched_at.slice(0,10)<=grids.source.verified_on_utc&&grids.source.verified_on_utc<=spatial.updated_at,"fechas de evidencia incompatibles.");
 const geometry=grids.grid;
 requireValue(geometry?.frame==="acting_ltr"&&geometry.columns===16&&geometry.rows===12&&geometry.field_length_m===105&&geometry.field_width_m===68&&geometry.index_origin===0&&JSON.stringify(geometry.cell_encoding)===JSON.stringify(["x_index","y_index","action_count"]),"marco geométrico no acreditado.");
 requireValue(Array.isArray(grids.teams)&&grids.teams.length===2&&grids.coverage?.matches===1,"cobertura de rejillas incompatible.");
 const ids=new Map(),teams=[];let totalActions=0,totalPlayers=0;
 for(const [index,teamId] of [m.home_id,m.away_id].entries()){
  const found=grids.teams.filter(t=>t?.pitchapi_team_id===teamId);
  requireValue(found.length===1,"equipo sin vínculo único entre archivos.");
  const t=found[0],name=index===0?m.home:m.away,hm=m.heatmaps[teamId];
  requireValue(t.side===(index===0?"home":"away")&&t.name===name&&Array.isArray(t.players)&&whole(t.player_count)&&t.player_count>0&&t.players.length===t.player_count&&whole(t.team_actions),"identidad o cobertura de equipo incompatible.");
  requireValue(hm?.frame==="acting_ltr"&&hm.cols===16&&hm.rows===12&&whole(hm.actions),"rejilla de equipo incompatible.");
  const teamField=gridField(hm.cells,"Equipo "+teamId),individualField=Array(192).fill(0),players=[];let actions=0;
  for(const p of t.players){
   requireValue(providerId(p?.pitchapi_player_id,"p")&&!ids.has(p.pitchapi_player_id)&&text(p.name)&&whole(p.actions)&&(p.shirt_number==null||whole(p.shirt_number)),"identidad individual inválida o duplicada.");
   const field=gridField(p.cells,"Jugador "+p.pitchapi_player_id);
   requireValue(field.total===p.actions,"el total del jugador no coincide con sus celdas.");
   field.field.forEach((v,i)=>{individualField[i]+=v;});actions+=field.total;
   const player={id:p.pitchapi_player_id,name:p.name,shirtNumber:p.shirt_number??null,actions:p.actions,cells:p.cells.map(c=>[...c])};
   ids.set(player.id,{teamId,player});players.push(player);
  }
  requireValue(Number.isSafeInteger(actions)&&actions===t.team_actions&&actions===hm.actions&&actions===teamField.total&&individualField.every((v,i)=>v===teamField.field[i]),"las rejillas individuales no reproducen la rejilla y total del equipo.");
  totalActions+=actions;totalPlayers+=players.length;teams.push({id:teamId,name,actions,players});
 }
 requireValue(Object.keys(m.heatmaps).length===2&&totalActions===grids.coverage.documented_actions&&totalPlayers===grids.coverage.players_with_grid,"el recuento global de cobertura no coincide.");
 const eventIds=new Set(),shotPlayerTeams=new Map(),events=m.shots.map(s=>{
  requireValue(providerId(s?.id,"s")&&!eventIds.has(s.id)&&s.match_id===m.id&&[m.home_id,m.away_id].includes(s.team_id),"remate duplicado, de otro partido o equipo.");
  eventIds.add(s.id);const identity=ids.get(s.player_id);
  requireValue(providerId(s.player_id,"p")&&(!identity||identity.teamId===s.team_id)&&(!shotPlayerTeams.has(s.player_id)||shotPlayerTeams.get(s.player_id)===s.team_id),"identidad de remate inválida o vinculada a otro equipo.");
  shotPlayerTeams.set(s.player_id,s.team_id);
  if(strict)requireValue(identity?.teamId===s.team_id,"remate sin vínculo exacto de jugador y equipo; no se imputan ceros.");
  requireValue(finite(s.x)&&s.x>=0&&s.x<=100&&finite(s.y)&&s.y>=0&&s.y<=100,"coordenadas de remate fuera del campo.");
  const missingPeriod=s.period==null;
  requireValue((!missingPeriod?Object.hasOwn(PERIODS,s.period):!strict)&&Object.hasOwn(SITUATIONS,s.situation)&&whole(s.minute)&&s.minute<=90&&(missingPeriod||(s.period==="FirstHalf"&&s.minute<=45)||(s.period==="SecondHalf"&&s.minute>=46))&&(s.added_minutes==null||whole(s.added_minutes))&&(!(s.added_minutes>0)||s.minute===45||s.minute===90),"periodo, situación o minuto de remate no acreditados.");
  requireValue(typeof s.goal==="boolean"&&text(s.outcome)&&(s.outcome==="Goal")===s.goal,"resultado de remate contradictorio.");
  requireValue(s.xg==null||(finite(s.xg)&&s.xg>=0&&s.xg<=1),"xG de remate inválido.");
  return {id:s.id,teamId:s.team_id,playerId:s.player_id,playerName:identity?.player.name||(text(s.player_name)?s.player_name:"Jugador N/D"),playerLinked:!!identity,minute:s.minute,addedMinutes:s.added_minutes??null,minuteLabel:s.minute+(s.added_minutes>0?"+"+s.added_minutes:"")+"′",period:s.period??null,situation:s.situation,situationLabel:SITUATIONS[s.situation],x:s.x,y:s.y,goal:s.goal,outcome:s.outcome,xg:s.xg??null,inside:insideArea(s.x,s.y)};
 });
 const periodsAvailable=events.every(event=>event.period!==null),linkedShots=events.filter(event=>event.playerLinked).length,unlinkedShots=events.length-linkedShots;
 const periodReason=periodsAvailable?null:"Falta el periodo en "+events.filter(event=>event.period===null).length+" remates; no se deducen las mitades a partir del minuto.";
 const chronologyReason=periodsAvailable?null:"Marcador de cada acción N/D: faltan periodos acreditados para ordenar todos los goles y remates.";
 const capabilities={periods:{available:periodsAvailable,reason:periodReason},scoreContext:{available:periodsAvailable,reason:chronologyReason},playerLinks:{available:unlinkedShots===0,linkedShots,totalShots:events.length,reason:unlinkedShots?unlinkedShots+" remates conservan su ID original sin vínculo exacto con una rejilla individual; no se unen por nombre.":null}};
 for(const [index,team] of teams.entries()){
  const observed=events.filter(e=>e.teamId===team.id),summary=summarize(observed);
  requireValue(summary.goals===m.score[index],"los goles observados no coinciden con el marcador; revisar la evidencia.");
  const unlinkedTeamShots=observed.filter(e=>!e.playerLinked).length;
  Object.assign(team,summary,{unlinkedShots:unlinkedTeamShots,periods:periodsAvailable?groups(observed,PERIODS,"period",true):[],situations:groups(observed,SITUATIONS,"situation")});
  team.players=team.players.map(p=>({...p,...summarize(observed.filter(e=>e.playerId===p.id)),shotStatsScope:"linked_source_ids",shotLinkageComplete:unlinkedTeamShots===0,unlinkedTeamShots}));
 }
 const goals=events.filter(e=>e.goal);
 for(const event of events)event.scoreContext=periodsAvailable?scoreContext(event,goals,m.home_id):{status:"unresolved",before:null,after:null,reason:chronologyReason};
 return {match:{id:m.id,islId:m.isl_match_id,competition:m.competition,season:m.season,date:m.date,home:m.home,away:m.away,score:[...m.score],sourceUrl:m.source_url},provenance:{provider:spatial.provider,updatedAt:spatial.updated_at,sourceUrl:spatial.source.url,termsUrl:spatial.source.permission_url,coordinateDocumentation:"https://pitchapi.dev/docs/shots"},teams,events,capabilities,coverage:{shots:events.length,totalPlayers,documentedActions:totalActions,linkedShots,unlinkedShots},limits:[
  "Muestra de un único partido: "+m.home+"–"+m.away+", "+m.date.split("-").reverse().join("/")+". No describe la temporada ni acredita el rol habitual de un futbolista.",
  "Los remates y las situaciones son observaciones y categorías del proveedor. No se deriva una clasificación adicional de tiros a puerta a partir de los indicadores brutos.",
  "xG es la suma del modelo del proveedor; su calibración no está acreditada aquí. No expresa merecimiento ni predice el resultado. Si falta un xG, el agregado correspondiente es N/D.",
  "Dentro del área es una clasificación geométrica sobre campo 105 × 68 m: x ≥ 100 × (105 − 16,5) / 105, e y entre 100 × (34 − 20,16) / 68 y 100 × (34 + 20,16) / 68. Las líneas se incluyen.",
  "Las rejillas 16 × 12 cuentan acciones documentadas con balón; no muestran recorridos, tiempo en zona, posiciones sin balón ni esfuerzos físicos. Ambos equipos atacan hacia x=100; no se invierte al visitante.",
  "Minutos individuales N/D: no se calculan tasas /90, rankings de rendimiento ni equivalencias de función táctica. "+(unlinkedShots?"Las cifras de jugador cuentan solo remates con su mismo ID original. Un cero en un equipo con vínculos pendientes significa cero remates vinculados a ese ID; no acredita el total del futbolista. Se conservan "+unlinkedShots+" remates sin asignarlos a una rejilla individual.":"Cero remates significa ninguna acción de remate en este registro íntegro vinculado por ID."),
  periodsAvailable?"El marcador antes y después de cada remate se reconstruye con los "+goals.length+" goles documentados, por periodo, minuto y añadido, en orden local–visitante. Si el orden respecto a otro gol es incierto, el marcador queda N/D; no se deducen segundos ni se convierte un añadido ausente en cero.":periodReason+" "+chronologyReason,
  "Los minutos son del partido, no tiempos de vídeo. No hay vídeo visionado ni clips sincronizados; cualquier interpretación y decisión requiere observación adicional."
 ]};
}
