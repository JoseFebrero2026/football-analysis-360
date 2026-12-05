/* FOOTBALL ANALYSIS 360° — conservative bridge from commentary candidates to dossier drafts.
 * No YouTube media bytes are read, and a commentary candidate is never verified here.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FA360LiveEventingBridge = Object.freeze(api);
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';
  var SCHEMA = 'fa360-commentary-candidates-v1';
  var MAX = 500, MAX_BYTES = 2 * 1024 * 1024;
  function validVideoId(value) { return /^[A-Za-z0-9_-]{11}$/.test(String(value || '')); }
  function cleanText(value, limit) { return String(value == null ? '' : value).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, limit); }
  function time(value) { return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 86400 ? Math.round(value * 1000) / 1000 : null; }
  function checkCandidate(candidate) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return null;
    if (candidate.evidence !== 'commentary_only' || candidate.status !== 'pending_video_review') return null;
    if (typeof candidate.type !== 'string' || !/^[a-z_]{2,40}$/.test(candidate.type)) return null;
    var videoSeconds = time(candidate.videoSeconds), captionSeconds = time(candidate.captionSeconds);
    var position = captionSeconds !== null ? captionSeconds : videoSeconds;
    var candidateId = cleanText(candidate.id, 100);
    if (!candidateId) return null;
    return {
      id: candidateId, type: candidate.type, label: cleanText(candidate.label, 100) || 'Evento narrado',
      excerpt: cleanText(candidate.excerpt, 500), source: cleanText(candidate.source, 80),
      capturedAt: cleanText(candidate.capturedAt, 80), videoSeconds: videoSeconds,
      captionSeconds: captionSeconds, position: position, review: 'Pendiente',
      evidence: 'commentary_only'
    };
  }
  function parse(input) {
    if (typeof input === 'string') {
      if (input.length > MAX_BYTES) throw new RangeError('El archivo supera el límite de 2 MiB.');
      try { input = JSON.parse(input); } catch (_) { throw new Error('El JSON de candidatos no se puede leer.'); }
    }
    if (!input || input.schema !== SCHEMA || !validVideoId(input.sourceId) || !Array.isArray(input.events)) {
      throw new Error('Formato o identificador de vídeo no admitido.');
    }
    if (input.events.length > MAX) throw new RangeError('Hay más de 500 eventos; divide el archivo.');
    var events = [], seen = new Set();
    input.events.forEach(function (raw) {
      if (raw && raw.sourceId !== input.sourceId) return;
      var event = checkCandidate(raw);
      if (!event || seen.has(event.id)) return;
      seen.add(event.id); events.push(event);
    });
    return { sourceId: input.sourceId, events: events,
      youtubeUrl: 'https://www.youtube.com/watch?v=' + input.sourceId };
  }
  function toDraft(event, sourceId) {
    if (!validVideoId(sourceId)) throw new Error('Fuente YouTube inválida.');
    var e = checkCandidate(Object.assign({}, event, { status: 'pending_video_review' }));
    if (!e) throw new Error('Candidato no reconocido.');
    var pos = e.position;
    var begin = pos === null ? null : Math.max(0, pos - 5);
    var end = pos === null ? null : pos + 12;
    return {
      videourl: 'https://www.youtube.com/watch?v=' + sourceId,
      startSeconds: begin, endSeconds: end,
      observation: 'CANDIDATO SIN VERIFICAR (' + e.label + '): ' + (e.excerpt || 'Comentario sin transcripción disponible.'),
      sourcematch: 'Comentario de retransmisión · pendiente de contraste',
      review: 'Pendiente', draft: true, source: e.source, capturedAt: e.capturedAt
    };
  }
  return { SCHEMA: SCHEMA, parse: parse, toDraft: toDraft };
});
