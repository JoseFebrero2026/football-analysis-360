/* FA360 | Historial de jugadores ISL 2024/25–2026/27.
 * Identidad persistente de PitchAPI; no depende del catálogo de clubes actual.
 * Datos de partidos guardados, sin consultas ni publicación de payloads.
 */
(function(root){
"use strict";
const LEAGUE="l_1qpFVw", SEASONS=Object.freeze(["2024/25","2025/26","2026/27"]);
const finite=Number.isFinite,integer=v=>Number.isSafeInteger(v)&&v>=0;
const text=v=>typeof v==="string"&&v.trim().length>0;
const pid=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{6}$/.test(v);
const tid=v=>typeof v==="string"&&/^t_[A-Za-z0-9]{6}$/.test(v);
const mid=v=>typeof v==="string"&&/^m_[A-Za-z0-9]{6}$/.test(v);
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&finite(Date.parse(v))&&new Date(v+"T00:00:00Z").toISOString().slice(0,10)===v;
const season=v=>{if(typeof v!=="string")return null;const m=v.match(/^(\d{4})[/-](\d{2}|\d{4})$/);if(!m)return null;const y=Number(m[1])+1;if(m[2]!==String(y)&&m[2]!==String(y).slice(-2))return null;const s=m[1]+"/"+String(y).slice(-2);return SEASONS.includes(s)?s:null};
const METRICS=Object.freeze([
 {key:"goals",label:"Goles",family:"players",path:"goals",unit:"count"},
 {key:"assists",label:"Asistencias",family:"players",path:"assists",unit:"count"},
 {key:"shots",label:"Remates",family:"players",path:"total_shots",unit:"count"},
 {key:"shots_on_target",label:"A portería",family:"players",path:"ShotsOnTarget",unit:"count"},
 {key:"xg",label:"xG",family:"players",path:"expected_goals",unit:"decimal"},
 {key:"passes_completed",label:"Pases completados",family:"players",path:"accurate_passes",unit:"count"},
 {key:"passes_attempted",label:"Pases intentados",family:"players",path:"accurate_passes",part:"total",unit:"count"},
 {key:"chances_created",label:"Ocasiones creadas",family:"players",path:"chances_created",unit:"count"},
 {key:"recoveries",label:"Recuperaciones",family:"players",path:"recoveries",unit:"count"},
 {key:"interceptions",label:"Intercepciones",family:"players",path:"interceptions",unit:"count"},
 {key:"tackles",label:"Entradas",family:"players",path:"matchstats.headers.tackles",unit:"count"},
 {key:"progressive_passes",label:"Pases progresivos",family:"advancedPlayers",path:"passing.progressive_passes",unit:"count"},
 {key:"progressive_carries",label:"Conducciones progresivas",family:"advancedPlayers",path:"carrying.progressive_carries",unit:"count"},
 {key:"xt",label:"xT",family:"advancedPlayers",path:"possession_value.xt_total",unit:"signed"},
 {key:"vaep",label:"VAEP",family:"advancedPlayers",path:"possession_value.vaep_total",unit:"signed"}
]);
const validValue=(v,unit)=>unit==="count"?integer(v):finite(v)&&(unit==="signed"||v>=0);
const get=(o,p)=>p.split(".").reduce((v,k)=>v?.[k],o);
function statMap(p){
 const map=new Map(),bad=new Set();
 for(const group of p?.stats||[])for(const v of Object.values(group?.stats||{})){
  if(!text(v?.key)||!v.stat)continue;
  const old=map.get(v.key);if(old&&(old.value!==v.stat.value||old.total!==v.stat.total||old.type!==v.stat.type))bad.add(v.key);
  map.set(v.key,v.stat);
 }
 for(const key of bad)map.delete(key);return map;
}
function supports(competition,m){
 const s=season(competition?.season);
 return Boolean(competition?.league_id===LEAGUE&&s&&m?.status==="finished"&&mid(m.match_id)&&date(m.match_date)&&tid(m.home_team_id)&&tid(m.away_team_id)&&m.home_team_id!==m.away_team_id&&text(m.home_team_name)&&text(m.away_team_name)&&(m.league_id==null||m.league_id===LEAGUE)&&(m.season==null||season(m.season)===s));
}
const ROLE_LABELS=Object.freeze({GK:"Portería",DEF:"Defensa",MID:"Centrocampo",ATT:"Ataque",MIXED:"Varias líneas",UNKNOWN:"Sin línea confirmada"});
function nominalRoles(block,match){
 const roles=new Map(),p=block?.payload;
 if(!p||p.match_id!==match.match_id)return roles;
 for(const side of ["home","away"]){
  const l=p[side],teamId=match[side+"_team_id"];
  if(l?.confirmed!==true||!Array.isArray(l.starters)||l.starters.length!==11||typeof l.formation!=="string"||!/^\d(?:-\d){1,4}$/.test(l.formation)||p[side+"_team"]?.id!==teamId)continue;
  const ids=new Set(),lines=new Map();
  if(!l.starters.every(x=>{if(!pid(x?.player_id)||ids.has(x.player_id)||!finite(x.pitch_x)||x.pitch_x<0||x.pitch_x>1)return false;ids.add(x.player_id);const row=lines.get(x.pitch_x)||[];row.push(x.player_id);lines.set(x.pitch_x,row);return true}))continue;
  const groups=[...lines.entries()].sort((a,b)=>a[0]-b[0]).map(x=>x[1]),expected=[1,...l.formation.split("-").map(Number)];
  if(groups.length!==expected.length||groups.some((g,i)=>g.length!==expected[i]))continue;
  for(let i=0;i<groups.length;i++)for(const id of groups[i]){
   if(roles.has(id)){roles.delete(id);continue}
   roles.set(id,{teamId,role:i===0?"GK":i===1?"DEF":i===groups.length-1?"ATT":"MID",formation:l.formation});
  }
 }
 return roles;
}
function roleSummary(rows){
 const played=rows.filter(r=>r.appearance),known=played.filter(r=>r.nominalRole),roles=[...new Set(known.map(r=>r.nominalRole))];
 return {role:roles.length===1?roles[0]:roles.length>1?"MIXED":"UNKNOWN",observed:known.length,appearances:played.length};
}
function normalize(doc){
 const m=doc?.match,s=season(doc?.competition?.season);
 if(doc?.format!=="fa360-historical-export"||doc.version!=="1.0"||!supports(doc.competition,m)||!Array.isArray(doc.blocks))throw Error("Partido, competición o temporada incompatible");
 const selected=new Map(),issues=[];
 for(const b of doc.blocks){
  if(!["players","advancedPlayers","lineups"].includes(b?.data_type))continue;
  if(b.match_id!==m.match_id||selected.has(b.data_type)||b.source!=null&&b.source!=="PitchAPI")throw Error("Bloque individual duplicado o ajeno al partido");
  selected.set(b.data_type,b);
 }
 const maps=new Map(),coverage={};
 for(const family of ["players","advancedPlayers"]){
  const b=selected.get(family),rows=family==="players"?b?.payload:b?.payload?.players;
  if(!Array.isArray(rows)||!rows.length||(family==="advancedPlayers"&&b.payload.match_id!=null&&b.payload.match_id!==m.match_id)){coverage[family]=false;continue}
  const out=new Map();let invalid=false;
  for(const p of rows){
   const id=p?.player?.id;
   if(!pid(id)||!text(p.player.name)||![m.home_team_id,m.away_team_id].includes(p.team_id)||out.has(id)||(family==="players"&&!Array.isArray(p.stats))){invalid=true;break}
   out.set(id,p);
  }
  if(invalid){coverage[family]=false;issues.push(family+": identidades inválidas o duplicadas");continue}
  maps.set(family,out);coverage[family]=true;
 }
 const base=maps.get("players")||new Map(),adv=maps.get("advancedPlayers")||new Map(),rows=[],roles=nominalRoles(selected.get("lineups"),m);
 for(const id of new Set([...base.keys(),...adv.keys()])){
  const a=base.get(id),b=adv.get(id);
  if(a&&b&&a.team_id!==b.team_id){issues.push("Identidad con equipo discordante: "+id);continue}
  const p=a||b,clubId=p.team_id,clubName=m[clubId===m.home_team_id?"home_team_name":"away_team_name"],stats=statMap(a);
  const minutes=stats.get("minutes_played")?.value,advancedMinutes=b?.minutes_played;
  const mins=integer(minutes)?minutes:null,advMins=integer(advancedMinutes)?advancedMinutes:null;
  const values={};
  for(const metric of METRICS){
   const raw=metric.family==="players"?stats.get(metric.path)?.[metric.part||"value"]:get(b,metric.path);
   values[metric.key]=validValue(raw,metric.unit)?raw:null;
  }
  if(values.passes_attempted!=null&&values.passes_completed!=null&&values.passes_completed>values.passes_attempted){values.passes_attempted=null;values.passes_completed=null;issues.push("Pases completados superiores a intentados: "+id)}
  rows.push({playerId:"PitchAPI:"+id,providerPlayerId:id,name:p.player.name,clubId,clubName,season:s,matchId:m.match_id,matchDate:m.match_date,positionId:a?.player?.position_id??null,nominalRole:roles.get(id)?.teamId===clubId?roles.get(id).role:null,minutes:mins,advancedMinutes:advMins,appearance:mins>0||advMins>0,values,source:"PitchAPI",sourceState:{players:selected.get("players")?.validation_status??null,advancedPlayers:selected.get("advancedPlayers")?.validation_status??null},connectorVersions:{players:selected.get("players")?.connector_version??null,advancedPlayers:selected.get("advancedPlayers")?.connector_version??null},fetchedAt:{players:selected.get("players")?.fetched_at??null,advancedPlayers:selected.get("advancedPlayers")?.fetched_at??null}});
 }
 return {matchId:m.match_id,season:s,matchDate:m.match_date,homeTeamId:m.home_team_id,awayTeamId:m.away_team_id,coverage,rows,issues};
}
function summarize(rows,minMinutes=450){
 if(!integer(minMinutes))throw Error("Mínimo de minutos inválido");
 const played=rows.filter(r=>r.appearance),metrics={};
 for(const m of METRICS){
  const minKey=m.family==="players"?"minutes":"advancedMinutes";
  const observed=played.filter(r=>integer(r[minKey])&&r[minKey]>0&&validValue(r.values[m.key],m.unit));
  const minutes=observed.reduce((n,r)=>n+r[minKey],0),value=observed.length?observed.reduce((n,r)=>n+r.values[m.key],0):null;
  const complete=played.length>0&&observed.length===played.length;
  metrics[m.key]={value,observedMatches:observed.length,appearanceMatches:played.length,minutes,complete,per90:complete&&minutes>=Math.max(1,minMinutes)?90*value/minutes:null,family:m.family,versions:[...new Set(observed.map(r=>r.connectorVersions[m.family]))]};
 }
 const totals=key=>{const x=played.filter(r=>integer(r[key]));return {value:x.length?x.reduce((n,r)=>n+r[key],0):null,known:x.length,expected:played.length}};
 return {appearances:played.length,records:rows.length,nominalRole:roleSummary(rows),minutes:totals("minutes"),advancedMinutes:totals("advancedMinutes"),metrics};
}
function build(docs,minMinutes=450){
 if(!Array.isArray(docs))throw Error("Lista de exportaciones requerida");
 const matches=new Map(),players=new Map();
 for(const d of docs){
  const x=normalize(d),key=x.season+"|"+x.matchId;
  if(matches.has(key))throw Error("Partido duplicado: "+key);
  matches.set(key,x);
  for(const r of x.rows){
   if(!players.has(r.playerId))players.set(r.playerId,[]);
   players.get(r.playerId).push(r);
  }
 }
 const profiles=[];
 for(const [id,rows] of players){
  rows.sort((a,b)=>a.matchDate.localeCompare(b.matchDate)||a.matchId.localeCompare(b.matchId));
  const seasons=SEASONS.map(s=>{
   const rr=rows.filter(r=>r.season===s),clubs=new Map();
   for(const r of rr){if(!clubs.has(r.clubId))clubs.set(r.clubId,[]);clubs.get(r.clubId).push(r)}
   return {season:s,...summarize(rr,minMinutes),clubs:[...clubs].map(([clubId,cc])=>({clubId,clubName:cc.at(-1).clubName,firstObserved:cc[0].matchDate,lastObserved:cc.at(-1).matchDate,...summarize(cc,minMinutes)}))};
  });
  const last=rows.at(-1);
  profiles.push({id,providerPlayerId:last.providerPlayerId,name:last.name,aliases:[...new Set(rows.map(r=>r.name))],lastObservedClub:last.clubName,lastObservedDate:last.matchDate,lastObservedSeason:last.season,positionId:[...rows].reverse().find(r=>r.positionId!=null)?.positionId??null,seasons,rows});
 }
 profiles.sort((a,b)=>a.name.localeCompare(b.name,"es")||a.id.localeCompare(b.id));
 return {schema:"fa360.isl-player-history-v1",provider:"PitchAPI",seasons:SEASONS,profiles,coverage:SEASONS.map(s=>{const x=[...matches.values()].filter(m=>m.season===s);return {season:s,matches:x.length,players:x.filter(m=>m.coverage.players).length,advancedPlayers:x.filter(m=>m.coverage.advancedPlayers).length}}),issues:[...matches.values()].flatMap(x=>x.issues.map(issue=>({matchId:x.matchId,issue})))};
}
function compareProfiles(a,sa,b,sb,key,minMinutes=450){
 const metric=METRICS.find(m=>m.key===key),left=a?.seasons?.find(s=>s.season===sa),right=b?.seasons?.find(s=>s.season===sb);
 const reject=reason=>({ok:false,reason});
 if(!metric||!left||!right||!integer(minMinutes)||!a.id?.startsWith("PitchAPI:")||!b.id?.startsWith("PitchAPI:"))return reject("Selecciona dos muestras válidas del mismo proveedor.");
 if(a.id===b.id&&sa===sb)return reject("Selecciona jugadores o temporadas diferentes.");
 const x=left.metrics[key],y=right.metrics[key],same=a.id===b.id;
 if(!x?.complete||!y?.complete||!finite(x.per90)||!finite(y.per90)||x.minutes<Math.max(1,minMinutes)||y.minutes<Math.max(1,minMinutes))return reject("Cobertura o minutos insuficientes para esta métrica.");
 if(x.family!==y.family||x.family!==metric.family)return reject("Bloques estadísticos distintos.");
 if(x.versions.length!==1||y.versions.length!==1||!text(x.versions[0])||x.versions[0]!==y.versions[0])return reject("Versiones del conector distintas o no documentadas.");
 const l=left.nominalRole,r=right.nominalRole,known=v=>["GK","DEF","MID","ATT"].includes(v?.role)&&v.observed>0;
 if(!same&&(!known(l)||!known(r)||l.role!==r.role))return reject("Los jugadores no tienen la misma línea nominal confirmada en las muestras elegidas.");
 return {ok:true,metric:key,label:metric.label,left:x.per90,right:y.per90,totals:[x.value,y.value],minutes:[x.minutes,y.minutes],matches:[x.observedMatches,y.observedMatches],roles:[l.role,r.role],roleCoverage:[l.observed+"/"+l.appearances,r.observed+"/"+r.appearances],seasons:[sa,sb],version:x.versions[0],samePlayer:same,warning:(!known(l)||!known(r)||l.role!==r.role)?"Cambio o ausencia de línea nominal: evolución descriptiva, no comparación posicional.":"Línea nominal de alineaciones confirmadas; no acredita el rol dinámico."};
}
const api=Object.freeze({SEASONS,METRICS,ROLE_LABELS,season,supports,nominalRoles,normalize,summarize,build,compareProfiles});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360PlayerHistory=api;
})(typeof globalThis!=="undefined"?globalThis:this);