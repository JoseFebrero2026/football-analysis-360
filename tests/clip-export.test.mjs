import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const coreURL = process.env.FA360_CLIP_CORE
  ? pathToFileURL(resolve(process.env.FA360_CLIP_CORE))
  : new URL('../demo-ipad/assets/clip-export-core.mjs', import.meta.url);
const { exportMp4Clip, CLIP_EXPORT_LIMITS } = await import(coreURL.href);
const { BlobSource, BufferTarget, Conversion, EncodedPacketSink, Input, MP4, Mp4OutputFormat, Output } =
  await import(new URL('./vendor/mediabunny-1.66.5.min.mjs', coreURL).href);
const audioBytes = await readFile(process.env.FA360_CLIP_FIXTURE || new URL('./fixtures/clip-source.mp4', import.meta.url));
const silentBytes = await readFile(process.env.FA360_CLIP_SILENT_FIXTURE || new URL('./fixtures/clip-source-silent.mp4', import.meta.url));

// Synthetic 15-second QA media. No match footage, network, encoder or decoder is required.
function fixture(bytes = audioBytes, name = 'clip-source.mp4', FileType = File) {
  return new FileType([bytes], name, { type: 'video/mp4', lastModified: 0 });
}

async function sourceFor(file, duration = 15) {
  const firstEnd = Math.min(file.size, 65536);
  const tailStart = Math.max(firstEnd, file.size - 65536);
  const digest = createHash('sha256');
  digest.update('FA360-local-samples-v1:' + file.size + ':');
  digest.update(new Uint8Array(await file.slice(0, firstEnd).arrayBuffer()));
  digest.update(new Uint8Array(await file.slice(tailStart).arrayBuffer()));
  return Object.freeze({ kind: 'local', id: 'local_' + digest.digest('hex'), name: file.name,
    size: file.size, duration, mime: 'video/mp4', lastModified: 0 });
}

function openInput(blob) {
  return new Input({ source: new BlobSource(blob, { useStreamReader: false, maxCacheSize: 8 * 1024 * 1024 }), formats: [MP4] });
}

async function packetHashes(track) {
  const hashes = [];
  for await (const packet of new EncodedPacketSink(track).packets()) {
    hashes.push(createHash('sha256').update(packet.data).digest('hex'));
  }
  return hashes;
}

function rejectsCode(promise, code) {
  return assert.rejects(promise, reason => {
    assert.equal(reason.code, code);
    assert.equal(typeof reason.message, 'string');
    assert.ok(reason.message.length > 10);
    return true;
  });
}

test('recorta fuera de un fotograma clave sin WebCodecs y conserva los paquetes H.264 y AAC', async () => {
  class RangeOnlyFile extends File {
    arrayBuffer() { throw new Error('No se permite cargar el archivo original entero.'); }
  }
  const file = fixture(audioBytes, 'partido.mp4', RangeOnlyFile);
  const source = await sourceFor(file);
  const progress = [];
  const webCodecs = ['VideoEncoder', 'VideoDecoder', 'AudioEncoder', 'AudioDecoder'];
  const descriptors = new Map(webCodecs.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]));
  let codecUsed = false;
  class ForbiddenCodec {
    constructor() { codecUsed = true; throw new Error('WebCodecs no disponible'); }
    static isConfigSupported() { codecUsed = true; throw new Error('WebCodecs no disponible'); }
  }
  let result;
  try {
    for (const name of webCodecs) Object.defineProperty(globalThis, name, { configurable: true, value: ForbiddenCodec });
    result = await exportMp4Clip({ file, source, start: 2.25, end: 5, onProgress: value => progress.push(value) });
    assert.equal(codecUsed, false, 'la copia nunca debe consultar ni iniciar un codificador o decodificador');
  } finally {
    for (const name of webCodecs) {
      const descriptor = descriptors.get(name);
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
  assert.ok(result.blob instanceof Blob);
  assert.equal(result.blob.type, 'video/mp4');
  assert.equal(result.mime, 'video/mp4');
  assert.ok(result.blob.size > 0 && result.blob.size < file.size);
  assert.equal(result.requestedStart, 2.25);
  assert.equal(result.requestedEnd, 5);
  assert.ok(result.duration >= 2.75 && result.duration <= 3.05);
  assert.equal(result.audioStatus, 'preserved');
  assert.equal(result.videoCodec, 'avc');
  assert.equal(result.audioCodec, 'aac');
  assert.equal(progress[0], 0);
  assert.equal(progress.at(-1), 1);
  assert.ok(progress.length > 3);
  assert.ok(progress.every((value, index) => value >= 0 && value <= 1 && (!index || value > progress[index - 1])));

  const original = openInput(file), exported = openInput(result.blob);
  try {
    const originalTracks = await original.getTracks(), exportedTracks = await exported.getTracks();
    assert.equal(exportedTracks.length, 2);
    assert.equal(await exported.computeDuration(), result.duration, 'se devuelve la duración del archivo final');
    for (let index = 0; index < originalTracks.length; index++) {
      assert.equal(await originalTracks[index].getCodec(), await exportedTracks[index].getCodec());
      const [before, after] = await Promise.all([packetHashes(originalTracks[index]), packetHashes(exportedTracks[index])]);
      const originals = new Set(before);
      assert.ok(after.length > 0);
      assert.ok(after.every(hash => originals.has(hash)), 'los paquetes codificados deben proceder del original sin recodificación');
    }
  } finally { original.dispose(); exported.dispose(); }
});

test('exporta vídeo originalmente mudo sin inventar ni declarar una pista de audio', async () => {
  const file = fixture(silentBytes, 'silencio.mp4');
  const result = await exportMp4Clip({ file, source: await sourceFor(file), start: 7.25, end: 10 });
  assert.equal(result.audioStatus, 'absent');
  assert.equal(result.audioCodec, undefined);
  assert.equal(result.videoCodec, 'avc');
  assert.ok(Math.abs(result.duration - 2.75) < 0.05);
  const input = openInput(result.blob);
  try {
    assert.equal((await input.getVideoTracks()).length, 1);
    assert.equal((await input.getAudioTracks()).length, 0);
  } finally { input.dispose(); }
});

test('rechaza marcas inválidas, intervalos fuera del vídeo y clips de más de cinco minutos', async () => {
  const file = fixture(), source = await sourceFor(file);
  for (const [start, end] of [[-1, 2], [2, 2], [3, 2], [NaN, 2], [2, Infinity], ['2', 4]]) {
    await rejectsCode(exportMp4Clip({ file, source, start, end }), 'INVALID_RANGE');
  }
  for (const [start, end] of [[14, 16], [15, 16]]) {
    await rejectsCode(exportMp4Clip({ file, source, start, end }), 'RANGE_OUT_OF_BOUNDS');
  }
  await rejectsCode(exportMp4Clip({ file, source, start: 0, end: 300.001 }), 'RANGE_TOO_LONG');
  assert.equal(CLIP_EXPORT_LIMITS.maxDuration, 300);
  assert.equal(CLIP_EXPORT_LIMITS.maxBytes, 128 * 1024 * 1024);
});

test('comprueba la identidad local y la duración real antes de mezclar las marcas con otro archivo', async () => {
  const file = fixture(), source = await sourceFor(file);
  const differentBytes = Uint8Array.from(audioBytes);
  differentBytes[0] ^= 1;
  const different = fixture(differentBytes);
  await rejectsCode(exportMp4Clip({ file: different, source, start: 1, end: 3 }), 'SOURCE_MISMATCH');
  await rejectsCode(exportMp4Clip({ file, source: { ...source, duration: 120 }, start: 1, end: 3 }), 'SOURCE_MISMATCH');
  await rejectsCode(exportMp4Clip({ file, source: { ...source, kind: 'youtube' }, start: 1, end: 3 }), 'SOURCE_MISMATCH');
  const renamed = fixture(audioBytes, 'copia-renombrada.mov');
  const result = await exportMp4Clip({ file: renamed, source, start: 1, end: 3 });
  assert.equal(result.audioStatus, 'preserved', 'un cambio de nombre no cambia la identidad del contenido');
});

test('rechaza un contenedor incompatible de forma explícita', async () => {
  const file = fixture(new TextEncoder().encode('Este archivo de prueba no contiene vídeo MP4.'), 'incompatible.mp4');
  await rejectsCode(exportMp4Clip({ file, source: await sourceFor(file), start: 0, end: 1 }), 'UNSUPPORTED_CONTAINER');
});

test('rechaza una entrada de audio desconocida aunque su esds siga anunciando AAC', async () => {
  const bytes = Buffer.from(audioBytes);
  const entry = bytes.indexOf(Buffer.from('mp4a'));
  assert.ok(entry > 4, 'el fixture contiene la descripción de audio AAC');
  bytes.write('zzzz', entry, 'ascii');
  const file = fixture(bytes, 'audio-desconocido.mp4');
  await rejectsCode(exportMp4Clip({ file, source: await sourceFor(file), start: 1, end: 3 }), 'UNSUPPORTED_AUDIO_CODEC');
});

test('rechaza una pista de audio cuya descripción vacía haría que el demuxer la omitiera', async () => {
  const bytes = Buffer.from(audioBytes);
  const entry = bytes.indexOf(Buffer.from('mp4a'));
  const description = bytes.lastIndexOf(Buffer.from('stsd'), entry);
  assert.ok(description > 0);
  bytes.writeUInt32BE(0, description + 8); // stsd entry_count, dejando intacto el handler soun.
  const file = fixture(bytes, 'audio-incompleto.mp4');
  await rejectsCode(exportMp4Clip({ file, source: await sourceFor(file), start: 1, end: 3 }), 'UNSUPPORTED_TRACKS');
});

test('rechaza tamaños de cabecera que exceden el contenedor padre', async () => {
  const bytes = Buffer.from(audioBytes);
  const entry = bytes.indexOf(Buffer.from('mp4a'));
  bytes.writeUInt32BE(0xffffffff, entry - 4);
  const file = fixture(bytes, 'cabecera-invalida.mp4');
  await rejectsCode(exportMp4Clip({ file, source: await sourceFor(file), start: 1, end: 3 }), 'UNSUPPORTED_TRACKS');
});

test('aplica el límite de salida durante la escritura y no permite elevar los 128 MiB', async () => {
  const file = fixture(), source = await sourceFor(file), progress = [];
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 10, maxBytes: 4096,
    onProgress: value => progress.push(value) }), 'OUTPUT_TOO_LARGE');
  assert.ok(!progress.includes(1), 'un archivo rechazado no puede marcarse como listo');
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 2, maxBytes: CLIP_EXPORT_LIMITS.maxBytes + 1 }), 'INVALID_LIMIT');
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 2, maxBytes: 0 }), 'INVALID_LIMIT');
});

test('cancela antes de comenzar sin iniciar progreso', async () => {
  const file = fixture(), source = await sourceFor(file), controller = new AbortController();
  controller.abort();
  const progress = [];
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 3, signal: controller.signal,
    onProgress: value => progress.push(value) }), 'CANCELLED');
  assert.deepEqual(progress, []);
});

test('cancela al leer la cabecera durante la inicialización', { timeout: 5000 }, async () => {
  const controller = new AbortController();
  class AbortOnHeaderFile extends File {
    reads = 0;
    armed = false;
    slice(...args) {
      const result = super.slice(...args);
      if (this.armed && ++this.reads === 3) controller.abort();
      return result;
    }
  }
  const file = fixture(audioBytes, 'cancelar-inicio.mp4', AbortOnHeaderFile);
  const source = await sourceFor(file);
  file.armed = true;
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 3, signal: controller.signal }), 'CANCELLED');
  assert.ok(file.reads >= 3, 'la cancelación se provoca tras las dos muestras de identidad');
});

test('cancela mientras copia paquetes y permite una exportación posterior independiente', { timeout: 5000 }, async () => {
  const file = fixture(), source = await sourceFor(file), controller = new AbortController(), progress = [];
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 12, signal: controller.signal,
    onProgress(value) {
      progress.push(value);
      if (value > 0.15 && value < 0.9) controller.abort();
    }
  }), 'CANCELLED');
  assert.ok(progress.some(value => value > 0.15));
  assert.ok(!progress.includes(1));
  const result = await exportMp4Clip({ file, source, start: 1, end: 3 });
  assert.equal(result.audioStatus, 'preserved');
});

test('rechaza dos pistas de audio reales sin escoger o eliminar una silenciosamente', async () => {
  const original = openInput(fixture()), target = new BufferTarget();
  const output = new Output({ target, format: new Mp4OutputFormat({ fastStart: false }) });
  let duplicate;
  try {
    // BufferTarget is confined to this tiny synthetic test fixture, never the exporter.
    const conversion = await Conversion.init({ input: original, output, tracks: 'all', audio: [{}, {}],
      trim: { start: 0, end: 3 }, copy: { mode: 'forced', shiftTolerance: 0, boundaryPolicy: 'expand' } });
    assert.equal(conversion.isValid, true);
    await conversion.execute();
    duplicate = fixture(target.buffer, 'dos-audios.mp4');
  } finally { original.dispose(); }
  const input = openInput(duplicate);
  let duration;
  try {
    assert.equal((await input.getAudioTracks()).length, 2);
    duration = await input.computeDuration();
  } finally { input.dispose(); }
  await rejectsCode(exportMp4Clip({ file: duplicate, source: await sourceFor(duplicate, duration), start: 0, end: 2 }), 'UNSUPPORTED_TRACKS');
});
