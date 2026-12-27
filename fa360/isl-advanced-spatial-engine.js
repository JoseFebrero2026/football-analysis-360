/* FOOTBALL ANALYSIS 360° · exact current-season spatial evidence.
 * Passing nodes describe provider's average origin of completed passes
 * within a first-substitution window; never a player positioning/tracking map.
 */
const COMP="IND_1_super-league",SEASON="2026/27";
const RECORD=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const INT=x=>Number.isSafeInteger(x)&&x>=0;
const FIN=x=>typeof x==="number"&&Number.isFinite(x);
const TEAM_NAMES=new Map([["1874","Mohun Bagan Super Giant"],["656","Bengaluru FC"],["504","NorthEast United FC"],["505","Chennaiyin FC"],["498","Kerala Blasters FC"],["496","FC Goa"],["1252","Punjab FC"],["3234","Sporting Club Delhi"],["1102","East Bengal FC"],["1101","Churchill Brothers SC"],["1499","Odisha FC"],["506","Mumbai City FC"],["2354","Inter Kashi"]]);
const id=(value,prefix)=>typeof value==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9]+$").test(value);
const requireTrue=(test,msg)=>{if(!test)throw Error("Evidencia espacial avanzada no disponible: "+msg)};
const r10=x=>Math.round(x*1e10)/1e10;
export function validateAdvancedSpatial(doc){
 const full=doc?.supplement==='2026-12-26';
 const size=full?62:53;
 requireTrue(RECORD(doc)&&doc.schema==="fa360.isl-advanced-spatial-v1"&&doc.competition===COMP&&doc.season===SEASON&&
  doc.cutoff==="2026-12-14"&&doc.reviewedOn==="2026-12-16"&&doc.source==="PitchAPI"&&doc.sourceArchiveArtifact===16943321421&&
  doc.measurement?.shots==="shot_origin_meters_105x68"&&doc.measurement?.networks==="directed_completed_passes_first_substitution"&&
  doc.measurement?.nodes==="average_origin_of_completed_passes_provider_105x68_not_player_average_position"&&
  Array.isArray(doc.matches)&&doc.matches.length===size&&doc.coverage?.matches===size,"temporada, fuente o catálogo incompatible");
 const matchIds=new Set(),cross=new Map(),fixtureKeys=new Set();let shots=0,networks=0,links=0,unlocated=0;
 for(const match of doc.matches){
  requireTrue(RECORD(match)&&/^[1-9]\d+$/.test(match.id)&&!matchIds.has(match.id)&&id(match.providerMatchId,"m")&&
   /^\d{4}-\d\d-\d\d$/.test(match.date)&&match.date<=(full?"2026-12-22":"2026-12-14")&&
   match.sourceUrl==="https://www.indiansuperleague.com/matchcentre/"+match.id&&
   Array.isArray(match.score)&&match.score.length===2&&match.score.every(INT)&&
   Array.isArray(match.shots)&&Array.isArray(match.networks)&&match.networks.length===2,
   "identidad o estructura de partido incompatible");
  matchIds.add(match.id);
  const local=new Map();
  for(const team of [match.home,match.away]){
   requireTrue(RECORD(team)&&TEAM_NAMES.get(team.id)===team.name&&id(team.providerId,"t")&&!local.has(team.id)&&
    (!cross.has(team.id)||cross.get(team.id)===team.providerId),"identidad del club no acreditada");
   cross.set(team.id,team.providerId);local.set(team.id,team);
  }
  requireTrue(local.size===2,"dos equipos necesarios");
  const fixtureKey=JSON.stringify([match.date,match.home.id,match.away.id]);
  requireTrue(!fixtureKeys.has(fixtureKey),"cruce y fecha duplicados");fixtureKeys.add(fixtureKey);
  const scored=new Map([[match.home.id,0],[match.away.id,0]]),shotIds=new Set();
  for(const shot of match.shots){
   requireTrue(RECORD(shot)&&id(shot.id,"s")&&!shotIds.has(shot.id)&&local.has(shot.teamId)&&
    id(shot.playerId,"p")&&typeof shot.playerName==="string"&&shot.playerName.trim().length>0&&
    FIN(shot.x)&&shot.x>=0&&shot.x<=105&&FIN(shot.y)&&shot.y>=0&&shot.y<=68&&
    FIN(shot.xg)&&shot.xg>=0&&shot.xg<=1&&INT(shot.minute)&&
    (shot.addedMinutes===null||INT(shot.addedMinutes))&&
    ["FirstHalf","SecondHalf"].includes(shot.period)&&["Goal","Miss","AttemptSaved","Post"].includes(shot.outcome)&&
    shot.goal===(shot.outcome==="Goal")&&typeof shot.ownGoal==="boolean","remate o identidad de rematador inválidos");
   shotIds.add(shot.id);
   if(shot.goal){
    const credited=shot.ownGoal?(shot.teamId===match.home.id?match.away.id:match.home.id):shot.teamId;
    scored.set(credited,scored.get(credited)+1);
   }
   shots++;
  }
  requireTrue(scored.get(match.home.id)===match.score[0]&&scored.get(match.away.id)===match.score[1],"goles y marcador incompatibles");
  const networkTeams=new Set();
  for(const network of match.networks){
   requireTrue(RECORD(network)&&local.has(network.teamId)&&!networkTeams.has(network.teamId)&&
    ((network.windowKind==="first_substitution"&&INT(network.windowSeconds)&&network.windowSeconds>0)||
     (full&&match.id==='194688'&&network.teamId==='3234'&&network.windowKind==='full_match'&&network.windowSeconds===null))&&
    Array.isArray(network.nodes)&&network.nodes.length>=10&&network.nodes.length<=12&&Array.isArray(network.links)&&network.links.length>0&&INT(network.passCount),"ventana o equipo de pases incompatible");
   networkTeams.add(network.teamId);networks++;
   const nodes=new Set();
   for(const node of network.nodes){
    requireTrue(RECORD(node)&&id(node.id,"p")&&!nodes.has(node.id)&&
     typeof node.name==="string"&&node.name.trim()&&INT(node.passes)&&INT(node.received)&&
     (node.shirt===null||INT(node.shirt))&&
     ((node.x===null&&node.y===null&&node.passes===0)||
       FIN(node.x)&&node.x>=0&&node.x<=105&&FIN(node.y)&&node.y>=0&&node.y<=68),
     "nodo o punto medio de pases inválido");
    nodes.add(node.id);
    if(node.x===null)unlocated++;
   }
   let counted=0;
   for(const edge of network.links){
    requireTrue(RECORD(edge)&&nodes.has(edge.from)&&nodes.has(edge.to)&&INT(edge.count)&&edge.count>0,"pase sin receptor acreditado");
    counted+=edge.count;links++;
   }
   requireTrue(counted===network.passCount&&INT(counted),"suma de pases incorrecta");
  }
  requireTrue(networkTeams.size===2,"faltan redes de algún club");
  requireTrue(RECORD(match.provenance)&&match.provenance.provider==="PitchAPI"&&
   /^[a-f0-9]{64}$/.test(match.provenance.shotSha256)&&/^[a-f0-9]{64}$/.test(match.provenance.networkSha256),
   "procedencia original no acreditada");
 }
 requireTrue(cross.size===13&&doc.coverage.shots===shots&&doc.coverage.teamNetworks===networks&&
  doc.coverage.links===links&&doc.coverage.unlocatedNodes===unlocated,"sumas del lote no coinciden");
 return doc;
}

function shotModel(events,ids,available,reason=null){
 const xg=available&&events.every(e=>e.xg!==null)?r10(events.reduce((a,e)=>a+e.xg,0)):null;
 return {available,events,matchIds:ids,count:events.length,goals:available?events.filter(e=>e.goal&&!e.ownGoal).length:null,
  xg,xgPerShot:xg!==null&&events.length?r10(xg/events.length):null,
  frame:"acting_ltr",coordinateSystem:"0_100",reason};
}

/** Applies advanced shot and passing evidence to the exact selected fixtures,
 * without copying it to unrelated competitions or unplayed encounters.
 * Preserves all existing heatmaps and their individual-match provenance.
 */
export function enrichSpatialSelection(model,doc){
 requireTrue(model?.schema==="fa360.spatial-selection-summary-v1"&&
  model.selection?.season===SEASON&&Array.isArray(model.selection.matches),"modelo de selección incompatible");
 if(!doc||model.selection.competition!==COMP)return model;
 validateAdvancedSpatial(doc);
 const byFixture=new Map(doc.matches.map(m=>[JSON.stringify([m.date,m.home.id,m.away.id]),m]));
 const matches=[];
 for(const row of model.selection.matches){
  if(row.kind!=="played"||row.conflictReason)continue;
  const found=byFixture.get(JSON.stringify([row.date,row.homeId,row.awayId]));
  if(!found||row.officialId&&row.officialId!==found.id)continue;
  requireTrue(row.score?.[0]===found.score[0]&&row.score?.[1]===found.score[1]&&
   (!row.mapId||row.mapId===found.id)&&(!row.studyId||row.studyId===found.id),"evidencia avanzada de otro encuentro");
  matches.push(found);
 }
 if(!matches.length)return model;
 const selectedTeam=model.selection.teamId,against=[],favour=[],networks=[],reportSources=[];
 for(const m of matches){
  for(const s of m.shots){
   const event={id:m.id+":"+s.id,sourceEventId:s.id,matchId:m.id,officialMatchId:m.id,
    providerMatchId:m.providerMatchId,matchDate:m.date,sourceUrl:m.sourceUrl,
    teamId:s.teamId,teamName:s.teamId===m.home.id?m.home.name:m.away.name,
    playerId:s.playerId,playerName:s.playerName,minute:s.minute,addedMinutes:s.addedMinutes,
    minuteLabel:s.minute+(s.addedMinutes?"+"+s.addedMinutes:"")+"′",
    period:s.period,outcome:s.outcome,goal:s.goal,ownGoal:s.ownGoal,
    ...(s.flag?{flag:s.flag}:{}),
    x:r10(s.x/105*100),y:r10(s.y/68*100),xg:s.xg};
   if(!selectedTeam||event.teamId===selectedTeam)favour.push(event);else against.push(event);
  }
  if(selectedTeam){const n=m.networks.find(x=>x.teamId===selectedTeam);if(n)networks.push({match:m,network:n});}
  reportSources.push({matchId:m.id,family:"advanced-shots-and-passes",provider:"PitchAPI",
   path:m.supplementPath||"./data/verified/isl-advanced-spatial-2026-12-16.json",sourceUrl:m.sourceUrl,reviewedOn:m.supplementPath?doc.supplement:doc.reviewedOn});
 }
 const ids=matches.map(m=>m.id),totalPlayers=new Map(),connections=new Map();
 for(const {match:m,network:n} of networks){
  for(const player of n.nodes){
   if(player.x===null||player.y===null)continue;
   const key=player.id,acc=totalPlayers.get(key)||{id:key,name:player.name,shirt:player.shirt,x:0,y:0,weight:0,passes:0,appearances:0};
   requireTrue(acc.name===player.name,"ID de jugador con distintos nombres entre redes");
   const weight=player.passes||1;
   acc.x+=player.x*weight;acc.y+=player.y*weight;acc.weight+=weight;acc.passes+=player.passes;acc.appearances++;
   totalPlayers.set(key,acc);
  }
  for(const edge of n.links){
   const key=edge.from+":"+edge.to,acc=connections.get(key)||{from:edge.from,to:edge.to,count:0};
   acc.count+=edge.count;connections.set(key,acc);
  }
 }
 const nodes=[...totalPlayers.values()].map(n=>({...n,x:r10(n.x/n.weight/105*100),y:r10(n.y/n.weight/68*100)}));
 const nodeIds=new Set(nodes.map(x=>x.id)),links=[...connections.values()].filter(e=>nodeIds.has(e.from)&&nodeIds.has(e.to))
  .sort((a,b)=>b.count-a.count);
 const perMatch=networks.map(({match:m,network:n})=>{
  const individualNodes=n.nodes.filter(node=>node.x!==null&&node.y!==null)
   .map(node=>({id:node.id,name:node.name,shirt:node.shirt,
    x:r10(node.x/105*100),y:r10(node.y/68*100),passes:node.passes}));
  const known=new Set(individualNodes.map(node=>node.id));
  const individualLinks=n.links.filter(link=>known.has(link.from)&&known.has(link.to));
  return {matchId:m.id,matchDate:m.date,home:m.home.name,away:m.away.name,
   teamId:n.teamId,windowSeconds:n.windowSeconds,nodes:individualNodes,links:individualLinks,
   totalPasses:n.passCount,unlocatedPlayers:n.nodes.length-individualNodes.length};
 }).sort((a,b)=>b.matchDate.localeCompare(a.matchDate)||b.matchId.localeCompare(a.matchId));
 const passing={available:!!selectedTeam&&networks.length>0&&links.length>0,matchIds:networks.map(x=>x.match.id),
  nodes,links,perMatch,totalPasses:networks.reduce((sum,x)=>sum+x.network.passCount,0),
  windows:networks.map(x=>({matchId:x.match.id,seconds:x.network.windowSeconds})),
  reason:selectedTeam?
   "Pases dirigidos y origen medio de pases completados; hasta el primer cambio o partido completo si no se registran cambios. Los nodos NO representan posiciones medias reales.":
   "Elige un equipo para no mezclar los pases de clubes diferentes."};
 return {...model,
  shotsFor:shotModel(favour,ids,true),shotsAgainst:selectedTeam?shotModel(against,ids,true):shotModel([],[],false,"Selecciona un equipo para mostrar remates recibidos."),
  passing,limitations:[...new Set([...model.limitations,...doc.limitations])],
  sources:[...model.sources.filter(source=>source.family!=="shots"),...reportSources],
  coverage:{...model.coverage,shotCount:ids.length,shotMissingKeys:model.selection.matches.filter(row=>!matches.some(m=>m.date===row.date&&m.home.id===row.homeId&&m.away.id===row.awayId)).map(row=>row.key)}};
}

/* A defensible attacking-third proxy derived from actual on-ball cell counts.
 * Does not purport to count successful attacking progressions or time in zone.
 */
export function attackingThirdLaneActivity(heat){
 if(!heat?.available||!Array.isArray(heat.field)||heat.field.length!==192)return null;
 const counts=[0,0,0];
 for(let y=0;y<12;y++)for(let x=11;x<16;x++){
  const count=heat.field[y*16+x];
  requireTrue(INT(count),"celda de actividad ofensiva inválida");
  counts[Math.min(2,Math.floor(y/4))]+=count;
 }
 return {counts,total:counts.reduce((a,b)=>a+b,0),matchIds:[...heat.matchIds],
  label:"Acciones con balón en último tercio · no son progresiones ofensivas"};
}
