/* FA360: local clip and ordered clip-package exports. Bytes never enter dossier state. */
(function (root) {
  'use strict';
  var scriptURL = document.currentScript && document.currentScript.src;
  var workerURL = new URL('clip-export-worker.mjs?v=1.34.0', scriptURL || document.baseURI).href;
  var bundleWorkerURL = new URL('clip-bundle-worker.mjs?v=1.34.0', scriptURL || document.baseURI).href;
  var sequence = 0;
  var MAX_SECONDS = 300;
  var MAX_BYTES = 128 * 1024 * 1024;
  var MAX_BUNDLE_ACTIONS = 20;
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
  function safeStem(name) {
    return String(name || 'video').replace(/\.[^.]{1,8}$/, '').normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'video';
  }
  function filename(name, start, end) {
    return 'FA360_' + safeStem(name) + '_' + timeName(start) + '_' + timeName(end) + '.mp4';
  }
  function validRange(from, to) { return Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to > from; }
  function validateBundleResult(result, intervals, requestedDuration) {
    if (result.count !== intervals.length || !Array.isArray(result.files) || result.files.length !== intervals.length ||
        !Number.isFinite(result.totalRequestedDuration) || Math.abs(result.totalRequestedDuration - requestedDuration) > 0.000001 ||
        !Number.isFinite(result.totalDuration) || result.totalDuration <= 0) return false;
    var seen = new Set(), duration = 0;
    var valid = intervals.every(function (interval, i) {
      var file = result.files[i];
      if (!file || file.actionId !== interval.actionId || file.requestedStart !== interval.start || file.requestedEnd !== interval.end ||
          typeof file.filename !== 'string' || !/^[a-zA-Z0-9_-]+\.mp4$/.test(file.filename) || seen.has(file.filename) ||
          !Number.isFinite(file.duration) || file.duration <= 0 || !['preserved', 'absent'].includes(file.audioStatus)) return false;
      seen.add(file.filename); duration += file.duration; return true;
    });
    return valid && Math.abs(duration - result.totalDuration) <= 0.000001;
  }
  function start(options, mode) {
    var bundle = mode === 'bundle';
    var worker = null, timer = null, done = false, rejectPromise;
    var jobId = 'clip-' + Date.now() + '-' + (++sequence);
    var openedAt = Date.now(), activeAt = openedAt;
    var source = options && options.source;
    var from = options && options.start, to = options && options.end;
    var frozenSource, frozenIntervals, requestedDuration = 0, title = '';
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
      if (!supported()) { fail(failure('UNSUPPORTED_BROWSER', 'Este navegador no dispone de las funciones necesarias para preparar los archivos. Puedes conservar las marcas y abrir el dossier en otro navegador.')); return; }
      if (!options || !(options.file instanceof Blob) || !options.file.size || !source || source.kind !== 'local' ||
          source.size !== options.file.size || (!bundle && !validRange(from, to))) {
        fail(failure('INVALID_INPUT', 'Vincula el vídeo local y revisa las marcas antes de preparar el clip.')); return;
      }
      if (!bundle && to - from > MAX_SECONDS) { fail(failure('RANGE_TOO_LONG', 'Prepara un tramo de hasta cinco minutos. Puedes dividir una secuencia más larga en varias acciones.')); return; }
      try {
        frozenSource = JSON.parse(JSON.stringify(source));
        if (bundle) {
          if (!Array.isArray(options.intervals) || !options.intervals.length || options.intervals.length > MAX_BUNDLE_ACTIONS) {
            fail(failure('INVALID_SELECTION', 'Selecciona entre una y veinte acciones para preparar el paquete.')); return;
          }
          frozenIntervals = JSON.parse(JSON.stringify(options.intervals));
          var ids = new Set();
          var valid = frozenIntervals.every(function (interval) {
            if (!interval || typeof interval.actionId !== 'string' || !interval.actionId.trim() || ids.has(interval.actionId) || !validRange(interval.start, interval.end)) return false;
            ids.add(interval.actionId); requestedDuration += interval.end - interval.start; return true;
          });
          if (!valid) { fail(failure('INVALID_SELECTION', 'La selección contiene una acción repetida o un intervalo inválido.')); return; }
          if (requestedDuration > MAX_SECONDS + 0.000001) { fail(failure('RANGE_TOO_LONG', 'La selección puede sumar hasta cinco minutos. Reduce el número de acciones o sus intervalos.')); return; }
          title = typeof options.title === 'string' ? options.title : 'Selección de acciones';
        }
        worker = new Worker(bundle ? bundleWorkerURL : workerURL, { type: 'module', name: bundle ? 'FA360 paquete de clips' : 'FA360 clip MP4' });
        worker.onerror = function (event) {
          if (event.preventDefault) event.preventDefault();
          fail(failure('WORKER_ERROR', 'No se pudo iniciar o completar la preparación. Recarga la página y vuelve a vincular el vídeo. Las marcas y la selección se conservan.'));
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
            var mime = bundle ? 'application/zip' : 'video/mp4';
            if (!result || !(result.blob instanceof Blob) || !result.blob.size || result.blob.size > MAX_BYTES ||
                result.mime !== mime || result.blob.type !== mime ||
                (bundle ? !validateBundleResult(result, frozenIntervals, requestedDuration) :
                  result.requestedStart !== from || result.requestedEnd !== to || !Number.isFinite(result.duration) || result.duration <= 0 || !['preserved', 'absent'].includes(result.audioStatus))) {
              fail(failure('INVALID_RESULT', 'La salida no ha superado la comprobación. No se ofrece un archivo incompleto.')); return;
            }
            result.filename = bundle ? 'FA360_seleccion_' + safeStem(title) + '.zip' : filename(frozenSource.name, from, to);
            result.sourceId = frozenSource.id;
            done = true; release(); resolve(result);
          }
        };
        timer = setInterval(function () {
          if (!done && (Date.now() - activeAt > MAX_IDLE_MS || Date.now() - openedAt > MAX_JOB_MS)) {
            fail(failure('EXPORT_TIMEOUT', 'El dispositivo no ha podido terminar la preparación en el tiempo disponible. Prueba con menos acciones o un tramo más corto; las marcas siguen guardadas.'));
          }
        }, 5000);
        worker.postMessage(bundle ? { type: 'start', jobId: jobId, file: options.file, source: frozenSource, intervals: frozenIntervals, title: title }
          : { type: 'start', jobId: jobId, file: options.file, source: frozenSource, start: from, end: to });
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
  root.FA360ClipExport = Object.freeze({ start: function (options) { return start(options, 'clip'); },
    startBundle: function (options) { return start(options, 'bundle'); }, supported: supported,
    MAX_SECONDS: MAX_SECONDS, MAX_BYTES: MAX_BYTES, MAX_BUNDLE_ACTIONS: MAX_BUNDLE_ACTIONS });
}(window));
