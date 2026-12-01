import test from 'node:test';
import assert from 'node:assert/strict';
import { createHistoricalClient, BLOCK_TYPES } from '../fa360/historical-engine.js';

const page = (action, data, nextOffset = null) => ({ version: '1.0', action, data, records: data.length, nextOffset });
const match = { match_id: 'm1', league_id: 'l1', season: '2026/2027', home_team_id: 't1', away_team_id: 't2', score_home: null };

test('reads every stored page with the selected competition and preserves missing scores', async () => {
  const calls = [];
  const client = createHistoricalClient(async body => {
    calls.push(body);
    return body.offset === 0 ? page('matches', [match], 1) : page('matches', [{ ...match, match_id: 'm2' }]);
  });
  const rows = await client.matches('l1', '2026/2027');
  assert.equal(rows.length, 2);
  assert.equal(rows[0].score_home, null);
  assert.deepEqual(calls, [
    { action: 'matches', leagueId: 'l1', season: '2026/2027', offset: 0 },
    { action: 'matches', leagueId: 'l1', season: '2026/2027', offset: 1 }
  ]);
});

test('rejects duplicate matches across pages instead of inflating the calendar', async () => {
  const client = createHistoricalClient(async body => page('matches', [match], body.offset === 0 ? 1 : null));
  await assert.rejects(client.matches('l1', '2026/2027'), /duplicados/);
});

test('rejects rows from another competition or season', async () => {
  for (const altered of [{ league_id: 'l2' }, { season: '2025/2026' }]) {
    const client = createHistoricalClient(async () => page('matches', [{ ...match, ...altered }]));
    await assert.rejects(client.matches('l1', '2026/2027'), /otra competición o temporada/);
  }
});

test('refuses incomplete or non-progressing pagination', async () => {
  for (const response of [page('matches', [match], 0), { ...page('matches', [match]), nextOffset: undefined }, page('matches', [], 1)]) {
    const client = createHistoricalClient(async () => response);
    await assert.rejects(client.matches('l1', '2026/2027'), /paginación/);
  }
});

test('rejects an incorrect response count, action or protocol version', async () => {
  for (const change of [{ records: 5 }, { action: 'competitions' }, { version: '2.0' }]) {
    const client = createHistoricalClient(async () => ({ ...page('matches', [match]), ...change }));
    await assert.rejects(client.matches('l1', '2026/2027'), /formato no reconocido/);
  }
});

test('accepts empty stored results without inventing matches or blocks', async () => {
  const client = createHistoricalClient(async body => page(body.action, []));
  assert.deepEqual(await client.matches('l1', '2026/2027'), []);
  assert.deepEqual(await client.matchData('m1'), []);
});

test('keeps all nine stored block types and their original validation state', async () => {
  const blocks = BLOCK_TYPES.map(({ key }) => ({ match_id: 'm1', data_type: key, payload: null, validation_status: 'pending' }));
  const client = createHistoricalClient(async () => page('matchData', blocks));
  assert.equal(blocks.length, 9);
  assert.deepEqual(await client.matchData('m1'), blocks);
});

test('rejects mixed-match, duplicate or unrecognised blocks', async () => {
  const valid = { match_id: 'm1', data_type: 'stats', payload: {} };
  for (const blocks of [[{ ...valid, match_id: 'm2' }], [valid, valid], [{ ...valid, data_type: 'unknown' }]]) {
    const client = createHistoricalClient(async () => page('matchData', blocks));
    await assert.rejects(client.matchData('m1'));
  }
});

test('does not make a request after navigation cancels the view', async () => {
  const controller = new AbortController();
  controller.abort();
  let called = false;
  const client = createHistoricalClient(async () => { called = true; return page('competitions', []); });
  await assert.rejects(client.competitions({ signal: controller.signal }), { name: 'AbortError' });
  assert.equal(called, false);
});

test('does not continue pagination after the view is cancelled', async () => {
  const controller = new AbortController();
  let count = 0;
  const client = createHistoricalClient(async () => { count += 1; controller.abort(); return page('matches', [match], 1); });
  await assert.rejects(client.matches('l1', '2026/2027', { signal: controller.signal }), { name: 'AbortError' });
  assert.equal(count, 1);
});
