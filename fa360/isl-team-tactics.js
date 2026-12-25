import {validateRecovered,addRecovered,agrees} from './isl-recovered-grids.js';
import {reviewModel,validateReview} from './isl-transition-review.js?v=209h';
// The dashboard owns the selected result rows. Never fill a missing match
// with an older one from the spatial catalogue.
import {buildSpatialSelectionIndex,selectSpatialMatches,aggregateSpatialSelection} from './multi-match-spatial-engine.js';
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from './isl-player-map-catalog.js';
import {validateMatchStudyCatalog} from './match-study-catalog.js';
import {validateAdvancedSpatial,enrichSpatialSelection,attackingThirdLaneActivity} from './isl-advanced-spatial-engine.js';
import {shotSet} from './isl-shot-filter.js';

import {validatePhases,attachPhases,setPiece,fastBreak} from './isl-phases.js';
const files=new Map();
function memo(key,load){
 if(!files.has(key))files.set(key,load().catch(error=>{files.delete(key);throw error}));
 return files.get(key);
}
async function read(path,hash){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),16000);
 try{
  const response=await fetch(path,{signal:controller.signal,cache:'no-cache'});
  if(!response.ok)throw Error('HTTP '+response.status);
  if(!hash)return await response.json();
  const bytes=await response.arrayBuffer();
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  if([...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Archivo modificado');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
 }finally{clearTimeout(timer)}
}
async function advancedBatch(){
 const m=await read('./data/verified/isl-advanced-spatial-current.json');
 if(m.schema!=='fa360.isl-advanced-spatial-manifest-v1'||m.competition!=='IND_1_super-league'||m.season!=='2026/27'||
    m.path!=='./data/verified/isl-advanced-spatial-2026-12-16.json'||m.sourceArtifactId!==16943321421||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Lote incompatible');
 return validateAdvancedSpatial(await read(m.path,m.sha256));
}
export function selectedRows({results,team,games,mapCatalog,studyCatalog}){
 const index=buildSpatialSelectionIndex({results,mapCatalog,studyCatalog});
 const keys=games.map(({match:m})=>{
  const row=index.matches.find(r=>r.date===m.date&&r.homeId===String(m.home_id)&&r.awayId===String(m.away_id));
  if(!row||row.kind!=='played'||row.score[0]!==m.home_goals||row.score[1]!==m.away_goals)throw Error('Identidad de partido incompatible');
  return row.key;
 });
 const selection=selectSpatialMatches(index,{team,mode:keys.length===1?'single':'selected',matchKeys:keys});
 if(!selection.teamId||!keys.length||keys.length!==selection.count)throw Error('Muestra no válida');
 return selection;
}
export function compose({selection,mapCatalog,studyCatalog,mapEvidence,advanced}){
 const model=aggregateSpatialSelection({selection,mapCatalog,studyCatalog,mapEvidence});
 const result=enrichSpatialSelection(model,advanced);
 const byId=new Map(advanced?.matches.map(m=>[m.id,m])||[]);
 const shots=new Map(result.shotsFor.matchIds.flatMap(id=>byId.get(id).shots.map(s=>[id+':'+s.id,s])));
 // Preserve the verified event classifications for the set-piece filter.
 for(const group of [result.shotsFor,result.shotsAgainst]){
  for(const event of group.events)event.situation=shots.get(event.id)?.situation;
 }
 const lanes=attackingThirdLaneActivity(result.heat);
 // PitchAPI's Y origin is at the bottom. High Y is the left wing facing right.
 result.lanes=lanes?.total?{counts:lanes.counts.slice().reverse(),total:lanes.total}:null;
 result.covered=selection.matches.map(row=>{
  const spatial=advanced?.matches.find(m=>m.date===row.date&&m.home.id===row.homeId&&m.away.id===row.awayId);
  const verified=!!spatial&&result.shotsFor.matchIds.includes(spatial.id);
  return {...row,grid:result.heat.matchIds.includes(row.mapId),spatial:verified,
   sourceUrl:verified?spatial.sourceUrl:row.map?.provenance?.sourceUrl||row.sourceUrl};
 });
 return result;
}
// Offer documented alternatives explicitly. A late result without coordinates
// stays selected until the analyst chooses a different match.
export function documentedFixtures(input,mapCatalog,advanced,recovered=[]){
 if(!advanced||!mapCatalog)return [];
 return input.results.matches.filter(r=>{
  if(![String(r.home_id),String(r.away_id)].includes(input.team))return false;
  const m=advanced.matches.find(item=>item.date===r.date&&item.home.id===String(r.home_id)&&item.away.id===String(r.away_id));
  if(!m||m.score[0]!==r.home_goals||m.score[1]!==r.away_goals||r.sourceMatchId&&r.sourceMatchId!==m.id)return false;
  return recovered.some(f=>agrees(f,m))||mapCatalog.matches.some(entry=>entry.id===m.id&&entry.date===m.date&&entry.providerMatchId===m.providerMatchId&&
   entry.teams[0].islClubId===m.home.id&&entry.teams[1].islClubId===m.away.id&&entry.score.every((v,i)=>v===m.score[i]));
 }).sort((a,b)=>b.date.localeCompare(a.date));
}
export async function loadTactics(input){
 const optional=p=>p.catch(()=>null);
 const [mapCatalog,studyCatalog,advanced,recovered,review,phases]=await Promise.all([
  optional(memo('maps',async()=>validatePlayerMapCatalog(await read('./data/verified/isl-player-map-catalog.json')))),
  optional(memo('studies',async()=>validateMatchStudyCatalog(await read('./data/verified/isl-match-study-catalog.json')))),
  optional(memo('events',advancedBatch)),
  optional(memo('recovered',async()=>validateRecovered(await read('./data/verified/isl-recovered-grids-2026-12-25.json')))),
  optional(memo('review',async()=>validateReview(await read('./data/verified/isl-transition-review-2026-12-22.json')))),
  optional(memo('phases',async()=>validatePhases(await read('./data/verified/isl-team-phases-2026-12-22.json'))))
 ]);
 const selection=selectedRows({...input,mapCatalog,studyCatalog});
 const mapEvidence={};
 const jobs=selection.matches.filter(r=>r.mapId&&!r.conflictReason).map(async row=>{
  const entry=mapCatalog.matches.find(item=>item.id===row.mapId);
  mapEvidence[entry.id]=await memo(entry.sha256,async()=>validatePlayerMapEvidence(await read(entry.path,entry.sha256),entry));
 });
 const resolved=await Promise.allSettled(jobs);
 const model=compose({selection,mapEvidence,mapCatalog,studyCatalog,advanced});
 addRecovered(model,recovered,advanced);
 model.documented=documentedFixtures(input,mapCatalog,advanced,recovered||[]);
 attachPhases(model,phases||[]);
 model.review=reviewModel(model,review||[]);
 model.failed=!recovered||!review||!phases||!advanced||!mapCatalog||!studyCatalog||resolved.some(j=>j.status==='rejected');
 return model;
}
export function filterShots(group,key){
 if(!group.available)return null;
 if(key==='target'){
  const rows=shotSet(group.events.filter(s=>!s.isl),true).rows;
  return rows&&rows.concat(group.events.filter(s=>s.isl&&s.onTarget));
 }
 if(key==='break')return group.events.filter(fastBreak);
 if(key==='set')return group.events.filter(setPiece);
 if(key==='corner')return group.events.filter(s=>s.situation==='FromCorner');
 return group.events;
}
export function shotPoint(event){
 return !Number.isFinite(event.x)||!Number.isFinite(event.y)||event.x<50?null:[(100-event.y)*6.8,(100-event.x)*10.5];
}
export function fullStudy(selection,language){
 return './analisis-partidos.html?'+new URLSearchParams({league:selection.competition,season:selection.season,team:selection.teamName,
  studyFrom:'piloto-isl',mode:selection.mode,matches:selection.matchKeys.join(','),lang:language});
}
