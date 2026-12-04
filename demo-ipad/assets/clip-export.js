/* FA360: one local MP4 export in a dedicated worker. Video bytes never enter dossier state. */
(function (root) {
  'use strict';
  var scriptURL = document.currentScript && document.currentScript.src;
  var workerURL = new URL('clip-export-worker.mjs?v=1.33.0', scriptURL || document.baseURI).href;
  var sequence = 0;
  var MAX_SECONDS = 300;
  var MAX_BYTES = 128 * 1024 * 1024;
  var MAX_IDLE_MS = 90000;
  var MAX_JOB_MS = 10 * 60 * 1000;

  function failure(code, message) {
    var error = new Error(message);
    error.code = code;
    if (code === 'CANCELED') error.name = 'AbortError';
    return error;
  }
  function supported() {
    return typeof Worker === 'function' && typeof Blob === 'function' &&
      typeof URL.createObjectURL === 'function' && typeof WritableStream === 'function';
  }
  function timeName(value) {
    var ms = Math.round(value * 1000), hours = Math.floor(ms / 3600000);
    ms -= hours * 3600000;
    var minutes = Math.floor(ms / 60000); ms -= minutes * 60000;
    var seconds = Math.floor(ms / 1000); ms -= seconds * 1000;
    return [hours, minutes, seconds].map(function (n) { return String(n).padStart(2, '0'); }).join('-') + '-' + String(ms).padStart(3, '0');
  }
  function filename(name, start, end) {
    var stem = String(name || 'video').replace(/\.[^.]{1,8}$/, '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'video';
    return 'FA360_' + stem + '_' + timeName(start) + '_' + timeName(end) + '.mp4';
  }
  function start(options) {
    var worker = null, timer = null, done = false, rejectPromise;
    var jobId = 'clip-' + Date.now() + '-' + (++sequence);
    var openedAt = Date.now(), activeAt = openedAt;
    var source = options && options.source;
    var from = options && options.start, to = options && options.end;
    function release() {
      if (timer) clearInterval(timer); timer = null;
      if (worker) { worker.onmessage = null; worker.onerror = null; worker.onmessageerror = null; worker.terminate(); worker = null; }
    }
    var promise = new Promise(function (resolve, reject) {
      rejectPromise = reject;
      function fail(error) {
        if (done) return;
        done = true; release(); reject(error);
      }
      if (!supported()) { fail(failure('UNSUPPORTED_BROWSER', 'Este navegador no dispone de las funciones necesarias para preparar el MP4. Puedes conservar las marcas y abrir el dossier en otro navegador.')); return; }
      if (!options || !(options.file instanceof Blob) || !options.file.size || !source || source.kind !== 'local' ||
          source.size !== options.file.size || !Number.isFinite(from) || !Number.isFinite(to) || from < 0 || to <= from) {
        fail(failure('INVALID_INPUT', 'Vincula el vídeo local y revisa las marcas antes de preparar el clip.')); return;
      }
      if (to - from > MAX_SECONDS) { fail(failure('RANGE_TOO_LONG', 'Prepara un tramo de hasta cinco minutos. Puedes dividir una secuencia más larga en varias acciones.')); return; }
      var frozenSource = JSON.parse(JSON.stringify(source));
      try {
        worker = new Worker(workerURL, { type: 'module', name: 'FA360 clip MP4' });
        worker.onerror = function (event) {
          if (event.preventDefault) event.preventDefault();
          fail(failure('WORKER_ERROR', 'No se pudo iniciar o completar la preparación del MP4. Recarga la página y vuelve a vincular el vídeo. Las marcas se conservan.'));
        };
        worker.onmessageerror = function () { fail(failure('WORKER_MESSAGE', 'No se pudo recuperar el archivo preparado. Las marcas se conservan; puedes volver a intentarlo.')); };
        worker.onmessage = function (event) {
          if (done) return;
          var data = event.data;
          if (!data || data.jobId !== jobId) return;
          activeAt = Date.now();
          if (data.type === 'progress') {
            if (typeof options.onProgress === 'function') options.onProgress(Math.max(0, Math.min(0.99, Number(data.progress) || 0)));
          } else if (data.type === 'error') {
            fail(failure(String(data.code || 'EXPORT_FAILED'), String(data.message || 'No se ha podido preparar este clip. Las marcas se conservan.')));
          } else if (data.type === 'ready') {
            var result = data.result;
            if (!result || !(result.blob instanceof Blob) || !result.blob.size || result.blob.size > MAX_BYTES ||
                result.mime !== 'video/mp4' || result.requestedStart !== from || result.requestedEnd !== to ||
                !Number.isFinite(result.duration) || result.duration <= 0 ||
                !['preserved', 'absent'].includes(result.audioStatus)) {
              fail(failure('INVALID_RESULT', 'La salida no ha superado la comprobación del clip. No se ofrece un archivo incompleto.')); return;
            }
            result.filename = filename(frozenSource.name, from, to);
            result.sourceId = frozenSource.id;
            done = true; release(); resolve(result);
          }
        };
        timer = setInterval(function () {
          if (!done && (Date.now() - activeAt > MAX_IDLE_MS || Date.now() - openedAt > MAX_JOB_MS)) {
            fail(failure('EXPORT_TIMEOUT', 'El dispositivo no ha podido terminar este clip en el tiempo disponible. Prueba con un tramo más corto; las marcas siguen guardadas.'));
          }
        }, 5000);
        worker.postMessage({ type: 'start', jobId: jobId, file: options.file, source: frozenSource, start: from, end: to });
      } catch (_) {
        fail(failure('WORKER_UNAVAILABLE', 'No se pudo abrir el procesador local del vídeo. Recarga la página para volver a intentarlo.'));
      }
    });
    return {
      promise: promise,
      cancel: function () {
        if (done) return;
        done = true; release(); rejectPromise(failure('CANCELED', 'Preparación cancelada. Las marcas y la evidencia se conservan.'));
      }
    };
  }
  root.FA360ClipExport = Object.freeze({ start: start, supported: supported, MAX_SECONDS: MAX_SECONDS, MAX_BYTES: MAX_BYTES });
}(window));
