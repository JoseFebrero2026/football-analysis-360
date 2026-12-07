#!/usr/bin/env node
/* FA360 CSU9 · PitchAPI ISL 2026/27 · normalizador de evidencia
 * Ejecución: PITCHAPI_API_KEY=... node pipeline/pitchapi-isl.mjs /tmp/isl-2026-27.json
 * No descarga históricos, no registra secretos y no fabrica geometrías.
 * API docs: https://pitchapi.dev/docs ; licencia: https://pitchapi.dev/terms
 */
import {writeFile,mkdir} from "node:fs/promises";
import {dirname} from "node:path";
const API="https://api.pitchapi.dev/v1";
const key=process.env.PITCHAPI_API_KEY;
const output=process.argv[2]||"warehouse/pitchapi/isl-2026-27.json";
const season="2026/2027",leagueName="Indian Super League";
if(!key){console.error("Falta PITCHAPI_API_KEY en el entorno privado de CI.");process.exit(2);}
function list(v,keys){if(Array.isArray(v))return v;for(const k of keys)if(Array.isArray(v?.[k]))return v[k];return []}
function validNumber(x,min,max){return typeof x==="number"&&Number.isFinite(x)&&x>=min&&x<=max}
function teamId(x){return String(x?.id||x?.team?.id||x?.team_id||"")}
async function api(path,{optional=false}={}){
 const response=await fetch(API+path,{headers:{"X-API-KEY":key,"Accept":"application/json"}});
 if(response.status===404&&optional)return null;
 if(!response.ok){const body=await response.text().catch(()=>"");throw new Error("PitchAPI HTTP "+response.status+" "+path+" "+body.slice(0,160))}
 const obj=await response.json();if(obj?.error)throw new Error("PitchAPI "+obj.error.code+" "+path);
 return obj.data;
}
function shots(doc,homeId,awayId){
 if(!doc)return null;
 const found=new Map(),seen=new Set();
 function find(v,depth=0){
  if(v===null||typeof v!=="object"||seen.has(v)||depth>7)return;seen.add(v);
  if(Array.isArray(v)){for(const item of v)find(item,depth+1);return}
  if(v.team_id&&("x" in v)&&("y" in v)&&("event_type" in v)){
   const id=String(v.id||"");
   if([homeId,awayId].includes(String(v.team_id))&&id&&validNumber(v.x,0,105)&&validNumber(v.y,0,68)){
    found.set(id,{id,team_id:String(v.team_id),x:+(v.x/105*100).toFixed(4),
     y:+(v.y/68*100).toFixed(4),player_name:v.player?.name||null,
     goal:v.event_type==="Goal",xg:validNumber(v.expected_goals,0,1)?v.expected_goals:null});
   }
   return;
  }
  for(const [k,item]of Object.entries(v)){if(k!=="player"&&k!=="keeper")find(item,depth+1)}
 }
 find(doc);return {events:[...found.values()],coverage:found.size>0,reason:found.size?"Coordenadas de remate validadas":"Sin tiros con coordenadas reconocibles"};
}
function heat(doc,homeId,awayId){
 if(!doc)return null;
 const candidates=list(doc,["teams","team_heatmaps","heatmaps"]).filter(Boolean);
 const result={};
 for(const t of candidates){
  const id=teamId(t);if(![homeId,awayId].includes(id))continue;
  const grid=t.grid||t,frame=grid.frame||doc.grid?.frame||doc.frame;
  const cells=grid.cells||t.cells||grid.data||[];
  if(frame!=="acting_ltr"||!Array.isArray(cells)||!cells.every(c=>Array.isArray(c)&&c.length>=3&&
   Number.isInteger(c[0])&&c[0]>=0&&c[0]<16&&Number.isInteger(c[1])&&c[1]>=0&&c[1]<12&&validNumber(c[2],0,1e9)))continue;
  result[id]={cols:16,rows:12,frame,cells:cells.map(c=>[c[0],c[1],c[2]])};
 }
 return Object.keys(result).length?result:null;
}
function networks(doc,homeId,awayId){
 if(!doc)return null;
 const records=list(doc,["networks","teams","team_networks"]);
 const result={};
 for(const n of records){
  const id=teamId(n);if(![homeId,awayId].includes(id))continue;
  if(!Array.isArray(n.nodes)||!Array.isArray(n.edges))continue;
  const nodes=n.nodes.map(p=>{
   const playerId=String(p.player_id||p.player?.id||p.id||"");
   return {id:playerId,name:p.player?.name||p.name||playerId,
    x:validNumber(p.avg_x,0,105)?+(p.avg_x/105*100).toFixed(4):null,
    y:validNumber(p.avg_y,0,68)?+(p.avg_y/68*100).toFixed(4):null};
  }).filter(p=>p.id&&p.x!==null&&p.y!==null);
  const known=new Set(nodes.map(p=>p.id));
  const edges=n.edges.map(e=>({
   from:String(e.from_player_id||e.from?.id||e.from||e.source_player?.id||e.source||""),
   to:String(e.to_player_id||e.to?.id||e.to||e.target_player?.id||e.target||""),
   count:e.passes??e.count??e.pass_count??null
  })).filter(e=>known.has(e.from)&&known.has(e.to)&&validNumber(e.count,1,1e7));
  if(nodes.length&&edges.length)result[id]={nodes,edges,window:"hasta primera sustitución",receiver_rule:"inferido del siguiente evento"};
 }
 return Object.keys(result).length?result:null;
}
const catalog=await api("/leagues");
const leagues=list(catalog,["leagues","items","results"]);
const league=leagues.find(l=>String(l.name).toLowerCase()===leagueName.toLowerCase()&&
 (!l.country||/ind/i.test(typeof l.country==="string"?l.country:(l.country.name||l.country.code||"India"))));
if(!league?.id)throw new Error("La ISL no aparece identificada en el catálogo oficial PitchAPI.");
const matchesRaw=await api("/leagues/"+encodeURIComponent(league.id)+"/matches?season="+encodeURIComponent(season)+"&status=played");
const records=list(matchesRaw,["matches","items","results"]).filter(m=>["finished","complete","completed"].includes(String(m.status||"").toLowerCase()) ||
 (Number.isInteger(m.score_home)&&Number.isInteger(m.score_away)&&m.status!=="not_started"));
if(!records.length)throw Error("La consulta de temporada no devolvió partidos finalizados, no se escribirá un fichero vacío.");
const teamCatalog=new Map(),matches=[];
for(const m of records){
 const home=m.home_team||m.home,away=m.away_team||m.away;
 if(!home?.id||!away?.id||!home?.name||!away?.name||!/^m_[a-zA-Z0-9]{6}$/.test(m.id||""))continue;
 const date=String(m.date||m.time_utc||"").slice(0,10);if(!/^2026-\d\d-\d\d$|^2027-\d\d-\d\d$/.test(date))continue;
 for(const t of [home,away])teamCatalog.set(t.id,{id:t.id,name:t.name,image_url:typeof t.image_url==="string"&&/^https:\/\//.test(t.image_url)?t.image_url:null});
 const [shotRes,heatRes,netRes]=await Promise.allSettled([
  api("/matches/"+m.id+"/shots",{optional:true}),
  api("/matches/"+m.id+"/heatmaps",{optional:true}),
  api("/matches/"+m.id+"/advanced/network",{optional:true})
 ]);
 const parts=[shotRes,heatRes,netRes].map(x=>x.status==="fulfilled"?x.value:null);
 const warnings=[shotRes,heatRes,netRes].map((x,i)=>x.status==="rejected"?["shots","heatmaps","network"][i]+": "+x.reason.message:null).filter(Boolean);
 const shot=shots(parts[0],home.id,away.id),map=heat(parts[1],home.id,away.id),network=networks(parts[2],home.id,away.id);
 matches.push({id:m.id,date,home:home.name,away:away.name,
  home_id:home.id,away_id:away.id,
  score:[m.score_home??null,m.score_away??null],
  shots:shot?.coverage?shot.events:null,
  heatmaps:map,networks:network,
  coverage:{shots:!!shot?.coverage,heatmaps:!!map,passes:!!network,progressions:false},
  source_url:API+"/matches/"+m.id,warnings});
}
if(!matches.length)throw Error("No hay partidos con identificadores válidos. Se conservará el último archivo publicado.");
const now=new Date().toISOString();
const data={schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",season:"2026/27",
 updated_at:now,provider:"PitchAPI",league_id:league.id,
 source:{url:"https://pitchapi.dev/leagues/indian-super-league-india",terms:"https://pitchapi.dev/terms",
  permission:"redistribution_allowed_as_of_2026-11-29",access:"API key private / Github Actions"},
 team_catalog:[...teamCatalog.values()],matches,
 coverage_note:"Sin 2021/22. Heatmap 16×12; remates direccionales; red de pases hasta primera sustitución. Progresiones por carriles N/D: no se dispone de eventos individuales de progresión en endpoints evaluados."};
await mkdir(dirname(output),{recursive:true});
await writeFile(output,JSON.stringify(data,null,2)+"\n","utf8");
console.log(JSON.stringify({output,season,league:leagueName,finished:matches.length,
 teams:teamCatalog.size,shots:matches.filter(m=>m.coverage.shots).length,
 heatmaps:matches.filter(m=>m.coverage.heatmaps).length,
 networks:matches.filter(m=>m.coverage.passes).length,progressions:0,updated_at:now}));
