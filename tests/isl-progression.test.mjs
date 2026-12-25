import test from 'node:test';
import assert from 'node:assert/strict';
import { positions, aggregate, compare } from '../fa360/isl-progression.js';
import { data } from '../fa360/isl-progression-data.js';
import { rank } from '../fa360/isl-scouting.js';
test('ISL · cada participación enlaza con el jugador, posición, club y partido de la misma muestra', () => {
  assert.deepEqual([data.league, data.season, data.cutoff], ['ISL', '2026/27', '2026-12-22']);
  assert.equal(Object.keys(data.matches).length, 62);
  assert.equal(new Set(data.rows.map((p) => p.pid)).size, 293);
  const apps = data.rows.flatMap((p) => p.apps);
  assert.equal(apps.length, 1908);
  for (const id of Object.keys(data.matches))
    assert.equal(apps.filter((a) => a[0] === +id && a.at(-1) === 1).length, 22);
  for (const p of data.rows) {
    assert.equal(new Set(p.apps.map((a) => a[0])).size, p.apps.length);
    assert.equal(aggregate(p, p.apps).mins, p.mins);
    assert.ok(p.apps.every((a) => [data.matches[a[0]].h, data.matches[a[0]].a].includes(p.club)));
  }
  for (const role of Object.keys(positions))
    for (const q of rank(role).rows) {
      let p = data.rows.find((p) => p.pid === q.pid);
      assert.equal(p.pos, role);
      assert.equal(q.mins, p.mins);
      if (role === 'A') {
        const a = aggregate(p, p.apps);
        assert.deepEqual([q.pa90, q.pai90, q.pag, q.pai], [a.rates[9], a.rates[10], a.sums[9], a.sums[10]]);
      }
    }
});
test('ISL · el puesto y percentil solo consideran la posición y la referencia elegidas', () => {
  for (const [role, profile] of Object.entries(positions))
    for (const metric of profile.focus) {
      const { rows, n } = compare({ role, metric });
      const eligible = rows.filter((p) => p.place != null);
      assert.equal(eligible.length, n);
      for (const p of eligible) {
        assert.equal(p.pos, role);
        assert.ok(p.mins >= 180);
        const values = eligible.map((q) => q.rates[metric]),
          v = p.rates[metric];
        const greater = values.filter((t) => t > v).length,
          less = values.filter((t) => t < v).length;
        assert.equal(p.place, 1 + greater);
        assert.ok(Math.abs(p.percentile - (50 * (n - 1 + less - greater)) / (n - 1)) < 1e-9);
      }
    }
  for (const [role, pid, n, place, count] of [
    ['C', 233498, 42, 2, 57],
    ['M', 233500, 43, 10, 57],
    ['A', 143792, 13, 1, 35],
    ['W', 63486, 39, 5, 15],
  ]) {
    const metric = positions[role].focus[0],
      r = compare({ role, metric }),
      p = r.rows.find((q) => q.pid === pid);
    assert.deepEqual([r.n, p.place, p.sums[metric]], [n, place, count]);
  }
  assert.throws(() => compare({ role: 'C', metric: 9 }));
  assert.throws(() => compare({ role: 'all', metric: 0 }));
  assert.ok(compare({ role: 'K', metric: 0 }).rows.every((p) => p.place === null));
});
test('ISL · primero se limita el calendario de cada club y después se filtra la participación', () => {
  const selection = compare({ role: 'M', metric: 9, minimum: 1, range: 3, venue: 'a', usage: 'sub' });
  assert.ok(selection.n > 1);
  for (const p of data.rows.filter((q) => q.pos === 'M')) {
    const ids = Object.entries(data.matches)
      .filter(([, m]) => [m.a, m.h].includes(p.club))
      .sort((a, b) => b[1].date.localeCompare(a[1].date))
      .slice(0, 3)
      .filter(([, m]) => m.a === p.club)
      .map(([id]) => +id);
    const apps = p.apps.filter((a) => ids.includes(a[0]) && a.at(-1) === 0 && a[1] > 0);
    const row = selection.rows.find((q) => p.pid === q.pid);
    assert.deepEqual(row?.apps ?? [], apps);
    if (row) assert.equal(row.rates[9], (90 * apps.reduce((s, a) => s + a[12], 0)) / row.mins);
  }
});
test('ISL · la ausencia de una participación no se convierte en cero ni genera puesto', () => {
  const p = compare({ role: 'L', metric: 5, minimum: 1 }).rows.find((p) => p.pid === 58793);
  assert.deepEqual([p.place, p.percentile, p.rates[5], p.sums[5]], [null, null, null, null]);
  assert.equal(
    aggregate(
      p,
      p.apps.filter((a) => a[0] !== 194636),
    ).sums[5] != null,
    p.apps.length > 1,
  );
  assert.ok(
    compare({ role: 'A', metric: 9, minimum: 90, range: 1, usage: 'sub' }).rows.every(
      (q) => q.place === null,
    ),
  );
});
