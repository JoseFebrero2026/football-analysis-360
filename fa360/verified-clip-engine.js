// FA360 · Published review intervals must be linked to visually verified events.
const finite = n => typeof n === "number" && Number.isFinite(n);
const nonempty = s => typeof s === "string" && s.trim().length > 0;
const iso = s => typeof s === "string" &&
 /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(s) &&
 Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,19) === s.slice(0,19) &&
 Date.parse(s) >= Date.parse("2026-11-29T00:00:00Z");
const clock = s => typeof s === "string" && /^(?:\d{1,3}:|\d{1,3}\+\d{1,2}:)[0-5]\d$/.test(s);
const requireValue = (ok, message) => { if (!ok) throw Error(message); };
export const MAX_REVIEW_CLIP_SECONDS = 30;

/** Validate the full manifest before making any playback control available.
 * The event registry is supplied by the already validated match study.
 * This validates the recorded evidence; it does not replace actual visionado.
 */
export function validateReviewClips(raw, events) {
 requireValue(raw?.schema === "fa360.verified-review-clips-v1" &&
  raw.competition === "IND_1_super-league" && raw.season === "2026/27" &&
  raw.matchId === "194669" && raw.pitchapiMatchId === "m_2FQjQr", "Identidad del estudio de vídeo incompatible.");
 requireValue(Array.isArray(events) && events.length > 0, "Falta el registro de acciones del partido.");
 const registry = new Map();
 for (const e of events) {
  requireValue(nonempty(e?.id) && !registry.has(e.id) && nonempty(e.playerId) &&
   Number.isSafeInteger(e.minute) && e.minute >= 0, "Registro de acciones inválido o duplicado.");
  registry.set(e.id, e);
 }
 const v = raw.video;
 requireValue(v && /^[A-Za-z0-9_-]{11}$/.test(v.id) &&
  v.url === "https://www.youtube.com/watch?v=" + v.id &&
  nonempty(v.title) && nonempty(v.channel) && v.title.length <= 500 && v.channel.length <= 200,
  "Identidad de la grabación no acreditada.");
 requireValue(finite(v.durationSeconds) && v.durationSeconds > 0 && v.durationSeconds <= 86400 &&
  iso(v.checkedAt) && v.embeddingVerified === true, "Grabación o inserción pendiente de verificación.");
 requireValue(Array.isArray(raw.clips) && raw.clips.length > 0 && raw.clips.length <= events.length,
  "No hay intervalos verificados.");
 const ids = new Set(), eventIds = new Set();
 const clips = raw.clips.map(c => {
  requireValue(c && /^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/.test(c.id) && !ids.has(c.id) &&
   nonempty(c.eventId) && !eventIds.has(c.eventId), "Clip o acción duplicados.");
  ids.add(c.id); eventIds.add(c.eventId);
  const event = registry.get(c.eventId);
  requireValue(event && c.playerId === event.playerId && c.matchMinute === event.minute,
   "El clip no corresponde a la acción y jugador documentados.");
  requireValue([c.startSeconds, c.endSeconds, c.actionStartSeconds, c.actionEndSeconds, c.actionSeconds].every(finite) &&
   c.startSeconds >= 0 && c.endSeconds > c.startSeconds &&
   c.endSeconds <= v.durationSeconds &&
   c.endSeconds - c.startSeconds <= MAX_REVIEW_CLIP_SECONDS,
   "El intervalo debe estar dentro de la grabación y durar como máximo 30 segundos.");
  requireValue(c.actionStartSeconds >= c.startSeconds &&
   c.actionEndSeconds > c.actionStartSeconds && c.actionEndSeconds <= c.endSeconds &&
   c.actionSeconds >= c.actionStartSeconds && c.actionSeconds <= c.actionEndSeconds,
   "La acción completa debe quedar dentro del intervalo.");
  const evidence = c.verification;
  requireValue(evidence?.status === "visual" && evidence.actionComplete === true && iso(evidence.checkedAt) &&
   clock(evidence.gameClock) && nonempty(evidence.notes) && evidence.notes.length <= 2500,
   "El clip está pendiente de visionado o de marcas verificadas.");
  return {
   id:c.id, eventId:c.eventId, playerId:c.playerId, matchMinute:c.matchMinute,
   startSeconds:c.startSeconds, endSeconds:c.endSeconds, actionStartSeconds:c.actionStartSeconds,
   actionEndSeconds:c.actionEndSeconds, actionSeconds:c.actionSeconds,
   durationSeconds:Math.round((c.endSeconds - c.startSeconds) * 1000) / 1000,
   verification:{status:"visual", actionComplete:true, checkedAt:evidence.checkedAt, gameClock:evidence.gameClock, notes:evidence.notes.trim()}
  };
 });
 return {schema:raw.schema, competition:raw.competition, season:raw.season, matchId:raw.matchId,
  pitchapiMatchId:raw.pitchapiMatchId,
  video:{id:v.id, url:v.url, title:v.title.trim(), channel:v.channel.trim(),
   durationSeconds:v.durationSeconds, checkedAt:v.checkedAt, embeddingVerified:true}, clips};
}

export function reviewClipLink(clipId, pageUrl) {
 requireValue(/^[A-Za-z0-9][A-Za-z0-9_-]{0,80}$/.test(clipId), "Identificador de clip inválido.");
 const url = new URL(pageUrl);
 requireValue(["https:", "http:"].includes(url.protocol), "Dirección de estudio inválida.");
 url.searchParams.set("clip", clipId); url.hash = "studyReviewHeading";
 return url.href;
}
