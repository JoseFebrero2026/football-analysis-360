import { exportClipBundle } from './clip-bundle-core.mjs?v=1.34.0';
let activeJob = null;
self.addEventListener('message', async event => {
  const data = event.data;
  if (!data || data.type !== 'start') return;
  const jobId = data.jobId;
  if ((typeof jobId !== 'string' && typeof jobId !== 'number') ||
      (typeof jobId === 'number' && !Number.isFinite(jobId)) || String(jobId).length > 160) return;
  if (activeJob !== null) {
    self.postMessage({ type: 'error', jobId, code: 'EXPORT_BUSY', message: 'Ya hay un paquete en preparación. Cancélalo antes de iniciar otro.' });
    return;
  }
  activeJob = jobId;
  let lastPercent = -1;
  try {
    const result = await exportClipBundle({ file: data.file, source: data.source, intervals: data.intervals, title: data.title,
      onProgress(progress) {
        const percent = Math.floor(progress * 100);
        if (percent > lastPercent) { lastPercent = percent; self.postMessage({ type: 'progress', jobId, progress }); }
      }
    });
    self.postMessage({ type: 'ready', jobId, result });
  } catch (reason) {
    self.postMessage({ type: 'error', jobId, code: typeof reason?.code === 'string' ? reason.code : 'BUNDLE_FAILED',
      message: typeof reason?.message === 'string' ? reason.message : 'No se ha podido preparar el paquete de clips.' });
  } finally { activeJob = null; }
});
