/* ZIP store (method 0), no dependencies, no whole-file reads or recompression. */
const MAX_BYTES = 128 * 1024 * 1024;
const CHUNK_BYTES = 1024 * 1024;
const CRC_TABLE = new Uint32Array(256);
for (let index = 0; index < 256; index++) {
  let value = index;
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ ((value & 1) ? 0xedb88320 : 0);
  CRC_TABLE[index] = value >>> 0;
}
function fail(code, message) { const result = new Error(message); result.code = code; return result; }
function checkCancelled(signal) {
  if (signal?.aborted) throw fail('CANCELLED', 'Preparación del paquete cancelada. La selección se conserva.');
}
function snapshot(entries) {
  if (!Array.isArray(entries) || entries.length > 22) throw fail('INVALID_ZIP_ENTRY', 'El paquete contiene una lista de archivos no válida.');
  for (let index = 0; index < entries.length; index++) {
    if (!Object.prototype.hasOwnProperty.call(entries, index)) {
      throw fail('INVALID_ZIP_ENTRY', 'La lista de archivos del paquete contiene posiciones vacías.');
    }
  }
  const used = new Set();
  return entries.map(entry => {
    if (!entry || typeof entry.name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/.test(entry.name) ||
        used.has(entry.name.toLowerCase()) || !(entry.blob instanceof Blob) || entry.blob.size >= 0xffffffff) {
      throw fail('INVALID_ZIP_ENTRY', 'El paquete contiene un nombre, tamaño o archivo no válido.');
    }
    used.add(entry.name.toLowerCase());
    return { name: entry.name, blob: entry.blob, nameBytes: new TextEncoder().encode(entry.name) };
  });
}
function sizeOf(entries) {
  return 22 + entries.reduce((sum, entry) => sum + 30 + 46 + 2 * entry.nameBytes.length + entry.blob.size, 0);
}
export function zipStoreSize(entries) { return sizeOf(snapshot(entries)); }

export async function createStoreZip(entries, { maxBytes = MAX_BYTES, signal, onProgress } = {}) {
  checkCancelled(signal);
  const files = snapshot(entries);
  if (!Number.isSafeInteger(maxBytes) || maxBytes < 1 || maxBytes > MAX_BYTES || sizeOf(files) > maxBytes) {
    throw fail('ZIP_TOO_LARGE', 'El paquete supera el límite de tamaño. Reduce la selección de clips.');
  }
  const total = files.reduce((sum, entry) => sum + entry.blob.size, 0);
  let processed = 0, lastProgress = -1, offset = 0;
  const parts = [], directory = [];
  function report(value) {
    checkCancelled(signal);
    if (value > lastProgress) { lastProgress = value; onProgress?.(value); }
    checkCancelled(signal);
  }
  report(0);
  for (const entry of files) {
    checkCancelled(signal);
    // Recheck the complete archive bound before processing each member.
    if (sizeOf(files) > maxBytes) throw fail('ZIP_TOO_LARGE', 'El paquete supera el límite de tamaño.');
    let crc = 0xffffffff;
    for (let start = 0; start < entry.blob.size; start += CHUNK_BYTES) {
      const bytes = new Uint8Array(await entry.blob.slice(start, Math.min(entry.blob.size, start + CHUNK_BYTES)).arrayBuffer());
      checkCancelled(signal);
      for (let index = 0; index < bytes.length; index++) crc = (crc >>> 8) ^ CRC_TABLE[(crc ^ bytes[index]) & 255];
      processed += bytes.length;
      report(total ? processed / total * 0.99 : 0);
    }
    crc = (crc ^ 0xffffffff) >>> 0;
    const header = new Uint8Array(30 + entry.nameBytes.length), local = new DataView(header.buffer);
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true);
    local.setUint16(12, 33, true); // 1980-01-01, deterministic archive metadata.
    local.setUint32(14, crc, true); local.setUint32(18, entry.blob.size, true);
    local.setUint32(22, entry.blob.size, true); local.setUint16(26, entry.nameBytes.length, true);
    header.set(entry.nameBytes, 30);
    const central = new Uint8Array(46 + entry.nameBytes.length), view = new DataView(central.buffer);
    view.setUint32(0, 0x02014b50, true); view.setUint16(4, 20, true); view.setUint16(6, 20, true);
    view.setUint16(8, 0x0800, true); view.setUint16(10, 0, true); view.setUint16(14, 33, true);
    view.setUint32(16, crc, true); view.setUint32(20, entry.blob.size, true); view.setUint32(24, entry.blob.size, true);
    view.setUint16(28, entry.nameBytes.length, true); view.setUint32(42, offset, true);
    central.set(entry.nameBytes, 46);
    parts.push(header, entry.blob); directory.push(central);
    offset += header.length + entry.blob.size;
  }
  const directorySize = directory.reduce((sum, bytes) => sum + bytes.length, 0);
  const end = new Uint8Array(22), view = new DataView(end.buffer);
  view.setUint32(0, 0x06054b50, true); view.setUint16(8, files.length, true); view.setUint16(10, files.length, true);
  view.setUint32(12, directorySize, true); view.setUint32(16, offset, true);
  checkCancelled(signal);
  const blob = new Blob([...parts, ...directory, end], { type: 'application/zip' });
  if (blob.size !== sizeOf(files) || blob.size > maxBytes) throw fail('ZIP_TOO_LARGE', 'El tamaño final del paquete no es válido.');
  report(1);
  return blob;
}
