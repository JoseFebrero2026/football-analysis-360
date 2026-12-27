import {validateRecovered,addRecovered,agrees} from './isl-recovered-grids.js?v=1227';
import {reviewModel,validateReview} from './isl-transition-review.js?v=209i';
// The dashboard owns the selected result rows. Never fill a missing match
// with an older one from the spatial catalogue.
import {buildSpatialSelectionIndex,selectSpatialMatches,aggregateSpatialSelection} from './multi-match-spatial-engine.js?v=1227';
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from './isl-player-map-catalog.js';
import {validateMatchStudyCatalog} from './match-study-catalog.js';
import {validateAdvancedSpatial,enrichSpatialSelection,attackingThirdLaneActivity} from './isl-advanced-spatial-engine.js?v=1227';
import {shotSet} from './isl-shot-filter.js?v=209i';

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
    m.path!=='./data/verified/isl-advanced-spatial-2026-12-16.json'||m.coverage?.matches!==53||m.sourceArtifactId!==16943321421||!/^[a-f0-9]{64}$/.test(m.sha256))throw Error('Lote incompatible');
 return validateAdvancedSpatial(await read(m.path,m.sha256));
}
const supplements=[
 [17878461601,'aaffb67deb0231760295d44877a3a1a8c13e923c3066ec543a58eacedaf62880'],
 [17878327480,'c011b28bf8419c1c392d9b8ba8afc5557dd27913c6368c322caf7b3a0d123b81']
];
const locationOf=id=>'./data/verified/isl-spatial-'+id+'.json';
export function extendSpatial(base,grids,docs,phases){
 const matches=base.matches.slice(),recovered=grids.slice();
 const expected=new Set(phases.filter(f=>f.events).map(f=>f.id));
 for(const [i,d] of docs.entries()){
  if(d.schema!=='fa360.isl-supplement-v1'||d.artifact!==supplements[i][0])throw Error('Lote ISL inesperado');
  const rows=validateRecovered({...d,schema:'fa360.isl-recovered-v1',matches:d.matches.map(m=>({...m,provider:m.providerMatchId}))});
  for(const m of rows){
   const f=phases.find(g=>g.id===m.id);
   if(!expected.delete(m.id)||!agrees(m,m)||m.date!==f.date||
    !f.sides.every((s,j)=>s.team===m.sides[j].club&&s.gf===m.score[j]&&
     s.shots===m.shots.filter(e=>!e.ownGoal&&e.teamId===s.team).length)||
    !m.shots.every(e=>['G','O','M','L','B','S'].includes(e.flag)))throw Error('Partido sin conciliar');
   matches.push({...m,supplementPath:locationOf(d.artifact)});
   recovered.push(m);
  }
 }
 if(expected.size||new Set(matches.map(m=>m.providerMatchId)).size!==62)throw Error('Cobertura ISL inesperada');
 const coverage={matches:62,teamNetworks:124,shots:1791,links:8174,unlocatedNodes:4};
 return {advanced:validateAdvancedSpatial({...base,matches,coverage,supplement:'2026-12-26'}),recovered};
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
 const model=aggregateSpatialSelection({selection,mapCatalog,studyCatalog,mapEvidence,groupReviewedPlayers:true});
 const result=enrichSpatialSelection(model,advanced);
 const byId=new Map(advanced?.matches.map(m=>[m.id,m])||[]);
 const shots=new Map(result.shotsFor.matchIds.flatMap(id=>byId.get(id).shots.map(s=>[id+':'+s.id,s])));
 // Preserve the verified event classifications for the set-piece filter.
 for(const group of [result.shotsFor,result.shotsAgainst]){
  for(const event of group.events){
   const source=shots.get(event.id);
   event.situation=source?.situation;
  }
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
// One verified archive for both the team dashboard and the full study.
const optional=p=>p.catch(()=>null);
export async function loadSpatialEvidence(){
 const [base,previous,phases,batch]=await Promise.all([
  optional(memo('events',advancedBatch)),
  optional(memo('recovered',async()=>validateRecovered(await read('./data/verified/isl-recovered-grids-2026-12-25.json',
   'dba300de685fce06f4d191a7e0f5242edf6a1a48d6b943cd2227af2b9186ac66')))),
  optional(memo('phases',async()=>validatePhases(await read('./data/verified/isl-team-phases-2026-12-22.json')))),
  optional(memo('supplements',()=>Promise.all(supplements.map(([id,hash])=>read(locationOf(id),hash)))))
 ]);
 // The seven recovered maps are independent of the two newer exports.
 const merged=base&&batch&&phases&&await optional(memo('extended',async()=>extendSpatial(base,[],batch,phases)));
 return {advanced:merged?.advanced||base,recovered:[...(previous||[]),...(merged?.recovered||[])],
  phases,complete:Boolean(merged&&previous)};
}
export async function loadTactics(input){
 const [mapCatalog,studyCatalog,review,{advanced,recovered,phases,complete}]=await Promise.all([
  optional(memo('maps',async()=>validatePlayerMapCatalog(await read('./data/verified/isl-player-map-catalog.json')))),
  optional(memo('studies',async()=>validateMatchStudyCatalog(await read('./data/verified/isl-match-study-catalog.json')))),
  optional(memo('review',async()=>validateReview(await read('./data/verified/isl-transition-review-2026-12-22.json')))),
  loadSpatialEvidence()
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
 // Preserve the calendar keys internally, but share stable match-centre IDs
 // so links also work when the other view falls back to archived reports.
 model.selection.studyKeys=model.covered.map(row=>{
  if(!row.spatial)return row.key;
  const match=advanced.matches.find(m=>m.date===row.date&&m.home.id===row.homeId&&m.away.id===row.awayId);
  return match?.id||row.key;
 });
 model.documented=documentedFixtures(input,mapCatalog,advanced,recovered||[]);
 attachPhases(model,phases||[]);
 model.review=reviewModel(model,review||[]);
 model.failed=!complete||!review||!phases||!advanced||!mapCatalog||!studyCatalog||resolved.some(j=>j.status==='rejected');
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
  studyFrom:'piloto-isl',mode:selection.mode,matches:(selection.studyKeys||selection.matchKeys).join(','),lang:language});
}
