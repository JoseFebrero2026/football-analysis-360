// Playback controller adapted from the verified study player in PR109.
// Documentary review windows never enter the verified-clip engine.
export const REVIEW_WINDOW_SECONDS = 27;

let youtubePromise = null, playerSequence = 0;
function youtubeAPI(w, d) {
 if (w.YT && typeof w.YT.Player === "function") return Promise.resolve(w.YT);
 if (youtubePromise) return youtubePromise;
 youtubePromise = new Promise((resolve, reject) => {
  let done = false;
  const previous = w.onYouTubeIframeAPIReady;
  const finish = error => {
   if (done || !error && !(w.YT && typeof w.YT.Player === "function")) return;
   done = true; w.clearTimeout(timeout); w.clearInterval(poll);
   if (error) { youtubePromise = null; reject(error); } else resolve(w.YT);
  };
  w.onYouTubeIframeAPIReady = function() {
   try { if (typeof previous === "function") previous.apply(w, arguments); }
   finally { finish(); }
  };
  const timeout = w.setTimeout(() => finish(Error("YouTube no ha respondido. Vuelve a abrir la revisión.")), 20000);
  const poll = w.setInterval(() => finish(), 100);
  let script = d.querySelector('script[src="https://www.youtube.com/iframe_api"]');
  if (!script) {
   script = d.createElement("script"); script.src = "https://www.youtube.com/iframe_api"; script.async = true;
   script.addEventListener("error", () => { script.remove(); finish(Error("No se pudo cargar el reproductor de YouTube.")); }, {once:true});
   d.head.append(script);
  }
 });
 return youtubePromise;
}
const durationLabel = n => n.toLocaleString("es-ES", {maximumFractionDigits:3}) + " s";
const PLAYER_READY_TIMEOUT_MS = 20000, PLAYBACK_TIMEOUT_MS = 15000;

/** Accepts the already validated output of buildStudyVideoReferences.
 * The end is a mechanical review-window limit, never an observed action end.
 * Opening or advancing the player does not change documentary verification.
 */
export function createStudyReviewPlayer({document: d = globalThis.document, video, references} = {}) {
 if (!d?.body || !d.defaultView) throw Error("Falta el documento del visor.");
 const w = d.defaultView;
 if (!video || !/^[A-Za-z0-9_-]{11}$/.test(video.id) ||
  video.url !== "https://www.youtube.com/watch?v=" + video.id || video.playbackVerified !== false ||
  !Number.isSafeInteger(video.durationSeconds) || video.durationSeconds <= 0 || video.durationSeconds > 86400 ||
  !Array.isArray(references) || !references.length) throw Error("Falta la fuente documental de revisión.");
 const source = {id: video.id, url: video.url, durationSeconds: video.durationSeconds};
 const windows = new Map();
 for (const reference of references) {
  if (!reference || typeof reference.eventId !== "string" || !reference.eventId || windows.has(reference.eventId) ||
   !Number.isSafeInteger(reference.anchorSeconds) || reference.anchorSeconds < 0 || reference.anchorSeconds >= video.durationSeconds ||
   typeof reference.playerName !== "string" || !reference.playerName.trim() ||
   typeof reference.minuteLabel !== "string" || !/^\d+(?:\+\d+)?′$/.test(reference.minuteLabel) ||
   reference.evidence?.type !== "youtube-transcript" ||
   ["startSeconds", "endSeconds", "verification", "actionComplete"].some(key => key in reference))
   throw Error("La ventana necesita una referencia de narración válida.");
  const endSeconds = Math.min(reference.anchorSeconds + REVIEW_WINDOW_SECONDS, video.durationSeconds);
  windows.set(reference.eventId, {eventId: reference.eventId, playerName: reference.playerName,
   minuteLabel: reference.minuteLabel, startSeconds: reference.anchorSeconds, endSeconds,
   durationSeconds: endSeconds - reference.anchorSeconds});
 }
 const make = (tag, text, cls) => { const e = d.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
 let destroyed = false, generation = 0, player = null, playerReady = false;
 let selected = null, atEnd = false, timer = null, lastFocus = null, autoplayCancelled = false, terminalFailure = false;
 let readyTimeout = null, playbackTimeout = null, progressSample = null, progressSteps = 0;
 let windowLocated = false, windowWasLocated = false;
 const dialog = make("dialog", undefined, "study-review-dialog");
 const heading = make("h2", "Revisión del vídeo"); heading.id = "studyReviewTitle-" + (++playerSequence);
 dialog.setAttribute("aria-labelledby", heading.id);
 const closeButton = make("button", "Cerrar vídeo", "study-review-close"); closeButton.type = "button";
 closeButton.style.minHeight = "44px";
 const top = make("div", undefined, "study-review-heading"); top.append(heading, closeButton);
 const caption = make("p", undefined, "study-review-caption");
 const playerHost = make("div", undefined, "study-review-player");
 const playbackStatus = make("p", "", "study-review-playback-status");
 playbackStatus.setAttribute("role", "status"); playbackStatus.setAttribute("aria-live", "polite");
 const actions = make("div", undefined, "study-review-actions");
 const replay = make("button", "Repetir revisión", "study-review-replay"); replay.type = "button"; replay.disabled = true; replay.style.minHeight = "44px";
 const share = make("a", "Enlace a esta revisión", "study-review-share");
 const original = make("a", "Abrir en YouTube", "study-review-original"); original.target = "_blank"; original.rel = "noopener noreferrer";
 actions.append(replay, share, original);
 const originalNote = make("p", "Abrir en YouTube lleva a la grabación desde esta referencia y no limita su duración.", "study-review-original-note");
 dialog.append(top, caption, playerHost, playbackStatus, actions, originalNote);
 d.body.append(dialog);
 const stopTimer = () => { if (timer !== null) w.clearInterval(timer); timer = null; };
 const stopReadyTimeout = () => { if (readyTimeout !== null) w.clearTimeout(readyTimeout); readyTimeout = null; };
 const stopPlaybackTimeout = () => { if (playbackTimeout !== null) w.clearTimeout(playbackTimeout); playbackTimeout = null; };
 const resetProgress = () => { progressSample = null; progressSteps = 0; };
 const stopMonitoring = () => { stopTimer(); stopReadyTimeout(); stopPlaybackTimeout(); resetProgress(); };
 const pause = () => { try { player?.pauseVideo?.(); } catch (_) {} };
 function configureFrame(target) {
  try {
   const frame = target?.getIframe?.();
   if (!frame) return;
   frame.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
   frame.setAttribute("allow", "autoplay; encrypted-media; picture-in-picture");
   frame.title = "Revisión de " + selected.playerName + " · " + selected.minuteLabel;
  } catch (_) {}
 }
 function clearPlayer() {
  stopMonitoring(); playerReady = false; windowLocated = false; windowWasLocated = false; pause();
  try { player?.destroy?.(); } catch (_) {}
  player = null; playerHost.replaceChildren();
 }
 function recoverPlayback(message) {
  generation++; clearPlayer();
  replay.disabled = false; replay.textContent = "Reintentar revisión";
  playbackStatus.textContent = message + " Puedes reintentar o abrir el vídeo en YouTube.";
 }
 function startReadyTimeout(token) {
  stopReadyTimeout();
  const timeout = w.setTimeout(() => {
   if (token !== generation || readyTimeout !== timeout) return;
   readyTimeout = null;
   if (!destroyed && dialog.open && !d.hidden && !playerReady)
    recoverPlayback("El reproductor no ha terminado de cargar.");
  }, PLAYER_READY_TIMEOUT_MS);
  readyTimeout = timeout;
 }
 function watchPlayback(reset = false) {
  if (playbackTimeout !== null && !reset) return;
  stopPlaybackTimeout(); const token = generation;
  const timeout = w.setTimeout(() => {
   if (token !== generation || playbackTimeout !== timeout) return;
   playbackTimeout = null;
   if (!destroyed && dialog.open && !d.hidden && !atEnd && playerReady) {
    // Slow loading is not a source error. Keep this iframe and its interval
    // guard alive so native playback or later clock progress can recover.
    resetProgress(); replay.disabled = false; replay.textContent = "Reintentar revisión";
    playbackStatus.textContent = "YouTube está tardando en cargar el vídeo. Puedes esperar, pulsar reproducir dentro del vídeo o reintentar la revisión.";
   }
  }, PLAYBACK_TIMEOUT_MS);
  playbackTimeout = timeout;
 }
 function recordingDurationReady() {
  let actual;
  try { actual = Number(player.getDuration()); } catch (_) { return false; }
  // Metadata and the clock can be provisional during startup or a media
  // transition. Their incompatibility is not a terminal YouTube error and
  // cannot identify an advertisement. Wait for the documented recording.
  return Number.isFinite(actual) && actual > 0 && selected.endSeconds <= actual + .05 &&
   Math.abs(actual - source.durationSeconds) <= 1;
 }
 function finishWindow(message) {
  if (!selected || atEnd) return;
  atEnd = true; stopMonitoring(); pause();
  playbackStatus.textContent = message || "Ventana de revisión finalizada. Puedes repetirla.";
 }
 function checkRange() {
  if (destroyed || !dialog.open || d.hidden || !playerReady || !selected) return;
  try {
   const t = Number(player.getCurrentTime()), playing = player.getPlayerState() === 1;
   if (!Number.isFinite(t) || !playing) return;
   if (!recordingDurationReady()) {
    if (windowLocated) playbackStatus.textContent = "Esperando a que continúe la grabación en la marca seleccionada…";
    windowLocated = false; resetProgress(); return;
   }
   if (!windowLocated) {
    // A temporary transition must not erase the upper bound of a recording
    // interval that was already located during this same playback request.
    if (windowWasLocated && t >= selected.endSeconds - .015) { finishWindow(); return; }
    // PLAYING at zero (or at another provisional position) must not trip the
    // lower bound before the selected recording interval has been located.
    if (t < selected.startSeconds - 2.1 || t >= selected.endSeconds) { resetProgress(); return; }
    windowLocated = true; windowWasLocated = true;
   }
   if (atEnd || t >= selected.endSeconds - .015) { finishWindow(); if (atEnd) pause(); return; }
   // Allow the small documented keyframe pre-roll; a user seeking further
   // outside the selected interval must restart through the bounded control.
   if (t < selected.startSeconds - 2.1) { finishWindow("Fuera de la ventana de revisión. Pulsa «Repetir revisión»."); return; }
   const now = w.performance.now();
   if (!progressSample) progressSample = {time:t, at:now};
   else {
    const delta = t - progressSample.time, elapsed = (now - progressSample.at) / 1000;
    const rate = Number(player.getPlaybackRate?.()) || 1;
    const maxAdvance = Math.max(.5, elapsed * rate * 1.5 + .25);
    // A seek or the PLAYING event alone is not evidence of advancing playback.
    if (delta > .01 && delta <= maxAdvance) {
     watchPlayback(true);
     if (progressSteps < 2 && ++progressSteps === 2) {
      replay.textContent = "Repetir revisión";
      playbackStatus.textContent = "Reproduciendo la ventana de revisión · " + durationLabel(selected.durationSeconds) + ".";
     }
    } else if (delta < -.01 || delta > maxAdvance) {
     progressSteps = 0;
     playbackStatus.textContent = "Esperando avance del vídeo…";
    }
    // Keep elapsed time across unchanged samples; some players report their
    // clock less frequently than the interval guard polls it.
    if (Math.abs(delta) > .01) progressSample = {time:t, at:now};
   }
  } catch (_) {}
 }
 function startTimer() { stopTimer(); timer = w.setInterval(checkRange, 160); }
 function playSelected() {
  if (!playerReady || !player || !selected || destroyed || !dialog.open || d.hidden) return false;
  atEnd = false; windowLocated = false; windowWasLocated = false; resetProgress();
  replay.textContent = "Repetir revisión"; playbackStatus.textContent = "Iniciando la revisión…";
  try {
   watchPlayback(true);
   player.loadVideoById({videoId:source.id, startSeconds:selected.startSeconds, endSeconds:selected.endSeconds});
   startTimer(); return true;
  } catch (_) {
   recoverPlayback("No se pudo iniciar el intervalo.");
   return false;
  }
 }
 function close() {
  generation++; clearPlayer(); selected = null; terminalFailure = false; replay.disabled = true;
  if (dialog.open) dialog.close();
  try { lastFocus?.focus?.(); } catch (_) {}
 }
 async function open(eventId, {fromClick = false} = {}) {
  if (destroyed) return false;
  const next = windows.get(eventId);
  if (!next) return false;
  generation++; const token = generation; clearPlayer(); selected = next; atEnd = false; autoplayCancelled = false; terminalFailure = false;
  replay.disabled = true; replay.textContent = "Repetir revisión";
  if (!dialog.open) lastFocus = d.activeElement;
  heading.textContent = next.playerName + " · " + next.minuteLabel + " · revisión de " + durationLabel(next.durationSeconds);
  caption.textContent = "Ventana provisional desde una referencia de la narración. Imágenes pendientes de revisión; el límite temporal no identifica el final de la acción.";
  playbackStatus.textContent = "Preparando la revisión del vídeo…";
  const url = new URL(w.location.href); url.searchParams.set("review", eventId); url.hash = "studyReviewHeading";
  share.href = url.href;
  original.href = source.url + "&t=" + next.startSeconds + "s";
  if (fromClick) w.history.replaceState(w.history.state, "", share.href);
  if (!dialog.open) { dialog.showModal(); closeButton.focus({preventScroll: true}); }
  const mount = make("div"); mount.id = "study-review-player-" + (++playerSequence); playerHost.append(mount);
  try {
   const YT = await youtubeAPI(w, d);
   if (destroyed || token !== generation || !dialog.open) return false;
   if (!d.hidden) startReadyTimeout(token);
   player = new YT.Player(mount, {
    host:"https://www.youtube-nocookie.com", width:"100%", height:"100%", videoId:source.id,
    playerVars:{enablejsapi:1, playsinline:1, controls:1, rel:0, origin:w.location.origin},
    events:{
     onReady(event) {
      if (destroyed || token !== generation || !dialog.open) { try { event.target.destroy(); } catch (_) {} return; }
      stopReadyTimeout(); player = event.target; configureFrame(player); playerReady = true; replay.disabled = false;
      if (fromClick && !autoplayCancelled && !d.hidden) playSelected();
      else {
       player.cueVideoById({videoId:source.id, startSeconds:selected.startSeconds, endSeconds:selected.endSeconds});
       if (!d.hidden) {
        playbackStatus.textContent = "Pulsa reproducir para revisar el vídeo · " + durationLabel(selected.durationSeconds) + ".";
        startTimer();
       }
      }
     },
     onStateChange(event) {
      if (destroyed || token !== generation || !dialog.open || !playerReady) return;
      if (d.hidden) {
       autoplayCancelled = true; stopMonitoring();
       if (event.data === 1 || event.data === 3) pause();
       return;
      }
      if (event.data === 1) {
       if (atEnd) { pause(); playbackStatus.textContent = "Ventana finalizada. Pulsa «Repetir revisión»."; return; }
       resetProgress(); watchPlayback(); startTimer(); checkRange();
      } else if (event.data === 3 && !atEnd) {
       resetProgress(); watchPlayback(); startTimer();
       playbackStatus.textContent = "Cargando la revisión del vídeo…";
      } else if (event.data === 2 && !atEnd) {
       stopTimer(); stopPlaybackTimeout(); resetProgress();
       playbackStatus.textContent = "Vídeo pausado. Pulsa reproducir para continuar la revisión.";
      } else if (event.data === 0 && selected && !atEnd) {
       let t = NaN; try { t = Number(player.getCurrentTime()); } catch (_) {}
       if (windowWasLocated && recordingDurationReady() && Number.isFinite(t) && t >= selected.endSeconds - .1) finishWindow();
       else {
        // ENDED can precede the requested content. It must not latch atEnd
        // and make the next native Play immediately pause the recording.
        const interrupted = windowLocated;
        windowLocated = false; resetProgress();
        if (interrupted) {
         stopTimer(); stopPlaybackTimeout(); replay.disabled = false; replay.textContent = "Reintentar revisión";
         playbackStatus.textContent = "La revisión se detuvo antes de completar el intervalo. Puedes pulsar reproducir o reintentar la revisión.";
        } else playbackStatus.textContent = "Esperando el inicio de la grabación en la marca seleccionada…";
       }
      }
     },
     onAutoplayBlocked() {
      if (destroyed || token !== generation || !dialog.open) return;
      stopTimer(); stopPlaybackTimeout(); resetProgress();
      playbackStatus.textContent = "Pulsa reproducir dentro del vídeo para iniciar la revisión.";
     },
     onError(event) {
      if (destroyed || token !== generation || !dialog.open) return;
      if (event.data === 5) {
       player = event.target || player;
       recoverPlayback("YouTube no puede reproducir este vídeo en el navegador.");
       return;
      }
      terminalFailure = true;
      generation++; player = event.target || player; clearPlayer(); replay.disabled = true;
      const message = {
       2:"YouTube no reconoce la grabación.",
       100:"La grabación no está disponible o es privada.",
       101:"El propietario no permite insertar este vídeo.", 150:"El propietario no permite insertar este vídeo.",
       153:"YouTube no ha recibido la identificación de esta página (error 153)."
      }[event.data] || "No se pudo reproducir el vídeo.";
      playbackStatus.textContent = message + " Puedes abrir la misma referencia en YouTube.";
     }
    }
   });
   configureFrame(player);
   return true;
  } catch (error) {
   if (!destroyed && token === generation && dialog.open && !d.hidden) recoverPlayback(String(error.message || error));
   return false;
  }
 }
 const onHidden = () => {
  if (!d.hidden || !dialog.open) return;
  autoplayCancelled = true; stopMonitoring(); pause();
  if (terminalFailure) return;
  replay.disabled = false;
  replay.textContent = playerReady ? "Repetir revisión" : "Reintentar revisión";
  playbackStatus.textContent = "Vídeo pausado al ocultar la página. Pulsa «" + replay.textContent + "» para retomarlo.";
 };
 const onPageHide = () => { autoplayCancelled = true; stopMonitoring(); pause(); };
 closeButton.addEventListener("click", close);
 dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
 dialog.addEventListener("close", () => {
  if (!dialog.open && selected) { generation++; clearPlayer(); selected = null; terminalFailure = false; try { lastFocus?.focus?.(); } catch (_) {} }
 });
 replay.addEventListener("click", () => {
  if (!selected || destroyed || d.hidden || terminalFailure) return;
  if (!playerReady || !player) open(selected.eventId, {fromClick:true});
  else playSelected();
 });
 d.addEventListener("visibilitychange", onHidden); w.addEventListener("pagehide", onPageHide);
 return {open, destroy() {
  if (destroyed) return; close(); destroyed = true;
  d.removeEventListener("visibilitychange", onHidden); w.removeEventListener("pagehide", onPageHide);
  dialog.remove();
 }};
}
