#!/usr/bin/env node
// Promote only eight ID-matched current-season action maps from the
// SHA256-verified GitHub Actions archive. Fail closed on any mismatch.
import fs from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {validatePlayerMapCatalog,validatePlayerMapEvidence,canonicalPlayerMapTeam} from '../fa360/isl-player-map-catalog.js';
import {run as regenerateCoverage} from './isl-player-coverage.mjs';
const ROOT=path.resolve(new URL('..',import.meta.url).pathname),archive=path.resolve(process.argv[2]||'');
const at=p=>path.join(ROOT,p.replace(/^\.\//,'')),read=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const digest=b=>createHash('sha256').update(b).digest('hex');
const check=(condition,message)=>{if(!condition)throw Error('ISL extra maps: '+message)};
const IDS={
  '194638':['m_4MVATM','1dfb06991d72e06ef3cef2faf577e3d81dd3d93622eb409fbc85f21f5e6a0598'],
  '194640':['m_2q4KEo','7827361107765341ffd194bec1fbb272f14b56f901b07e448f8b3a83cdea517f'],
  '194650':['m_0Yq6H2','78696ea15ffd919097be0f2d468518535349e27d8cbe8b1ac54cb08043309f11'],
  '194654':['m_1OOD6C','59e0908eba0317bb7b873ec729bd519041e3cef2b3c036f45e76e3fb5267af54'],
  '194666':['m_00TD2Q','611caad881f6b0c186d6d48d54a0c905799b5e17628a09638f3745dc99c71e6a'],
  '194670':['m_3VrqVw','cc2df7e5d789b8d58ead71665731ad57559564bb27313239389210bc8a298270'],
  '194676':['m_0mvruK','8d83ae0853b28e8592d1d771d88f994cc7e692f2aa191ff32d10a2145b1fb444'],
  '194680':['m_2cJvsE','dbda000f919f9af50d1fa1c9faefdfa8f59b3e5ddb8a3b8efd5d5c6d9e0c5c7f']
};
const grid=cells=>{
 check(Array.isArray(cells),'grid missing');const matrix=Array(192).fill(0),seen=new Set();
 for(const cell of cells){
  check(Array.isArray(cell)&&cell.length===3&&cell.every(Number.isSafeInteger)&&cell.every(v=>v>=0)&&cell[0]<16&&cell[1]<12,'invalid grid cell');
  const i=16*cell[1]+cell[0];check(!seen.has(i),'duplicate grid cell');seen.add(i);matrix[i]+=cell[2];
 }return matrix;
};
const base=await read(at('data/candidates/isl-acquisition-baseline-2026-12-16.json'));
const catalog=await read(at('data/verified/isl-player-map-catalog.json'));
const audit=await read(at('data/audits/isl-player-map-coverage-2026-12-16.json'));
const acquisition=await read(path.join(archive,'acquisition-report.json'));
check(base.matches.length===53&&catalog.matches.length===38&&catalog.coverage.matches===38&&
 catalog.updatedAt==='2026-12-16'&&audit.newMatches===31&&audit.files.length===31&&!audit.additionalFiles,'unexpected baseline revision');
check(acquisition.status==='completed'&&acquisition.mapped_matches===53&&acquisition.results.length===53,'acquisition incomplete');
validatePlayerMapCatalog(catalog);
const previous=new Set(catalog.matches.map(x=>x.id)),byOfficial=new Map(base.matches.map(x=>[x.official_match_id,x]));
// Never compare a provider t_* ID with an official numeric club ID.
const crosswalk=new Map();
for(const entry of catalog.matches)for(const team of entry.teams){
 check(!crosswalk.has(team.islClubId)||crosswalk.get(team.islClubId)===team.id,'official/provider team mapping inconsistent');
 crosswalk.set(team.islClubId,team.id);
}
const receipts=new Map(acquisition.results.map(x=>[x.official_match_id,x]));
const additions=[],auditAdditions=[],pendingFiles=new Map();
for(const [id,[providerId,expectedHash]] of Object.entries(IDS)){
 check(!previous.has(id),'already imported '+id);
 const r=receipts.get(id),m=byOfficial.get(id),layer=r?.layers?.heatmaps;
 check(r?.provider_match_id===providerId&&m?.date===r.date&&
   crosswalk.get(m.home_id)===r.home.id&&crosswalk.get(m.away_id)===r.away.id&&
   canonicalPlayerMapTeam(r.home.name,r.home.id)===m.home&&
   canonicalPlayerMapTeam(r.away.name,r.away.id)===m.away&&
   m.score[0]===r.score[0]&&m.score[1]===r.score[1],'official fixture mismatch '+id);
 check(layer?.status==='captured'&&layer.grid_validation==='passed'&&layer.normalized_file==='isl-player-action-heatmaps-'+id+'.json','missing reviewed source '+id);
 const rawBytes=await fs.readFile(path.join(archive,layer.file)),originalBytes=await fs.readFile(path.join(archive,layer.normalized_file));
 check(digest(rawBytes)===layer.sha256&&digest(originalBytes)===layer.normalized_sha256,'acquisition SHA mismatch '+id);
 const raw=JSON.parse(rawBytes.toString('utf8')),original=JSON.parse(originalBytes.toString('utf8'));
 check(raw.provider_match_id===providerId&&raw.data?.match_id===providerId&&raw.data?.grid?.frame==='acting_ltr'&&
  raw.data.grid.length===16&&raw.data.grid.width===12&&Array.isArray(raw.data.teams)&&Array.isArray(raw.data.players),'wrong original frame '+id);
 check(original.isl_match_id===id&&original.pitchapi_match_id===providerId&&
  original.source?.source_exported_at===raw.fetched_at,'normalized provenance mismatch '+id);
 const doc=structuredClone(original);
 doc.source={provider:'PitchAPI',endpoint_documentation:'https://pitchapi.dev/docs/matches',terms:'https://pitchapi.dev/terms',fetched_at:raw.fetched_at};
 const bytes=Buffer.from(JSON.stringify(doc,null,2)+'\n');
 check(digest(bytes)===expectedHash,'reviewed final SHA mismatch '+id);
 const rows=[];
 for(const rawTeam of raw.data.teams){
  const pid=rawTeam.team.id,matchTeam=doc.teams.find(x=>x.pitchapi_team_id===pid);
  check(matchTeam&&matchTeam.name===rawTeam.team.name&&matchTeam.team_actions===rawTeam.actions,'team mismatch '+id);
  const individual=raw.data.players.filter(p=>(p.team?.id??p.team_id)===pid);
  check(individual.length===matchTeam.player_count,'player rows mismatch '+id);
  const teamGrid=grid(rawTeam.cells),sum=Array(192).fill(0);
  for(const p of individual){
   const player=matchTeam.players.find(x=>x.pitchapi_player_id===(p.player?.id??p.player_id));
   check(player&&player.name===(p.player?.name??p.player_name)&&player.actions===p.actions,'player identity mismatch '+id);
   const v=grid(p.cells);check(v.reduce((a,b)=>a+b,0)===p.actions,'player total mismatch '+id);v.forEach((value,i)=>sum[i]+=value);
  }
  check(teamGrid.every((value,i)=>value===sum[i])&&teamGrid.reduce((a,b)=>a+b,0)===rawTeam.actions,'source team cells mismatch '+id);
  rows.push({side:matchTeam.side,provider_team_id:pid,isl_club_id:null,players:matchTeam.player_count,
   actions:matchTeam.team_actions,cells_checked:192,cell_differences:0});
 }
 const teams=doc.teams.map((t,i)=>{
  const official=i===0?m.home:m.away,officialId=i===0?m.home_id:m.away_id;
  check(t.side===(i===0?'home':'away')&&t.pitchapi_team_id===(i===0?r.home.id:r.away.id)&&
   canonicalPlayerMapTeam(t.name,t.pitchapi_team_id)===official,'team alias mismatch '+id);
  rows.find(x=>x.provider_team_id===t.pitchapi_team_id).isl_club_id=officialId;
  return {side:t.side,id:t.pitchapi_team_id,islClubId:officialId,name:official,providerName:t.name,
   players:t.player_count,actions:t.team_actions};
 });
 const entry={id,providerMatchId:providerId,date:m.date,home:m.home,away:m.away,score:m.score,
  path:'./data/verified/player-maps/isl-player-action-heatmaps-'+id+'.json',sha256:expectedHash,teams,
  coverage:{players:doc.coverage.players_with_grid,actions:doc.coverage.documented_actions},
  provenance:{provider:'PitchAPI',kind:'reviewed_workflow_normalized_export',sourceUrl:m.source_url,
    sourceExportedAt:null,fetchedAt:raw.fetched_at,reviewedOn:'2026-12-16',
    auditPath:'./data/audits/isl-player-map-coverage-2026-12-16.json'}};
 validatePlayerMapEvidence(doc,entry);
 pendingFiles.set(at(entry.path),bytes);additions.push(entry);
 auditAdditions.push({matchId:id,providerMatchId:providerId,path:entry.path,sha256:expectedHash,
  fetchedAt:raw.fetched_at,sourceEndpoint:raw.endpoint,rawArtifactMember:layer.file,rawSha256:layer.sha256,
  officialUrl:m.source_url,coverage:entry.coverage,teams:rows,reviewedOn:'2026-12-16'});
}
const combined=structuredClone(catalog);
combined.matches=[...catalog.matches,...additions].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
const allPlayers=new Set(),allClubs=new Set();let records=0,actions=0;
for(const entry of combined.matches){
 const file=at(entry.path),bytes=pendingFiles.get(file)||await fs.readFile(file);
 check(digest(bytes)===entry.sha256,'evidence file SHA mismatch '+entry.id);
 const doc=JSON.parse(bytes.toString('utf8'));validatePlayerMapEvidence(doc,entry);
 for(const team of doc.teams){allClubs.add(team.pitchapi_team_id);
  for(const p of team.players){records++;allPlayers.add(p.pitchapi_player_id);actions+=p.actions}}
}
combined.coverage={matches:46,clubs:allClubs.size,playerMatchRecords:records,uniquePlayers:allPlayers.size,documentedActions:actions};
check(JSON.stringify(combined.coverage)===JSON.stringify({matches:46,clubs:13,playerMatchRecords:1411,uniquePlayers:286,documentedActions:62538}),'independent totals do not reconcile');
validatePlayerMapCatalog(combined);
audit.additionalFiles=auditAdditions;
audit.additionalReview={reviewedOn:'2026-12-16',sourceArtifactId:16943321421,
 sourceArchiveSha256:'e2eb4b8da5b6fbbcfba7b6f0b7bad8ce9de75ccad4e262477fe02af63708ada8',
 newMatches:8,previousCoverage:catalog.coverage,finalCoverage:combined.coverage,
 excludedUnreconciled:['194641','194645','194651','194664','194677','194682','194685'],
 scope:'On-ball action grids only; no minutes, new shot locations or inferred tracking.'};
for(const [file,bytes] of pendingFiles){await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,bytes)}
await fs.writeFile(at('data/audits/isl-player-map-coverage-2026-12-16.json'),JSON.stringify(audit,null,2)+'\n');
await fs.writeFile(at('data/verified/isl-player-map-catalog.json'),JSON.stringify(combined,null,2)+'\n');
const report=await regenerateCoverage();
check(report.match_samples===46&&report.documented_actions===62538&&report.unique_provider_player_ids===286,'coverage regeneration mismatch');
console.log(JSON.stringify({promoted:additions.map(x=>x.id),coverage:combined.coverage}));
