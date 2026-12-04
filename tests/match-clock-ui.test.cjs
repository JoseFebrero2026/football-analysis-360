'use strict';

// Component-contract tests with an inert DOM double. These do not launch or
// automate a browser, play media, read storage or claim Safari compatibility.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const modelPath = process.env.FA360_TEAM_REPORT_MODEL || path.join(__dirname, '../demo-ipad/assets/team-report-model.js');
const uiPath = process.env.FA360_MATCH_CLOCK_UI || path.join(__dirname, '../demo-ipad/assets/match-clock-workspace.js');
const M = require(path.resolve(modelPath));
const source = fs.readFileSync(uiPath, 'utf8');

class Element {
  constructor(tag, doc) {
    this.tag = tag; this.ownerDocument = doc; this.children = []; this.parentNode = null;
    this.dataset = {}; this.attributes = {}; this.listeners = {}; this.value = '';
    this.disabled = false; this.hidden = false; this.text = ''; this.isFragment = tag === '#fragment';
  }
  append(...nodes) {
    for (const node of nodes) {
      if (node.isFragment) { this.append(...node.children); continue; }
      node.parentNode = this; this.children.push(node);
      if (this.tag === 'select' && this.children.length === 1) this.value = node.value;
    }
  }
  replaceChildren(...nodes) { for (const child of this.children) child.parentNode = null; this.children = []; this.text = ''; this.append(...nodes); }
  set textContent(value) { this.text = String(value); for (const child of this.children) child.parentNode = null; this.children = []; }
  get textContent() { return this.text + this.children.map(node => node.textContent).join(''); }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  removeEventListener(name, callback) { if (this.listeners[name] === callback) delete this.listeners[name]; }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  closest(selector) {
    if (selector !== '[data-mc]') throw new Error('Unsupported DOM-double selector');
    let node = this; while (node && !node.dataset.mc) node = node.parentNode; return node;
  }
  focus() { this.ownerDocument.activeElement = this; }
  scrollIntoView() {}
  remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter(child => child !== this); this.parentNode = null; }
}
function descriptor(id = 'local_clock_a') {
  return { kind: 'local', id, name: 'reloj-sintetico.mp4', size: 12345,
    lastModified: 0, duration: 1000, mime: 'video/mp4' };
}
function segment(id, videoStart, videoEnd, matchStart, period = 'first') {
  return { id, videoStart, videoEnd, matchStart, period };
}
function clockFor(segments, file = descriptor()) { return M.normalizeMatchClock({ version: 1, sources: [{ source: file, segments }] }); }
function harness(initialClock = clockFor([segment('sync_a', 0, 100, 0)]), overrides = {}) {
  const doc = { activeElement: null };
  doc.createElement = tag => new Element(tag, doc);
  doc.createDocumentFragment = () => new Element('#fragment', doc);
  const container = doc.createElement('div'), window = {};
  const state = { source: descriptor(), ready: true, busy: false, time: 0, duration: 1000 };
  let clock = initialClock, rejectSave = false, changeCalls = 0;
  const seeks = [], ranges = [];
  const modelCalls = { normalized: 0 };
  const wrappedModel = { ...M, normalizeMatchClock(value) { modelCalls.normalized++; return M.normalizeMatchClock(value); } };
  vm.runInNewContext(source, { window }, { filename: uiPath });
  const handle = window.FA360MatchClockWorkspace.mount(container, {
    model: wrappedModel,
    getClock: () => clock,
    getPlayback: () => state,
    onChange(next) { changeCalls++; if (rejectSave) return false; clock = next; return true; },
    onSeek(time) { seeks.push(time); state.time = time; return true; },
    onRange(start, end) { ranges.push([start, end]); return true; },
    ...overrides,
  });
  const panel = container.children[0];
  function all() {
    const nodes = []; function walk(node) { nodes.push(node); node.children.forEach(walk); } walk(container); return nodes;
  }
  function field(name) { return all().find(node => node.dataset.mcField === name); }
  function control(action, id) { return all().find(node => node.dataset.mc === action && (id === undefined || node.dataset.mcId === id)); }
  return {
    doc, state, handle, container, panel, seeks, ranges, modelCalls, field, control,
    set(name, value) { const node = field(name); node.value = value; panel.listeners.input({ target: node }); return node; },
    click(action, id) { const target = control(action, id); assert.ok(target, 'Control exists: ' + action); panel.listeners.click({ target }); },
    reject(value) { rejectSave = value; },
    changeCount() { return changeCalls; },
    clock() { return clock; },
    setClock(next) { clock = next; },
    message() { return all().find(node => node.attributes.role === 'status').textContent; },
    live() { return all().find(node => node.className === 'famc-live').textContent; },
  };
}

test('la reproducción conserva el foco, los textos sin guardar y no renormaliza todo el reloj por fotograma', () => {
  const h = harness();
  const focused = h.set('match-start', '12:'); focused.focus();
  h.set('video-start', '00:05.125');
  const normalized = h.modelCalls.normalized;
  for (let i = 0; i < 120; i++) { h.state.time = i / 10; h.handle.update(); }
  assert.equal(h.field('match-start'), focused);
  assert.equal(focused.value, '12:'); assert.equal(h.doc.activeElement, focused);
  assert.equal(h.field('video-start').value, '00:05.125');
  assert.equal(h.modelCalls.normalized, normalized);
  assert.match(h.live(), /00:11/);
});

test('un rango que acaba en un límite compartido usa el final del primer tramo', () => {
  const h = harness(clockFor([segment('sync_a', 0, 100, 0), segment('sync_b', 200, 300, 100)]));
  h.set('search-start', '01:30'); h.set('search-end', '01:40'); h.click('range');
  assert.deepEqual(h.ranges, [[90, 100]]);
  h.set('search-start', '01:40'); h.click('seek');
  assert.deepEqual(h.seeks, [200], 'a point at the shared boundary belongs to the new segment');
});

test('la búsqueda no convierte intervalos que atraviesan un corte ni minutos sin calibración', () => {
  const h = harness(clockFor([segment('sync_a', 0, 100, 0), segment('sync_b', 200, 300, 100)]));
  h.set('search-start', '01:30'); h.set('search-end', '01:50'); h.click('range');
  assert.deepEqual(h.ranges, []); assert.match(h.message(), /mismo tramo continuo/);
  h.set('search-start', '10:00'); h.click('seek');
  assert.deepEqual(h.seeks, []); assert.match(h.message(), /no está cubierto/);
});

test('el añadido de primera parte y el mismo reloj de segunda parte mantienen destinos distintos', () => {
  const h = harness(clockFor([
    segment('sync_first_added', 0, 100, 2800),
    segment('sync_second', 200, 400, 2700, 'second'),
  ]));
  h.set('search-start', '45+02:10'); h.click('seek');
  assert.deepEqual(h.seeks, [30]);
  h.set('search-period', 'second'); h.set('search-start', '47:10'); h.click('seek');
  assert.deepEqual(h.seeks, [30, 330]);
});

test('un fallo del guardado conserva el borrador de edición y el reloj anterior', () => {
  const h = harness(); const original = JSON.stringify(h.clock());
  h.click('edit', 'sync_a'); h.set('match-start', '10:00'); h.reject(true); h.click('save');
  assert.equal(h.changeCount(), 1); assert.equal(JSON.stringify(h.clock()), original);
  assert.equal(h.field('match-start').value, '10:00');
  assert.equal(h.control('save').textContent, 'Guardar cambios del tramo');
  assert.match(h.message(), /No se pudo guardar/);
  h.reject(false); h.click('save');
  assert.equal(h.clock().sources[0].segments[0].matchStart, 600);
  assert.equal(h.clock().sources[0].segments[0].id, 'sync_a');
  assert.equal(h.field('match-start').value, '');
});

test('cambiar de fuente elimina el borrador anterior y nunca reutiliza su calibración', () => {
  const h = harness(); const original = JSON.stringify(h.clock());
  h.click('edit', 'sync_a'); h.set('match-start', '12:34');
  h.state.source = descriptor('local_clock_other'); h.handle.update();
  assert.equal(h.field('match-start').value, '');
  assert.equal(h.control('seek').disabled, true); assert.match(h.live(), /Sin sincronizar/);
  h.set('search-start', '00:30'); h.click('seek');
  assert.deepEqual(h.seeks, []); assert.equal(JSON.stringify(h.clock()), original);
});

test('sin el vídeo abierto o durante exportación los controles no modifican el reloj', () => {
  const h = harness(); const original = JSON.stringify(h.clock());
  h.state.ready = false; h.handle.update();
  assert.equal(h.field('match-start').disabled, true); assert.equal(h.control('remove', 'sync_a').disabled, true);
  h.click('remove', 'sync_a'); assert.equal(JSON.stringify(h.clock()), original);
  h.state.ready = true; h.state.busy = true; h.handle.update(); h.click('remove', 'sync_a');
  assert.equal(JSON.stringify(h.clock()), original); assert.equal(h.changeCount(), 0);
});

test('los límites capturados conservan milisegundos y guardar crea un tramo ligado al vídeo actual', () => {
  const h = harness(M.normalizeMatchClock());
  h.state.time = 10.125; h.click('capture-start');
  h.state.time = 20.875; h.click('capture-end');
  h.set('match-start', '45:00'); h.set('calibration-period', 'second'); h.click('save');
  assert.equal(h.clock().sources.length, 1);
  const saved = h.clock().sources[0].segments[0];
  assert.equal(saved.videoStart, 10.125); assert.equal(saved.videoEnd, 20.875); assert.equal(saved.matchStart, 2700);
  assert.equal(saved.period, 'second'); assert.equal(h.clock().sources[0].source.id, h.state.source.id);
});

test('un solapamiento impide guardar y conserva el borrador para corregirlo', () => {
  const h = harness();
  h.set('video-start', '00:20'); h.set('video-end', '00:40'); h.set('match-start', '10:00'); h.click('save');
  assert.equal(h.changeCount(), 0); assert.equal(h.clock().sources[0].segments.length, 1);
  assert.equal(h.field('video-start').value, '00:20'); assert.match(h.message(), /solapan/);
});

test('quitar el último tramo elimina solo la referencia de sincronización de esa fuente', () => {
  const h = harness(); h.click('remove', 'sync_a');
  assert.equal(h.clock().sources.length, 0); assert.equal(h.control('seek').disabled, true);
  assert.match(h.message(), /acciones y sus marcas.*conservan/);
  h.handle.destroy(); assert.equal(h.container.children.length, 0);
  h.handle.update(); assert.equal(h.container.children.length, 0);
});


test('una duración aún desconocida bloquea la captura y una sincronización fuera del vídeo no se recorta silenciosamente', () => {
  const h = harness(); h.state.duration = 0; h.handle.update();
  assert.equal(h.control('capture-start').disabled, true);
  h.state.time = 10; h.click('capture-start'); assert.deepEqual(h.seeks, []);
  assert.equal(h.field('video-start').value, '');
  const yt = { kind: 'youtube', url: 'https://www.youtube.com/watch?v=abcdefghijk' };
  h.setClock(clockFor([segment('sync_yt', 0, 100, 0)], yt));
  h.state.source = yt; h.state.duration = 30; h.handle.update();
  h.set('search-start', '01:00'); h.click('seek');
  assert.deepEqual(h.seeks, []); assert.match(h.message(), /fuera de la duración/);
  h.set('search-start', '00:20'); h.set('search-end', '00:40'); h.click('range');
  assert.deepEqual(h.ranges, []);
});
