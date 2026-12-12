// Documentary positions in the official narration, independent of verified clips.
const MATCH_ID = "194669", PROVIDER_MATCH_ID = "m_2FQjQr", MATCH_DATE = "2026-11-29";
const CHANNEL_ID = "UCJk-aQ7NZtqYtpcqKDt_vZg";
const mounted = new WeakMap();
const object = value => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value, max = 500) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
const whole = value => Number.isSafeInteger(value) && value >= 0;
const requireValue = (condition, message) => { if (!condition) throw Error(message); };
function exactKeys(value, allowed, label) {
 requireValue(object(value) && Object.keys(value).every(key => allowed.includes(key)), label + " contiene campos incompatibles.");
}
function instant(value) {
 return typeof value === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(value) &&
  Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 19) === value.slice(0, 19) &&
  Date.parse(value) >= Date.parse(MATCH_DATE + "T00:00:00Z");
}
function clock(seconds) {
 const h = Math.floor(seconds / 3600), m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
 return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(s).padStart(2, "0");
}

/** A transcript anchor is not a visually verified action or a bounded clip.
 * The match model must already have passed buildMatchStudy's evidence checks.
 */
export function buildStudyVideoReferences(doc, model) {
 exactKeys(doc, ["schema", "competition", "season", "matchId", "pitchapiMatchId", "video", "references", "status", "notes"], "El archivo de referencias");
 requireValue(doc.schema === "fa360.study-video-references-v1" && doc.competition === "IND_1_super-league" &&
  doc.season === "2026/27" && doc.matchId === MATCH_ID && doc.pitchapiMatchId === PROVIDER_MATCH_ID &&
  doc.status === "transcript-references-only", "La referencia no pertenece al estudio documentado.");
 requireValue(model?.match?.islId === MATCH_ID && model.match.id === PROVIDER_MATCH_ID && model.match.date === MATCH_DATE &&
  Array.isArray(model.events) && model.events.length > 0, "Falta el modelo acreditado del partido.");
 const registry = new Map();
 for (const event of model.events) {
  requireValue(text(event?.id) && !registry.has(event.id) && text(event.playerId) && whole(event.minute) && event.minute <= 90 &&
   (event.addedMinutes === null || whole(event.addedMinutes)) &&
   (!(event.addedMinutes > 0) || event.minute === 45 || event.minute === 90), "Registro de acciones inválido o duplicado.");
  registry.set(event.id, event);
 }
 const video = doc.video;
 exactKeys(video, ["id", "url", "title", "channelId", "channelUrl", "publishedOn", "durationSeconds", "checkedAt", "metadataVerification", "playbackVerified"], "La fuente de vídeo");
 requireValue(/^[A-Za-z0-9_-]{11}$/.test(video.id) && video.url === "https://www.youtube.com/watch?v=" + video.id &&
  text(video.title) && video.channelId === CHANNEL_ID && video.channelUrl === "https://www.youtube.com/@IndianSuperLeague" &&
  video.publishedOn === MATCH_DATE && video.metadataVerification === "official-youtube-watch-page" &&
  video.playbackVerified === false && instant(video.checkedAt) && whole(video.durationSeconds) && video.durationSeconds > 0 && video.durationSeconds <= 86400,
  "La identidad o el alcance documental del vídeo no están acreditados.");
 requireValue(Array.isArray(doc.notes) && doc.notes.length <= 20 && doc.notes.every(note => text(note, 2500)), "Notas de procedencia inválidas.");
 requireValue(Array.isArray(doc.references) && doc.references.length > 0 && doc.references.length <= registry.size,
  "No hay referencias temporales documentadas.");
 const seen = new Set();
 const references = doc.references.map(reference => {
  exactKeys(reference, ["eventId", "playerId", "matchMinute", "addedMinutes", "anchorSeconds", "evidence"], "La referencia temporal");
  const event = registry.get(reference.eventId);
  requireValue(event && !seen.has(reference.eventId) && reference.playerId === event.playerId && reference.matchMinute === event.minute &&
   reference.addedMinutes === event.addedMinutes, "La referencia no coincide con la acción, jugador y añadido documentados.");
  seen.add(reference.eventId);
  requireValue(whole(reference.anchorSeconds) && reference.anchorSeconds < video.durationSeconds, "La posición de narración queda fuera del vídeo.");
  exactKeys(reference.evidence, ["type", "checkedAt", "note"], "La evidencia de narración");
  requireValue(reference.evidence.type === "youtube-transcript" && instant(reference.evidence.checkedAt) && text(reference.evidence.note, 2500),
   "Falta la evidencia de la transcripción; no se infieren tiempos de vídeo.");
  const minuteLabel = event.minute + (event.addedMinutes > 0 ? "+" + event.addedMinutes : "") + "′";
  return {
   eventId: event.id, playerId: event.playerId, playerName: event.playerName || event.playerId,
   matchMinute: event.minute, addedMinutes: event.addedMinutes, minuteLabel,
   anchorSeconds: reference.anchorSeconds, clockLabel: clock(reference.anchorSeconds),
   href: video.url + "&t=" + reference.anchorSeconds + "s",
   evidence: { type: "youtube-transcript", checkedAt: reference.evidence.checkedAt, note: reference.evidence.note.trim() }
  };
 });
 return {
  status: "transcript-references-only", matchId: MATCH_ID,
  video: { ...video, title: video.title.trim(), durationLabel: clock(video.durationSeconds) },
  references, notes: doc.notes.map(note => note.trim())
 };
}

/** Adds documentary references and optional bounded review controls. An interval
 * selects a provisional viewing window; it does not certify a complete action.
 * A later mount owns the host, even if an older fetch or module import resolves.
 */
export async function mountStudyVideoReferences({host, reviewRoot, model, fetcher = globalThis.fetch,
 manifestUrl = "./data/media/goa-kerala-video-references.json"} = {}) {
 requireValue(host?.ownerDocument && reviewRoot?.ownerDocument === host.ownerDocument, "Falta el espacio de referencias de vídeo.");
 const previous = mounted.get(host);
 if (previous) { previous.destroyed = true; previous.links.forEach(link => link.remove()); previous.buttons.forEach(button => button.remove()); previous.player?.destroy(); }
 const state = {destroyed: false, links: [], buttons: [], player: null}; mounted.set(host, state);
 const current = () => !state.destroyed && mounted.get(host) === state && host.isConnected && reviewRoot.isConnected;
 const d = host.ownerDocument;
 const make = (tag, value, className) => {
  const element = d.createElement(tag); if (value !== undefined) element.textContent = value;
  if (className) element.className = className; return element;
 };
 const link = (href, label, className) => {
  const anchor = make("a", label, className); anchor.href = href; anchor.target = "_blank"; anchor.rel = "noopener noreferrer"; return anchor;
 };
 const destroy = () => {
  state.destroyed = true; state.links.forEach(anchor => anchor.remove()); state.buttons.forEach(button => button.remove()); state.player?.destroy();
  if (mounted.get(host) === state) { mounted.delete(host); host.replaceChildren(); delete host.dataset.status; }
 };
 host.dataset.status = "loading";
 const loading = make("p", "Consultando referencias de vídeo…", "study-video-status"); loading.setAttribute("role", "status");
 host.replaceChildren(loading);
 try {
  const response = await fetcher(manifestUrl, {cache: "no-store"});
  if (!current()) return {status: "superseded", referenceCount: 0, destroy};
  if (!response.ok) throw Error("No se pudo consultar la fuente de vídeo.");
  const raw = await response.json();
  if (!current()) return {status: "superseded", referenceCount: 0, destroy};
  const result = buildStudyVideoReferences(raw, model), byEvent = new Map(result.references.map(reference => [reference.eventId, reference]));
  // Safari en Mac: el usuario confirmó que YouTube original funciona, pero el iframe se detiene.
  const ua = d.defaultView?.navigator?.userAgent || "";
  const safari = /Safari\//.test(ua) && !/Chrome\/|CriOS\/|Chromium\/|Edg\/|FxiOS\/|OPR\//.test(ua);
  let windowSeconds = null;
  try {
   if(safari)throw Error("Safari usa la reproducción oficial directa.");
   const module = await import("./match-study-review-player.js?v=20261211-video-retry");
   if (!current()) return {status: "superseded", referenceCount: 0, destroy};
   state.player = module.createStudyReviewPlayer({document: d, video: result.video, references: result.references});
   windowSeconds = module.REVIEW_WINDOW_SECONDS;
  } catch (_) { /* Original references remain usable if the optional player fails. */ }
  if (!current()) { state.player?.destroy(); return {status: "superseded", referenceCount: 0, destroy}; }
  for (const control of reviewRoot.querySelectorAll("button[data-review-event]")) {
   const reference = byEvent.get(control.dataset.reviewEvent); if (!reference) continue;
   if (safari) {
    const direct = link(reference.href, "Ver vídeo · fuente oficial", "study-review-open");
    direct.dataset.reviewWindow = reference.eventId;
    direct.setAttribute("aria-label", "Ver vídeo oficial desde " + reference.clockLabel + " · " + reference.playerName + " " + reference.minuteLabel + ". La grabación no termina automáticamente a los 27 segundos.");
    control.before(direct); state.links.push(direct);
   } else if (state.player) {
    const button = make("button", "Ver vídeo · " + windowSeconds + " s", "study-review-open");
    button.type = "button"; button.dataset.reviewWindow = reference.eventId;
    button.setAttribute("aria-label", "Ver vídeo · " + reference.playerName + " " + reference.minuteLabel + " · revisión de " + windowSeconds + " segundos");
    button.addEventListener("click", () => { void state.player.open(reference.eventId, {fromClick: true}); });
    control.before(button); state.buttons.push(button);
   }
   const anchor = link(reference.href, "Ver en YouTube · " + reference.clockLabel, "study-video-link");
   anchor.dataset.videoEvent = reference.eventId;
   anchor.setAttribute("aria-label", "Ver en YouTube · " + reference.clockLabel + " · " + reference.playerName + " " + reference.minuteLabel + " · referencia de narración");
   control.before(anchor); state.links.push(anchor);
  }
  const summary = make("p", result.references.length + (result.references.length === 1 ? " acción" : " acciones") + " con enlace temporal de narración.", "study-video-status"); summary.setAttribute("role", "status");
  host.replaceChildren(make("h3", "Visionado de acciones"), summary,
   make("p", safari ? "Safari para Mac: «Ver vídeo · fuente oficial» abre directamente la grabación de la ISL en el momento documentado, sin interrupciones del visor integrado. Es una referencia temporal, no un clip de 27 segundos verificado." : state.player ? "«Ver vídeo» abre una ventana de revisión de 27 segundos dentro de la plataforma. Los tiempos proceden de la narración; falta comprobar que cada ventana contiene la acción completa. «Ver en YouTube» abre la fuente original sin parada al final." : "Referencias de la narración de YouTube; imágenes pendientes de revisión. El visor no está disponible ahora. Los enlaces a YouTube mantienen el acceso a la fuente original, sin parada al final.", "study-video-note"),
   link(result.video.url, "Abrir partido completo · " + result.video.durationLabel, "study-video-source"));
  host.dataset.status = result.status;
  const requested = new URL(d.defaultView.location.href).searchParams.get("review");
  if (state.player && requested && byEvent.has(requested)) void state.player.open(requested, {fromClick: false});
  return {status: result.status, referenceCount: result.references.length, linkCount: state.links.length, destroy};
 } catch (_) {
  if (!current()) return {status: "superseded", referenceCount: 0, destroy};
  state.links.forEach(anchor => anchor.remove()); state.links = []; state.buttons.forEach(button => button.remove()); state.buttons = []; state.player?.destroy();
  host.dataset.status = "unavailable";
  const status = make("p", "Referencias de vídeo no disponibles. Los registros estadísticos siguen accesibles.", "study-video-status"); status.setAttribute("role", "status");
  host.replaceChildren(status);
  return {status: "unavailable", referenceCount: 0, destroy};
 }
}
