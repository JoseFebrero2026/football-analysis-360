import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { attackingThirdLaneActivity } from "../fa360/isl-advanced-spatial-engine.js";

const read = path => JSON.parse(readFileSync(new URL("../" + path, import.meta.url), "utf8"));
const catalog = read("data/verified/isl-player-map-catalog.json");
const spatial = read(read("data/verified/isl-advanced-spatial-current.json").path);
const matches = new Map(spatial.matches.map(m => [m.id, m]));

// Same-provider consistency only. An occupied cell need not be the shot itself.
// Never infer a player's tactical role or change coordinates from these counts.
test("ISL · lateral shot locations vs player activity, by side and half", t => {
  const groups = new Map();
  let missing = 0, compared = 0;
  for (const entry of catalog.matches) {
    const map = read(entry.path);
    const match = matches.get(entry.id);
    assert.equal(match.providerMatchId, map.pitchapi_match_id);
    assert.equal(map.grid.frame, "acting_ltr");
    assert.deepEqual([map.grid.columns, map.grid.rows, map.grid.field_length_m, map.grid.field_width_m], [16,12,105,68]);
    for (const team of map.teams) {
      assert.equal(team.pitchapi_team_id, match[team.side].providerId);
      const players = new Map(team.players.map(p => [p.pitchapi_player_id, p]));
      const field = Array(192).fill(0);
      const expected = [0,0,0];
      for (const p of team.players) for (const [x,y,n] of p.cells) {
        field[y*16+x] += n;
        if (x >= 11) expected[y >= 8 ? 0 : y >= 4 ? 1 : 2] += n;
      }
      // Raw engine bins are low to high. Both views display high to low.
      const lanes = attackingThirdLaneActivity({available:true,field,matchIds:[entry.id]});
      assert.deepEqual([...lanes.counts].reverse(), expected, entry.id + " " + team.name);
      for (const shot of match.shots.filter(s => s.teamId === match[team.side].id)) {
        const player = players.get(shot.playerId);
        if (!player) { missing++; continue; }
        compared++;
        const x = Math.min(15, Math.floor(shot.x * 16 / 105));
        const y = Math.min(11, Math.floor(shot.y * 12 / 68));
        if (y >= 4 && y < 8) continue;
        const occupied = row => player.cells.some(([i,j,n]) => i === x && j === row && n > 0);
        const direct = occupied(y), reflected = occupied(11-y);
        const key = team.side + " " + shot.period;
        if (!groups.has(key)) groups.set(key, {direct:0, reflected:0, both:0, neither:0});
        groups.get(key)[direct ? (reflected ? "both" : "direct") : (reflected ? "reflected" : "neither")]++;
      }
    }
  }
  t.diagnostic(JSON.stringify({compared, missing, groups:Object.fromEntries(groups)}));
  for (const side of ["home","away"]) for (const half of ["FirstHalf","SecondHalf"]) {
    const key = side + " " + half;
    const g = groups.get(key);
    assert.ok(g && g.direct > g.reflected, key);
  }
});
