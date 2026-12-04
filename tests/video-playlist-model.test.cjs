'use strict';

// Synthetic dossiers only. These scenarios verify persistence and export
// planning; the MP4/ZIP workers independently validate the actual media bytes.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const modelPath = process.env.FA360_TEAM_REPORT_MODEL
  ? path.resolve(process.env.FA360_TEAM_REPORT_MODEL)
  : path.resolve(__dirname, '../demo-ipad/assets/team-report-model.js');
const M = require(modelPath);
const YOUTUBE = 'https://www.youtube.com/watch?v=abcdefghijk';

function freeze(value) {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}

function source(extra = {}) {
  return {
    kind: 'local', id: 'local_' + 'a'.repeat(64), name: 'video-sintetico.mp4',
    size: 102400, lastModified: 1893456000000, duration: 600, mime: 'video/mp4',
    ...extra,
  };
}

function action(id, extra = {}) {
  return {
    id, phase: 'Fase ofensiva', sectionId: 'fase_ofensiva', subphase: 'Inicio del juego',
    team: 'Rival', playername: 'Jugador sintético', sourcematch: 'Partido de prueba',
    start: '00:02.250', end: '00:05', media: source(), videourl: '',
    observation: 'Observación sintética.', interpretation: 'Hipótesis sintética.',
    preparation: 'Consigna sintética.', priority: 'Alta', review: 'Pendiente', draft: true,
    ...extra,
  };
}

function dossier(extra = {}) {
  return M.createDossier({
    id: 'd_playlist', own: 'Equipo propio sintético', name: 'Rival sintético',
    actions: [action('a_first'), action('a_second', { start: '00:09.125', end: '00:10.375' })],
    videoPlaylist: { actionIds: ['a_second', 'a_first'] },
    videoWorkspace: { source: source(), inPoint: 1.125, outPoint: 8.875 },
    reportProfile: { brand: 'fa360', blocks: { fase_ofensiva: { status: 'partial' } } },
    matchPlan: { decisions: [{
      id: 'p_original', sectionId: 'fase_defensiva', text: 'Decisión sintética.',
      status: 'agreed', actionIds: ['a_first'],
    }] },
    ...extra,
  });
}

function workspace(d, schema = M.SCHEMA) {
  return { schema, selected: d.id, dossiers: [d] };
}

function codes(plan) { return plan.issues.map(issue => issue.code); }

function assertBlocked(plan, code) {
  assert.ok(codes(plan).includes(code), JSON.stringify(plan.issues));
  assert.equal(plan.source, null);
  assert.deepEqual(plan.intervals, [], 'Nunca debe ofrecer una exportación parcial');
}

test('V1 y V2 anteriores reciben una selección vacía sin alterar marcas, marca ni revisiones', () => {
  for (const schema of ['fa360-rival-v1', 'fa360-rival-v2']) {
    const d = dossier();
    delete d.videoPlaylist;
    const before = JSON.stringify(d);
    const restored = M.migrateWorkspace(freeze(workspace(d, schema))).dossiers[0];
    assert.deepEqual(restored.videoPlaylist, { actionIds: [] });
    for (const field of ['actions', 'videoWorkspace', 'reportProfile', 'matchPlan']) {
      assert.deepEqual(restored[field], d[field], field);
    }
    assert.equal(JSON.stringify(d), before);
    assert.equal(Object.hasOwn(d, 'videoPlaylist'), false);
  }
});

test('el respaldo V2 conserva orden, referencias huérfanas y extensiones sin duplicar las evidencias', () => {
  const d = dossier({ videoPlaylist: {
    actionIds: ['a_second', 'a_missing', 'a_first'], analystNote: 'Selección sintética',
  } });
  const original = freeze(workspace(d));
  const restored = M.migrateWorkspace(JSON.stringify(original));
  assert.deepEqual(restored, original);
  assert.deepEqual(restored.dossiers[0].videoPlaylist.actionIds, ['a_second', 'a_missing', 'a_first']);
  assert.equal(restored.dossiers[0].actions.length, 2);
  assert.equal(Object.hasOwn(restored.dossiers[0].videoPlaylist, 'actions'), false);
  assert.equal(restored.dossiers[0].actions[0].review, 'Pendiente');
  assert.equal(restored.dossiers[0].actions[0].draft, true);
});

test('editar el orden o quitar referencias conserva acciones, decisiones, marcas y perfil completos', () => {
  const original = freeze(dossier());
  const changed = M.normalizeDossier({ ...original, videoPlaylist: { actionIds: ['a_first'] } });
  assert.deepEqual(changed.videoPlaylist, { actionIds: ['a_first'] });
  for (const field of ['actions', 'videoWorkspace', 'reportProfile', 'matchPlan']) {
    assert.deepEqual(changed[field], original[field], field);
  }
  assert.deepEqual(original.videoPlaylist.actionIds, ['a_second', 'a_first']);
  const ordered = M.normalizeVideoPlaylist(freeze({ actionIds: ['a_first', 'a_second'] }));
  assert.deepEqual(ordered.actionIds, ['a_first', 'a_second']);
  ordered.actionIds.reverse();
  assert.deepEqual(changed.videoPlaylist.actionIds, ['a_first']);
});

test('una lista corrupta, repetida o demasiado grande se rechaza sin recortar ni mutar la entrada', () => {
  const cases = [
    [[], 'INVALID_OBJECT'], ['selección', 'INVALID_OBJECT'],
    [{ actionIds: null }, 'INVALID_ARRAY'], [{ actionIds: {} }, 'INVALID_ARRAY'],
    [{ actionIds: [''] }, 'INVALID_ID'], [{ actionIds: [null] }, 'INVALID_ID'],
    [{ actionIds: ['a/b'] }, 'INVALID_ID'], [{ actionIds: ['__proto__'] }, 'INVALID_ID'],
    [{ actionIds: ['a_first', 'a_first'] }, 'DUPLICATE_ID'],
    [{ actionIds: [7, '7'] }, 'DUPLICATE_ID'],
    [{ actionIds: Array.from({ length: 501 }, (_, i) => 'a_' + i) }, 'PLAYLIST_LIMIT'],
  ];
  for (const [value, code] of cases) {
    const before = JSON.stringify(value);
    assert.throws(() => M.normalizeVideoPlaylist(freeze(value)), { code });
    assert.equal(JSON.stringify(value), before);
  }
  const sparse = { actionIds: Array(1) };
  assert.throws(() => M.normalizeVideoPlaylist(sparse), { code: 'INVALID_ARRAY' });
  let getterCalls = 0;
  const executable = Object.defineProperty({}, 'actionIds', {
    enumerable: true, get() { getterCalls++; return ['a_first']; },
  });
  assert.throws(() => M.normalizeVideoPlaylist(executable), { code: 'UNSAFE_KEY' });
  assert.equal(getterCalls, 0);
  const dangerous = JSON.parse('{"actionIds":[],"__proto__":{"polluted":true}}');
  assert.throws(() => M.normalizeVideoPlaylist(dangerous), { code: 'UNSAFE_KEY' });
});

test('se conservan 500 referencias aunque excedan los límites de una exportación', () => {
  const actions = Array.from({ length: 500 }, (_, i) => action('a_' + i, { start: i, end: i + 1 }));
  const d = dossier({ actions, videoPlaylist: { actionIds: actions.map(a => a.id).reverse() } });
  const restored = M.migrateWorkspace(JSON.stringify(workspace(freeze(d)))).dossiers[0];
  assert.equal(restored.videoPlaylist.actionIds.length, 500);
  assert.deepEqual(restored.videoPlaylist.actionIds, d.videoPlaylist.actionIds);
  const plan = M.playlistExportPlan(restored);
  assertBlocked(plan, 'too_many_actions');
  assert.ok(codes(plan).includes('duration_limit'));
  assert.equal(plan.totalDuration, 500);
  assert.equal(restored.actions.length, 500);
});

test('la resolución mantiene el orden y las huérfanas, y devuelve copias independientes', () => {
  const d = freeze(dossier({ videoPlaylist: { actionIds: ['a_second', 'a_missing', 'a_first'] } }));
  const rows = M.resolveVideoPlaylist(d);
  assert.deepEqual(rows.map(row => row.actionId), ['a_second', 'a_missing', 'a_first']);
  assert.deepEqual(rows[1], { actionId: 'a_missing', action: null, sectionId: null, issue: 'missing_action' });
  assert.equal(rows[0].issue, null);
  assert.notStrictEqual(rows[0].action, d.actions[1]);
  rows[0].action.observation = 'Cambio en una copia';
  rows[0].action.media.name = 'otra-etiqueta.mp4';
  assert.equal(d.actions[1].observation, 'Observación sintética.');
  assert.equal(d.actions[1].media.name, 'video-sintetico.mp4');
  assertBlocked(M.playlistExportPlan(d), 'missing_action');
  assert.deepEqual(d.videoPlaylist.actionIds, ['a_second', 'a_missing', 'a_first']);
});

test('los IDs de acciones se resuelven dentro de su dossier y no entre dossiers', () => {
  const first = dossier({ id: 'd_one', actions: [action('a_same', { observation: 'Primera fuente' })], videoPlaylist: { actionIds: ['a_same'] } });
  const second = dossier({ id: 'd_two', actions: [action('a_same', { observation: 'Segunda fuente' })], videoPlaylist: { actionIds: ['a_same'] } });
  const merged = M.mergeWorkspaces(freeze(workspace(first)), freeze(workspace(second)));
  assert.equal(M.resolveVideoPlaylist(merged.dossiers[0])[0].action.observation, 'Primera fuente');
  assert.equal(M.resolveVideoPlaylist(merged.dossiers[1])[0].action.observation, 'Segunda fuente');
});

test('un conflicto de orden conserva dos dossiers y reimportarlo es idempotente', () => {
  const first = freeze(workspace(dossier()));
  const second = freeze(workspace(dossier({ videoPlaylist: { actionIds: ['a_first', 'a_second'] } })));
  const before = [JSON.stringify(first), JSON.stringify(second)];
  const merged = M.mergeWorkspaces(first, second);
  assert.equal(merged.dossiers.length, 2);
  assert.notEqual(merged.dossiers[0].id, merged.dossiers[1].id);
  assert.deepEqual(merged.dossiers.map(d => d.videoPlaylist.actionIds), [
    ['a_second', 'a_first'], ['a_first', 'a_second'],
  ]);
  assert.deepEqual(merged.dossiers[0].actions, merged.dossiers[1].actions);
  assert.deepEqual(M.mergeWorkspaces(merged, second), merged);
  assert.deepEqual([JSON.stringify(first), JSON.stringify(second)], before);
});

test('un respaldo antiguo y el mismo dossier con selección vacía se combinan sin duplicarse', () => {
  const current = dossier({ videoPlaylist: { actionIds: [] } });
  const old = JSON.parse(JSON.stringify(current));
  delete old.videoPlaylist;
  const merged = M.mergeWorkspaces(freeze(workspace(old, 'fa360-rival-v1')), freeze(workspace(current)));
  assert.equal(merged.dossiers.length, 1);
  assert.deepEqual(merged.dossiers[0].videoPlaylist, { actionIds: [] });
});

test('el plan conserva el orden, la precisión y todas las anotaciones aprobadas para el índice', () => {
  const d = freeze(dossier());
  const plan = M.playlistExportPlan(d);
  assert.deepEqual(plan.issues, []);
  assert.deepEqual(plan.intervals.map(i => i.actionId), ['a_second', 'a_first']);
  assert.deepEqual(plan.intervals.map(i => [i.start, i.end]), [[9.125, 10.375], [2.25, 5]]);
  assert.equal(plan.totalDuration, 4);
  const metadata = ['phase', 'subphase', 'playername', 'team', 'review', 'observation',
    'interpretation', 'preparation', 'sourcematch', 'priority'];
  for (const interval of plan.intervals) {
    const original = d.actions.find(a => a.id === interval.actionId);
    for (const field of metadata) assert.equal(interval[field], original[field], field);
    assert.equal(interval.sectionId, 'fase_ofensiva');
    assert.deepEqual(Object.keys(interval).sort(), ['actionId', 'sectionId', 'start', 'end', ...metadata].sort());
  }
  assert.deepEqual(plan.source, d.actions[1].media);
  assert.notStrictEqual(plan.source, d.actions[1].media);
});

test('el plan captura los datos y no cambia si después se edita la selección o la evidencia', () => {
  const d = dossier();
  const plan = M.playlistExportPlan(d);
  d.videoPlaylist.actionIds.reverse();
  d.actions[1].start = '00:30';
  d.actions[1].observation = 'Nueva anotación';
  d.actions[1].media.name = 'renombrado.mp4';
  assert.deepEqual(plan.intervals.map(i => i.actionId), ['a_second', 'a_first']);
  assert.equal(plan.intervals[0].start, 9.125);
  assert.equal(plan.intervals[0].observation, 'Observación sintética.');
  assert.equal(plan.source.name, 'video-sintetico.mp4');
  plan.intervals[1].review = 'Cambio en salida';
  assert.equal(d.actions[0].review, 'Pendiente');
});

test('una acción seleccionada sin tramo válido bloquea toda la exportación y conserva su borrador', () => {
  const invalid = [
    { start: '' }, { start: '12:' }, { end: '' }, { start: '5', end: '5' },
    { start: '8', end: '3' }, { end: '601' }, { start: '-1' },
    { media: null, videourl: '' },
  ];
  for (const patch of invalid) {
    const d = freeze(dossier({ actions: [action('a_first'), action('a_second', patch)] }));
    const before = JSON.stringify(d);
    const plan = M.playlistExportPlan(d);
    assertBlocked(plan, 'invalid_clip');
    assert.equal(plan.issues.find(i => i.code === 'invalid_clip').actionId, 'a_second');
    assert.equal(JSON.stringify(d), before);
  }
});

test('YouTube y vídeos locales distintos bloquean la lista completa sin omitir acciones', () => {
  const youtube = freeze(dossier({ actions: [action('a_first'), action('a_second', { media: null, videourl: YOUTUBE })] }));
  assert.equal(M.resolveVideoPlaylist(youtube)[0].issue, 'non_local_source');
  assertBlocked(M.playlistExportPlan(youtube), 'non_local_source');
  const mixed = freeze(dossier({ actions: [action('a_first'), action('a_second', { media: source({ id: 'local_' + 'b'.repeat(64) }) })] }));
  assertBlocked(M.playlistExportPlan(mixed), 'mixed_sources');
  assert.deepEqual(mixed.videoPlaylist.actionIds, ['a_second', 'a_first']);
});

test('la identidad local ignora el nombre y exige tamaño igual y duración compatible a un segundo', () => {
  const same = dossier({ actions: [
    action('a_first'), action('a_second', { media: source({ name: 'copia-renombrada.mp4', lastModified: 0, duration: 601, mime: '' }) }),
  ] });
  assert.deepEqual(M.playlistExportPlan(freeze(same)).issues, []);
  for (const patch of [{ size: 102401 }, { duration: 601.001 }]) {
    const inconsistent = freeze(dossier({ actions: [action('a_first'), action('a_second', { media: source(patch) })] }));
    assertBlocked(M.playlistExportPlan(inconsistent), 'source_metadata_mismatch');
  }
});

test('el índice usa las siete fases canónicas sin invertir la perspectiva ni reclasificar desconocidas', () => {
  const phases = [
    ['Estructura', '', 'estructura'], ['Organización ofensiva', '', 'fase_ofensiva'],
    ['Transición ataque-defensa', '', 'transicion_ataque_defensa'],
    ['Organización defensiva', '', 'fase_defensiva'],
    ['Transición defensa-ataque', '', 'transicion_defensa_ataque'],
    ['ABP', 'Córner ofensivo', 'abp_ofensivas'], ['ABP', 'Falta defensiva', 'abp_defensivas'],
    ['Sin clasificar', '', null], ['ABP', 'Córner', null],
  ];
  const actions = phases.map(([phase, subphase], i) => action('a_phase_' + i, { phase, subphase, sectionId: null }));
  const d = freeze(dossier({ actions, videoPlaylist: { actionIds: actions.map(a => a.id) } }));
  const plan = M.playlistExportPlan(d);
  assert.deepEqual(plan.issues, []);
  assert.deepEqual(plan.intervals.map(i => i.sectionId), phases.map(p => p[2]));
  assert.deepEqual(plan.intervals.map(i => i.phase), phases.map(p => p[0]));
  assert.ok(plan.intervals.every(i => i.team === 'Rival'));
  const future = freeze(dossier({ actions: [action('a_first', { sectionId: 'fase_futura' })], videoPlaylist: { actionIds: ['a_first'] } }));
  assert.equal(M.playlistExportPlan(future).intervals[0].sectionId, null);
});

test('20 acciones y 300 segundos se aceptan; un milisegundo o una acción adicional bloquean sin recortar', () => {
  assert.equal(M.MAX_PLAYLIST_EXPORT_ACTIONS, 20);
  assert.equal(M.MAX_PLAYLIST_EXPORT_SECONDS, 300);
  const actions = Array.from({ length: 20 }, (_, i) => action('a_limit_' + i, { start: '0', end: '15' }));
  const d = dossier({ actions, videoPlaylist: { actionIds: actions.map(a => a.id) } });
  const accepted = M.playlistExportPlan(freeze(d));
  assert.deepEqual(accepted.issues, []);
  assert.equal(accepted.totalDuration, 300);
  assert.equal(accepted.intervals.length, 20);
  const longer = JSON.parse(JSON.stringify(d));
  longer.actions[0].end = '15.001';
  const longPlan = M.playlistExportPlan(freeze(longer));
  assertBlocked(longPlan, 'duration_limit');
  assert.equal(longPlan.totalDuration, 300.001);
  const extraActions = Array.from({ length: 21 }, (_, i) => action('a_extra_' + i, { start: '0', end: '1' }));
  const extra = freeze(dossier({ actions: extraActions, videoPlaylist: { actionIds: extraActions.map(a => a.id) } }));
  const countPlan = M.playlistExportPlan(extra);
  assertBlocked(countPlan, 'too_many_actions');
  assert.equal(countPlan.totalDuration, 21);
  assert.equal(extra.videoPlaylist.actionIds.length, 21);
});

test('la selección vacía no se exporta y los borradores no seleccionados no impiden exportar otras acciones', () => {
  assertBlocked(M.playlistExportPlan(freeze(dossier({ videoPlaylist: { actionIds: [] } }))), 'empty_playlist');
  const d = freeze(dossier({
    actions: [action('a_first'), action('a_unselected', { start: '', end: '', media: null })],
    videoPlaylist: { actionIds: ['a_first'] },
  }));
  const plan = M.playlistExportPlan(d);
  assert.deepEqual(plan.issues, []);
  assert.deepEqual(plan.intervals.map(i => i.actionId), ['a_first']);
  assert.equal(d.actions[1].draft, true);
});

test('IDs ambiguos dentro de un dossier se rechazan antes de resolver una selección', () => {
  const raw = freeze({ actions: [action('a_same'), action('a_same')], videoPlaylist: { actionIds: ['a_same'] } });
  assert.throws(() => M.resolveVideoPlaylist(raw), { code: 'DUPLICATE_ID' });
  assert.throws(() => M.playlistExportPlan(raw), { code: 'DUPLICATE_ID' });
});
