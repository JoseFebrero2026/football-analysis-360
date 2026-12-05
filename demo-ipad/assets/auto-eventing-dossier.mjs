/* FOOTBALL ANALYSIS 360° — conservative candidate → dossier draft bridge.
 * No download, capture, or modification of YouTube media.
 */
export const BRIDGE_SCHEMA = 'fa360-eventing-draft-v1';

export function eventIdentity(candidate, sourceId) {
  if (!candidate || typeof candidate !== 'object') throw new TypeError('Candidato ausente');
  const origin = String(candidate.source || '').slice(0, 80);
  const marker = candidate.captionSeconds ?? candidate.videoSeconds ??
    (candidate.minute == null ? '' : String(candidate.period || '') + ':' + candidate.minute + ':' + (candidate.extra_time || 0));
  return JSON.stringify([String(sourceId || ''), origin, String(candidate.type || ''), marker, String(candidate.excerpt || '').trim().toLowerCase()]);
}
export function normalizeProviderExport(payload) {
  if (!payload || payload.version !== '1.0' || payload.provider !== 'Soccer Data' ||
      !payload.record || !Array.isArray(payload.record.events) ||
      typeof payload.record.match_id !== 'string' ||
      !/^match_[a-z0-9]{12}$/.test(payload.record.match_id)) {
    throw new Error('Solo se admite el JSON de cronología exportado desde FA360; no se ha importado.');
  }
  if (payload.record.events.length > 1500) throw new RangeError('Demasiados eventos para esta importación');
  const seen = new Set();
  return payload.record.events.map((event) => {
    if (!event || !Number.isSafeInteger(event.sequence) || event.sequence <= 0 ||
        !Number.isSafeInteger(event.minute) || event.minute < 0 || event.minute > 150 ||
        !Number.isSafeInteger(event.extra_time) || event.extra_time < 0 || event.extra_time > 60 ||
        !['first_half', 'second_half', 'extra_time_first_half', 'extra_time_second_half', 'penalties'].includes(event.period) ||
        typeof event.type !== 'string' || typeof event.label !== 'string' || !event.type ||
        !['provider_event_unverified_on_video'].includes(event.reviewStatus) ||
        event.match_id !== payload.record.match_id || seen.has(event.sequence)) {
      throw new Error('Cronología con un evento inesperado, duplicado o de otro encuentro.');
    }
    seen.add(event.sequence);
    const team = event.team && typeof event.team.name === 'string' ? event.team.name.slice(0, 100) : '';
    const player = event.player && typeof event.player.name === 'string' ? event.player.name.slice(0, 100) : '';
    return {
      type: event.type.slice(0, 90), label: event.label.slice(0, 120),
      source: 'soccer_data_export', sourceId: payload.record.match_id,
      excerpt: [event.label, team && ('Equipo según proveedor: ' + team),
        player && ('Jugador según proveedor: ' + player)].filter(Boolean).join(' · ').slice(0, 500),
      minute: event.minute, extra_time: event.extra_time, period: event.period,
      captionSeconds: null, videoSeconds: null, matchMinute: null,
      capturedAt: typeof payload.record.updated_at === 'string' ? payload.record.updated_at : null,
      status: 'pending_video_review'
    };
  });
}
export function mappedVideoSeconds(candidate, source, matchClock, offset, model, dossierMatchId = '') {
  if (candidate.source === 'soccer_data_export') {
    // Match association is never inferred from a video URL: only an explicit
    // dossier-to-provider match binding permits provider-minute conversion.
    if (!candidate.sourceId || dossierMatchId !== candidate.sourceId) return null;
    const periods = {first_half:'first',second_half:'second',
      extra_time_first_half:'extra_first',extra_time_second_half:'extra_second'};
    const period = periods[candidate.period];
    if (!period || !source || !matchClock) return null;
    const matchSeconds = candidate.minute * 60 + (candidate.extra_time || 0) * 60;
    const mapped = model.matchClockToVideo(matchClock, source, period, matchSeconds);
    return mapped && Number.isFinite(mapped.videoTime) ? mapped.videoTime : null;
  }
  if (candidate.captionSeconds !== null && Number.isFinite(candidate.captionSeconds)) {
    return candidate.captionSeconds + offset;
  }
  return Number.isFinite(candidate.videoSeconds) ? candidate.videoSeconds : null;
}
export function candidateToDraft({candidate, source, dossier, model, offset = 0}) {
  if (!candidate || !dossier || !model) throw new TypeError('Datos insuficientes');
  if (typeof candidate.type !== 'string' || !candidate.type || typeof candidate.excerpt !== 'string' ||
      !Number.isFinite(offset) || Math.abs(offset) > 86400) throw new Error('Candidato o desfase inválido');
  const key = eventIdentity(candidate, candidate.sourceId);
  const rawTime = mappedVideoSeconds(candidate, source, dossier.videoWorkspace?.matchClock, offset, model, dossier.eventingMatchId || '');
  const usableTime = Number.isFinite(rawTime) && rawTime >= 0 ? rawTime : null;
  const maxDuration = source?.kind === 'local' ? source.duration : Infinity;
  const from = usableTime == null ? null : Math.max(0, usableTime - 8);
  const to = usableTime == null ? null : Math.min(maxDuration, usableTime + 8);
  const hasRange = source && from != null && Number.isFinite(to) && to > from;
  const sourceMatches = candidate.source === 'soccer_data_export'
    ? Boolean(dossier.eventingMatchId && dossier.eventingMatchId === candidate.sourceId) : !candidate.sourceId ||
    (source?.kind === 'youtube' && model.youtube(source.url) === candidate.sourceId) ||
    (source?.kind === 'local' && source.id === candidate.sourceId);
  const isYT = source?.kind === 'youtube' && model.youtube(source.url);
  const isLocal = source?.kind === 'local';
  const located = hasRange && sourceMatches && (isYT || isLocal);
  const label = String(candidate.label || candidate.type).slice(0, 140);
  const excerpt = candidate.excerpt.slice(0, 500);
  const note = candidate.source === 'soccer_data_export'
    ? 'Evento comunicado por proveedor; sin comprobación audiovisual.'
    : 'Indicio extraído de narración o subtítulos; sin comprobación audiovisual.';
  const location = located ? ' Localización de vídeo aproximada (margen inicial y final de 8 s; revisar antes de usar).' :
    ' Sin localización de vídeo confirmada.';
  return {
    id: model.createId('a'), eventingKey: key, eventingSchema: BRIDGE_SCHEMA,
    eventingOrigin: String(candidate.source || '').slice(0, 80),
    eventingStatus: 'pending_video_review',
    eventingMatchId: candidate.source === 'soccer_data_export' ? String(candidate.sourceId || '') : '',
    eventingVideoSeconds: sourceMatches ? usableTime : null,
    sectionId: '', phase: 'Sin clasificar', subphase: '', team: 'Sin determinar',
    playername: '', sourcematch: String(dossier.comp || '').slice(0, 120),
    videourl: located && isYT ? source.url : '',
    start: located ? model.formatTime(from) : '', end: located ? model.formatTime(to) : '',
    ...(located && isLocal ? {media: model.normalizeMediaSource(source)} : {}),
    observation: (label + '. ' + note + location + ' Texto de origen: «' + excerpt + '»').slice(0, 2000),
    interpretation: '', preparation: '', review: 'Pendiente', priority: 'Media',
    extraurl: '', draft: true
  };
}
