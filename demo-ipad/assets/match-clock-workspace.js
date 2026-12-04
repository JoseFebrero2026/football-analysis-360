/* Manual match-clock calibration. This component handles metadata only;
 * media playback and the canonical video marks remain owned by the viewer. */
(function (root) {
  'use strict';
  var sequence = 0;

  function mount(container, options) {
    if (!container || !options || !options.model) throw new Error('El reloj del partido necesita el modelo de datos y un contenedor.');
    var M = options.model, doc = container.ownerDocument, uid = 'famc-' + (++sequence);
    var destroyed = false, saving = false, state = {}, clock = null, sourceKey = null;
    var clockSignature = null, rawClockIdentity, cachedSegments = [], editingId = '', draftSourceKey = '', modelError = '';
    var listButtons = [], mutableControls = [];

    function element(tag, cls, value) {
      var node = doc.createElement(tag);
      if (cls) node.className = cls;
      if (value !== undefined) node.textContent = value;
      return node;
    }
    function text(node, value) { if (node.textContent !== value) node.textContent = value; }
    function disable(node, value) { if (node.disabled !== value) node.disabled = value; }
    function copy(value) { return JSON.parse(JSON.stringify(value)); }
    function fmt(value) { return M.formatTime(value) || '00:00'; }
    function period(id) { return M.MATCH_PERIODS.find(function (item) { return item.id === id; }); }
    function periodLabel(id) { var item = period(id); return item ? item.label : 'Periodo desconocido'; }
    function key(value) { try { return value ? M.matchClockSourceKey(value) : ''; } catch (_) { return ''; } }
    function editable() { return Boolean(state.source && state.ready && Number.isFinite(state.duration) && state.duration > 0 && !state.busy && !saving && !modelError); }
    function button(action, label, cls, ariaLabel) {
      var node = element('button', 'famc-btn' + (cls ? ' ' + cls : ''), label);
      node.type = 'button'; node.dataset.mc = action;
      if (ariaLabel) node.setAttribute('aria-label', ariaLabel);
      mutableControls.push(node); return node;
    }
    function field(parent, name, label, type, placeholder) {
      var wrap = element('div', 'famc-field'), caption = element('label', 'famc-label', label);
      caption.htmlFor = uid + '-' + name;
      var input = element(type === 'select' ? 'select' : 'input', 'famc-input');
      input.id = caption.htmlFor; input.dataset.mcField = name;
      if (type !== 'select') {
        input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false;
        input.maxLength = 24; input.placeholder = placeholder || '';
      } else {
        M.MATCH_PERIODS.forEach(function (item) {
          var option = element('option', '', item.label); option.value = item.id; input.append(option);
        });
      }
      wrap.append(caption, input); parent.append(wrap); mutableControls.push(input);
      return { wrap: wrap, input: input };
    }
    function notice(message, tone, forward) {
      text(status, message || ''); status.dataset.tone = tone || 'info'; status.hidden = !message;
      if (forward && typeof options.onNotice === 'function') options.onNotice(message, tone || 'info');
    }
    function currentEntry() {
      if (!clock || !state.source) return null;
      return clock.sources.find(function (entry) { return key(entry.source) === sourceKey; }) || null;
    }
    function currentSegments() { return cachedSegments; }
    function refreshLookup() {
      var entry = currentEntry();
      cachedSegments = entry ? entry.segments.slice().sort(function (a, b) { return a.videoStart - b.videoStart; }) : [];
    }

    var panel = element('details', 'famc'); panel.open = true; panel.dataset.mcRoot = '';
    var summary = element('summary', 'famc-summary');
    var summaryText = element('span', 'famc-summary-text');
    summaryText.append(element('span', 'famc-eyebrow', 'VÍDEO · TIEMPO DE PARTIDO'),
      element('strong', 'famc-heading', 'Reloj del partido'));
    var live = element('span', 'famc-live', 'Sin sincronizar');
    // Deliberately not a live region: announcing every video frame obscures controls.
    summary.append(summaryText, live); panel.append(summary);
    var body = element('div', 'famc-body'); panel.append(body);
    var availability = element('p', 'famc-note'); body.append(availability);

    var search = element('section', 'famc-search');
    var searchHeading = element('h4', '', 'Buscar por minuto'); searchHeading.id = uid + '-search-title';
    search.setAttribute('aria-labelledby', searchHeading.id); search.append(searchHeading);
    var searchFields = element('div', 'famc-search-fields');
    var searchPeriod = field(searchFields, 'search-period', 'Periodo', 'select').input;
    var searchStart = field(searchFields, 'search-start', 'Inicio en el partido', 'text', 'Ej.: 23:15').input;
    var searchEnd = field(searchFields, 'search-end', 'Final en el partido (opcional)', 'text', 'Ej.: 23:30').input;
    search.append(searchFields);
    var searchHelp = element('p', 'famc-small', 'Escribe minutos y segundos. Para el añadido: 45+02:15 o 90+03:10.');
    searchHelp.id = uid + '-search-help'; searchStart.setAttribute('aria-describedby', searchHelp.id); searchEnd.setAttribute('aria-describedby', searchHelp.id);
    search.append(searchHelp);
    var searchButtons = element('div', 'famc-buttons');
    var seekButton = button('seek', 'Ir al inicio'), rangeButton = button('range', 'Usar como marcas', 'famc-primary');
    searchButtons.append(seekButton, rangeButton); search.append(searchButtons); body.append(search);

    var calibration = element('details', 'famc-calibration');
    var calibrationSummary = element('summary', '', 'Sincronizar un tramo'); calibration.append(calibrationSummary);
    var calibrationBody = element('div', 'famc-calibration-body'); calibration.append(calibrationBody);
    var draftHeading = element('h4', '', 'Nuevo tramo continuo'); calibrationBody.append(draftHeading);
    calibrationBody.append(element('p', 'famc-note', 'Define el inicio y el final de un tramo continuo del vídeo, e indica el reloj del partido al inicio. Crea otro tramo tras un corte de grabación y deja el descanso fuera.'));
    var calibrationFields = element('div', 'famc-calibration-fields');
    var calibrationPeriod = field(calibrationFields, 'calibration-period', 'Periodo del tramo', 'select').input;
    var matchStart = field(calibrationFields, 'match-start', 'Reloj del partido al inicio', 'text', 'Ej.: 00:00').input;
    var videoStartField = field(calibrationFields, 'video-start', 'Inicio en el vídeo', 'text', '00:00.000');
    var videoEndField = field(calibrationFields, 'video-end', 'Final en el vídeo', 'text', '00:00.000');
    var videoStart = videoStartField.input, videoEnd = videoEndField.input;
    videoStartField.wrap.append(button('capture-start', 'Tomar posición actual', '', 'Tomar la posición actual como inicio del tramo'));
    videoEndField.wrap.append(button('capture-end', 'Tomar posición actual', '', 'Tomar la posición actual como final del tramo'));
    calibrationBody.append(calibrationFields);
    var preview = element('p', 'famc-preview'); calibrationBody.append(preview);
    var calibrationButtons = element('div', 'famc-buttons');
    var saveButton = button('save', 'Guardar tramo continuo', 'famc-primary');
    var cancelButton = button('cancel', 'Cancelar edición'); cancelButton.hidden = true;
    calibrationButtons.append(saveButton, cancelButton); calibrationBody.append(calibrationButtons); body.append(calibration);

    var listSection = element('section', 'famc-saved');
    var listHead = element('div', 'famc-section-head');
    var listHeading = element('h4', '', 'Tramos de este vídeo'); listHeading.id = uid + '-saved-title';
    var count = element('span', 'famc-count'); listHead.append(listHeading, count);
    listSection.setAttribute('aria-labelledby', listHeading.id); listSection.append(listHead);
    var list = element('ul', 'famc-list'); list.setAttribute('aria-label', 'Tramos sincronizados del vídeo actual'); listSection.append(list);
    var empty = element('p', 'famc-empty', 'Aún no hay tramos sincronizados para este vídeo.'); listSection.append(empty); body.append(listSection);
    var status = element('p', 'famc-status'); status.hidden = true;
    status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); status.setAttribute('aria-atomic', 'true'); body.append(status);
    body.append(element('p', 'famc-footnote', 'La sincronización se guarda con el dossier. Ajustar el reloj conserva las posiciones de las acciones y los recortes existentes.'));
    container.append(panel);

    function clearDraft() {
      editingId = ''; draftSourceKey = sourceKey || '';
      calibrationPeriod.value = M.MATCH_PERIODS[0].id;
      matchStart.value = ''; videoStart.value = ''; videoEnd.value = '';
      text(draftHeading, 'Nuevo tramo continuo'); text(saveButton, 'Guardar tramo continuo'); cancelButton.hidden = true;
      updatePreview();
    }
    function updatePreview() {
      var p = calibrationPeriod.value;
      var start = M.seconds(videoStart.value.trim()), end = M.seconds(videoEnd.value.trim());
      var match = M.parseMatchTime(matchStart.value.trim(), p);
      if (start !== null && end !== null && end > start && match !== null) {
        text(preview, periodLabel(p) + ' · partido ' + M.formatMatchTime(match, p) + ' – ' +
          M.formatMatchTime(Math.round((match + end - start) * 1000) / 1000, p) +
          ' · vídeo ' + fmt(start) + ' – ' + fmt(end));
      } else text(preview, 'Completa los dos límites del vídeo y el reloj del partido al inicio.');
    }
    function renderList() {
      var focused = doc.activeElement, focusId = focused && focused.dataset && focused.dataset.mcId;
      var focusAction = focusId && focused.dataset.mc;
      listButtons = [];
      var segments = currentSegments(), fragment = doc.createDocumentFragment();
      segments.slice().sort(function (a, b) { return a.videoStart - b.videoStart; }).forEach(function (segment) {
        var row = element('li', 'famc-segment'), info = element('div', 'famc-segment-info');
        var endClock = Math.round((segment.matchStart + segment.videoEnd - segment.videoStart) * 1000) / 1000;
        info.append(element('strong', '', periodLabel(segment.period) + ' · ' + M.formatMatchTime(segment.matchStart, segment.period) + ' – ' + M.formatMatchTime(endClock, segment.period)),
          element('span', '', 'Vídeo ' + fmt(segment.videoStart) + ' – ' + fmt(segment.videoEnd)));
        var controls = element('div', 'famc-segment-buttons');
        ['edit', 'remove'].forEach(function (action) {
          var control = element('button', 'famc-btn', action === 'edit' ? 'Editar' : 'Quitar');
          control.type = 'button'; control.dataset.mc = action; control.dataset.mcId = segment.id;
          control.setAttribute('aria-label', (action === 'edit' ? 'Editar' : 'Quitar') + ' sincronización de ' + periodLabel(segment.period) + ', vídeo ' + fmt(segment.videoStart) + ' a ' + fmt(segment.videoEnd));
          control.disabled = !editable(); listButtons.push(control); controls.append(control);
        });
        row.append(info, controls); fragment.append(row);
      });
      list.replaceChildren(fragment); list.hidden = !segments.length; empty.hidden = Boolean(segments.length);
      text(count, segments.length + (segments.length === 1 ? ' tramo' : ' tramos'));
      if (focusId) {
        var restore = listButtons.find(function (node) { return node.dataset.mcId === focusId && node.dataset.mc === focusAction; });
        if (restore && !restore.disabled) restore.focus({ preventScroll: true });
      }
    }
    function updateControls() {
      var locked = !editable();
      mutableControls.forEach(function (node) { disable(node, locked); });
      listButtons.forEach(function (node) { disable(node, locked); });
      var noSegments = !currentSegments().length;
      disable(seekButton, locked || noSegments); disable(rangeButton, locked || noSegments);
    }
    function update() {
      if (destroyed) return;
      try {
        state = options.getPlayback() || {};
        var nextKey = key(state.source), nextClock = options.getClock();
        // Host replaces the clock snapshot after a successful metadata change.
        // Never clone/validate all sources again for each animation frame.
        var nextSignature = nextClock === rawClockIdentity && clock !== null ? clockSignature : JSON.stringify(nextClock || null);
        var changed = nextSignature !== clockSignature;
        if (changed || clock === null) {
          clock = M.normalizeMatchClock(nextClock); clockSignature = nextSignature;
        }
        rawClockIdentity = nextClock;
        modelError = '';
        if (sourceKey !== nextKey) {
          sourceKey = nextKey; refreshLookup(); clearDraft(); searchStart.value = ''; searchEnd.value = '';
          searchPeriod.value = M.MATCH_PERIODS[0].id;
          notice(''); changed = true; calibration.open = !currentSegments().length;
        }
        if (changed) { refreshLookup(); renderList(); }
        var position = null, videoTime = M.seconds(state.time);
        if (state.source && state.ready && videoTime !== null) {
          for (var i = cachedSegments.length - 1; i >= 0; i--) {
            var candidate = cachedSegments[i];
            if (videoTime >= candidate.videoStart && videoTime <= candidate.videoEnd) { position = candidate; break; }
          }
        }
        var liveLabel = position ? M.formatMatchTime(Math.floor(position.matchStart + videoTime - position.videoStart), position.period) : '';
        var liveText = position ? periodLabel(position.period) + ' · ' + liveLabel :
          state.source && !state.ready ? 'Vídeo sin abrir' : 'Sin sincronizar en este punto';
        text(live, liveText); live.dataset.synced = position ? 'true' : 'false';
        text(availability, !state.source ? 'Abre un vídeo para sincronizar su reloj con el partido.' :
          !state.ready ? 'Los tramos están guardados. Abre o vuelve a vincular el vídeo para utilizarlos.' :
          !Number.isFinite(state.duration) || state.duration <= 0 ? 'Espera a que el vídeo informe de su duración para utilizar el reloj.' :
          state.busy ? 'Espera a que termine la operación del vídeo.' :
          'Busca por el minuto del partido dentro de los tramos que hayas sincronizado.');
      } catch (error) {
        modelError = error.message || 'No se ha podido leer la sincronización.';
        text(live, 'Reloj no disponible'); text(availability, modelError); live.dataset.synced = 'false';
      }
      updateControls();
    }
    function commit(next, message) {
      try {
        var normalized = M.normalizeMatchClock(next);
        saving = true; updateControls();
        if (options.onChange(normalized) === false) {
          notice('No se pudo guardar la sincronización. Conserva el borrador y vuelve a intentarlo.', 'error', true);
          return false;
        }
        notice(message, 'ok', true); return true;
      } catch (error) {
        notice(error.message || 'Revisa los tiempos de la sincronización.', 'warn', true); return false;
      } finally { saving = false; update(); }
    }
    function saveDraft() {
      if (!editable() || draftSourceKey !== sourceKey) return;
      var from = M.seconds(videoStart.value.trim()), to = M.seconds(videoEnd.value.trim());
      var match = M.parseMatchTime(matchStart.value.trim(), calibrationPeriod.value);
      if (from === null || to === null || to <= from) { notice('Indica un inicio y un final válidos del vídeo, con el final posterior al inicio.', 'warn'); return; }
      if (match === null) { notice('Escribe el reloj del partido como minutos:segundos y comprueba el periodo. Para el añadido puedes usar 45+02:15.', 'warn'); return; }
      if (!Number.isFinite(state.duration) || state.duration <= 0 || from >= state.duration || to > state.duration + 0.001) {
        notice('El tramo debe quedar dentro de la duración del vídeo abierto.', 'warn'); return;
      }
      var next = copy(clock), entry = next.sources.find(function (item) { return key(item.source) === sourceKey; });
      if (!entry) { entry = { source: copy(state.source), segments: [] }; next.sources.push(entry); }
      var segment = { id: editingId || M.createId('sync'), period: calibrationPeriod.value, videoStart: from, videoEnd: to, matchStart: match };
      var existing = editingId ? entry.segments.findIndex(function (item) { return item.id === editingId; }) : -1;
      if (editingId && existing < 0) { notice('Este tramo ya no está disponible. Inicia una nueva sincronización.', 'warn'); return; }
      if (existing >= 0) segment = Object.assign({}, entry.segments[existing], segment);
      if (existing >= 0) entry.segments[existing] = segment; else entry.segments.push(segment);
      if (commit(next, 'Tramo sincronizado. Las posiciones de las acciones guardadas se conservan.')) clearDraft();
    }
    function editSegment(id) {
      var segment = currentSegments().find(function (item) { return item.id === id; });
      if (!segment) return;
      editingId = id; draftSourceKey = sourceKey; calibrationPeriod.value = segment.period;
      videoStart.value = fmt(segment.videoStart); videoEnd.value = fmt(segment.videoEnd);
      matchStart.value = M.formatMatchTime(segment.matchStart, segment.period);
      text(draftHeading, 'Editar tramo continuo'); text(saveButton, 'Guardar cambios del tramo'); cancelButton.hidden = false;
      calibration.open = true; updatePreview();
      calibration.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); matchStart.focus({ preventScroll: true });
    }
    function removeSegment(id) {
      var next = copy(clock), entry = next.sources.find(function (item) { return key(item.source) === sourceKey; });
      if (!entry || !entry.segments.some(function (item) { return item.id === id; })) return;
      entry.segments = entry.segments.filter(function (item) { return item.id !== id; });
      if (!entry.segments.length) next.sources = next.sources.filter(function (item) { return item !== entry; });
      if (commit(next, 'Sincronización retirada. Las acciones y sus marcas de vídeo se conservan.')) {
        if (editingId === id) clearDraft();
        if (!listButtons.some(function (node) { return node === doc.activeElement; })) calibrationSummary.focus({ preventScroll: true });
      }
    }
    function searchAction(useRange) {
      var p = searchPeriod.value, from = M.parseMatchTime(searchStart.value.trim(), p);
      var to = useRange ? M.parseMatchTime(searchEnd.value.trim(), p) : null;
      if (from === null || useRange && (to === null || to <= from)) {
        notice(useRange ? 'Indica un inicio y un final válidos del partido, con el final posterior al inicio.' : 'Indica el minuto y los segundos del partido, por ejemplo 23:15.', 'warn'); return;
      }
      var first = M.matchClockToVideo(clock, state.source, p, from);
      if (!first) { notice('Ese minuto no está cubierto por un tramo de este periodo y vídeo. Revisa o añade su sincronización.', 'warn'); return; }
      if (!useRange) {
        if (first.videoTime > state.duration) { notice('Ese minuto queda fuera de la duración del vídeo abierto. Revisa su sincronización.', 'warn'); return; }
        if (options.onSeek(first.videoTime) !== false) notice(periodLabel(p) + ' · ' + first.label + ' corresponde a ' + fmt(first.videoTime) + ' del vídeo.', 'ok');
        update(); return;
      }
      // Convert both endpoints with one segment. A boundary instant can also
      // belong to the following segment, which must not redirect this range.
      var candidates = currentSegments().filter(function (segment) {
        var end = Math.round((segment.matchStart + segment.videoEnd - segment.videoStart) * 1000) / 1000;
        return segment.period === p && from >= segment.matchStart && to <= end;
      });
      var selected = candidates.length === 1 ? candidates[0] : null;
      var startVideo = selected ? Math.round((selected.videoStart + from - selected.matchStart) * 1000) / 1000 : null;
      var endVideo = selected ? Math.round((selected.videoStart + to - selected.matchStart) * 1000) / 1000 : null;
      var range = selected && M.matchClockRange(clock, state.source, startVideo, endVideo);
      if (!range || range.period !== p || endVideo > state.duration || Math.abs(range.start - from) > 0.001 || Math.abs(range.end - to) > 0.001) {
        notice('El intervalo debe quedar completo dentro de un mismo tramo continuo. No puede atravesar un descanso ni un corte.', 'warn'); return;
      }
      if (options.onRange(startVideo, endVideo) !== false) {
        notice('Marcas de vídeo preparadas: ' + fmt(startVideo) + ' – ' + fmt(endVideo) + '. Ya puedes reproducir el tramo o crear la acción.', 'ok');
      }
      update();
    }
    function onClick(event) {
      var target = event.target.closest('[data-mc]');
      if (!target || !panel.contains(target) || destroyed) return;
      update(); if (!editable() || target.disabled) return;
      var action = target.dataset.mc;
      if (action === 'save') saveDraft();
      else if (action === 'edit') editSegment(target.dataset.mcId);
      else if (action === 'remove') removeSegment(target.dataset.mcId);
      else if (action === 'cancel') clearDraft();
      else if (action === 'seek' || action === 'range') searchAction(action === 'range');
      else if (action === 'capture-start' || action === 'capture-end') {
        if (!Number.isFinite(state.time) || state.time < 0) return;
        var value = Math.round(Math.min(state.time, state.duration) * 1000) / 1000;
        if (options.onSeek(value) === false) return;
        (action === 'capture-start' ? videoStart : videoEnd).value = fmt(value); draftSourceKey = sourceKey;
        updatePreview(); notice((action === 'capture-start' ? 'Inicio del tramo' : 'Final del tramo') + ' situado en ' + fmt(value) + ' del vídeo.', 'info');
      }
    }
    function onInput(event) {
      if (destroyed || !event.target.dataset.mcField) return;
      if (calibration.contains(event.target)) updatePreview();
    }
    panel.addEventListener('click', onClick); panel.addEventListener('input', onInput); panel.addEventListener('change', onInput);
    update();
    return {
      update: update,
      destroy: function () {
        if (destroyed) return;
        destroyed = true;
        panel.removeEventListener('click', onClick); panel.removeEventListener('input', onInput); panel.removeEventListener('change', onInput);
        panel.remove(); listButtons = []; mutableControls = [];
      }
    };
  }
  root.FA360MatchClockWorkspace = { mount: mount };
}(typeof window !== 'undefined' ? window : globalThis));
