const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const demo = path.join(__dirname, '..', 'csu-demo');

function mockElement() {
  return {
    value: '', innerHTML: '', textContent: '', disabled: false, files: [], dataset: {},
    events: {}, addEventListener(name, callback) { this.events[name] = callback; },
    setAttribute() {}
  };
}
async function microtasks() {
  for (let i = 0; i < 30; i++) await Promise.resolve();
}
async function startDemo() {
  const html = fs.readFileSync(path.join(demo, 'explorador.html'), 'utf8');
  const match = html.match(/<script>([\s\S]*?)<\/script>/);
  assert.ok(match, 'El explorador debe tener un bloque script');
  const original = match[1];
  const wrapped = original
    .replace('(()=>{"use strict";', 'return (()=>{"use strict";')
    .replace('selectLeague(LEAGUES.some(x=>x.id===savedContext?.league)?savedContext.league:state.league);\n})();',
      'return selectLeague(LEAGUES.some(x=>x.id===savedContext?.league)?savedContext.league:state.league).then(() => ({state, render, setMode, selectLeague, selectClub, ensureRoster, teamNames, playersForTeam, filteredPlayers, scoutComparison, summary, csvRows, importProfile}));\n})();');
  assert.notEqual(wrapped, original, 'La instrumentación de prueba debe aplicarse');
  const elements = new Map();
  const element = id => {
    if (!elements.has(id)) elements.set(id, mockElement());
    return elements.get(id);
  };
  const doc = {getElementById: element, querySelectorAll: () => [], createElement: mockElement};
  const webFetch = async url => {
    if (url.startsWith('https://') || url.startsWith('http://')) throw Error('Red externa no permitida en regresión');
    const filename = path.join(demo, url.replace(/^\.\//, ''));
    const exists = fs.existsSync(filename);
    return {ok: exists, status: exists ? 200 : 404, text: async () => exists ? fs.readFileSync(filename, 'utf8') : ''};
  };
  const fn = new Function('document', 'fetch', 'window', 'history', 'location', 'localStorage', wrapped);
  const api = await fn(doc, webFetch, {addEventListener() {}, print() {}}, {replaceState() {}}, {hash: ''},
    {getItem: () => null, setItem() {}});
  await microtasks();
  return {api, element};
}

test('la apertura de LaLiga carga Racing, su calendario y el rival', async () => {
  const {api, element} = await startDemo();
  assert.equal(api.state.league, 'ESP_1_la-liga');
  assert.equal(api.teamNames().length, 20);
  assert.equal(api.state.team, 'R. Racing Club');
  assert.ok(api.state.opponent && api.state.opponent !== api.state.team, 'Debe elegir un rival de fecha futura, no el partido del 05/12 pasado o de hoy');
  assert.equal(api.summary('R. Racing Club').p, 14);
  assert.equal(api.summary('R. Racing Club').points, 20);
  assert.match(element('content').innerHTML, /FICHA DE ENFRENTAMIENTO/);
});
test('ocho plantillas documentadas de LaLiga cargan sin fabricar fichas', async () => {
  const {api} = await startDemo();
  const names = [
    ['R. Racing Club', 24], ['FC Barcelona', 27], ['Real Madrid', 26],
    ['Atlético de Madrid', 24], ['Athletic Club', 30], ['Real Betis', 27],
    ['RC Deportivo', 26], ['Málaga CF', 28]
  ];
  for (const [team, expected] of names) {
    api.selectClub(team);
    await microtasks();
    assert.equal(api.playersForTeam().filter(p => p.kind === 'official').length, expected, team);
  }
  assert.equal(names.reduce((n, [, count]) => n + count, 0), 212);
  api.selectClub('Getafe CF');
  await microtasks();
  assert.equal(api.playersForTeam().length, 0, 'Un club sin plantilla no debe inventar jugadores');
});
test('el ejemplo Málaga calcula goles por 90 con minutos y goles acreditados', async () => {
  const {api} = await startDemo();
  api.selectClub('Málaga CF');
  await microtasks();
  const players = api.playersForTeam();
  const nino = players.find(p => p.name === 'Niño');
  const dotor = players.find(p => p.name === 'Dotor');
  assert.ok(nino && dotor);
  assert.equal(nino.minutes, 640); assert.equal(nino.goals, 7);
  assert.equal(dotor.minutes, 898); assert.equal(dotor.goals, 2);
  assert.equal(Number((90 * nino.goals / nino.minutes).toFixed(2)), 0.98);
  assert.equal(Number((90 * dotor.goals / dotor.minutes).toFixed(2)), 0.2);
  api.state.compareTeamA = 'Málaga CF';
  api.state.compareTeamB = 'Málaga CF';
  api.state.compareA = nino.key;
  api.state.compareB = dotor.key;
  const report = api.scoutComparison();
  assert.match(report, /GOLES \/ 90 MIN/);
  assert.match(report, /Goles por 90 min/);
  assert.doesNotMatch(report, /NaN|Infinity/);
});
test('comparar Racing con Dépor no fabrica ratios por 90', async () => {
  const {api} = await startDemo();
  await api.ensureRoster('RC Deportivo');
  api.state.compareTeamA = 'R. Racing Club';
  api.state.compareTeamB = 'RC Deportivo';
  api.state.compareA = api.playersForTeam('R. Racing Club')[0].key;
  api.state.compareB = api.playersForTeam('RC Deportivo')[0].key;
  const html = api.scoutComparison();
  assert.match(html, /RC Deportivo/);
  assert.match(html, /No se calculan|No hay minutos/);
  assert.doesNotMatch(html, /NaN|Infinity/);
});
test('India conserva el catálogo independiente de FC GOA', async () => {
  const {api} = await startDemo();
  await api.selectLeague('IND_1_super-league');
  await microtasks();
  assert.equal(api.state.team, 'FC GOA');
  assert.equal(api.playersForTeam().filter(p => p.kind === 'official').length, 28);
  assert.equal(api.state.rows.length, 41);
});
test('los valores vacíos de un CSV no se convierten en cero', async () => {
  const {api} = await startDemo();
  const p = api.importProfile({jugador: 'Ejemplo control', equipo: 'R. Racing Club',
    posicion: 'Defensa', minutos: '', goles: '', asistencias: '', temporada: '2026/27', fuente: 'CSV de prueba'}, 1);
  assert.equal(p.minutes, null);
  assert.equal(p.goals, null);
  assert.equal(p.assists, null);
});
