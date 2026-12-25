import test from 'node:test';
import assert from 'node:assert/strict';
import { lineups } from '../fa360/isl-tactics-data.js';
import { context, slots } from '../fa360/isl-tactics.js';
import { data } from '../fa360/isl-progression-data.js';
import { compare, positions } from '../fa360/isl-progression.js';
test('ISL · 124 alineaciones completas, con cambios del mismo club, sin heredar la posición del sustituido', () => {
  let xi = 0,
    subs = 0,
    same = 0;
  const used = new Set();
  for (const [id, fixture] of Object.entries(data.matches)) {
    const line = lineups[id];
    assert.deepEqual(Object.keys(line).sort(), [fixture.h, fixture.a].sort());
    for (const [club, side] of Object.entries(line)) {
      const players = data.rows.filter((p) => p.club === club && p.apps.some((a) => a[0] === +id));
      assert.equal(Object.keys(side.xi).length, 11);
      assert.equal(Object.keys(side.sub).length + 11, players.length);
      const startingSlots = new Set();
      for (const p of players) {
        const c = context(id, club, p.pid);
        const a = p.apps.find((a) => a[0] === +id);
        assert.equal(Number(!!c.slot), a.at(-1));
        assert.equal(c.opp, line[club === fixture.h ? fixture.a : fixture.h].fm);
        if (c.slot) {
          assert.ok(slots[c.slot]);
          startingSlots.add(c.slot);
          used.add(c.slot);
          xi++;
        } else {
          assert.equal(c.slot, null);
          const [when, out, h, v] = c.sub;
          assert.ok(players.some((q) => q.pid === out && p.pid !== out));
          assert.match(when, /^\d+(:\d\d|\+\d+)$/);
          assert.ok(Number.isInteger(h) && Number.isInteger(v));
          subs++;
        }
      }
      assert.equal(startingSlots.size, 11);
      if (side.isl === side.fm) same++;
    }
  }
  assert.deepEqual([xi, subs, same], [1364, 544, 62]);
  assert.equal(used.size, Object.keys(slots).length);
});
test('ISL · separar las titularidades de Sitroy y contar sus minutos y grupos correctos', () => {
  const rb = compare({ role: 'L', metric: 5, slot: 'RB' }).rows.find((p) => p.pid === 189623);
  assert.deepEqual([rb.mins, rb.apps.length, rb.sums[5]], [213, 3, 5]);
  const rw = compare({ role: 'W', metric: 9, slot: 'RW', minimum: 45 }).rows.find((p) => p.pid === 189623);
  assert.deepEqual([rw.pos, rw.mins, rw.apps[0][0]], ['L', 67, 194679]);
  assert.equal(context(194669, 'FCG', 189623).slot, null);
  assert.throws(() => compare({ role: 'L', slot: 'RW', metric: 5 }));
  assert.throws(() => compare({ role: 'W', slot: 'RW', metric: 9, usage: 'sub' }));
  assert.throws(() => compare({ role: 'W', shape: '9-1', metric: 9 }));
});
test('ISL · sistema propio, rival y coincidencia de fuentes restringen la muestra antes de calcular tasas', () => {
  for (const [slot, [role]] of Object.entries(slots)) {
    const metric = positions[role].focus[0];
    const a = compare({
      role,
      metric,
      slot,
      minimum: 1,
      agreement: true,
      opponent: '4-2-3-1',
      shape: '4-2-3-1',
    });
    for (const p of a.rows)
      for (const game of p.apps) {
        const t = context(game[0], p.club, p.pid);
        assert.deepEqual([t.slot, t.isl, t.fm, t.opp], [slot, '4-2-3-1', '4-2-3-1', '4-2-3-1']);
      }
  }
  const m = compare({ role: 'M', metric: 0, slot: 'RDM', shape: '4-2-3-1', agreement: true }).rows.find(
    (p) => p.pid === 233500,
  );
  assert.deepEqual([m.mins, m.apps.length, m.sums[0]], [810, 9, 55]);
});
