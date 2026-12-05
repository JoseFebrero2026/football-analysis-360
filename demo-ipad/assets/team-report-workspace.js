(function () {
  'use strict';
  var M = window.FA360TeamReportModel;
  var host = document.getElementById('fu-view-rival');
  if (!host) return;
  if (!M) {
    host.innerHTML = '<div role="alert">No se ha podido cargar el modelo del informe. Los respaldos anteriores no se han modificado.</div>';
    return;
  }
  var KEY = 'FA360_RIVAL_VIDEO_ANALYSIS_V2';
  var LEGACY_KEYS = ['FA360_RIVAL_VIDEO_ANALYSIS_V1', 'FA360_WEB_PREVIEW_RIVAL_VIDEO_V1'];
  var LARGE_IMPORT_THRESHOLD = 10 * 1024 * 1024;
  var MAX_IMAGE = 600 * 1024;
  var SECTIONS = M.SECTIONS;
  var BLOCK_STATUS = { pending: 'Pendiente', partial: 'Parcial', reviewed: 'Revisado' };
  var REVIEW = ['Pendiente', 'Reportado por fuente', 'Observado por analista', 'Contrastado por analista', 'Indicación del analista', 'Propuesta'];
  var oldPanel = document.getElementById('fu-evidence-panel');
  var referencePanel = oldPanel ? oldPanel.cloneNode(true) : null;
  if (referencePanel) {
    referencePanel.removeAttribute('id');
    referencePanel.hidden = false;
    referencePanel.querySelectorAll('button').forEach(function (b) { b.remove(); });
    referencePanel.querySelectorAll('[id]').forEach(function (el) { el.removeAttribute('id'); });
  }
  var legacyVisible = {};
  ['own', 'name', 'comp', 'date', 'official', 'primaryvideo', 'context'].forEach(function (k) {
    var el = document.getElementById('fu-rival-' + k);
    if (el) legacyVisible[k] = el.value;
  });
  var state;
  var tab = 'evidence';
  var editId = '';
  var filter = { section: '', text: '', review: '' };
  var pendingPlanAction = '';
  var storageOK = false;
  var storageBlocked = false;
  var recoveryRaw = '';
  var storageMessage = '';
  var startupMessage = '';
  var notice = '';
  var noticeTone = 'info';
  var imageBusy = false;
  var videoWorkspaceHandle = null;
  var videoGeneration = 0;
  var liveCandidates = null;
  var liveCandidateVisible = 80;

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function id() { return M.createId ? M.createId() : Date.now() + '-' + Math.random().toString(36).slice(2, 10); }
  function section(key) { return SECTIONS.find(function (s) { return s.id === key; }); }
  function sectionLabel(key) { var s = section(key); return s ? s.label : 'Sin clasificar'; }
  function dossier() { return state.dossiers.find(function (d) { return d.id === state.selected; }) || state.dossiers[0]; }
  function actionById(actionId, d) { return (d || dossier()).actions.find(function (a) { return a.id === actionId; }); }
  function actionSection(a) { return M.sectionForAction(a); }
  function observationLabel(review) {
    if (review === 'Reportado por fuente') return 'Contenido reportado por la fuente';
    if (review === 'Indicación del analista') return 'Indicación del analista';
    if (review === 'Propuesta') return 'Propuesta del analista';
    if (review === 'Observado por analista' || review === 'Contrastado por analista') return 'Hecho observado';
    return 'Contenido / hecho pendiente de revisión';
  }
  function reviewError(a, review) {
    if ((review === 'Observado por analista' || review === 'Contrastado por analista') && !clip(a)) return 'Para marcar la evidencia como observada o contrastada, completa un intervalo de vídeo válido.';
    if (review === 'Reportado por fuente' && !cleanURL(a.extraurl)) return 'Para usar «Reportado por fuente», enlaza la fuente documental de esta evidencia.';
    return '';
  }
  function reviewOptions(current, withAll) {
    var values = REVIEW.slice();
    dossier().actions.forEach(function (a) { if (a.review && !values.includes(a.review)) values.push(a.review); });
    if (current && !values.includes(current)) values.push(current);
    return (withAll ? option('', 'Todas', current) : '') + values.map(function (value) { return option(value, value + (REVIEW.includes(value) ? '' : ' · conservado'), current); }).join('');
  }
  function clip(a) { return M.hasClip(a); }
  function sec(value) { return M.seconds(value); }
  function cleanURL(value) { try { return M.cleanURL(value) || ''; } catch (_) { return ''; } }
  // Match the model's urlText policy: keep incomplete drafts, reject an explicit
  // non-HTTP(S) scheme before it can enter persisted state. Links still use cleanURL.
  function acceptURLDraft(target, previous) {
    var compact = String(target.value == null ? '' : target.value).replace(/[\u0000-\u0020\u007f]/g, '');
    var scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
    if (scheme && !/^https?$/i.test(scheme[1])) {
      target.value = String(previous == null ? '' : previous);
      note('Solo se permiten direcciones http o https. Se ha conservado el valor anterior del campo.', 'warn');
      return false;
    }
    return true;
  }
  function videoId(value) { try { return M.youtube(value); } catch (_) { return null; } }
  function videoLink(a) {
    var source = M.clipSource(a);
    if (!source || source.kind !== 'youtube') return '';
    var vid = videoId(source.url);
    return vid ? 'https://www.youtube.com/watch?v=' + encodeURIComponent(vid) + (sec(a.start) !== null ? '&t=' + sec(a.start) + 's' : '') : '';
  }
  function time(value) {
    var n = sec(value);
    if (n === null) return '—';
    return M.formatTime ? M.formatTime(n) : String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(Math.floor(n % 60)).padStart(2, '0');
  }
  function nameOf(d) { return (d.own || 'Equipo propio') + ' → ' + (d.name || 'Rival por identificar') + (d.date ? ' · ' + d.date : ''); }
  function fileName(value) {
    return String(value || 'sin_identificar').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-zA-Z0-9_-]+/g, '_').slice(0, 85);
  }
  function links(a) {
    var out = '';
    if (a.media && a.media.kind === 'local') out += '<span class="fatw-local-reference">Vídeo local · ' + esc(a.media.name) + (clip(a) ? ' · ' + esc(time(a.start)) + '–' + esc(time(a.end)) : '') + '</span>';
    if (videoLink(a)) out += '<a href="' + esc(videoLink(a)) + '" target="_blank" rel="noopener noreferrer">YouTube' + (clip(a) ? ' · ' + esc(time(a.start)) + '–' + esc(time(a.end)) : '') + '</a>';
    if (cleanURL(a.extraurl)) out += '<a href="' + esc(cleanURL(a.extraurl)) + '" target="_blank" rel="noopener noreferrer">Fuente documental</a>';
    return out;
  }
  function note(message, tone) {
    notice = message;
    noticeTone = tone || 'info';
    var node = host.querySelector('#fatw-notice');
    if (node) { node.textContent = notice; node.dataset.tone = noticeTone; node.hidden = !notice; }
  }
  function storedDisplay() {
    var el = host.querySelector('#fatw-storage');
    if (el) { el.textContent = storageMessage; el.dataset.tone = storageOK ? 'ok' : 'error'; }
  }
  function persist() {
    state.schema = M.SCHEMA;
    try {
      if (storageBlocked) throw new Error('El respaldo anterior no legible se conserva sin sobrescribir.');
      localStorage.setItem(KEY, JSON.stringify(state));
      storageOK = true;
      storageMessage = 'Cambios guardados en este navegador · respaldo JSON disponible';
    } catch (error) {
      storageOK = false;
      storageMessage = storageBlocked
        ? 'Guardado detenido: el almacenamiento anterior no se ha sobrescrito. Descarga los datos de esta sesión.'
        : 'No guardado en el navegador: almacenamiento no disponible o cuota agotada. Los cambios siguen en esta sesión; descarga el respaldo JSON.';
    }
    storedDisplay();
    return storageOK;
  }
  function load() {
    var raw;
    try {
      raw = localStorage.getItem(KEY);
      if (raw) {
        try { state = M.migrateWorkspace(JSON.parse(raw)); }
        catch (error) {
          recoveryRaw = raw; storageBlocked = true;
          startupMessage = 'No se pudo leer el respaldo V2: ' + error.message + '. Se conserva intacto; puedes descargarlo para recuperarlo.';
        }
      }
      if (!state && !storageBlocked) {
        var migrated = 0;
        LEGACY_KEYS.forEach(function (key) {
          var old = localStorage.getItem(key);
          if (!old) return;
          try {
            var incoming = M.migrateWorkspace(JSON.parse(old));
            state = state ? M.mergeWorkspaces(state, incoming) : incoming;
            migrated++;
          } catch (error) {
            startupMessage += (startupMessage ? ' ' : '') + 'No se pudo migrar ' + key + ': ' + error.message + '. Su contenido sigue intacto.';
          }
        });
        if (migrated) startupMessage = 'Informes anteriores recuperados en V2. Los respaldos V1 se conservan sin cambios.' + (startupMessage ? ' ' + startupMessage : '');
      }
    } catch (error) {
      startupMessage = 'El navegador no permite leer el almacenamiento local. Puedes trabajar y descargar un respaldo JSON.';
    }
    if (!state || !state.dossiers.length) {
      var d = M.createDossier();
      if (legacyVisible.name || legacyVisible.context) Object.assign(d, legacyVisible);
      state = { schema: M.SCHEMA, dossiers: [M.normalizeDossier(d)], selected: d.id };
    }
    if (!state.dossiers.some(function (d) { return d.id === state.selected; })) state.selected = state.dossiers[0].id;
  }
  function download(content, name, mime) {
    var blob = new Blob([content], { type: mime || 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function button(action, label, cls, data) {
    return '<button type="button" class="fatw-btn ' + (cls || '') + '" data-do="' + esc(action) + '"' + (data || '') + '>' + label + '</button>';
  }
  function option(value, label, current) {
    return '<option value="' + esc(value) + '"' + (String(value) === String(current) ? ' selected' : '') + '>' + esc(label) + '</option>';
  }
  function input(label, value, attrs, type) {
    return '<label>' + esc(label) + '<input type="' + (type || 'text') + '" value="' + esc(value) + '" ' + (attrs || '') + '></label>';
  }
  function textarea(label, value, attrs, rows) {
    return '<label>' + esc(label) + '<textarea rows="' + (rows || 2) + '" ' + (attrs || '') + '>' + esc(value) + '</textarea></label>';
  }
  function controlIdPart(value) {
    return Array.from(String(value || 'field')).map(function (character) {
      return /^[a-zA-Z0-9-]$/.test(character) ? character : '_' + character.codePointAt(0).toString(16) + '_';
    }).join('');
  }
  function associateControls(root) {
    if (!root) return;
    root.querySelectorAll('input,select,textarea').forEach(function (control, index) {
      var data = control.dataset, key;
      if (data.meta) key = 'meta-' + data.meta;
      else if (data.actionField) key = 'action-' + data.actionField;
      else if (data.filter) key = 'filter-' + data.filter;
      else if (data.block) key = 'block-' + data.block + '-' + data.blockField;
      else if (data.structure) key = 'structure-' + data.structure;
      else if (data.visual) key = 'visual-' + data.visual + '-' + data.visualField;
      else if (data.decision) key = 'decision-' + JSON.stringify([data.decision, data.decisionField]);
      else if (data.decisionLink) key = 'decision-link-' + JSON.stringify([data.decisionLink, control.value]);
      else if (data.imageSection) key = 'image-' + data.imageSection;
      else if (control.hasAttribute('data-brand')) key = 'export-brand';
      else key = 'field-' + index;
      if (!control.id) control.id = 'fatw-control-' + controlIdPart(key);
      if (!control.name) control.name = control.id;
      var label = control.closest('label') || (control.labels && control.labels[0]);
      if (label) {
        label.htmlFor = control.id;
      } else if (!control.hasAttribute('aria-label') && !control.hasAttribute('aria-labelledby')) {
        control.setAttribute('aria-label', data.imageSection
          ? 'Imagen del bloque ' + sectionLabel(data.imageSection)
          : control.id === 'fatw-import-file' ? 'Seleccionar respaldo JSON para combinar'
          : control.name);
      }
    });
  }
  function phaseOptions(current, emptyLabel) {
    return option('', emptyLabel || 'Sin clasificar', current) + SECTIONS.map(function (s, i) { return option(s.id, String(i + 1).padStart(2, '0') + ' · ' + s.label, current); }).join('');
  }
  function childrenOf(s) {
    var rows = [];
    function walk(node, prefix) {
      (node.children || []).forEach(function (child) {
        rows.push({ label: child.label, display: prefix + child.label });
        walk(child, prefix + child.label + ' / ');
      });
    }
    if (s) walk(s, '');
    return rows;
  }
  function subphaseOptions(key, value) {
    var children = childrenOf(section(key));
    var out = option('', 'Selecciona un subapartado', value);
    if (value && !children.some(function (c) { return c.label === value; })) out += option(value, value + ' · referencia conservada', value);
    return out + children.map(function (c) { return option(c.label, c.display, value); }).join('');
  }
  function qualityAudit(d) {
    var actions = d.actions || [];
    var known = Object.create(null);
    actions.forEach(function (a) { known[a.id] = true; });
    return {
      total: actions.length,
      drafts: actions.filter(function (a) { return a.draft; }).length,
      unclassified: actions.filter(function (a) { return !actionSection(a); }).length,
      withoutClip: actions.filter(function (a) { return !clip(a); }).length,
      pendingReview: actions.filter(function (a) { return !a.review || a.review === 'Pendiente'; }).length,
      orphanLinks: (d.matchPlan.decisions || []).reduce(function (n, p) {
        return n + (p.actionIds || []).filter(function (id) { return !known[id]; }).length;
      }, 0)
    };
  }
  function qualityMarkup(d) {
    var q = qualityAudit(d);
    if (!q.total && !q.orphanLinks) {
      return '<strong>Control de calidad</strong><p>Aún no hay evidencias. Registra la primera acción y vincula su secuencia cuando exista vídeo.</p>';
    }
    var issues = q.drafts + q.unclassified + q.withoutClip + q.pendingReview + q.orphanLinks;
    return '<strong>Control de calidad · ' + (issues ? 'requiere revisión' : 'sin alertas de integridad') + '</strong>' +
      '<p>Son comprobaciones de integridad, no una verificación automática de los hechos ni de la calidad táctica.</p>' +
      '<div class="fatw-quality-grid">' +
      '<span><b>' + q.drafts + '</b> borradores</span>' +
      '<span><b>' + q.unclassified + '</b> sin clasificar</span>' +
      '<span><b>' + q.withoutClip + '</b> sin intervalo de vídeo</span>' +
      '<span><b>' + q.pendingReview + '</b> pendientes de revisión</span>' +
      '<span><b>' + q.orphanLinks + '</b> enlaces huérfanos en el plan</span></div>' +
      '<p>Una evidencia sin vídeo puede estar documentada por otra fuente; comprueba su procedencia antes de utilizarla.</p>' +
      (q.unclassified ? button('quality-unclassified', 'Ver sin clasificar') : '') +
      (q.pendingReview ? button('quality-pending', 'Ver pendientes de revisión') : '');
  }
  function setHeader() {
    var d = dossier(), pick = host.querySelector('#fatw-dossier');
    if (pick) pick.innerHTML = state.dossiers.map(function (row) { return option(row.id, nameOf(row), d.id); }).join('');
    var counter = host.querySelector('#fatw-counts');
    if (counter) counter.innerHTML = '<span><b>' + d.actions.length + '</b> evidencias</span><span><b>' + d.actions.filter(clip).length + '</b> secuencias</span><span><b>' + SECTIONS.filter(function (s) { return d.reportProfile.blocks[s.id].status === 'reviewed'; }).length + ' / 7</b> bloques revisados</span><span><b>' + d.matchPlan.decisions.length + '</b> decisiones</span>';
    var audit = host.querySelector('#fatw-quality');
    if (audit) audit.innerHTML = qualityMarkup(d);
  }
  function buildShell() {
    destroyVideoWorkspace();
    var d = dossier();
    host.classList.add('fatw-host');
    host.innerHTML = '<div class="fatw">' +
      '<header class="fatw-hero"><div><span class="fatw-eyebrow">FOOTBALL ANALYSIS 360° · INFORME DE EQUIPO</span><h2>De la evidencia al plan de partido</h2><p>Observa al rival, ordena las fases y prepara la respuesta de tu equipo.</p></div><div class="fatw-version">V1.36.1<small>Detección · revisión en lote</small></div></header>' +
      '<div class="fatw-toolbar"><label class="fatw-grow">Dossier activo<select id="fatw-dossier">' + state.dossiers.map(function (row) { return option(row.id, nameOf(row), d.id); }).join('') + '</select></label>' +
      button('new-dossier', '+ Nuevo dossier', 'fatw-primary') + button('backup', 'Respaldo JSON') + button('import', 'Importar y combinar') +
      '<input type="file" id="fatw-import-file" accept=".json,application/json" hidden>' + (recoveryRaw ? button('recovery', 'Descargar original no legible') : '') + '</div>' +
      '<p id="fatw-storage" class="fatw-storage" role="status"></p><p id="fatw-notice" class="fatw-notice" role="status" hidden></p>' +
      '<details class="fatw-card fatw-meta"' + (!d.name ? ' open' : '') + '><summary>Ficha del dossier <span>Equipos, partido y referencias</span></summary><div class="fatw-grid fatw-meta-fields">' +
      input('Equipo propio', d.own, 'data-meta="own" maxlength="90"') + input('Rival', d.name, 'data-meta="name" maxlength="100"') +
      input('Competición', d.comp, 'data-meta="comp" maxlength="100"') + input('Fecha del partido', d.date, 'data-meta="date"', 'date') +
      input('Fuente oficial', d.official, 'data-meta="official" maxlength="2000" placeholder="https://…" ', 'url') +
      input('Vídeo de referencia · YouTube', d.primaryvideo, 'data-meta="primaryvideo" maxlength="2000" placeholder="https://youtu.be/…" ', 'url') +
      '<div class="fatw-wide">' + textarea('Contexto confirmado y cuestiones por observar', d.context, 'data-meta="context" maxlength="4000"', 2) + '</div>' +
      '<label>Marca de los documentos exportados<select data-brand><option value="fa360"' + (d.reportProfile.brand === 'fa360' ? ' selected' : '') + '>FOOTBALL ANALYSIS 360°</option><option value="fc_goa"' + (d.reportProfile.brand === 'fc_goa' ? ' selected' : '') + '>FC Goa</option></select></label>' +
      '<div class="fatw-meta-foot"><span>La marca se aplica al informe y al plan exportados.</span>' + button('remove-dossier', 'Eliminar dossier', 'fatw-danger') + '</div></div></details>' +
      '<div id="fatw-counts" class="fatw-counts"></div>' +
      '<details class="fatw-card fatw-quality"><summary>Revisión de calidad de las evidencias</summary><div id="fatw-quality" aria-live="polite"></div></details>' +
      '<div class="fatw-tabs" role="tablist" aria-label="Trabajo con el rival">' +
      ['evidence', 'report', 'plan'].map(function (key, i) { return '<button type="button" id="fatw-tab-' + key + '" role="tab" aria-controls="fatw-content" aria-selected="' + (tab === key) + '" tabindex="' + (tab === key ? '0' : '-1') + '" data-do="tab" data-tab="' + key + '"><span>0' + (i + 1) + '</span> ' + ['Evidencias', 'Informe por fases', 'Plan de partido'][i] + '</button>'; }).join('') +
      '</div><div id="fatw-content" role="tabpanel"></div></div>';
    setHeader(); renderTab(); associateControls(host); storedDisplay(); note(notice, noticeTone);
  }
  function renderTab() {
    destroyVideoWorkspace();
    var content = host.querySelector('#fatw-content');
    content.setAttribute('aria-labelledby', 'fatw-tab-' + tab);
    host.querySelectorAll('[data-do="tab"]').forEach(function (b) {
      b.setAttribute('aria-selected', String(b.dataset.tab === tab));
      b.tabIndex = b.dataset.tab === tab ? 0 : -1;
    });
    if (tab === 'evidence') renderEvidence(content);
    else if (tab === 'report') renderReport(content);
    else renderPlan(content);
    associateControls(content);
  }
  function actionCard(a) {
    var s = actionSection(a);
    var matchRange = M.matchClockRange(dossier().videoWorkspace.matchClock, M.clipSource(a), M.seconds(a.start), M.seconds(a.end));
    var matchPeriod = matchRange && M.MATCH_PERIODS.find(function (period) { return period.id === matchRange.period; });
    return '<article class="fatw-evidence-card" data-evidence-id="' + esc(a.id) + '">' +
      '<div class="fatw-tags"><span>' + esc(sectionLabel(s)) + '</span><span class="' + (a.review === 'Pendiente' ? 'fatw-tag-warn' : ['Observado por analista', 'Contrastado por analista'].includes(a.review) ? 'fatw-tag-ok' : '') + '">' + esc(a.draft ? 'Borrador · ' + (a.review || 'Pendiente') : a.review || 'Pendiente') + '</span><span>Prioridad ' + esc(a.priority || 'Media') + '</span></div>' +
      '<h4>' + esc(a.playername || a.team || 'Acción colectiva') + '</h4>' +
      '<p class="fatw-source">' + esc(a.sourcematch || 'Partido de procedencia pendiente') + (a.subphase ? ' · ' + esc(a.subphase) : '') + '</p>' +
      (matchRange ? '<p class="fatw-match-clock"><b>Partido · ' + esc(matchPeriod.label) + '</b> ' + esc(matchRange.startLabel + '–' + matchRange.endLabel) + '</p>' : '') +
      '<p class="fatw-observation">' + esc(a.observation || 'Hecho observado pendiente de completar.') + '</p>' +
      (a.interpretation || a.preparation ? '<details class="fatw-detail"><summary>Interpretación y aplicación</summary>' + (a.interpretation ? '<p><b>Interpretación:</b> ' + esc(a.interpretation) + '</p>' : '') + (a.preparation ? '<p><b>Para preparar el partido:</b> ' + esc(a.preparation) + '</p>' : '') + '</details>' : '') +
      '<div class="fatw-links">' + links(a) + '</div><div class="fatw-row">' +
      (clip(a) ? button('watch', '▶ Ver secuencia', 'fatw-primary', ' data-id="' + esc(a.id) + '"') : '') +
      button('edit-action', 'Editar', '', ' data-id="' + esc(a.id) + '"') +
      button('action-to-plan', '+ Al plan', '', ' data-id="' + esc(a.id) + '"') +
      button('delete-action', 'Eliminar', 'fatw-danger fatw-push', ' data-id="' + esc(a.id) + '"') + '</div></article>';
  }
  function renderEvidence(content) {
    content.innerHTML = '<div class="fatw-panel-head"><div><h3>Evidencias del dossier</h3><p>Hecho, interpretación y aplicación se registran por separado.</p></div>' + button('new-action', '+ Nueva evidencia', 'fatw-primary') + '</div>' +
      '<div id="fatw-video-workspace"></div><section class="fatw-card fatw-eventing"><div class="fatw-panel-head"><div><h3>Eventing automático · laboratorio</h3><p>Importa los candidatos JSON del detector de comentarios. Cada posible evento requiere revisión visual.</p></div>' + button('eventing-open-lab', 'Abrir detector', 'fatw-primary') + '</div>' + '<div class="fatw-row">' + button('eventing-import', 'Importar candidatos JSON') + button('eventing-sync', 'Recuperar detector abierto') + '<input type="file" accept=".json,application/json" id="fatw-eventing-file" hidden></div>' + '<div id="fatw-eventing-candidates"></div></section><div id="fatw-editor"></div>' +
      '<div class="fatw-filter"><label>Bloque<select data-filter="section">' + phaseOptions(filter.section, 'Todos los bloques') + option('unclassified', 'Sin clasificar', filter.section) + '</select></label>' +
      '<label>Revisión<select data-filter="review">' + reviewOptions(filter.review, true) + '</select></label>' +
      '<label class="fatw-grow">Buscar<input type="search" data-filter="text" value="' + esc(filter.text) + '" placeholder="Jugador, partido, comportamiento…" maxlength="160"></label></div>' +
      '<p id="fatw-filter-count" class="fatw-small"></p><div id="fatw-evidence-list" class="fatw-evidence-list"></div>' +
      (referencePanel ? '<details class="fatw-card fatw-archive"><summary>Referencias anteriores <span>Fotografía documental · 03/12/2026</span></summary><p class="fatw-small">Contexto conservado de la plataforma anterior. Sus referencias no se incorporan automáticamente a las evidencias del dossier.</p><div id="fatw-archive-content"></div></details>' : '');
    mountVideoWorkspace(); renderLiveCandidates(); renderActionEditor(); renderEvidenceList();
    if (referencePanel) host.querySelector('#fatw-archive-content').appendChild(referencePanel.cloneNode(true));
  }
  function renderLiveCandidates() {
    var target = host.querySelector('#fatw-eventing-candidates');
    if (!target) return;
    if (!liveCandidates || !window.FA360LiveEventingBridge) {
      target.innerHTML = '<p class="fatw-small">Sin candidatos importados en esta sesión. El detector no verifica automáticamente lo que ocurre en las imágenes.</p>';
      return;
    }
    var d = dossier(), model = window.FA360LiveEventingBridge;
    var currentId = M.youtube(d.primaryvideo);
    var matches = currentId === liveCandidates.sourceId;
    var plan = matches ? model.planBatch(liveCandidates, d.actions, { videoId: currentId, maxActions: M.LIMITS.MAX_ACTIONS, limit: 30 }) : null;
    var canCreate = Boolean(plan && plan.capacity > 0);
    var existing = new Set(d.actions.map(function (a) { return a.eventingRef || ''; }));
    var source = { kind: 'youtube', url: liveCandidates.youtubeUrl };
    var items = liveCandidates.events.slice(0, liveCandidateVisible);
    var status = matches ?
      '<p class="fatw-small">Fuente vinculada al dossier · ' + liveCandidates.events.length + ' candidatos. ' +
      (plan.duplicate ? plan.duplicate + ' ya importados o duplicados · ' : '') +
      (plan.deferred ? plan.deferred + ' restantes para otra tanda.' : 'Revisa cada acción antes de darla por válida.') + '</p>' :
      '<p class="fatw-notice" data-tone="warn">La fuente de estos candidatos no coincide con el vídeo principal de este dossier. ' +
      'Introduce el enlace ' + esc(liveCandidates.youtubeUrl) + ' en la ficha del dossier para habilitar las evidencias. No se modificarán otras fuentes.</p>';
    target.innerHTML = status +
      (canCreate && plan.selected.length ? '<div class="fatw-row">' +
        button('eventing-batch', 'Crear ' + plan.selected.length + ' borradores de una vez', 'fatw-primary') +
        '<span class="fatw-small">Máximo 30 por tanda · todos pendientes de revisión · sin duplicados</span></div>' : '') +
      '<div class="fatw-eventing-list">' + items.map(function (e, k) {
        var videoTime = e.position;
        var href = liveCandidates.youtubeUrl + (videoTime === null ? '' : '&t=' + Math.floor(videoTime) + 's');
        var synced = videoTime !== null && matches ?
          M.matchClockAt(d.videoWorkspace.matchClock, source, videoTime) : null;
        var period = synced && M.MATCH_PERIODS.find(function (p) { return p.id === synced.period; });
        var isExisting = existing.has(model.candidateKey(e, liveCandidates.sourceId)) ||
          d.actions.some(function (a) {
            var converted = model.toDraft(e, liveCandidates.sourceId);
            return a.videourl === converted.videourl &&
              a.observation === converted.observation && a.sourcematch === converted.sourcematch;
          });
        return '<article class="fatw-eventing-item"><div><strong>' + esc(e.label) + '</strong> <span>· vídeo ' +
          esc(videoTime === null ? 'sin posición' : time(videoTime)) + '</span>' +
          (synced ? '<p class="fatw-match-clock">Partido · ' + esc(period.label) + ' · ' + esc(synced.label) + '</p>' :
            '<small>Minuto de partido no sincronizado o no disponible</small>') +
          '<p>' + esc(e.excerpt || 'Comentario no disponible') + '</p>' +
          '<small>' + (isExisting ? 'Ya importado · ' : '') + 'Candidato por contrastar · ' +
          esc(e.source || 'Fuente no especificada') + '</small></div><div class="fatw-row">' +
          '<a href="' + esc(href) + '" target="_blank" rel="noopener noreferrer" class="fatw-btn">Abrir en YouTube</a>' +
          (matches && videoTime !== null ? button('eventing-preview', 'Ver tramo propuesto', '', ' data-candidate-index="' + k + '"') : '') +
          (canCreate && !isExisting ? button('eventing-draft', 'Crear borrador', 'fatw-primary', ' data-candidate-index="' + k + '"') : '') +
          '</div></article>';
      }).join('') + '</div>' +
      (liveCandidateVisible < liveCandidates.events.length ? '<div class="fatw-row">' +
        button('eventing-more', 'Mostrar más candidatos (' + (liveCandidates.events.length - liveCandidateVisible) + ')') + '</div>' : '');
  }
  function renderEvidenceList() {
    var list = host.querySelector('#fatw-evidence-list');
    if (!list) return;
    var q = filter.text.trim().toLocaleLowerCase('es');
    var rows = dossier().actions.filter(function (a) {
      var sid = actionSection(a);
      return (!filter.section || (filter.section === 'unclassified' ? !sid : sid === filter.section)) &&
        (!filter.review || a.review === filter.review) &&
        (!q || [a.playername, a.team, a.phase, a.subphase, a.sourcematch, a.observation, a.interpretation, a.preparation].join(' ').toLocaleLowerCase('es').includes(q));
    });
    host.querySelector('#fatw-filter-count').textContent = rows.length + ' de ' + dossier().actions.length + ' evidencias';
    if (videoWorkspaceHandle) videoWorkspaceHandle.refreshActions(dossier().actions);
    list.innerHTML = rows.length ? rows.map(actionCard).join('') : '<div class="fatw-empty"><b>' + (dossier().actions.length ? 'No hay coincidencias' : 'Empieza con una evidencia real') + '</b><p>' + (dossier().actions.length ? 'Ajusta el bloque, la revisión o la búsqueda.' : 'Añade la observación, su fuente y, cuando esté disponible, el intervalo de vídeo.') + '</p></div>';
  }
  function renderActionEditor() {
    var target = host.querySelector('#fatw-editor');
    if (!target) return;
    var a = actionById(editId);
    if (!a) { target.innerHTML = ''; return; }
    var key = actionSection(a) || '';
    target.innerHTML = '<form class="fatw-card fatw-action-form" id="fatw-action-form"><div class="fatw-panel-head"><div><h3>Editar evidencia</h3><p>Los campos se conservan como borrador mientras escribes.</p></div>' + button('close-editor', 'Cerrar edición') + '</div><div class="fatw-grid">' +
      '<label>Bloque del informe<select data-action-field="sectionId">' + phaseOptions(key) + '</select></label>' +
      '<label>Subapartado<select data-action-field="subphase">' + subphaseOptions(key, a.subphase) + '</select></label>' +
      '<label>Equipo observado<select data-action-field="team">' + ['Rival', 'Equipo propio', 'Ambos', 'Sin determinar'].map(function (v) { return option(v, v, a.team); }).join('') + '</select></label>' +
      input('Jugador / jugadores', a.playername, 'data-action-field="playername" maxlength="160" placeholder="Nombre y dorsal verificados"') +
      '<div class="fatw-wide">' + input('Partido de procedencia', a.sourcematch, 'data-action-field="sourcematch" maxlength="180"') + '</div>' +
      (a.media && a.media.kind === 'local'
        ? '<div class="fatw-wide fatw-local-source"><strong>Vídeo local de esta acción</strong><p>' + esc(a.media.name) + ' · ' + esc(time(a.media.duration)) + '</p><small>La referencia y los tiempos se guardan en el dossier. Para reproducirlos, vuelve a elegir el archivo en el visor cuando sea necesario.</small></div>'
        : '<div class="fatw-wide">' + input('Vídeo YouTube de la acción', a.videourl, 'data-action-field="videourl" maxlength="2000" placeholder="https://youtu.be/…" ', 'url') + '</div>') +
      input('Inicio en el vídeo', a.start, 'data-action-field="start" maxlength="16" placeholder="24:15.000" inputmode="text"') +
      input('Final en el vídeo', a.end, 'data-action-field="end" maxlength="16" placeholder="24:40.000" inputmode="text"') +
      '<div class="fatw-wide">' + textarea(observationLabel(a.review), a.observation, 'data-action-field="observation" maxlength="2500" placeholder="Contenido de la evidencia, sin mezclarlo con su interpretación"', 3) + '</div>' +
      textarea('Interpretación táctica', a.interpretation, 'data-action-field="interpretation" maxlength="2500"', 2) +
      textarea('Aplicación para preparar el partido', a.preparation, 'data-action-field="preparation" maxlength="2500"', 2) +
      '<label>Tipo y revisión de la evidencia<select data-action-field="review">' + reviewOptions(a.review, false) + '</select></label>' +
      '<label>Prioridad<select data-action-field="priority">' + ['Alta', 'Media', 'Baja'].map(function (v) { return option(v, v, a.priority); }).join('') + '</select></label>' +
      '<div class="fatw-wide">' + input('Otra fuente contrastable', a.extraurl, 'data-action-field="extraurl" maxlength="2000" placeholder="https://…" ', 'url') + '</div></div>' +
      '<div class="fatw-form-foot"><span>Los tiempos corresponden al vídeo. La revisión es manual.</span><button type="submit" class="fatw-btn fatw-primary">Completar evidencia</button></div></form>';
    associateControls(target);
  }
  function indicatorMarkup(node) {
    var items = (node.indicators || []).map(function (entry) {
      return '<li>' + esc(typeof entry === 'string' ? entry : entry.label || entry.text || entry.id) + '</li>';
    }).join('');
    var child = (node.children || []).map(function (c) { return '<div class="fatw-indicator-group"><h5>' + esc(c.label) + '</h5>' + indicatorMarkup(c) + '</div>'; }).join('');
    return (items ? '<ul>' + items + '</ul>' : '') + child;
  }
  function evidenceSummary(a, forExport) {
    var d = dossier();
    return '<div class="fatw-evidence-ref"><b>' + esc(a.playername || a.team || 'Acción colectiva') + '</b><span>' + esc(a.sourcematch || 'Partido pendiente de identificar') + '</span><p>' + esc(a.observation || 'Observación pendiente') + '</p>' +
      '<small>' + esc(a.team || 'Sin determinar') + ' · ' + esc(sectionLabel(actionSection(a))) + ' · ' + esc(a.review || 'Pendiente') + '</small><div class="fatw-links">' + links(a) + '</div>' +
      (!forExport ? button('edit-action', 'Abrir evidencia', '', ' data-id="' + esc(a.id) + '"') : '') + '</div>';
  }
  function renderReport(content) {
    var d = dossier();
    content.innerHTML = '<div class="fatw-panel-head"><div><h3>Informe del rival por fases</h3><p>Siete bloques, una síntesis breve y una consigna por bloque.</p></div>' + button('export-report', 'Descargar informe', 'fatw-primary') + '</div>' +
      '<nav class="fatw-phase-nav" aria-label="Bloques del informe">' + SECTIONS.map(function (s, i) { return '<a href="#fatw-block-' + s.id + '" data-jump="fatw-block-' + s.id + '">' + String(i + 1).padStart(2, '0') + ' ' + esc(s.label) + '</a>'; }).join('') + '</nav>' +
      '<div class="fatw-report-blocks">' + SECTIONS.map(function (s, i) {
        var b = d.reportProfile.blocks[s.id], rows = d.actions.filter(function (a) { return actionSection(a) === s.id; });
        return '<article class="fatw-card fatw-report-block" id="fatw-block-' + s.id + '"><div class="fatw-block-heading"><span class="fatw-number">' + String(i + 1).padStart(2, '0') + '</span><div><h3>' + esc(s.label) + '</h3><small>' + rows.length + ' evidencias vinculadas</small></div><label class="fatw-block-status">Estado manual<select data-block="' + s.id + '" data-block-field="status">' + Object.keys(BLOCK_STATUS).map(function (k) { return option(k, BLOCK_STATUS[k], b.status); }).join('') + '</select></label></div>' +
          (s.id === 'estructura' ? '<div class="fatw-grid fatw-structure">' + input('Sistema / estructura base', d.reportProfile.structure.system, 'data-structure="system" maxlength="100" placeholder="Ej.: 1-4-1-4-1"') + textarea('Variantes, roles y alturas', d.reportProfile.structure.notes, 'data-structure="notes" maxlength="2500"', 2) + '</div>' : '') +
          '<div class="fatw-grid">' + textarea('Síntesis táctica breve', b.summary, 'data-block="' + s.id + '" data-block-field="summary" maxlength="2500" placeholder="Idea principal y evidencia que la sostiene"', 3) +
          textarea('Consigna para el cuerpo técnico', b.cue, 'data-block="' + s.id + '" data-block-field="cue" maxlength="600" placeholder="Una instrucción clara y accionable"', 3) + '</div>' +
          '<details class="fatw-detail fatw-indicators"><summary>Subapartados e indicadores de observación</summary>' + indicatorMarkup(s) + '</details>' +
          '<div class="fatw-visual">' + (b.visual.dataUrl ? '<figure><img src="' + esc(b.visual.dataUrl) + '" alt="' + esc(b.visual.caption || 'Apoyo visual aportado por el analista') + '"><figcaption>' + esc(b.visual.caption || '') + '</figcaption></figure>' : '<div class="fatw-visual-empty">Foto, fotograma o diagrama aportado<br><small>PNG, JPEG o WebP · hasta 600 KB</small></div>') +
          '<div class="fatw-visual-fields"><div class="fatw-row">' + button('choose-image', b.visual.dataUrl ? 'Cambiar imagen' : '+ Añadir imagen', '', ' data-section="' + s.id + '"') + (b.visual.dataUrl ? button('remove-image', 'Quitar', 'fatw-danger', ' data-section="' + s.id + '"') : '') + '</div><input type="file" hidden accept="image/png,image/jpeg,image/webp" data-image-section="' + s.id + '">' +
          input('Pie de imagen', b.visual.caption, 'data-visual="' + s.id + '" data-visual-field="caption" maxlength="500"') +
          input('Origen / autor / fuente de la imagen', b.visual.source, 'data-visual="' + s.id + '" data-visual-field="source" maxlength="1000"') + '</div></div>' +
          '<details class="fatw-detail fatw-linked"><summary>Evidencia vinculada · ' + rows.length + '</summary>' + (rows.length ? rows.map(function (a) { return evidenceSummary(a, false); }).join('') : '<p class="fatw-empty-inline">Sin evidencia registrada en este bloque. Un bloque vacío no demuestra ausencia del comportamiento.</p>') + '</details></article>';
      }).join('') + '</div>';
    var unclassified = d.actions.filter(function (a) { return !actionSection(a); });
    if (unclassified.length) content.insertAdjacentHTML('beforeend', '<aside class="fatw-notice" data-tone="warn">' + unclassified.length + ' evidencias siguen sin clasificar. Se conservan en Evidencias y en el anexo del informe.</aside>');
  }
  function planEvidence(decision, d) {
    if (!decision.actionIds.length) return '<p class="fatw-small">Decisión sin evidencia enlazada. Puedes vincularla a las observaciones de este dossier.</p>';
    return decision.actionIds.map(function (aid) {
      var a = actionById(aid, d);
      if (!a) return '<div class="fatw-evidence-ref fatw-missing"><b>Referencia no disponible</b><span>ID conservado: ' + esc(aid) + '</span></div>';
      return '<div class="fatw-evidence-ref"><b>Fuente: ' + esc(d.name || 'rival por identificar') + ' · ' + esc(a.team || 'equipo sin determinar') + '</b><span>Fase de la evidencia: ' + esc(sectionLabel(actionSection(a))) + (a.subphase ? ' / ' + esc(a.subphase) : '') + '</span><span>' + esc(a.sourcematch || 'Partido pendiente') + '</span><p>' + esc(a.observation || 'Observación pendiente') + '</p><div class="fatw-links">' + links(a) + '</div></div>';
    }).join('');
  }
  function decisionCard(p, d) {
    return '<article class="fatw-decision" data-decision-id="' + esc(p.id) + '"><div class="fatw-grid">' +
      '<div class="fatw-wide">' + textarea('Decisión del equipo propio', p.text, 'data-decision="' + esc(p.id) + '" data-decision-field="text" maxlength="2500" placeholder="Qué hará nuestro equipo"', 2) + '</div>' +
      input('Responsable / rol', p.owner, 'data-decision="' + esc(p.id) + '" data-decision-field="owner" maxlength="250"') +
      input('Condición / señal de activación', p.trigger, 'data-decision="' + esc(p.id) + '" data-decision-field="trigger" maxlength="600"') +
      '<label>Bloque del equipo propio<select data-decision="' + esc(p.id) + '" data-decision-field="sectionId">' + phaseOptions(p.sectionId, 'Elige el bloque') + '</select></label>' +
      '<label>Acuerdo del cuerpo técnico<select data-decision="' + esc(p.id) + '" data-decision-field="status">' + option('draft', 'Borrador', p.status) + option('agreed', 'Acordada', p.status) + '</select></label></div>' +
      '<details class="fatw-detail"><summary>Vincular evidencias del mismo dossier · ' + p.actionIds.length + '</summary><div class="fatw-checklist">' +
      (d.actions.length ? d.actions.map(function (a) { return '<label><input type="checkbox" data-decision-link="' + esc(p.id) + '" value="' + esc(a.id) + '"' + (p.actionIds.includes(a.id) ? ' checked' : '') + '><span><b>' + esc(sectionLabel(actionSection(a))) + ' · ' + esc(a.playername || a.team || 'Acción') + '</b><small>' + esc(a.observation || 'Observación pendiente') + '</small></span></label>'; }).join('') : '<p>No hay evidencias en este dossier.</p>') +
      '</div></details><div class="fatw-plan-sources">' + planEvidence(p, d) + '</div><div class="fatw-row">' + button('delete-decision', 'Eliminar decisión', 'fatw-danger fatw-push', ' data-id="' + esc(p.id) + '"') + '</div></article>';
  }
  function renderPlan(content) {
    var d = dossier();
    content.innerHTML = '<div class="fatw-panel-head"><div><h3>Plan de partido · ' + esc(d.own || 'equipo propio') + '</h3><p>Decisiones de nuestro equipo frente a ' + esc(d.name || 'el rival') + '. Cada referencia conserva la fase de origen.</p></div>' + button('export-plan', 'Descargar plan', 'fatw-primary') + '</div>' +
      (pendingPlanAction ? '<div class="fatw-card fatw-plan-chooser"><h4>Elige la fase de nuestro equipo</h4><p>La perspectiva de esta evidencia no permite asignar una fase automáticamente.</p><label>Bloque del plan<select id="fatw-plan-target">' + phaseOptions('', 'Selecciona el bloque') + '</select></label><div class="fatw-row">' + button('confirm-plan-action', 'Crear propuesta vinculada', 'fatw-primary') + button('cancel-plan-action', 'Cancelar') + '</div></div>' : '') +
      SECTIONS.map(function (s, i) {
        var rows = d.matchPlan.decisions.filter(function (p) { return p.sectionId === s.id; });
        return '<section class="fatw-card fatw-plan-block"><div class="fatw-block-heading"><span class="fatw-number">' + String(i + 1).padStart(2, '0') + '</span><div class="fatw-grow"><h3>' + esc(s.label) + '</h3><small>Perspectiva: ' + esc(d.own || 'equipo propio') + '</small></div>' + button('new-decision', '+ Decisión', '', ' data-section="' + s.id + '"') + '</div>' +
          (rows.length ? rows.map(function (p) { return decisionCard(p, d); }).join('') : '<p class="fatw-empty-inline">Sin decisiones registradas en este bloque.</p>') + '</section>';
      }).join('');
    var unknown = d.matchPlan.decisions.filter(function (p) { return !section(p.sectionId); });
    if (unknown.length) content.insertAdjacentHTML('beforeend', '<section class="fatw-card"><h3>Decisiones pendientes de clasificar</h3>' + unknown.map(function (p) { return decisionCard(p, d); }).join('') + '</section>');
  }

  function destroyVideoWorkspace() {
    videoGeneration++;
    if (videoWorkspaceHandle) {
      try { videoWorkspaceHandle.destroy(); } catch (_) { /* A failed media teardown must not discard the dossier. */ }
      videoWorkspaceHandle = null;
    }
  }
  function mountVideoWorkspace() {
    var target = host.querySelector('#fatw-video-workspace');
    if (!target || host.getAttribute('aria-hidden') === 'true' || videoWorkspaceHandle) return;
    if (!window.FA360VideoWorkspace) {
      target.innerHTML = '<div class="fatw-card" role="status">No se ha podido cargar el visor de vídeo. Recarga la página para volver a intentarlo; los datos del dossier se conservan.</div>';
      return;
    }
    var ownerId = dossier().id, generation = ++videoGeneration, d = dossier();
    videoWorkspaceHandle = window.FA360VideoWorkspace.mount(target, {
      model: M, dossierId: ownerId, workspace: d.videoWorkspace, playlist: d.videoPlaylist,
      getExportTitle: function () {
        var owner = state.dossiers.find(function (row) { return row.id === ownerId; });
        return owner ? (owner.own || 'Equipo') + ' - ' + (owner.name || 'Selección de acciones') : 'Selección de acciones';
      },
      primaryVideo: d.primaryvideo, actions: d.actions,
      onClockChange: function () {
        if (generation === videoGeneration && state.selected === ownerId) { renderEvidenceList(); renderLiveCandidates(); }
      },
      onWorkspaceChange: function (workspace) {
        if (generation !== videoGeneration || state.selected !== ownerId) return false;
        var owner = state.dossiers.find(function (row) { return row.id === ownerId; });
        if (!owner) return false;
        try {
          var candidate = JSON.parse(JSON.stringify(owner));
          candidate.videoWorkspace = workspace;
          var safe = M.normalizeDossier(candidate);
          owner.videoWorkspace = safe.videoWorkspace;
          persist();
          return true;
        } catch (error) { note('No se han guardado estas marcas: ' + error.message, 'error'); return false; }
      },
      onClipCreate: function (segment) {
        if (generation !== videoGeneration || state.selected !== ownerId) return false;
        return newAction(segment);
      },
      onPlaylistChange: function (playlist) {
        if (generation !== videoGeneration || state.selected !== ownerId) return false;
        var owner = state.dossiers.find(function (row) { return row.id === ownerId; });
        if (!owner) return false;
        try {
          var candidate = JSON.parse(JSON.stringify(owner));
          candidate.videoPlaylist = playlist;
          var safe = M.normalizeDossier(candidate);
          owner.videoPlaylist = safe.videoPlaylist;
          persist(); return true;
        } catch (error) { note('No se ha guardado la selección: ' + error.message, 'error'); return false; }
      },
      onNotice: function (message, tone) {
        if (generation === videoGeneration && state.selected === ownerId) note(message, tone);
      }
    });
  }
  function showVideo(a) {
    if (!clip(a)) { note('La evidencia todavía no tiene un intervalo válido de vídeo.', 'warn'); return; }
    if (tab !== 'evidence') { tab = 'evidence'; renderTab(); }
    mountVideoWorkspace();
    if (!videoWorkspaceHandle) { note('El visor no está disponible. Recarga la página.', 'warn'); return; }
    videoWorkspaceHandle.playAction(a);
    host.querySelector('#fatw-video-workspace').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
  function newAction(segment) {
    var d = dossier();
    if (d.actions.length >= M.LIMITS.MAX_ACTIONS) { note('Este dossier ha alcanzado el límite de ' + M.LIMITS.MAX_ACTIONS + ' evidencias. Conserva un respaldo y abre otro dossier.', 'error'); return false; }
    var a = {
      id: id(), sectionId: '', phase: 'Sin clasificar', subphase: '', team: 'Rival',
      playername: '', sourcematch: '', videourl: d.primaryvideo || '', start: '', end: '',
      observation: '', interpretation: '', preparation: '', review: 'Pendiente',
      priority: 'Media', extraurl: '', draft: true
    };
    if (segment) {
      try {
        a.start = M.formatTime(M.seconds(segment.start));
        a.end = M.formatTime(M.seconds(segment.end));
        a.videourl = segment.videourl || '';
        if (segment.media) a.media = M.normalizeMediaSource(segment.media);
        if (!clip(a)) throw new Error('El inicio, el final o la fuente del tramo no son válidos.');
      } catch (error) { note('No se ha creado la acción: ' + error.message, 'error'); return false; }
    }
    d.actions.push(a); editId = a.id; var actionSaved = persist(); setHeader();
    if (tab !== 'evidence') { tab = 'evidence'; renderTab(); }
    else { renderActionEditor(); renderEvidenceList(); }
    host.querySelector('#fatw-editor').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    host.querySelector('[data-action-field="observation"]').focus({ preventScroll: true });
    if (segment) note('Tramo añadido como borrador. Clasifica la fase, identifica al jugador si procede y describe la acción.' + (actionSaved ? '' : ' El navegador no ha permitido guardarlo; descarga el respaldo para conservarlo.'), actionSaved ? 'ok' : 'warn');
    return true;
  }
  function newDecision(sectionId, sourceAction) {
    var d = dossier();
    if (d.matchPlan.decisions.length >= M.LIMITS.MAX_DECISIONS) {
      note('Este plan ha alcanzado el límite de ' + M.LIMITS.MAX_DECISIONS + ' decisiones. No se ha añadido otra decisión.', 'error');
      return;
    }
    var p = {
      id: id(), sectionId: sectionId, text: sourceAction ? sourceAction.preparation || '' : '',
      owner: '', trigger: '', status: 'draft', actionIds: sourceAction ? [sourceAction.id] : []
    };
    d.matchPlan.decisions.push(p); pendingPlanAction = ''; persist(); setHeader();
    tab = 'plan'; renderTab();
    var field = host.querySelector('[data-decision="' + p.id + '"][data-decision-field="text"]');
    if (field) { field.scrollIntoView({ behavior: 'smooth', block: 'center' }); field.focus({ preventScroll: true }); }
    note(sourceAction ? 'Propuesta vinculada a la evidencia. Revisa la decisión desde la perspectiva del equipo propio.' : 'Decisión creada como borrador. Completa la instrucción y el responsable.');
  }
  function addActionToPlan(a) {
    if (!a) return;
    var target = M.planSectionForAction(a, dossier());
    if (target && section(target)) { newDecision(target, a); return; }
    pendingPlanAction = a.id; tab = 'plan'; renderTab();
    host.querySelector('.fatw-plan-chooser').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    note('Selecciona el bloque del equipo propio. La fase de la evidencia seguirá visible como referencia.', 'info');
  }
  function countWorkspace(ws) {
    return {
      dossiers: ws.dossiers.length,
      actions: ws.dossiers.reduce(function (n, d) { return n + d.actions.length; }, 0),
      decisions: ws.dossiers.reduce(function (n, d) { return n + d.matchPlan.decisions.length; }, 0)
    };
  }
  async function importWorkspace(file) {
    if (!file) return;
    if (file.size > LARGE_IMPORT_THRESHOLD) {
      var sizeMiB = (file.size / (1024 * 1024)).toLocaleString('es-ES', { maximumFractionDigits: 1 });
      if (!window.confirm('Este respaldo ocupa ' + sizeMiB + ' MiB. Importarlo puede consumir más memoria y tardar, especialmente en iPad. Se validará antes de combinarlo con tus dossiers. ¿Quieres continuar?')) {
        note('Importación cancelada. Los dossiers actuales siguen intactos.');
        return;
      }
    }
    try {
      var incoming = M.migrateWorkspace(JSON.parse(await file.text()));
      var before = countWorkspace(state);
      var next = M.mergeWorkspaces(state, incoming);
      var after = countWorkspace(next);
      state = next;
      if (!state.dossiers.length) {
        var empty = M.createDossier();
        state.dossiers.push(empty); state.selected = empty.id;
      }
      editId = ''; pendingPlanAction = ''; liveCandidates = null; liveCandidateVisible = 80;
      filter = { section: '', text: '', review: '' };
      var saved = persist(); buildShell();
      note('Importación combinada. Antes: ' + before.dossiers + ' dossiers, ' + before.actions + ' evidencias y ' + before.decisions + ' decisiones. Después: ' + after.dossiers + ' dossiers, ' + after.actions + ' evidencias y ' + after.decisions + ' decisiones. Los datos anteriores se conservan.' + (saved ? '' : ' Descarga el respaldo para conservar esta sesión.'), saved ? 'ok' : 'warn');
    } catch (error) {
      note('No se pudo importar: ' + error.message + '. Los dossiers actuales no se han modificado.', 'error');
    }
  }
  async function attachImage(file, sectionId, dossierId) {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { note('Selecciona una imagen PNG, JPEG o WebP.', 'error'); return; }
    if (file.size > MAX_IMAGE) { note('La imagen supera 600 KB. Utiliza una copia de menor tamaño.', 'error'); return; }
    imageBusy = true;
    note('Preparando la imagen…');
    try {
      var dataUrl = await new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () { resolve(reader.result); };
        reader.onerror = function () { reject(new Error('No se pudo leer el archivo.')); };
        reader.readAsDataURL(file);
      });
      await new Promise(function (resolve, reject) {
        var probe = new Image();
        probe.onload = function () { resolve(); };
        probe.onerror = function () { reject(new Error('El archivo no contiene una imagen legible.')); };
        probe.src = dataUrl;
      });
      var d = state.dossiers.find(function (row) { return row.id === dossierId; });
      if (!d) throw new Error('El dossier ya no está disponible.');
      var copy = JSON.parse(JSON.stringify(d));
      copy.reportProfile.blocks[sectionId].visual.dataUrl = dataUrl;
      var safe = M.normalizeDossier(copy);
      state.dossiers[state.dossiers.findIndex(function (row) { return row.id === dossierId; })] = safe;
      var saved = persist();
      if (state.selected === dossierId && tab === 'report') renderTab();
      note('Imagen incorporada. Añade el pie y su origen.' + (saved ? '' : ' No se ha guardado en el navegador; descarga el respaldo.'), saved ? 'ok' : 'warn');
    } catch (error) { note('No se ha incorporado la imagen: ' + error.message, 'error'); }
    finally { imageBusy = false; }
  }
  function brandFor(d) {
    var brands = window.FA360_REPORT_BRANDS || {};
    var isGoa = d.reportProfile.brand === 'fc_goa';
    var supplied = brands[isGoa ? 'fc_goa' : 'fa360'] || {};
    var logo = supplied.logoDataUrl || '';
    if (logo && !/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=\r\n]+$/.test(logo)) logo = '';
    if (isGoa && !logo) throw new Error('No se ha cargado el escudo de FC Goa para la exportación. Recarga la plataforma y vuelve a intentarlo.');
    return {
      name: supplied.name || (isGoa ? 'FC GOA' : 'FOOTBALL ANALYSIS 360°'),
      navy: isGoa ? '#1C2453' : '#061747',
      accent: isGoa ? '#F47B2C' : '#ffbc00',
      logo: logo
    };
  }
  function exportVisual(visual, label) {
    if (!visual || !visual.dataUrl) return '';
    return '<figure class="visual"><img src="' + esc(visual.dataUrl) + '" alt="' + esc(visual.caption || label || 'Apoyo visual aportado') + '"><figcaption>' + (label ? '<b>' + esc(label) + '</b><br>' : '') + esc(visual.caption || 'Imagen aportada por el analista') + (visual.source ? '<br><span>Origen: ' + esc(visual.source) + '</span>' : '<br><span>Origen pendiente de completar</span>') + '</figcaption></figure>';
  }
  function exportEvidence(a) {
    return '<article class="evidence"><div class="tags">' + esc(a.team || 'Sin determinar') + ' · ' + esc(a.review || 'Pendiente') + (a.draft ? ' · Borrador' : '') + ' · Prioridad ' + esc(a.priority || 'Media') + '</div><h4>' + esc(a.playername || 'Acción colectiva') + '</h4><p class="source">' + esc(a.sourcematch || 'Partido de procedencia pendiente') + (a.subphase ? ' · ' + esc(a.subphase) : '') + '</p><p><b>' + esc(observationLabel(a.review)) + ':</b> ' + esc(a.observation || 'Pendiente de completar') + '</p>' + (a.interpretation ? '<p><b>Interpretación:</b> ' + esc(a.interpretation) + '</p>' : '') + (a.preparation ? '<p><b>Aplicación:</b> ' + esc(a.preparation) + '</p>' : '') + '<div class="links">' + (links(a) || '<span>Sin fuente enlazada</span>') + '</div></article>';
  }
  function exportPlanDecision(p, d) {
    var sourceRows = p.actionIds.map(function (aid) {
      var a = actionById(aid, d);
      if (!a) return '<div class="reference missing">Referencia no disponible · ID ' + esc(aid) + '</div>';
      return '<div class="reference"><b>Origen: ' + esc(d.name || 'rival por identificar') + ' · ' + esc(a.team || 'sin determinar') + '</b><span>Fase de la evidencia: ' + esc(sectionLabel(actionSection(a))) + (a.subphase ? ' / ' + esc(a.subphase) : '') + '</span><p>' + esc(a.observation || 'Observación pendiente') + '</p><span>' + esc(a.sourcematch || 'Partido pendiente de identificar') + '</span><div class="links">' + links(a) + '</div></div>';
    }).join('');
    return '<article class="decision"><span class="status">' + (p.status === 'agreed' ? 'Acordada' : 'Borrador') + '</span><h3>' + esc(p.text || 'Decisión pendiente de completar') + '</h3><div class="decision-meta"><p><b>Responsable / rol</b><br>' + esc(p.owner || 'Pendiente de asignar') + '</p><p><b>Condición / señal</b><br>' + esc(p.trigger || 'Pendiente de concretar') + '</p></div><div class="references">' + (sourceRows || '<p class="empty">Sin evidencia enlazada a esta decisión.</p>') + '</div></article>';
  }
  function documentHTML(kind, d) {
    var brand = brandFor(d), isPlan = kind === 'plan';
    var title = isPlan ? 'Plan de partido' : 'Informe del rival';
    var date = new Date().toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid' });
    var body = SECTIONS.map(function (s, i) {
      var b = d.reportProfile.blocks[s.id];
      var content;
      if (isPlan) {
        var decisions = d.matchPlan.decisions.filter(function (p) { return p.sectionId === s.id; });
        content = '<p class="perspective">Perspectiva del bloque: ' + esc(d.own || 'equipo propio') + '</p>' +
          (decisions.length ? decisions.map(function (p) { return exportPlanDecision(p, d); }).join('') : '<p class="empty">Sin decisiones registradas en este bloque.</p>');
        var visualIds = new Set();
        decisions.forEach(function (p) { p.actionIds.forEach(function (aid) { var a = actionById(aid, d), sid = a && actionSection(a); if (sid) visualIds.add(sid); }); });
        content += Array.from(visualIds).map(function (sid) {
          return exportVisual(d.reportProfile.blocks[sid].visual, 'Referencia del informe del rival · ' + sectionLabel(sid));
        }).join('');
      } else {
        var actions = d.actions.filter(function (a) { return actionSection(a) === s.id; });
        var areas = (s.children || []).map(function (c) { return '<span>' + esc(c.label) + '</span>'; }).join('');
        content = '<span class="status">' + esc(BLOCK_STATUS[b.status] || 'Pendiente') + ' · revisión manual</span>' +
          (s.id === 'estructura' ? '<div class="structure"><b>' + esc(d.reportProfile.structure.system || 'Sistema pendiente de identificar') + '</b><p>' + esc(d.reportProfile.structure.notes || 'Roles, alturas y variantes pendientes de documentar.') + '</p></div>' : '') +
          '<div class="overview' + (b.visual.dataUrl ? ' has-visual' : '') + '"><div><p class="summary">' + esc(b.summary || 'Sin síntesis registrada en este bloque.') + '</p><div class="cue"><small>CONSIGNA</small><p>' + esc(b.cue || 'Pendiente de concretar') + '</p></div>' + (areas ? '<div class="areas">' + areas + '</div>' : '') + '</div>' + exportVisual(b.visual) + '</div>' +
          '<h3 class="evidence-heading">Evidencia vinculada · ' + actions.length + '</h3>' +
          (actions.length ? '<div class="evidence-grid">' + actions.map(exportEvidence).join('') + '</div>' : '<p class="empty">Sin evidencia registrada. Este vacío no demuestra ausencia del comportamiento.</p>');
      }
      return '<section class="report-block"><div class="section-heading"><span>' + String(i + 1).padStart(2, '0') + '</span><h2>' + esc(s.label) + '</h2></div>' + content + '</section>';
    }).join('');
    var unclassified = isPlan ? d.matchPlan.decisions.filter(function (p) { return !section(p.sectionId); }) : d.actions.filter(function (a) { return !actionSection(a); });
    if (unclassified.length) body += '<section class="report-block appendix"><div class="section-heading"><span>+</span><h2>Pendiente de clasificar</h2></div>' + unclassified.map(function (row) { return isPlan ? exportPlanDecision(row, d) : exportEvidence(row); }).join('') + '</section>';
    var css = ':root{--navy:' + brand.navy + ';--accent:' + brand.accent + '}*{box-sizing:border-box}body{margin:0;background:#edf1f7;color:#182a44;font:15px/1.5 Arial,Helvetica,sans-serif}main{max-width:1120px;margin:26px auto;background:#fff;padding:30px;border-radius:12px}header{border-top:7px solid var(--accent);border-bottom:1px solid #d5dce7;padding:22px 0;display:flex;align-items:center;gap:22px}header img{width:85px;height:85px;object-fit:contain;flex:none}header small{font-weight:bold;letter-spacing:1.2px;color:var(--navy)}header h1{font-size:30px;line-height:1.15;color:var(--navy);margin:7px 0}header p{margin:5px 0;color:#586b83}.doc-meta{display:flex;gap:14px;flex-wrap:wrap;font-size:13px;padding:13px 0;color:#566b83}.context{font-size:13px;background:#f3f5f9;padding:12px 16px;border-radius:8px;white-space:pre-wrap}.report-block{margin:30px 0 42px}.section-heading{display:flex;align-items:center;gap:14px;border-bottom:2px solid #e1e6ee;padding-bottom:12px;margin-bottom:16px}.section-heading>span{display:grid;place-items:center;min-width:42px;height:42px;background:var(--navy);color:var(--accent);border-radius:8px;font-weight:bold}.section-heading h2{margin:0;color:var(--navy);font-size:23px}.status{display:inline-block;background:#f0f3f8;color:#52637d;border:1px solid #dce3ed;border-radius:30px;padding:4px 11px;font-size:12px;margin-bottom:12px}.summary{font-size:20px;white-space:pre-wrap;margin:8px 0 18px}.overview.has-visual{display:grid;grid-template-columns:1fr 1fr;gap:24px;align-items:start}.cue{background:var(--navy);color:white;border-left:5px solid var(--accent);border-radius:7px;padding:14px 18px}.cue small{color:var(--accent);font-weight:bold;letter-spacing:1px}.cue p{font-size:17px;font-weight:bold;margin:5px 0;white-space:pre-wrap}.areas{display:flex;gap:6px;flex-wrap:wrap;margin-top:12px}.areas span{padding:4px 8px;background:#f0f3f8;border-radius:5px;font-size:12px}.visual{margin:0;break-inside:avoid}.visual img{width:100%;max-height:340px;object-fit:contain;display:block;background:#f2f4f8;border-radius:8px}.visual figcaption{font-size:12px;color:#536780;margin:8px 0 15px;overflow-wrap:anywhere;white-space:pre-wrap}.structure{border:1px solid #dce3ed;padding:13px 16px;border-radius:8px;margin-bottom:15px}.structure>b{color:var(--navy);font-size:22px}.structure p{white-space:pre-wrap;margin:6px 0 0}.evidence-heading{font-size:17px;color:var(--navy);margin:24px 0 10px}.evidence-grid{display:grid;grid-template-columns:1fr 1fr;gap:13px}.evidence{border:1px solid #dce3ed;border-left:3px solid var(--accent);padding:13px 15px;border-radius:7px;break-inside:avoid;margin-bottom:10px}.tags,.source{font-size:11px;color:#64758c}.evidence h4{margin:6px 0;color:var(--navy);font-size:15px}.evidence p{font-size:13px;white-space:pre-wrap;overflow-wrap:anywhere}.links{display:flex;gap:12px;flex-wrap:wrap;font-size:12px}a{color:var(--navy);overflow-wrap:anywhere}.empty{padding:16px;border:1px dashed #c9d4e4;background:#f7f9fc;border-radius:7px;color:#65758a;font-size:14px}.perspective{color:#5d7087;font-size:13px}.decision{border:1px solid #dce3ed;border-top:4px solid var(--accent);padding:16px 19px;border-radius:8px;break-inside:avoid;margin-bottom:16px}.decision>h3{font-size:20px;white-space:pre-wrap;color:var(--navy);margin:6px 0 12px}.decision-meta{display:grid;grid-template-columns:1fr 1fr;gap:18px}.decision-meta p{font-size:14px;white-space:pre-wrap;margin:0 0 12px}.reference{background:#f2f5fa;border-radius:6px;padding:10px 12px;margin:8px 0;font-size:12px;overflow-wrap:anywhere}.reference b,.reference span{display:block}.reference p{white-space:pre-wrap}.missing{background:#fff5e8}.print-help{margin:20px 0;color:#66798f;font-size:12px}footer{border-top:1px solid #dce3ed;margin-top:24px;padding-top:12px;font-size:11px;color:#65768b}@media(max-width:720px){main{margin:0;padding:16px;border-radius:0}.overview.has-visual,.evidence-grid{grid-template-columns:1fr}header h1{font-size:24px}.decision-meta{grid-template-columns:1fr}}@media print{body{background:#fff;font-size:11pt}main{margin:0;padding:0;max-width:none;border-radius:0}header{padding:10px 0}header h1{font-size:25px}header img{width:65px;height:65px}.print-help{display:none}.report-block{break-before:page;margin:0 0 20px}.report-block:first-of-type{break-before:auto}.section-heading h2{font-size:20px}.summary{font-size:16px}.overview.has-visual{grid-template-columns:1fr 1fr}.evidence-grid{grid-template-columns:1fr 1fr}.visual img{max-height:65mm}.cue,.section-heading>span{-webkit-print-color-adjust:exact;print-color-adjust:exact}.evidence p{font-size:10pt}.decision>h3{font-size:16px}a{text-decoration:underline}footer{font-size:9pt}}@page{size:A4 landscape;margin:12mm}';
    return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(brand.name + ' · ' + title + ' · ' + (d.name || 'Rival')) + '</title><style>' + css + '</style></head><body><main><header>' + (brand.logo ? '<img src="' + esc(brand.logo) + '" alt="' + esc(brand.name) + '">' : '') + '<div><small>' + esc(brand.name) + '</small><h1>' + esc(title) + '</h1><p>' + esc(d.own || 'Equipo propio') + ' · ' + esc(d.name || 'Rival por identificar') + '</p></div></header><div class="doc-meta"><span>' + esc(d.comp || 'Competición pendiente') + '</span><span>Partido: ' + esc(d.date || 'Fecha pendiente') + '</span><span>Edición: ' + esc(date) + '</span><span>' + (isPlan ? 'Perspectiva del equipo propio' : 'Observación del rival') + '</span></div>' + (d.context ? '<div class="context">' + esc(d.context) + '</div>' : '') + (cleanURL(d.official) ? '<p class="links"><a href="' + esc(cleanURL(d.official)) + '" target="_blank" rel="noopener noreferrer">Fuente oficial del dossier</a></p>' : '') + '<p class="print-help">Documento imprimible · Imprimir → Guardar como PDF. Las secuencias de YouTube se consultan mediante enlaces. Las de archivo local requieren el vídeo original en el visor; el documento conserva su nombre y tiempos. Los estados corresponden a la revisión indicada por el analista.</p>' + body + '<footer>' + esc(brand.name) + ' · Uso interno del cuerpo técnico · Hechos, interpretaciones y decisiones diferenciados. Los bloques sin datos se muestran expresamente.</footer></main></body></html>';
  }
  function exportDocument(kind) {
    try {
      var safe = M.normalizeDossier(dossier());
      var html = documentHTML(kind, safe);
      var prefix = safe.reportProfile.brand === 'fc_goa' ? 'FC_Goa' : 'FA360';
      download(html, prefix + '_' + (kind === 'plan' ? 'Plan_Partido' : 'Informe_Equipo') + '_' + fileName(safe.name) + '_' + (safe.date || 'sin_fecha') + '.html', 'text/html;charset=utf-8');
      note((kind === 'plan' ? 'Plan' : 'Informe') + ' preparado como HTML imprimible, con los siete bloques y sus referencias. En iPad, ábrelo en Safari y usa Compartir → Imprimir.', 'ok');
    } catch (error) { note('No se pudo preparar la exportación: ' + error.message, 'error'); }
  }

  host.addEventListener('click', function (event) {
    var jump = event.target.closest('[data-jump]');
    if (jump && host.contains(jump)) {
      event.preventDefault();
      var destination = document.getElementById(jump.dataset.jump);
      if (destination) destination.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    var control = event.target.closest('[data-do]');
    if (!control || !host.contains(control)) return;
    var cmd = control.dataset.do, d = dossier(), a;
    if (cmd === 'eventing-open-lab') {
      var activeVideo = M.youtube(dossier().primaryvideo);
      window.open('auto-eventing.html' + (activeVideo ? '?video=' + encodeURIComponent(activeVideo) : ''), '_blank', 'noopener,noreferrer');
      return;
    }
    if (cmd === 'eventing-sync') {
      if (!window.FA360LiveEventingBridge) { note('No se ha cargado el puente del detector.', 'error'); return; }
      var videoId = M.youtube(dossier().primaryvideo);
      if (!videoId) { note('Añade primero el enlace YouTube del partido a la ficha del dossier.', 'warn'); return; }
      try {
        var rawCandidates = localStorage.getItem('fa360.auto-events.v1.' + videoId);
        if (!rawCandidates) { note('No hay candidatos de este vídeo guardados por el detector en este navegador.', 'info'); return; }
        liveCandidates = window.FA360LiveEventingBridge.parse(rawCandidates);
        liveCandidateVisible = 80; renderLiveCandidates();
        note(liveCandidates.events.length + ' candidatos recuperados del detector de este vídeo. Requieren contraste audiovisual.', 'info');
      } catch (error) { note('No se han podido recuperar los candidatos: ' + error.message, 'error'); }
      return;
    }
    if (cmd === 'eventing-import') { host.querySelector('#fatw-eventing-file').click(); return; }
    if (cmd === 'eventing-more') { liveCandidateVisible += 80; renderLiveCandidates(); return; }
    if (cmd === 'eventing-batch' || cmd === 'eventing-draft' || cmd === 'eventing-preview') {
      if (!liveCandidates || !window.FA360LiveEventingBridge) return;
      var currentSource = M.youtube(dossier().primaryvideo);
      if (currentSource !== liveCandidates.sourceId) {
        note('El vídeo del dossier es distinto al del eventing. Corrige el enlace principal antes de continuar.', 'warn'); return;
      }
      var bridge = window.FA360LiveEventingBridge, d0 = dossier();
      try {
        if (cmd === 'eventing-preview') {
          var preview = liveCandidates.events[Number(control.dataset.candidateIndex)];
          if (!preview || preview.position === null) { note('No se conoce el tiempo de este comentario.', 'warn'); return; }
          var sample = bridge.toAction(preview, liveCandidates.sourceId, 'candidate_preview', M.formatTime);
          if (!clip(sample)) { note('La ventana propuesta no es reproducible. Revisa la fuente y el tiempo.', 'warn'); return; }
          mountVideoWorkspace();
          if (!videoWorkspaceHandle || videoWorkspaceHandle.playAction(sample) === false) {
            note('El visor no puede abrir esta secuencia. Comprueba el vídeo.', 'warn'); return;
          }
          host.querySelector('#fatw-video-workspace').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          note('Ventana aproximada del comentario. No implica verificación de la jugada.', 'info'); return;
        }
        var candidates = cmd === 'eventing-draft' ?
          [liveCandidates.events[Number(control.dataset.candidateIndex)]] : liveCandidates.events;
        if (!candidates.every(Boolean)) throw new Error('El candidato ya no está disponible.');
        var proposal = bridge.planBatch({sourceId:liveCandidates.sourceId, events:candidates},
          d0.actions, {videoId:currentSource,maxActions:M.LIMITS.MAX_ACTIONS,limit:cmd === 'eventing-batch' ? 30 : 1});
        if (!proposal.selected.length) {
          note('No hay nuevos candidatos para añadir: ya están importados o el dossier está completo.', 'info'); return;
        }
        var actions = proposal.selected.map(function (candidate) {
          return bridge.toAction(candidate, liveCandidates.sourceId, id(), M.formatTime);
        });
        // Validate the entire candidate dossier before mutating stored data.
        var validated = JSON.parse(JSON.stringify(d0));
        validated.actions = validated.actions.concat(actions);
        M.normalizeDossier(validated);
        d0.actions = validated.actions;
        var saved = persist();
        editId = cmd === 'eventing-draft' ? actions[0].id : '';
        filter = {section:'',text:'',review:''};
        setHeader(); renderActionEditor(); renderEvidenceList(); renderLiveCandidates();
        if (editId && host.querySelector('#fatw-editor')) {
          host.querySelector('#fatw-editor').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
        note(actions.length + ' candidatos convertidos en borradores SIN VERIFICAR. ' +
          (proposal.withoutTime ? proposal.withoutTime + ' sin posición temporal. ' : '') +
          'Revisa imágenes, tiempos y fase antes de completar la evidencia.' +
          (saved ? '' : ' Guarda un respaldo: el navegador no ha permitido conservar los cambios.'), saved ? 'ok' : 'warn');
      } catch (error) { note('No se pudo completar la importación: ' + error.message, 'error'); }
      return;
    }
    if (cmd === 'tab') { tab = control.dataset.tab; renderTab(); return; }
    if (cmd === 'quality-unclassified' || cmd === 'quality-pending') {
      filter = { section: cmd === 'quality-unclassified' ? 'unclassified' : '', text: '', review: cmd === 'quality-pending' ? 'Pendiente' : '' };
      tab = 'evidence'; renderTab();
      host.querySelector('#fatw-filter-count').scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (cmd === 'new-dossier') {
      if (state.dossiers.length >= M.LIMITS.MAX_DOSSIERS) { note('Se ha alcanzado el límite de ' + M.LIMITS.MAX_DOSSIERS + ' dossiers.', 'error'); return; }
      var fresh = M.createDossier(); state.dossiers.push(fresh); state.selected = fresh.id;
      editId = ''; pendingPlanAction = ''; filter = { section: '', text: '', review: '' };
      persist(); buildShell(); note('Dossier vacío preparado. Completa el rival y el contexto del partido.');
      host.querySelector('[data-meta="name"]').focus(); return;
    }
    if (cmd === 'remove-dossier') {
      if (!window.confirm('¿Eliminar este dossier, sus evidencias y su plan? Puedes descargar antes un respaldo JSON.')) return;
      state.dossiers = state.dossiers.filter(function (row) { return row.id !== d.id; });
      if (!state.dossiers.length) state.dossiers.push(M.createDossier());
      state.selected = state.dossiers[0].id; editId = ''; pendingPlanAction = ''; liveCandidates = null; liveCandidateVisible = 80;
      persist(); buildShell(); note('Dossier eliminado de esta sesión.'); return;
    }
    if (cmd === 'backup') {
      try {
        var safeState = M.migrateWorkspace(state); safeState.exportedAt = new Date().toISOString();
        download(JSON.stringify(safeState, null, 2), 'FA360_Respaldo_Informes_v2_' + new Date().toISOString().slice(0, 10) + '.json');
        note('Respaldo V2 preparado para descargar. Incluye dossiers, evidencias, imágenes y planes.', 'ok');
      } catch (error) { note('No se pudo preparar el respaldo: ' + error.message, 'error'); }
      return;
    }
    if (cmd === 'recovery') { download(recoveryRaw, 'FA360_Almacenamiento_Original_Recuperacion.json'); return; }
    if (cmd === 'import') { host.querySelector('#fatw-import-file').click(); return; }
    if (cmd === 'new-action') { newAction(); return; }
    if (cmd === 'edit-action') {
      editId = control.dataset.id;
      if (tab !== 'evidence') { tab = 'evidence'; renderTab(); } else renderActionEditor();
      host.querySelector('#fatw-editor').scrollIntoView({ behavior: 'smooth', block: 'nearest' }); return;
    }
    if (cmd === 'close-editor') { editId = ''; renderActionEditor(); renderEvidenceList(); return; }
    if (cmd === 'watch') { a = actionById(control.dataset.id); if (a) showVideo(a); return; }
    if (cmd === 'delete-action') {
      if (!window.confirm('¿Eliminar esta evidencia? Las decisiones conservarán su referencia como no disponible.')) return;
      d.actions = d.actions.filter(function (row) { return row.id !== control.dataset.id; });
      if (editId === control.dataset.id) editId = '';
      persist(); setHeader(); renderTab(); note('Evidencia eliminada. Las referencias del plan no se han borrado.'); return;
    }
    if (cmd === 'action-to-plan') { addActionToPlan(actionById(control.dataset.id)); return; }
    if (cmd === 'new-decision') { newDecision(control.dataset.section); return; }
    if (cmd === 'confirm-plan-action') {
      var target = host.querySelector('#fatw-plan-target').value;
      if (!section(target)) { note('Selecciona el bloque del equipo propio.', 'warn'); return; }
      a = actionById(pendingPlanAction);
      if (!a) { pendingPlanAction = ''; renderTab(); note('La evidencia ya no está disponible.', 'warn'); return; }
      newDecision(target, a); return;
    }
    if (cmd === 'cancel-plan-action') { pendingPlanAction = ''; renderTab(); return; }
    if (cmd === 'delete-decision') {
      if (!window.confirm('¿Eliminar esta decisión del plan? Las evidencias se conservarán.')) return;
      d.matchPlan.decisions = d.matchPlan.decisions.filter(function (p) { return p.id !== control.dataset.id; });
      persist(); setHeader(); renderTab(); return;
    }
    if (cmd === 'choose-image') { host.querySelector('[data-image-section="' + control.dataset.section + '"]').click(); return; }
    if (cmd === 'remove-image') {
      d.reportProfile.blocks[control.dataset.section].visual.dataUrl = '';
      persist(); renderTab(); note('Imagen retirada. El pie y el origen se conservan para una posible sustitución.'); return;
    }
    if (cmd === 'export-report') { exportDocument('report'); return; }
    if (cmd === 'export-plan') { exportDocument('plan'); }
  });
  function updateField(target) {
    var d = dossier(), changed = false;
    if (target.dataset.meta) {
      if (['official', 'primaryvideo'].includes(target.dataset.meta) && !acceptURLDraft(target, d[target.dataset.meta])) return;
      d[target.dataset.meta] = target.value; changed = true; setHeader();
      if (videoWorkspaceHandle && ['own', 'name'].includes(target.dataset.meta)) videoWorkspaceHandle.refreshActions(d.actions);
      if (target.dataset.meta === 'primaryvideo') renderLiveCandidates();
    } else if (target.hasAttribute('data-brand')) {
      d.reportProfile.brand = target.value; changed = true;
    } else if (target.dataset.filter) {
      filter[target.dataset.filter] = target.value; renderEvidenceList(); return;
    } else if (target.dataset.actionField) {
      var a = actionById(editId);
      if (!a) return;
      var key = target.dataset.actionField;
      var previousValue = a[key], previousReview = a.review;
      if (['videourl', 'extraurl'].includes(key) && !acceptURLDraft(target, a[key])) return;
      if (key === 'sectionId') {
        a.sectionId = target.value;
        a.phase = sectionLabel(target.value);
        a.subphase = '';
        var sub = host.querySelector('[data-action-field="subphase"]');
        if (sub) sub.innerHTML = subphaseOptions(target.value, '');
      } else if (key === 'review' && reviewError(a, target.value)) {
        var reason = reviewError(a, target.value);
        target.value = a.review = 'Pendiente';
        note(reason, 'warn');
      } else {
        a[key] = target.value;
      }
      var evidenceChanged = previousValue !== a[key] && ['start', 'end', 'videourl', 'extraurl'].includes(key);
      var needsNewReview = evidenceChanged && (['Observado por analista', 'Contrastado por analista'].includes(previousReview) || (key === 'extraurl' && previousReview === 'Reportado por fuente'));
      if (needsNewReview || (['start', 'end', 'videourl', 'extraurl'].includes(key) && reviewError(a, a.review))) {
        a.review = 'Pendiente';
        var review = host.querySelector('[data-action-field="review"]');
        if (review) review.value = 'Pendiente';
        if (needsNewReview) note('Han cambiado los tiempos o la fuente. La evidencia queda pendiente de una nueva revisión.', 'info');
      }
      var observationField = host.querySelector('[data-action-field="observation"]');
      if (observationField && observationField.parentElement.firstChild) observationField.parentElement.firstChild.textContent = observationLabel(a.review);
      a.draft = true; changed = true;
      renderEvidenceList(); setHeader();
    } else if (target.dataset.block && target.dataset.blockField) {
      d.reportProfile.blocks[target.dataset.block][target.dataset.blockField] = target.value;
      changed = true; setHeader();
    } else if (target.dataset.structure) {
      d.reportProfile.structure[target.dataset.structure] = target.value; changed = true;
    } else if (target.dataset.visual && target.dataset.visualField) {
      d.reportProfile.blocks[target.dataset.visual].visual[target.dataset.visualField] = target.value; changed = true;
      var article = target.closest('.fatw-report-block');
      if (target.dataset.visualField === 'caption' && article && article.querySelector('figcaption')) article.querySelector('figcaption').textContent = target.value;
    } else if (target.dataset.decision && target.dataset.decisionField) {
      var decision = d.matchPlan.decisions.find(function (p) { return p.id === target.dataset.decision; });
      if (!decision) return;
      decision[target.dataset.decisionField] = target.value; changed = true;
      if (target.dataset.decisionField === 'sectionId') { persist(); renderTab(); return; }
    } else if (target.dataset.decisionLink) {
      var linked = d.matchPlan.decisions.find(function (p) { return p.id === target.dataset.decisionLink; });
      if (!linked) return;
      if (target.checked && !linked.actionIds.includes(target.value)) linked.actionIds.push(target.value);
      if (!target.checked) linked.actionIds = linked.actionIds.filter(function (aid) { return aid !== target.value; });
      var card = target.closest('.fatw-decision');
      if (card) {
        card.querySelector('.fatw-plan-sources').innerHTML = planEvidence(linked, d);
        card.querySelector('details>summary').textContent = 'Vincular evidencias del mismo dossier · ' + linked.actionIds.length;
      }
      changed = true;
    }
    if (changed) persist();
  }
  host.addEventListener('input', function (event) {
    if (event.target.tagName === 'SELECT' || event.target.type === 'checkbox' || event.target.type === 'file') return;
    updateField(event.target);
  });
  host.addEventListener('change', function (event) {
    var target = event.target;
    if (target.id === 'fatw-dossier') {
      state.selected = target.value; editId = ''; pendingPlanAction = ''; liveCandidates = null; liveCandidateVisible = 80;
      filter = { section: '', text: '', review: '' }; persist(); buildShell(); note('Dossier seleccionado.'); return;
    }
    if (target.id === 'fatw-eventing-file') {
      var eventingFile = target.files && target.files[0]; target.value = '';
      if (!eventingFile) return;
      if (eventingFile.size > 2 * 1024 * 1024) { note('El archivo supera el límite de 2 MiB.', 'warn'); return; }
      if (!window.FA360LiveEventingBridge) { note('El puente de eventing no está disponible.', 'error'); return; }
      var loadingDossier = state.selected;
      eventingFile.text().then(function (raw) {
        if (state.selected !== loadingDossier) return;
        liveCandidates = window.FA360LiveEventingBridge.parse(raw);
        liveCandidateVisible = 80; renderLiveCandidates();
        note(liveCandidates.events.length + ' candidatos importados. No son eventos confirmados; comprueba cada tramo antes de incorporarlo al informe.', 'info');
      }).catch(function (error) { note('No se pudo importar el eventing: ' + error.message, 'error'); });
      return;
    }
    if (target.id === 'fatw-import-file') {
      var file = target.files && target.files[0]; target.value = ''; importWorkspace(file); return;
    }
    if (target.dataset.imageSection) {
      var image = target.files && target.files[0], sid = target.dataset.imageSection, did = dossier().id;
      target.value = ''; attachImage(image, sid, did); return;
    }
    if (target.tagName === 'SELECT' || target.type === 'checkbox') updateField(target);
  });
  host.addEventListener('submit', function (event) {
    if (event.target.id !== 'fatw-action-form') return;
    event.preventDefault();
    var a = actionById(editId);
    if (!a) return;
    if (!String(a.observation || '').trim()) { note('Completa el contenido de la evidencia. Los campos siguen guardados como borrador.', 'warn'); host.querySelector('[data-action-field="observation"]').focus(); return; }
    if (!(a.media && a.media.kind === 'local') && a.videourl && !videoId(a.videourl)) { note('Revisa el enlace de YouTube. El borrador se conserva.', 'warn'); return; }
    if ((a.start || a.end) && !clip(a)) { note('Indica un inicio y un final posterior dentro del vídeo asociado. El borrador se conserva.', 'warn'); return; }
    if (a.extraurl && !cleanURL(a.extraurl)) { note('Revisa la URL de la fuente documental. El borrador se conserva.', 'warn'); return; }
    if (reviewError(a, a.review)) { note(reviewError(a, a.review) + ' El borrador se conserva.', 'warn'); return; }
    if (!actionSection(a)) { note('Selecciona un bloque antes de completar la evidencia. Las referencias heredadas sin clasificar se conservan.', 'warn'); return; }
    a.draft = false;
    var saved = persist(); editId = ''; renderActionEditor(); renderEvidenceList(); setHeader();
    note(saved ? 'Evidencia completada y guardada en este navegador.' : 'Evidencia completada en esta sesión. Descarga el respaldo: el navegador no ha permitido guardarla.', saved ? 'ok' : 'warn');
  });
  host.addEventListener('keydown', function (event) {
    var target = event.target.closest('[role="tab"]');
    if (!target || !['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    var keys = ['evidence', 'report', 'plan'], index = keys.indexOf(tab);
    index = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (index + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
    tab = keys[index]; renderTab(); host.querySelector('#fatw-tab-' + tab).focus();
  });
  window.addEventListener('beforeunload', function (event) {
    if (!storageOK || imageBusy || (videoWorkspaceHandle && videoWorkspaceHandle.isExporting())) { event.preventDefault(); event.returnValue = ''; }
  });
  var videoVisibility = new MutationObserver(function () {
    if (host.getAttribute('aria-hidden') === 'true') destroyVideoWorkspace();
    else if (tab === 'evidence') mountVideoWorkspace();
  });
  videoVisibility.observe(host, { attributes: true, attributeFilter: ['aria-hidden'] });
  load(); buildShell(); persist();
  if (startupMessage) note(startupMessage, storageOK ? 'info' : 'warn');
  window.__FA360_RIVAL_DIAGNOSTICS__ = function () {
    var d = dossier();
    return {
      version: '1.36.1', eventingCandidates: liveCandidates ? liveCandidates.events.length : 0, quality: qualityAudit(d), schema: state.schema, storageKey: KEY, storageEnabled: storageOK,
      storageBlocked: storageBlocked, dossiers: state.dossiers.length, selected: state.selected,
      actions: d.actions.length, clips: d.actions.filter(clip).length,
      drafts: d.actions.filter(function (a) { return a.draft; }).length,
      phaseNames: SECTIONS.map(function (s) { return s.label; }),
      blockIds: SECTIONS.map(function (s) { return s.id; }),
      blockStatuses: SECTIONS.map(function (s) { return d.reportProfile.blocks[s.id].status; }),
      unclassifiedActions: d.actions.filter(function (a) { return !actionSection(a); }).length,
      decisions: d.matchPlan.decisions.length,
      orphanReferences: d.matchPlan.decisions.reduce(function (n, p) { return n + p.actionIds.filter(function (aid) { return !actionById(aid, d); }).length; }, 0),
      images: SECTIONS.filter(function (s) { return Boolean(d.reportProfile.blocks[s.id].visual.dataUrl); }).length,
      brand: d.reportProfile.brand, activeTab: tab
    };
  };
})();
