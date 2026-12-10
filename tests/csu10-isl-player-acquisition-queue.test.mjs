/* Acquisition queue after review: five imported map samples now cover the
 * nine initial gaps. Map coverage still says nothing about minutes or shots. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import {createHash} from "node:crypto";
const read=p=>JSON.parse(fs.readFileSync(new URL("../"+p,import.meta.url),"utf8"));
const x=read("data/coverage/isl-player-acquisition-queue-2026-27.json");
const covered=read("data/coverage/isl-player-coverage-2026-27.json");
const catalog=read("data/verified/isl-player-map-catalog.json");
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
test("Los cinco objetivos revisados conservan los nueve huecos iniciales y cierran solo la muestra de mapas",()=>{
 assert.equal(x.priority_matches.length,5);assert.equal(x.initial_gap_clubs.length,9);
 assert.equal(new Set(x.priority_matches.map(m=>m.id)).size,5);
 const participants=new Set(x.priority_matches.flatMap(m=>[m.home,m.away]).map(norm));
 assert.ok(x.initial_gap_clubs.every(club=>participants.has(norm(club))));
 assert.deepEqual(x.gap_clubs,[]);
 assert.equal(x.gap_clubs.length+covered.clubs_with_verified_player_maps,13);
 assert.deepEqual(covered.teams.filter(team=>team.coverage==="not_available"),[]);
 assert.ok(covered.teams.every(team=>!team.squad_complete&&!team.minutes_complete&&!team.season_complete));
});

test("Cada importación declarada exige archivo y checksum revisados; el acta oficial sola no basta",()=>{
 for(const target of x.priority_matches){
  assert.equal(target.source,"https://www.indiansuperleague.com/matchcentre/"+target.id);
  assert.equal(target.official_match_verified,true);assert.equal(target.player_heatmap_imported,true);
  assert.equal(target.player_heatmap_availability,"verified_match_sample");
  assert.equal(target.player_ids_verified_for_spatial,true);
  const entry=catalog.matches.find(match=>match.id===target.id);assert.ok(entry);
  assert.equal(target.player_heatmap_path,entry.path);assert.equal(target.pitchapi_match_id,entry.providerMatchId);
  assert.equal(target.date,entry.date);assert.deepEqual(target.verified_score,entry.score);
  const bytes=fs.readFileSync(new URL("../"+entry.path,import.meta.url));
  assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256);
  const doc=JSON.parse(bytes);assert.equal(doc.isl_match_id,target.id);assert.equal(doc.pitchapi_match_id,target.pitchapi_match_id);
  assert.equal(doc.measurement,"documented_on_ball_actions");
  assert.equal(Object.hasOwn(doc,"shots"),false);
  assert.equal(Object.hasOwn(doc,"minutes"),false);
 }
 assert.match(x.status,/player_map_samples_imported__other_metrics_pending/);
 assert.ok(x.remaining_unknowns.includes("individual_minutes"));
 assert.ok(x.remaining_unknowns.includes("shots_xg_and_event_sequences_for_five_samples"));
 assert.ok(x.remaining_unknowns.includes("whole_season_spatial_coverage"));
});
