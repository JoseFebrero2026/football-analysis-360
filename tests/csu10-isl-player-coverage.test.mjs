import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {audit,validateMatch} from "../pipeline/isl-player-coverage.mjs";
const read=name=>JSON.parse(fs.readFileSync(new URL("../data/verified/"+name,import.meta.url),"utf8"));
const teams=read("isl-club-totals-2026-12-07.json").clubs.map(x=>x.name);
const sample=read("isl-player-action-heatmaps-194658.json");
test("Cobertura 13 clubes: 11 sin eventos y 2 con mapas documentados",()=>{
 const a=audit(teams,[sample],"2026-12-08T10:00:00Z");
 assert.equal(a.clubs_expected,13);
 assert.equal(a.clubs_with_verified_player_maps,2);
 assert.equal(a.match_samples,1);
 assert.equal(a.player_match_records,30);
 assert.equal(a.unique_provider_player_ids,30);
 assert.equal(a.documented_actions,1382);
 assert.equal(a.teams.filter(x=>x.coverage==="not_available").length,11);
 assert.ok(a.teams.every(x=>x.squad_complete===false&&x.minutes_complete===false));
 assert.equal(a.teams.find(x=>x.club==="Odisha FC").players_with_heatmaps,16);
 assert.equal(a.teams.find(x=>x.club==="FC GOA").players_with_heatmaps,0);
});
test("Rechaza un total manipulado, IDs duplicados, celdas inválidas y partidos repetidos",()=>{
 assert.ok(validateMatch(sample));
 const bad=structuredClone(sample);bad.teams[0].players[0].actions++;assert.equal(validateMatch(bad),false);
 const repeated=structuredClone(sample);repeated.teams[0].players[1].pitchapi_player_id=repeated.teams[0].players[0].pitchapi_player_id;assert.equal(validateMatch(repeated),false);
 const invalid=structuredClone(sample);invalid.teams[0].players[0].cells[0][0]=16;assert.equal(validateMatch(invalid),false);
 assert.throws(()=>audit(teams,[sample,sample],"2026-12-08T10:00:00Z"),/duplicado/);
 assert.throws(()=>audit(["Odisha FC","Odisha FC"],[sample],"2026-12-08T10:00:00Z"),/duplicado/);
});
test("Muestra parcial de dos partidos (cuando existe) contabilizada sin extrapolar",()=>{
 const f=new URL("../data/verified/isl-player-action-heatmaps-194669.json",import.meta.url);
 if(!fs.existsSync(f))return;
 const match=JSON.parse(fs.readFileSync(f,"utf8"));
 const a=audit(teams,[sample,match],"2026-12-08T10:00:00Z");
 assert.equal(a.clubs_with_verified_player_maps,4);
 assert.equal(a.match_samples,2);
 assert.equal(a.player_match_records,60);
 assert.equal(a.documented_actions,2590);
 assert.equal(a.teams.find(x=>x.club==="FC GOA").players_with_heatmaps,15);
});
