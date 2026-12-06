import { BLOCK_TYPES, createHistoricalClient } from './historical-engine.js';
import '../assets/fa360-isl-official-crests.js';
import '../assets/fa360-club-theme.js';
import '../assets/fa360-pitch-current.js';
import { mountPlayerHistory } from './player-history-view.js';

const PREFERRED_LEAGUE = 'l_1qpFVw';
const PREFERRED_SEASON = '2026/2027';
const PREFERRED_MATCH = 'm_2FQjQr';
const REQUEST_TIMEOUT = 60000;
const PAGE_SIZE = 50;
let instanceCount = 0;

const STYLES = `
.hr-workspace{--hr-navy:#061747;--hr-yellow:#ffbc00;--hr-border:#d8e0ec;color:var(--hr-navy);font:inherit;min-width:0;margin:20px 0}
.hr-workspace *{box-sizing:border-box}
.hr-workspace [hidden]{display:none!important}
.hr-workspace h2,.hr-workspace h3,.hr-workspace p{margin:0}
.hr-workspace p{line-height:1.55}
.hr-workspace button,.hr-workspace select,.hr-workspace pre{font:inherit}
.hr-workspace button{min-height:44px;border:1px solid transparent;border-radius:8px;padding:11px 16px;cursor:pointer;line-height:1.35;touch-action:manipulation;white-space:normal}
.hr-workspace button:disabled,.hr-workspace select:disabled{opacity:.55;cursor:default}
.hr-workspace button:focus-visible,.hr-workspace select:focus-visible,.hr-workspace summary:focus-visible,.hr-workspace [tabindex]:focus-visible{outline:3px solid var(--hr-yellow);outline-offset:3px}
.hr-workspace .hr-primary{background:var(--hr-yellow);color:var(--hr-navy);font-weight:750}
.hr-workspace .hr-secondary{background:#fff;color:var(--hr-navy);border-color:#9cabc0;font-weight:650}
.hr-workspace .hr-hero{background:var(--hr-navy);color:#fff;border-radius:14px;padding:24px;border-bottom:5px solid var(--hr-yellow);display:flex;align-items:center;justify-content:space-between;gap:22px;flex-wrap:wrap}
.hr-workspace .hr-hero-copy{flex:1 1 400px;max-width:780px}
.hr-workspace .hr-eyebrow{display:block;color:var(--hr-yellow);font-size:12px;letter-spacing:1px;font-weight:750;margin-bottom:8px}
.hr-workspace .hr-hero h2{color:#fff;font-size:clamp(23px,3vw,30px);margin-bottom:10px;line-height:1.2}
.hr-workspace .hr-hero p{color:#e4eaf5}
.hr-workspace .hr-panel{background:#fff;border:1px solid var(--hr-border);border-radius:12px;padding:22px;margin-top:18px;min-width:0}
.hr-workspace .hr-panel h3{font-size:20px;line-height:1.3;margin-bottom:14px;color:var(--hr-navy)}
.hr-workspace .hr-fields{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;margin:18px 0}
.hr-workspace .hr-field{min-width:0}
.hr-workspace label{display:block;margin-bottom:7px;font-size:14px;font-weight:750;color:var(--hr-navy)}
.hr-workspace select{display:block;width:100%;min-height:46px;max-width:100%;padding:11px 34px 11px 12px;border:1px solid #9cabc0;border-radius:8px;background:#fff;color:var(--hr-navy);font-size:16px}
.hr-workspace .hr-status{margin-top:16px;padding:13px 15px;border-left:4px solid #70829d;border-radius:0 7px 7px 0;background:#eef2f8;color:var(--hr-navy);line-height:1.5;overflow-wrap:anywhere}
.hr-workspace .hr-status.hr-error{border-color:#b53939;background:#fff0ef;color:#762626}
.hr-workspace .hr-muted{font-size:14px;color:#52637d;line-height:1.55;overflow-wrap:anywhere}
.hr-workspace .hr-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin:18px 0}
.hr-workspace .hr-metric{border:1px solid var(--hr-border);background:#f5f7fb;padding:14px;border-radius:9px;min-width:0}
.hr-workspace .hr-metric strong{display:block;color:var(--hr-navy);font-size:27px;font-weight:750;margin-bottom:4px}
.hr-workspace .hr-metric span{font-size:13px;color:#52637d}
.hr-workspace .hr-actions{display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-top:16px}
.hr-workspace .hr-match-heading{overflow-wrap:anywhere;font-weight:650;line-height:1.6}
.hr-workspace .hr-blocks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:20px}
.hr-workspace .hr-block{display:flex;flex-direction:column;align-items:flex-start;text-align:left;background:#fff;color:var(--hr-navy);border:1px solid var(--hr-border);padding:16px;min-height:170px;gap:9px;min-width:0}
.hr-workspace .hr-block[aria-pressed=true]{border:2px solid var(--hr-navy);padding:15px;box-shadow:inset 0 4px var(--hr-yellow)}
.hr-workspace .hr-block strong{font-size:15px;line-height:1.4}
.hr-workspace .hr-block small{display:block;font-size:12px;line-height:1.5;overflow-wrap:anywhere}
.hr-workspace .hr-presence{display:inline-block;padding:4px 8px;border-radius:5px;background:#eef2f8;font-size:12px;font-weight:700;color:#354966}
.hr-workspace .hr-presence.hr-present{background:#fff3ce;color:#614800}
.hr-workspace .hr-explorer{margin-top:24px;border-top:1px solid var(--hr-border);padding-top:22px;min-width:0}
.hr-workspace .hr-explorer-tools{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:16px}
.hr-workspace .hr-explorer-tools .hr-field{flex:1 1 300px;max-width:600px}
.hr-workspace .hr-modes{display:flex;gap:8px;flex-wrap:wrap}
.hr-workspace .hr-mode{background:#fff;color:var(--hr-navy);border:1px solid #9cabc0}
.hr-workspace .hr-mode[aria-pressed=true]{background:var(--hr-navy);color:#fff;border-color:var(--hr-navy)}
.hr-workspace .hr-original{margin-top:16px;min-width:0;max-width:100%;overflow-wrap:anywhere}
.hr-workspace .hr-json{background:#f3f5f9;border:1px solid var(--hr-border);padding:16px;border-radius:8px;white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal;max-height:600px;overflow:auto;-webkit-overflow-scrolling:touch;font-size:13px;line-height:1.55;margin:16px 0 0}
.hr-workspace .hr-pairs{display:grid;grid-template-columns:minmax(120px,28%) minmax(0,1fr);margin:0;border-top:1px solid var(--hr-border)}
.hr-workspace .hr-pairs dt,.hr-workspace .hr-pairs dd{padding:12px 10px;margin:0;border-bottom:1px solid var(--hr-border);min-width:0;overflow-wrap:anywhere;line-height:1.5}
.hr-workspace .hr-pairs dt{font-weight:650;background:#f5f7fb;font-size:13px}
.hr-workspace .hr-pairs dd{font-size:14px}
.hr-workspace .hr-value{white-space:pre-wrap;overflow-wrap:anywhere}
.hr-workspace details{min-width:0}
.hr-workspace summary{cursor:pointer;min-height:40px;padding:8px 0;font-weight:650;line-height:1.45;overflow-wrap:anywhere}
.hr-workspace .hr-nested{padding:8px 0 4px 12px;border-left:2px solid var(--hr-border)}
.hr-workspace .hr-array{list-style:decimal;padding-left:28px;margin:0}
.hr-workspace .hr-array>li{padding:10px 0;border-bottom:1px solid var(--hr-border)}
.hr-workspace .hr-table-scroll{max-height:540px;overflow:auto;-webkit-overflow-scrolling:touch;border:1px solid var(--hr-border);border-radius:8px}
.hr-workspace .hr-table{width:100%;border-collapse:collapse;font-size:14px;color:var(--hr-navy)}
.hr-workspace .hr-table th,.hr-workspace .hr-table td{text-align:left;vertical-align:top;padding:12px;border-bottom:1px solid var(--hr-border);min-width:110px;max-width:320px;overflow-wrap:anywhere;white-space:pre-wrap;line-height:1.5}
.hr-workspace .hr-table th{background:var(--hr-navy);color:#fff;font-weight:650;position:sticky;top:0;z-index:1}
.hr-workspace .hr-table tbody tr:nth-child(even){background:#f5f7fb}
.hr-workspace .hr-page-note{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin-top:12px}
.hr-workspace .hr-note{margin-top:18px;padding:15px 0;font-size:14px;line-height:1.6;color:#52637d}
@media(max-width:1100px){.hr-workspace .hr-blocks{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:640px){.hr-workspace .hr-hero,.hr-workspace .hr-panel{padding:18px}.hr-workspace .hr-fields,.hr-workspace .hr-blocks{grid-template-columns:1fr}.hr-workspace .hr-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}.hr-workspace .hr-pairs{grid-template-columns:1fr}.hr-workspace .hr-pairs dt{border-bottom:0;padding-bottom:5px}.hr-workspace .hr-pairs dd{padding-top:5px}.hr-workspace .hr-actions>button{width:100%}.hr-workspace .hr-block{min-height:0}.hr-workspace .hr-hero>.hr-primary{width:100%}}
`;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function button(text, className = 'hr-secondary') {
  const element = node('button', className, text);
  element.type = 'button';
  return element;
}

function recordedText(value, fallback = 'Sin nombre registrado') {
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return fallback;
}

function scalarText(value) {
  if (value === null) return 'null';
  if (value === undefined) return 'Campo no recibido';
  if (typeof value === 'string') return value === '' ? '"" (cadena vacía)' : value;
  return String(value);
}

function hasContent(block) {
  if (!block || block.payload === null || block.payload === undefined) return false;
  const value = block.payload;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  if (typeof value === 'object') return Object.keys(value).length > 0;
  return true; // Explicit 0 and false are content, not missing data.
}

function presenceText(block) {
  if (!block) return 'Sin registro';
  return hasContent(block) ? 'Con contenido' : 'Registro sin contenido';
}

function matchLabel(match) {
  const date = recordedText(match.match_date, 'Sin fecha registrada');
  const home = recordedText(match.home_team_name);
  const away = recordedText(match.away_team_name);
  const homeScore = recordedText(match.score_home, '—');
  const awayScore = recordedText(match.score_away, '—');
  return `${date} · ${home} ${homeScore}:${awayScore} ${away}`;
}

function matchOrder(a, b) {
  const aTime = typeof a.match_date === 'string' ? Date.parse(a.match_date) : NaN;
  const bTime = typeof b.match_date === 'string' ? Date.parse(b.match_date) : NaN;
  const aValid = Number.isFinite(aTime);
  const bValid = Number.isFinite(bTime);
  if (aValid && bValid && aTime !== bTime) return bTime - aTime;
  if (aValid !== bValid) return aValid ? -1 : 1;
  return String(a.match_id).localeCompare(String(b.match_id), 'es', { numeric: true });
}

/** Mount a historical, read-only view using the application's existing session. */
export function renderHistorical(container, { request } = {}) {
  if (!container || typeof container.append !== 'function') {
    throw new TypeError('Falta el contenedor de la vista histórica.');
  }
  const client = createHistoricalClient(request);
  const prefix = `hr-${++instanceCount}`;
  const root = node('section', 'hr-workspace');
  root.setAttribute('aria-label', 'Consulta del histórico de partidos');
  const style = node('style');
  style.textContent = STYLES;
  root.append(style);

  let disposed = false;
  let competitions = [];
  let matches = [];
  let blocks = [];
  let loadedMatch = null;
  let loadedCompetition = null;
  let loadedAt = null;
  let contentMode = 'readable';
  let spatialView = null;
  const jobs = new Map();
  const listeners = [];
  const objectURLs = new Set();
  const revokeTimers = new Set();

  function listen(element, event, handler) {
    element.addEventListener(event, handler);
    listeners.push(() => element.removeEventListener(event, handler));
  }

  function field(labelText, name) {
    const wrapper = node('div', 'hr-field');
    const label = node('label', '', labelText);
    const select = node('select');
    select.id = `${prefix}-${name}`;
    label.htmlFor = select.id;
    wrapper.append(label, select);
    return { wrapper, select };
  }

  function option(select, value, label) {
    const entry = node('option', '', label);
    entry.value = value;
    select.append(entry);
  }

  function emptySelect(select, label) {
    select.replaceChildren();
    option(select, '', label);
  }

  function status(element, message, error = false) {
    if (disposed) return;
    element.textContent = message;
    element.classList.toggle('hr-error', error);
  }

  const hero = node('div', 'hr-hero');
  const heroCopy = node('div', 'hr-hero-copy');
  heroCopy.append(
    node('span', 'hr-eyebrow', 'FA360 · HISTÓRICO DE PARTIDOS'),
    node('h2', '', 'Consulta y explora los datos guardados'),
    node('p', '', 'Elige una competición, su temporada y un partido para revisar el contenido original de sus nueve bloques.')
  );
  const loadButton = button('Cargar histórico', 'hr-primary');
  hero.append(heroCopy, loadButton);

  const mainStatus = node('div', 'hr-status', 'Pulsa «Cargar histórico» para consultar los datos disponibles.');
  mainStatus.setAttribute('role', 'status');
  mainStatus.setAttribute('aria-live', 'polite');

  const selectionPanel = node('section', 'hr-panel');
  selectionPanel.hidden = true;
  selectionPanel.append(node('h3', '', 'Selecciona el partido'));
  const competitionFields = node('div', 'hr-fields');
  const leagueField = field('Competición', 'league');
  const seasonField = field('Temporada', 'season');
  const leagueSelect = leagueField.select;
  const seasonSelect = seasonField.select;
  competitionFields.append(leagueField.wrapper, seasonField.wrapper);
  const competitionInfo = node('p', 'hr-muted');
  const metrics = node('div', 'hr-metrics');
  metrics.hidden = true;
  const matchFields = node('div', 'hr-fields');
  const teamField = field('Equipo', 'team');
  const matchField = field('Partido finalizado · más recientes primero', 'match');
  const teamSelect = teamField.select;
  const matchSelect = matchField.select;
  matchFields.append(teamField.wrapper, matchField.wrapper);
  const matchHint = node('p', 'hr-muted');
  const readButton = button('Consultar los nueve bloques', 'hr-primary');
  const retryButton = button('Reintentar calendario');
  retryButton.hidden = true;
  const selectionActions = node('div', 'hr-actions');
  selectionActions.append(readButton, retryButton);
  selectionPanel.append(competitionFields, competitionInfo, metrics, matchFields, matchHint, selectionActions);

  const detailPanel = node('section', 'hr-panel');
  detailPanel.hidden = true;
  detailPanel.append(node('h3', '', 'Bloques del partido'));
  const matchTitle = node('p', 'hr-match-heading');
  const detailStatus = node('div', 'hr-status');
  detailStatus.setAttribute('role', 'status');
  detailStatus.setAttribute('aria-live', 'polite');
  const blocksGrid = node('div', 'hr-blocks');
  const explorer = node('section', 'hr-explorer');
  explorer.hidden = true;
  const explorerTools = node('div', 'hr-explorer-tools');
  const blockField = field('Explorar contenido original', 'block');
  const blockSelect = blockField.select;
  const modeGroup = node('div', 'hr-modes');
  modeGroup.setAttribute('role', 'group');
  modeGroup.setAttribute('aria-label', 'Presentación del contenido');
  const readableButton = button('Vista legible', 'hr-mode');
  const jsonButton = button('JSON original', 'hr-mode');
  modeGroup.append(readableButton, jsonButton);
  explorerTools.append(blockField.wrapper, modeGroup);
  const selectedMetadata = node('p', 'hr-muted');
  const readableContent = node('div', 'hr-original');
  const rawContent = node('pre', 'hr-json');
  rawContent.tabIndex = 0;
  rawContent.setAttribute('aria-label', 'JSON original del bloque seleccionado');
  rawContent.hidden = true;
  const exportButton = button('Descargar JSON del partido');
  const exportActions = node('div', 'hr-actions');
  const exportHelp = node('span', 'hr-muted', 'Incluye el partido, los bloques recibidos y la fecha de exportación.');
  const spatialButton = button('Abrir estudio visual', 'hr-primary');
  const spatialSeasonButton = button('Cargar los partidos del equipo');
  spatialButton.hidden = true;
  spatialSeasonButton.hidden = true;
  exportActions.append(exportButton, spatialButton, spatialSeasonButton, exportHelp);
  const spatialPanel = node('section', 'hr-panel');
  spatialPanel.hidden = true;
  const spatialStatus = node('p', 'hr-status');
  spatialStatus.setAttribute('role','status');
  spatialStatus.setAttribute('aria-live','polite');
  const spatialHost = node('div');
  spatialPanel.append(spatialStatus, spatialHost);
  explorer.append(explorerTools, selectedMetadata, readableContent, rawContent, exportActions);
  detailPanel.append(matchTitle, detailStatus, blocksGrid, explorer, spatialPanel);
  const note = node('p', 'hr-note', 'Consulta de solo lectura. «Con contenido» indica que existe información guardada; no acredita su calidad estadística. El estado de validación se muestra tal como está registrado. Los campos ausentes permanecen ausentes.');
  root.append(hero, mainStatus, selectionPanel, detailPanel, note);
  container.append(root);
  const cleanupPlayerHistory = mountPlayerHistory(root,{client});

  emptySelect(leagueSelect, 'Sin competiciones cargadas');
  emptySelect(seasonSelect, 'Sin temporadas cargadas');
  emptySelect(teamSelect, 'Sin equipos cargados');
  emptySelect(matchSelect, 'Sin partidos cargados');

  function selectedCompetition() {
    return competitions.find(row => row.league_id === leagueSelect.value && row.season === seasonSelect.value) || null;
  }

  function selectedMatch() {
    return matches.find(row => row.match_id === matchSelect.value && row.status === 'finished') || null;
  }

  function spatialFocus(viewer, match=loadedMatch) {
    if(!viewer || !match)return null;
    return viewer.focusId(match,teamSelect.value||null);
  }
  function spatialName(match, id) {
    return id===match?.home_team_id ? recordedText(match.home_team_name) : id===match?.away_team_id ? recordedText(match.away_team_name) : 'equipo';
  }
  function spatialFixtures(viewer,competition,teamId) {
    if(!teamId)return [];
    return [...new Map(matches.filter(m=>viewer.supportsFixture(competition,m,teamId)).sort((a,b)=>a.match_date.localeCompare(b.match_date)).map(m=>[m.match_id,m])).values()];
  }
  function syncControls() {
    if (disposed) return;
    const loadingCompetitions = jobs.has('competitions');
    const loadingMatches = jobs.has('matches');
    const loadingBlocks = jobs.has('blocks');
    loadButton.disabled = loadingCompetitions;
    leagueSelect.disabled = loadingCompetitions || competitions.length === 0;
    seasonSelect.disabled = loadingCompetitions || !leagueSelect.value;
    teamSelect.disabled = loadingCompetitions || loadingMatches || matches.length === 0;
    matchSelect.disabled = loadingCompetitions || loadingMatches || !matchSelect.value;
    readButton.disabled = loadingCompetitions || loadingMatches || loadingBlocks || !selectedMatch();
    retryButton.disabled = loadingCompetitions || loadingMatches || !selectedCompetition();
    exportButton.disabled = loadingBlocks || !loadedMatch;
    const loadingSpatial = jobs.has('spatial');
    const viewer = globalThis.FA360PitchCurrent;
    const focus = spatialFocus(viewer);
    const supported = Boolean(loadedMatch && focus && viewer?.supportsFixture(loadedCompetition,loadedMatch,focus));
    spatialButton.hidden = !supported;
    spatialSeasonButton.hidden = !supported;
    spatialButton.disabled = loadingBlocks || loadingSpatial || !supported;
    spatialSeasonButton.disabled = loadingBlocks || loadingSpatial || !supported;
    spatialSeasonButton.textContent = loadingSpatial ? 'Recuperando partidos…' : 'Cargar partidos de '+spatialName(loadedMatch,focus);
    selectionPanel.setAttribute('aria-busy', String(loadingCompetitions || loadingMatches));
    detailPanel.setAttribute('aria-busy', String(loadingBlocks));
    loadButton.textContent = loadingCompetitions ? 'Cargando histórico…' : (competitions.length ? 'Actualizar histórico' : 'Cargar histórico');
    readButton.textContent = loadingBlocks ? 'Consultando bloques…' : 'Consultar los nueve bloques';
  }

  function cancelJob(kind) {
    const job = jobs.get(kind);
    if (!job) return;
    jobs.delete(kind);
    clearTimeout(job.timeout);
    job.controller.abort();
  }

  function isCurrent(job) {
    return !disposed && jobs.get(job.kind) === job && !job.controller.signal.aborted;
  }

  function finishJob(job) {
    clearTimeout(job.timeout);
    if (jobs.get(job.kind) === job) jobs.delete(job.kind);
    syncControls();
  }

  function startJob(kind, onTimeout) {
    cancelJob(kind);
    const job = { kind, controller: new AbortController(), timeout: null };
    jobs.set(kind, job);
    job.timeout = setTimeout(() => {
      if (!isCurrent(job)) return;
      jobs.delete(kind);
      job.controller.abort();
      onTimeout();
      syncControls();
    }, REQUEST_TIMEOUT);
    syncControls();
    return job;
  }

  function reportFailure(job, error, target, fallback) {
    if (!isCurrent(job) || error?.name === 'AbortError') return;
    const message = typeof error?.message === 'string' && error.message.trim() ? error.message : fallback;
    status(target, message, true);
  }

  function clearSpatial() {
    cancelJob('spatial');
    spatialView?.clear();
    spatialView = null;
    spatialHost.replaceChildren();
    spatialPanel.hidden = true;
    spatialStatus.textContent = '';
  }
  function clearDetail() {
    clearSpatial();
    cancelJob('blocks');
    blocks = [];
    loadedMatch = null;
    loadedCompetition = null;
    loadedAt = null;
    detailPanel.hidden = true;
    explorer.hidden = true;
    blocksGrid.replaceChildren();
    blockSelect.replaceChildren();
    readableContent.replaceChildren();
    rawContent.textContent = '';
    matchTitle.textContent = '';
    status(detailStatus, '');
  }

  function clearCalendar() {
    cancelJob('matches');
    clearDetail();
    matches = [];
    metrics.replaceChildren();
    metrics.hidden = true;
    retryButton.hidden = true;
    emptySelect(teamSelect, 'Sin equipos cargados');
    emptySelect(matchSelect, 'Sin partidos cargados');
    matchHint.textContent = '';
    syncControls();
  }

  function fillSeasons(preferredSeason) {
    seasonSelect.replaceChildren();
    const available = competitions.filter(row => row.league_id === leagueSelect.value);
    const seasons = available.map(row => row.season).sort((a, b) => String(b).localeCompare(String(a), 'es', { numeric: true }));
    for (const season of seasons) option(seasonSelect, season, season);
    const desired = seasons.includes(preferredSeason) ? preferredSeason : seasons.includes(PREFERRED_SEASON) ? PREFERRED_SEASON : seasons[0];
    if (desired !== undefined) seasonSelect.value = desired;
  }

  function fillMatchChoices(preferredMatch) {
    clearDetail();
    const team = teamSelect.value;
    const filtered = matches.filter(match => match.status === 'finished' && (!team || match.home_team_id === team || match.away_team_id === team)).sort(matchOrder);
    matchSelect.replaceChildren();
    for (const match of filtered) option(matchSelect, match.match_id, matchLabel(match));
    if (!filtered.length) option(matchSelect, '', 'No hay partidos finalizados en esta selección');
    const wanted = filtered.some(row => row.match_id === preferredMatch) ? preferredMatch : filtered.some(row => row.match_id === PREFERRED_MATCH) ? PREFERRED_MATCH : filtered[0]?.match_id;
    if (wanted) matchSelect.value = wanted;
    matchHint.textContent = filtered.length
      ? `${filtered.length} ${filtered.length === 1 ? 'partido finalizado disponible' : 'partidos finalizados disponibles'}. El calendario se ordena por fecha; las fechas no registradas aparecen al final.`
      : 'No se han recibido partidos con estado «finished» para esta selección.';
    syncControls();
  }

  function fillCalendar(preferredTeam, preferredMatch) {
    const teams = new Map();
    for (const match of matches) {
      for (const [id, name] of [[match.home_team_id, match.home_team_name], [match.away_team_id, match.away_team_name]]) {
        const label = recordedText(name);
        if (!teams.has(id) || teams.get(id) === 'Sin nombre registrado') teams.set(id, label);
      }
    }
    teamSelect.replaceChildren();
    option(teamSelect, '', 'Todos los equipos');
    for (const [id, name] of [...teams].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'es') || String(a[0]).localeCompare(String(b[0]), 'es'))) {
      option(teamSelect, id, name);
    }
    if (teams.has(preferredTeam)) teamSelect.value = preferredTeam;
    const finished = matches.filter(match => match.status === 'finished').length;
    metrics.replaceChildren();
    for (const [value, label] of [[teams.size, 'Equipos'], [matches.length, 'Partidos registrados'], [finished, 'Finalizados'], [matches.length - finished, 'Otros estados']]) {
      const card = node('div', 'hr-metric');
      card.append(node('strong', '', String(value)), node('span', '', label));
      metrics.append(card);
    }
    metrics.hidden = false;
    fillMatchChoices(preferredMatch);
  }

  async function loadMatches(preferredTeam = '', preferredMatch = '') {
    const competition = selectedCompetition();
    clearCalendar();
    if (!competition || disposed) return;
    competitionInfo.textContent = `${recordedText(competition.name)} · ${competition.season} · Actualización registrada: ${recordedText(competition.updated_at, 'Sin fecha registrada')}`;
    status(mainStatus, 'Consultando el calendario guardado de la competición y temporada seleccionadas…');
    const job = startJob('matches', () => {
      retryButton.hidden = false;
      status(mainStatus, 'El calendario no ha respondido en 60 segundos. Puedes reintentar la consulta.', true);
    });
    try {
      const rows = await client.matches(competition.league_id, competition.season, { signal: job.controller.signal });
      if (!isCurrent(job)) return;
      matches = rows;
      fillCalendar(preferredTeam, preferredMatch);
      status(mainStatus, rows.length ? `${rows.length} partidos recuperados del histórico. Selecciona un partido finalizado para consultar sus bloques.` : 'No hay partidos guardados para esta competición y temporada.');
    } catch (error) {
      if (isCurrent(job) && error?.name !== 'AbortError') retryButton.hidden = false;
      reportFailure(job, error, mainStatus, 'No se pudo consultar el calendario.');
    } finally {
      finishJob(job);
    }
  }

  async function loadCompetitions() {
    const previous = { league: leagueSelect.value, season: seasonSelect.value, team: teamSelect.value, match: matchSelect.value };
    cancelJob('competitions');
    clearCalendar();
    competitions = [];
    selectionPanel.hidden = true;
    competitionInfo.textContent = '';
    emptySelect(leagueSelect, 'Cargando competiciones…');
    emptySelect(seasonSelect, 'Sin temporadas cargadas');
    status(mainStatus, 'Consultando las competiciones y temporadas guardadas…');
    const job = startJob('competitions', () => status(mainStatus, 'El histórico no ha respondido en 60 segundos. Pulsa «Cargar histórico» para reintentar.', true));
    try {
      const rows = await client.competitions({ signal: job.controller.signal });
      if (!isCurrent(job)) return;
      competitions = rows;
      if (!rows.length) {
        emptySelect(leagueSelect, 'No hay competiciones guardadas');
        status(mainStatus, 'No se han recibido competiciones guardadas para esta cuenta.');
        return;
      }
      const leagues = new Map();
      for (const row of rows) {
        const name = recordedText(row.name);
        if (!leagues.has(row.league_id) || leagues.get(row.league_id) === 'Sin nombre registrado') leagues.set(row.league_id, name);
      }
      leagueSelect.replaceChildren();
      for (const [id, name] of [...leagues].sort((a, b) => String(a[1]).localeCompare(String(b[1]), 'es') || String(a[0]).localeCompare(String(b[0]), 'es'))) {
        option(leagueSelect, id, name);
      }
      leagueSelect.value = leagues.has(previous.league) ? previous.league : leagues.has(PREFERRED_LEAGUE) ? PREFERRED_LEAGUE : leagueSelect.options[0].value;
      fillSeasons(previous.season);
      selectionPanel.hidden = false;
      finishJob(job);
      await loadMatches(previous.team, previous.match);
    } catch (error) {
      reportFailure(job, error, mainStatus, 'No se pudo consultar el histórico.');
    } finally {
      finishJob(job);
    }
  }

  // The readable explorer preserves source keys and values. Large collections
  // are expanded in explicit batches; the JSON view/export retain all records.
  function appendValue(host, value, depth = 0) {
    if (value === null || typeof value !== 'object') {
      host.append(node('span', 'hr-value', scalarText(value)));
      return;
    }
    const entries = Array.isArray(value) ? value : Object.entries(value);
    if (!entries.length) {
      host.append(node('p', 'hr-muted', Array.isArray(value) ? '[] · Lista vacía recibida' : '{} · Objeto vacío recibido'));
      return;
    }
    if (depth >= 6) {
      const pre = node('pre', 'hr-json');
      pre.textContent = JSON.stringify(value, null, 2);
      host.append(pre);
      return;
    }

    let columns = null;
    if (Array.isArray(value)) {
      const keys = new Set();
      let tabular = true;
      for (const row of value) {
        if (!row || typeof row !== 'object' || Array.isArray(row)) { tabular = false; break; }
        for (const [key, cell] of Object.entries(row)) {
          if (cell !== null && typeof cell === 'object') { tabular = false; break; }
          keys.add(key);
        }
        if (!tabular || keys.size > 12) { tabular = false; break; }
      }
      if (tabular && keys.size) columns = [...keys];
    }

    const list = columns ? node('tbody') : node(Array.isArray(value) ? 'ol' : 'dl', Array.isArray(value) ? 'hr-array' : 'hr-pairs');
    if (columns) {
      const scroll = node('div', 'hr-table-scroll');
      scroll.tabIndex = 0;
      scroll.setAttribute('aria-label', 'Tabla de contenido original; desplazamiento horizontal disponible');
      const table = node('table', 'hr-table');
      const head = node('thead');
      const row = node('tr');
      for (const key of columns) {
        const th = node('th', '', key);
        th.scope = 'col';
        row.append(th);
      }
      head.append(row);
      table.append(head, list);
      scroll.append(table);
      host.append(scroll);
    } else host.append(list);

    const pageNote = node('div', 'hr-page-note');
    const count = node('span', 'hr-muted');
    const more = button('Mostrar más');
    pageNote.append(count, more);
    host.append(pageNote);
    let displayed = 0;

    function nestedValue(parent, item) {
      if (item !== null && typeof item === 'object') {
        const details = node('details');
        const size = Array.isArray(item) ? item.length : Object.keys(item).length;
        const summary = node('summary', '', `${Array.isArray(item) ? 'Lista' : 'Objeto'} · ${size} ${Array.isArray(item) ? 'elementos' : 'campos'}`);
        const content = node('div', 'hr-nested');
        let opened = false;
        details.append(summary, content);
        // These nodes are replaced as the selection changes. Local handlers
        // let their DOM and payload closures be collected with the old nodes.
        details.ontoggle = () => {
          if (disposed || !details.open || opened) return;
          opened = true;
          appendValue(content, item, depth + 1);
        };
        parent.append(details);
      } else appendValue(parent, item, depth + 1);
    }

    function showNext() {
      if (disposed) return;
      const end = Math.min(displayed + PAGE_SIZE, entries.length);
      for (; displayed < end; displayed += 1) {
        if (columns) {
          const row = node('tr');
          for (const key of columns) row.append(node('td', '', scalarText(value[displayed][key])));
          list.append(row);
        } else if (Array.isArray(value)) {
          const item = node('li');
          nestedValue(item, value[displayed]);
          list.append(item);
        } else {
          const [key, item] = entries[displayed];
          const term = node('dt', '', key);
          const definition = node('dd');
          nestedValue(definition, item);
          list.append(term, definition);
        }
      }
      count.textContent = `${displayed} de ${entries.length} ${Array.isArray(value) ? 'elementos' : 'campos'} visibles.`;
      more.hidden = displayed >= entries.length;
      more.textContent = `Mostrar ${Math.min(PAGE_SIZE, entries.length - displayed)} más`;
      pageNote.hidden = entries.length <= PAGE_SIZE;
    }
    more.onclick = showNext;
    showNext();
  }

  function showSelectedBlock() {
    if (disposed || !loadedMatch) return;
    const key = blockSelect.value;
    const block = blocks.find(row => row.data_type === key);
    const type = BLOCK_TYPES.find(row => row.key === key);
    for (const card of blocksGrid.children) card.setAttribute('aria-pressed', String(card.dataset.block === key));
    selectedMetadata.textContent = `${type?.label || key} · ${presenceText(block)} · validation_status: ${recordedText(block?.validation_status, 'Sin estado registrado')} · Obtención: ${recordedText(block?.fetched_at, 'Sin fecha registrada')}`;
    readableContent.replaceChildren();
    if (block) {
      if (Object.prototype.hasOwnProperty.call(block, 'payload')) appendValue(readableContent, block.payload);
      else readableContent.append(node('p', 'hr-muted', 'El registro recibido no contiene el campo payload.'));
      // Include metadata as well as payload, exactly as received. Never use HTML.
      rawContent.textContent = JSON.stringify(block, null, 2);
    } else {
      readableContent.append(node('p', 'hr-muted', 'No se ha recibido un registro para este tipo de dato. Su ausencia no representa un valor cero.'));
      rawContent.textContent = 'No se ha recibido un registro para este bloque.';
    }
    readableContent.hidden = contentMode !== 'readable';
    rawContent.hidden = contentMode !== 'json';
    readableButton.setAttribute('aria-pressed', String(contentMode === 'readable'));
    jsonButton.setAttribute('aria-pressed', String(contentMode === 'json'));
  }

  function showBlocks() {
    blocksGrid.replaceChildren();
    blockSelect.replaceChildren();
    for (const type of BLOCK_TYPES) {
      const block = blocks.find(row => row.data_type === type.key);
      const card = button('', 'hr-block');
      card.dataset.block = type.key;
      card.setAttribute('aria-pressed', 'false');
      card.append(
        node('strong', '', type.label),
        node('span', `hr-presence${hasContent(block) ? ' hr-present' : ''}`, presenceText(block)),
        node('small', '', `Validación registrada: ${recordedText(block?.validation_status, 'Sin estado registrado')}`),
        node('small', '', `Obtención: ${recordedText(block?.fetched_at, 'Sin fecha registrada')}`)
      );
      card.onclick = () => {
        if (disposed) return;
        blockSelect.value = type.key;
        showSelectedBlock();
      };
      blocksGrid.append(card);
      option(blockSelect, type.key, `${type.label} · ${presenceText(block)}`);
    }
    const firstPresent = BLOCK_TYPES.find(type => blocks.some(row => row.data_type === type.key && hasContent(row)));
    if (firstPresent) blockSelect.value = firstPresent.key;
    const available = blocks.filter(hasContent).length;
    status(detailStatus, `${available}/${BLOCK_TYPES.length} bloques con contenido · ${blocks.length} registros recibidos. La presencia de contenido no equivale a validación estadística.`);
    explorer.hidden = false;
    showSelectedBlock();
  }

  async function readBlocks() {
    const match = selectedMatch();
    const competition = selectedCompetition();
    if (!match || !competition || disposed) return;
    clearDetail();
    detailPanel.hidden = false;
    matchTitle.textContent = matchLabel(match);
    status(detailStatus, 'Recuperando los bloques guardados del partido…');
    const job = startJob('blocks', () => status(detailStatus, 'La consulta de bloques no ha respondido en 60 segundos. Puedes volver a consultar el partido.', true));
    try {
      const rows = await client.matchData(match.match_id, { signal: job.controller.signal });
      if (!isCurrent(job)) return;
      blocks = rows;
      loadedMatch = match;
      loadedCompetition = competition;
      loadedAt = new Date().toISOString();
      showBlocks();
    } catch (error) {
      reportFailure(job, error, detailStatus, 'No se pudieron recuperar los bloques del partido.');
    } finally {
      finishJob(job);
    }
  }

  // Reuse the exact historical records already retrieved through the signed-in session.
  function spatialDocument(competition, match, rows, retrievedAt) {
    return {
      format: 'fa360-historical-export', version: '1.0',
      exported_at: new Date().toISOString(), retrieved_at: retrievedAt,
      competition: { league_id: competition.league_id, season: competition.season,
        ...(competition.name !== undefined ? { name: competition.name } : {}) },
      match, blocks: rows,
      interpretation: 'Registros guardados. Se conservan los estados originales de validación.'
    };
  }
  function displaySpatial(viewer, docs, preferredMatch, teamId, expectedMatches) {
    spatialView?.clear();
    spatialView = viewer.mount(spatialHost,{docs,allowImports:false,preferredMatch,teamId,expectedMatches});
    if(!spatialView) throw Error('No se pudo abrir el estudio visual.');
  }
  function openSpatial() {
    if(disposed || jobs.has('blocks') || jobs.has('spatial') || !loadedMatch) return;
    const viewer = globalThis.FA360PitchCurrent;
    const focus = spatialFocus(viewer);
    if(!focus || !viewer?.supportsFixture(loadedCompetition,loadedMatch,focus)) return;
    clearSpatial();
    spatialPanel.hidden = false;
    try {
      const doc = spatialDocument(loadedCompetition,loadedMatch,blocks,loadedAt);
      viewer.validate(doc,{teamId:focus});
      displaySpatial(viewer,[doc],loadedMatch.match_id,focus,spatialFixtures(viewer,loadedCompetition,focus).length);
      status(spatialStatus,'Estudio visual de '+spatialName(loadedMatch,focus)+' · datos originales almacenados.');
    } catch (error) {
      status(spatialStatus,'No se pudo representar este partido: '+error.message,true);
    }
  }
  async function openSpatialSeason() {
    if(disposed || jobs.has('blocks') || jobs.has('spatial') || !loadedMatch) return;
    const viewer = globalThis.FA360PitchCurrent;
    const focus = spatialFocus(viewer);
    if(!focus || !viewer?.supportsFixture(loadedCompetition,loadedMatch,focus)) return;
    const competition = loadedCompetition, seed = spatialDocument(competition,loadedMatch,blocks,loadedAt);
    const name=spatialName(loadedMatch,focus);
    const unique=spatialFixtures(viewer,competition,focus);
    const finished=matches.filter(m=>m.status==='finished'&&(m.home_team_id===focus||m.away_team_id===focus)).length;
    clearSpatial();
    spatialPanel.hidden = false;
    const docs = [], coverage = [];
    const job = startJob('spatial',()=>status(spatialStatus,'La recuperación ha superado el tiempo máximo. Puedes reintentar la consulta.',true));
    try {
      for(const fixture of unique) {
        if(!isCurrent(job)) return;
        status(spatialStatus,'Recuperando '+(coverage.length+1)+' de '+unique.length+' partidos guardados…');
        try {
          const doc = fixture.match_id===seed.match.match_id ? seed : spatialDocument(
            competition,fixture,await client.matchData(fixture.match_id,{signal:job.controller.signal}),new Date().toISOString());
          if(!isCurrent(job)) return;
          if(!doc.blocks.length) {
            coverage.push({match:fixture,count:0,compatible:0,state:'Sin bloques guardados'});
          } else {
            const model = viewer.validate(doc,{teamId:focus});
            const compatible = model.blocks.size - Object.keys(model.errors).filter(k=>model.blocks.has(k)).length;
            docs.push(doc);
            coverage.push({match:fixture,count:model.blocks.size,compatible,state:compatible===9&&model.blocks.size===9?'Estructura compatible':'Cobertura parcial'});
          }
        } catch(error) {
          if(!isCurrent(job)) return;
          coverage.push({match:fixture,count:0,compatible:0,state:'No disponible o incompatible'});
        }
      }
      if(!isCurrent(job)) return;
      status(spatialStatus,name+' · '+docs.length+'/'+finished+' partidos finalizados con registros recuperados. '+unique.length+' compatibles con el calendario de trabajo. No se ha consultado PitchAPI.');
      const detail = node('div','hr-original');
      detail.append(node('h3','','Cobertura de los encuentros'));
      for(const c of coverage) detail.append(node('p','',matchLabel(c.match)+' · '+c.count+'/9 bloques · '+c.compatible+' compatibles · '+c.state));
      if(docs.length) displaySpatial(viewer,docs,seed.match.match_id,focus,finished);
      spatialHost.prepend(detail);
    } catch(error) {
      reportFailure(job,error,spatialStatus,'No se pudo abrir el estudio visual de temporada.');
    } finally { finishJob(job); }
  }

  function downloadJSON() {
    if (disposed || !loadedMatch || jobs.has('blocks')) return;
    const timestamp = new Date().toISOString();
    // Only the received historical records are exported. The transport,
    // authentication session and request headers are never part of this object.
    const document = {
      format: 'fa360-historical-export',
      version: '1.0',
      exported_at: timestamp,
      retrieved_at: loadedAt,
      competition: {
        league_id: loadedCompetition.league_id,
        season: loadedCompetition.season,
        ...(loadedCompetition.name !== undefined ? { name: loadedCompetition.name } : {})
      },
      match: loadedMatch,
      blocks,
      interpretation: 'Contenido histórico recibido. Su presencia no implica validación estadística; consultar validation_status de cada registro.'
    };
    let url;
    try {
      const blob = new Blob([JSON.stringify(document, null, 2)], { type: 'application/json;charset=utf-8' });
      url = URL.createObjectURL(blob);
      objectURLs.add(url);
      const anchor = node('a');
      anchor.href = url;
      anchor.download = `FA360_historico_${String(loadedMatch.match_id).replace(/[^a-zA-Z0-9_-]/g, '_')}_${timestamp.slice(0, 10)}.json`;
      anchor.hidden = true;
      root.append(anchor);
      anchor.click();
      anchor.remove();
      const timer = setTimeout(() => {
        URL.revokeObjectURL(url);
        objectURLs.delete(url);
        revokeTimers.delete(timer);
      }, 10000);
      revokeTimers.add(timer);
      status(detailStatus, `JSON preparado con el partido y ${blocks.length} bloques recibidos. La exportación conserva sus estados de validación.`);
    } catch {
      if (url) {
        URL.revokeObjectURL(url);
        objectURLs.delete(url);
      }
      status(detailStatus, 'No se ha podido preparar la descarga JSON en este navegador. El contenido original sigue disponible en la vista JSON.', true);
    }
  }

  listen(loadButton, 'click', loadCompetitions);
  listen(leagueSelect, 'change', () => {
    const previousSeason = seasonSelect.value;
    fillSeasons(previousSeason);
    void loadMatches();
  });
  listen(seasonSelect, 'change', () => { void loadMatches(); });
  listen(teamSelect, 'change', () => { fillMatchChoices(matchSelect.value); });
  listen(matchSelect, 'change', () => {
    clearDetail();
    syncControls();
  });
  listen(retryButton, 'click', () => { void loadMatches(); });
  listen(readButton, 'click', readBlocks);
  listen(blockSelect, 'change', showSelectedBlock);
  listen(readableButton, 'click', () => { contentMode = 'readable'; showSelectedBlock(); });
  listen(jsonButton, 'click', () => { contentMode = 'json'; showSelectedBlock(); });
  listen(exportButton, 'click', downloadJSON);
  listen(spatialButton, 'click', openSpatial);
  listen(spatialSeasonButton, 'click', openSpatialSeason);
  syncControls();

  return function cleanupHistorical() {
    if (disposed) return;
    disposed = true;
    cleanupPlayerHistory();
    for (const kind of [...jobs.keys()]) cancelJob(kind);
    spatialView?.clear();
    spatialView = null;
    for (const remove of listeners) remove();
    listeners.length = 0;
    for (const timer of revokeTimers) clearTimeout(timer);
    for (const url of objectURLs) URL.revokeObjectURL(url);
    revokeTimers.clear();
    objectURLs.clear();
    competitions = [];
    matches = [];
    blocks = [];
    loadedMatch = null;
    loadedCompetition = null;
    root.remove();
  };
}
