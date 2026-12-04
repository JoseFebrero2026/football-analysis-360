/* Local MP4 export. Only encoded H.264/AAC packets are copied; no video is uploaded. */
import {
  BlobSource, Conversion, EncodedPacketSink, Input, MP4, Mp4OutputFormat, Output, QTFF, StreamTarget,
  UnsupportedInputFormatError
} from './vendor/mediabunny-1.66.5.min.mjs';

export const CLIP_EXPORT_LIMITS = Object.freeze({
  maxDuration: 300,
  maxBytes: 128 * 1024 * 1024,
  maxCacheBytes: 8 * 1024 * 1024,
  maxMetadataBytes: 32 * 1024 * 1024,
  maxTailSeconds: 0.30
});

const PAGE_BYTES = 64 * 1024;
const SAMPLE_BYTES = 64 * 1024;
const RANGE_TOLERANCE = 0.05;

class ClipExportError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'ClipExportError';
    this.code = code;
  }
}

function error(code, message) { return new ClipExportError(code, message); }
function cancelled() { return error('CANCELLED', 'Exportación cancelada. Las marcas y la evidencia se conservan.'); }
function checkCancelled(signal) { if (signal?.aborted) throw cancelled(); }

function validateRequest({ file, source, start, end, maxBytes, signal, onProgress }) {
  checkCancelled(signal);
  if (!(file instanceof Blob) || !file.size) {
    throw error('FILE_REQUIRED', 'Vuelve a seleccionar el archivo de vídeo original antes de preparar el clip.');
  }
  if (!source || source.kind !== 'local' || !/^local_[0-9a-f]{64}$/i.test(source.id || '') ||
      !Number.isSafeInteger(source.size) || source.size !== file.size ||
      !Number.isFinite(source.duration) || source.duration <= 0) {
    throw error('SOURCE_MISMATCH', 'El archivo no coincide con la referencia local. Vuelve a vincular el vídeo original.');
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
    throw error('INVALID_RANGE', 'Indica un inicio válido y un final posterior para preparar el clip.');
  }
  if (end - start > CLIP_EXPORT_LIMITS.maxDuration) {
    throw error('RANGE_TOO_LONG', 'Cada clip puede abarcar como máximo cinco minutos. Acorta el tramo seleccionado.');
  }
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > CLIP_EXPORT_LIMITS.maxBytes) {
    throw error('INVALID_LIMIT', 'El límite de salida del clip no es válido.');
  }
  if (signal && (typeof signal.addEventListener !== 'function' || typeof signal.removeEventListener !== 'function')) {
    throw error('INVALID_REQUEST', 'No se ha podido preparar la cancelación de la exportación.');
  }
  if (onProgress !== undefined && typeof onProgress !== 'function') {
    throw error('INVALID_REQUEST', 'No se ha podido preparar el seguimiento de la exportación.');
  }
  if (typeof WritableStream !== 'function' || !globalThis.crypto?.subtle) {
    throw error('BROWSER_UNSUPPORTED', 'Este navegador no dispone de las funciones necesarias para preparar el MP4.');
  }
}

async function localIdentity(file, signal) {
  const firstEnd = Math.min(file.size, SAMPLE_BYTES);
  const tailStart = Math.max(firstEnd, file.size - SAMPLE_BYTES);
  const [first, tail] = await Promise.all([
    file.slice(0, firstEnd).arrayBuffer(), file.slice(tailStart).arrayBuffer()
  ]);
  checkCancelled(signal);
  const header = new TextEncoder().encode('FA360-local-samples-v1:' + file.size + ':');
  const sample = new Uint8Array(header.length + first.byteLength + tail.byteLength);
  sample.set(header);
  sample.set(new Uint8Array(first), header.length);
  sample.set(new Uint8Array(tail), header.length + first.byteLength);
  const digest = await crypto.subtle.digest('SHA-256', sample);
  checkCancelled(signal);
  return 'local_' + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

// Some demuxers omit unrecognized/incomplete tracks from getTracks(). Inventory
// the original MP4 handlers and sample-entry fourccs so omission cannot turn an
// unsupported audio track into an apparently silent video. Only tiny headers
// are read; media payloads and sample tables are skipped by their box lengths.
async function inspectIsoTracks(file, signal) {
  const MAX_HEADERS = 8192, MAX_HEADER_BYTES = 192 * 1024, MAX_DEPTH = 6;
  let headerCount = 0, bytesRead = 0;
  const malformed = () => error('UNSUPPORTED_TRACKS', 'Las cabeceras del vídeo contienen pistas incompletas o no compatibles. No se generará un clip omitiéndolas.');
  async function read(position, length) {
    checkCancelled(signal);
    if (!Number.isSafeInteger(position) || position < 0 || !Number.isSafeInteger(length) ||
        length < 1 || length > 16 || position + length > file.size || bytesRead + length > MAX_HEADER_BYTES) throw malformed();
    bytesRead += length;
    const data = await file.slice(position, position + length).arrayBuffer();
    checkCancelled(signal);
    if (data.byteLength !== length) throw malformed();
    return new DataView(data);
  }
  function fourcc(view, offset) {
    return String.fromCharCode(view.getUint8(offset), view.getUint8(offset + 1), view.getUint8(offset + 2), view.getUint8(offset + 3));
  }
  async function boxAt(position, end, depth) {
    if (depth > MAX_DEPTH || ++headerCount > MAX_HEADERS || end - position < 8) throw malformed();
    const header = await read(position, Math.min(16, end - position));
    let size = header.getUint32(0), headerSize = 8;
    if (size === 1) {
      if (header.byteLength < 16) throw malformed();
      const extended = header.getBigUint64(8);
      if (extended > BigInt(Number.MAX_SAFE_INTEGER)) throw malformed();
      size = Number(extended); headerSize = 16;
    } else if (size === 0) size = end - position;
    if (size < headerSize || !Number.isSafeInteger(position + size) || position + size > end) throw malformed();
    return { type: fourcc(header, 4), content: position + headerSize, end: position + size };
  }
  async function* boxes(start, end, depth) {
    for (let position = start; position < end;) {
      const box = await boxAt(position, end, depth);
      yield box;
      position = box.end;
    }
  }
  async function trackInfo(track) {
    const handlers = [], entries = [];
    let editLists = 0;
    const unsupportedEdits = () => error('UNSUPPORTED_EDITS', 'Este archivo contiene una edición temporal que no se puede conservar con seguridad. Utiliza el vídeo original sin montaje.');
    async function checkEdits(box) {
      if (++editLists > 1 || box.end - box.content < 8) throw unsupportedEdits();
      const header = await read(box.content, 8);
      const version = header.getUint8(0), count = header.getUint32(4);
      if ((version !== 0 && version !== 1) || count < 1 || count > 256) throw unsupportedEdits();
      const size = version === 1 ? 20 : 12;
      if (box.end - box.content !== 8 + count * size) throw unsupportedEdits();
      let foundMedia = false;
      for (let index = 0; index < count; index++) {
        const position = box.content + 8 + index * size;
        const data = await read(position, version === 1 ? 16 : 12);
        const mediaTime = version === 1 ? data.getBigInt64(8) : BigInt(data.getInt32(4));
        const rate = version === 1 ? (await read(position + 16, 4)).getUint32(0) : data.getUint32(8);
        if (foundMedia || mediaTime < -1n || rate !== 0x00010000) throw unsupportedEdits();
        if (mediaTime >= 0n) foundMedia = true;
      }
      if (!foundMedia) throw unsupportedEdits();
    }
    async function descend(container, parent, depth) {
      for await (const box of boxes(container.content, container.end, depth)) {
        if ((parent === 'trak' && (box.type === 'mdia' || box.type === 'edts')) || (parent === 'mdia' && box.type === 'minf') ||
            (parent === 'minf' && box.type === 'stbl')) {
          await descend(box, box.type, depth + 1);
        } else if (parent === 'edts' && box.type === 'elst') {
          await checkEdits(box);
        } else if (parent === 'mdia' && box.type === 'hdlr') {
          if (box.end - box.content < 12) throw malformed();
          handlers.push(fourcc(await read(box.content + 8, 4), 0));
        } else if (parent === 'stbl' && box.type === 'stsd') {
          if (box.end - box.content < 16) throw malformed();
          const description = await read(box.content, 8);
          if (description.getUint32(4) !== 1) throw malformed();
          const entry = await boxAt(box.content + 8, box.end, depth + 1);
          if (entry.end !== box.end) throw malformed();
          entries.push(entry.type);
        }
      }
    }
    await descend(track, 'trak', 2);
    if (handlers.length !== 1 || entries.length !== 1) throw malformed();
    if (handlers[0] === 'vide') {
      if (entries[0] !== 'avc1' && entries[0] !== 'avc3') {
        throw error('UNSUPPORTED_VIDEO_CODEC', 'Para preparar este clip se necesita un MP4 o MOV con vídeo H.264. La descripción de vídeo de este archivo no es compatible.');
      }
      return 'video';
    }
    if (handlers[0] === 'soun') {
      if (entries[0] !== 'mp4a') {
        throw error('UNSUPPORTED_AUDIO_CODEC', 'La descripción de audio del archivo no es AAC compatible. No se eliminará esa pista para generar el clip.');
      }
      return 'audio';
    }
    throw error('UNSUPPORTED_TRACKS', 'El archivo contiene pistas adicionales no compatibles con esta exportación. No se han descartado para crear el clip.');
  }
  for await (const box of boxes(0, file.size, 0)) {
    if (box.type !== 'moov') continue;
    // The dependency reads moov as one block even with a smaller source cache.
    if (box.end - box.content > CLIP_EXPORT_LIMITS.maxMetadataBytes) {
      throw error('METADATA_TOO_LARGE', 'Las cabeceras de este vídeo son demasiado grandes para la exportación local. Utiliza otra copia del archivo.');
    }
    const tracks = [];
    let movieDuration = null, movieTimescale = null;
    for await (const child of boxes(box.content, box.end, 1)) {
      if (child.type === 'trak') tracks.push(await trackInfo(child));
      else if (child.type === 'mvhd') {
        if (movieTimescale !== null || child.end - child.content < 20) throw malformed();
        const version = (await read(child.content, 4)).getUint8(0);
        if (version !== 0 && version !== 1) throw malformed();
        const position = child.content + (version === 1 ? 20 : 12), length = version === 1 ? 12 : 8;
        if (position + length > child.end) throw malformed();
        const header = await read(position, length);
        movieTimescale = header.getUint32(0);
        if (!movieTimescale) throw malformed();
        const ticks = version === 1 ? header.getBigUint64(4) : BigInt(header.getUint32(4));
        if (ticks > BigInt(Number.MAX_SAFE_INTEGER)) throw malformed();
        // Zero durations are valid for some fragmented inputs, but not our finalized outputs.
        if (ticks > 0n) movieDuration = Number(ticks) / movieTimescale;
      }
    }
    const video = tracks.filter(kind => kind === 'video').length;
    const audio = tracks.filter(kind => kind === 'audio').length;
    if (video !== 1 || audio > 1) {
      throw error('UNSUPPORTED_TRACKS', 'Esta versión admite una sola pista de vídeo y, como máximo, una de audio. No se ha descartado ninguna pista para crear el clip.');
    }
    return { video, audio, movieDuration, movieTimescale };
  }
  throw malformed();
}

// MP4 finalization can seek back to patch its header. Fixed pages permit those
// writes without allocating an ArrayBuffer as large as the entire source file.
// The output cap is checked BEFORE allocating a page or copying a write.
function pagedCollector(maxBytes, signal) {
  const pages = new Map();
  let length = 0;
  let writeFailure = null;
  const stream = new WritableStream({
    write(chunk) {
      checkCancelled(signal);
      const { type, position, data } = chunk || {};
      if (type !== 'write' || !Number.isSafeInteger(position) || position < 0 || !(data instanceof Uint8Array)) {
        writeFailure = error('INVALID_OUTPUT', 'El archivo generado contiene una escritura no válida.');
        throw writeFailure;
      }
      const end = position + data.byteLength;
      if (!Number.isSafeInteger(end) || end > maxBytes) {
        writeFailure = error('OUTPUT_TOO_LARGE', 'El clip supera el límite de tamaño de esta exportación. Selecciona un tramo más corto.');
        throw writeFailure;
      }
      let offset = 0;
      while (offset < data.byteLength) {
        const absolute = position + offset;
        const pageIndex = Math.floor(absolute / PAGE_BYTES);
        const pageStart = pageIndex * PAGE_BYTES;
        let page = pages.get(pageIndex);
        if (!page) {
          page = new Uint8Array(Math.min(PAGE_BYTES, maxBytes - pageStart));
          pages.set(pageIndex, page);
        }
        const within = absolute - pageStart;
        const count = Math.min(page.length - within, data.byteLength - offset);
        page.set(data.subarray(offset, offset + count), within);
        offset += count;
      }
      length = Math.max(length, end);
    }
  });
  return {
    stream,
    get failure() { return writeFailure; },
    toBlob() {
      checkCancelled(signal);
      if (writeFailure) throw writeFailure;
      if (!length) throw error('EMPTY_OUTPUT', 'No se ha generado un clip de vídeo válido.');
      const parts = [];
      for (let index = 0; index * PAGE_BYTES < length; index++) {
        const remaining = Math.min(PAGE_BYTES, length - index * PAGE_BYTES);
        const page = pages.get(index);
        if (!page) throw error('INVALID_OUTPUT', 'El archivo generado está incompleto.');
        parts.push(page.subarray(0, remaining));
      }
      return new Blob(parts, { type: 'video/mp4' });
    },
    release() { pages.clear(); length = 0; }
  };
}

async function readTracks(input, signal) {
  const tracks = await input.getTracks();
  checkCancelled(signal);
  const videos = tracks.filter(track => track.isVideoTrack());
  const audios = tracks.filter(track => track.isAudioTrack());
  if (videos.length !== 1 || audios.length > 1 || videos.length + audios.length !== tracks.length) {
    throw error('UNSUPPORTED_TRACKS', 'Esta versión admite una sola pista de vídeo y, como máximo, una de audio. No se ha descartado ninguna pista para crear el clip.');
  }
  const [video, audio] = await Promise.all([input.getPrimaryVideoTrack(), input.getPrimaryAudioTrack()]);
  checkCancelled(signal);
  if (!video || Boolean(audio) !== Boolean(audios.length)) {
    throw error('UNSUPPORTED_TRACKS', 'No se pueden conservar las pistas del archivo con esta exportación.');
  }
  const [videoCodec, audioCodec] = await Promise.all([video.getCodec(), audio?.getCodec()]);
  checkCancelled(signal);
  if (videoCodec !== 'avc') {
    throw error('UNSUPPORTED_VIDEO_CODEC', 'Para preparar este clip se necesita un MP4 o MOV con vídeo H.264. Este archivo utiliza otro códec.');
  }
  if (audio && audioCodec !== 'aac') {
    throw error('UNSUPPORTED_AUDIO_CODEC', 'Esta versión conserva audio AAC. El audio de este archivo no es compatible y no se eliminará para generar el clip.');
  }
  return { video, audio, videoCodec, audioCodec, tracks: [video, ...(audio ? [audio] : [])] };
}

async function inspectSourceInput(input, file, expectedDuration, signal) {
  await input.getFormat();
  checkCancelled(signal);
  const inventory = await inspectIsoTracks(file, signal);
  const original = await readTracks(input, signal);
  if (inventory.audio !== Number(Boolean(original.audio))) {
    throw error('UNSUPPORTED_TRACKS', 'No se reconocen todas las pistas audiovisuales del archivo. No se exportará un clip con pistas ausentes.');
  }
  const [packetDuration, videoPacketDuration, videoMetadataDuration] = await Promise.all([
    input.computeDuration(original.tracks), original.video.computeDuration(), original.video.getDurationFromMetadata()
  ]);
  const realDuration = inventory.movieDuration ?? packetDuration;
  const videoDuration = Math.min(realDuration, videoMetadataDuration ?? videoPacketDuration);
  checkCancelled(signal);
  if (!Number.isFinite(realDuration) || realDuration <= 0 || !Number.isFinite(videoDuration) || videoDuration <= 0) {
    throw error('INVALID_DURATION', 'No se ha podido comprobar la duración real del vídeo.');
  }
  if (Math.abs(realDuration - expectedDuration) > 1) {
    throw error('SOURCE_MISMATCH', 'La duración del archivo no coincide con el vídeo vinculado. Selecciona el original.');
  }
  return { original, realDuration, videoDuration };
}

/** Read-only preflight for a bundle: validate every range before producing its first clip. */
export async function inspectMp4ClipSource({ file, source, signal } = {}) {
  validateRequest({ file, source, start: 0, end: 1, maxBytes: CLIP_EXPORT_LIMITS.maxBytes, signal });
  const expectedSource = { id: source.id.toLowerCase(), duration: source.duration };
  let input;
  const stop = () => input?.dispose();
  signal?.addEventListener('abort', stop, { once: true });
  try {
    if (await localIdentity(file, signal) !== expectedSource.id) {
      throw error('SOURCE_MISMATCH', 'El archivo no coincide con las marcas de este vídeo. Vuelve a seleccionar el original.');
    }
    input = new Input({ source: new BlobSource(file, { maxCacheSize: CLIP_EXPORT_LIMITS.maxCacheBytes, useStreamReader: false }), formats: [MP4, QTFF] });
    const { original, realDuration, videoDuration } = await inspectSourceInput(input, file, expectedSource.duration, signal);
    return { duration: realDuration, videoDuration, videoCodec: original.videoCodec,
      audioCodec: original.audioCodec, audioStatus: original.audio ? 'preserved' : 'absent' };
  } catch (reason) {
    if (signal?.aborted) throw cancelled();
    if (reason instanceof ClipExportError) throw reason;
    if (reason instanceof UnsupportedInputFormatError) {
      throw error('UNSUPPORTED_CONTAINER', 'Esta versión prepara clips desde archivos MP4 o MOV compatibles. El formato del archivo no se reconoce.');
    }
    throw error('EXPORT_FAILED', 'No se ha podido comprobar el archivo original antes de preparar los clips.');
  } finally { signal?.removeEventListener('abort', stop); input?.dispose(); }
}

/** Prepare a bounded MP4; a single tail-completion retry can retain required B-frames. */
export async function exportMp4Clip(options = {}) {
  options = { ...options, source: options.source ? { ...options.source } : options.source };
  validateRequest({ ...options, maxBytes: options.maxBytes === undefined ? CLIP_EXPORT_LIMITS.maxBytes : options.maxBytes });
  let lastProgress = -1;
  function report(value) {
    checkCancelled(options.signal);
    if (value > lastProgress) { lastProgress = value; options.onProgress?.(value); }
    checkCancelled(options.signal);
  }
  let result;
  try {
    result = await exportMp4ClipAttempt({ ...options, onProgress: value => report(value * 0.95) });
  } catch (reason) {
    if (reason?.code !== 'TIMING_RETRY_REQUIRED') throw reason;
    if (!Number.isFinite(reason.retryEnd) || reason.retryEnd <= options.end ||
        reason.retryEnd - options.end > CLIP_EXPORT_LIMITS.maxTailSeconds) {
      throw error('TRIM_NOT_SUPPORTED', 'Este intervalo no permite conservar una temporización correcta. Ajusta las marcas o utiliza otra copia del vídeo.');
    }
    try {
      result = await exportMp4ClipAttempt({ ...options, onProgress: value => report(0.95 + value * 0.049) }, reason.retryEnd);
    } catch (retryReason) {
      if (retryReason?.code === 'TIMING_RETRY_REQUIRED') {
        throw error('TRIM_NOT_SUPPORTED', 'Este intervalo no permite conservar una temporización correcta. Ajusta las marcas o utiliza otra copia del vídeo.');
      }
      throw retryReason;
    }
  }
  report(1);
  return result;
}

async function exportMp4ClipAttempt({ file, source, start, end, onProgress, signal, maxBytes = CLIP_EXPORT_LIMITS.maxBytes }, copyEnd) {
  validateRequest({ file, source, start, end, maxBytes, signal, onProgress });
  const expectedSource = { id: source.id.toLowerCase(), duration: source.duration };
  const requestedStart = start, requestedEnd = end;
  const expectedDuration = end - start;
  let input = null, output = null, conversion = null, verification = null, collector = null;
  let cleanupPromise = null, lastProgress = -1, completed = false;
  function report(progress) {
    checkCancelled(signal);
    const value = Math.max(0, Math.min(1, progress));
    if (value > lastProgress) { lastProgress = value; onProgress?.(value); }
    checkCancelled(signal);
  }
  function stop() {
    input?.dispose(); verification?.dispose();
    if (!cleanupPromise) {
      cleanupPromise = (conversion ? conversion.cancel() : output?.cancel())?.catch(() => {});
    }
  }
  signal?.addEventListener('abort', stop, { once: true });
  try {
    report(0);
    if (await localIdentity(file, signal) !== expectedSource.id) {
      throw error('SOURCE_MISMATCH', 'El archivo no coincide con las marcas de este vídeo. Vuelve a seleccionar el original.');
    }
    input = new Input({ source: new BlobSource(file, { maxCacheSize: CLIP_EXPORT_LIMITS.maxCacheBytes, useStreamReader: false }), formats: [MP4, QTFF] });
    const { original, realDuration, videoDuration } = await inspectSourceInput(input, file, expectedSource.duration, signal);
    if (start >= videoDuration || end > Math.min(realDuration, videoDuration) + RANGE_TOLERANCE) {
      throw error('RANGE_OUT_OF_BOUNDS', 'El tramo queda fuera de la duración real del vídeo. Revisa las marcas.');
    }
    const trimEnd = Math.min(copyEnd ?? end, videoDuration, realDuration);
    collector = pagedCollector(maxBytes, signal);
    output = new Output({ target: new StreamTarget(collector.stream), format: new Mp4OutputFormat({ fastStart: false }) });
    conversion = await Conversion.init({
      input, output, tracks: 'primary', trim: { start, end: trimEnd },
      copy: { mode: 'forced', shiftTolerance: 0, boundaryPolicy: 'expand' }
    });
    checkCancelled(signal);
    if (!conversion.isValid || conversion.discardedTracks.length || conversion.utilizedTracks.length !== original.tracks.length ||
        original.tracks.some(track => !conversion.utilizedTracks.includes(track))) {
      throw error('COPY_NOT_SUPPORTED', 'No se puede recortar este intervalo conservando todas sus pistas. Prueba otro intervalo o un archivo H.264 con audio AAC.');
    }
    conversion.onProgress = progress => report(0.05 + Math.max(0, Math.min(1, progress)) * 0.90);
    await conversion.execute();
    checkCancelled(signal);
    if (collector.failure) throw collector.failure;
    const blob = collector.toBlob();
    collector.release();
    report(0.97);
    verification = new Input({ source: new BlobSource(blob, { maxCacheSize: CLIP_EXPORT_LIMITS.maxCacheBytes, useStreamReader: false }), formats: [MP4] });
    const verified = await readTracks(verification, signal);
    const [container, metadataDurations, packetDurations, resolutions] = await Promise.all([
      inspectIsoTracks(blob, signal),
      Promise.all(verified.tracks.map(track => track.getDurationFromMetadata())),
      Promise.all(verified.tracks.map(track => track.computeDuration())),
      Promise.all(verified.tracks.map(track => track.getTimeResolution()))
    ]);
    checkCancelled(signal);
    if (Boolean(verified.audio) !== Boolean(original.audio) || verified.videoCodec !== original.videoCodec || verified.audioCodec !== original.audioCodec) {
      throw error('TRACKS_NOT_PRESERVED', 'El archivo resultante no conserva las pistas del original. No se ofrecerá para descargar.');
    }
    const duration = container.movieDuration, exportedVideoDuration = metadataDurations[0];
    if ([duration, ...metadataDurations].some(value => !Number.isFinite(value) || value <= 0)) {
      throw error('TRIM_NOT_SUPPORTED', 'No se ha podido comprobar la duración declarada del clip generado.');
    }
    const consistentPackets = packetDurations.every((value, index) => Number.isFinite(value) &&
      Math.abs(value - metadataDurations[index]) <= Math.max(0.000001, 1 / resolutions[index]) * 1.01);
    const consistentContainer = Math.abs(duration - Math.max(...metadataDurations)) <= 1 / container.movieTimescale + 0.000001;
    if (!consistentPackets || !consistentContainer) {
      // Conversion may include a future reference frame but stop before its trailing B-frames.
      // Reusing the largest already-included PTS as trim.end retains that small decode tail
      // without deliberately pulling in the next future reference. Never retry more than once.
      const last = await new EncodedPacketSink(verified.video).getPacket(Infinity, { metadataOnly: true });
      checkCancelled(signal);
      const resolution = await original.video.getTimeResolution();
      const candidate = last ? Math.round((last.timestamp + start) * resolution) / resolution : NaN;
      const reason = error('TIMING_RETRY_REQUIRED', 'El grupo final de imágenes necesita completar su temporización.');
      reason.retryEnd = candidate > trimEnd && candidate <= videoDuration ? candidate : NaN;
      throw reason;
    }
    if ([duration, exportedVideoDuration].some(value => !Number.isFinite(value) || value <= 0 ||
        value < expectedDuration - RANGE_TOLERANCE || value - expectedDuration > CLIP_EXPORT_LIMITS.maxTailSeconds + 0.000001)) {
      throw error('TRIM_NOT_SUPPORTED', 'El recorte de este archivo se aleja demasiado del intervalo solicitado. Ajusta las marcas o utiliza otra copia del vídeo.');
    }
    const result = {
      blob, mime: 'video/mp4', requestedStart, requestedEnd, duration,
      audioStatus: original.audio ? 'preserved' : 'absent', videoCodec: verified.videoCodec
    };
    if (verified.audioCodec) result.audioCodec = verified.audioCodec;
    report(1);
    completed = true;
    return result;
  } catch (reason) {
    if (signal?.aborted) throw cancelled();
    if (collector?.failure) throw collector.failure;
    if (reason instanceof ClipExportError) throw reason;
    if (reason instanceof UnsupportedInputFormatError) {
      throw error('UNSUPPORTED_CONTAINER', 'Esta versión prepara clips desde archivos MP4 o MOV compatibles. El formato del archivo no se reconoce.');
    }
    if (reason?.name === 'ConversionCanceledError') throw cancelled();
    throw error('EXPORT_FAILED', 'No se ha podido preparar el MP4. Comprueba el archivo original y prueba un tramo más corto.');
  } finally {
    signal?.removeEventListener('abort', stop);
    if (!completed) {
      if (!cleanupPromise && conversion?.state !== 'done' && conversion?.state !== 'canceled') {
        cleanupPromise = (conversion ? conversion.cancel() : output?.cancel())?.catch(() => {});
      }
      if (cleanupPromise) await cleanupPromise;
    }
    input?.dispose(); verification?.dispose(); collector?.release();
  }
}
