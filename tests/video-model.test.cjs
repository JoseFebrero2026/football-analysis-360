'use strict';

// Synthetic source descriptors only: these tests do not read real video files,
// inspect a browser, access storage or require a network service.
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

function localSource(extra = {}) {
  return {
    kind: 'local', id: 'local_synthetic_a', name: 'partido-sintetico.mp4',
    size: 102400, lastModified: 1893456000000, duration: 120.125,
    mime: 'video/mp4', ...extra,
  };
}

function localAction(extra = {}) {
  return {
    id: 'a_synthetic', phase: 'Fase ofensiva', sectionId: 'fase_ofensiva',
    subphase: 'Inicio del juego', team: 'Rival', playername: 'Jugador de prueba',
    observation: 'Anotación sintética para comprobar la conservación.',
    interpretation: 'Hipótesis de prueba.', preparation: 'Consigna de prueba.',
    videourl: '', media: localSource(), start: '00:02.125', end: '00:09.875',
    review: 'Pendiente', draft: true, ...extra,
  };
}

function dossier(extra = {}) {
  return M.createDossier({
    id: 'd_synthetic', own: 'Equipo propio sintético', name: 'Rival sintético',
    actions: [localAction()],
    videoWorkspace: { source: localSource(), inPoint: 2.125, outPoint: 9.875 },
    ...extra,
  });
}

function workspace(d) {
  return { schema: M.SCHEMA, dossiers: [d], selected: d.id };
}

test('el respaldo V2 conserva fuente local, milisegundos, marcas y referencias sin cambiar la revisión', () => {
  const d = dossier({
    analystExtension: { note: 'Extensión segura conservada' },
    matchPlan: { decisions: [{
      id: 'p_synthetic', sectionId: 'fase_defensiva', text: 'Decisión sintética',
      owner: 'Rol de prueba', trigger: '', status: 'draft', actionIds: ['a_synthetic'],
    }] },
  });
  d.videoWorkspace.zoom = 2;
  d.actions[0].media.annotation = { origin: 'Fixture generado', tags: ['prueba'] };
  const original = freeze(workspace(d));
  const restored = M.migrateWorkspace(JSON.stringify(original));
  assert.equal(restored.schema, 'fa360-rival-v2');
  assert.deepEqual(restored, original);
  assert.equal(restored.dossiers[0].actions[0].review, 'Pendiente');
  assert.equal(restored.dossiers[0].actions[0].draft, true);
  assert.equal(M.hasClip(restored.dossiers[0].actions[0]), true);
  assert.notStrictEqual(restored.dossiers[0].actions[0].media, original.dossiers[0].actions[0].media);
});

test('seconds conserva formatos heredados y admite fracciones precisas hasta milisegundos', () => {
  const valid = [
    [0, 0], [12, 12], ['00:00', 0], ['01:02', 62], ['1:02:03', 3723],
    ['90:00', 5400], ['0.001', 0.001], ['12.5', 12.5],
    ['01:02.003', 62.003], [' 1:02:03.450 ', 3723.45],
    [4.123456, 4.123], [59.9998, 60],
  ];
  for (const [value, expected] of valid) assert.equal(M.seconds(value), expected, String(value));
  for (const value of ['', '12:', '1.2345', '00:60', '00:60.000', '01:60:00',
    '1:2:3:4', '1.5:02', '1,25', '-1', '+1', '1e2', null, undefined, {},
    -1, NaN, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.equal(M.seconds(value), null, String(value));
  }
});

test('formatTime representa las fracciones y los cambios de minuto y hora sin perder precisión', () => {
  assert.equal(M.formatTime(0), '00:00');
  assert.equal(M.formatTime(2.005), '00:02.005');
  assert.equal(M.formatTime('01:59.1'), '01:59.100');
  assert.equal(M.formatTime(59.9998), '01:00');
  assert.equal(M.formatTime(3600.001), '01:00:00.001');
  assert.equal(M.formatTime('12:34:56.789'), '12:34:56.789');
  assert.equal(M.formatTime('12:'), '');
  assert.equal(M.formatTime(-1), '');
  for (const value of [0, 0.001, 59.999, 60, 3599.999, 3600.001, 100000.125]) {
    assert.equal(M.seconds(M.formatTime(value)), value);
  }
});

test('normalizar una fuente conserva metadatos seguros y no modifica el objeto de origen', () => {
  const source = freeze(localSource({ mime: '', annotation: { note: 'Sin MIME informado' } }));
  const result = M.normalizeMediaSource(source);
  assert.deepEqual(result, source);
  assert.notStrictEqual(result, source);
  assert.equal(M.normalizeMediaSource(null), null);
  assert.equal(M.normalizeMediaSource(undefined), null);
  assert.deepEqual(M.normalizeMediaSource({ kind: 'youtube', url: YOUTUBE }), { kind: 'youtube', url: YOUTUBE });
});

test('los límites y metadatos locales inválidos se rechazan por completo, sin inventar valores', () => {
  const invalid = [
    { kind: 'drive' }, { id: 'external_a' }, { id: '' }, { name: '' },
    { name: '/Users/persona/partido.mp4' }, { name: 'C:\\Videos\\partido.mp4' },
    { size: 0 }, { size: -1 }, { size: 2.5 }, { size: M.LIMITS.MAX_MEDIA_SIZE_BYTES + 1 },
    { duration: 0 }, { duration: -1 }, { duration: Infinity }, { duration: '12' },
    { duration: M.LIMITS.MAX_MEDIA_DURATION + 1 },
    { lastModified: -1 }, { lastModified: 1.5 }, { mime: 'text/html' },
  ];
  for (const patch of invalid) {
    const source = localSource(patch);
    assert.throws(() => M.normalizeMediaSource(source), undefined, JSON.stringify(patch));
    for (const key of Object.keys(patch)) assert.deepEqual(source[key], patch[key]);
  }
  assert.throws(() => M.normalizeMediaSource(localSource({ note: 'x'.repeat(17000) })), { code: 'MEDIA_LIMIT' });
  assert.throws(() => M.normalizeMediaSource({ kind: 'youtube', url: 'https://youtube.com.example.test/watch?v=abcdefghijk' }));
  assert.throws(() => M.normalizeMediaSource({ kind: 'youtube', url: 'javascript:alert(1)' }));
});

test('las fuentes no admiten blobs, handles, contenido incrustado ni rutas de archivos', () => {
  for (const patch of [
    { objectURL: 'blob:https://example.test/temporary' },
    { extra: { link: 'blob:https://example.test/temporary' } },
    { extra: { link: ' b l o b :https://example.test/temporary' } },
    { extra: { link: 'data:video/mp4;base64,AAAA' } },
    { content: 'bytes' }, { file: { name: 'otro.mp4' } },
    { bytes: [0, 1, 2] }, { localPath: '/video/partido.mp4' },
    { url: 'https://example.test/partido.mp4' },
  ]) {
    assert.throws(() => M.normalizeMediaSource(localSource(patch)), { code: 'UNSAFE_MEDIA_DATA' });
  }
  if (typeof Blob === 'function') {
    assert.throws(() => M.normalizeMediaSource(localSource({ uploaded: new Blob(['not a video']) })));
  }
  let getterRead = false;
  const getterSource = localSource();
  Object.defineProperty(getterSource, 'name', { enumerable: true, get() { getterRead = true; return 'hidden.mp4'; } });
  assert.throws(() => M.normalizeMediaSource(getterSource), { code: 'UNSAFE_KEY' });
  assert.equal(getterRead, false);
});

test('un tramo local necesita fuente válida e intervalo real dentro de la duración', () => {
  const source = localSource({ duration: 20 });
  const valid = localAction({ media: source, start: 0.125, end: 19.875 });
  assert.equal(M.hasClip(valid), true);
  assert.deepEqual(M.clipSource(valid), source);
  assert.equal(M.hasClip({ ...valid, end: 20.05 }), true);
  for (const patch of [
    { start: '' }, { end: '' }, { start: -1 }, { start: 2, end: 2 },
    { start: 8, end: 3 }, { end: 20.051 }, { start: 20, end: 20.01 },
    { start: '00:60', end: 70 },
  ]) assert.equal(M.hasClip({ ...valid, ...patch }), false, JSON.stringify(patch));
});

test('una fuente explícita inválida nunca se sustituye silenciosamente por el enlace YouTube heredado', () => {
  const legacy = { videourl: YOUTUBE, start: '01:00.125', end: '01:04.500' };
  assert.equal(M.hasClip(legacy), true);
  assert.deepEqual(M.clipSource(legacy), { kind: 'youtube', url: YOUTUBE });
  assert.equal(M.hasClip({ ...legacy, media: null }), true);
  for (const media of [{ kind: 'unknown', url: YOUTUBE }, {}, localSource({ duration: 0 })]) {
    assert.equal(M.clipSource({ ...legacy, media }), null);
    assert.equal(M.hasClip({ ...legacy, media }), false);
  }
});

test('una acción no admite dos referencias YouTube divergentes entre media y videourl', () => {
  const ambiguous = {
    id: 'a_ambiguous', media: { kind: 'youtube', url: 'https://youtu.be/zyxwvutsrqp' },
    videourl: YOUTUBE, start: 5, end: 15,
  };
  assert.equal(M.clipSource(ambiguous), null);
  assert.equal(M.hasClip(ambiguous), false);
  assert.throws(() => M.createDossier({ actions: [ambiguous] }), { code: 'INVALID_MEDIA_SOURCE' });
  // The generic source helper still supports YouTube in the viewer workspace.
  assert.deepEqual(M.normalizeVideoWorkspace({ source: ambiguous.media }).source, ambiguous.media);
});

test('las marcas incompletas, invertidas o fuera del archivo se recuperan como borrador sin perder el dossier', () => {
  const cases = [
    [{ source: localSource(), inPoint: 2.125, outPoint: null }, ['incomplete_range']],
    [{ source: localSource(), inPoint: 8, outPoint: 3 }, ['inverted_or_empty_range']],
    [{ source: localSource(), inPoint: 130, outPoint: 150 }, ['in_point_outside_source', 'out_point_outside_source']],
    [{ source: null, inPoint: 2, outPoint: 4 }, ['missing_source']],
  ];
  for (const [marks, expectedIssues] of cases) {
    const d = dossier({ videoWorkspace: marks });
    const restored = M.migrateWorkspace(JSON.stringify(workspace(d))).dossiers[0];
    assert.deepEqual(restored.videoWorkspace, marks);
    assert.deepEqual(M.videoWorkspaceIssues(restored.videoWorkspace), expectedIssues);
  }
  const invalidAction = dossier({ actions: [localAction({ start: '00:50', end: '00:40' })] });
  assert.equal(invalidAction.actions[0].start, '00:50');
  assert.equal(invalidAction.actions[0].end, '00:40');
  assert.equal(M.hasClip(invalidAction.actions[0]), false);
});

test('los formatos de marca ilegibles conservan su valor original y una corrección limpia el borrador', () => {
  const marks = freeze({ source: localSource(), inPoint: '12:', outPoint: '00:30.125', zoom: 2 });
  const normalized = M.normalizeVideoWorkspace(marks);
  assert.equal(normalized.inPoint, null);
  assert.equal(normalized.outPoint, 30.125);
  assert.deepEqual(normalized.markerDrafts, { inPoint: '12:' });
  assert.equal(normalized.zoom, 2);
  assert.deepEqual(M.videoWorkspaceIssues(normalized), ['invalid_in_point', 'incomplete_range']);
  assert.deepEqual(M.normalizeVideoWorkspace(JSON.parse(JSON.stringify(normalized))), normalized);
  assert.equal(marks.inPoint, '12:');
  const corrected = M.normalizeVideoWorkspace({ ...normalized, inPoint: 12.5 });
  assert.equal(Object.hasOwn(corrected, 'markerDrafts'), false);
  assert.deepEqual(M.videoWorkspaceIssues(corrected), []);
  const cleared = M.normalizeVideoWorkspace({ source: localSource(), inPoint: null, outPoint: null });
  assert.equal(Object.hasOwn(cleared, 'markerDrafts'), false);
  assert.deepEqual(M.videoWorkspaceIssues(cleared), []);
});

test('las fuentes y marcas sobreviven a conflictos de dossier y la reimportación sigue siendo idempotente', () => {
  const first = dossier();
  const secondSource = localSource({ id: 'local_synthetic_b', name: 'segundo-sintetico.mp4', duration: 250 });
  const second = dossier({
    actions: [localAction({ media: secondSource, start: '01:10.500', end: '01:20.125' })],
    videoWorkspace: { source: secondSource, inPoint: 70.5, outPoint: 80.125 },
  });
  const merged = M.mergeWorkspaces(freeze(workspace(first)), freeze(workspace(second)));
  assert.equal(merged.dossiers.length, 2);
  assert.notEqual(merged.dossiers[0].id, merged.dossiers[1].id);
  assert.equal(merged.dossiers[0].actions[0].media.id, 'local_synthetic_a');
  assert.equal(merged.dossiers[1].actions[0].media.id, 'local_synthetic_b');
  assert.deepEqual(merged.dossiers[1].videoWorkspace, second.videoWorkspace);
  assert.deepEqual(M.mergeWorkspaces(merged, workspace(second)), merged);
});

test('V1 y V2 anteriores reciben un visor vacío sin inventar una fuente local ni convertir estados', () => {
  for (const schema of ['fa360-rival-v1', 'fa360-rival-v2']) {
    const old = freeze({ schema, selected: 'old_dossier', dossiers: [{
      id: 'old_dossier', primaryvideo: YOUTUBE,
      actions: [{ id: 'old_action', videourl: YOUTUBE, start: '01:00', end: '01:10', review: 'Pendiente' }],
    }] });
    const migrated = M.migrateWorkspace(old);
    assert.deepEqual(migrated.dossiers[0].videoWorkspace, { source: null, inPoint: null, outPoint: null });
    assert.equal(migrated.dossiers[0].actions[0].review, 'Pendiente');
    assert.equal(Object.hasOwn(migrated.dossiers[0].actions[0], 'media'), false);
    assert.equal(M.hasClip(migrated.dossiers[0].actions[0]), true);
    assert.equal(Object.hasOwn(old.dossiers[0], 'videoWorkspace'), false);
  }
});

test('una fuente corrupta impide combinar sin alterar ninguno de los respaldos originales', () => {
  const current = freeze(workspace(dossier()));
  const incoming = JSON.parse(JSON.stringify(current));
  incoming.dossiers[0].videoWorkspace.source.objectURL = 'blob:https://example.test/temporary';
  const serializedBefore = JSON.stringify(incoming);
  assert.throws(() => M.mergeWorkspaces(current, incoming), { code: 'UNSAFE_MEDIA_DATA' });
  assert.equal(JSON.stringify(incoming), serializedBefore);
  assert.equal(current.dossiers.length, 1);
  assert.equal(current.dossiers[0].videoWorkspace.source.id, 'local_synthetic_a');
});
