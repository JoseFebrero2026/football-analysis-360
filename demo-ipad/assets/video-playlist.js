/* Ordered references to dossier actions. Media playback and export remain in
 * the viewer; this component never receives a File, creates a URL or uploads. */
(function (root) {
  'use strict';
  var sequence = 0;

  function mount(container, options) {
    if (!container || !options || !options.model) {
      throw new Error('La selección de vídeo necesita un contenedor y el modelo de datos.');
    }
    var M = options.model, doc = container.ownerDocument, uid = 'favp-' + (++sequence);
    var destroyed = false, saving = false, filter = '';
    var actions = Array.isArray(options.actions) ? options.actions.slice() : [];
    var actionSignature = signature(actions), playlist = { actionIds: [] };
    var plan = null, resolved = [], modelError = '', initialError = '', localMessage = '', localTone = 'info';
    var queueNodes = new Map(), lastPlayingId = '', lastLock = null;
    var state = { source: null, ready: false, busy: false, playingActionId: '', playing: false,
      exportRunning: false, progress: 0, result: null, exportMessage: '', exportTone: 'info' };
    var sourceSignature = signature(state.source);

    function element(tag, className, text) {
      var node = doc.createElement(tag);
      if (className) node.className = className;
      if (text !== undefined) node.textContent = text;
      return node;
    }
    function text(node, value) { if (node.textContent !== value) node.textContent = value; }
    function hidden(node, value) { if (node.hidden !== value) node.hidden = value; }
    function disabled(node, value) { if (node.disabled !== value) node.disabled = value; }
    function signature(value) {
      try { return JSON.stringify(value); } catch (_) { return ''; }
    }
    function normalizedSource(value) {
      try { return M.normalizeMediaSource(value); } catch (_) { return null; }
    }
    function sameSource(first, second) {
      if (!first || !second || first.kind !== second.kind) return false;
      if (first.kind === 'local') return first.id === second.id && first.size === second.size &&
        Math.abs(first.duration - second.duration) <= 1;
      return first.kind === 'youtube' && M.youtube(first.url) === M.youtube(second.url);
    }
    function fmt(value) { return M.formatTime(value) || '00:00'; }
    function actionTitle(action) {
      if (!action) return 'Acción no disponible';
      var title = String(action.observation || '').trim() ||
        [action.playername || action.team || 'Acción colectiva', action.subphase].filter(Boolean).join(' · ');
      return title.length > 140 ? title.slice(0, 137) + '…' : title;
    }
    function sectionLabel(action) {
      var section = M.SECTIONS.find(function (item) { return item.id === M.sectionForAction(action); });
      return section ? section.label : 'Sin clasificar';
    }
    function reviewLabel(action) {
      return (action.draft ? 'Borrador · ' : '') + (action.review || 'Pendiente');
    }
    function locked() { return Boolean(saving || state.busy || state.exportRunning || modelError); }
    function dossier() { return { actions: actions, videoPlaylist: { actionIds: playlist.actionIds.slice() } }; }
    function notice(message, tone, forward) {
      if (destroyed) return;
      localMessage = String(message || ''); localTone = tone || 'info';
      updateStatus();
      if (forward && typeof options.onNotice === 'function') {
        try { options.onNotice(localMessage, localTone); } catch (_) { /* Host owns notices. */ }
      }
    }
    function button(action, label, actionId, ariaLabel, baseDisabled) {
      var node = element('button', 'favp-btn', label);
      node.type = 'button'; node.dataset.vp = action;
      if (actionId) node.dataset.vpId = actionId;
      if (ariaLabel) node.setAttribute('aria-label', ariaLabel);
      node.dataset.vpBaseDisabled = baseDisabled ? 'true' : 'false';
      node.disabled = Boolean(baseDisabled || locked());
      return node;
    }
    function rememberFocus() {
      var active = doc.activeElement;
      if (!active || !panel.contains(active) || !active.dataset || !active.dataset.vpId) return null;
      return { id: active.dataset.vpId, action: active.dataset.vp, index: playlist.actionIds.indexOf(active.dataset.vpId) };
    }
    function restoreFocus(saved) {
      if (!saved || destroyed) return;
      var buttons = Array.from(panel.querySelectorAll('button[data-vp-id]'));
      var target = buttons.find(function (node) {
        return node.dataset.vpId === saved.id && node.dataset.vp === saved.action && !node.disabled;
      }) || buttons.find(function (node) { return node.dataset.vpId === saved.id && !node.disabled; });
      if (!target && saved.index >= 0 && resolved.length) {
        var fallbackId = resolved[Math.min(saved.index, resolved.length - 1)].actionId;
        target = buttons.find(function (node) {
          return node.dataset.vpId === fallbackId && node.dataset.vp === saved.action && !node.disabled;
        }) || buttons.find(function (node) { return node.dataset.vpId === fallbackId && !node.disabled; });
      }
      if (target) {
        try { target.focus({ preventScroll: true }); } catch (_) { target.focus(); }
      }
    }

    var panel = element('details', 'favp'); panel.open = true; panel.dataset.vpRoot = '';
    var summary = element('summary', 'favp-summary');
    var summaryText = element('span', 'favp-summary-text');
    summaryText.append(element('span', 'favp-eyebrow', 'VÍDEO · ACCIONES SELECCIONADAS'),
      element('strong', 'favp-heading', 'Selección y paquete de clips'));
    var summaryCount = element('span', 'favp-summary-count', '0 acciones');
    summary.append(summaryText, summaryCount); panel.append(summary);
    var body = element('div', 'favp-body'); panel.append(body);
    var note = element('p', 'favp-note', 'Clips MP4 separados, numerados y con índice. Hasta 20 acciones, cinco minutos en total y 128 MiB.');
    note.id = uid + '-limits'; body.append(note);
    var columns = element('div', 'favp-columns'); body.append(columns);

    var candidatesPanel = element('section', 'favp-panel');
    var candidatesHeading = element('h4', '', 'Acciones del vídeo actual');
    candidatesHeading.id = uid + '-candidates-heading';
    candidatesPanel.setAttribute('aria-labelledby', candidatesHeading.id);
    candidatesPanel.append(candidatesHeading);
    var sourceName = element('p', 'favp-source'); candidatesPanel.append(sourceName);
    var filterLabel = element('label', 'favp-label', 'Fase del juego');
    filterLabel.htmlFor = uid + '-filter';
    var phaseFilter = element('select', 'favp-select');
    phaseFilter.id = filterLabel.htmlFor; phaseFilter.dataset.vp = 'filter';
    var allOption = element('option', '', 'Todas las fases'); allOption.value = ''; phaseFilter.append(allOption);
    M.SECTIONS.forEach(function (section, index) {
      var option = element('option', '', String(index + 1).padStart(2, '0') + ' · ' + section.label);
      option.value = section.id; phaseFilter.append(option);
    });
    var otherOption = element('option', '', 'Sin clasificar'); otherOption.value = 'unclassified'; phaseFilter.append(otherOption);
    candidatesPanel.append(filterLabel, phaseFilter);
    var candidateCount = element('p', 'favp-count'); candidatesPanel.append(candidateCount);
    var candidateList = element('ul', 'favp-candidate-list');
    candidateList.setAttribute('aria-label', 'Acciones disponibles del vídeo actual'); candidatesPanel.append(candidateList);
    var candidateEmpty = element('p', 'favp-empty'); candidatesPanel.append(candidateEmpty);
    columns.append(candidatesPanel);

    var selectionPanel = element('section', 'favp-panel favp-selection');
    var selectionHeader = element('div', 'favp-section-head');
    var selectionHeading = element('h4', '', 'Orden de la selección');
    selectionHeading.id = uid + '-selection-heading';
    selectionPanel.setAttribute('aria-labelledby', selectionHeading.id);
    var duration = element('span', 'favp-duration'); selectionHeader.append(selectionHeading, duration);
    selectionPanel.append(selectionHeader);
    var selectionHelp = element('p', 'favp-selection-help', 'Usa Subir y Bajar para ordenar. Seleccionar una acción no cambia su revisión.');
    selectionPanel.append(selectionHelp);
    var queue = element('ol', 'favp-queue');
    queue.setAttribute('aria-label', 'Selección completa en orden de reproducción'); selectionPanel.append(queue);
    var queueEmpty = element('p', 'favp-empty', 'Añade las acciones que quieras revisar o incluir en el paquete.');
    selectionPanel.append(queueEmpty); columns.append(selectionPanel);

    var issueBox = element('div', 'favp-issues'); issueBox.id = uid + '-issues';
    var issueHeading = element('strong', '', 'Revisa la selección');
    var issueList = element('ul', ''); issueBox.append(issueHeading, issueList); body.append(issueBox);
    var availability = element('p', 'favp-availability'); availability.id = uid + '-availability'; body.append(availability);
    var controls = element('div', 'favp-controls');
    var playButton = button('play', 'Reproducir selección');
    var stopButton = button('stop', 'Detener selección');
    var prepareButton = button('prepare', 'Preparar paquete ZIP'); prepareButton.classList.add('favp-primary');
    playButton.setAttribute('aria-describedby', availability.id + ' ' + note.id);
    prepareButton.setAttribute('aria-describedby', availability.id + ' ' + issueBox.id + ' ' + note.id);
    controls.append(playButton, stopButton, prepareButton); body.append(controls);
    var playbackStatus = element('p', 'favp-playback');
    playbackStatus.setAttribute('role', 'status'); playbackStatus.setAttribute('aria-live', 'polite');
    body.append(playbackStatus);

    var exportArea = element('div', 'favp-export');
    var progressLabel = element('label', 'favp-label', 'Preparando paquete ZIP'); progressLabel.htmlFor = uid + '-progress';
    var progressLine = element('div', 'favp-progress-line');
    var progress = element('progress', ''); progress.id = progressLabel.htmlFor; progress.max = 1; progress.value = 0;
    var percent = element('span', 'favp-percent', '0 %'); progressLine.append(progress, percent);
    var cancelButton = button('cancel-export', 'Cancelar preparación');
    exportArea.append(progressLabel, progressLine, cancelButton); body.append(exportArea);
    var status = element('p', 'favp-status'); status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true'); body.append(status);
    var resultArea = element('div', 'favp-result');
    var resultInfo = element('p', '');
    var download = element('a', 'favp-btn favp-primary', 'Guardar paquete ZIP');
    download.dataset.vp = 'download'; resultArea.append(resultInfo, download); body.append(resultArea);
    container.append(panel);

    try { playlist = { actionIds: M.normalizeVideoPlaylist(options.playlist).actionIds.slice() }; }
    catch (error) { initialError = error.message || 'No se pudo leer la selección guardada.'; }

    function recompute() {
      if (initialError) { modelError = initialError; plan = null; resolved = []; return; }
      try {
        resolved = M.resolveVideoPlaylist(dossier());
        plan = M.playlistExportPlan(dossier());
        modelError = '';
      } catch (error) {
        resolved = []; plan = null;
        modelError = error.message || 'No se ha podido comprobar la selección.';
      }
    }
    function candidates() {
      if (!state.source) return [];
      return actions.filter(function (action) {
        var source = normalizedSource(M.clipSource(action));
        if (!M.hasClip(action) || !sameSource(source, state.source)) return false;
        var section = M.sectionForAction(action);
        return !filter || (filter === 'unclassified' ? !section : section === filter);
      });
    }
    function tags(action) {
      var node = element('div', 'favp-tags');
      node.append(element('span', 'favp-phase', sectionLabel(action)));
      var review = element('span', 'favp-review', reviewLabel(action));
      if (action.review === 'Observado por analista' || action.review === 'Contrastado por analista') review.classList.add('favp-reviewed');
      node.append(review); return node;
    }
    function range(action) {
      if (!M.hasClip(action)) return 'Intervalo pendiente de revisar';
      return fmt(action.start) + ' – ' + fmt(action.end) + ' · ' + fmt(M.seconds(action.end) - M.seconds(action.start));
    }
    function renderCandidates() {
      var available = candidates(), selected = new Set(playlist.actionIds), fragment = doc.createDocumentFragment();
      text(sourceName, state.source ? state.source.kind === 'local' ? state.source.name : 'Vídeo de YouTube vinculado' : 'Ningún vídeo vinculado');
      text(candidateCount, available.length + (available.length === 1 ? ' acción disponible' : ' acciones disponibles'));
      available.forEach(function (action, index) {
        var item = element('li', 'favp-candidate'), title = actionTitle(action);
        var content = element('div', 'favp-item-content');
        content.append(tags(action), element('strong', 'favp-action-title', title), element('span', 'favp-range', range(action)));
        var isSelected = selected.has(action.id);
        var add = button('add', isSelected ? 'Añadida' : 'Añadir', action.id,
          (isSelected ? 'Ya seleccionada: ' : 'Añadir: ') + title + ', acción ' + (index + 1) + ' de ' + available.length,
          isSelected || playlist.actionIds.length >= (M.MAX_ACTIONS || 500));
        add.setAttribute('aria-pressed', String(isSelected)); item.append(content, add); fragment.append(item);
      });
      candidateList.replaceChildren(fragment);
      hidden(candidateList, !available.length); hidden(candidateEmpty, Boolean(available.length));
      text(candidateEmpty, !state.source ? 'Vincula un vídeo en el visor para ver sus acciones. La selección guardada se conserva.' :
        filter ? 'No hay acciones de este vídeo en la fase elegida. Prueba otra fase.' :
          'Este vídeo aún no tiene acciones con un intervalo válido. Guarda una evidencia desde sus marcas.');
    }
    function rowIssue(row) {
      if (!row.action) return 'Esta acción ya no está disponible. Quita su referencia o recupera la evidencia.';
      if (row.issue === 'invalid_clip') return 'Revisa las marcas y la fuente de esta acción.';
      if (row.issue === 'non_local_source') return 'El paquete ZIP necesita el archivo local de esta acción.';
      if (state.source && !sameSource(normalizedSource(M.clipSource(row.action)), state.source)) return 'Esta acción pertenece a otro vídeo.';
      return '';
    }
    function renderQueue() {
      var fragment = doc.createDocumentFragment(); queueNodes.clear(); lastPlayingId = '';
      resolved.forEach(function (row, index) {
        var action = row.action, title = actionTitle(action), label = title + ', posición ' + (index + 1) + ' de ' + resolved.length;
        var item = element('li', 'favp-queue-item'); item.dataset.vpActionId = row.actionId;
        var number = element('span', 'favp-order', String(index + 1).padStart(2, '0')); number.setAttribute('aria-hidden', 'true');
        var content = element('div', 'favp-item-content');
        if (action) content.append(tags(action));
        content.append(element('strong', 'favp-action-title', title));
        content.append(element('span', 'favp-range', action ? range(action) : 'Referencia: ' + row.actionId));
        var warning = rowIssue(row);
        if (warning) { item.classList.add('favp-row-warning'); content.append(element('p', 'favp-row-issue', warning)); }
        var buttons = element('div', 'favp-row-buttons');
        buttons.append(button('up', 'Subir', row.actionId, 'Subir: ' + label, index === 0),
          button('down', 'Bajar', row.actionId, 'Bajar: ' + label, index === resolved.length - 1),
          button('remove', 'Quitar', row.actionId, 'Quitar: ' + label));
        item.append(number, content, buttons); fragment.append(item); queueNodes.set(row.actionId, item);
      });
      queue.replaceChildren(fragment); hidden(queue, !resolved.length); hidden(queueEmpty, Boolean(resolved.length));
      text(summaryCount, playlist.actionIds.length + (playlist.actionIds.length === 1 ? ' acción' : ' acciones'));
      text(duration, 'Total ' + fmt(plan ? plan.totalDuration : 0));
    }
    function renderIssues() {
      var messages = modelError ? [modelError] : [], seen = new Set();
      if (plan) plan.issues.forEach(function (issue) {
        if (issue.code !== 'empty_playlist' && !seen.has(issue.code)) { seen.add(issue.code); messages.push(issue.message); }
      });
      issueList.replaceChildren(); messages.forEach(function (message) { issueList.append(element('li', '', message)); });
      hidden(issueBox, !messages.length);
    }
    function renderLists(savedFocus) {
      var focus = savedFocus || rememberFocus();
      renderCandidates(); renderQueue(); renderIssues(); lastLock = null;
      updateControls(); restoreFocus(focus);
    }
    function updateStatus() {
      var message = state.exportMessage || localMessage;
      text(status, message); hidden(status, !message);
      var tone = state.exportMessage ? state.exportTone : localTone;
      status.dataset.tone = ['info', 'ok', 'warn', 'error'].includes(tone) ? tone : 'info';
    }
    function updateControls() {
      if (destroyed) return;
      var lock = locked(), validPlan = Boolean(plan && !plan.issues.length && plan.intervals.length);
      var matchingSource = validPlan && sameSource(normalizedSource(plan.source), state.source);
      var canUse = Boolean(validPlan && matchingSource && state.ready && !lock);
      if (lastLock !== lock) {
        panel.querySelectorAll('button[data-vp-id]').forEach(function (node) {
          disabled(node, lock || node.dataset.vpBaseDisabled === 'true');
        });
        disabled(phaseFilter, lock); lastLock = lock;
      }
      disabled(playButton, !canUse || Boolean(state.playing) || typeof options.onPlay !== 'function');
      disabled(prepareButton, !canUse || typeof options.onPrepare !== 'function');
      hidden(stopButton, !state.playing);
      disabled(stopButton, !state.playing || typeof options.onStop !== 'function');
      hidden(exportArea, !state.exportRunning);
      disabled(cancelButton, !state.exportRunning || typeof options.onCancelExport !== 'function');
      var progressValue = Number.isFinite(state.progress) ? Math.min(1, Math.max(0, state.progress)) : 0;
      if (progress.value !== progressValue) progress.value = progressValue;
      text(percent, Math.floor(progressValue * 100) + ' %');
      var unavailable = '';
      if (validPlan && !matchingSource) unavailable = 'Vincula en el visor el vídeo local de esta selección para reproducirla o preparar el paquete.';
      else if (validPlan && !state.ready) unavailable = 'Vuelve a elegir el archivo local en el visor para utilizar esta selección.';
      else if (!playlist.actionIds.length) unavailable = 'Añade al menos una acción para comenzar.';
      text(availability, unavailable); hidden(availability, !unavailable);
      var playingId = state.playing ? state.playingActionId || '' : '';
      if (playingId !== lastPlayingId) {
        var previous = queueNodes.get(lastPlayingId), current = queueNodes.get(playingId);
        if (previous) { previous.classList.remove('is-playing'); previous.removeAttribute('aria-current'); }
        if (current) { current.classList.add('is-playing'); current.setAttribute('aria-current', 'true'); }
        lastPlayingId = playingId;
      }
      var playingRow = resolved.find(function (row) { return row.actionId === playingId; });
      var playingIndex = playingRow ? resolved.indexOf(playingRow) + 1 : 0;
      text(playbackStatus, state.playing ? playingRow ? 'Reproduciendo ' + playingIndex + ' de ' + resolved.length + ': ' + actionTitle(playingRow.action) : 'Reproduciendo selección…' : '');
      hidden(playbackStatus, !state.playing);
      var result = state.result;
      // The viewer owns invalidation and URL lifetime; unrelated action edits
      // or phase filters must not hide a ZIP it still considers valid.
      var validResult = Boolean(result && !state.exportRunning &&
        typeof result.url === 'string' && /^blob:[^\s]+$/.test(result.url) &&
        typeof result.filename === 'string' && /\.zip$/i.test(result.filename) &&
        Number.isSafeInteger(result.count) && result.count > 0 && Number.isFinite(result.totalDuration));
      hidden(resultArea, !validResult);
      if (validResult) {
        if (download.getAttribute('href') !== result.url) download.setAttribute('href', result.url);
        if (download.download !== result.filename) download.download = result.filename;
        text(resultInfo, result.count + (result.count === 1 ? ' clip preparado' : ' clips preparados') + ' · ' + fmt(result.totalDuration));
      } else { download.removeAttribute('href'); download.removeAttribute('download'); }
      updateStatus();
    }

    async function changeSelection(ids) {
      if (destroyed || locked()) return;
      var next, changed = false, focus = rememberFocus();
      try { next = M.normalizeVideoPlaylist({ actionIds: ids }); }
      catch (error) { notice(error.message || 'No se pudo cambiar la selección.', 'error', true); return; }
      saving = true; updateControls();
      try {
        var accepted = typeof options.onPlaylistChange === 'function'
          ? await options.onPlaylistChange({ actionIds: next.actionIds.slice() }) : true;
        if (destroyed) return;
        if (accepted === false) { notice('No se pudo guardar el cambio. La selección anterior se conserva.', 'error', true); return; }
        playlist = { actionIds: next.actionIds.slice() };
        state.result = null; localMessage = ''; changed = true; recompute();
      } catch (error) {
        notice(error.message || 'No se pudo guardar el cambio. La selección anterior se conserva.', 'error', true);
      } finally {
        saving = false;
        if (!destroyed) {
          if (changed) renderLists(focus);
          else { updateControls(); restoreFocus(focus); }
        }
      }
    }
    function run(action) {
      if (locked()) return;
      var fresh;
      try { fresh = M.playlistExportPlan(dossier()); }
      catch (error) { notice(error.message || 'No se pudo comprobar la selección.', 'error', true); return; }
      if (fresh.issues.length) { notice(fresh.issues[0].message, 'warn', true); return; }
      if (!state.ready || !sameSource(normalizedSource(fresh.source), state.source)) {
        notice('Vincula el vídeo local de la selección antes de continuar.', 'warn', true); return;
      }
      var callback = action === 'play' ? options.onPlay : options.onPrepare;
      if (typeof callback !== 'function' || (action === 'play' && state.playing)) return;
      notice('', 'info', false);
      try {
        var result = callback(fresh);
        if (result && typeof result.catch === 'function') result.catch(function (error) {
          notice(error.message || 'No se pudo completar la operación.', 'error', true);
        });
      } catch (error) { notice(error.message || 'No se pudo completar la operación.', 'error', true); }
    }
    function onClick(event) {
      var target = event.target.closest && event.target.closest('[data-vp]');
      if (!target || !panel.contains(target) || target.disabled || target.dataset.vp === 'download') return;
      var action = target.dataset.vp, id = target.dataset.vpId;
      if (action === 'stop' || action === 'cancel-export') {
        var callback = action === 'stop' ? options.onStop : options.onCancelExport;
        if (typeof callback === 'function') {
          try {
            var stopped = callback();
            if (stopped && typeof stopped.catch === 'function') stopped.catch(function (error) {
              notice(error.message || 'No se pudo detener la operación.', 'error', true);
            });
          } catch (error) { notice(error.message || 'No se pudo detener la operación.', 'error', true); }
        }
        return;
      }
      if (locked()) return;
      if (action === 'play' || action === 'prepare') { run(action); return; }
      if (!['add', 'up', 'down', 'remove'].includes(action)) return;
      var ids = playlist.actionIds.slice(), index = ids.indexOf(id);
      if (action === 'add') {
        if (index >= 0 || !candidates().some(function (row) { return row.id === id; })) return;
        ids.push(id);
      } else if (index < 0) return;
      else if (action === 'remove') ids.splice(index, 1);
      else {
        var next = action === 'up' ? index - 1 : index + 1;
        if (next < 0 || next >= ids.length) return;
        ids[index] = ids[next]; ids[next] = id;
      }
      void changeSelection(ids);
    }
    function onChange(event) {
      if (event.target !== phaseFilter || locked()) return;
      filter = phaseFilter.value; renderCandidates(); lastLock = null; updateControls();
    }
    panel.addEventListener('click', onClick); panel.addEventListener('change', onChange);
    recompute(); renderLists();

    return {
      refresh: function (nextActions) {
        if (destroyed) return;
        var next = Array.isArray(nextActions) ? nextActions.slice() : [], nextSignature = signature(next);
        actions = next;
        if (nextSignature === actionSignature) return;
        actionSignature = nextSignature; recompute(); renderLists();
      },
      setState: function (next) {
        if (destroyed || !next || typeof next !== 'object') return;
        var sourceChanged = false;
        Object.keys(state).forEach(function (key) {
          if (!Object.prototype.hasOwnProperty.call(next, key)) return;
          if (key === 'source') {
            state.source = normalizedSource(next.source);
            var nextSignature = signature(state.source);
            sourceChanged = nextSignature !== sourceSignature; sourceSignature = nextSignature;
          } else state[key] = next[key];
        });
        if (sourceChanged) renderLists(); else updateControls();
      },
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        panel.removeEventListener('click', onClick); panel.removeEventListener('change', onChange);
        queueNodes.clear(); panel.remove();
      }
    };
  }

  root.FA360VideoPlaylist = Object.freeze({ mount: mount });
}(typeof window !== 'undefined' ? window : globalThis));
