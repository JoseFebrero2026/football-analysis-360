/*
 * FA360 Rival dossier model, v2. Pure data functions; no DOM, storage or network.
 * The seven sections reproduce FA360_Estandar_Informes.json, CSU3-06.
 * Observation/review states are analyst input, never inferred from a video link.
 */
(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.FA360TeamReportModel = api;
}(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  'use strict';

  var SCHEMA = 'fa360-rival-v2';
  var LEGACY_SCHEMA = 'fa360-rival-v1';
  var MAX_DOSSIERS = 50;
  var MAX_ACTIONS = 500;
  var MAX_PLAYLIST_EXPORT_ACTIONS = 20;
  var MAX_PLAYLIST_EXPORT_SECONDS = 300;
  var MAX_VISUAL_BYTES = 600 * 1024;
  var MAX_DECISIONS = 1000;
  var MAX_TEXT_LENGTH = 20000;
  var MAX_DATA_STRING = Math.ceil(MAX_VISUAL_BYTES / 3) * 4 + 1024;
  var MAX_MEDIA_SIZE_BYTES = 512 * 1024 * 1024 * 1024;
  var MAX_MEDIA_DURATION = 7 * 24 * 60 * 60;
  var MAX_MEDIA_METADATA_LENGTH = 16384;
  var CLIP_END_TOLERANCE = 0.05;
  var MAX_MATCH_CLOCK_SOURCES = 50;
  var MAX_MATCH_CLOCK_SEGMENTS = 100;
  var MAX_MATCH_CLOCK_SECONDS = 24 * 60 * 60;
  var MATCH_PERIODS = [
    { id: 'first', label: '1.ª parte', start: 0, end: 2700 },
    { id: 'second', label: '2.ª parte', start: 2700, end: 5400 },
    { id: 'extra_first', label: 'Prórroga · 1.ª parte', start: 5400, end: 6300 },
    { id: 'extra_second', label: 'Prórroga · 2.ª parte', start: 6300, end: 7200 }
  ];
  var TRANSIENT_MEDIA_KEYS = new Set(['file', 'blob', 'bloburl', 'objecturl', 'dataurl',
    'base64', 'content', 'bytes', 'arraybuffer', 'buffer', 'src', 'stream', 'handle',
    'filehandle', 'path', 'localpath', 'absolutepath', 'webkitrelativepath']);
  var DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
  var own = function (object, key) { return Object.prototype.hasOwnProperty.call(object, key); };
  var idCounter = 0;

  function node(id, label, children, indicators) {
    return { id: id, label: label, children: children || [], indicators: indicators || [] };
  }
  var SECTIONS = [
    node('estructura', 'Estructura'),
    node('fase_ofensiva', 'Fase ofensiva', [
      node('inicio_juego', 'Inicio del juego'),
      node('desarrollo_juego', 'Desarrollo del juego'),
      node('finalizacion', 'Finalización')
    ]),
    node('transicion_ataque_defensa', 'Transición ataque-defensa', [], [
      'Presión / no presión', 'Repliegue', 'Reducción del espacio del balón',
      'Presión coordinada de los jugadores cercanos', 'Cierre del lado alejado'
    ]),
    node('fase_defensiva', 'Fase defensiva', [
      node('bloque_alto', 'Bloque alto', [], ['Presión', 'Tapa interior', 'Altura de la última línea']),
      node('bloque_medio', 'Bloque medio', [], ['Dentro / fuera', 'Participación de todos', 'Altura / repliegue']),
      node('bloque_bajo', 'Bloque bajo', [], ['Área', 'Centros', 'Zona / hombre', 'Borde del área', 'Pase atrás'])
    ]),
    node('transicion_defensa_ataque', 'Transición defensa-ataque', [], [
      'Combinar en el lado del balón', 'Buscar rupturas de la última línea', 'Cambiar al lado contrario'
    ]),
    node('abp_ofensivas', 'ABP ofensivas', [
      node('corners_ofensivos', 'Córneres'), node('faltas_ofensivas', 'Faltas')
    ]),
    node('abp_defensivas', 'ABP defensivas', [
      node('corners_defensivos', 'Córneres'), node('faltas_defensivas', 'Faltas')
    ])
  ];
  var SECTION_IDS = new Set(SECTIONS.map(function (s) { return s.id; }));
  var ACTION_FIELDS = ['phase', 'subphase', 'team', 'playername', 'sourcematch', 'videourl',
    'start', 'end', 'observation', 'interpretation', 'preparation', 'review', 'priority', 'extraurl'];

  function fail(message, code, path) {
    var error = new Error(message + (path ? ' [' + path + ']' : ''));
    error.name = 'FA360ModelError';
    error.code = code || 'INVALID_DATA';
    if (path) error.path = path;
    throw error;
  }

  function isRecord(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    var proto = Object.getPrototypeOf(value);
    // Also accepts plain JSON objects from another window/VM realm.
    return proto === null || Object.getPrototypeOf(proto) === null;
  }

  function record(value, path) {
    if (!isRecord(value)) fail('Se esperaba un objeto de datos.', 'INVALID_OBJECT', path);
    return value;
  }

  function ownValue(value, key, path) {
    var descriptor = Object.getOwnPropertyDescriptor(value, key);
    if (!descriptor) return undefined;
    if (!own(descriptor, 'value')) fail('No se permiten propiedades ejecutables.', 'UNSAFE_KEY', path || key);
    return descriptor.value;
  }

  // Clone own JSON data only. No inherited values, accessors or dangerous keys.
  // Retaining safe extension fields avoids discarding drafts/future annotations.
  function cloneData(value, path, seen, depth, budget) {
    path = path || 'datos';
    seen = seen || new Set();
    depth = depth || 0;
    budget = budget || { count: 0 };
    if (++budget.count > 750000 || depth > 30) fail('El respaldo es demasiado complejo.', 'DATA_LIMIT', path);
    if (value === null || typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      if (value.length > MAX_DATA_STRING) {
        if (/^data:image\//i.test(value)) fail('La imagen supera 600 KiB; no se ha recortado.', 'VISUAL_LIMIT', path);
        fail('Un valor supera el tamaño permitido.', 'DATA_LIMIT', path);
      }
      return value;
    }
    if (typeof value === 'number' && Number.isFinite(value)) return value;
    if (typeof value !== 'object') fail('El respaldo contiene un valor no serializable.', 'INVALID_VALUE', path);
    if (seen.has(value)) fail('El respaldo contiene referencias circulares.', 'INVALID_VALUE', path);
    if (!Array.isArray(value)) record(value, path);
    seen.add(value);
    var out = Array.isArray(value) ? [] : {};
    var descriptors = Object.getOwnPropertyDescriptors(value);
    Object.keys(descriptors).forEach(function (key) {
      if (Array.isArray(value) && key === 'length') return;
      if (DANGEROUS_KEYS.has(key)) fail('El respaldo contiene una clave no permitida.', 'UNSAFE_KEY', path + '.' + key);
      var descriptor = descriptors[key];
      if (!own(descriptor, 'value')) fail('No se permiten propiedades ejecutables.', 'UNSAFE_KEY', path + '.' + key);
      if (!descriptor.enumerable) return;
      if (Array.isArray(value) && !/^(0|[1-9]\d*)$/.test(key)) fail('La lista contiene propiedades no válidas.', 'INVALID_ARRAY', path);
      if (descriptor.value === undefined && !Array.isArray(value)) return;
      out[key] = cloneData(descriptor.value, path + '.' + key, seen, depth + 1, budget);
    });
    if (Array.isArray(value) && (out.length !== value.length || Object.keys(out).length !== value.length)) {
      fail('La lista contiene registros vacíos no válidos.', 'INVALID_ARRAY', path);
    }
    seen.delete(value);
    return out;
  }

  function text(value, fallback, path, max) {
    if (value === undefined || value === null) return fallback === undefined ? '' : fallback;
    if (typeof value !== 'string') fail('Se esperaba texto.', 'INVALID_TEXT', path);
    if (value.length > (max || MAX_TEXT_LENGTH)) fail('El texto supera el límite permitido; no se ha recortado.', 'TEXT_LIMIT', path);
    return value;
  }

  function fold(value) {
    return typeof value === 'string' ? value.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().replace(/\s+/g, ' ') : '';
  }

  function createId(prefix) {
    prefix = typeof prefix === 'string' && /^[A-Za-z][A-Za-z0-9_-]{0,19}$/.test(prefix) ? prefix : 'id';
    var random;
    if (typeof globalThis !== 'undefined' && globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
      random = globalThis.crypto.randomUUID();
    } else {
      random = Date.now().toString(36) + '_' + (++idCounter).toString(36) + '_' + Math.random().toString(36).slice(2, 12);
    }
    return prefix + '_' + random;
  }

  function safeId(value, fallback, path) {
    if (value === undefined || value === null || value === '') return fallback;
    if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) value = String(value);
    if (typeof value !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$/.test(value) || DANGEROUS_KEYS.has(value)) {
      fail('Identificador no válido; el respaldo no se ha modificado.', 'INVALID_ID', path);
    }
    return value;
  }

  function stable(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stable).join(',') + ']';
    return '{' + Object.keys(value).sort().map(function (k) { return JSON.stringify(k) + ':' + stable(value[k]); }).join(',') + '}';
  }

  function hash(value) {
    var s = typeof value === 'string' ? value : stable(value), a = 2166136261, b = 2246822507;
    for (var i = 0; i < s.length; i++) {
      a = Math.imul(a ^ s.charCodeAt(i), 16777619);
      b = Math.imul(b ^ s.charCodeAt(i), 3266489909);
    }
    return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0');
  }

  function cleanURL(value, allowEmpty) {
    if (value === '' || value === null || value === undefined) return allowEmpty === false ? null : '';
    if (typeof value !== 'string' || /[\u0000-\u001f\u007f]/.test(value)) return null;
    try {
      var url = new URL(value.trim());
      return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
    } catch (error) { return null; }
  }

  // Incomplete URL drafts are kept as text. Consumers must use cleanURL for href.
  function urlText(value, path) {
    var result = text(value, '', path, 4000);
    var compact = result.replace(/[\u0000-\u0020\u007f]/g, '');
    var scheme = /^([a-z][a-z0-9+.-]*):/i.exec(compact);
    if (scheme && !/^https?$/i.test(scheme[1])) fail('Solo se permiten direcciones http o https.', 'UNSAFE_URL', path);
    return result;
  }

  function seconds(value) {
    if (typeof value === 'number') {
      if (!Number.isFinite(value) || value < 0 || value > Number.MAX_SAFE_INTEGER / 1000) return null;
      return Math.max(0, Math.round(value * 1000) / 1000);
    }
    if (typeof value !== 'string' || !/^\d{1,8}(?::\d{1,2}){0,2}(?:\.\d{1,3})?$/.test(value.trim())) return null;
    var parts = value.trim().split(':').map(Number);
    if (parts.length > 1 && parts[parts.length - 1] >= 60) return null;
    if (parts.length === 3 && parts[1] >= 60) return null;
    var result = parts.reduce(function (total, part) { return total * 60 + part; }, 0);
    return Number.isFinite(result) && result <= Number.MAX_SAFE_INTEGER / 1000
      ? Math.round(result * 1000) / 1000 : null;
  }

  function formatTime(value) {
    var parsed = seconds(value);
    if (parsed === null) return '';
    var milliseconds = Math.round(parsed * 1000), whole = Math.floor(milliseconds / 1000);
    var h = Math.floor(whole / 3600), m = Math.floor(whole / 60) % 60, s = whole % 60;
    var fraction = milliseconds % 1000;
    return (h ? String(h).padStart(2, '0') + ':' : '') + String(m).padStart(2, '0') + ':' +
      String(s).padStart(2, '0') + (fraction ? '.' + String(fraction).padStart(3, '0') : '');
  }

  function youtube(value) {
    var address = cleanURL(value, false);
    if (!address) return null;
    var url = new URL(address), host = url.hostname.toLowerCase(), id = '';
    if (!['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com', 'youtube-nocookie.com',
      'www.youtube-nocookie.com', 'youtu.be', 'www.youtu.be'].includes(host)) return null;
    if (host === 'youtu.be' || host === 'www.youtu.be') id = url.pathname.split('/')[1] || '';
    else if (url.pathname === '/watch') id = url.searchParams.get('v') || '';
    else if (/^\/(embed|live|shorts|v)\//.test(url.pathname)) id = url.pathname.split('/')[2] || '';
    return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
  }

  // Persist metadata only. Browser File/Blob instances already fail cloneData;
  // these checks also reject JSON-shaped copies of transient handles or bytes.
  function assertMediaMetadata(value, path) {
    if (typeof value === 'string') {
      if (/^(?:blob|data|file|filesystem):/i.test(value.replace(/[\u0000-\u0020\u007f]/g, ''))) {
        fail('El respaldo del vídeo solo puede contener metadatos, no archivos ni direcciones temporales.', 'UNSAFE_MEDIA_DATA', path);
      }
      return;
    }
    if (!value || typeof value !== 'object') return;
    Object.keys(value).forEach(function (key) {
      var compact = key.toLowerCase().replace(/[^a-z]/g, '');
      if (TRANSIENT_MEDIA_KEYS.has(compact)) {
        fail('El respaldo del vídeo no puede incluir archivos, contenido ni rutas locales.', 'UNSAFE_MEDIA_DATA', path + '.' + key);
      }
      assertMediaMetadata(value[key], path + '.' + key);
    });
  }

  function normalizeMediaSource(value, path) {
    path = path || 'media';
    if (value === undefined || value === null) return null;
    var source = cloneData(record(value, path), path);
    assertMediaMetadata(source, path);
    if (JSON.stringify(source).length > MAX_MEDIA_METADATA_LENGTH) {
      fail('Los metadatos del vídeo superan el límite permitido; no se han recortado.', 'MEDIA_LIMIT', path);
    }
    if (source.kind === 'youtube') {
      var address = cleanURL(source.url, false);
      if (!address || !youtube(address)) fail('La fuente debe contener un enlace válido de YouTube.', 'INVALID_MEDIA_SOURCE', path + '.url');
      source.url = address;
      return source;
    }
    if (source.kind !== 'local') fail('Tipo de fuente de vídeo no reconocido.', 'INVALID_MEDIA_SOURCE', path + '.kind');
    source.id = safeId(source.id, null, path + '.id');
    if (!source.id || !/^local_[A-Za-z0-9_-]+$/.test(source.id)) {
      fail('La referencia del archivo local debe tener un identificador local válido.', 'INVALID_MEDIA_SOURCE', path + '.id');
    }
    source.name = text(source.name, '', path + '.name', 1024);
    if (!source.name.trim() || /[\u0000-\u001f\u007f/\\]/.test(source.name)) {
      fail('Indica el nombre del archivo de vídeo, sin una ruta local.', 'INVALID_MEDIA_SOURCE', path + '.name');
    }
    if (!Number.isSafeInteger(source.size) || source.size <= 0 || source.size > MAX_MEDIA_SIZE_BYTES) {
      fail('El tamaño declarado del archivo de vídeo no es válido.', 'INVALID_MEDIA_SOURCE', path + '.size');
    }
    if (!Number.isSafeInteger(source.lastModified) || source.lastModified < 0) {
      fail('La fecha de modificación declarada del vídeo no es válida.', 'INVALID_MEDIA_SOURCE', path + '.lastModified');
    }
    if (typeof source.duration !== 'number' || !Number.isFinite(source.duration) || source.duration <= 0 || source.duration > MAX_MEDIA_DURATION) {
      fail('La duración declarada del vídeo no es válida.', 'INVALID_MEDIA_SOURCE', path + '.duration');
    }
    source.mime = text(source.mime, '', path + '.mime', 120);
    if (source.mime && !/^(?:video\/[a-z0-9][a-z0-9.+-]*|application\/octet-stream)$/i.test(source.mime)) {
      fail('El tipo declarado del archivo debe corresponder a un vídeo.', 'INVALID_MEDIA_SOURCE', path + '.mime');
    }
    if (own(source, 'url')) fail('Un archivo local se vincula por sus metadatos, no por una URL.', 'UNSAFE_MEDIA_DATA', path + '.url');
    return source;
  }

  function clipSource(action) {
    try {
      if (!isRecord(action)) return null;
      var media = ownValue(action, 'media', 'action.media');
      // An explicit source is authoritative. Never attach a bad local interval
      // to an unrelated legacy YouTube URL as a silent fallback.
      if (media !== undefined && media !== null) {
        var source = normalizeMediaSource(media);
        // action.media stores local descriptors only. YouTube actions retain
        // their existing videourl field so editor, export and player agree.
        return source && source.kind === 'local' ? source : null;
      }
      var address = ownValue(action, 'videourl', 'action.videourl');
      return youtube(address) ? { kind: 'youtube', url: cleanURL(address, false) } : null;
    } catch (error) { return null; }
  }

  function hasClip(action) {
    try {
      var source = clipSource(action);
      if (!source) return false;
      var start = seconds(ownValue(action, 'start', 'action.start'));
      var end = seconds(ownValue(action, 'end', 'action.end'));
      if (start === null || end === null || end <= start) return false;
      return source.kind !== 'local' || start < source.duration && end <= source.duration + CLIP_END_TOLERANCE;
    } catch (error) { return false; }
  }

  function normalizeVideoWorkspace(value) {
    var path = 'videoWorkspace';
    var workspace = value === undefined || value === null ? {} : cloneData(record(value, path), path);
    workspace.source = normalizeMediaSource(workspace.source, path + '.source');
    // Keep old backups byte-for-byte compatible in shape. A clock is optional
    // and never changes the file-time markers or saved evidence intervals.
    if (own(workspace, 'matchClock')) workspace.matchClock = normalizeMatchClock(workspace.matchClock);
    var drafts = optionalRecord(workspace.markerDrafts, path + '.markerDrafts');
    ['inPoint', 'outPoint'].forEach(function (field) {
      var raw = workspace[field], parsed = seconds(raw);
      if (raw === undefined || raw === null || raw === '') {
        workspace[field] = null;
      } else if (parsed !== null) {
        workspace[field] = parsed;
        delete drafts[field];
      } else {
        if (typeof raw !== 'string' && !(typeof raw === 'number' && Number.isFinite(raw))) {
          fail('La marca debe contener un tiempo o quedar vacía.', 'INVALID_MARKER', path + '.' + field);
        }
        if (typeof raw === 'string') text(raw, '', path + '.' + field);
        workspace[field] = null;
        drafts[field] = raw;
      }
      if (own(drafts, field) && typeof drafts[field] !== 'string' && !(typeof drafts[field] === 'number' && Number.isFinite(drafts[field]))) {
        fail('El borrador de una marca debe conservar texto o un número.', 'INVALID_MARKER', path + '.markerDrafts.' + field);
      }
    });
    if (Object.keys(drafts).length) workspace.markerDrafts = drafts;
    else delete workspace.markerDrafts;
    // Keep numeric ranges even if incomplete, reversed or outside the source.
    // The viewer explains issues; importing a draft must not discard a dossier.
    return workspace;
  }

  function matchPeriod(value) {
    return MATCH_PERIODS.find(function (period) { return period.id === value; }) || null;
  }

  function matchNumber(value, maximum) {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= maximum
      ? Math.round(value * 1000) / 1000 : null;
  }

  // Match minutes stay separate from the video clock. For example, 45+02:10
  // in the first half and 47:10 in the second are different match instants.
  function parseMatchTime(value, periodId) {
    var period = matchPeriod(periodId);
    if (!period || typeof value !== 'string') return null;
    var raw = value.trim(), parts, result;
    if (/^\d{1,4}:\d{2}(?:\.\d{1,3})?$/.test(raw)) {
      result = seconds(raw);
    } else if ((parts = /^(45|90|105|120)\+(\d{1,4}:\d{2}(?:\.\d{1,3})?)$/.exec(raw))) {
      if (Number(parts[1]) * 60 !== period.end) return null;
      var added = seconds(parts[2]);
      result = added === null ? null : period.end + added;
    } else return null;
    return result !== null && result >= period.start && result <= MAX_MATCH_CLOCK_SECONDS
      ? Math.round(result * 1000) / 1000 : null;
  }

  function formatMatchTime(value, periodId) {
    var period = matchPeriod(periodId), parsed = matchNumber(value, MAX_MATCH_CLOCK_SECONDS);
    if (!period || parsed === null || parsed < period.start) return '';
    var added = parsed > period.end, shown = added ? Math.round((parsed - period.end) * 1000) : Math.round(parsed * 1000);
    var whole = Math.floor(shown / 1000), fraction = shown % 1000;
    return (added ? String(period.end / 60) + '+' : '') + String(Math.floor(whole / 60)).padStart(2, '0') + ':' +
      String(whole % 60).padStart(2, '0') + (fraction ? '.' + String(fraction).padStart(3, '0') : '');
  }

  function matchClockSourceKey(value) {
    try {
      var source = normalizeMediaSource(value);
      if (!source) return '';
      return source.kind === 'youtube' ? 'youtube:' + youtube(source.url)
        : JSON.stringify(['local', source.id, source.size, Math.round(source.duration * 1000)]);
    } catch (error) { return ''; }
  }

  function normalizeMatchClock(value) {
    var path = 'matchClock';
    var clock = value === undefined || value === null ? {} : cloneData(record(value, path), path);
    if (clock.version === undefined) clock.version = 1;
    if (clock.version !== 1) fail('Versión del reloj de partido no reconocida.', 'INVALID_MATCH_CLOCK', path + '.version');
    if (clock.sources === undefined) clock.sources = [];
    if (!Array.isArray(clock.sources)) fail('Las sincronizaciones deben contener una lista de vídeos.', 'INVALID_ARRAY', path + '.sources');
    if (clock.sources.length > MAX_MATCH_CLOCK_SOURCES) {
      fail('El reloj supera el límite de 50 vídeos; no se ha recortado.', 'MATCH_CLOCK_LIMIT', path + '.sources');
    }
    var sourceIds = new Set(), segmentIds = new Set();
    clock.sources.forEach(function (entry, sourceIndex) {
      var sourcePath = path + '.sources.' + sourceIndex;
      record(entry, sourcePath);
      entry.source = normalizeMediaSource(entry.source, sourcePath + '.source');
      if (!entry.source) fail('Cada sincronización necesita una fuente de vídeo.', 'INVALID_MATCH_CLOCK', sourcePath + '.source');
      // Reusing a local ID with contradictory size/duration is not a second
      // source: reject the ambiguous backup instead of choosing one silently.
      var identity = entry.source.kind === 'local' ? 'local:' + entry.source.id : 'youtube:' + youtube(entry.source.url);
      if (sourceIds.has(identity)) fail('La sincronización contiene un vídeo duplicado o ambiguo.', 'DUPLICATE_ID', sourcePath + '.source');
      sourceIds.add(identity);
      if (entry.segments === undefined) entry.segments = [];
      if (!Array.isArray(entry.segments)) fail('Los tramos continuos deben ser una lista.', 'INVALID_ARRAY', sourcePath + '.segments');
      if (entry.segments.length > MAX_MATCH_CLOCK_SEGMENTS) {
        fail('El vídeo supera el límite de 100 tramos de reloj; no se han recortado.', 'MATCH_CLOCK_LIMIT', sourcePath + '.segments');
      }
      entry.segments.forEach(function (segment, index) {
        var segmentPath = sourcePath + '.segments.' + index;
        record(segment, segmentPath);
        segment.id = safeId(segment.id, null, segmentPath + '.id');
        if (!segment.id) fail('El tramo necesita un identificador.', 'INVALID_ID', segmentPath + '.id');
        if (segmentIds.has(segment.id)) fail('Identificador de tramo de reloj duplicado.', 'DUPLICATE_ID', segmentPath + '.id');
        segmentIds.add(segment.id);
        var period = matchPeriod(segment.period);
        if (!period) fail('Selecciona el periodo del partido para este tramo.', 'INVALID_MATCH_CLOCK', segmentPath + '.period');
        ['videoStart', 'videoEnd', 'matchStart'].forEach(function (field) {
          var parsed = matchNumber(segment[field], field === 'matchStart' ? MAX_MATCH_CLOCK_SECONDS : MAX_MEDIA_DURATION);
          if (parsed === null) fail('Los tiempos del tramo deben ser segundos válidos, sin valores negativos.', 'INVALID_MATCH_TIME', segmentPath + '.' + field);
          segment[field] = parsed;
        });
        if (segment.videoEnd <= segment.videoStart) fail('El final del tramo debe estar después del inicio.', 'INVALID_MATCH_TIME', segmentPath);
        if (entry.source.kind === 'local' && segment.videoEnd > entry.source.duration) {
          fail('El tramo de reloj supera la duración del vídeo.', 'INVALID_MATCH_TIME', segmentPath + '.videoEnd');
        }
        if (segment.matchStart < period.start || segment.matchStart + segment.videoEnd - segment.videoStart > MAX_MATCH_CLOCK_SECONDS) {
          fail('El minuto del partido no corresponde al periodo o supera el límite permitido.', 'INVALID_MATCH_TIME', segmentPath + '.matchStart');
        }
      });
      for (var i = 0; i < entry.segments.length; i++) {
        var current = entry.segments[i];
        for (var j = 0; j < i; j++) {
          var previous = entry.segments[j];
          if (current.videoStart < previous.videoEnd && previous.videoStart < current.videoEnd) {
            fail('Los tramos de reloj se solapan en el vídeo. Ajusta sus límites.', 'MATCH_CLOCK_OVERLAP', sourcePath + '.segments.' + i);
          }
          var currentEnd = Math.round((current.matchStart + current.videoEnd - current.videoStart) * 1000) / 1000;
          var previousEnd = Math.round((previous.matchStart + previous.videoEnd - previous.videoStart) * 1000) / 1000;
          if (current.period === previous.period && current.matchStart < previousEnd && previous.matchStart < currentEnd) {
            fail('Dos tramos asignan imágenes distintas al mismo minuto del periodo.', 'MATCH_CLOCK_OVERLAP', sourcePath + '.segments.' + i);
          }
        }
      }
    });
    return clock;
  }

  function canonicalClockSource(clock, source) {
    if (!source || source.kind !== 'local') return source;
    var entry = clock.sources.find(function (item) {
      return item.source.kind === 'local' && item.source.id === source.id;
    });
    if (!entry) return source;
    if (entry.source.size !== source.size || Math.abs(entry.source.duration - source.duration) > 1) {
      fail('El archivo tiene el mismo identificador, pero su tamaño o duración no coincide con el vídeo sincronizado. Selecciona el original.',
        'INVALID_MEDIA_SOURCE', 'matchClock.source');
    }
    // Browser metadata can vary slightly across decoders. Preserve the saved
    // descriptor as the canonical identity; never shift or rescale its marks.
    return entry.source;
  }

  function canonicalMatchClockSource(value, source) {
    var safe = normalizeMediaSource(source);
    return canonicalClockSource(normalizeMatchClock(value), safe);
  }

  function matchClockSegments(value, source) {
    try {
      var safe = normalizeMediaSource(source);
      if (!safe) return [];
      var clock = normalizeMatchClock(value), key = matchClockSourceKey(canonicalClockSource(clock, safe));
      var entry = clock.sources.find(function (item) { return matchClockSourceKey(item.source) === key; });
      return entry ? entry.segments : [];
    } catch (error) { return []; }
  }

  function matchClockAt(value, source, videoSeconds) {
    var videoTime = matchNumber(videoSeconds, MAX_MEDIA_DURATION);
    if (videoTime === null) return null;
    var candidates = matchClockSegments(value, source).filter(function (segment) {
      return videoTime >= segment.videoStart && videoTime <= segment.videoEnd;
    });
    // Adjacent segments may share an endpoint. The segment beginning at that
    // frame owns it; a range ending there can still use the previous segment.
    candidates.sort(function (a, b) { return b.videoStart - a.videoStart; });
    if (!candidates.length) return null;
    var segment = candidates[0], matchTime = Math.round((segment.matchStart + videoTime - segment.videoStart) * 1000) / 1000;
    return { period: segment.period, seconds: matchTime, label: formatMatchTime(matchTime, segment.period), segmentId: segment.id };
  }

  function matchClockToVideo(value, source, periodId, matchTime) {
    var period = matchPeriod(periodId);
    var parsed = typeof matchTime === 'string' ? parseMatchTime(matchTime, periodId) : matchNumber(matchTime, MAX_MATCH_CLOCK_SECONDS);
    if (!period || parsed === null || parsed < period.start) return null;
    var candidates = matchClockSegments(value, source).filter(function (segment) {
      var end = Math.round((segment.matchStart + segment.videoEnd - segment.videoStart) * 1000) / 1000;
      return segment.period === periodId && parsed >= segment.matchStart && parsed <= end;
    });
    candidates.sort(function (a, b) { return b.matchStart - a.matchStart; });
    if (!candidates.length) return null;
    var segment = candidates[0];
    return { videoTime: Math.round((segment.videoStart + parsed - segment.matchStart) * 1000) / 1000,
      period: periodId, seconds: parsed, label: formatMatchTime(parsed, periodId), segmentId: segment.id };
  }

  function matchClockRange(value, source, videoStart, videoEnd) {
    var start = matchNumber(videoStart, MAX_MEDIA_DURATION), end = matchNumber(videoEnd, MAX_MEDIA_DURATION);
    if (start === null || end === null || end <= start) return null;
    var segments = matchClockSegments(value, source).filter(function (segment) {
      return start >= segment.videoStart && end <= segment.videoEnd;
    });
    if (segments.length !== 1) return null;
    var segment = segments[0];
    var from = Math.round((segment.matchStart + start - segment.videoStart) * 1000) / 1000;
    var to = Math.round((segment.matchStart + end - segment.videoStart) * 1000) / 1000;
    return { period: segment.period, start: from, end: to,
      startLabel: formatMatchTime(from, segment.period), endLabel: formatMatchTime(to, segment.period), segmentId: segment.id };
  }

  function videoWorkspaceIssues(value) {
    var workspace;
    try { workspace = normalizeVideoWorkspace(value); }
    catch (error) { return [error.code === 'INVALID_MEDIA_SOURCE' || error.code === 'UNSAFE_MEDIA_DATA' ? 'invalid_source' : 'invalid_workspace']; }
    var issues = [], start = workspace.inPoint, end = workspace.outPoint, source = workspace.source;
    if (workspace.markerDrafts && own(workspace.markerDrafts, 'inPoint')) issues.push('invalid_in_point');
    if (workspace.markerDrafts && own(workspace.markerDrafts, 'outPoint')) issues.push('invalid_out_point');
    if (!source && (start !== null || end !== null)) issues.push('missing_source');
    if ((start === null) !== (end === null)) issues.push('incomplete_range');
    if (start !== null && end !== null && end <= start) issues.push('inverted_or_empty_range');
    if (source && source.kind === 'local') {
      if (start !== null && start >= source.duration) issues.push('in_point_outside_source');
      if (end !== null && end > source.duration + CLIP_END_TOLERANCE) issues.push('out_point_outside_source');
    }
    return issues;
  }

  function normalizeVideoPlaylist(value) {
    var path = 'videoPlaylist';
    var playlist = value === undefined || value === null ? {} : cloneData(record(value, path), path);
    if (playlist.actionIds === undefined) playlist.actionIds = [];
    if (!Array.isArray(playlist.actionIds)) fail('La selección de vídeo debe contener una lista de referencias.', 'INVALID_ARRAY', path + '.actionIds');
    if (playlist.actionIds.length > MAX_ACTIONS) {
      fail('La selección supera el límite de 500 referencias; no se ha importado ni recortado.', 'PLAYLIST_LIMIT', path + '.actionIds');
    }
    var used = new Set();
    playlist.actionIds = playlist.actionIds.map(function (id, index) {
      var idPath = path + '.actionIds.' + index, result = safeId(id, null, idPath);
      if (!result) fail('Una referencia de la selección no puede estar vacía.', 'INVALID_ID', idPath);
      if (used.has(result)) fail('Una acción aparece repetida en la selección.', 'DUPLICATE_ID', idPath);
      used.add(result);
      return result; // Missing actions remain explicit references, as in the match plan.
    });
    return playlist;
  }

  function resolveVideoPlaylist(dossier) {
    record(dossier, 'dossier');
    var playlist = normalizeVideoPlaylist(ownValue(dossier, 'videoPlaylist', 'videoPlaylist'));
    var rawActions = ownValue(dossier, 'actions', 'actions');
    if (rawActions === undefined) rawActions = [];
    if (!Array.isArray(rawActions)) fail('Las acciones deben ser una lista.', 'INVALID_ARRAY', 'actions');
    if (rawActions.length > MAX_ACTIONS) fail('El informe supera el límite de 500 acciones.', 'ACTION_LIMIT', 'actions');
    // Resolve only within this dossier and return snapshots, never live action references.
    var actions = cloneData(rawActions, 'actions'), byId = new Map();
    actions.forEach(function (action, index) {
      var path = 'actions.' + index;
      record(action, path);
      var id = safeId(action.id, null, path + '.id');
      if (!id) fail('La acción debe tener un identificador antes de seleccionarla.', 'INVALID_ID', path + '.id');
      if (byId.has(id)) fail('Identificador de acción duplicado; las referencias serían ambiguas.', 'DUPLICATE_ID', path + '.id');
      byId.set(id, action);
    });
    return playlist.actionIds.map(function (id) {
      var action = byId.get(id) || null, source = action ? clipSource(action) : null;
      var issue = !action ? 'missing_action' : !hasClip(action) ? 'invalid_clip' :
        source.kind !== 'local' ? 'non_local_source' : null;
      return { actionId: id, action: action, sectionId: action ? sectionForAction(action) : null, issue: issue };
    });
  }

  function playlistExportPlan(dossier) {
    var rows = resolveVideoPlaylist(dossier), source = null, intervals = [], issues = [], totalMilliseconds = 0;
    var messages = {
      missing_action: 'Una acción seleccionada ya no está disponible. Quítala de la selección o recupera su evidencia.',
      invalid_clip: 'Una acción seleccionada no tiene un intervalo de vídeo válido. Revisa sus marcas y su fuente.',
      non_local_source: 'La exportación necesita el archivo local de todas las acciones seleccionadas.',
      mixed_sources: 'Todas las acciones de esta exportación deben pertenecer al mismo vídeo local.',
      source_metadata_mismatch: 'Las referencias del mismo vídeo contienen tamaños o duraciones incompatibles.',
      empty_playlist: 'Selecciona al menos una acción para preparar la exportación.',
      too_many_actions: 'Puedes preparar hasta 20 acciones por exportación. La selección completa se conserva.',
      duration_limit: 'La duración total seleccionada supera cinco minutos. Reduce la selección para exportarla.'
    };
    function issue(code, actionId) { issues.push({ code: code, actionId: actionId || null, message: messages[code] }); }
    if (!rows.length) issue('empty_playlist');
    if (rows.length > MAX_PLAYLIST_EXPORT_ACTIONS) issue('too_many_actions');
    rows.forEach(function (row) {
      var action = row.action, start = action ? seconds(action.start) : null, end = action ? seconds(action.end) : null;
      if (action && hasClip(action)) totalMilliseconds += Math.round(end * 1000) - Math.round(start * 1000);
      if (row.issue) { issue(row.issue, row.actionId); return; }
      var currentSource = clipSource(action);
      if (!source) source = currentSource;
      else if (currentSource.id !== source.id) issue('mixed_sources', row.actionId);
      else if (currentSource.size !== source.size || Math.abs(currentSource.duration - source.duration) > 1) {
        issue('source_metadata_mismatch', row.actionId);
      }
      var interval = { actionId: row.actionId, sectionId: row.sectionId, start: start, end: end };
      ['phase', 'subphase', 'playername', 'team', 'review', 'observation', 'interpretation',
        'preparation', 'sourcematch', 'priority'].forEach(function (field) {
        interval[field] = text(action[field], '', 'actions.' + row.actionId + '.' + field);
      });
      intervals.push(interval);
    });
    var totalDuration = totalMilliseconds / 1000;
    if (totalMilliseconds > MAX_PLAYLIST_EXPORT_SECONDS * 1000) issue('duration_limit');
    // A blocked selection never yields an accidentally exportable partial list.
    return { source: issues.length ? null : source, intervals: issues.length ? [] : intervals,
      totalDuration: totalDuration, issues: issues };
  }

  function sectionForAction(action) {
    if (!action || typeof action !== 'object') return null;
    if (typeof action.sectionId === 'string' && action.sectionId.trim()) {
      return SECTION_IDS.has(action.sectionId) ? action.sectionId : null;
    }
    var phase = fold(action.phase), subphase = fold(action.subphase);
    if (phase === 'estructura') return 'estructura';
    if (['fase ofensiva', 'organizacion ofensiva', 'momentos con balon', 'ofensiva'].includes(phase)) return 'fase_ofensiva';
    if (['fase defensiva', 'organizacion defensiva', 'momentos sin balon', 'defensiva'].includes(phase)) return 'fase_defensiva';
    if (phase === 'transicion ataque defensa') return 'transicion_ataque_defensa';
    if (phase === 'transicion defensa ataque') return 'transicion_defensa_ataque';
    if (phase === 'abp ofensivas') return 'abp_ofensivas';
    if (phase === 'abp defensivas') return 'abp_defensivas';
    if (['acciones a balon parado', 'accion a balon parado', 'abp'].includes(phase)) {
      var attacking = /\bofensiv[oa]s?\b/.test(subphase);
      var defending = /\bdefensiv[oa]s?\b/.test(subphase);
      if (attacking !== defending) return attacking ? 'abp_ofensivas' : 'abp_defensivas';
    }
    return null;
  }

  function planSectionForAction(action, dossier) {
    if (!action || !dossier) return null;
    var team = fold(action.team);
    if (!team) return null;
    var ownTeam = fold(dossier.own), rival = fold(dossier.name);
    var isOwn = Boolean(ownTeam && team === ownTeam) || ['propio', 'equipo propio', 'own team'].includes(team);
    var isRival = Boolean(rival && team === rival) || ['rival', 'equipo rival', 'opponent', 'opposition'].includes(team);
    if (isOwn === isRival) return null;
    var section = sectionForAction(action);
    if (!section || isOwn) return section;
    var inverse = {
      estructura: 'estructura', fase_ofensiva: 'fase_defensiva', fase_defensiva: 'fase_ofensiva',
      transicion_ataque_defensa: 'transicion_defensa_ataque', transicion_defensa_ataque: 'transicion_ataque_defensa',
      abp_ofensivas: 'abp_defensivas', abp_defensivas: 'abp_ofensivas'
    };
    return inverse[section] || null;
  }

  function validateVisualDataUrl(value, path) {
    path = path || 'visual.dataUrl';
    if (value === '' || value === undefined || value === null) return '';
    if (typeof value !== 'string') fail('La imagen debe ser una cadena data:image.', 'INVALID_VISUAL', path);
    if (value.length > Math.ceil(MAX_VISUAL_BYTES / 3) * 4 + 64) fail('La imagen supera 600 KiB; no se ha recortado.', 'VISUAL_LIMIT', path);
    var match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(value);
    if (!match || match[2].length % 4 !== 0) fail('Solo se admiten imágenes PNG, JPEG o WebP en base64; no SVG ni enlaces externos.', 'INVALID_VISUAL', path);
    var data = match[2], padding = /==$/.test(data) ? 2 : (/=$/.test(data) ? 1 : 0);
    if (data.length * 3 / 4 - padding > MAX_VISUAL_BYTES) fail('La imagen supera 600 KiB; no se ha recortado.', 'VISUAL_LIMIT', path);
    var alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', bytes = [], accumulator = 0, bits = 0;
    for (var i = 0; i < Math.min(data.length, 24) && data[i] !== '='; i++) {
      accumulator = (accumulator << 6) | alphabet.indexOf(data[i]); bits += 6;
      if (bits >= 8) { bits -= 8; bytes.push((accumulator >> bits) & 255); }
    }
    var mime = match[1].toLowerCase();
    var png = [137, 80, 78, 71, 13, 10, 26, 10].every(function (n, index) { return bytes[index] === n; });
    var jpeg = bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
    var webp = [82, 73, 70, 70].every(function (n, index) { return bytes[index] === n; }) &&
      [87, 69, 66, 80].every(function (n, index) { return bytes[index + 8] === n; });
    if (!(mime === 'png' && png || mime === 'jpeg' && jpeg || mime === 'webp' && webp)) {
      fail('El contenido de la imagen no corresponde a su formato declarado.', 'INVALID_VISUAL', path);
    }
    return value;
  }

  function choice(value, options, fallback, path) {
    if (value === undefined || value === null || value === '') return fallback;
    if (!options.includes(value)) fail('Estado o valor no reconocido: ' + String(value) + '.', 'INVALID_CHOICE', path);
    return value;
  }

  function optionalRecord(value, path) {
    return value === undefined || value === null ? {} : record(value, path);
  }

  function normalizeProfile(value, ownTeam) {
    var profile = optionalRecord(value, 'reportProfile');
    profile.brand = choice(profile.brand, ['fa360', 'fc_goa'], fold(ownTeam) === 'fc goa' ? 'fc_goa' : 'fa360', 'reportProfile.brand');
    profile.structure = optionalRecord(profile.structure, 'reportProfile.structure');
    profile.structure.system = text(profile.structure.system, '', 'reportProfile.structure.system', 200);
    profile.structure.notes = text(profile.structure.notes, '', 'reportProfile.structure.notes');
    profile.blocks = optionalRecord(profile.blocks, 'reportProfile.blocks');
    SECTIONS.forEach(function (section) {
      var path = 'reportProfile.blocks.' + section.id;
      var block = optionalRecord(profile.blocks[section.id], path);
      block.summary = text(block.summary, '', path + '.summary');
      block.cue = text(block.cue, '', path + '.cue', 4000);
      block.status = choice(block.status, ['pending', 'partial', 'reviewed'], 'pending', path + '.status');
      block.visual = optionalRecord(block.visual, path + '.visual');
      block.visual.dataUrl = validateVisualDataUrl(block.visual.dataUrl, path + '.visual.dataUrl');
      block.visual.caption = text(block.visual.caption, '', path + '.visual.caption', 4000);
      block.visual.source = text(block.visual.source, '', path + '.visual.source', 4000);
      profile.blocks[section.id] = block;
    });
    return profile;
  }

  function normalizeAction(value, index, dossierId, used) {
    var path = 'actions.' + index, action = record(value, path);
    action.id = safeId(action.id, 'a_import_' + hash(dossierId + ':' + index + ':' + stable(action)), path + '.id');
    if (used.has(action.id)) fail('Identificador de acción duplicado; las referencias serían ambiguas.', 'DUPLICATE_ID', path + '.id');
    used.add(action.id);
    ACTION_FIELDS.forEach(function (field) {
      if (field === 'start' || field === 'end') {
        if (typeof action[field] === 'number' && Number.isFinite(action[field])) action[field] = String(action[field]);
      }
      action[field] = text(action[field], field === 'review' ? 'Pendiente' : (field === 'priority' ? 'Media' : ''), path + '.' + field);
    });
    action.videourl = urlText(action.videourl, path + '.videourl');
    action.extraurl = urlText(action.extraurl, path + '.extraurl');
    if (action.media !== undefined && action.media !== null) {
      action.media = normalizeMediaSource(action.media, path + '.media');
      if (action.media.kind !== 'local') fail('Las acciones de YouTube utilizan videourl; media se reserva para archivos locales.', 'INVALID_MEDIA_SOURCE', path + '.media.kind');
    }
    if (action.sectionId !== undefined && action.sectionId !== null) action.sectionId = text(action.sectionId, '', path + '.sectionId', 200);
    // Unknown explicit section IDs and original phase/subphase text are retained.
    if (!action.sectionId) action.sectionId = sectionForAction(action);
    return action;
  }

  function normalizePlan(value, dossierId, used) {
    var plan = optionalRecord(value, 'matchPlan');
    if (plan.decisions === undefined) plan.decisions = [];
    if (!Array.isArray(plan.decisions)) fail('Las decisiones deben ser una lista.', 'INVALID_ARRAY', 'matchPlan.decisions');
    if (plan.decisions.length > MAX_DECISIONS) fail('El plan supera el límite de 1000 decisiones; no se ha recortado.', 'DECISION_LIMIT', 'matchPlan.decisions');
    plan.decisions = plan.decisions.map(function (value, index) {
      var path = 'matchPlan.decisions.' + index, decision = record(value, path);
      decision.id = safeId(decision.id, 'p_import_' + hash(dossierId + ':' + index + ':' + stable(decision)), path + '.id');
      if (used.has(decision.id)) fail('Identificador duplicado dentro del informe.', 'DUPLICATE_ID', path + '.id');
      used.add(decision.id);
      decision.sectionId = decision.sectionId === null || decision.sectionId === undefined ? null : text(decision.sectionId, '', path + '.sectionId', 200);
      ['text', 'owner', 'trigger'].forEach(function (field) { decision[field] = text(decision[field], '', path + '.' + field); });
      decision.status = choice(decision.status, ['draft', 'agreed'], 'draft', path + '.status');
      if (decision.actionIds === undefined) decision.actionIds = [];
      if (!Array.isArray(decision.actionIds)) fail('Las referencias de evidencia deben ser una lista.', 'INVALID_ARRAY', path + '.actionIds');
      decision.actionIds = decision.actionIds.map(function (id, position) {
        var result = safeId(id, null, path + '.actionIds.' + position);
        if (!result) fail('Una referencia de evidencia no puede estar vacía.', 'INVALID_ID', path + '.actionIds.' + position);
        return result; // Intentionally keep references to deleted/missing actions.
      });
      return decision;
    });
    return plan;
  }

  function normalizeDossier(raw) {
    record(raw, 'dossier');
    var rawActions = ownValue(raw, 'actions', 'actions');
    if (Array.isArray(rawActions) && rawActions.length > MAX_ACTIONS) fail('El informe supera el límite de 500 acciones; no se ha importado ni recortado.', 'ACTION_LIMIT', 'actions');
    var dossier = cloneData(raw, 'dossier');
    dossier.id = safeId(dossier.id, 'd_import_' + hash(dossier), 'dossier.id');
    dossier.own = text(dossier.own, 'FC Goa', 'own', 200);
    ['name', 'comp', 'date'].forEach(function (field) { dossier[field] = text(dossier[field], '', field, 200); });
    dossier.official = urlText(dossier.official, 'official');
    dossier.primaryvideo = urlText(dossier.primaryvideo, 'primaryvideo');
    dossier.context = text(dossier.context, '', 'context');
    if (dossier.actions === undefined) dossier.actions = [];
    if (!Array.isArray(dossier.actions)) fail('Las acciones deben ser una lista.', 'INVALID_ARRAY', 'actions');
    var used = new Set();
    dossier.actions = dossier.actions.map(function (action, index) { return normalizeAction(action, index, dossier.id, used); });
    dossier.reportProfile = normalizeProfile(dossier.reportProfile, dossier.own);
    dossier.matchPlan = normalizePlan(dossier.matchPlan, dossier.id, used);
    dossier.videoWorkspace = normalizeVideoWorkspace(dossier.videoWorkspace);
    dossier.videoPlaylist = normalizeVideoPlaylist(dossier.videoPlaylist);
    return dossier;
  }

  function createDossier(options) {
    var raw = options === undefined ? {} : cloneData(record(options, 'opciones'), 'opciones');
    if (raw.id === undefined || raw.id === null || raw.id === '') raw.id = createId('d');
    return normalizeDossier(raw);
  }

  function comparable(dossier) {
    var body = {};
    Object.keys(dossier).forEach(function (key) { if (key !== 'id') body[key] = dossier[key]; });
    return stable(body);
  }

  // A conflict gets a deterministic alternate dossier ID. Reimporting the same
  // conflict is idempotent, while action IDs and all plan references stay local.
  function appendDossier(list, dossier) {
    var existing = list.find(function (item) { return item.id === dossier.id; });
    if (!existing) {
      if (list.length >= MAX_DOSSIERS) fail('La combinación supera el límite de 50 informes; no se ha aplicado.', 'DOSSIER_LIMIT');
      list.push(dossier); return dossier.id;
    }
    var body = comparable(dossier);
    if (comparable(existing) === body) return existing.id;
    var base = dossier.id.slice(0, 68) + '_copy_' + hash(body), candidate = base, suffix = 1;
    while ((existing = list.find(function (item) { return item.id === candidate; }))) {
      if (comparable(existing) === body) return existing.id;
      candidate = base + '_' + (++suffix);
    }
    if (list.length >= MAX_DOSSIERS) fail('La combinación supera el límite de 50 informes; no se ha aplicado.', 'DOSSIER_LIMIT');
    dossier.id = candidate;
    list.push(dossier);
    return candidate;
  }

  function migrateWorkspace(raw) {
    if (typeof raw === 'string') {
      try { raw = JSON.parse(raw); } catch (error) { fail('El respaldo no contiene JSON válido.', 'INVALID_JSON'); }
    }
    record(raw, 'workspace');
    var schema = ownValue(raw, 'schema', 'schema'), rawDossiers = ownValue(raw, 'dossiers', 'dossiers');
    if (![SCHEMA, LEGACY_SCHEMA].includes(schema)) fail('Versión de respaldo no reconocida; se admite fa360-rival-v1 o v2.', 'INVALID_SCHEMA');
    if (!Array.isArray(rawDossiers)) fail('El respaldo debe contener una lista de informes.', 'INVALID_ARRAY', 'dossiers');
    if (rawDossiers.length > MAX_DOSSIERS) fail('El respaldo supera el límite de 50 informes; no se ha recortado.', 'DOSSIER_LIMIT', 'dossiers');
    for (var index = 0; index < rawDossiers.length; index++) {
      var dossier = ownValue(rawDossiers, String(index), 'dossiers.' + index);
      record(dossier, 'dossiers.' + index);
      var actions = ownValue(dossier, 'actions', 'dossiers.' + index + '.actions');
      if (Array.isArray(actions) && actions.length > MAX_ACTIONS) {
        fail('El informe supera el límite de 500 acciones; no se ha recortado.', 'ACTION_LIMIT', 'dossiers.' + index + '.actions');
      }
    }
    var source = cloneData(raw, 'workspace'), dossiers = [], selected = null;
    var wanted = source.selected === undefined || source.selected === null ? null : String(source.selected);
    source.dossiers.forEach(function (rawDossier) {
      var dossier = normalizeDossier(rawDossier), originalId = dossier.id;
      var finalId = appendDossier(dossiers, dossier);
      if (selected === null && originalId === wanted) selected = finalId;
    });
    if (selected === null && dossiers.length) selected = dossiers[0].id;
    return { schema: SCHEMA, dossiers: dossiers, selected: selected };
  }

  function mergeWorkspaces(current, incoming) {
    var present = migrateWorkspace(current), added = migrateWorkspace(incoming);
    var dossiers = present.dossiers, incomingSelected = null;
    added.dossiers.forEach(function (dossier) {
      var originalId = dossier.id, finalId = appendDossier(dossiers, dossier);
      if (originalId === added.selected) incomingSelected = finalId;
    });
    return { schema: SCHEMA, dossiers: dossiers,
      selected: present.selected || incomingSelected || (dossiers.length ? dossiers[0].id : null) };
  }

  function freeze(value) {
    if (value && typeof value === 'object' && !Object.isFrozen(value)) {
      Object.keys(value).forEach(function (key) { freeze(value[key]); });
      Object.freeze(value);
    }
    return value;
  }

  return freeze({
    SCHEMA: SCHEMA, LEGACY_SCHEMA: LEGACY_SCHEMA, SECTIONS: SECTIONS,
    MATCH_PERIODS: MATCH_PERIODS,
    MAX_DOSSIERS: MAX_DOSSIERS, MAX_ACTIONS: MAX_ACTIONS, MAX_VISUAL_BYTES: MAX_VISUAL_BYTES,
    MAX_PLAYLIST_EXPORT_ACTIONS: MAX_PLAYLIST_EXPORT_ACTIONS, MAX_PLAYLIST_EXPORT_SECONDS: MAX_PLAYLIST_EXPORT_SECONDS,
    LIMITS: { MAX_DOSSIERS: MAX_DOSSIERS, MAX_ACTIONS: MAX_ACTIONS, MAX_VISUAL_BYTES: MAX_VISUAL_BYTES,
      MAX_PLAYLIST_EXPORT_ACTIONS: MAX_PLAYLIST_EXPORT_ACTIONS, MAX_PLAYLIST_EXPORT_SECONDS: MAX_PLAYLIST_EXPORT_SECONDS,
      MAX_DECISIONS: MAX_DECISIONS, MAX_TEXT_LENGTH: MAX_TEXT_LENGTH,
      MAX_MEDIA_SIZE_BYTES: MAX_MEDIA_SIZE_BYTES, MAX_MEDIA_DURATION: MAX_MEDIA_DURATION,
      MAX_MATCH_CLOCK_SOURCES: MAX_MATCH_CLOCK_SOURCES, MAX_MATCH_CLOCK_SEGMENTS: MAX_MATCH_CLOCK_SEGMENTS,
      MAX_MATCH_CLOCK_SECONDS: MAX_MATCH_CLOCK_SECONDS,
      MAX_MEDIA_METADATA_LENGTH: MAX_MEDIA_METADATA_LENGTH, CLIP_END_TOLERANCE: CLIP_END_TOLERANCE },
    createDossier: createDossier, normalizeDossier: normalizeDossier, migrateWorkspace: migrateWorkspace,
    mergeWorkspaces: mergeWorkspaces, sectionForAction: sectionForAction, planSectionForAction: planSectionForAction,
    seconds: seconds, formatTime: formatTime, youtube: youtube, hasClip: hasClip, clipSource: clipSource,
    normalizeMediaSource: normalizeMediaSource, normalizeVideoWorkspace: normalizeVideoWorkspace,
    normalizeMatchClock: normalizeMatchClock, matchClockSourceKey: matchClockSourceKey,
    canonicalMatchClockSource: canonicalMatchClockSource,
    parseMatchTime: parseMatchTime, formatMatchTime: formatMatchTime,
    matchClockAt: matchClockAt, matchClockToVideo: matchClockToVideo, matchClockRange: matchClockRange,
    normalizeVideoPlaylist: normalizeVideoPlaylist, resolveVideoPlaylist: resolveVideoPlaylist,
    playlistExportPlan: playlistExportPlan,
    videoWorkspaceIssues: videoWorkspaceIssues, cleanURL: cleanURL, createId: createId,
    validateVisualDataUrl: validateVisualDataUrl
  });
}));
