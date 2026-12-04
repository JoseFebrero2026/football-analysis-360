'use strict';

// Synthetic clock calibration only. No match observations, video downloads,
// external services or real player data are used by these scenarios.
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const M = require(process.env.FA360_TEAM_REPORT_MODEL
  ? path.resolve(process.env.FA360_TEAM_REPORT_MODEL)
  : path.resolve(__dirname, '../demo-ipad/assets/team-report-model.js'));

function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function source(extra = {}) {
  return { kind: 'local', id: 'local_clock_synthetic', name: 'reloj-sintetico.mp4',
    size: 102400, lastModified: 1893456000000, duration: 1200, mime: 'video/mp4', ...extra };
}
function segment(extra = {}) {
  return { id: 'clock_first', period: 'first', videoStart: 120, videoEnd: 420, matchStart: 2680, ...extra };
}
function clock(segments = [segment(), segment({ id: 'clock_second', period: 'second', videoStart: 600, videoEnd: 1000, matchStart: 2700 })], videoSource = source()) {
  return { version: 1, sources: [{ source: videoSource, segments }] };
}
function workspace(matchClock) {
  const d = M.createDossier({ id: 'd_clock', actions: [{ id: 'a_clock', phase: 'Fase ofensiva',
    start: '02:00', end: '02:12', media: source(), review: 'Pendiente', observation: 'Anotación sintética' }],
    videoWorkspace: { source: source(), inPoint: 120, outPoint: 132, ...(matchClock === undefined ? {} : { matchClock }) },
    videoPlaylist: { actionIds: ['a_clock'] } });
  return { schema: M.SCHEMA, dossiers: [d], selected: d.id };
}

test('el reloj diferencia añadido de la primera parte y minuto equivalente de la segunda', () => {
  const c = freeze(clock());
  assert.deepEqual(M.matchClockAt(c, source(), 270), {
    period: 'first', seconds: 2830, label: '45+02:10', segmentId: 'clock_first',
  });
  assert.deepEqual(M.matchClockAt(c, source(), 730), {
    period: 'second', seconds: 2830, label: '47:10', segmentId: 'clock_second',
  });
  assert.equal(M.matchClockToVideo(c, source(), 'first', '45+02:10').videoTime, 270);
  assert.equal(M.matchClockToVideo(c, source(), 'second', '47:10').videoTime, 730);
});

test('un vídeo que empieza tarde admite correspondencia parcial sin inventar el inicio del partido', () => {
  const c = clock([segment({ videoStart: 0, videoEnd: 60, matchStart: 754.125 })]);
  assert.equal(M.matchClockAt(c, source(), 0).label, '12:34.125');
  assert.equal(M.matchClockAt(c, source(), 10.25).label, '12:44.375');
  assert.equal(M.matchClockToVideo(c, source(), 'first', '12:40.125').videoTime, 6);
  assert.equal(M.matchClockToVideo(c, source(), 'first', '00:00'), null);
  assert.equal(M.matchClockAt(c, source(), 60.001), null);
});

test('el descanso y los huecos sin calibrar no reciben un minuto calculado', () => {
  const c = clock();
  for (const t of [0, 119.999, 420.001, 500, 599.999, 1000.001, 1200]) assert.equal(M.matchClockAt(c, source(), t), null);
  assert.equal(M.matchClockAt(c, source(), 120).label, '44:40');
  assert.equal(M.matchClockAt(c, source(), 420).label, '45+04:40');
  assert.equal(M.matchClockAt(c, source(), 600).label, '45:00');
  assert.equal(M.matchClockToVideo(c, source(), 'first', '30:00'), null);
  assert.equal(M.matchClockToVideo(c, source(), 'second', '60:00'), null);
});

test('el formato admite minutos acumulados, añadido y milisegundos sin confundir minutos con segundos', () => {
  const cases = [
    ['00:00', 'first', 0], ['47:10', 'first', 2830], ['45+02:10', 'first', 2830],
    ['67:01.005', 'second', 4021.005], ['90+03:00.125', 'second', 5580.125],
    ['105+01:10', 'extra_first', 6370], ['120+02:12', 'extra_second', 7332],
    [' 45:00 ', 'second', 2700],
  ];
  for (const [value, period, expected] of cases) assert.equal(M.parseMatchTime(value, period), expected);
  for (const [value, period] of [
    ['45', 'first'], [45, 'first'], ['1:2', 'first'], ['01:60', 'first'], ['00:00.0000', 'first'],
    ['01:02:03', 'second'], ['45+02:10', 'second'], ['90+02:10', 'first'], ['45:00', 'extra_first'],
    ['100:00', 'extra_second'], ['45:00', 'unknown'], ['-01:00', 'first'], ['1e2:00', 'first'],
    ['45+02', 'first'], ['45+02:60', 'first'], ['1440:01', 'first'], ['', 'first'], [null, 'first'],
  ]) assert.equal(M.parseMatchTime(value, period), null, String(value) + ' / ' + period);
  assert.equal(M.formatMatchTime(4021.005, 'second'), '67:01.005');
  assert.equal(M.formatMatchTime(2700, 'first'), '45:00');
  assert.equal(M.formatMatchTime(2700.001, 'first'), '45+00:00.001');
  assert.equal(M.formatMatchTime(6370, 'extra_first'), '105+01:10');
  for (const [value, period] of [[-1, 'first'], [NaN, 'first'], ['2700', 'first'], [1, 'second'], [1, 'invalid']]) {
    assert.equal(M.formatMatchTime(value, period), '');
  }
});

test('las dos partes de la prórroga se consultan por periodo propio', () => {
  const c = clock([
    segment({ id: 'et_1', period: 'extra_first', videoStart: 100, videoEnd: 200, matchStart: 6270 }),
    segment({ id: 'et_2', period: 'extra_second', videoStart: 400, videoEnd: 500, matchStart: 7170 }),
  ]);
  assert.equal(M.matchClockAt(c, source(), 140).label, '105+00:10');
  assert.equal(M.matchClockAt(c, source(), 440).label, '120+00:10');
  assert.equal(M.matchClockToVideo(c, source(), 'extra_first', '105+00:10').videoTime, 140);
  assert.equal(M.matchClockToVideo(c, source(), 'second', '105:10'), null);
});

test('en un límite compartido manda el tramo que empieza, mientras el rango conserva su tramo de origen', () => {
  const c = clock([
    segment({ id: 's_a', videoStart: 0, videoEnd: 60, matchStart: 0 }),
    segment({ id: 's_b', videoStart: 60, videoEnd: 120, matchStart: 60 }),
  ]);
  assert.equal(M.matchClockAt(c, source(), 60).segmentId, 's_b');
  assert.equal(M.matchClockToVideo(c, source(), 'first', '01:00').segmentId, 's_b');
  assert.deepEqual(M.matchClockRange(c, source(), 50, 60), {
    period: 'first', start: 50, end: 60, startLabel: '00:50', endLabel: '01:00', segmentId: 's_a',
  });
  assert.equal(M.matchClockRange(c, source(), 60, 70).segmentId, 's_b');
  assert.equal(M.matchClockRange(c, source(), 50, 70), null);
});

test('un salto de la grabación no interpola las imágenes que faltan', () => {
  const c = clock([
    segment({ id: 's_before_cut', videoStart: 0, videoEnd: 60, matchStart: 0 }),
    segment({ id: 's_after_cut', videoStart: 60, videoEnd: 120, matchStart: 180 }),
  ]);
  assert.equal(M.matchClockAt(c, source(), 60).label, '03:00');
  assert.equal(M.matchClockToVideo(c, source(), 'first', '02:00'), null);
  assert.equal(M.matchClockRange(c, source(), 50, 70), null);
});

test('los rangos solo se calculan si están completos dentro de un único tramo', () => {
  const c = clock();
  assert.deepEqual(M.matchClockRange(c, source(), 139.875, 145.125), {
    period: 'first', start: 2699.875, end: 2705.125,
    startLabel: '44:59.875', endLabel: '45+00:05.125', segmentId: 'clock_first',
  });
  for (const [start, end] of [[119, 130], [400, 610], [419, 421], [130, 130], [140, 130], [-1, 200], [NaN, 200]]) {
    assert.equal(M.matchClockRange(c, source(), start, end), null);
  }
});

test('la identidad local depende del ID, tamaño y duración compatible, no del nombre o la fecha', () => {
  const c = clock();
  const renamed = source({ name: 'copia-renombrada.mp4', lastModified: 0 });
  assert.equal(M.matchClockSourceKey(renamed), M.matchClockSourceKey(source()));
  assert.equal(M.matchClockAt(c, renamed, 200).segmentId, 'clock_first');
  for (const changed of [source({ id: 'local_other' }), source({ size: 102401 }), source({ duration: 1201.001 })]) {
    assert.notEqual(M.matchClockSourceKey(changed), M.matchClockSourceKey(source()));
    assert.equal(M.matchClockAt(c, changed, 200), null);
    assert.equal(M.matchClockRange(c, changed, 200, 210), null);
    assert.equal(M.matchClockToVideo(c, changed, 'first', '46:00'), null);
  }
  assert.equal(M.matchClockSourceKey(null), '');
  assert.equal(M.matchClockSourceKey({ kind: 'local' }), '');
});

test('revincular un archivo renombrado con duración compatible recupera su descriptor canónico sin desplazar tiempos', () => {
  const c = freeze(clock());
  for (const duration of [1199, 1199.99, 1200.001, 1200.01, 1201]) {
    const observed = freeze(source({ duration, name: 'copia.mp4', lastModified: 0 }));
    const canonical = M.canonicalMatchClockSource(c, observed);
    assert.deepEqual(canonical, source());
    assert.notStrictEqual(canonical, c.sources[0].source);
    assert.equal(M.matchClockAt(c, observed, 270).seconds, 2830);
    assert.equal(M.matchClockToVideo(c, observed, 'first', '45+02:10').videoTime, 270);
    assert.equal(M.matchClockRange(c, observed, 270, 280).start, 2830);
    assert.equal(observed.duration, duration);
    assert.equal(c.sources[0].segments[0].videoStart, 120);
    assert.equal(c.sources[0].segments[0].matchStart, 2680);
  }
});

test('una fuente contradictoria se rechaza; una fuente nueva o YouTube conserva sus propios metadatos', () => {
  const c = freeze(clock());
  for (const bad of [source({ size: 102401 }), source({ duration: 1198.999 }), source({ duration: 1201.001 })]) {
    assert.throws(() => M.canonicalMatchClockSource(c, bad), { code: 'INVALID_MEDIA_SOURCE' });
    assert.equal(M.matchClockAt(c, bad, 270), null);
    assert.equal(M.matchClockToVideo(c, bad, 'first', '45+02:10'), null);
    assert.equal(M.matchClockRange(c, bad, 270, 280), null);
  }
  const unknown = source({ id: 'local_other', name: 'otro.mp4', duration: 500 });
  assert.deepEqual(M.canonicalMatchClockSource(c, unknown), unknown);
  assert.notStrictEqual(M.canonicalMatchClockSource(c, unknown), unknown);
  const yt = { kind: 'youtube', url: 'https://youtu.be/abcdefghijk?t=3' };
  assert.deepEqual(M.canonicalMatchClockSource(c, yt), yt);
  assert.equal(M.canonicalMatchClockSource(c, null), null);
  assert.throws(() => M.canonicalMatchClockSource({ version: 2, sources: [] }, source()), { code: 'INVALID_MATCH_CLOCK' });
  assert.throws(() => M.canonicalMatchClockSource(c, source({ objectURL: 'blob:temporary' })), { code: 'UNSAFE_MEDIA_DATA' });
});

test('YouTube usa el ID del vídeo y distingue una URL parecida o un vídeo distinto', () => {
  const yt = { kind: 'youtube', url: 'https://youtu.be/abcdefghijk?t=3' };
  const c = clock([segment()], yt);
  assert.equal(M.matchClockSourceKey(yt), 'youtube:abcdefghijk');
  assert.equal(M.matchClockAt(c, { kind: 'youtube', url: 'https://www.youtube.com/watch?v=abcdefghijk' }, 200).label, '45+01:00');
  assert.equal(M.matchClockAt(c, { kind: 'youtube', url: 'https://youtu.be/zyxwvutsrqp' }, 200), null);
  assert.equal(M.matchClockSourceKey({ kind: 'youtube', url: 'https://youtube.com.example.test/watch?v=abcdefghijk' }), '');
});

test('se rechazan solapamientos de vídeo aunque cambie el periodo y minutos ambiguos dentro del mismo periodo', () => {
  const invalid = [
    [segment(), segment({ id: 'overlap_video', period: 'second', videoStart: 300, videoEnd: 700, matchStart: 2700 })],
    [segment(), segment({ id: 'overlap_match', videoStart: 600, videoEnd: 700, matchStart: 2800 })],
  ];
  for (const segments of invalid) {
    assert.throws(() => M.normalizeMatchClock(clock(segments)), { code: 'MATCH_CLOCK_OVERLAP' });
    assert.equal(M.matchClockAt(clock(segments), source(), 200), null);
  }
  assert.doesNotThrow(() => M.normalizeMatchClock(clock()));
});

test('los límites, periodos y tiempos inválidos se rechazan sin sustituir ni truncar el dato', () => {
  for (const patch of [
    { id: '' }, { period: '' }, { period: 'third' }, { videoStart: -1 }, { videoStart: '120' },
    { videoStart: NaN }, { videoEnd: Infinity }, { videoEnd: 120 }, { videoEnd: 119 },
    { videoEnd: 1200.001 }, { matchStart: -1 }, { matchStart: '44:40' },
    { period: 'second', matchStart: 2699.999 }, { matchStart: 86400 },
  ]) {
    const raw = clock([segment(patch)]);
    const before = JSON.stringify(raw);
    assert.throws(() => M.normalizeMatchClock(raw), undefined, JSON.stringify(patch));
    assert.equal(JSON.stringify(raw), before);
  }
  for (const raw of [{ version: 2, sources: [] }, { version: '1', sources: [] }, { sources: {} },
    { sources: [{ source: null, segments: [] }] }, { sources: [{ source: source(), segments: {} }] }]) {
    assert.throws(() => M.normalizeMatchClock(raw));
  }
  const tooManySources = { sources: Array.from({ length: 51 }, (_, n) => ({ source: source({ id: 'local_' + n }), segments: [] })) };
  assert.throws(() => M.normalizeMatchClock(tooManySources), { code: 'MATCH_CLOCK_LIMIT' });
  const tooManySegments = clock(Array.from({ length: 101 }, (_, n) => segment({ id: 's_' + n, videoStart: n * 2, videoEnd: n * 2 + 1, matchStart: n * 2 })));
  assert.throws(() => M.normalizeMatchClock(tooManySegments), { code: 'MATCH_CLOCK_LIMIT' });
});

test('los identificadores duplicados y metadatos contradictorios de la misma fuente son un error explícito', () => {
  const duplicateSource = clock();
  duplicateSource.sources.push({ source: source({ duration: 1300 }), segments: [] });
  assert.throws(() => M.normalizeMatchClock(duplicateSource), { code: 'DUPLICATE_ID' });
  const duplicateSegment = clock([segment(), segment({ videoStart: 500, videoEnd: 600, matchStart: 3100 })]);
  assert.throws(() => M.normalizeMatchClock(duplicateSegment), { code: 'DUPLICATE_ID' });
  const duplicateYT = { sources: [
    { source: { kind: 'youtube', url: 'https://youtu.be/abcdefghijk' }, segments: [] },
    { source: { kind: 'youtube', url: 'https://youtube.com/watch?v=abcdefghijk' }, segments: [] },
  ] };
  assert.throws(() => M.normalizeMatchClock(duplicateYT), { code: 'DUPLICATE_ID' });
});

test('la normalización conserva extensiones seguras y no ejecuta getters ni acepta claves peligrosas', () => {
  const c = clock();
  c.analystNote = 'Calibración sintética';
  c.sources[0].annotation = { origin: 'Prueba' };
  c.sources[0].segments[0].analystNote = 'Continuidad revisada manualmente';
  freeze(c);
  assert.deepEqual(M.normalizeMatchClock(c), c);
  assert.notStrictEqual(M.normalizeMatchClock(c), c);
  assert.deepEqual(M.normalizeMatchClock(JSON.parse(JSON.stringify(c))), c);
  let invoked = false;
  const getter = clock();
  Object.defineProperty(getter.sources[0].segments[0], 'videoStart', { get() { invoked = true; return 120; }, enumerable: true });
  assert.throws(() => M.normalizeMatchClock(getter), { code: 'UNSAFE_KEY' });
  assert.equal(invoked, false);
  assert.throws(() => M.normalizeMatchClock(JSON.parse('{"sources":[],"__proto__":{"polluted":true}}')), { code: 'UNSAFE_KEY' });
  assert.throws(() => M.normalizeMatchClock(clock([segment()], source({ blobURL: 'blob:temporary' }))), { code: 'UNSAFE_MEDIA_DATA' });
});

test('el respaldo y la recarga conservan reloj, marcas y revisión sin añadir un reloj a dossiers antiguos', () => {
  const original = freeze(workspace(clock()));
  const restored = M.migrateWorkspace(JSON.stringify(original));
  assert.deepEqual(restored, original);
  assert.equal(restored.dossiers[0].videoWorkspace.inPoint, 120);
  assert.equal(restored.dossiers[0].actions[0].review, 'Pendiente');
  assert.equal(restored.dossiers[0].actions[0].start, '02:00');
  assert.deepEqual(restored.dossiers[0].videoPlaylist.actionIds, ['a_clock']);
  assert.equal(Object.hasOwn(M.migrateWorkspace(workspace()).dossiers[0].videoWorkspace, 'matchClock'), false);
  assert.deepEqual(M.normalizeMatchClock(undefined), { version: 1, sources: [] });
});

test('recalibrar el reloj modifica solo su correspondencia, no los archivos de tiempo ni el estado de las acciones', () => {
  const original = workspace(clock());
  const modified = JSON.parse(JSON.stringify(original));
  modified.dossiers[0].videoWorkspace.matchClock.sources[0].segments[0].matchStart += 5;
  const safe = M.migrateWorkspace(modified);
  assert.deepEqual(safe.dossiers[0].actions, original.dossiers[0].actions);
  assert.deepEqual(safe.dossiers[0].videoPlaylist, original.dossiers[0].videoPlaylist);
  assert.equal(safe.dossiers[0].videoWorkspace.inPoint, original.dossiers[0].videoWorkspace.inPoint);
  assert.equal(safe.dossiers[0].videoWorkspace.outPoint, original.dossiers[0].videoWorkspace.outPoint);
  assert.equal(M.matchClockAt(safe.dossiers[0].videoWorkspace.matchClock, source(), 270).seconds, 2835);
});

test('los conflictos de importación conservan ambas calibraciones y la reimportación es idempotente', () => {
  const original = freeze(workspace(clock()));
  const conflicting = JSON.parse(JSON.stringify(original));
  conflicting.dossiers[0].videoWorkspace.matchClock.sources[0].segments[0].matchStart += 2;
  const merged = M.mergeWorkspaces(original, conflicting);
  assert.equal(merged.dossiers.length, 2);
  assert.notEqual(merged.dossiers[0].id, merged.dossiers[1].id);
  assert.equal(merged.dossiers[0].videoWorkspace.matchClock.sources[0].segments[0].matchStart, 2680);
  assert.equal(merged.dossiers[1].videoWorkspace.matchClock.sources[0].segments[0].matchStart, 2682);
  assert.deepEqual(M.mergeWorkspaces(merged, conflicting), merged);
  assert.equal(original.dossiers.length, 1);
});

test('una importación con reloj inválido falla completa y mantiene ambos respaldos originales', () => {
  const original = freeze(workspace(clock()));
  const incoming = JSON.parse(JSON.stringify(original));
  incoming.dossiers[0].videoWorkspace.matchClock.sources[0].segments[0].videoEnd = 1800;
  const before = JSON.stringify(incoming);
  assert.throws(() => M.mergeWorkspaces(original, incoming), { code: 'INVALID_MATCH_TIME' });
  assert.equal(JSON.stringify(incoming), before);
  assert.equal(original.dossiers[0].videoWorkspace.matchClock.sources[0].segments[0].videoEnd, 420);
});
