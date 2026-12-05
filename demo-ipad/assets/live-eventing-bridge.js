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
  function candidateKey(candidate, sourceId) {
    var id = cleanText(candidate && candidate.id, 100);
    if (!validVideoId(sourceId) || !id) throw new Error('Candidato sin identificador de origen.');
    return sourceId + ':' + id;
  }
  function isExisting(candidate, sourceId, existing) {
    var key = candidateKey(candidate, sourceId);
    var draft = toDraft(candidate, sourceId);
    return existing.some(function (action) {
      // The reference is carried through JSON backups and dossier reloads.
      if (action && action.eventingRef === key) return true;
      // Backward compatibility: v1.36.0 generated drafts without eventingRef.
      return action && action.videourl === draft.videourl &&
        action.observation === draft.observation &&
        action.sourcematch === draft.sourcematch;
    });
  }
  /**
   * Pure, bounded batch planner. It only proposes unverified drafts.
   * opts.videoId MUST match the dossier's explicit primary YouTube source.
   * No event is consumed or persisted until the caller confirms.
   */
  function planBatch(parsed, existingActions, opts) {
    opts = opts || {};
    if (!parsed || !validVideoId(parsed.sourceId) || !Array.isArray(parsed.events)) {
      throw new Error('Importa primero candidatos de una fuente identificada.');
    }
    if (opts.videoId !== parsed.sourceId) {
      throw new Error('El vídeo del dossier no coincide con los candidatos. Vincula primero la fuente correcta.');
    }
    if (!Array.isArray(existingActions)) throw new TypeError('Lista de evidencias inválida.');
    var maxActions = Number.isSafeInteger(opts.maxActions) ? opts.maxActions : 500;
    var limit = Number.isSafeInteger(opts.limit) ? opts.limit : 30;
    var capacity = Math.max(0, maxActions - existingActions.length);
    var available = Math.min(Math.max(0, Math.min(limit, 30)), capacity);
    var unique = new Set(), selected = [], duplicate = 0, deferred = 0, withoutTime = 0;
    parsed.events.forEach(function (event) {
      var safe = checkCandidate(Object.assign({}, event, { status: 'pending_video_review' }));
      if (!safe || event.evidence !== 'commentary_only') return;
      var key = candidateKey(safe, parsed.sourceId);
      if (unique.has(key) || isExisting(safe, parsed.sourceId, existingActions)) {
        duplicate++; return;
      }
      unique.add(key);
      if (selected.length >= available) { deferred++; return; }
      selected.push(safe);
      if (safe.position === null) withoutTime++;
    });
    return { selected: selected, duplicate: duplicate, deferred: deferred,
      withoutTime: withoutTime, capacity: capacity, sourceId: parsed.sourceId };
  }
  function toAction(candidate, sourceId, actionId, format) {
    var draft = toDraft(candidate, sourceId);
    if (typeof actionId !== 'string' || !actionId) throw new Error('La evidencia necesita un ID.');
    if (typeof format !== 'function') throw new TypeError('Formato de tiempo no disponible.');
    return {
      id: actionId, sectionId: '', phase: 'Sin clasificar', subphase: '',
      team: '', playername: '', sourcematch: draft.sourcematch, videourl: draft.videourl,
      start: draft.startSeconds === null ? '' : format(draft.startSeconds),
      end: draft.endSeconds === null ? '' : format(draft.endSeconds),
      observation: draft.observation, interpretation: '', preparation: '',
      review: 'Pendiente', priority: 'Media', extraurl: '', draft: true,
      eventingRef: candidateKey(candidate, sourceId),
      eventingType: cleanText(candidate.type, 40),
      eventingSource: cleanText(candidate.source, 80),
      eventingCapturedAt: cleanText(candidate.capturedAt, 80)
    };
  }
  return { SCHEMA: SCHEMA, parse: parse, toDraft: toDraft,
    candidateKey: candidateKey, planBatch: planBatch, toAction: toAction };
});
