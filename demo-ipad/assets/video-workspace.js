/* FA360 video workspace: browser-local files and official YouTube IFrame API.
 * This component stores references and marks only. It never uploads video bytes.
 */
(function (root) {
  'use strict';
  var sequence = 0;
  var localFiles = new Map();
  var youtubePromise = null;
  var SAMPLE_BYTES = 64 * 1024;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function copy(value) { return JSON.parse(JSON.stringify(value)); }
  function roundTime(value) { return Math.round(Number(value) * 1000) / 1000; }
  function validDuration(value) { return Number.isFinite(value) && value > 0; }
  function youtubeAPI() {
    if (root.YT && typeof root.YT.Player === 'function') return Promise.resolve(root.YT);
    if (youtubePromise) return youtubePromise;
    youtubePromise = new Promise(function (resolve, reject) {
      var done = false, timer, poll;
      var previous = root.onYouTubeIframeAPIReady;
      function settle(error) {
        if (done) return;
        if (!error && !(root.YT && typeof root.YT.Player === 'function')) return;
        done = true;
        clearTimeout(timer); clearInterval(poll);
        if (error) { youtubePromise = null; reject(error); }
        else resolve(root.YT);
      }
      root.onYouTubeIframeAPIReady = function () {
        try { if (typeof previous === 'function') previous.apply(root, arguments); }
        finally { settle(); }
      };
      var script = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!script) {
        script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api'; script.async = true;
        script.addEventListener('error', function () {
          script.remove();
          settle(new Error('No se pudo cargar el reproductor de YouTube.'));
        }, { once: true });
        document.head.appendChild(script);
      }
      poll = setInterval(function () { settle(); }, 100);
      timer = setTimeout(function () { settle(new Error('YouTube no ha respondido. Puedes abrir el vídeo en su página.')); }, 15000);
    });
    return youtubePromise;
  }
  function readBuffer(blob) {
    if (typeof blob.arrayBuffer === 'function') return blob.arrayBuffer();
    return new Promise(function (resolve, reject) {
      var reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error('No se pudo leer el archivo seleccionado.')); };
      reader.readAsArrayBuffer(blob);
    });
  }
  async function fingerprint(file) {
    if (!(root.crypto && root.crypto.subtle)) throw new Error('El navegador no permite vincular el archivo en esta página. Ábrela mediante su dirección HTTPS.');
    // A partial identity, not a full-file integrity hash. Size and samples remain
    // stable when a video is copied between devices or its filename changes.
    var firstEnd = Math.min(file.size, SAMPLE_BYTES);
    var tailStart = Math.max(firstEnd, file.size - SAMPLE_BYTES);
    var parts = await Promise.all([readBuffer(file.slice(0, firstEnd)), readBuffer(file.slice(tailStart))]);
    var header = new TextEncoder().encode('FA360-local-samples-v1:' + file.size + ':');
    var bytes = new Uint8Array(header.length + parts[0].byteLength + parts[1].byteLength);
    bytes.set(header, 0); bytes.set(new Uint8Array(parts[0]), header.length);
    bytes.set(new Uint8Array(parts[1]), header.length + parts[0].byteLength);
    var digest = await root.crypto.subtle.digest('SHA-256', bytes);
    return 'local_' + Array.from(new Uint8Array(digest)).map(function (v) { return v.toString(16).padStart(2, '0'); }).join('');
  }

  function mount(container, options) {
    if (!container || !options || !options.model) throw new Error('El visor necesita un contenedor y el modelo de datos.');
    var M = options.model, uid = 'favw-' + (++sequence);
    var destroyed = false, generation = 0, selectionGeneration = 0;
    var source = null, inPoint = null, outPoint = null, markerDrafts = {};
    var localVideo = null, ytPlayer = null, objectURL = '', ready = false, busy = false;
    var knownDuration = 0, clipEnd = null, awaitingRangePlayback = false, playingActionId = '', loadingAction = null;
    var raf = 0, poll = 0, fileMode = 'new', expectedSource = null;
    var actions = Array.isArray(options.actions) ? options.actions.slice() : [];
    var probeCleanups = new Set();
    var exportJob = null, exportGeneration = 0, exportURL = '', exportResult = null;
    var exportProgress = 0, exportMessage = '', exportTone = 'info';
    var exportMode = 'clip', playlistUI = null, playlistRun = null, matchClockUI = null;
    var playlist = M.normalizeVideoPlaylist(options.playlist);
    var lastPlaylistSignature = '';
    var initial = options.workspace || {};
    var matchClock = initial.matchClock === undefined ? null : M.normalizeMatchClock(initial.matchClock);
    try { source = M.normalizeMediaSource(initial.source); } catch (_) { source = null; }
    inPoint = M.seconds(initial.inPoint); outPoint = M.seconds(initial.outPoint);
    if (initial.markerDrafts && typeof initial.markerDrafts === 'object') markerDrafts = copy(initial.markerDrafts);

    function fmt(value) { return M.formatTime(value) || '00:00'; }
    function q(selector) { return container.querySelector(selector); }
    function el(name) { return q('[data-vw-el="' + name + '"]'); }
    function button(action, label, cls, attrs) {
      return '<button type="button" class="favw-btn ' + (cls || '') + '" data-vw="' + action + '" ' + (attrs || '') + '>' + label + '</button>';
    }
    function sourceKey(value) {
      if (!value) return '';
      return value.kind === 'local' ? 'local:' + value.id : 'youtube:' + (M.youtube(value.url) || '');
    }
    function equalSource(a, b) { return Boolean(a && b && sourceKey(a) === sourceKey(b)); }
    function externalURL() {
      var id = source && source.kind === 'youtube' && M.youtube(source.url);
      return id ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(id) : '';
    }
    function status(message, tone, forward) {
      if (destroyed) return;
      var node = el('status');
      node.textContent = message || ''; node.dataset.tone = tone || 'info'; node.hidden = !message;
      if (forward && typeof options.onNotice === 'function') options.onNotice(message, tone || 'info');
    }
    function workspace() {
      var value = { source: source ? copy(source) : null, inPoint: inPoint, outPoint: outPoint };
      if (Object.keys(markerDrafts).length) value.markerDrafts = copy(markerDrafts);
      if (matchClock !== null) value.matchClock = copy(matchClock);
      return value;
    }
    function changeMatchClock(next) {
      if (destroyed || busy || exportJob) return false;
      var previous = matchClock;
      try { matchClock = M.normalizeMatchClock(next); }
      catch (error) { status(error.message, 'error', true); return false; }
      if (!save()) { matchClock = previous; return false; }
      // Calibration is a display/conversion layer. Source marks and clip bytes
      // remain authoritative and are never shifted by a clock edit.
      renderActions();
      if (typeof options.onClockChange === 'function') options.onClockChange();
      return true;
    }
    function useMatchRange(start, end) {
      if (destroyed || !ready || busy || exportJob || !source) return false;
      if (!validDuration(getDuration()) || start < 0 || end > getDuration() + 0.001) return false;
      if (!M.matchClockRange(matchClock, source, start, end)) return false;
      var previous = { start: inPoint, end: outPoint, drafts: markerDrafts };
      pause(); stopRange();
      inPoint = start; outPoint = end; markerDrafts = {};
      if (!save()) {
        inPoint = previous.start; outPoint = previous.end; markerDrafts = previous.drafts;
        return false;
      }
      if (exportMode === 'clip') clearExport();
      showMarks(); renderActions(); seek(start);
      return true;
    }
    function matchRangeLabel(action) {
      var range = M.matchClockRange(matchClock, M.clipSource(action), M.seconds(action.start), M.seconds(action.end));
      if (!range) return '';
      var period = M.MATCH_PERIODS.find(function (item) { return item.id === range.period; });
      return 'Partido · ' + (period ? period.label : '') + ' · ' + range.startLabel + '–' + range.endLabel;
    }
    function save() {
      if (destroyed) return false;
      try {
        if (typeof options.onWorkspaceChange === 'function') return options.onWorkspaceChange(workspace()) !== false;
        return true;
      } catch (_) {
        status('No se pudieron guardar estas marcas. Conserva el dossier antes de cerrar la página.', 'error', true);
        return false;
      }
    }
    function getTime() {
      if (localVideo) return Number.isFinite(localVideo.currentTime) ? localVideo.currentTime : 0;
      try { return ytPlayer && ready ? Number(ytPlayer.getCurrentTime()) || 0 : 0; } catch (_) { return 0; }
    }
    function getDuration() {
      if (localVideo && validDuration(localVideo.duration)) return localVideo.duration;
      try {
        var d = ytPlayer && ready ? Number(ytPlayer.getDuration()) : 0;
        if (validDuration(d)) return d;
      } catch (_) {}
      return validDuration(knownDuration) ? knownDuration : (source && source.kind === 'local' ? source.duration : 0);
    }
    function isPlaying() {
      if (localVideo) return !localVideo.paused && !localVideo.ended;
      try { return ytPlayer && ready && ytPlayer.getPlayerState() === 1; } catch (_) { return false; }
    }
    function pause() {
      if (localVideo) localVideo.pause();
      try { if (ytPlayer && typeof ytPlayer.pauseVideo === 'function') ytPlayer.pauseVideo(); } catch (_) {}
    }
    function seek(value) {
      if (!ready) return false;
      var max = getDuration();
      var t = Math.max(0, validDuration(max) ? Math.min(value, max) : value);
      try {
        if (localVideo) localVideo.currentTime = t;
        else if (ytPlayer) ytPlayer.seekTo(t, true);
        updateClock(); return true;
      } catch (_) { status('No se ha podido ir a ese instante del vídeo.', 'warn'); return false; }
    }
    async function play() {
      if (!ready || destroyed) return false;
      try {
        if (localVideo) await localVideo.play();
        else if (ytPlayer) ytPlayer.playVideo();
        startFrameWatch(); return true;
      } catch (_) {
        status('Pulsa reproducir en el vídeo para iniciar la reproducción en este navegador.', 'warn');
        return false;
      }
    }
    function stopRange() { clipEnd = null; awaitingRangePlayback = false; loadingAction = null; playingActionId = ''; playlistRun = null; }
    function currentExportTitle() {
      var value = typeof options.getExportTitle === 'function' ? options.getExportTitle() : options.exportTitle;
      return String(value || 'Selección de acciones');
    }
    function playlistPlan() { return M.playlistExportPlan({ actions: actions, videoPlaylist: playlist }); }
    function playlistSignature() {
      // Include only the selected evidence and export metadata. Unrelated edits
      // must not cancel an export; selected-source/timing edits must cancel it.
      return JSON.stringify([playlist.actionIds, playlistPlan(), currentExportTitle()]);
    }
    function playlistIssue(plan, forExport) {
      if (plan.issues.length) return plan.issues[0].message;
      if (!ready || !source || source.kind !== 'local' || !localFiles.has(source.id)) return 'Abre el vídeo original de las acciones seleccionadas.';
      if (!equalSource(source, plan.source) || source.size !== plan.source.size || Math.abs(source.duration - plan.source.duration) > 1) return 'La selección pertenece a otro vídeo. Abre su archivo original.';
      if (forExport && (!root.FA360ClipExport || !root.FA360ClipExport.supported())) return 'Este navegador no dispone del procesador local de clips.';
      return '';
    }
    function updatePlaylistState() {
      if (!playlistUI || destroyed) return;
      playlistUI.setState({ source: source, ready: ready, busy: busy || Boolean(exportJob),
        playingActionId: playingActionId, playing: Boolean(playlistRun),
        exportRunning: Boolean(exportJob) && exportMode === 'bundle', progress: exportProgress,
        result: exportMode === 'bundle' && exportURL && exportResult ? {
          url: exportURL, filename: exportResult.filename, count: exportResult.count, totalDuration: exportResult.totalDuration
        } : null,
        exportMessage: exportMode === 'bundle' ? exportMessage : '', exportTone: exportTone });
    }
    function changePlaylist(value) {
      try {
        var next = M.normalizeVideoPlaylist(value);
        if (typeof options.onPlaylistChange === 'function' && options.onPlaylistChange(next) === false) return false;
        if (playlistRun) { pause(); stopRange(); }
        if (exportMode === 'bundle') clearExport();
        playlist = next; lastPlaylistSignature = playlistSignature();
        updateControls(); return true;
      } catch (error) { status('No se pudo guardar la selección: ' + error.message, 'error', true); return false; }
    }
    function stopPlaylist() {
      if (!playlistRun) return;
      pause(); stopRange(); updateControls(); renderActions();
      status('Reproducción de la selección detenida. El orden permanece guardado.');
    }
    function beginPlaylistItem() {
      if (!playlistRun || destroyed) return false;
      var interval = playlistRun.intervals[playlistRun.index];
      inPoint = interval.start; outPoint = interval.end; markerDrafts = {};
      save(); showMarks();
      if (!beginRange(interval.start, interval.end, interval.actionId)) {
        pause(); stopRange(); updateControls(); return false;
      }
      status('Selección · acción ' + (playlistRun.index + 1) + ' de ' + playlistRun.intervals.length + '.');
      updatePlaylistState(); return true;
    }
    function playPlaylist() {
      if (destroyed || busy || exportJob) return false;
      var plan = playlistPlan(), issue = playlistIssue(plan, false);
      if (issue) { status(issue, 'warn', true); return false; }
      pause(); stopRange();
      if (exportMode === 'clip') clearExport();
      playlistRun = { intervals: copy(plan.intervals), index: 0 };
      return beginPlaylistItem();
    }
    function rangeIssue() {
      if (!source) return 'Elige un vídeo para empezar a marcar acciones.';
      if (markerDrafts.inPoint || markerDrafts.outPoint) return 'Revisa el formato de las marcas: minutos:segundos o horas:minutos:segundos.';
      if (inPoint === null || outPoint === null) return 'Marca el inicio y el final de la acción.';
      if (outPoint <= inPoint) return 'El final debe ser posterior al inicio.';
      var d = getDuration();
      if (validDuration(d) && (inPoint >= d || outPoint > d + 0.05)) return 'Las marcas deben estar dentro de la duración del vídeo.';
      return '';
    }
    function clearMedia() {
      ready = false; knownDuration = 0; clipEnd = null; awaitingRangePlayback = false; playlistRun = null;
      if (raf) cancelAnimationFrame(raf); raf = 0;
      if (poll) clearInterval(poll); poll = 0;
      if (localVideo) {
        try { localVideo.pause(); localVideo.removeAttribute('src'); localVideo.load(); } catch (_) {}
        localVideo = null;
      }
      if (ytPlayer) {
        try { ytPlayer.destroy(); } catch (_) {}
        ytPlayer = null;
      }
      if (objectURL) URL.revokeObjectURL(objectURL);
      objectURL = '';
      el('media').innerHTML = '';
      el('media').hidden = true;
    }
    function startFrameWatch() {
      if (destroyed || raf || !localVideo || !isPlaying()) return;
      function frame() {
        raf = 0;
        if (destroyed || !localVideo) return;
        updateClock();
        if (isPlaying()) raf = requestAnimationFrame(frame);
      }
      raf = requestAnimationFrame(frame);
    }
    function startPolling() {
      if (poll) clearInterval(poll);
      poll = setInterval(function () {
        if (!destroyed && !document.hidden) updateClock();
      }, 160);
    }
    function updateClock() {
      if (destroyed) return;
      var t = getTime(), d = getDuration();
      if (ready && validDuration(d)) knownDuration = d;
      // YouTube can expose its duration after onReady without another state
      // change. Start a requested action once that metadata becomes available.
      if (loadingAction && ready && validDuration(d)) { applyLoadedAction(); return; }
      if (clipEnd !== null && !awaitingRangePlayback && (isPlaying() || localVideo && localVideo.ended) && !(localVideo && localVideo.seeking) && t >= clipEnd - 0.015) {
        var finish = clipEnd; clipEnd = null;
        pause(); seek(finish);
        if (playlistRun && playlistRun.index + 1 < playlistRun.intervals.length) {
          playlistRun.index++; beginPlaylistItem(); return;
        }
        if (playlistRun) {
          playlistRun = null; playingActionId = '';
          status('Selección finalizada. El orden de las acciones permanece guardado.', 'ok');
          renderActions();
        } else status('Tramo finalizado. Las marcas permanecen guardadas.', 'ok');
        t = finish;
      }
      el('clock').textContent = 'Vídeo · ' + fmt(t) + ' / ' + (validDuration(d) ? fmt(d) : '—');
      var slider = el('seek');
      slider.max = validDuration(d) ? String(d) : '1';
      slider.value = String(Math.min(t, validDuration(d) ? d : 1));
      slider.setAttribute('aria-valuetext', fmt(t) + (validDuration(d) ? ' de ' + fmt(d) : ''));
      el('toggle').textContent = isPlaying() ? 'Pausar' : 'Reproducir';
      el('toggle').setAttribute('aria-label', isPlaying() ? 'Pausar vídeo' : 'Reproducir vídeo');
      updateControls();
    }
    function updateControls() {
      if (destroyed) return;
      var usable = ready && !busy && !exportJob, markable = usable && validDuration(getDuration());
      ['toggle', 'back', 'forward', 'seek', 'speed'].forEach(function (name) { el(name).disabled = !usable; });
      ['mark-in', 'mark-out'].forEach(function (name) { el(name).disabled = !markable; });
      el('in').disabled = !source || busy || Boolean(exportJob); el('out').disabled = !source || busy || Boolean(exportJob);
      el('preview').disabled = !usable || Boolean(rangeIssue());
      el('create').disabled = !usable || Boolean(rangeIssue());
      el('reset').disabled = !source || busy || Boolean(exportJob);
      var issue = rangeIssue();
      el('range-message').textContent = issue || 'Duración de la acción: ' + fmt(outPoint - inPoint);
      el('range-message').dataset.valid = issue ? 'false' : 'true';
      var d = getDuration(), start = inPoint, end = outPoint;
      var band = el('selection-band');
      if (validDuration(d) && start !== null && end !== null && end > start) {
        band.hidden = false;
        band.style.left = (Math.max(0, Math.min(1, start / d)) * 100) + '%';
        band.style.width = (Math.max(0, Math.min(1, end / d) - Math.max(0, start / d)) * 100) + '%';
      } else band.hidden = true;
      el('choose').disabled = busy || Boolean(exportJob);
      el('youtube-open').disabled = busy || Boolean(exportJob);
      el('relink').disabled = busy || Boolean(exportJob);
      el('url').disabled = Boolean(exportJob);
      if (localVideo) localVideo.controls = !exportJob && !playlistRun;
      updateExport();
      updatePlaylistState();
      if (matchClockUI) matchClockUI.update();
    }
    function clearExport() {
      exportGeneration++;
      if (exportJob) { var job = exportJob; exportJob = null; job.cancel(); }
      if (exportURL) URL.revokeObjectURL(exportURL);
      exportURL = ''; exportResult = null; exportProgress = 0; exportMessage = ''; exportTone = 'info'; exportMode = 'clip';
    }
    function exportIssue() {
      if (!root.FA360ClipExport || !root.FA360ClipExport.supported()) return 'Este navegador no dispone del procesador local de clips.';
      if (!source || source.kind !== 'local') return 'Selecciona un vídeo de tu dispositivo para preparar un clip MP4.';
      if (!ready || !localFiles.has(source.id)) return 'Vuelve a vincular el archivo original para preparar el clip.';
      if (rangeIssue()) return rangeIssue();
      if (outPoint - inPoint > root.FA360ClipExport.MAX_SECONDS) return 'Elige un tramo de hasta cinco minutos.';
      return '';
    }
    function updateExport() {
      if (destroyed || !el('export-prepare')) return;
      var issue = exportIssue(), running = Boolean(exportJob) && exportMode === 'clip';
      el('export-prepare').disabled = Boolean(exportJob) || busy || Boolean(issue);
      el('export-prepare').textContent = running ? 'Preparando clip…' : 'Preparar clip MP4';
      el('export-cancel').hidden = !running;
      el('export-progress-wrap').hidden = !running;
      el('export-progress').value = Math.round(exportProgress * 100);
      el('export-percent').textContent = Math.round(exportProgress * 100) + ' %';
      el('export-hint').textContent = running ? 'Mantén esta vista abierta. Cambiar de vista cancela la preparación.' : (issue || 'Hasta cinco minutos por clip. El archivo se prepara en tu dispositivo.');
      var message = el('export-status');
      message.textContent = exportMode === 'clip' ? exportMessage : ''; message.dataset.tone = exportTone; message.hidden = !message.textContent;
      var save = el('export-save'); save.hidden = !exportURL || exportMode !== 'clip';
      if (exportURL && exportResult && exportMode === 'clip') {
        save.href = exportURL; save.download = exportResult.filename;
      } else { save.removeAttribute('href'); save.removeAttribute('download'); }
    }
    function cancelExport() {
      if (!exportJob) return;
      var previousMode = exportMode;
      clearExport(); exportMode = previousMode; exportMessage = 'Preparación cancelada. Las marcas y la selección se conservan.';
      updateControls(); renderActions();
    }
    function prepareExport() {
      if (exportJob || destroyed) return;
      var issue = exportIssue();
      if (issue) { exportMessage = issue; exportTone = 'warn'; updateExport(); return; }
      clearExport(); pause(); stopRange();
      var token = exportGeneration, selectedSource = copy(source), from = inPoint, to = outPoint;
      exportMessage = 'Preparando el archivo MP4…';
      exportJob = root.FA360ClipExport.start({
        file: localFiles.get(selectedSource.id), source: selectedSource, start: from, end: to,
        onProgress: function (progress) {
          if (destroyed || token !== exportGeneration) return;
          var percent = Math.floor(progress * 100);
          if (percent !== Math.floor(exportProgress * 100)) { exportProgress = progress; updateExport(); }
        }
      });
      updateControls(); renderActions();
      exportJob.promise.then(function (result) {
        if (destroyed || token !== exportGeneration || !equalSource(source, selectedSource)) return;
        exportJob = null; exportResult = result; exportURL = URL.createObjectURL(result.blob); exportProgress = 1;
        exportMessage = 'Clip preparado · ' + fmt(result.duration) + ' · ' +
          (result.audioStatus === 'preserved' ? 'audio original conservado.' : 'el original no tiene pista de audio.');
        var margin = result.duration - (to - from);
        if (margin > 0.001) exportMessage += ' El final incluye ' + margin.toFixed(3).replace('.', ',') + ' s de margen.';
        else if (margin < -0.001) exportMessage += ' La duración es ' + Math.abs(margin).toFixed(3).replace('.', ',') + ' s menor que el intervalo marcado.';
        exportTone = 'ok'; updateControls(); renderActions();
      }).catch(function (error) {
        if (destroyed || token !== exportGeneration) return;
        exportJob = null; exportMessage = error.message || 'No se pudo preparar el clip. Las marcas se conservan.';
        exportTone = error.code === 'CANCELED' ? 'info' : 'warn'; updateControls(); renderActions();
      });
    }
    function prepareBundle() {
      if (destroyed || busy || exportJob) return false;
      var plan = playlistPlan(), issue = playlistIssue(plan, true);
      if (issue) { status(issue, 'warn', true); return false; }
      clearExport(); pause(); stopRange(); exportMode = 'bundle';
      var token = exportGeneration, selectedSource = copy(source), signature = playlistSignature();
      exportMessage = 'Preparando los clips de la selección…';
      exportJob = root.FA360ClipExport.startBundle({ file: localFiles.get(selectedSource.id), source: selectedSource,
        intervals: copy(plan.intervals), title: currentExportTitle(),
        onProgress: function (progress) {
          if (destroyed || token !== exportGeneration) return;
          if (Math.floor(progress * 100) !== Math.floor(exportProgress * 100)) { exportProgress = progress; updatePlaylistState(); }
        }
      });
      updateControls(); renderActions();
      exportJob.promise.then(function (result) {
        if (destroyed || token !== exportGeneration || !equalSource(source, selectedSource) || signature !== playlistSignature()) return;
        exportJob = null; exportResult = result; exportURL = URL.createObjectURL(result.blob); exportProgress = 1;
        exportMessage = 'Paquete preparado · ' + result.count + (result.count === 1 ? ' clip' : ' clips') + ' · ' + fmt(result.totalDuration) + ' de vídeo. El índice incluye las duraciones reales.';
        exportTone = 'ok'; updateControls(); renderActions();
      }).catch(function (error) {
        if (destroyed || token !== exportGeneration) return;
        exportJob = null; exportMessage = error.message || 'No se pudo preparar el paquete. La selección permanece guardada.';
        exportTone = error.code === 'CANCELED' ? 'info' : 'warn'; updateControls(); renderActions();
      });
      return true;
    }
    function showMarks() {
      el('in').value = markerDrafts.inPoint || (inPoint === null ? '' : fmt(inPoint));
      el('out').value = markerDrafts.outPoint || (outPoint === null ? '' : fmt(outPoint));
      updateControls();
    }
    function showSource() {
      var name = source ? (source.kind === 'local' ? source.name : 'Vídeo de YouTube') : 'Ningún vídeo seleccionado';
      el('source-name').textContent = name;
      el('source-meta').textContent = source && source.kind === 'local'
        ? 'Archivo local · ' + fmt(source.duration) + ' · el vídeo permanece en tu dispositivo'
        : (source ? 'Reproducción mediante YouTube' : 'Elige un archivo o abre un enlace de YouTube.');
      var url = externalURL(), external = el('external');
      external.hidden = !url;
      if (url) external.href = url; else external.removeAttribute('href');
      el('relink').hidden = !(source && source.kind === 'local' && !ready);
      el('empty').hidden = ready || busy;
      if (!source) el('empty').textContent = 'Abre un vídeo para marcar el inicio y el final de cada acción.';
      else if (source.kind === 'local') el('empty').textContent = 'Las marcas están guardadas. Vuelve a elegir este archivo para reproducir sus acciones.';
      else el('empty').textContent = 'El reproductor de YouTube aún no está disponible.';
      if (source && source.kind === 'youtube') el('url').value = source.url;
      showMarks(); renderActions();
    }
    function sourceActions() {
      return actions.filter(function (action) {
        return M.hasClip(action) && equalSource(source, M.clipSource(action));
      }).sort(function (a, b) { return M.seconds(a.start) - M.seconds(b.start); });
    }
    function renderActions() {
      if (destroyed) return;
      var rows = sourceActions();
      el('sequence-count').textContent = rows.length + (rows.length === 1 ? ' acción' : ' acciones');
      var current = rows.findIndex(function (a) { return a.id === playingActionId; });
      el('previous').disabled = Boolean(exportJob) || !rows.length || current <= 0;
      el('next').disabled = Boolean(exportJob) || !rows.length || current >= rows.length - 1;
      el('sequence-list').innerHTML = rows.length ? rows.map(function (a) {
        var label = fmt(M.seconds(a.start)) + '–' + fmt(M.seconds(a.end));
        var who = a.playername || a.team || 'Acción colectiva';
        var phase = a.phase || 'Sin clasificar';
        var matchLabel = matchRangeLabel(a);
        return '<button type="button" class="favw-sequence' + (a.id === playingActionId ? ' is-active' : '') + '" data-vw="clip" data-vw-action="' + esc(a.id) + '"' + (exportJob ? ' disabled' : '') + ' aria-label="Reproducir acción ' + esc(label + ', ' + who + ', ' + phase + (matchLabel ? ', ' + matchLabel : '')) + '"><strong>Vídeo ' + esc(label) + '</strong><span>' + esc(who) + '<small>' + esc(phase + (a.subphase ? ' · ' + a.subphase : '')) + '</small>' + (matchLabel ? '<small>' + esc(matchLabel) + '</small>' : '') + '</span><b aria-hidden="true">▶</b></button>';
      }).join('') : '<p class="favw-empty-list">Las acciones que guardes de este vídeo aparecerán aquí.</p>';
      updatePlaylistState();
    }
    function localError() {
      if (destroyed) return;
      ready = false; stopRange();
      status('Este navegador no puede reproducir el archivo. Vuelve a seleccionarlo o utiliza una copia en un formato compatible.', 'error', true);
      showSource(); updateClock();
    }
    function applyLoadedAction() {
      if (!loadingAction || !ready || !validDuration(getDuration())) return;
      var action = loadingAction;
      loadingAction = null;
      beginRange(M.seconds(action.start), M.seconds(action.end), action.id);
    }
    function bindLocal(file, token) {
      if (destroyed || token !== generation) return;
      objectURL = URL.createObjectURL(file);
      var video = document.createElement('video');
      localVideo = video;
      function currentVideo() { return !destroyed && token === generation && localVideo === video; }
      video.controls = true; video.playsInline = true; video.preload = 'metadata';
      video.setAttribute('playsinline', ''); video.setAttribute('aria-label', 'Vídeo local del dossier');
      video.addEventListener('loadedmetadata', function () {
        if (destroyed || token !== generation || localVideo !== video) return;
        if (!validDuration(video.duration)) { localError(); return; }
        if (source && source.kind === 'local' && Math.abs(video.duration - source.duration) > 1) {
          ready = false;
          status('La duración no coincide con el archivo vinculado. Elige el vídeo original para reproducir estas marcas.', 'error', true);
          showSource(); return;
        }
        ready = true; knownDuration = video.duration;
        setSpeedOptions([0.5, 0.75, 1, 1.25, 1.5, 2], 1);
        showSource(); updateClock(); startPolling(); applyLoadedAction();
        if (!playingActionId) status('Vídeo disponible. Marca un inicio y un final para crear una acción.', 'ok');
      });
      video.addEventListener('error', function () { if (!destroyed && token === generation) localError(); });
      video.addEventListener('timeupdate', function () { if (currentVideo()) updateClock(); });
      video.addEventListener('play', function () { if (currentVideo()) { updateClock(); startFrameWatch(); } });
      video.addEventListener('pause', function () { if (currentVideo()) updateClock(); });
      video.addEventListener('ended', function () { if (currentVideo()) updateClock(); });
      video.addEventListener('ratechange', function () { if (currentVideo()) el('speed').value = String(video.playbackRate); });
      el('media').hidden = false; el('media').appendChild(video);
      video.src = objectURL; video.load();
    }
    function setSpeedOptions(rates, current) {
      var values = (Array.isArray(rates) && rates.length ? rates : [1]).filter(function (x) { return Number.isFinite(x) && x > 0; });
      el('speed').innerHTML = values.map(function (rate) { return '<option value="' + rate + '"' + (rate === current ? ' selected' : '') + '>' + rate + '×</option>'; }).join('');
    }
    async function bindYouTube(token) {
      var id = source && M.youtube(source.url);
      if (!id) { status('Introduce un enlace válido de YouTube.', 'error'); return; }
      status('Abriendo YouTube…');
      try {
        var YT = await youtubeAPI();
        if (destroyed || token !== generation) return;
        var mountNode = document.createElement('div'); mountNode.id = uid + '-youtube-' + token;
        el('media').appendChild(mountNode); el('media').hidden = false;
        ytPlayer = new YT.Player(mountNode, {
          width: '100%', height: '100%', videoId: id,
          playerVars: { playsinline: 1, controls: 1, rel: 0, origin: location.origin },
          events: {
            onReady: function (event) {
              if (destroyed || token !== generation) { try { event.target.destroy(); } catch (_) {} return; }
              ready = true;
              try { setSpeedOptions(event.target.getAvailablePlaybackRates(), event.target.getPlaybackRate()); } catch (_) { setSpeedOptions([1], 1); }
              showSource(); startPolling(); updateClock();
              status('YouTube disponible. Pulsa reproducir y marca la acción que quieras guardar.', 'ok');
              applyLoadedAction();
            },
            onStateChange: function (event) {
              if (destroyed || token !== generation) return;
              if (event.data === 1) awaitingRangePlayback = false;
              updateClock(); applyLoadedAction();
            },
            onPlaybackRateChange: function (event) { if (!destroyed && token === generation) el('speed').value = String(event.data); },
            onAutoplayBlocked: function () {
              if (!destroyed && token === generation) status('Pulsa reproducir dentro de YouTube para iniciar el vídeo.', 'warn');
            },
            onError: function (event) {
              if (destroyed || token !== generation) return;
              ready = false; clipEnd = null;
              var messages = {
                2: 'YouTube no reconoce este enlace.',
                5: 'YouTube no puede reproducir este vídeo en el navegador.',
                100: 'Este vídeo de YouTube no está disponible o es privado.',
                101: 'El propietario no permite reproducir este vídeo dentro de otras páginas.',
                150: 'El propietario no permite reproducir este vídeo dentro de otras páginas.',
                153: 'YouTube no permite iniciar este reproductor desde esta sesión.'
              };
              status((messages[event.data] || 'No se ha podido reproducir el vídeo de YouTube.') + ' Utiliza «Abrir en YouTube».', 'warn', true);
              showSource(); updateControls();
            }
          }
        });
      } catch (error) {
        if (destroyed || token !== generation) return;
        ready = false; showSource(); status(error.message, 'warn', true);
      }
    }
    function openSource(next, preserveMarks, action) {
      if (destroyed) return;
      var safe;
      try { safe = M.canonicalMatchClockSource(matchClock, next); }
      catch (error) { status('No se pudo abrir la fuente de vídeo: ' + error.message, 'error', true); return; }
      clearExport(); generation++; selectionGeneration++;
      clearMedia();
      source = safe; playingActionId = action ? action.id : '';
      loadingAction = action || null;
      if (!preserveMarks) { inPoint = null; outPoint = null; markerDrafts = {}; }
      if (action) { inPoint = M.seconds(action.start); outPoint = M.seconds(action.end); markerDrafts = {}; }
      showSource();
      var token = generation;
      if (!source) { updateClock(); return; }
      if (source.kind === 'local') {
        var file = localFiles.get(source.id);
        if (file) bindLocal(file, token);
        else status('Selecciona de nuevo «' + source.name + '» para reproducirlo. Sus marcas y acciones siguen guardadas.', 'info');
      } else bindYouTube(token);
      updateClock();
    }
    function probeDuration(file) {
      return new Promise(function (resolve, reject) {
        var video = document.createElement('video'), url = URL.createObjectURL(file), finished = false;
        var timeout;
        function finish(error) {
          if (finished) return;
          finished = true; clearTimeout(timeout); probeCleanups.delete(cancel);
          var duration = video.duration;
          video.onloadedmetadata = null; video.onerror = null;
          try { video.pause(); video.removeAttribute('src'); video.load(); } catch (_) {}
          URL.revokeObjectURL(url);
          if (error) reject(error); else resolve(duration);
        }
        function cancel() { finish(new Error('Selección de archivo cancelada.')); }
        probeCleanups.add(cancel);
        video.preload = 'metadata'; video.playsInline = true;
        video.onloadedmetadata = function () { finish(validDuration(video.duration) ? null : new Error('El archivo no contiene una duración de vídeo válida.')); };
        video.onerror = function () { finish(new Error('Este navegador no puede leer el formato del vídeo. Elige otro archivo compatible.')); };
        timeout = setTimeout(function () { finish(new Error('No se ha podido leer el vídeo. Comprueba que el archivo esté disponible en el dispositivo.')); }, 20000);
        video.src = url; video.load();
      });
    }
    async function selectFile(file, mode, expected) {
      if (!file || destroyed) return;
      clearExport();
      if (!file.size) { status('El archivo está vacío.', 'error', true); return; }
      if (file.type && !/^video\//i.test(file.type) && file.type !== 'application/octet-stream') {
        status('Selecciona un archivo de vídeo compatible con este navegador.', 'error', true); return;
      }
      var token = ++selectionGeneration;
      pause(); busy = true; updateControls(); status('Preparando el vídeo del dispositivo…');
      try {
        var values = await Promise.all([fingerprint(file), probeDuration(file)]);
        if (destroyed || token !== selectionGeneration) return;
        var descriptor = M.normalizeMediaSource({ kind: 'local', id: values[0], name: file.name, size: file.size,
          lastModified: Number.isSafeInteger(file.lastModified) && file.lastModified >= 0 ? file.lastModified : 0,
          duration: roundTime(values[1]), mime: file.type || '' });
        if (mode === 'relink' && (!expected || expected.kind !== 'local' || expected.id !== descriptor.id ||
          expected.size !== descriptor.size || Math.abs(expected.duration - descriptor.duration) > 1)) {
          throw new Error('El archivo no coincide con el vídeo vinculado. Las marcas se conservan; selecciona el original o utiliza «Elegir vídeo del dispositivo» para abrir otro.');
        }
        // Browser metadata can vary slightly for the same original. Reuse its
        // saved calibration descriptor instead of creating an ambiguous source.
        descriptor = M.canonicalMatchClockSource(matchClock, descriptor);
        localFiles.set(descriptor.id, file);
        var same = equalSource(source, descriptor);
        var pending = same && loadingAction ? loadingAction : null;
        // Keep the original label when relinking a copied/renamed file.
        if (mode === 'relink') descriptor = copy(expected);
        busy = false;
        openSource(descriptor, same, pending);
        save();
      } catch (error) {
        if (!destroyed && token === selectionGeneration) status(error.message, 'error', true);
      } finally {
        if (!destroyed && (token === selectionGeneration || !busy)) { busy = false; updateControls(); }
      }
    }
    function beginRange(start, end, actionId) {
      if (destroyed || !ready || start === null || end === null || end <= start) return false;
      var d = getDuration();
      if (!validDuration(d)) { status('Espera a que el vídeo esté listo para reproducir el tramo.', 'info'); return false; }
      if (start >= d || end > d + 0.05) { status('Este tramo supera la duración del vídeo. Revisa sus marcas.', 'warn', true); return false; }
      pause(); clipEnd = null;
      if (localVideo) {
        awaitingRangePlayback = false;
        if (!seek(start)) return false;
        clipEnd = Math.min(end, d);
      } else {
        // A fresh YouTube range is cued atomically. Do not compare stale time
        // from the previous range before the new PLAYING event arrives.
        awaitingRangePlayback = true; clipEnd = Math.min(end, d);
        try { ytPlayer.loadVideoById({ videoId: M.youtube(source.url), startSeconds: start, endSeconds: clipEnd }); }
        catch (_) { clipEnd = null; awaitingRangePlayback = false; status('No se pudo iniciar este tramo de YouTube.', 'warn'); return false; }
      }
      playingActionId = actionId || '';
      renderActions(); status('Reproduciendo tramo ' + fmt(start) + '–' + fmt(end) + '.');
      if (localVideo) play();
      return true;
    }
    // Open the original without inferred time marks. The caller owns the selected documentary reference.
    function prepareReference(action) {
      if(destroyed||busy||exportJob||!action||M.hasClip(action))return false;
      var next=M.clipSource(action);
      if(!next||next.kind!=='youtube'){status('La referencia no tiene un vídeo de YouTube válido.','warn',true);return false;}
      if(equalSource(source,next)&&ready){pause();stopRange();clearExport();inPoint=null;outPoint=null;markerDrafts={};loadingAction=null;showMarks();renderActions();}
      else openSource(next,false);
      save();return true;
    }
    function playAction(action) {
      if (destroyed) return false;
      if (exportJob) { status('Cancela la preparación del clip antes de abrir otra acción.', 'info', true); return false; }
      if (!M.hasClip(action)) { status('Esta acción todavía no tiene un intervalo de vídeo válido.', 'warn', true); return false; }
      if (playlistRun) { pause(); stopRange(); }
      var next = M.clipSource(action);
      if (!next) return false;
      if (equalSource(source, next) && ready) {
        if (exportMode === 'clip' && (inPoint !== M.seconds(action.start) || outPoint !== M.seconds(action.end))) clearExport();
        inPoint = M.seconds(action.start); outPoint = M.seconds(action.end); markerDrafts = {};
        save(); showMarks(); return beginRange(inPoint, outPoint, action.id);
      }
      busy = false; openSource(next, false, action); save(); return true;
    }
    function mark(which) {
      if (!ready || exportJob || !validDuration(getDuration())) return;
      if (exportMode === 'clip') clearExport();
      var t = roundTime(Math.max(0, Math.min(getTime(), getDuration())));
      if (which === 'inPoint') inPoint = t; else outPoint = t;
      delete markerDrafts[which]; stopRange();
      save(); showMarks(); renderActions();
      status((which === 'inPoint' ? 'Inicio marcado: ' : 'Final marcado: ') + fmt(t) + '.', 'ok');
    }
    function onMarkerChange(target) {
      var key = target.dataset.vwMarker, raw = target.value.trim(), value = M.seconds(raw);
      if (!source || exportJob) return;
      if (exportMode === 'clip') clearExport();
      if (key === 'inPoint') inPoint = value; else outPoint = value;
      if (raw && value === null) markerDrafts[key] = raw; else delete markerDrafts[key];
      stopRange(); save(); updateControls(); renderActions();
    }
    function createAction() {
      var issue = rangeIssue();
      if (!ready || issue) { status(issue || 'Abre el vídeo antes de crear la acción.', 'warn'); return; }
      var payload = { start: fmt(inPoint), end: fmt(outPoint), videourl: source.kind === 'youtube' ? source.url : '' };
      if (source.kind === 'local') payload.media = copy(source);
      try {
        var result = typeof options.onClipCreate === 'function' && options.onClipCreate(payload);
        if (result !== false) status('Tramo preparado. Completa la fase, el jugador y la observación en la evidencia.', 'ok');
      } catch (error) { status('No se pudo crear la acción: ' + error.message, 'error', true); }
    }
    function onClick(event) {
      var target = event.target.closest('[data-vw]');
      if (!target || !container.contains(target) || destroyed) return;
      var action = target.dataset.vw;
      if (action === 'export-cancel') { cancelExport(); return; }
      if (action === 'export-save') {
        if (exportResult && exportURL) { exportMessage = 'Descarga solicitada al navegador. Conserva el MP4 para utilizarlo fuera del visor.'; exportTone = 'ok'; updateExport(); }
        return;
      }
      if (exportJob) return;
      if (action === 'export-prepare') { prepareExport(); return; }
      if (action === 'choose' || action === 'relink') {
        fileMode = action === 'relink' ? 'relink' : 'new';
        expectedSource = fileMode === 'relink' && source ? copy(source) : null;
        el('file').click();
      } else if (action === 'youtube-open') {
        var raw = el('url').value.trim(), id = M.youtube(raw);
        if (!id) { status('Introduce un enlace válido de un vídeo de YouTube.', 'warn', true); return; }
        var next = { kind: 'youtube', url: 'https://www.youtube.com/watch?v=' + id };
        openSource(next, equalSource(source, next)); save();
      } else if (action === 'toggle') {
        if (isPlaying()) pause(); else play();
        updateClock();
      } else if (action === 'back' || action === 'forward') {
        stopRange(); seek(getTime() + (action === 'back' ? -5 : 5)); renderActions();
      } else if (action === 'mark-in') mark('inPoint');
      else if (action === 'mark-out') mark('outPoint');
      else if (action === 'preview') { stopRange(); beginRange(inPoint, outPoint, ''); }
      else if (action === 'create') createAction();
      else if (action === 'reset') {
        if (exportMode === 'clip') clearExport();
        inPoint = null; outPoint = null; markerDrafts = {}; stopRange(); save(); showMarks(); renderActions();
        status('Marcas reiniciadas. Las acciones ya guardadas se conservan.');
      } else if (action === 'clip') {
        var row = actions.find(function (item) { return item.id === target.dataset.vwAction; });
        if (row) playAction(row);
      } else if (action === 'previous' || action === 'next') {
        var rows = sourceActions(), index = rows.findIndex(function (item) { return item.id === playingActionId; });
        var wanted = action === 'previous' ? Math.max(0, index - 1) : Math.min(rows.length - 1, index + 1);
        if (rows[wanted]) playAction(rows[wanted]);
      }
    }
    function onChange(event) {
      var target = event.target;
      if (destroyed) return;
      if (target === el('file')) {
        var file = target.files && target.files[0]; target.value = '';
        selectFile(file, fileMode, expectedSource);
      } else if (target.dataset.vwMarker) onMarkerChange(target);
      else if (target === el('speed') && ready) {
        var rate = Number(target.value);
        try {
          if (localVideo) localVideo.playbackRate = rate;
          else if (ytPlayer) ytPlayer.setPlaybackRate(rate);
        } catch (_) { status('Esta velocidad no está disponible para el vídeo.', 'warn'); }
      }
    }
    function onInput(event) {
      if (destroyed) return;
      if (event.target === el('seek')) { stopRange(); seek(Number(event.target.value)); renderActions(); }
      else if (event.target.dataset.vwMarker) onMarkerChange(event.target);
    }
    function onVisibility() {
      if (document.hidden) { pause(); if (raf) cancelAnimationFrame(raf); raf = 0; }
      else if (!destroyed) updateClock();
    }

    container.classList.add('favw');
    container.innerHTML = '<section class="favw-card" aria-labelledby="' + uid + '-title">' +
      '<header class="favw-header"><div><span class="favw-eyebrow">VÍDEO DEL DOSSIER</span><h3 id="' + uid + '-title">Visor de vídeo y acciones</h3><p>Marca un tramo y conviértelo en una evidencia del partido.</p></div><span class="favw-mode">Marcas de vídeo</span></header>' +
      '<div class="favw-sources"><div class="favw-local-choice">' + button('choose', 'Elegir vídeo del dispositivo', 'favw-primary', 'data-vw-el="choose"') +
      '<input type="file" accept="video/*,.mp4,.mov,.m4v,.webm" data-vw-el="file" aria-label="Elegir archivo de vídeo local" hidden><small>El archivo permanece en tu dispositivo.</small></div>' +
      '<div class="favw-youtube-choice"><label for="' + uid + '-url">Enlace de YouTube</label><div><input id="' + uid + '-url" data-vw-el="url" type="url" inputmode="url" placeholder="https://youtu.be/…" maxlength="4000">' + button('youtube-open', 'Abrir vídeo', '', 'data-vw-el="youtube-open"') + '</div></div></div>' +
      '<div class="favw-source"><div><strong data-vw-el="source-name"></strong><span data-vw-el="source-meta"></span></div><div class="favw-source-actions">' + button('relink', 'Volver a vincular este archivo', '', 'data-vw-el="relink" hidden') + '<a data-vw-el="external" class="favw-btn" target="_blank" rel="noopener noreferrer" hidden>Abrir en YouTube</a></div></div>' +
      '<p class="favw-status" data-vw-el="status" role="status" aria-live="polite" hidden></p>' +
      '<div class="favw-stage" data-vw-el="media" hidden></div><div class="favw-empty" data-vw-el="empty"></div>' +
      '<div class="favw-transport"><div class="favw-transport-buttons">' + button('back', '−5 s', '', 'data-vw-el="back" aria-label="Retroceder cinco segundos"') + button('toggle', 'Reproducir', 'favw-primary', 'data-vw-el="toggle"') + button('forward', '+5 s', '', 'data-vw-el="forward" aria-label="Avanzar cinco segundos"') + '</div><output class="favw-clock" data-vw-el="clock">00:00 / —</output><div class="favw-speed"><label for="' + uid + '-speed">Velocidad</label><select id="' + uid + '-speed" data-vw-el="speed"><option value="1">1×</option></select></div></div>' +
      '<div class="favw-timeline"><span class="favw-selection-band" data-vw-el="selection-band" hidden></span><label for="' + uid + '-seek" class="favw-sr">Posición en el vídeo</label><input id="' + uid + '-seek" data-vw-el="seek" type="range" min="0" max="1" step="0.01" value="0"></div>' +
      '<div data-vw-el="match-clock"></div>' +
      '<div class="favw-marks"><div class="favw-mark"><label for="' + uid + '-in">Inicio de la acción · vídeo</label><div><input id="' + uid + '-in" data-vw-el="in" data-vw-marker="inPoint" type="text" placeholder="00:00.000" maxlength="20" autocomplete="off" spellcheck="false">' + button('mark-in', 'Marcar inicio', '', 'data-vw-el="mark-in"') + '</div></div><div class="favw-mark"><label for="' + uid + '-out">Final de la acción · vídeo</label><div><input id="' + uid + '-out" data-vw-el="out" data-vw-marker="outPoint" type="text" placeholder="00:00.000" maxlength="20" autocomplete="off" spellcheck="false">' + button('mark-out', 'Marcar final', '', 'data-vw-el="mark-out"') + '</div></div></div>' +
      '<div class="favw-action-bar"><p data-vw-el="range-message"></p><div>' + button('reset', 'Reiniciar marcas', '', 'data-vw-el="reset"') + button('preview', 'Reproducir tramo', '', 'data-vw-el="preview"') + button('create', 'Crear acción', 'favw-primary', 'data-vw-el="create"') + '</div></div>' +
      '<section class="favw-export" aria-labelledby="' + uid + '-export-title"><div class="favw-export-head"><div><h4 id="' + uid + '-export-title">Clip descargable</h4><p data-vw-el="export-hint"></p></div>' + button('export-prepare', 'Preparar clip MP4', 'favw-primary', 'data-vw-el="export-prepare"') + '</div>' +
      '<div class="favw-export-progress" data-vw-el="export-progress-wrap" hidden><label for="' + uid + '-export-progress">Preparación del clip</label><progress id="' + uid + '-export-progress" data-vw-el="export-progress" max="100" value="0"></progress><span data-vw-el="export-percent" aria-hidden="true">0 %</span></div>' +
      '<p class="favw-status" data-vw-el="export-status" role="status" aria-live="polite" hidden></p><div class="favw-export-actions">' + button('export-cancel', 'Cancelar preparación', '', 'data-vw-el="export-cancel" hidden') + '<a class="favw-btn favw-primary" data-vw="export-save" data-vw-el="export-save" hidden>Guardar clip MP4</a></div>' +
      '<details class="favw-export-help"><summary>Formatos y conservación</summary><p>MP4 o MOV con vídeo H.264 y audio AAC, o sin audio desde el origen. Hasta cinco minutos y 128 MiB por clip. Se conservan las pistas originales; algunos archivos pueden incluir un pequeño margen final.</p><p>El MP4 preparado no se incluye en el respaldo JSON. Guárdalo antes de cambiar de vídeo o de vista. Los enlaces de YouTube se utilizan para reproducir y marcar acciones; la descarga de clips requiere el archivo local.</p></details></section>' +
      '<div data-vw-el="playlist"></div><details class="favw-sequences"><summary>Secuencias de este vídeo <span data-vw-el="sequence-count">0 acciones</span></summary><div class="favw-sequence-nav">' + button('previous', 'Acción anterior', '', 'data-vw-el="previous"') + button('next', 'Acción siguiente', '', 'data-vw-el="next"') + '</div><div class="favw-sequence-list" data-vw-el="sequence-list"></div></details>' +
      '<p class="favw-help">Las marcas y las referencias se guardan en el dossier. Los clips MP4 se preparan y descargan por separado desde un vídeo local compatible.</p></section>';
    el('url').value = source && source.kind === 'youtube' ? source.url : (options.primaryVideo || '');
    container.addEventListener('click', onClick);
    container.addEventListener('change', onChange);
    container.addEventListener('input', onInput);
    document.addEventListener('visibilitychange', onVisibility);
    if (root.FA360MatchClockWorkspace) {
      matchClockUI = root.FA360MatchClockWorkspace.mount(el('match-clock'), {
        model: M,
        getClock: function () { return matchClock; },
        getPlayback: function () { return { source: source, ready: ready, busy: busy || Boolean(exportJob), time: getTime(), duration: getDuration() }; },
        onChange: changeMatchClock,
        onSeek: function (time) {
          if (destroyed || !ready || busy || exportJob) return false;
          pause(); stopRange(); var moved = seek(time); renderActions(); return moved;
        },
        onRange: useMatchRange
      });
    } else el('match-clock').innerHTML = '<p class="favw-status" role="status">No se ha podido cargar el reloj del partido. Recarga la página para recuperarlo.</p>';
    lastPlaylistSignature = playlistSignature();
    if (root.FA360VideoPlaylist) {
      playlistUI = root.FA360VideoPlaylist.mount(el('playlist'), { model: M, actions: actions, playlist: playlist,
        onPlaylistChange: changePlaylist, onPlay: playPlaylist, onStop: stopPlaylist,
        onPrepare: prepareBundle, onCancelExport: cancelExport,
        onNotice: function (message, tone) { status(message, tone, true); }
      });
    } else el('playlist').innerHTML = '<p class="favw-status" role="status">No se ha podido cargar la selección de clips. Recarga la página para recuperarla.</p>';
    showSource();
    if (source) openSource(source, true); else updateClock();

    return {
      playAction: playAction,
      prepareReference: prepareReference,
      isExporting: function () { return Boolean(exportJob); },
      refreshActions: function (next) {
        if (destroyed) return;
        actions = Array.isArray(next) ? next.slice() : [];
        var signature = playlistSignature();
        if (signature !== lastPlaylistSignature) {
          if (playlistRun) { pause(); stopRange(); }
          if (exportMode === 'bundle') { clearExport(); status('La selección ha cambiado. Prepara de nuevo el paquete para incluir los datos actuales.'); }
          lastPlaylistSignature = signature;
        }
        if (playlistUI) playlistUI.refresh(actions);
        renderActions(); updateControls();
      },
      destroy: function () {
        if (destroyed) return;
        clearExport();
        if (playlistUI) { playlistUI.destroy(); playlistUI = null; }
        if (matchClockUI) { matchClockUI.destroy(); matchClockUI = null; }
        destroyed = true; generation++; selectionGeneration++;
        probeCleanups.forEach(function (cancel) { cancel(); }); probeCleanups.clear();
        clearMedia();
        container.removeEventListener('click', onClick);
        container.removeEventListener('change', onChange);
        container.removeEventListener('input', onInput);
        document.removeEventListener('visibilitychange', onVisibility);
        container.innerHTML = ''; container.classList.remove('favw');
      }
    };
  }
  root.FA360VideoWorkspace = Object.freeze({ mount: mount });
}(window));
