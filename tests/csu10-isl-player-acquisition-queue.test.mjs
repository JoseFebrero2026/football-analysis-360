/* CSU10: official match-centre acquisition queue, NOT spatial evidence.
 * Validates that five official matches cover exactly the nine teams still
 * lacking verified individual PitchAPI heatmaps.
 */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>JSON.parse(fs.readFileSync(new URL("../data/coverage/"+p,import.meta.url),"utf8"));
const x=read("isl-player-acquisition-queue-2026-27.json");
const covered=read("isl-player-coverage-2026-27.json");
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,"");
test("Five verified official fixtures cover all nine missing ISL clubs",()=>{
 assert.equal(x.priority_matches.length,5);
 assert.equal(x.gap_clubs.length,9);
 assert.equal(new Set(x.priority_matches.map(m=>m.id)).size,5);
 const participants=new Set(x.priority_matches.flatMap(m=>[m.home,m.away]).map(norm));
 assert.ok(x.gap_clubs.every(c=>participants.has(norm(c))));
 assert.equal(covered.clubs_with_verified_player_maps,13);
 assert.equal(covered.match_samples,7);
 assert.equal(covered.player_match_records,217);
 assert.equal(covered.documented_actions,9375);
 assert.ok(covered.teams.every(t=>t.matches_with_player_heatmaps>=1));
 assert.ok(covered.teams.every(t=>t.squad_complete===false));
 assert.ok(x.gap_clubs.every(club=>covered.teams.some(t=>norm(t.club)===norm(club))));
});
test("Source match verification is NOT declared as player heatmap coverage",()=>{
 for(const m of x.priority_matches){
  assert.match(m.source,new RegExp("^https://www\\.indiansuperleague\\.com/matchcentre/"+m.id+"$"));
  assert.equal(m.official_match_verified,true);
  assert.equal(m.player_heatmap_imported,false);
  assert.equal(m.player_heatmap_availability,"unverified");
  assert.equal(m.player_ids_verified_for_spatial,false);
  assert.ok(/^2026-\d\d-\d\d$/.test(m.date));
 }
 assert.match(x.status,/spatial_data_pending/);
});
