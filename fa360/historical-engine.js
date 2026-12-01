// Stored match data only. Transport and the existing signed-in session are injected.
export const BLOCK_TYPES = Object.freeze([
  { key: 'stats', label: 'Estadísticas colectivas' },
  { key: 'lineups', label: 'Alineaciones' },
  { key: 'players', label: 'Estadísticas individuales' },
  { key: 'shots', label: 'Mapas de tiros' },
  { key: 'heatmaps', label: 'Mapas de calor' },
  { key: 'network', label: 'Redes de pases' },
  { key: 'advanced', label: 'Métricas avanzadas colectivas' },
  { key: 'advancedPlayers', label: 'Métricas avanzadas individuales' },
  { key: 'momentum', label: 'Momentum' }
]);

const blockKeys = new Set(BLOCK_TYPES.map(block => block.key));
const isRecord = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const isId = value => typeof value === 'string' && value.trim().length > 0 && value.length <= 256;

function unique(rows, key, label) {
  const keys = rows.map(key);
  if (new Set(keys).size !== keys.length) {
    throw new Error(label + ': se han recibido registros duplicados.');
  }
  return rows;
}

export function createHistoricalClient(request) {
  if (typeof request !== 'function') throw new TypeError('Falta el transporte de consulta.');

  async function all(body, { signal } = {}) {
    let offset = 0;
    const rows = [];
    for (let page = 0; page < 100; page += 1) {
      if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError');
      const result = await request({ ...body, offset }, signal);
      if (signal?.aborted) throw new DOMException('Consulta cancelada', 'AbortError');
      if (!isRecord(result) || result.version !== '1.0' || result.action !== body.action ||
          !Array.isArray(result.data) || result.records !== result.data.length ||
          result.data.some(row => !isRecord(row))) {
        throw new Error('El histórico ha devuelto una respuesta con un formato no reconocido.');
      }
      rows.push(...result.data);
      if (result.nextOffset === null) return rows;
      if (!Number.isSafeInteger(result.nextOffset) || result.nextOffset <= offset || result.data.length === 0) {
        throw new Error('No se puede confirmar la paginación del histórico.');
      }
      offset = result.nextOffset;
    }
    throw new Error('La consulta supera el límite de páginas. No se muestran resultados parciales.');
  }

  return Object.freeze({
    async competitions(options) {
      const rows = await all({ action: 'competitions' }, options);
      if (rows.some(row => !isId(row.league_id) || !isId(row.season))) {
        throw new Error('Una competición carece de identificador o temporada.');
      }
      return unique(rows, row => JSON.stringify([row.league_id, row.season]), 'Competiciones');
    },

    async matches(leagueId, season, options) {
      if (!isId(leagueId) || !isId(season)) throw new Error('Selecciona una competición y temporada válidas.');
      const rows = await all({ action: 'matches', leagueId, season }, options);
      if (rows.some(row => !isId(row.match_id) || !isId(row.home_team_id) || !isId(row.away_team_id) ||
          (row.league_id !== undefined && row.league_id !== leagueId) ||
          (row.season !== undefined && row.season !== season))) {
        throw new Error('El calendario contiene identificadores no válidos o datos de otra competición o temporada.');
      }
      return unique(rows, row => row.match_id, 'Partidos');
    },

    async matchData(matchId, options) {
      if (!isId(matchId)) throw new Error('Selecciona un partido válido.');
      const rows = await all({ action: 'matchData', matchId }, options);
      if (rows.some(row => row.match_id !== matchId || !blockKeys.has(row.data_type))) {
        throw new Error('Se han recibido bloques de otro partido o de un tipo no reconocido.');
      }
      return unique(rows, row => row.data_type, 'Bloques del partido');
    }
  });
}
