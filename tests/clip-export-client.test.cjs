'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { Blob } = require('node:buffer');

const clientPath = process.env.FA360_CLIP_CLIENT || path.join(__dirname, '../demo-ipad/assets/clip-export.js');
const clientSource = fs.readFileSync(clientPath, 'utf8');

function harness(overrides = {}) {
  const workers = [];
  const timers = new Map();
  let now = 1000000;
  let timerId = 0;
  class Clock extends Date {
    static now() { return now; }
  }
  class WorkerDouble {
    constructor(url, options) {
      this.url = url;
      this.options = options;
      this.sent = [];
      this.terminateCount = 0;
      workers.push(this);
    }
    postMessage(data) { this.sent.push(data); }
    terminate() { this.terminateCount++; }
    reply(data) { if (this.onmessage) this.onmessage({ data }); }
  }
  const window = {};
  const context = {
    window,
    document: {
      currentScript: { src: 'https://example.test/demo-ipad/assets/clip-export.js?v=1.33.0' },
      baseURI: 'https://example.test/demo-ipad/',
    },
    Worker: WorkerDouble,
    Blob,
    URL,
    WritableStream,
    Date: Clock,
    setInterval(callback) { const id = ++timerId; timers.set(id, callback); return id; },
    clearInterval(id) { timers.delete(id); },
    ...overrides,
  };
  vm.runInNewContext(clientSource, context, { filename: clientPath });
  return {
    api: window.FA360ClipExport,
    workers,
    timers,
    advance(milliseconds) {
      now += milliseconds;
      for (const callback of [...timers.values()]) callback();
    },
  };
}

function request(extra = {}) {
  const file = new Blob(['synthetic input bytes'], { type: 'video/mp4' });
  return {
    file,
    source: { kind: 'local', id: 'local_fixture', name: 'fixture.mp4', size: file.size,
      lastModified: 0, duration: 15, mime: 'video/mp4' },
    start: 2.25,
    end: 5,
    ...extra,
  };
}

// MP4 content validation belongs to the independently tested worker/core.
// This opaque Blob exercises only the client result and resource contract.
function result(extra = {}) {
  return {
    blob: new Blob(['opaque validated output bytes'], { type: 'video/mp4' }),
    mime: 'video/mp4', requestedStart: 2.25, requestedEnd: 5,
    duration: 2.763333, audioStatus: 'preserved', ...extra,
  };
}

function bundleRequest(extra = {}) {
  const { file, source } = request();
  return {
    file, source, title: 'Selección técnica',
    intervals: [
      { actionId: 'a_late', start: 7.25, end: 9, sectionId: 'fase_defensiva',
        phase: 'Fase defensiva', subphase: 'Bloque medio', playername: 'Jugador sintético',
        team: 'Rival', review: 'Pendiente', observation: 'Observación sintética tardía.',
        interpretation: 'Hipótesis sintética.', preparation: 'Consigna sintética.',
        sourcematch: 'Partido de prueba', priority: 'Alta' },
      { actionId: 'a_early', start: 2.25, end: 5, sectionId: 'fase_ofensiva',
        phase: 'Fase ofensiva', subphase: 'Inicio del juego', playername: '',
        team: 'Rival', review: 'Observada', observation: 'Observación sintética inicial.',
        interpretation: '', preparation: '', sourcematch: 'Partido de prueba', priority: 'Media' },
    ],
    ...extra,
  };
}

// ZIP bytes, like MP4 bytes above, are opaque here: only the client protocol is tested.
function bundleResult(extra = {}, intervals = bundleRequest().intervals) {
  const files = intervals.map((interval, index) => ({
    actionId: interval.actionId,
    filename: String(index + 1).padStart(2, '0') + '_accion.mp4',
    requestedStart: interval.start,
    requestedEnd: interval.end,
    duration: interval.end - interval.start + 0.013333,
    audioStatus: 'preserved',
  }));
  return {
    blob: new Blob(['opaque validated ZIP bytes'], { type: 'application/zip' }),
    mime: 'application/zip', count: files.length,
    totalRequestedDuration: intervals.reduce((total, item) => total + item.end - item.start, 0),
    totalDuration: files.reduce((total, file) => total + file.duration, 0),
    files, ...extra,
  };
}

function assertReleased(h, worker) {
  assert.equal(worker.terminateCount, 1, 'the worker must be terminated exactly once');
  assert.equal(worker.onmessage, null);
  assert.equal(worker.onerror, null);
  assert.equal(worker.onmessageerror, null);
  assert.equal(h.timers.size, 0, 'no timeout interval may remain');
}

test('solo el jobId actual entrega el clip; progreso completo no equivale a resultado', async () => {
  const h = harness();
  const progress = [];
  const options = request({ onProgress(value) { progress.push(value); } });
  const job = h.api.start(options);
  const worker = h.workers[0];
  const jobId = worker.sent[0].jobId;
  let settled = false;
  job.promise.then(() => { settled = true; });

  worker.reply({ type: 'progress', jobId: 'old-job', progress: 0.8 });
  worker.reply({ type: 'ready', jobId: 'old-job', result: result() });
  await Promise.resolve();
  assert.deepEqual(progress, []);
  assert.equal(settled, false);

  worker.reply({ type: 'progress', jobId, progress: 1 });
  await Promise.resolve();
  assert.equal(settled, false, 'a completed percentage cannot expose a partial file');
  assert.equal(progress.length, 1);
  assert.ok(progress[0] >= 0 && progress[0] < 1);

  options.source.id = 'local_different';
  options.source.name = 'different.mp4';
  assert.equal(worker.sent[0].source.id, 'local_fixture', 'source metadata is captured at start');
  worker.reply({ type: 'ready', jobId, result: result() });
  const output = await job.promise;
  assert.equal(output.sourceId, 'local_fixture');
  assert.equal(output.requestedStart, 2.25);
  assert.equal(output.requestedEnd, 5);
  assert.ok(output.blob instanceof Blob);
  assertReleased(h, worker);
});

test('cancelar rechaza con AbortError, libera recursos y descarta un ready tardío', async () => {
  const h = harness();
  const progress = [];
  const job = h.api.start(request({ onProgress(value) { progress.push(value); } }));
  const worker = h.workers[0];
  const jobId = worker.sent[0].jobId;
  const queuedListener = worker.onmessage;
  let delivered = false;
  job.promise.then(() => { delivered = true; }, () => {});
  const rejection = assert.rejects(job.promise, error => error.name === 'AbortError' && error.code === 'CANCELED');
  job.cancel();
  await rejection;
  queuedListener({ data: { type: 'ready', jobId, result: result() } });
  queuedListener({ data: { type: 'progress', jobId, progress: 0.9 } });
  await Promise.resolve();
  assert.equal(delivered, false);
  assert.deepEqual(progress, []);
  job.cancel();
  assertReleased(h, worker);
});

test('un error del core rechaza el trabajo y no admite una salida posterior', async () => {
  const h = harness();
  const job = h.api.start(request());
  const worker = h.workers[0];
  const jobId = worker.sent[0].jobId;
  const queuedListener = worker.onmessage;
  const rejection = assert.rejects(job.promise, error => error.code === 'UNSUPPORTED_AUDIO');
  worker.reply({ type: 'error', jobId, code: 'UNSUPPORTED_AUDIO', message: 'Audio no compatible.' });
  await rejection;
  queuedListener({ data: { type: 'ready', jobId, result: result() } });
  assertReleased(h, worker);
});

test('los fallos del worker y de transferencia rechazan y limpian el trabajo', async () => {
  for (const [event, code] of [['onerror', 'WORKER_ERROR'], ['onmessageerror', 'WORKER_MESSAGE']]) {
    const h = harness();
    const job = h.api.start(request());
    const worker = h.workers[0];
    const rejection = assert.rejects(job.promise, error => error.code === code);
    worker[event]({ preventDefault() {} });
    await rejection;
    assertReleased(h, worker);
  }
});

test('una salida vacía, con rango distinto o metadatos inválidos nunca se ofrece como clip', async () => {
  const invalid = [
    null,
    result({ blob: new Blob([]) }),
    result({ blob: { size: 12, type: 'video/mp4' } }),
    result({ mime: 'video/webm' }),
    result({ requestedStart: 2.5 }),
    result({ requestedEnd: 5.1 }),
    result({ duration: 0 }),
    result({ duration: NaN }),
    result({ audioStatus: 'discarded' }),
  ];
  for (const badResult of invalid) {
    const h = harness();
    const job = h.api.start(request());
    const worker = h.workers[0];
    const rejection = assert.rejects(job.promise, error => error.code === 'INVALID_RESULT');
    worker.reply({ type: 'ready', jobId: worker.sent[0].jobId, result: badResult });
    await rejection;
    assertReleased(h, worker);
  }
});

test('un trabajo sin respuesta caduca y libera el worker y el temporizador', async () => {
  const h = harness();
  const job = h.api.start(request());
  const worker = h.workers[0];
  const queuedListener = worker.onmessage;
  const rejection = assert.rejects(job.promise, error => error.code === 'EXPORT_TIMEOUT');
  h.advance(91000);
  await rejection;
  queuedListener({ data: { type: 'ready', jobId: worker.sent[0].jobId, result: result() } });
  assertReleased(h, worker);
});

test('el progreso periódico no permite superar el tiempo máximo del trabajo', async () => {
  const h = harness();
  const job = h.api.start(request());
  const worker = h.workers[0];
  const jobId = worker.sent[0].jobId;
  const rejection = assert.rejects(job.promise, error => error.code === 'EXPORT_TIMEOUT');
  for (let minute = 0; minute < 10; minute++) {
    h.advance(60000);
    worker.reply({ type: 'progress', jobId, progress: 0.5 });
  }
  assert.equal(worker.terminateCount, 0);
  h.advance(5001);
  await rejection;
  assertReleased(h, worker);
});

test('la entrada inválida se rechaza antes de crear un worker', async () => {
  const h = harness();
  const options = request();
  options.source.size++;
  const job = h.api.start(options);
  await assert.rejects(job.promise, error => error.code === 'INVALID_INPUT');
  assert.equal(h.workers.length, 0);
  assert.equal(h.timers.size, 0);
});

test('un navegador sin worker no inicia procesamiento ni deja temporizadores', async () => {
  const h = harness({ Worker: undefined });
  assert.equal(h.api.supported(), false);
  const job = h.api.start(request());
  await assert.rejects(job.promise, error => error.code === 'UNSUPPORTED_BROWSER');
  assert.equal(h.workers.length, 0);
  assert.equal(h.timers.size, 0);
});

test('el paquete captura orden, textos, título y fuente y acepta solo el ZIP del trabajo actual', async () => {
  const h = harness();
  const options = bundleRequest();
  const capturedIntervals = JSON.parse(JSON.stringify(options.intervals));
  const capturedSource = JSON.parse(JSON.stringify(options.source));
  const job = h.api.startBundle(options);
  const worker = h.workers[0];
  assert.ok(new URL(worker.url).pathname.endsWith('/clip-bundle-worker.mjs'));
  const jobId = worker.sent[0].jobId;
  let delivered = false;
  job.promise.then(() => { delivered = true; }, () => {});
  worker.reply({ type: 'ready', jobId: 'old-bundle', result: bundleResult() });
  await Promise.resolve();
  assert.equal(delivered, false);

  options.intervals.reverse();
  options.intervals[0].start = 0;
  options.intervals[0].observation = 'Anotación cambiada después de iniciar';
  options.intervals[0].review = 'Nueva revisión';
  options.source.id = 'local_other';
  options.source.name = 'other.mp4';
  options.title = 'Otro título';
  assert.deepEqual(JSON.parse(JSON.stringify(worker.sent[0].intervals)), capturedIntervals);
  assert.deepEqual(JSON.parse(JSON.stringify(worker.sent[0].source)), capturedSource);
  assert.equal(worker.sent[0].title, 'Selección técnica');

  worker.reply({ type: 'ready', jobId, result: bundleResult({}, capturedIntervals) });
  const output = await job.promise;
  assert.equal(output.sourceId, capturedSource.id);
  assert.equal(output.mime, 'application/zip');
  assert.equal(output.blob.type, 'application/zip');
  assert.match(output.filename, /Seleccion_tecnica\.zip$/);
  assert.deepEqual(output.files.map(file => file.actionId), ['a_late', 'a_early']);
  assert.equal(output.count, 2);
  assert.equal(output.totalRequestedDuration, 4.5);
  assert.equal(output.totalDuration, output.files[0].duration + output.files[1].duration);
  assertReleased(h, worker);
});

test('un ZIP con MIME, recuento, orden, nombres, rangos o totales incoherentes se rechaza completo', async () => {
  const changedFile = patch => {
    const output = bundleResult();
    Object.assign(output.files[0], patch);
    return output;
  };
  const duplicateNames = bundleResult();
  duplicateNames.files[1].filename = duplicateNames.files[0].filename;
  const reversed = bundleResult();
  reversed.files.reverse();
  const missingFile = bundleResult();
  missingFile.files.pop();
  const invalid = [
    null,
    bundleResult({ blob: new Blob([], { type: 'application/zip' }) }),
    bundleResult({ blob: { size: 12, type: 'application/zip' } }),
    bundleResult({ mime: 'video/mp4' }),
    bundleResult({ blob: new Blob(['output'], { type: 'video/mp4' }) }),
    bundleResult({ count: 1 }), bundleResult({ count: '2' }),
    bundleResult({ files: [] }), bundleResult({ files: null }),
    missingFile, reversed, duplicateNames,
    changedFile({ filename: '../accion.mp4' }),
    changedFile({ filename: '01_accion.webm' }),
    changedFile({ actionId: 'a_different' }),
    changedFile({ requestedStart: 7.5 }), changedFile({ requestedEnd: 9.5 }),
    changedFile({ duration: 0 }), changedFile({ duration: NaN }),
    changedFile({ audioStatus: 'discarded' }),
    bundleResult({ totalRequestedDuration: 4.4 }),
    bundleResult({ totalRequestedDuration: NaN }),
    bundleResult({ totalDuration: 4.5 }), bundleResult({ totalDuration: NaN }),
  ];
  for (const badResult of invalid) {
    const h = harness();
    const job = h.api.startBundle(bundleRequest());
    const worker = h.workers[0];
    const rejection = assert.rejects(job.promise, error => error.code === 'INVALID_RESULT');
    worker.reply({ type: 'ready', jobId: worker.sent[0].jobId, result: badResult });
    await rejection;
    assertReleased(h, worker);
  }
});

test('un resultado ZIP con una posición vacía no puede hacerse pasar por una lista completa', async () => {
  const h = harness();
  const job = h.api.startBundle(bundleRequest());
  const worker = h.workers[0];
  const badResult = bundleResult();
  const sparseFiles = Array(2);
  sparseFiles[0] = badResult.files[0];
  badResult.files = sparseFiles;
  badResult.totalDuration = sparseFiles[0].duration;
  const rejection = assert.rejects(job.promise, error => error.code === 'INVALID_RESULT');
  worker.reply({ type: 'ready', jobId: worker.sent[0].jobId, result: badResult });
  await rejection;
  assertReleased(h, worker);
});

test('listas vacías, 21 acciones, IDs repetidos o más de 300 segundos fallan antes de crear el worker', async () => {
  const cases = [
    [[], 'INVALID_SELECTION'], [null, 'INVALID_SELECTION'],
    [Array.from({ length: 21 }, (_, i) => ({ actionId: 'a_' + i, start: 0, end: 1 })), 'INVALID_SELECTION'],
    [[{ actionId: 'a_same', start: 0, end: 1 }, { actionId: 'a_same', start: 2, end: 3 }], 'INVALID_SELECTION'],
    [[{ actionId: '', start: 0, end: 1 }], 'INVALID_SELECTION'],
    [[{ actionId: 'a_invalid', start: 2, end: 2 }], 'INVALID_SELECTION'],
    [[{ actionId: 'a_invalid', start: -1, end: 2 }], 'INVALID_SELECTION'],
    [[{ actionId: 'a_long', start: 0, end: 300.001 }], 'RANGE_TOO_LONG'],
  ];
  for (const [intervals, code] of cases) {
    const h = harness();
    const options = bundleRequest({ intervals });
    options.source.duration = 600;
    const job = h.api.startBundle(options);
    await assert.rejects(job.promise, error => error.code === code);
    assert.equal(h.workers.length, 0);
    assert.equal(h.timers.size, 0);
  }
});

test('el paquete acepta el límite completo de 20 acciones y 300 segundos sin truncarlo', async () => {
  const h = harness();
  const intervals = Array.from({ length: 20 }, (_, i) => ({ actionId: 'a_' + i, start: 0, end: 15 }));
  const job = h.api.startBundle(bundleRequest({ intervals }));
  const worker = h.workers[0];
  assert.equal(worker.sent[0].intervals.length, 20);
  worker.reply({ type: 'ready', jobId: worker.sent[0].jobId, result: bundleResult({}, intervals) });
  const output = await job.promise;
  assert.equal(output.count, 20);
  assert.equal(output.totalRequestedDuration, 300);
  assert.equal(output.files.length, 20);
  assertReleased(h, worker);
});

test('cancelar un paquete termina el worker, rechaza e ignora ZIP y progreso tardíos', async () => {
  const h = harness();
  const progress = [];
  const job = h.api.startBundle(bundleRequest({ onProgress(value) { progress.push(value); } }));
  const worker = h.workers[0];
  const jobId = worker.sent[0].jobId;
  const queuedListener = worker.onmessage;
  let delivered = false;
  job.promise.then(() => { delivered = true; }, () => {});
  const rejection = assert.rejects(job.promise, error => error.name === 'AbortError' && error.code === 'CANCELED');
  job.cancel();
  await rejection;
  queuedListener({ data: { type: 'ready', jobId, result: bundleResult() } });
  queuedListener({ data: { type: 'progress', jobId, progress: 0.9 } });
  await Promise.resolve();
  assert.equal(delivered, false);
  assert.deepEqual(progress, []);
  job.cancel();
  assertReleased(h, worker);
});
