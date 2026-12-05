/* FOOTBALL ANALYSIS 360 - commentary-derived event candidates.
 * This module does not read or download YouTube media. Audio has to arrive
 * through an expressly permitted, independently provided transcript source.
 */
export const EVENTING_SCHEMA = 'fa360-commentary-candidates-v1';

const RULES = [
  { id: 'goal', label: 'Posible gol', family: 'finalizacion', priority: 100,
    pattern: /\b(?:go+l|go+al|golazo|marca(?:do|ron)?|ha marcado|anota(?:do|ron)?|scor(?:es|ed)|back of the net|finds the net)\b/i,
    reject: /\b(?:goal\s*kick|saque\s*de\s*puerta|gol\s*anulado|goal\s*disallowed|disallowed\s*goal|no\s+(?:es\s+)?gol|not\s+a\s+goal|offside\s*goal)\b/i },
  { id: 'red_card', label: 'Posible tarjeta roja', family: 'abp_y_disciplina', priority: 95,
    pattern: /\b(?:tarjeta roja|expulsad[oa]|red card|sent off|sending off)\b/i,
    reject: /\b(?:no\s+(?:hay\s+)?tarjeta roja|not\s+a\s+red card|no\s+red card)\b/i },
  { id: 'penalty', label: 'Posible penalti', family: 'abp_y_disciplina', priority: 90,
    pattern: /\b(?:penalty|penalti|penal\s+para|penalty kick|spot kick)\b/i,
    reject: /\b(?:no\s+(?:es|hay|fue)\s+(?:un\s+)?penalti|no\s+penalty|not\s+a\s+penalty|penalty\s+appeal|pide(?:n)?\s+penalti)\b/i },
  { id: 'yellow_card', label: 'Posible tarjeta amarilla', family: 'abp_y_disciplina', priority: 85,
    pattern: /\b(?:tarjeta amarilla|amonestad[oa]|yellow card|booked|booking)\b/i,
    reject: /\b(?:no\s+hay\s+tarjeta amarilla|no\s+yellow card|not\s+a\s+yellow card)\b/i },
  { id: 'substitution', label: 'Posible sustitucion', family: 'partido', priority: 82,
    pattern: /\b(?:sustituci[oó]n|cambio de jugador|entra al campo|sale del campo|substitution|substituted|coming off|coming on)\b/i },
  { id: 'corner', label: 'Posible corner', family: 'abp_y_disciplina', priority: 80,
    pattern: /\b(?:c[oó]rner|saque de esquina|corner kick|corner to|wins a corner)\b/i,
    reject: /\b(?:no\s+(?:hay|es|fue)\s+(?:un\s+)?c[oó]rner|not\s+a\s+corner|no\s+corner)\b/i },
  { id: 'offside', label: 'Posible fuera de juego', family: 'fase_ofensiva', priority: 78,
    pattern: /\b(?:fuera de juego|offside|off-side|posici[oó]n adelantada)\b/i,
    reject: /\b(?:no\s+(?:hay|es|fue)\s+fuera de juego|onside|not\s+offside|no\s+offside)\b/i },
  { id: 'save', label: 'Posible parada', family: 'finalizacion', priority: 76,
    pattern: /\b(?:parad[oao]|paradon|ataj[oó]|atajada|gran intervenci[oó]n del portero|keeper saves|goalkeeper saves|great save|brilliant save)\b/i },
  { id: 'shot', label: 'Posible remate', family: 'finalizacion', priority: 72,
    pattern: /\b(?:disparo|dispara|remata|remate|chuta|chut[oó]|shot(?:s)?(?:\s+on\s+target)?|shoots|strikes the ball|what a strike|powerful strike)\b/i,
    reject: /\b(?:sin disparo|no shot|no remata|no dispara)\b/i },
  { id: 'free_kick', label: 'Posible falta / libre', family: 'abp_y_disciplina', priority: 70,
    pattern: /\b(?:falta(?:\s+de\s+\w+)?|free kick|freekick|tiro libre)\b/i,
    reject: /\b(?:no\s+(?:hay|es|fue)\s+falta|not\s+a\s+foul|no\s+foul|no\s+free\s+kick)\b/i },
];

function cleanText(text) {
  return String(text ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 500);
}
function asSeconds(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.round(value * 1000) / 1000 : null;
}
function negativeNearMatch(text, matchStart) {
  const before = text.slice(Math.max(0, matchStart - 38), matchStart).toLowerCase();
  return /(?:^|\b)(?:no|not|never|sin|without|doesn't|didn't|isn't)\s+(?:(?:\w+|el|la|un|una)\s+){0,3}$/.test(before);
}

/** Returns up to one conservative candidate per single commentary segment. */
export function detectCommentaryEvent(text) {
  const original = cleanText(text);
  if (!original) return null;
  for (const rule of RULES) {
    if (rule.reject && rule.reject.test(original)) continue;
    const match = rule.pattern.exec(original);
    if (!match || negativeNearMatch(original, match.index)) continue;
    return {
      type: rule.id, label: rule.label, family: rule.family,
      evidence: 'commentary_only', status: 'pending_video_review',
      // This is a lexical cue score, NOT a calibrated probability of an event.
      confidence: 'indicative',
      excerpt: original,
    };
  }
  return null;
}

function safeISOString(value) {
  const date = value == null ? new Date() : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error('Fecha de captura invalida');
  return date.toISOString();
}

export class AutomaticEventing {
  constructor(options = {}) {
    this.sourceId = String(options.sourceId || 'unlinked-source').slice(0, 160);
    this.dedupSeconds = Number.isFinite(options.dedupSeconds) ? Math.max(0, options.dedupSeconds) : 18;
    this.events = [];
  }
  restore(input) {
    if (!Array.isArray(input)) throw new TypeError('Se requiere una lista de candidatos');
    this.events = input.slice(0, 500).filter(item => item && typeof item === 'object' && typeof item.type === 'string');
  }
  addSegment({ text, capturedAt, videoSeconds = null, source = 'speech-recognition', captionSeconds = null } = {}) {
    const detected = detectCommentaryEvent(text);
    if (!detected) return null;
    const timestamp = safeISOString(capturedAt);
    const time = asSeconds(videoSeconds);
    const captionTime = asSeconds(captionSeconds);
    const eventTime = captionTime ?? time;
    const previous = [...this.events].reverse().find(e => e.type === detected.type && e.sourceId === this.sourceId);
    if (previous) {
      const priorPosition = previous.captionSeconds ?? previous.videoSeconds;
      const delta = eventTime !== null && priorPosition != null
        ? eventTime - priorPosition
        : (Date.parse(timestamp) - Date.parse(previous.capturedAt)) / 1000;
      if (Number.isFinite(delta) && delta >= 0 && delta < this.dedupSeconds) return null;
    }
    const candidate = {
      ...detected,
      id: `c_${timestamp.replace(/[^0-9]/g, '')}_${this.events.length + 1}`,
      sourceId: this.sourceId,
      source: String(source).slice(0, 80),
      capturedAt: timestamp,
      videoSeconds: time,
      captionSeconds: captionTime,
      matchMinute: null, // Never assume broadcast time equals match time.
      team: null, player: null, // Never attribute to a team/player from keyword spotting.
    };
    if (this.events.length >= 500) throw new RangeError('Limite de 500 candidatos por sesion');
    this.events.push(candidate);
    return candidate;
  }
  export() {
    return {
      schema: EVENTING_SCHEMA,
      sourceId: this.sourceId,
      generatedAt: new Date().toISOString(),
      notice: 'Detecciones a partir del comentario, SIN verificacion audiovisual ni minuto de partido confirmado.',
      events: this.events.map(e => ({ ...e })),
    };
  }
}

function parseCaptionTime(value) {
  const parts = String(value).trim().replace(',', '.').split(':');
  if (parts.length < 2 || parts.length > 3) return null;
  const numbers = parts.map(Number);
  if (numbers.some(n => !Number.isFinite(n) || n < 0)) return null;
  if (parts.length === 2) return numbers[0] * 60 + numbers[1];
  return numbers[0] * 3600 + numbers[1] * 60 + numbers[2];
}

/** Parse plain WebVTT or SRT captions to allow offline testing with authorized captions. */
export function parseTimedCaptions(raw) {
  if (typeof raw !== 'string' || raw.length > 2_000_000) throw new RangeError('Subtitulos invalidos o demasiado grandes');
  const blocks = raw.replace(/\r/g, '').replace(/^\uFEFF/, '').split(/\n\s*\n/);
  const entries = [];
  for (const block of blocks) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean);
    const index = lines.findIndex(l => /-->/.test(l));
    if (index < 0) continue;
    const [start, endUntrimmed] = lines[index].split(/\s*-->\s*/);
    const end = (endUntrimmed || '').split(/\s+/)[0];
    const seconds = parseCaptionTime(start);
    const endSeconds = parseCaptionTime(end);
    if (seconds == null || endSeconds == null || endSeconds < seconds) continue;
    const text = lines.slice(index + 1)
      .join(' ')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
    if (cleanText(text)) entries.push({ text: cleanText(text), startSeconds: seconds, endSeconds });
    if (entries.length >= 10000) break;
  }
  return entries;
}