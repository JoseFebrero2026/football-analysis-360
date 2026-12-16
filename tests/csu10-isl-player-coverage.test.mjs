import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import {createHash} from "node:crypto";
import {audit,validateMatch,run} from "../pipeline/isl-player-coverage.mjs";
const root=fileURLToPath(new URL("../",import.meta.url));
const read=relative=>JSON.parse(readFileSync(path.join(root,relative),"utf8"));
const teams=read("data/verified/isl-club-totals-2026-12-10.json").clubs;
const catalog=read("tests/fixtures/isl-player-map-catalog-2026-12-10.json");
const docs=catalog.matches.map(entry=>read(entry.path));
const sample=docs.find(doc=>doc.isl_match_id==="194658");
const options={catalog};
const checkedAt="2026-12-10";

test("Cobertura parcial: una muestra carga dos clubes y no hereda los totales del catálogo",()=>{
 const a=audit(teams,[sample],checkedAt,options);
 assert.equal(a.clubs_expected,13);assert.equal(a.clubs_with_verified_player_maps,2);
 assert.equal(a.match_samples,1);assert.equal(a.player_match_records,30);
 assert.equal(a.unique_provider_player_ids,30);assert.equal(a.documented_actions,1382);
 assert.equal(a.teams.filter(x=>x.coverage==="not_available").length,11);
 assert.ok(a.teams.every(x=>x.squad_complete===false&&x.minutes_complete===false&&x.season_complete===false));
 assert.equal(a.teams.find(x=>x.isl_club_id==="1499").players_with_heatmaps,16);
 assert.equal(a.teams.find(x=>x.isl_club_id==="496").players_with_heatmaps,0);
 assert.equal(a.catalog_matches_expected,7);assert.equal(a.all_catalog_samples_loaded,false);
 assert.equal(a.missing_catalog_match_ids.length,6);
});

test("Rechaza totales adulterados, IDs duplicados, celdas inválidas y partidos repetidos",()=>{
 assert.ok(validateMatch(sample));
 const bad=structuredClone(sample);bad.teams[0].players[0].actions++;assert.equal(validateMatch(bad),false);
 const repeated=structuredClone(sample);repeated.teams[0].players[1].pitchapi_player_id=repeated.teams[0].players[0].pitchapi_player_id;assert.equal(validateMatch(repeated),false);
 const invalid=structuredClone(sample);invalid.teams[1].players[0].cells[0][0]=16;assert.equal(validateMatch(invalid),false);
 assert.throws(()=>audit(teams,[sample,sample],checkedAt,options),/duplicado/);
 assert.throws(()=>audit([...teams,teams[0]],[sample],checkedAt,options),/duplicado/);
 assert.throws(()=>audit(teams.map(team=>team.name),[sample],checkedAt,options),/ID oficial/);
 const foreign=structuredClone(sample);foreign.isl_match_id="299999";
 assert.throws(()=>audit(teams,[foreign],checkedAt,options),/sin entrada revisada/);
});

test("Las dos muestras originales siguen contabilizadas como cuatro clubes, sin extrapolar",()=>{
 const selected=docs.filter(doc=>["194658","194669"].includes(doc.isl_match_id));
 const a=audit(teams,selected,checkedAt,options);
 assert.equal(a.clubs_with_verified_player_maps,4);assert.equal(a.match_samples,2);
 assert.equal(a.player_match_records,60);assert.equal(a.documented_actions,2590);
 assert.equal(a.teams.find(team=>team.isl_club_id==="496").players_with_heatmaps,15);
});

test("Siete muestras: 13 clubes, 217 registros, 206 IDs únicos y 9375 acciones; ninguna plantilla completa",()=>{
 const before=JSON.stringify({teams,docs,catalog}),a=audit(teams,docs,checkedAt,options);
 assert.deepEqual([a.clubs_with_verified_player_maps,a.match_samples,a.player_match_records,a.unique_provider_player_ids,a.documented_actions],
 [13,7,217,206,9375]);
 assert.equal(a.all_catalog_samples_loaded,true);assert.deepEqual(a.missing_catalog_match_ids,[]);
 assert.ok(a.teams.every(team=>team.coverage==="partial_match_sample"&&!team.squad_complete&&!team.minutes_complete&&!team.season_complete));
 assert.equal(JSON.stringify({teams,docs,catalog}),before);
});

test("Punjab conserva dos partidos y 32 registros de 21 jugadores sin duplicar identidades",()=>{
 const a=audit(teams,docs,checkedAt,options),punjab=a.teams.find(team=>team.isl_club_id==="1252");
 assert.deepEqual(punjab.match_ids,["194648","194672"]);
 assert.equal(punjab.matches_with_player_heatmaps,2);assert.equal(punjab.player_match_records,32);
 assert.equal(punjab.players_with_heatmaps,21);assert.equal(punjab.action_count,1412);
});

test("SC Delhi se atribuye al ID documentado 3234 y no se vincula por el nombre de presentación",()=>{
 const selected=docs.find(doc=>doc.isl_match_id==="194660");
 assert.equal(selected.teams[1].name,"SC Delhi");
 const renamed=teams.map(team=>({...team,name:team.isl_club_id==="3234"?"Etiqueta de prueba":team.name}));
 const a=audit(renamed,[selected],checkedAt,options),delhi=a.teams.find(team=>team.isl_club_id==="3234");
 assert.equal(delhi.club,"Etiqueta de prueba");assert.equal(delhi.pitchapi_club_id,"t_2YlYYn");
 assert.equal(delhi.players_with_heatmaps,16);assert.equal(delhi.action_count,583);
 const unknown=structuredClone(catalog);unknown.matches.find(entry=>entry.id==="194660").teams[1].islClubId="999999";
 assert.throws(()=>audit(teams,[selected],checkedAt,{catalog:unknown}));
});

test("Las fuentes y el acta de adquisición conservan checksums; no se importan estadísticas vacías",()=>{
 const review=read("data/audits/isl-player-map-coverage-2026-12-10.json");
 const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
 assert.equal(hash(Buffer.from(review.acquisitionReport.rawJsonText)),review.acquisitionReport.sha256);
 const report=JSON.parse(review.acquisitionReport.rawJsonText);
 assert.equal(report.results.length,5);
 assert.equal(report.results.reduce((n,entry)=>n+entry.unique_players,0),157);
 assert.equal(report.results.reduce((n,entry)=>n+entry.actions,0),6785);
 for(const entry of catalog.matches){
  const file=readFileSync(path.join(root,entry.path));
  assert.equal(hash(file),entry.sha256,entry.id);
  assert.equal(review.files.find(item=>item.matchId===entry.id).sha256,entry.sha256);
 }
 assert.equal(review.notImported.playerStatsMetadataFiles.length,5);
 assert.equal(review.notImported.newShots,false);assert.equal(review.notImported.newMinutes,false);
 assert.deepEqual(review.notImported.fullMatchStudiesUnchanged,["194669","194658"]);
});

test("El generador lee las siete rutas revisadas y conserva el informe previo ante un cambio de bytes",async t=>{
 const temporary=await fs.mkdtemp(path.join(os.tmpdir(),"fa360-map-coverage-"));
 t.after(()=>fs.rm(temporary,{recursive:true,force:true}));
 const directory=path.join(temporary,"data/verified"),output=path.join(temporary,"data/coverage/report.json");
 const copy=async relative=>{const target=path.join(temporary,relative);await fs.mkdir(path.dirname(target),{recursive:true});await fs.copyFile(path.join(root,relative),target);};
 for(const relative of ["data/verified/isl-club-totals-2026-12-10.json",...catalog.matches.map(entry=>entry.path)])await copy(relative);
 await fs.copyFile(path.join(root,"tests/fixtures/isl-player-map-catalog-2026-12-10.json"),path.join(directory,"isl-player-map-catalog.json"));
 await fs.copyFile(path.join(root,"tests/fixtures/isl-club-totals-current-2026-12-10.json"),path.join(directory,"isl-club-totals-current.json"));
 const generated=await run(directory,output);
 assert.equal(generated.clubs_with_verified_player_maps,13);await run(directory,output,{check:true});
 const saved=await fs.readFile(output,"utf8");
 const changed=path.join(temporary,catalog.matches.find(entry=>entry.id==="194663").path);
 await fs.appendFile(changed,"\n");
 await assert.rejects(run(directory,output),/SHA-256 no coincide: 194663/);
 assert.equal(await fs.readFile(output,"utf8"),saved);
 await copy(catalog.matches.find(entry=>entry.id==="194663").path);
 const changedCatalog=structuredClone(catalog);changedCatalog.coverage.uniquePlayers++;
 await fs.writeFile(path.join(directory,"isl-player-map-catalog.json"),JSON.stringify(changedCatalog));
 await assert.rejects(run(directory,output),/totales del catálogo/);
 assert.equal(await fs.readFile(output,"utf8"),saved);
});

test("La cobertura guardada coincide con el catálogo y sus archivos exactos",async()=>{
 const result=await run(path.join(root,"data/verified"),path.join(root,"data/coverage/isl-player-coverage-2026-27.json"),{check:true});
 const published=read("data/verified/isl-player-map-catalog.json");
 assert.deepEqual({matches:result.match_samples,clubs:result.clubs_with_verified_player_maps,playerMatchRecords:result.player_match_records,
  uniquePlayers:result.unique_provider_player_ids,documentedActions:result.documented_actions},published.coverage);
});
