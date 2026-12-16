import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from "../fa360/isl-player-map-catalog.js";
import {buildSpatialSelectionIndex,selectSpatialMatches,aggregateSpatialSelection} from "../fa360/multi-match-spatial-engine.js";
import {buildPlayerMapReport,validatePlayerMapReport} from "../fa360/isl-player-map-report.js";

const root=new URL("../",import.meta.url),bytes=path=>readFileSync(new URL(path,root));
const read=path=>JSON.parse(bytes(path)),hash=value=>createHash("sha256").update(value).digest("hex");
// These tests intentionally use the current publication, not the selector fixture.
const catalog=read("data/verified/isl-player-map-catalog.json");
const evidence=Object.fromEntries(catalog.matches.map(entry=>[entry.id,read(entry.path)]));
const original=read("tests/fixtures/isl-player-map-catalog-2026-12-10.json");
const review=read("data/audits/isl-player-map-coverage-2026-12-16.json");
const exclusions=read("data/audits/isl-player-map-exclusions-2026-12-16.json");
const studies=read("data/verified/isl-match-study-catalog.json");

// Count from raw player rows/cells, not from either production aggregators or
// declared catalog totals. A provider ID is never replaced by a name identity.
function counts(entries){
 const clubs=new Set(),players=new Set();let records=0,actions=0;
 for(const entry of entries)for(const team of evidence[entry.id].teams){
  clubs.add(team.pitchapi_team_id);
  for(const player of team.players){
   records++;players.add(player.pitchapi_player_id);
   actions+=player.cells.reduce((sum,cell)=>sum+cell[2],0);
  }
 }
 return {matches:entries.length,clubs:clubs.size,playerMatchRecords:records,uniquePlayers:players.size,documentedActions:actions};
}
function expectedField(entries,clubId=null){
 const field=Array(192).fill(0),players=new Set();
 for(const entry of entries)for(const meta of entry.teams){
  if(clubId&&meta.islClubId!==clubId)continue;
  const team=evidence[entry.id].teams.find(team=>team.pitchapi_team_id===meta.id);
  for(const player of team.players){
   players.add(meta.islClubId+":"+player.pitchapi_player_id);
   for(const [x,y,count] of player.cells)field[y*16+x]+=count;
  }
 }
 return {field,players,actions:field.reduce((sum,count)=>sum+count,0)};
}
const aggregate=(selection)=>aggregateSpatialSelection({selection,mapCatalog:catalog,studyCatalog:studies,mapEvidence:evidence,spatial:read(studies.matches[0].sources.spatial)});

test("Catálogo publicado: todas las rutas conservan sus bytes revisados, identidades y recuentos independientes",()=>{
 assert.equal(validatePlayerMapCatalog(catalog),catalog);
 for(const entry of catalog.matches){
  assert.equal(hash(bytes(entry.path)),entry.sha256,entry.id+" SHA-256");
  assert.equal(validatePlayerMapEvidence(evidence[entry.id],entry),evidence[entry.id]);
  const audit=read(entry.provenance.auditPath),file=[...(audit.files||[]),...(audit.additionalFiles||[])].find(file=>file.matchId===entry.id);
  assert.ok(file,entry.id+" debe constar en su acta de revisión");
  assert.equal(file.path,entry.path);assert.equal(file.sha256,entry.sha256);
 }
 assert.deepEqual(counts(catalog.matches),catalog.coverage);
 assert.ok(catalog.matches.length>=review.coverage.matches,"La publicación conserva la ampliación revisada");
});

test("Adquisición del 16/12: 31 mapas nuevos y siete originales exactos acreditan 38 muestras",()=>{
 assert.equal(review.newMatches,31);assert.equal(review.files.length,31);
 assert.equal(review.originalFilesPreserved.length,7);
 assert.deepEqual(review.previousCoverage,original.coverage);
 assert.deepEqual(new Set(review.originalFilesPreserved.map(file=>file.matchId)),new Set(original.matches.map(entry=>entry.id)));
 for(const entry of original.matches){
  assert.deepEqual(catalog.matches.find(current=>current.id===entry.id),entry,entry.id+" conserva su revisión anterior");
  const retained=review.originalFilesPreserved.find(file=>file.matchId===entry.id);
  assert.equal(retained.path,entry.path);assert.equal(retained.sha256,entry.sha256);
 }
 const cohortIds=[...review.originalFilesPreserved,...review.files].map(file=>file.matchId);
 assert.equal(new Set(cohortIds).size,38);
 const cohort=cohortIds.map(id=>catalog.matches.find(entry=>entry.id===id));
 assert.ok(cohort.every(Boolean));
 assert.deepEqual(counts(cohort),{matches:38,clubs:13,playerMatchRecords:1168,uniquePlayers:276,documentedActions:51530});
 assert.deepEqual(counts(cohort),review.coverage);
 for(const file of review.files){
  const entry=catalog.matches.find(entry=>entry.id===file.matchId);
  assert.equal(entry.providerMatchId,file.providerMatchId);
  assert.equal(entry.provenance.fetchedAt,file.fetchedAt);
  assert.equal(entry.provenance.sourceUrl,file.officialUrl);
  assert.equal(file.sourceEndpoint,`https://api.pitchapi.dev/v1/matches/${entry.providerMatchId}/heatmaps?frame=acting_ltr`);
  assert.match(file.rawSha256,/^[a-f0-9]{64}$/);
  assert.deepEqual(file.coverage,entry.coverage);
  for(const [i,team] of file.teams.entries()){
   assert.equal(team.provider_team_id,entry.teams[i].id);assert.equal(team.isl_club_id,entry.teams[i].islClubId);
   assert.equal(team.actions,entry.teams[i].actions);assert.equal(team.players,entry.teams[i].players);
   assert.equal(team.cells_checked,192);assert.equal(team.cell_differences,0);
  }
 }
});

test("Las siete capturas con diferencias quedan fuera de la incorporación; las identidades no se fusionan por nombre",()=>{
 assert.equal(exclusions.excludedMatchCount,7);assert.equal(exclusions.matches.length,7);
 const excludedIds=exclusions.matches.map(match=>match.official_match_id);
 assert.deepEqual(excludedIds,["194641","194645","194651","194664","194677","194682","194685"]);
 assert.deepEqual(review.notImported.inconsistentHeatmapMatches,excludedIds);
 for(const rejected of exclusions.matches){
  assert.equal(rejected.status,"excluded_pending_source_reconciliation");
  assert.equal(review.files.some(file=>file.matchId===rejected.official_match_id),false);
  assert.ok(rejected.teams.length>0&&rejected.teams.every(team=>team.differing_cells.length>0));
  for(const team of rejected.teams){
   assert.equal(team.team_actions-team.player_actions,team.delta);
   assert.equal(team.differing_cells.reduce((sum,cell)=>sum+cell.delta,0),team.delta);
  }
  // A later reconciliation must have its own, later reviewed provenance.
  const later=catalog.matches.find(entry=>entry.id===rejected.official_match_id);
  if(later)assert.ok(later.provenance.reviewedOn>exclusions.reviewedOn);
 }
 assert.deepEqual(exclusions.identityNote.providerPlayerIds,["p_2exh3X","p_4Y33Tn"]);
 assert.equal(review.notImported.newShots,false);assert.equal(review.notImported.newMinutes,false);
 assert.deepEqual(studies.matches.map(entry=>entry.id).sort(),["194658","194669"]);
});

test("Catálogo publicado: el agregado conserva cada celda de todas las muestras y aísla los 13 clubes",()=>{
 const index=buildSpatialSelectionIndex({mapCatalog:catalog,studyCatalog:studies});
 const selected=selectSpatialMatches(index,{mode:"all"}),result=aggregate(selected),expected=expectedField(catalog.matches);
 assert.equal(result.coverage.heatCount,catalog.matches.length);
 assert.deepEqual(new Set(result.heat.matchIds),new Set(catalog.matches.map(entry=>entry.id)));
 assert.deepEqual(result.heat.field,expected.field);assert.equal(result.heat.actions,expected.actions);
 assert.deepEqual(new Set(result.players.map(player=>player.key)),expected.players);
 assert.equal(result.coverage.shotCount,2);assert.equal(result.shotsFor.count,75);
 assert.equal(result.shotsFor.xg,6.39);assert.equal(result.passing.available,false);
 for(const id of new Set(catalog.matches.flatMap(entry=>entry.teams.map(team=>team.islClubId)))){
  const teamResult=aggregate(selectSpatialMatches(index,{mode:"all",team:id}));
  const entries=catalog.matches.filter(entry=>entry.teams.some(team=>team.islClubId===id)),expected=expectedField(entries,id);
  assert.equal(teamResult.coverage.heatCount,entries.length,id);
  assert.deepEqual(teamResult.heat.field,expected.field,id);assert.equal(teamResult.heat.actions,expected.actions,id);
  assert.deepEqual(new Set(teamResult.players.map(player=>player.key)),expected.players,id);
 }
 const imported=aggregate(selectSpatialMatches(index,{mode:"selected",matchKeys:review.files.map(file=>file.matchId)}));
 assert.equal(imported.coverage.heatCount,31);assert.equal(imported.coverage.shotCount,0);
 assert.equal(imported.shotsFor.available,false);assert.equal(imported.shotsFor.xg,null);assert.equal(imported.passing.available,false);
});

test("Catálogo publicado: los 31 mapas nuevos preparan informes con sus celdas y la fecha real de captura",()=>{
 for(const file of review.files){
  const entry=catalog.matches.find(entry=>entry.id===file.matchId),doc=evidence[entry.id];
  for(const [i,team] of doc.teams.entries()){
   const selected=team.players.slice(0,2),model=buildPlayerMapReport({catalog,evidence:doc,team:entry.teams[i].name,
    playerIds:selected.map(player=>player.pitchapi_player_id),generatedAt:catalog.updatedAt+"T12:00:00.000Z"});
   assert.equal(validatePlayerMapReport(model),model);
   assert.equal(model.match.id,file.matchId);assert.equal(model.source.sha256,file.sha256);
   assert.equal(model.source.fetchedAt,file.fetchedAt);assert.equal(model.source.sourceExportedAt,null);
   assert.deepEqual(model.players.map(player=>[player.id,player.actions,player.cells]),selected.map(player=>[player.pitchapi_player_id,player.actions,player.cells]));
   assert.ok(model.players.every(player=>player.minutes===null));
  }
 }
});

test("Los ocho partidos de Mohun preservan los 38 anteriores y rechazan identidades ajenas",()=>{
 const add=review.additionalFiles||[];
 assert.equal(add.length,8,"El catálogo de producción contiene la ampliación auditada completa");
 assert.equal(add.length,8);
 assert.deepEqual(new Set(add.map(row=>row.matchId)),new Set(["194638","194640","194650","194654","194666","194670","194676","194680"]));
 assert.equal(catalog.matches.length,46);
 assert.deepEqual(counts(catalog.matches),{matches:46,clubs:13,playerMatchRecords:1411,uniquePlayers:286,documentedActions:62538});
 for(const row of add){
  const entry=catalog.matches.find(x=>x.id===row.matchId);
  assert.equal(entry.sha256,row.sha256);
  assert.deepEqual(row.teams.map(x=>x.cells_checked),[192,192]);
  assert.deepEqual(row.teams.map(x=>x.cell_differences),[0,0]);
  assert.equal(entry.teams.find(x=>x.name==="Mohun Bagan Super Giant").id,"t_3p0lpu");
  assert.equal(entry.teams.find(x=>x.name==="Mohun Bagan Super Giant").providerName,"Mohun Bagan SG");
 }
 assert.equal(review.additionalReview.sourceArtifactId,16943321421);
 assert.deepEqual(review.additionalReview.previousCoverage,{matches:38,clubs:13,playerMatchRecords:1168,uniquePlayers:276,documentedActions:51530});
});
