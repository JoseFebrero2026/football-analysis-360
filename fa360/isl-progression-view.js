import { data } from './isl-progression-data.js';
import { positions, aggregate, compare } from './isl-progression.js';
const $ = (s) => document.getElementById(s),
  roles = {
    K: 'Portero',
    L: 'Lateral',
    C: 'Central',
    M: 'Mediocentro',
    A: 'Mediapunta',
    W: 'Extremo',
    D: 'Delantero',
  },
  opt = (v, k) => '<option value="' + v + '">' + k + '</option>',
  norm = (x) =>
    x
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase(),
  src = (j) => (j < 18 || j >= 22 ? 'StepOut' : j < 20 ? 'ISL' : 'FotMob'),
  fmt = (x, j) =>
    x == null
      ? 'N/D'
      : x.toLocaleString('es-ES', {
          minimumFractionDigits: j >= 22 ? 1 : +$('rate').value ? 2 : 0,
          maximumFractionDigits: j >= 22 ? 1 : 2,
        }) + (j >= 22 ? ' %' : ''),
  esc = (x) => String(x).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
$('club').innerHTML =
  opt('', 'Todos los clubes') +
  Object.entries(data.clubs)
    .sort((a, b) => a[1].localeCompare(b[1]))
    .map((q) => opt(...q))
    .join('');
$('role').innerHTML = Object.entries(positions)
  .map(([k, p]) => opt(k, p.name))
  .join('');
for (const k of ['xx', 'yy']) $(k).innerHTML = data.titles.map((x, j) => opt(j, x + ' · ' + src(j))).join('');
let chosen = null,
  group = [],
  x = 0,
  y = 2,
  ref,
  universe;
const withValues = (p) => ({ ...p, vals: +$('rate').value ? p.rates : p.sums });
function changeRole() {
  const r = $('role').value,
    { focus, note } = positions[r];
  $('ref').innerHTML = focus.map((j) => opt(j, data.titles[j] + (j < 22 ? ' /90' : ''))).join('');
  $('rankLabel').hidden = !focus.length;
  $('why').textContent = note;
  $('xx').value = String(focus[0] ?? 0);
  $('yy').value = String(focus[1] ?? 4);
}
function render() {
  const c = $('club').value,
    r = $('role').value,
    n = +$('range').value,
    m = +$('min').value,
    q = norm($('search').value.trim());
  const config = positions[r];
  ref = config.focus.length ? Number($('ref').value) : null;
  x = +$('xx').value;
  y = +$('yy').value;
  const result = compare({
    role: r,
    metric: ref,
    range: n,
    minimum: m,
    venue: $('venue').value,
    usage: $('usage').value,
  });
  universe = result.n;
  const cohort = result.rows.map(withValues);
  group = cohort.filter((p) => (!c || p.club === c) && norm(p.name).includes(q));
  const visible = new Set(group);
  const valid = cohort.filter((p) => p.vals[x] != null && p.vals[y] != null);
  $('chartname').textContent = config.name + ' · ' + valid.length + ' con ambos datos';
  $('msg').textContent =
    (r === 'K'
      ? 'Distribución sin clasificación'
      : config.name + ' · ' + universe + ' con dato para el ranking') +
    ' · ' +
    group.length +
    ' en la tabla · ' +
    m +
    ' min como mínimo. ' +
    (m < 180 ? 'Muestra corta. Interpreta con cautela las tasas.' : '');
  $('back').href = 'scouting-posiciones.html?role=' + r;
  const sel = group.find((p) => p.pid === chosen) || group[0];
  chosen = sel?.pid;
  if (sel) $('back').href += '&pid=' + sel.pid;
  $('plot').innerHTML = '';
  $('cap').innerHTML = '';
  $('list').innerHTML = '';
  $('profile').innerHTML = '';
  $('detail').innerHTML = '';
  $('csv').disabled = !sel;
  if (!sel) {
    $('chartname').textContent = config.name + ' · Sin resultados';
    $('profile').textContent =
      'No hay jugadores con estos filtros. Reduce el mínimo de minutos o cambia la selección.';
    return;
  }
  const high = (j) => Math.max(0.1, ...valid.map((p) => p.vals[j])) * 1.06,
    X = (v) => 44 + (495 * v) / high(x),
    Y = (v) => 280 - (252 * v) / high(y);
  let svg =
    '<svg viewBox="0 0 560 315" role="img" aria-label="Dispersión de jugadores según los ejes elegidos">';
  for (let i = 0; i <= 4; i++) {
    let h = i / 4,
      u = X(h * high(x)),
      v = Y(h * high(y)),
      tick = (z) => Number(z.toFixed(2)).toLocaleString('es-ES');
    svg +=
      '<path d="M44 ' +
      v +
      'H539 M' +
      u +
      ' 28V280" stroke="#dce6e9"/><g font-size="12" fill="#506775" text-anchor="middle"><text x="' +
      u +
      '" y="302">' +
      tick(h * high(x)) +
      '</text><text x="20" y="' +
      (v + 4) +
      '">' +
      tick(h * high(y)) +
      '</text></g>';
  }
  const layer = (p) => (p === sel ? 2 : visible.has(p) ? 1 : 0);
  for (let p of valid.slice().sort((a, b) => layer(a) - layer(b))) {
    let u = X(p.vals[x]),
      v = Y(p.vals[y]);
    svg +=
      '<circle data-id="' +
      p.pid +
      '" cx="' +
      u +
      '" cy="' +
      v +
      '" r="' +
      (p === sel ? 7 : 4.7) +
      '" fill="' +
      (p === sel ? '#d08b04' : visible.has(p) ? '#08716e' : '#9aadb8') +
      '" opacity="' +
      (p === sel ? 1 : visible.has(p) ? 0.68 : 0.42) +
      '"><title>' +
      esc(p.name) +
      ' · ' +
      fmt(p.vals[x], x) +
      ' / ' +
      fmt(p.vals[y], y) +
      '</title></circle>';
    if (p === sel)
      svg +=
        '<text font-weight="700" fill="#102b41" font-size="14" stroke="white" stroke-width="3" paint-order="stroke" x="' +
        u +
        '" y="' +
        (v - 11) +
        '" text-anchor="' +
        (u > 275 ? 'end' : 'start') +
        '">' +
        esc(p.name) +
        '</text>';
  }
  $('plot').innerHTML = valid.length ? svg + '</svg>' : 'Sin datos para este cruce.';
  $('cap').textContent =
    (valid.includes(sel)
      ? 'En dorado, el jugador de la ficha. '
      : 'El jugador de la ficha carece de alguno de los datos. ') +
    (cohort.length > group.length
      ? 'En gris, los compañeros de posición fuera de la búsqueda. Al pulsarlos se limpia la búsqueda. '
      : '') +
    'Los puntos con valores iguales pueden coincidir.';
  const cols = Array.from(new Set([...config.focus, x, y]));
  $('list').innerHTML =
    '<table><thead><tr><th>Jugador</th><th>Puesto</th><th>Percentil</th><th>Club</th><th>Posición</th><th>Min</th>' +
    cols.map((j) => '<th>' + data.titles[j] + '<br>' + src(j) + '</th>').join('') +
    '</tr></thead><tbody>' +
    group
      .map(
        (p) =>
          '<tr class="' +
          (p === sel ? 'sel' : '') +
          '"><td><button class="ln" data-id="' +
          p.pid +
          '">' +
          esc(p.name) +
          '</button></td><td>' +
          (p.place ?? '—') +
          '</td><td>' +
          (p.percentile == null ? '—' : p.percentile.toFixed(0)) +
          '</td><td>' +
          p.club +
          '</td><td>' +
          roles[p.pos] +
          '</td><td>' +
          p.mins +
          '</td>' +
          cols.map((j) => '<td>' + fmt(p.vals[j], j) + '</td>').join('') +
          '</tr>',
      )
      .join('') +
    '</tbody></table>';
  const notes = {
    233500: 'Dorsal 5 de Goa ante Mohun Bagan. Nombre corregido con la ISL y FotMob.',
    233498: 'Dorsal 15 de Goa ante Mohun Bagan. Nombre corregido con la ISL y FotMob.',
    233501: 'Se excluyen los datos del dorsal 5 ante Mohun Bagan.',
    184189: 'Dorsal 45 de Mumbai ante Kerala. Nombre contrastado con la ISL y FotMob.',
    35265: 'Identificador compartido en StepOut. Separación por club y partido.',
    159215: 'Identificador compartido en StepOut. Separación por club y partido.',
    58793: 'StepOut carece de la participación contra Inter Kashi.',
  };
  $('profile').innerHTML =
    '<div class="ey">' +
    esc(data.clubs[sel.club]) +
    ' · ' +
    roles[sel.pos] +
    '</div><h2>' +
    esc(sel.name) +
    ' · #' +
    sel.no +
    '</h2><div class="muted" id="bio">' +
    sel.mins +
    ' minutos · ' +
    sel.apps.length +
    ' partidos jugados · ' +
    ($('rate').value === '1' ? 'Por 90 min' : 'Totales') +
    '</div>' +
    Array.from(new Set([...config.focus, x, y]))
      .map(
        (j) => '<div class="kv"><span>' + data.titles[j] + '</span><b>' + fmt(sel.vals[j], j) + '</b></div>',
      )
      .join('') +
    '<div id="estimate">' +
    (notes[sel.pid] || '') +
    '</div><div id="dd"><a href="#detail">Ver partidos y fuentes ↓</a></div>';
  const summary = document.createElement('div');
  summary.id = 'standing';
  summary.innerHTML =
    ref == null
      ? 'Consulta sin puesto de progresión'
      : '<b>' +
        (sel.place
          ? 'Puesto ' + sel.place + ' de ' + universe + ' · P' + Math.round(sel.percentile)
          : 'Sin puesto') +
        '</b><small>' +
        data.titles[ref] +
        ' · ' +
        src(ref) +
        '</small>' +
        (sel.rates[ref] == null
          ? 'N/D'
          : sel.rates[ref].toFixed(2).replace('.', ',') + (ref < 22 ? ' /90' : ' %'));
  $('bio').after(summary);
  const seasonNote = sel.season
    .map(
      (q, i) =>
        ['Ocasiones ISL', 'Ocasiones FotMob', 'Grandes ocasiones creadas', 'xA de FotMob'][i] +
        ' <b>' +
        (q == null ? 'N/D' : q.toLocaleString('es-ES')) +
        '</b>',
    )
    .join(' · ');
  $('profile').innerHTML +=
    '<p class="muted"><b>Tablas de temporada · totales fijos</b><br>' + seasonNote + '</p>';
  $('detail').innerHTML =
    '<div class="ey">PARTIDO A PARTIDO · ' +
    esc(sel.name) +
    '</div><h2>Acciones por encuentro</h2><p class="muted">Se muestran cantidades absolutas o porcentajes para los dos ejes activos. Cada enlace abre la ficha del encuentro.</p><div class="hscroll"><table><thead><tr><th>Partido</th><th>Fecha</th><th>Min</th><th>' +
    data.titles[x] +
    '</th><th>' +
    data.titles[y] +
    '</th><th>Fuentes</th></tr></thead><tbody>' +
    sel.apps
      .map((a) => {
        const v = data.matches[a[0]],
          z = aggregate(sel, [a]);
        return (
          '<tr><td>' +
          v.h +
          ' – ' +
          v.a +
          '</td><td>' +
          v.date.slice(5).split('-').reverse().join('/') +
          '</td><td>' +
          a[1] +
          '</td>' +
          [x, y]
            .map((j) => '<td>' + (j >= 22 ? fmt(z.rates[j], j) : (z.sums[j] ?? 'N/D')) + '</td>')
            .join('') +
          '<td><a href="https://www.indiansuperleague.com/matchcentre/' +
          a[0] +
          '">ISL</a> · <a href="' +
          v.fot +
          '">FotMob</a> · <a href="https://www.stepout.ai/tournament/Indian%20Super%20League%202026_27/2027/matches/' +
          v.so +
          '">StepOut</a></td></tr>'
        );
      })
      .join('') +
    '</tbody></table></div>';
}
document.addEventListener('click', (e) => {
  let t = e.target.closest('[data-id]');
  if (t) {
    chosen = +t.dataset.id;
    if (!group.some((p) => p.pid === chosen)) {
      $('club').value = '';
      $('search').value = '';
    }
    let w = $('list').scrollTop,
      l = $('list').scrollLeft;
    render();
    $('list').scrollTop = w;
    $('list').scrollLeft = l;
  }
});
document.querySelectorAll('select').forEach(
  (z) =>
    (z.onchange = () => {
      if (z.id === 'range') $('min').value = +z.value === 1 ? '45' : +z.value === 3 ? '90' : '180';
      if (z.id === 'role') {
        chosen = null;
        $('search').value = '';
        changeRole();
      }
      if (z.id === 'ref') {
        chosen = null;
        $('xx').value = z.value;
        if ($('yy').value === z.value)
          $('yy').value = positions[$('role').value].focus.find((j) => j !== +z.value);
      }
      render();
    }),
);
$('search').oninput = render;
$('csv').onclick = () => {
  let rows = [
    [
      'Jugador',
      'Club',
      'Posición',
      'Minutos',
      'Partidos',
      'Liga',
      'Temporada',
      'Tramo',
      'Localía',
      'Participación',
      'Mínimo',
      'Referencia',
      'Puesto',
      'Grupo con dato',
      'Percentil',
      ...data.titles.map((k, j) => k + ' · ' + src(j) + (j < 22 && +$('rate').value ? ' /90' : '')),
    ],
    ...group.map((p) => [
      p.name,
      p.club,
      roles[p.pos],
      p.mins,
      p.apps.length,
      data.league,
      data.season,
      ...['range', 'venue', 'usage', 'min', 'ref'].map((k) => $(k).selectedOptions[0]?.textContent || ''),
      p.place ?? '',
      universe,
      p.percentile?.toFixed(1).replace('.', ',') ?? '',
      ...p.vals.map((v) => (v == null ? '' : Number(v.toFixed(4)).toString().replace('.', ','))),
    ]),
  ];
  let a = document.createElement('a');
  a.href = URL.createObjectURL(
    new Blob(
      [
        '\ufeff' +
          rows
            .map((row) => row.map((v) => '"' + String(v).replaceAll('"', '""') + '"').join(';'))
            .join('\r\n'),
      ],
      { type: 'text/csv;charset=utf-8' },
    ),
  );
  a.download =
    'FA360_ISL_' + $('range').value + '_' + ($('rate').value === '1' ? 'por90' : 'totales') + '.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};
function reset(role = 'M', pid = null) {
  document.querySelectorAll('select').forEach((v) => (v.selectedIndex = 0));
  $('role').value = Object.hasOwn(positions, role) ? role : 'M';
  $('search').value = '';
  chosen = pid;
  if (data.rows.some((p) => p.pid === pid && p.pos === $('role').value && p.mins < 180)) $('min').value = '1';
  changeRole();
  render();
}
$('reset').onclick = () => reset();
const params = new URLSearchParams(location.search);
reset(params.get('role') || 'M', Number(params.get('pid')));
