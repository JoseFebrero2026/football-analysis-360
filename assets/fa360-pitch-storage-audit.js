/* FA360 | Auditoria de exportaciones de solo lectura de PitchAPI.
   Inspeccion local; no autentica, consulta ni publica datos.
   Estados de estructura no equivalen a validacion estadistica. */
(function(root){
"use strict";
const targets=[
 ["m_3iIr91",194639,"2026-10-14","Punjab FC","Odisha FC",2,1],
 ["m_3KhNX0",194641,"2026-10-17","Inter Kashi","Odisha FC",1,1],
 ["m_2jOcWo",194647,"2026-10-24","Odisha FC","Northeast United FC",0,0],
 ["m_2yiD4P",194658,"2026-11-05","Mohun Bagan SG","Odisha FC",3,2],
 ["m_4Kj4n3",194673,"2026-12-04","Odisha FC","Bengaluru FC",1,2]
];
const types=["stats","lineups","players","shots","heatmaps","network","advanced","advancedPlayers","momentum"];
const norm=s=>typeof s==="string"?s.trim().replace(/\s+/g," ").toLowerCase().replace("mohun bagan super giant","mohun bagan sg").replace(/^inter kashi fc$/,"inter kashi"):"";
const coord=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=0&&x<=105&&y>=0&&y<=68;
const int=n=>Number.isSafeInteger(n)&&n>=0;
const record=x=>x!==null&&typeof x==="object"&&!Array.isArray(x);
const invalid=reason=>({state:"invalid",reason});
function auditShots(m,p){
 if(!record(p)||p.match_id!==m.match_id||!Array.isArray(p.periods)||!p.periods.length)return invalid("Identidad o periodos incompatibles");
 const ids=new Set(),periods=new Set(),sides=new Map([[m.home_team_id,{shots:0,coordinates:0,xgKnown:0,goals:0}],[m.away_team_id,{shots:0,coordinates:0,xgKnown:0,goals:0}]]);
 let ownGoals=0;
 for(const period of p.periods){
  if(typeof period?.period!=="string"||periods.has(period.period)||!Array.isArray(period.shots))return invalid("Periodo invalido o duplicado");periods.add(period.period);
  for(const s of period.shots){
   if(typeof s?.id!=="string"||!s.id||ids.has(s.id)||!sides.has(s.team_id))return invalid("Remate duplicado, sin ID o ajeno al partido");ids.add(s.id);
   if(s.is_own_goal!=null&&typeof s.is_own_goal!=="boolean")return invalid("Indicador de autogol incompatible");
   if(s.is_own_goal===true){ownGoals++;continue}
   const side=sides.get(s.team_id);side.shots++;if(coord(s.x,s.y))side.coordinates++;if(Number.isFinite(s.expected_goals)&&s.expected_goals>=0&&s.expected_goals<=1)side.xgKnown++;if(s.event_type==="Goal")side.goals++;
  }
 }
 const home=sides.get(m.home_team_id),away=sides.get(m.away_team_id);
 const noCoordinates=home.shots+away.shots-home.coordinates-away.coordinates;
 return {state:ids.size===0?"empty_sample":noCoordinates?"partial":"structure_ok",home,away,ownGoals,shotRecords:ids.size,note:"Rango 105x68 del modelo previo; cotejar recuentos y orientacion antes de dibujar."};
}
function auditHeat(m,p){
 if(!record(p)||(p.match_id!=null&&p.match_id!==m.match_id)||p.grid?.frame!=="acting_ltr"||!int(p.grid.length)||!int(p.grid.width)||p.grid.length<1||p.grid.width<1||p.grid.length>100||p.grid.width>100||!Array.isArray(p.teams))return invalid("Rejilla o marco espacial no compatible");
 const sides=new Set([m.home_team_id,m.away_team_id]),seen=new Set(),L=p.grid.length,W=p.grid.width;
 const inspect=x=>{if(!Array.isArray(x?.cells))return null;const keys=new Set();let total=0;for(const c of x.cells){if(!Array.isArray(c)||c.length!==3||!c.every(int)||c[0]>=L||c[1]>=W)return null;const k=c[0]+":"+c[1];if(keys.has(k))return null;keys.add(k);total+=c[2]}return {cells:keys.size,actions:total,declared:x.actions??null}};
 const teams=[];for(const t of p.teams){const id=t?.team?.id,c=inspect(t);if(!sides.has(id)||seen.has(id)||!c)return invalid("Mapa colectivo incompatible");seen.add(id);teams.push({team:id,...c})}
 const players=[];const ps=new Set();if(p.players!=null&&!Array.isArray(p.players))return invalid("Mapas individuales incompatibles");for(const t of p.players||[]){const id=t?.player?.id,team=t?.team?.id,k=team+"|"+id,c=inspect(t);if(typeof id!=="string"||!id||!sides.has(team)||ps.has(k)||!c)return invalid("Mapa individual incompatible");ps.add(k);players.push({player:id,team,...c})}
 return {state:teams.length===2&&teams.every(t=>t.actions>0)?"structure_ok":"partial",grid:{length:L,width:W,frame:p.grid.frame},teams,players:players.length,note:"Densidad de acciones con balon; no tracking."};
}
function auditNetwork(m,p){
 if(!record(p)||(p.match_id!=null&&p.match_id!==m.match_id)||!Array.isArray(p.networks)||!p.networks.length)return invalid("Redes no disponibles");
 const sides=new Set([m.home_team_id,m.away_team_id]),seen=new Set(),networks=[];
 for(const n of p.networks){
  const team=n?.team?.id;if(!sides.has(team)||seen.has(team)||!Array.isArray(n.nodes)||!Array.isArray(n.edges))return invalid("Equipo o red incompatible");seen.add(team);
  const nodes=new Set(),edges=new Set();let passes=0;
  for(const v of n.nodes){const id=v?.player?.id;if(typeof id!=="string"||!id||nodes.has(id)||!coord(v.avg_x,v.avg_y))return invalid("Nodo invalido o duplicado");nodes.add(id)}
  for(const e of n.edges){const from=e?.from?.id,to=e?.to?.id,k=from+"|"+to;if(!nodes.has(from)||!nodes.has(to)||from===to||edges.has(k)||!int(e.passes))return invalid("Conexion invalida, duplicada o sin nodo");edges.add(k);passes+=e.passes}
  networks.push({team,nodes:nodes.size,edges:edges.size,passes,window:n.window??null});
 }
 return {state:networks.length===2&&networks.every(n=>n.nodes>0&&n.passes>0)?"structure_ok":"partial",networks,note:"Origen medio de pase; respetar ventana y orientacion del proveedor."};
}
function auditBlock(m,b){
 if(!b)return {state:"missing"};
 if(b.match_id!==m.match_id||!types.includes(b.data_type)||(b.source!=null&&b.source!=="PitchAPI"))return invalid("Identidad del bloque incompatible");
 const p=b.payload;if((!record(p)&&!Array.isArray(p))||Object.keys(p).length===0)return {state:"empty_payload"};
 if(record(p)&&p.match_id!=null&&p.match_id!==m.match_id)return invalid("Payload ajeno al partido");
 const result=b.data_type==="shots"?auditShots(m,p):b.data_type==="heatmaps"?auditHeat(m,p):b.data_type==="network"?auditNetwork(m,p):{state:"present_unreviewed",keys:Object.keys(p).slice(0,20)};
 return {...result,validation_status:b.validation_status??null,fetched_at:b.fetched_at??null};
}
function auditExports(docs){
 if(!Array.isArray(docs))throw Error("Se requiere una lista de exportaciones");
 const byId=new Map();
 for(const d of docs){
  const m=d?.match,t=targets.find(t=>t[0]===m?.match_id);
  if(d?.format!=="fa360-historical-export"||d.version!=="1.0"||d.competition?.league_id!=="l_1qpFVw"||d.competition?.season!=="2026/2027"||!t||m.status!=="finished"||m.match_date!==t[2]||norm(m.home_team_name)!==norm(t[3])||norm(m.away_team_name)!==norm(t[4])||m.score_home!==t[5]||m.score_away!==t[6]||!/^t_[A-Za-z0-9]{6}$/.test(m.home_team_id)||!/^t_[A-Za-z0-9]{6}$/.test(m.away_team_id)||m.home_team_id===m.away_team_id||!Array.isArray(d.blocks)||byId.has(t[0]))throw Error("Exportacion incompatible, duplicada o fuera de temporada");
  const blocks=new Map();for(const b of d.blocks){if(!types.includes(b?.data_type)||blocks.has(b.data_type)||b.match_id!==m.match_id)throw Error("Bloque ajeno o duplicado");blocks.set(b.data_type,b)}
  byId.set(t[0],Object.fromEntries(types.map(k=>[k,auditBlock(m,blocks.get(k))])));
 }
 return {schema:"fa360.odisha.storage-audit-v1",matches:targets.map(t=>({id:t[0],official:t[1],date:t[2],home:t[3],away:t[4],blocks:byId.get(t[0])||Object.fromEntries(types.map(k=>[k,{state:"missing"}]))})),note:"Auditoria estructural local; no permiso de redistribucion ni verificacion visual."};
}
const api=Object.freeze({auditExports,auditBlock,auditShots,auditHeat,auditNetwork});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360PitchStorageAudit=api;
})(typeof globalThis!=="undefined"?globalThis:this);