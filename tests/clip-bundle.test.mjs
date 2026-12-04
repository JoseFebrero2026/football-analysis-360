import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const bundleURL = process.env.FA360_CLIP_BUNDLE_CORE
  ? pathToFileURL(resolve(process.env.FA360_CLIP_BUNDLE_CORE))
  : new URL('../demo-ipad/assets/clip-bundle-core.mjs', import.meta.url);
const { exportClipBundle, CLIP_BUNDLE_LIMITS } = await import(bundleURL.href);
const { exportMp4Clip, inspectMp4ClipSource } = await import(new URL('./clip-export-core.mjs', bundleURL).href);
const { createStoreZip, zipStoreSize } = await import(new URL('./zip-store.mjs', bundleURL).href);
const { BlobSource, EncodedPacketSink, Input, MP4 } = await import(new URL('./vendor/mediabunny-1.66.5.min.mjs', bundleURL).href);
const fixtureBytes = await readFile(process.env.FA360_CLIP_FIXTURE || new URL('./fixtures/clip-source.mp4', import.meta.url));
const silentBytes = await readFile(process.env.FA360_CLIP_SILENT_FIXTURE || new URL('./fixtures/clip-source-silent.mp4', import.meta.url));

function fixture(bytes = fixtureBytes, FileType = File) { return new FileType([bytes], 'clip-source.mp4', { type: 'video/mp4', lastModified: 0 }); }
async function sourceFor(file) {
  const firstEnd = Math.min(file.size, 65536), tailStart = Math.max(firstEnd, file.size - 65536), hash = createHash('sha256');
  hash.update('FA360-local-samples-v1:' + file.size + ':');
  hash.update(new Uint8Array(await file.slice(0, firstEnd).arrayBuffer()));
  hash.update(new Uint8Array(await file.slice(tailStart).arrayBuffer()));
  return Object.freeze({ kind: 'local', id: 'local_' + hash.digest('hex'), name: file.name,
    size: file.size, duration: 15, mime: 'video/mp4', lastModified: 0 });
}
function interval(actionId, start, end, extra = {}) {
  return { actionId, start, end, sectionId: 'fase_ofensiva', phase: 'Fase ofensiva', subphase: 'Finalización',
    playername: 'Jugador 11', team: 'Equipo propio', review: 'Pendiente', priority: 'Alta', sourcematch: 'Fixture de QA',
    observation: 'Observación original.', interpretation: 'Interpretación táctica.', preparation: 'Consigna para el equipo.', ...extra };
}
const ranges = () => [interval('accion_b', 7.25, 10), interval('accion_a', 2.25, 5)];
async function rejectsCode(promise, code) {
  await assert.rejects(promise, reason => { assert.equal(reason.code, code); assert.ok(reason.message.length > 10); return true; });
}
function localEntries(bytes) {
  const entries = new Map();
  for (let offset = 0; bytes.readUInt32LE(offset) === 0x04034b50;) {
    assert.equal(bytes.readUInt16LE(offset + 8), 0);
    assert.equal(bytes.readUInt16LE(offset + 6), 0x0800);
    const size = bytes.readUInt32LE(offset + 18), nameSize = bytes.readUInt16LE(offset + 26), extra = bytes.readUInt16LE(offset + 28);
    const name = bytes.toString('utf8', offset + 30, offset + 30 + nameSize), start = offset + 30 + nameSize + extra;
    entries.set(name, { bytes: bytes.subarray(start, start + size), crc: bytes.readUInt32LE(offset + 14) });
    offset = start + size;
  }
  return entries;
}
function pythonZipCheck(bytes) {
  const program = "import io,json,sys,zipfile\nz=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))\nassert z.testzip() is None\nprint(json.dumps({'names':z.namelist(),'methods':[i.compress_type for i in z.infolist()],'sizes':[i.file_size for i in z.infolist()]}))";
  const result = spawnSync('python3', ['-c', program], { input: bytes, maxBuffer: 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr?.toString() || String(result.error));
  return JSON.parse(result.stdout);
}
async function packetSignature(blob) {
  const input = new Input({ source: new BlobSource(blob), formats: [MP4] });
  try {
    const result = [];
    for (const track of await input.getTracks()) {
      const packets = [];
      for await (const packet of new EncodedPacketSink(track).packets()) packets.push({
        timestamp: packet.timestamp, duration: packet.duration, hash: createHash('sha256').update(packet.data).digest('hex')
      });
      result.push({ codec: await track.getCodec(), packets });
    }
    return result;
  } finally { input.dispose(); }
}

test('ZIP real conserva el orden 7,25–10 antes de 2,25–5 y los paquetes H.264/AAC de cada clip', async () => {
  const file = fixture(), source = await sourceFor(file), intervals = ranges(), progress = [];
  intervals[0].playername = '<script>alert("jugador")</script>';
  intervals[0].observation = 'Línea 1\n<img src=x onerror=alert(1)> & detalle';
  const title = '<img src=x onerror=alert(2)> Selección';
  const result = await exportClipBundle({ file, source, intervals, title, onProgress: value => progress.push(value) });
  assert.equal(result.mime, 'application/zip'); assert.equal(result.blob.type, 'application/zip');
  assert.equal(result.count, 2); assert.equal(result.totalRequestedDuration, 5.5);
  assert.deepEqual(result.files.map(item => item.actionId), ['accion_b', 'accion_a']);
  assert.equal(result.totalDuration, result.files.reduce((sum, item) => sum + item.duration, 0));
  assert.ok(result.files.every(item => item.audioStatus === 'preserved'));
  const bytes = Buffer.from(await result.blob.arrayBuffer()), entries = localEntries(bytes), python = pythonZipCheck(bytes);
  assert.deepEqual(python.names, ['01_accion.mp4', '02_accion.mp4', 'indice.html', 'seleccion.json']);
  assert.ok(python.methods.every(method => method === 0));
  const manifest = JSON.parse(entries.get('seleccion.json').bytes), html = entries.get('indice.html').bytes.toString();
  assert.equal(manifest.title, title); assert.deepEqual(manifest.source, source);
  assert.equal(manifest.count, 2); assert.equal(manifest.totalDuration, result.totalDuration);
  for (let index = 0; index < intervals.length; index++) {
    for (const [key, value] of Object.entries(intervals[index])) assert.deepEqual(manifest.clips[index][key], value);
    assert.equal(manifest.clips[index].duration, result.files[index].duration);
    const standalone = await exportMp4Clip({ file, source, start: intervals[index].start, end: intervals[index].end });
    assert.deepEqual(await packetSignature(new Blob([entries.get(result.files[index].filename).bytes])), await packetSignature(standalone.blob));
  }
  assert.ok(html.includes('href="01_accion.mp4"') && html.includes('href="02_accion.mp4"'));
  assert.ok(html.indexOf('Abrir clip 01') < html.indexOf('Abrir clip 02'));
  assert.ok(html.includes('&lt;script&gt;alert(&quot;jugador&quot;)&lt;/script&gt;'));
  assert.ok(html.includes('&lt;img src=x onerror=alert(1)&gt; &amp; detalle'));
  assert.ok(!html.includes('<script') && !html.includes('<img'));
  assert.equal(progress[0], 0); assert.equal(progress.at(-1), 1);
  assert.ok(progress.every((value, index) => !index || value > progress[index - 1]));
});

test('las selecciones mudas siguen mudas y no se declaran como audio conservado', async () => {
  const file = fixture(silentBytes), source = await sourceFor(file);
  const result = await exportClipBundle({ file, source, intervals: ranges() });
  assert.ok(result.files.every(item => item.audioStatus === 'absent'));
  for (const [name, entry] of localEntries(Buffer.from(await result.blob.arrayBuffer()))) {
    if (name.endsWith('.mp4')) assert.deepEqual((await packetSignature(new Blob([entry.bytes]))).map(track => track.codec), ['avc']);
  }
});

test('valida toda la selección y sus metadatos antes de leer el vídeo', async () => {
  class CountingFile extends File { reads = 0; slice(...args) { this.reads++; return super.slice(...args); } }
  const file = fixture(fixtureBytes, CountingFile), source = await sourceFor(file);
  const invalid = [
    [[], 'INVALID_SELECTION'],
    [Array.from({ length: 21 }, (_, index) => interval('a' + index, 1, 2)), 'INVALID_SELECTION'],
    [[interval('', 1, 2)], 'INVALID_ACTION_ID'],
    [[interval('same', 1, 2), interval('same', 2, 3)], 'INVALID_ACTION_ID'],
    [[interval('a', 1, 2), interval('b', 5, 4)], 'INVALID_RANGE'],
    [[interval('a', 0, 301)], 'SELECTION_TOO_LONG'],
    [[interval('a', 1, 2, { playername: new Blob(['bytes']) })], 'INVALID_METADATA'],
    [[interval('a', 1, 2, { observation: 'x'.repeat(20001) })], 'INVALID_METADATA'],
    [[interval('a', 1, 2, { source: { id: 'otro' } })], 'INVALID_METADATA'],
    [Array(1), 'INVALID_METADATA']
  ];
  for (const [intervals, code] of invalid) {
    file.reads = 0;
    await rejectsCode(exportClipBundle({ file, source, intervals }), code);
    assert.equal(file.reads, 0);
  }
  assert.equal(CLIP_BUNDLE_LIMITS.maxClips, 20);
  assert.equal(CLIP_BUNDLE_LIMITS.maxDuration, 300);
  assert.equal(CLIP_BUNDLE_LIMITS.maxBytes, 128 * 1024 * 1024);
});

test('compara todos los rangos con la duración real antes del primer clip', async () => {
  const file = fixture(), source = await sourceFor(file), progress = [];
  await rejectsCode(exportClipBundle({ file, source, intervals: [interval('a', 1, 3), interval('b', 14, 15.07)],
    onProgress: value => progress.push(value) }), 'RANGE_OUT_OF_BOUNDS');
  assert.deepEqual(progress, [0]);
});

test('no oculta un audio incompatible y no devuelve un paquete parcial', async () => {
  const bytes = Buffer.from(fixtureBytes), entry = bytes.indexOf(Buffer.from('mp4a'));
  bytes.write('zzzz', entry, 'ascii');
  const file = fixture(bytes), source = await sourceFor(file);
  await rejectsCode(exportClipBundle({ file, source, intervals: ranges() }), 'UNSUPPORTED_AUDIO_CODEC');
});

test('aplica el límite al ZIP completo, incluyendo documentos y cabeceras', async () => {
  const file = fixture(), source = await sourceFor(file);
  await rejectsCode(exportClipBundle({ file, source, intervals: ranges(), maxBytes: 1024 }), 'BUNDLE_TOO_LARGE');
  await rejectsCode(exportClipBundle({ file, source, intervals: ranges(), maxBytes: 70000 }), 'BUNDLE_TOO_LARGE');
  await rejectsCode(exportClipBundle({ file, source, intervals: ranges(), maxBytes: 128 * 1024 * 1024 + 1 }), 'INVALID_LIMIT');
});

test('cancelación antes de comenzar, durante el segundo clip y durante CRC; se puede reintentar', async () => {
  const file = fixture(), source = await sourceFor(file);
  for (const threshold of [-1, 0.46, 0.86]) {
    const controller = new AbortController(), progress = [];
    if (threshold < 0) controller.abort();
    await rejectsCode(exportClipBundle({ file, source, intervals: ranges(), signal: controller.signal,
      onProgress(value) { progress.push(value); if (value > threshold && value < 1) controller.abort(); }
    }), 'CANCELLED');
    assert.ok(!progress.includes(1));
    if (threshold < 0) assert.deepEqual(progress, []);
    else assert.ok(progress.some(value => value > threshold));
  }
  const result = await exportClipBundle({ file, source, intervals: ranges() });
  assert.equal(result.count, 2);
});

test('ZIP store tiene CRC32 estándar, tamaño exacto y no lee un miembro completo', async () => {
  class SlicedBlob extends Blob { arrayBuffer() { throw new Error('No leer el miembro completo'); } }
  const entries = [{ name: 'crc.txt', blob: new SlicedBlob(['123456789']) }, { name: 'vacio.txt', blob: new Blob([]) }];
  const expectedSize = zipStoreSize(entries), zip = await createStoreZip(entries, { maxBytes: expectedSize });
  assert.equal(zip.size, expectedSize);
  const bytes = Buffer.from(await zip.arrayBuffer()), members = localEntries(bytes);
  assert.equal(members.get('crc.txt').crc, 0xcbf43926); assert.equal(members.get('vacio.txt').crc, 0);
  assert.deepEqual(pythonZipCheck(bytes).names, ['crc.txt', 'vacio.txt']);
  await rejectsCode(createStoreZip(entries, { maxBytes: expectedSize - 1 }), 'ZIP_TOO_LARGE');
  for (const name of ['../clip.mp4', '/clip.mp4', 'a\\b.mp4']) {
    await rejectsCode(createStoreZip([{ name, blob: new Blob(['x']) }]), 'INVALID_ZIP_ENTRY');
  }
  await rejectsCode(createStoreZip(Array(1)), 'INVALID_ZIP_ENTRY');
  assert.throws(() => zipStoreSize(Array(2)), { code: 'INVALID_ZIP_ENTRY' });
});

function multipleEditsFixture(bytes) {
  const source = Buffer.from(bytes), moovOffset = source.indexOf(Buffer.from('moov')) - 4;
  const moovEnd = moovOffset + source.readUInt32BE(moovOffset), delta = 12;
  let changed = false;
  function rewrite(start, end) {
    const parts = [];
    for (let position = start; position < end;) {
      const size = source.readUInt32BE(position), kind = source.toString('ascii', position + 4, position + 8);
      assert.ok(size >= 8 && position + size <= end);
      let payload = Buffer.from(source.subarray(position + 8, position + size));
      if (['moov', 'trak', 'edts', 'mdia', 'minf', 'stbl'].includes(kind)) payload = rewrite(position + 8, position + size);
      else if (kind === 'elst' && !changed) {
        assert.equal(payload[0], 0); assert.equal(payload.readUInt32BE(4), 1);
        const entry = Buffer.from(payload.subarray(8, 20));
        entry.writeUInt32BE(Math.floor(entry.readUInt32BE(0) / 2), 0);
        payload = Buffer.concat([payload.subarray(0, 8), entry, entry]); payload.writeUInt32BE(2, 4); changed = true;
      } else if (kind === 'stco') {
        for (let index = 0; index < payload.readUInt32BE(4); index++) {
          const value = payload.readUInt32BE(8 + index * 4);
          if (value >= moovEnd) payload.writeUInt32BE(value + delta, 8 + index * 4);
        }
      } else if (kind === 'co64') {
        for (let index = 0; index < payload.readUInt32BE(4); index++) {
          const value = payload.readBigUInt64BE(8 + index * 8);
          if (value >= BigInt(moovEnd)) payload.writeBigUInt64BE(value + BigInt(delta), 8 + index * 8);
        }
      }
      const header = Buffer.alloc(8); header.writeUInt32BE(payload.length + 8); header.write(kind, 4, 'ascii');
      parts.push(header, payload); position += size;
    }
    return Buffer.concat(parts);
  }
  const result = rewrite(0, source.length); assert.equal(changed, true); return result;
}

test('rechaza múltiples ediciones elst que el demuxer solo interpretaría parcialmente', async () => {
  const file = fixture(multipleEditsFixture(fixtureBytes)), source = await sourceFor(file);
  await rejectsCode(inspectMp4ClipSource({ file, source }), 'UNSUPPORTED_EDITS');
  await rejectsCode(exportMp4Clip({ file, source, start: 1, end: 3 }), 'UNSUPPORTED_EDITS');
  await rejectsCode(exportClipBundle({ file, source, intervals: ranges() }), 'UNSUPPORTED_EDITS');
});
