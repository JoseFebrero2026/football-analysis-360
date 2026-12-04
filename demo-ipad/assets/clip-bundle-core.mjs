import { CLIP_EXPORT_LIMITS, exportMp4Clip, inspectMp4ClipSource } from './clip-export-core.mjs?v=1.34.0';
import { createStoreZip, zipStoreSize } from './zip-store.mjs?v=1.34.0';

export const CLIP_BUNDLE_LIMITS = Object.freeze({ maxClips: 20, maxDuration: 300, maxBytes: CLIP_EXPORT_LIMITS.maxBytes });
const TEXT_FIELDS = ['phase', 'subphase', 'playername', 'team', 'review', 'priority', 'sourcematch',
  'observation', 'interpretation', 'preparation'];
const INTERVAL_KEYS = new Set(['actionId', 'start', 'end', 'sectionId', ...TEXT_FIELDS]);
const EMPTY_BLOB = new Blob([]);

function fail(code, message) { const result = new Error(message); result.name = 'ClipBundleError'; result.code = code; return result; }
function cancel(signal) { if (signal?.aborted) throw fail('CANCELLED', 'Preparación del paquete cancelada. La selección y las acciones se conservan.'); }
function plain(value) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    (Object.getPrototypeOf(value) === null || Object.getPrototypeOf(value) === Object.prototype);
}
function own(value, key) {
  const descriptor = Object.getOwnPropertyDescriptor(value, key);
  if (!descriptor) return undefined;
  if (!('value' in descriptor)) throw fail('INVALID_METADATA', 'Los datos del paquete deben ser valores de texto, sin propiedades ejecutables.');
  return descriptor.value;
}
function text(value, fallback = '', max = 20000) {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || value.length > max) throw fail('INVALID_METADATA', 'Un texto de la selección no es válido o supera el límite permitido; no se ha recortado.');
  return value;
}
function snapshot({ file, source, intervals, title, signal, onProgress, maxBytes }) {
  cancel(signal);
  if (!(file instanceof Blob) || file.size < 1) throw fail('FILE_REQUIRED', 'Selecciona el archivo de vídeo original antes de preparar el paquete.');
  if (!plain(source)) throw fail('SOURCE_MISMATCH', 'La selección necesita una única referencia de vídeo local.');
  const ref = {};
  for (const key of ['kind', 'id', 'name', 'size', 'lastModified', 'duration', 'mime']) ref[key] = own(source, key);
  if (ref.kind !== 'local' || !/^local_[0-9a-f]{64}$/i.test(ref.id || '') ||
      !Number.isSafeInteger(ref.size) || ref.size !== file.size || !Number.isFinite(ref.duration) || ref.duration <= 0) {
    throw fail('SOURCE_MISMATCH', 'El archivo no coincide con la fuente local de la selección.');
  }
  ref.name = text(ref.name, file.name || 'Vídeo local', 1024);
  ref.mime = text(ref.mime, file.type || 'video/mp4', 120);
  if (!ref.name.trim() || /[\u0000-\u001f\u007f/\\]/.test(ref.name)) throw fail('INVALID_METADATA', 'El nombre del vídeo debe ser un nombre de archivo sin ruta local.');
  if (ref.lastModified === undefined) ref.lastModified = Number.isSafeInteger(file.lastModified) ? file.lastModified : 0;
  if (!Number.isSafeInteger(ref.lastModified) || ref.lastModified < 0) throw fail('INVALID_METADATA', 'La fecha de modificación del vídeo no es válida.');
  if (!Array.isArray(intervals) || intervals.length < 1 || intervals.length > CLIP_BUNDLE_LIMITS.maxClips) {
    throw fail('INVALID_SELECTION', 'Selecciona entre una y veinte acciones para preparar el paquete.');
  }
  const ids = new Set();
  const selection = Array.from(intervals, value => {
    if (!plain(value) || Object.keys(value).some(key => !INTERVAL_KEYS.has(key))) throw fail('INVALID_METADATA', 'Cada acción debe contener solo sus marcas y los campos de texto de la selección.');
    const actionId = own(value, 'actionId'), start = own(value, 'start'), end = own(value, 'end');
    if (typeof actionId !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(actionId) ||
        ['__proto__', 'prototype', 'constructor'].includes(actionId) || ids.has(actionId)) {
      throw fail('INVALID_ACTION_ID', 'Cada acción seleccionada debe tener un identificador válido y distinto.');
    }
    ids.add(actionId);
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
      throw fail('INVALID_RANGE', 'Todas las acciones deben tener un inicio válido y un final posterior.');
    }
    const item = { actionId, start, end, sectionId: own(value, 'sectionId') ?? null };
    if (item.sectionId !== null) item.sectionId = text(item.sectionId, '', 200);
    for (const key of TEXT_FIELDS) item[key] = text(own(value, key));
    return Object.freeze(item);
  });
  const totalRequestedDuration = selection.reduce((sum, item) => sum + item.end - item.start, 0);
  if (totalRequestedDuration > CLIP_BUNDLE_LIMITS.maxDuration) throw fail('SELECTION_TOO_LONG', 'La selección completa puede abarcar como máximo cinco minutos. Reduce las acciones o sus intervalos.');
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > CLIP_BUNDLE_LIMITS.maxBytes) throw fail('INVALID_LIMIT', 'El límite de tamaño del paquete no es válido.');
  if (onProgress !== undefined && typeof onProgress !== 'function') throw fail('INVALID_REQUEST', 'El seguimiento del paquete no es válido.');
  return { source: Object.freeze(ref), intervals: selection, title: text(title, 'Selección de acciones'), totalRequestedDuration };
}

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
function time(seconds) {
  const millis = Math.round(seconds * 1000), hours = Math.floor(millis / 3600000);
  const minutes = Math.floor(millis / 60000) % 60, secs = Math.floor(millis / 1000) % 60;
  return (hours ? String(hours).padStart(2, '0') + ':' : '') + String(minutes).padStart(2, '0') + ':' +
    String(secs).padStart(2, '0') + '.' + String(millis % 1000).padStart(3, '0');
}
function seconds(value) { return value === null ? '—' : value.toFixed(3).replace('.', ',') + ' s'; }
function documents(plan, files, createdAt) {
  const clips = plan.intervals.map((interval, index) => ({ ...interval, order: index + 1,
    filename: String(index + 1).padStart(2, '0') + '_accion.mp4', requestedStart: interval.start,
    requestedEnd: interval.end, duration: files[index]?.duration ?? null,
    audioStatus: files[index]?.audioStatus ?? null }));
  const totalDuration = files.reduce((sum, file) => sum + file.duration, 0);
  const manifest = { schema: 'fa360-clip-bundle-v1', version: '1.34.0', title: plan.title, createdAt,
    source: plan.source, count: clips.length, totalRequestedDuration: plan.totalRequestedDuration, totalDuration, clips };
  const cards = clips.map(clip => {
    const details = [['Observación', clip.observation], ['Interpretación', clip.interpretation], ['Aplicación', clip.preparation]]
      .filter(([, value]) => value).map(([label, value]) => '<details><summary>' + label + '</summary><p class="note">' + escapeHTML(value) + '</p></details>').join('');
    return `<article class="card"><div class="card-head"><span class="number">${String(clip.order).padStart(2, '0')}</span><div><h2>${escapeHTML(clip.phase || 'Sin fase indicada')}</h2><p>${escapeHTML(clip.subphase)}</p></div></div>
<div class="tags"><span>${escapeHTML(clip.playername || 'Sin jugador indicado')}</span>${clip.team ? '<span>' + escapeHTML(clip.team) + '</span>' : ''}<span>${escapeHTML(clip.review || 'Sin revisión indicada')}</span>${clip.priority ? '<span>Prioridad: ' + escapeHTML(clip.priority) + '</span>' : ''}</div>
<dl><div><dt>Intervalo original</dt><dd>${time(clip.start)} → ${time(clip.end)}</dd></div><div><dt>Duración solicitada</dt><dd>${seconds(clip.end - clip.start)}</dd></div><div><dt>Duración del archivo</dt><dd>${seconds(clip.duration)}</dd></div><div><dt>Audio</dt><dd>${clip.audioStatus === 'preserved' ? 'Conservado' : clip.audioStatus === 'absent' ? 'Original sin audio' : '—'}</dd></div></dl>
${clip.sourcematch ? '<p class="match">' + escapeHTML(clip.sourcematch) + '</p>' : ''}${details}<a class="open" href="${clip.filename}">Abrir clip ${String(clip.order).padStart(2, '0')}</a></article>`;
  }).join('');
  const html = `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>${escapeHTML(plan.title)} · FOOTBALL ANALYSIS 360°</title><style>
:root{color-scheme:light;--petrol:#124b59;--navy:#132e3a;--line:#dce6e9}*{box-sizing:border-box}body{margin:0;background:#f2f6f7;color:var(--navy);font:16px/1.5 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}main{max-width:1080px;margin:auto;padding:32px 20px 60px}header{background:var(--petrol);color:#fff;padding:30px;border-radius:20px;margin-bottom:24px}.brand{font-size:.8rem;letter-spacing:.14em;font-weight:700}h1{font-size:clamp(1.7rem,4vw,2.4rem);line-height:1.15;margin:15px 0;overflow-wrap:anywhere}header p{margin:8px 0;opacity:.9}.summary{display:flex;flex-wrap:wrap;gap:12px;margin-top:22px}.summary span{border:1px solid #ffffff50;border-radius:10px;padding:8px 12px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,420px),1fr));gap:18px}.card{background:#fff;border:1px solid var(--line);border-radius:16px;padding:24px;min-width:0}.card-head{display:flex;gap:14px;align-items:flex-start}.number{display:grid;place-items:center;min-width:44px;height:44px;background:var(--petrol);color:#fff;font-weight:750;border-radius:12px}h2{font-size:1.25rem;line-height:1.25;margin:1px 0 5px;overflow-wrap:anywhere}.card-head p{margin:0;color:#516b76;overflow-wrap:anywhere}.tags{display:flex;gap:7px;flex-wrap:wrap;margin:20px 0}.tags span{font-size:.83rem;border:1px solid var(--line);border-radius:20px;padding:4px 10px;overflow-wrap:anywhere}dl{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}dt{font-size:.78rem;color:#516b76}dd{margin:2px 0 0;font-weight:650}details{border-top:1px solid var(--line);padding:12px 0}summary{cursor:pointer;font-weight:650}.note,.match{white-space:pre-wrap;overflow-wrap:anywhere}.open{display:block;text-align:center;background:var(--petrol);color:#fff;text-decoration:none;padding:12px 18px;border-radius:10px;font-weight:700;margin-top:18px}.open:focus{outline:3px solid #72baca;outline-offset:3px}footer{margin-top:24px;color:#516b76}footer a{color:var(--petrol)}@media print{body{background:#fff}header{color:var(--navy);background:#fff;border:2px solid var(--petrol)}.card{break-inside:avoid}.open{color:var(--petrol);background:#fff;border:1px solid var(--line)}}
</style></head><body><main><header><div class="brand">FOOTBALL ANALYSIS 360°</div><h1>${escapeHTML(plan.title)}</h1><p>Paquete de clips independientes en el orden de la selección.</p><p>${escapeHTML(plan.source.name)}</p><div class="summary"><span>${clips.length} acciones</span><span>${seconds(plan.totalRequestedDuration)} seleccionados</span><span>${seconds(totalDuration)} en archivos</span></div></header><section class="grid" aria-label="Clips de la selección">${cards}</section><footer>Los tiempos originales y las duraciones de cada archivo se conservan en este índice. <a href="seleccion.json">Datos de la selección</a></footer></main></body></html>`;
  return [{ name: 'indice.html', blob: new Blob([html], { type: 'text/html;charset=utf-8' }) },
    { name: 'seleccion.json', blob: new Blob([JSON.stringify(manifest, null, 2)], { type: 'application/json' }) }];
}

/** Prepare ordered independent clips and their index. No partially completed ZIP is returned. */
export async function exportClipBundle({ file, source, intervals, title, onProgress, signal, maxBytes = CLIP_BUNDLE_LIMITS.maxBytes } = {}) {
  const plan = snapshot({ file, source, intervals, title, signal, onProgress, maxBytes });
  const createdAt = new Date().toISOString(), payloads = [], files = [];
  let lastProgress = -1;
  function report(progress) {
    cancel(signal);
    const value = Math.max(0, Math.min(1, progress));
    if (value > lastProgress) { lastProgress = value; onProgress?.(value); }
    cancel(signal);
  }
  function plannedEntries(candidatePayloads = payloads, candidateFiles = files) {
    return [...plan.intervals.map((_, index) => ({ name: String(index + 1).padStart(2, '0') + '_accion.mp4', blob: candidatePayloads[index] || EMPTY_BLOB })),
      ...documents(plan, candidateFiles, createdAt)];
  }
  try {
    report(0);
    const inspection = await inspectMp4ClipSource({ file, source: plan.source, signal });
    const endLimit = Math.min(inspection.duration, inspection.videoDuration) + 0.05;
    for (const interval of plan.intervals) {
      if (interval.start >= inspection.videoDuration || interval.end > endLimit) {
        throw fail('RANGE_OUT_OF_BOUNDS', 'Una acción de la selección queda fuera de la duración real del vídeo. Revisa sus marcas.');
      }
    }
    report(0.05);
    for (let index = 0; index < plan.intervals.length; index++) {
      cancel(signal);
      const interval = plan.intervals[index], filename = String(index + 1).padStart(2, '0') + '_accion.mp4';
      const remaining = maxBytes - zipStoreSize(plannedEntries());
      if (remaining < 1) throw fail('BUNDLE_TOO_LARGE', 'El paquete y su índice superan el límite de tamaño. Reduce la selección.');
      let result;
      try {
        result = await exportMp4Clip({ file, source: plan.source, start: interval.start, end: interval.end,
          signal, maxBytes: remaining, onProgress: value => report(0.05 + 0.80 * (index + value) / plan.intervals.length) });
      } catch (reason) {
        if (reason?.code === 'OUTPUT_TOO_LARGE') throw fail('BUNDLE_TOO_LARGE', 'Los clips y su índice superan el límite de tamaño. Reduce la selección.');
        throw reason;
      }
      cancel(signal);
      if (result.audioStatus !== inspection.audioStatus) throw fail('TRACKS_NOT_PRESERVED', 'Un clip no conserva el estado de audio del original. No se preparará un paquete parcial.');
      const item = { actionId: interval.actionId, filename, requestedStart: result.requestedStart,
        requestedEnd: result.requestedEnd, duration: result.duration, audioStatus: result.audioStatus };
      const nextPayloads = [...payloads, result.blob], nextFiles = [...files, item];
      if (zipStoreSize(plannedEntries(nextPayloads, nextFiles)) > maxBytes) throw fail('BUNDLE_TOO_LARGE', 'Los clips y su índice superan el límite de tamaño. Reduce la selección.');
      payloads.push(result.blob); files.push(item);
    }
    const entries = plannedEntries();
    const blob = await createStoreZip(entries, { maxBytes, signal, onProgress: value => report(0.85 + value * 0.15) });
    cancel(signal);
    report(1);
    return { blob, mime: 'application/zip', filename: 'fa360_clips.zip', count: files.length,
      totalRequestedDuration: plan.totalRequestedDuration, totalDuration: files.reduce((sum, item) => sum + item.duration, 0), files };
  } catch (reason) {
    cancel(signal);
    if (reason?.code === 'ZIP_TOO_LARGE') throw fail('BUNDLE_TOO_LARGE', 'El paquete supera el límite de tamaño. Reduce la selección.');
    if (typeof reason?.code === 'string') throw reason;
    throw fail('BUNDLE_FAILED', 'No se ha podido preparar el paquete completo. La selección y las acciones se conservan.');
  } finally { payloads.length = 0; }
}
