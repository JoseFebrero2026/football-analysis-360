/* FOOTBALL ANALYSIS 360° — red de pases sobre el campo usando centroids
   matemáticos de acciones con balón (NO posiciones reales de jugadores).
   Pasador/receptor: ventana hasta primera sustitución. Cuadrículas: partido
   completo. Dos alcances distintos, identificados de forma explícita. */
(function(w){
"use strict";
const SEASON="2026/27",LEAGUE="IND_1_super-league";
const idsMatch=(a,b)=>String(a)===String(b);
function validGrid(doc){
 if(!doc||doc.schema!=="fa360.isl.player-action-heatmaps-v1"||
   doc.season!==SEASON||doc.competition!==LEAGUE||
   !/^\d+$/.test(String(doc.isl_match_id||""))||
   !doc.pitchapi_match_id||doc.source?.provider!=="PitchAPI"||
   doc.measurement!=="documented_on_ball_actions"||
   doc.grid?.frame!=="acting_ltr"||
   doc.grid?.columns!==16||doc.grid?.rows!==12||
   !Array.isArray(doc.teams)||doc.teams.length!==2)return false;
 let actions=0,players=0;
 for(const team of doc.teams){
  if(!team.pitchapi_team_id||!Array.isArray(team.players)||
    team.players.length!==team.player_count)return false;
  const ids=new Set();let subtotal=0;
  for(const p of team.players){
   if(!p.pitchapi_player_id||ids.has(p.pitchapi_player_id)||!Array.isArray(p.cells))return false;
   ids.add(p.pitchapi_player_id);
   let count=0;const cells=new Set();
   for(const c of p.cells){
    if(!Array.isArray(c)||c.length!==3||!c.every(Number.isSafeInteger)||
       c[0]<0||c[0]>15||c[1]<0||c[1]>11||c[2]<0||
       cells.has(c[0]+":"+c[1]))return false;
    cells.add(c[0]+":"+c[1]);count+=c[2];
   }
   if(count!==p.actions||count<=0)return false;
   subtotal+=count;players++;
  }
  if(subtotal!==team.team_actions)return false;
  actions+=subtotal;
 }
 return actions===doc.coverage?.documented_actions&&
        players===doc.coverage?.players_with_grid;
}
function centroid(player){
 let sum=0,x=0,y=0;
 for(const [col,row,count] of player.cells){
  sum+=count;
  x+=(col+.5)*100/16*count;
  y+=(row+.5)*100/12*count;
 }
 return sum>0?{x:x/sum,y:y/sum,actions:sum}:null;
}
function build(doc,match,teamId){
 if(!validGrid(doc)||!match||!idsMatch(match.isl_match_id,doc.isl_match_id)||
   !idsMatch(match.id,doc.pitchapi_match_id)||
   (match.season&&match.season!==SEASON)||
   (match.competition&&match.competition!==LEAGUE)||
   match.coverage?.heatmaps!==true||
   ![match.home_id,match.away_id].some(x=>idsMatch(x,teamId)))return null;
 const team=doc.teams.find(t=>idsMatch(t.pitchapi_team_id,teamId));
 const summary=match.passes_summary?.[teamId];
 if(!team||!summary||summary.frame!=="orientation_not_certified"||
   summary.window?.kind!=="first_substitution"||
   !Number.isSafeInteger(summary.window?.until_seconds)||
   summary.window.until_seconds<=0||
   !Array.isArray(summary.edges)||!summary.edges.length)return null;
 const unique=new Set(),merged=new Map();
 let sourceTotal=0,selfPasses=0;
 for(const e of summary.edges){
  if(!e||!e.from||!e.to||!Number.isSafeInteger(e.count)||e.count<=0)return null;
  sourceTotal+=e.count;
  // El proveedor incluye algunas filas autorreferenciales (misma ID de origen
  // y destino). Se conservan en el total pero NO se dibujan como pase entre
  // dos jugadores distintos.
  if(e.from===e.to){selfPasses+=e.count;continue}
  unique.add(String(e.from));unique.add(String(e.to));
  const key=e.from+"|"+e.to;
  merged.set(key,{from:e.from,to:e.to,count:(merged.get(key)?.count||0)+e.count});
 }
 // No dibujar una supuesta red de 11 si no se acreditan EXACTAMENTE
 // 11 jugadores con localización de acciones y relación de pases.
 if(unique.size!==11)return null;
 const roster=new Map(team.players.map(p=>[String(p.pitchapi_player_id),p]));
 if([...unique].some(id=>!roster.has(id)))return null;
 const nodes=[...unique].map(id=>{
  const p=roster.get(id),centre=centroid(p);
  return centre&&{id,name:p.name,shirt:p.shirt_number,x:centre.x,y:centre.y,actions:centre.actions};
 });
 if(nodes.some(p=>!p||!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
 // Preserve all directed counts in the total; render may cap display links.
 const links=[...merged.values()].sort((a,b)=>b.count-a.count);
 if(Number.isSafeInteger(summary.total_passes)&&
    sourceTotal!==summary.total_passes)return null;
 return {nodes,links,matchId:doc.isl_match_id,matchDate:doc.match_date,
  teamName:team.name,windowSeconds:summary.window.until_seconds,
  actionsInMatch:team.team_actions,
  passesInSource:sourceTotal,selfPassesOmitted:selfPasses,
  source:"Centros ponderados de acciones con balón del partido completo; relaciones de pase hasta primera sustitución"};
}
w.FA360PassPitch=Object.freeze({build,centroid,validGrid});
})(typeof window!=="undefined"?window:globalThis);
