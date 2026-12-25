import { data } from './isl-progression-data.js';

import { slots, systems, context } from './isl-tactics.js';
// Los identificadores remiten a data.keys. 22 y 23 son razones sobre totales.
export const positions = {
  C: {
    name: 'Centrales',
    focus: [0, 4, 22],
    note: 'Salida por dentro. Valora el avance del pase junto a la frecuencia y el acierto.',
  },
  M: {
    name: 'Mediocentros',
    focus: [0, 9, 4, 14, 12, 15],
    note: 'Primer pase y creación. Compara la progresión con el último envío al área.',
  },
  A: {
    name: 'Mediapuntas',
    focus: [9, 14, 12, 18, 15, 11],
    note: 'Último pase. Distingue los envíos al área de los pases que producen remate.',
  },
  W: {
    name: 'Extremos',
    focus: [9, 8, 2, 14, 18, 15],
    note: 'Creación por fuera. Separa el pase al área de la entrada en conducción.',
  },
  D: {
    name: 'Delanteros',
    focus: [9, 7, 3, 14, 18, 15],
    note: 'Ataque y asociación. Distingue el pase al área de la recepción de un pase progresivo.',
  },
  L: {
    name: 'Laterales',
    focus: [5, 9, 2, 4, 6],
    note: 'Progresión por banda. Observa cómo llega al último tercio y cómo sirve al área.',
  },
  K: {
    name: 'Porteros',
    focus: [],
    note: 'Consulta de distribución. Para clasificar porteros usa la ficha de portería con paradas y goles evitados.',
  },
};
const fixtures = Object.entries(data.matches).sort((a, b) => b[1].date.localeCompare(a[1].date));
const ratio = (s, j) => (s[j] != null && s[j + 1] > 0 ? (s[j] * 100) / s[j + 1] : null);
export function aggregate(p, apps) {
  const mins = apps.reduce((n, a) => n + a[1], 0);
  const sums = data.keys.map((_, i) =>
    !mins || apps.some((a) => !Number.isFinite(a[i + 3])) ? null : apps.reduce((s, a) => s + a[i + 3], 0),
  );
  const rates = sums.map((n) => (n == null ? null : (n * 90) / mins));
  for (const j of [0, 9]) {
    const value = ratio(sums, j);
    rates.push(value);
    sums.push(value);
  }
  return { ...p, apps, mins, sums, rates, place: null, percentile: null };
}
export function compare({
  role,
  metric,
  range = 0,
  minimum = 180,
  venue = 'all',
  usage = 'all',
  slot = '',
  shape = '',
  opponent = '',
  agreement = false,
}) {
  const config = Object.hasOwn(positions, role) && positions[role];
  if (
    !config ||
    (slot !== '' && (!Object.hasOwn(slots, slot) || slots[slot][0] !== role || usage === 'sub')) ||
    (shape !== '' && !systems.includes(shape)) ||
    (opponent !== '' && !systems.includes(opponent)) ||
    ![0, 1, 3, 5].includes(range) ||
    !Number.isInteger(minimum) ||
    minimum < 1 ||
    !['all', 'h', 'a'].includes(venue) ||
    !['all', 'start', 'sub'].includes(usage)
  )
    throw Error('Contexto inválido');
  if (config.focus.length && !config.focus.includes(metric))
    throw Error('Métrica de referencia incompatible con la posición');
  const calendar = new Map();
  for (const team of Object.keys(data.clubs)) {
    // Primero el tramo del equipo. Un suplente no recupera partidos más antiguos.
    const games = fixtures.filter(([, v]) => v.h === team || v.a === team).slice(0, range || fixtures.length);
    calendar.set(
      team,
      new Set(games.filter(([, v]) => venue === 'all' || v[venue] === team).map(([i]) => Number(i))),
    );
  }
  const rows = data.rows
    .filter((p) => slot || p.pos === role)
    .map((p) =>
      aggregate(
        p,
        p.apps.filter((a) => {
          if (
            !calendar.get(p.club).has(a[0]) ||
            (usage !== 'all' && a.at(-1) !== (usage === 'start' ? 1 : 0))
          )
            return false;
          const t = context(a[0], p.club, p.pid);
          return (
            (!slot || t.slot === slot) &&
            (!shape || shape === t.fm) &&
            (!opponent || opponent === t.opp) &&
            (!agreement || t.fm === t.isl)
          );
        }),
      ),
    )
    .filter((p) => p.mins >= minimum);
  // La cifra sin redondear determina el puesto. Un empate comparte puesto y percentil.
  const valid = (p) => config.focus.length && Number.isFinite(p.rates[metric]);
  rows.sort(
    (a, b) =>
      Number(valid(b)) - Number(valid(a)) ||
      (valid(a) ? b.rates[metric] - a.rates[metric] : 0) ||
      b.mins - a.mins ||
      a.name.localeCompare(b.name, 'es'),
  );
  const ranked = rows.filter(valid);
  if (ranked.length > 1)
    for (let i = 0; i < ranked.length;) {
      let end = i + 1;
      while (end < ranked.length && ranked[end].rates[metric] === ranked[i].rates[metric]) end++;
      for (const p of ranked.slice(i, end)) {
        p.place = i + 1;
        p.percentile = (100 * (ranked.length - end + (end - i - 1) / 2)) / (ranked.length - 1);
      }
      i = end;
    }
  return { rows, n: ranked.length };
}
