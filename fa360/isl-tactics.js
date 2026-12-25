import { lineups } from './isl-tactics-data.js';

// Puestos de la alineación publicada. Los lados corresponden a la dirección de ataque del equipo.
export const slots = {
  GK: ['K', 'Portero'],
  RB: ['L', 'Lateral derecho'],
  LB: ['L', 'Lateral izquierdo'],
  RWB: ['L', 'Carrilero derecho'],
  LWB: ['L', 'Carrilero izquierdo'],
  RCB: ['C', 'Central derecho'],
  CB: ['C', 'Central en línea de tres'],
  LCB: ['C', 'Central izquierdo'],
  DM: ['M', 'Pivote único'],
  RDM: ['M', 'Doble pivote derecho'],
  LDM: ['M', 'Doble pivote izquierdo'],
  RCM: ['M', 'Mediocentro derecho'],
  LCM: ['M', 'Mediocentro izquierdo'],
  RI: ['M', 'Interior derecho'],
  CM: ['M', 'Medio central en línea de tres'],
  LI: ['M', 'Interior izquierdo'],
  RM: ['W', 'Medio de banda derecha'],
  LM: ['W', 'Medio de banda izquierda'],
  AM: ['A', 'Mediapunta'],
  RAM: ['A', 'Mediapunta derecho'],
  LAM: ['A', 'Mediapunta izquierdo'],
  RW: ['W', 'Extremo derecho'],
  LW: ['W', 'Extremo izquierdo'],
  SS: ['D', 'Segundo delantero'],
  RF: ['D', 'Delantero derecho'],
  LF: ['D', 'Delantero izquierdo'],
  CF: ['D', 'Delantero centro'],
};
const standard = {
  11: 'GK',
  32: 'RB',
  33: 'RCB',
  34: 'RCB',
  35: 'CB',
  36: 'LCB',
  37: 'LCB',
  38: 'LB',
  51: 'RWB',
  59: 'LWB',
  62: 'RWB',
  68: 'LWB',
  64: 'RDM',
  65: 'DM',
  66: 'LDM',
  71: 'RWB',
  72: 'RM',
  73: 'RI',
  74: 'RCM',
  75: 'CM',
  76: 'LCM',
  77: 'LI',
  78: 'LM',
  79: 'LWB',
  82: 'RM',
  83: 'RW',
  84: 'RI',
  85: 'AM',
  86: 'LI',
  87: 'LW',
  88: 'LM',
  95: 'SS',
  103: 'RW',
  104: 'RF',
  105: 'CF',
  106: 'LF',
  107: 'LW',
  115: 'CF',
};
const overrides = {
  '3-4-3': { 72: 'RWB', 78: 'LWB' },
  '3-4-2-1': { 84: 'RAM', 86: 'LAM' },
  '4-1-3-2': { 83: 'RM', 87: 'LM' },
};
export const systems = [
  ...new Set(Object.values(lineups).flatMap((m) => Object.values(m).map((t) => t.fm))),
].sort();
export function context(mid, club, pid) {
  const match = lineups[mid],
    side = match[club],
    opp = Object.entries(match).find(([c]) => c !== club)[1];
  const code = side.xi[pid],
    sub = side.sub[pid];
  const slot = code ? (overrides[side.fm]?.[code] ?? standard[code]) : null;
  if (!((slot && slots[slot]) || sub)) throw new Error('Falta una posición o sustitución en ' + mid);
  return { slot, sub, fm: side.fm, isl: side.isl, opp: opp.fm, oppISL: opp.isl };
}
