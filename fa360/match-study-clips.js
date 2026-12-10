import {validateReviewClips, reviewClipLink} from "./verified-clip-engine.js";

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
  const timeout = w.setTimeout(() => finish(Error("YouTube no ha respondido. Vuelve a abrir la acción.")), 20000);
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

/** Adds verified playback controls next to the study's documentary event buttons.
 * A missing or rejected manifest affects video only. Nothing here changes the
 * statistics, the source events or the match-to-video timing evidence.
 */
export function mountStudyClips({root = document, events, manifestUrl = "./data/media/goa-kerala-review-clips.json"} = {}) {
 const d = root.nodeType === 9 ? root : root.ownerDocument, w = d.defaultView;
 const make = (tag, text, cls) => { const e = d.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
 const review = root.querySelector("#studyReviewCards");
 if (!review) throw Error("Falta el apartado de preguntas para el visionado.");
 const status = make("p", "Consultando clips verificados…", "study-clip-status");
 status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
 review.before(status);
 let manifest = null, destroyed = false, generation = 0, player = null, playerReady = false;
 let selected = null, awaitingPlayback = false, atEnd = false, timer = null, lastFocus = null, autoplayCancelled = false;
 let readyTimeout = null, playbackTimeout = null, progressSample = null, progressSteps = 0;
 const controls = [];
 const dialog = make("dialog", undefined, "study-clip-dialog");
 dialog.setAttribute("aria-labelledby", "studyClipTitle");
 const heading = make("h2", "Vídeo de la acción"); heading.id = "studyClipTitle";
 const closeButton = make("button", "Cerrar vídeo", "study-clip-close"); closeButton.type = "button";
 closeButton.style.minHeight = "44px";
 const top = make("div", undefined, "study-clip-heading"); top.append(heading, closeButton);
 const caption = make("p", undefined, "study-clip-caption");
 const playerHost = make("div", undefined, "study-clip-player");
 const playbackStatus = make("p", "", "study-clip-playback-status");
 playbackStatus.setAttribute("role", "status"); playbackStatus.setAttribute("aria-live", "polite");
 const actions = make("div", undefined, "study-clip-actions");
 const replay = make("button", "Repetir acción", "study-clip-replay"); replay.type = "button"; replay.disabled = true; replay.style.minHeight = "44px";
 const share = make("a", "Enlace a esta acción", "study-clip-share");
 const original = make("a", "Abrir grabación original", "study-clip-original"); original.target = "_blank"; original.rel = "noopener noreferrer";
 actions.append(replay, share, original);
 const originalNote = make("p", "El enlace a la grabación original abre YouTube completo; su reproducción no queda limitada a este clip.", "study-clip-original-note");
 dialog.append(top, caption, playerHost, playbackStatus, actions, originalNote);
 d.body.append(dialog);
 const stopTimer = () => { if (timer !== null) w.clearInterval(timer); timer = null; };
 const stopReadyTimeout = () => { if (readyTimeout !== null) w.clearTimeout(readyTimeout); readyTimeout = null; };
 const stopPlaybackTimeout = () => { if (playbackTimeout !== null) w.clearTimeout(playbackTimeout); playbackTimeout = null; };
 const resetProgress = () => { progressSample = null; progressSteps = 0; };
 const stopMonitoring = () => { stopTimer(); stopReadyTimeout(); stopPlaybackTimeout(); resetProgress(); };
 const pause = () => { try { player?.pauseVideo?.(); } catch (_) {} };
 function clearPlayer() {
  stopMonitoring(); playerReady = false; awaitingPlayback = false; pause();
  try { player?.destroy?.(); } catch (_) {}
  player = null; playerHost.replaceChildren();
 }
 function recoverPlayback(message) {
  generation++; clearPlayer();
  replay.disabled = false; replay.textContent = "Reintentar acción";
  playbackStatus.textContent = message + " Puedes reintentar o abrir la grabación original.";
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
   if (!destroyed && dialog.open && !d.hidden && !atEnd)
    recoverPlayback("El vídeo no ha comenzado a reproducirse o su reproducción se ha interrumpido.");
  }, PLAYBACK_TIMEOUT_MS);
  playbackTimeout = timeout;
 }
 function checkDuration() {
  let actual;
  try { actual = Number(player.getDuration()); } catch (_) { return true; }
  // onReady can arrive before metadata: repeat this check during playback.
  if (!Number.isFinite(actual) || actual <= 0 || selected.endSeconds <= actual + .05) return true;
  playerReady = false; awaitingPlayback = false; stopMonitoring(); pause(); replay.disabled = true;
  playbackStatus.textContent = "La duración de la grabación no permite reproducir estas marcas.";
  return false;
 }
 function finishClip(message) {
  if (!selected || atEnd) return;
  atEnd = true; awaitingPlayback = false; stopMonitoring(); pause();
  playbackStatus.textContent = message || "Acción finalizada. Puedes repetirla.";
 }
 function checkRange() {
  if (destroyed || !dialog.open || d.hidden || !playerReady || !selected) return;
  try {
   if (!checkDuration()) return;
   const t = Number(player.getCurrentTime()), playing = player.getPlayerState() === 1;
   if (!Number.isFinite(t) || !playing) return;
   if (atEnd || t >= selected.endSeconds - .015) { finishClip(); if (atEnd) pause(); return; }
   // Allow the small documented keyframe pre-roll; a user seeking further
   // outside the selected interval must restart through the bounded control.
   if (t < selected.startSeconds - 2.1) { finishClip("Fuera del intervalo de la acción. Pulsa «Repetir acción»."); return; }
   const now = w.performance.now();
   if (!progressSample) progressSample = {time:t, at:now};
   else {
    const delta = t - progressSample.time, elapsed = (now - progressSample.at) / 1000;
    const rate = Number(player.getPlaybackRate?.()) || 1;
    const maxAdvance = Math.max(.5, elapsed * rate * 1.5 + .25);
    // A seek or the PLAYING event alone is not evidence of advancing playback.
    if (delta > .01 && delta <= maxAdvance) {
     watchPlayback(true);
     if (progressSteps < 2 && ++progressSteps === 2)
      playbackStatus.textContent = "Reproduciendo la acción · " + durationLabel(selected.durationSeconds) + ".";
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
  atEnd = false; awaitingPlayback = true; resetProgress();
  replay.textContent = "Repetir acción"; playbackStatus.textContent = "Iniciando la acción…";
  try {
   watchPlayback(true);
   player.loadVideoById({videoId:manifest.video.id, startSeconds:selected.startSeconds, endSeconds:selected.endSeconds});
   startTimer(); return true;
  } catch (_) {
   recoverPlayback("No se pudo iniciar el intervalo.");
   return false;
  }
 }
 function close() {
  generation++; clearPlayer(); selected = null; replay.disabled = true;
  if (dialog.open) dialog.close();
  try { lastFocus?.focus?.(); } catch (_) {}
 }
 async function open(id, {fromClick = false, autoplay = fromClick} = {}) {
  if (!manifest || destroyed) return false;
  const clip = manifest.clips.find(c => c.id === id);
  if (!clip) return false;
  generation++; const token = generation; clearPlayer(); selected = clip; atEnd = false; autoplayCancelled = false;
  replay.disabled = true; replay.textContent = "Repetir acción";
  if (!dialog.open) lastFocus = d.activeElement;
  heading.textContent = "Acción " + clip.matchMinute + "′ · " + durationLabel(clip.durationSeconds);
  caption.textContent = manifest.video.channel + " · FC Goa–Kerala · 29/11/2026 · reloj observado " + clip.verification.gameClock + ".";
  playbackStatus.textContent = "Preparando el vídeo de la acción…";
  share.href = reviewClipLink(clip.id, w.location.href);
  original.href = manifest.video.url + "&t=" + Math.floor(clip.startSeconds) + "s";
  if (fromClick) w.history.replaceState(w.history.state, "", share.href);
  if (!dialog.open) dialog.showModal();
  const mount = make("div"); mount.id = "study-clip-player-" + (++playerSequence); playerHost.append(mount);
  try {
   const YT = await youtubeAPI(w, d);
   if (destroyed || token !== generation || !dialog.open) return false;
   if (!d.hidden) startReadyTimeout(token);
   player = new YT.Player(mount, {
    host:"https://www.youtube-nocookie.com", width:"100%", height:"100%", videoId:manifest.video.id,
    playerVars:{playsinline:1, controls:1, rel:0, origin:w.location.origin},
    events:{
     onReady(event) {
      if (destroyed || token !== generation || !dialog.open) { try { event.target.destroy(); } catch (_) {} return; }
      stopReadyTimeout(); player = event.target; playerReady = true; replay.disabled = false;
      if (!checkDuration()) return;
      if (autoplay && !autoplayCancelled && !d.hidden) playSelected();
      else {
       player.cueVideoById({videoId:manifest.video.id, startSeconds:selected.startSeconds, endSeconds:selected.endSeconds});
       if (!d.hidden) {
        playbackStatus.textContent = "Pulsa reproducir para ver la acción · " + durationLabel(selected.durationSeconds) + ".";
        startTimer();
       }
      }
     },
     onStateChange(event) {
      if (destroyed || token !== generation || !dialog.open || !playerReady) return;
      if (d.hidden) {
       autoplayCancelled = true; awaitingPlayback = false; stopMonitoring();
       if (event.data === 1 || event.data === 3) pause();
       return;
      }
      if (event.data === 1) {
       awaitingPlayback = false;
       if (atEnd) { pause(); playbackStatus.textContent = "Acción finalizada. Pulsa «Repetir acción»."; return; }
       resetProgress(); watchPlayback(); startTimer(); checkRange();
      } else if (event.data === 3 && !atEnd) {
       resetProgress(); watchPlayback(); startTimer();
       playbackStatus.textContent = "Cargando el vídeo de la acción…";
      } else if (event.data === 2 && !atEnd) {
       awaitingPlayback = false; stopTimer(); stopPlaybackTimeout(); resetProgress();
       playbackStatus.textContent = "Vídeo pausado. Pulsa reproducir para continuar la acción.";
      } else if (event.data === 0 && selected && !awaitingPlayback) finishClip();
     },
     onAutoplayBlocked() {
      if (destroyed || token !== generation || !dialog.open) return;
      awaitingPlayback = false; stopTimer(); stopPlaybackTimeout(); resetProgress();
      playbackStatus.textContent = "Pulsa reproducir dentro del vídeo para iniciar esta acción.";
     },
     onError(event) {
      if (destroyed || token !== generation || !dialog.open) return;
      generation++; stopMonitoring(); playerReady = false; awaitingPlayback = false; pause(); replay.disabled = true;
      const message = {
       2:"YouTube no reconoce la grabación.", 5:"YouTube no puede reproducir este vídeo en el navegador.",
       100:"La grabación no está disponible o es privada.",
       101:"El propietario no permite insertar este vídeo.", 150:"El propietario no permite insertar este vídeo.",
       153:"YouTube no ha recibido la identificación de esta página (error 153)."
      }[event.data] || "No se pudo reproducir el vídeo.";
      playbackStatus.textContent = message + " El acceso a la grabación original permanece disponible.";
     }
    }
   });
   return true;
  } catch (error) {
   if (!destroyed && token === generation && dialog.open && !d.hidden) recoverPlayback(String(error.message || error));
   return false;
  }
 }
 const onHidden = () => {
  if (!d.hidden || !dialog.open) return;
  autoplayCancelled = true; awaitingPlayback = false; stopMonitoring(); pause();
  replay.disabled = false;
  replay.textContent = playerReady ? "Repetir acción" : "Reintentar acción";
  playbackStatus.textContent = "Vídeo pausado al ocultar la página. Pulsa «" + replay.textContent + "» para retomarlo.";
 };
 const onPageHide = () => { autoplayCancelled = true; awaitingPlayback = false; stopMonitoring(); pause(); };
 closeButton.addEventListener("click", close);
 dialog.addEventListener("cancel", e => { e.preventDefault(); close(); });
 dialog.addEventListener("close", () => { if (selected) { generation++; clearPlayer(); selected = null; } });
 replay.addEventListener("click", () => {
  if (!selected || destroyed || d.hidden) return;
  if (!playerReady || !player) open(selected.id, {autoplay:true});
  else playSelected();
 });
 d.addEventListener("visibilitychange", onHidden); w.addEventListener("pagehide", onPageHide);
 const ready = (async() => {
  try {
   const response = await w.fetch(manifestUrl, {cache:"no-store"});
   if (!response.ok) throw Error("Archivo de clips no disponible.");
   const next = validateReviewClips(await response.json(), events);
   if (destroyed) return false;
   manifest = next;
   let count = 0;
   for (const anchor of root.querySelectorAll("button[data-review-event]")) {
    const clip = manifest.clips.find(c => c.eventId === anchor.dataset.reviewEvent);
    if (!clip) continue;
    const button = make("button", "Ver vídeo · " + clip.matchMinute + "′ · " + durationLabel(clip.durationSeconds), "study-clip-open");
    button.type = "button"; button.style.minHeight = "44px"; button.dataset.clipId = clip.id;
    button.addEventListener("click", () => open(clip.id, {fromClick:true}));
    anchor.after(button); controls.push(button); count++;
   }
   status.textContent = count + " acciones con vídeo verificado · intervalos de hasta 30 segundos.";
   const requested = new URL(w.location.href).searchParams.get("clip");
   if (requested) {
    if (manifest.clips.some(c => c.id === requested)) await open(requested, {fromClick:false, autoplay:false});
    else status.textContent += " El enlace solicita una acción que no está disponible.";
   }
   return true;
  } catch (_) {
   if (!destroyed) status.textContent = "Clips pendientes de verificación.";
   return false;
  }
 })();
 return {ready, open, close, destroy() {
  if (destroyed) return; close(); destroyed = true;
  d.removeEventListener("visibilitychange", onHidden); w.removeEventListener("pagehide", onPageHide);
  controls.forEach(e => e.remove()); dialog.remove(); status.remove();
 }};
}
