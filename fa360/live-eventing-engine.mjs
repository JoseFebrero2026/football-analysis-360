/* FOOTBALL ANALYSIS 360: normalize externally supplied match timelines. */
export const LIVE_EVENTS_VERSION = '1.0.0';
export const EVENT_TYPE_ES = Object.freeze({
  goal:'Gol',own_goal:'Gol en propia puerta',penalty_scored:'Penalti marcado',
  shot_on_target:'Disparo a puerta',shot_off_target:'Disparo fuera',
  shot_blocked:'Disparo bloqueado',shot_saved:'Disparo detenido',shot_woodwork:'Remate al poste',
  yellow_card:'Tarjeta amarilla',red_card:'Tarjeta roja',yellow_red_card:'Segunda amarilla',
  foul:'Falta',offside:'Fuera de juego',corner_kick:'Córner',substitution:'Sustitución',
  penalty_awarded:'Penalti señalado',penalty_missed:'Penalti fallado',penalty_saved:'Penalti detenido',
  var:'Revisión VAR',period_start:'Inicio de periodo',period_end:'Fin de periodo',added_time:'Tiempo añadido'
});
const MATCH=/^match_[a-z0-9]{12}$/;
const TEXT_LIMIT=140;
function text(v){return typeof v==='string'?v.slice(0,TEXT_LIMIT):''}
function entity(e){return e && typeof e==='object' ? {id:text(e.id)||null,name:text(e.name)||null} : null}
export function isValidMatchId(id){return typeof id==='string' && MATCH.test(id)}
export function normalizeLiveTimeline({data,meta}, expectedMatchId){
  if(!isValidMatchId(expectedMatchId)) throw Error('Identificador de partido no valido');
  if(!data || data.match_id!==expectedMatchId || !Array.isArray(data.events)) throw Error('Cronologia de otro partido o formato inesperado');
  const coverage=data.coverage==='full'?'full':'none';
  const events=[];
  const unique=new Set();
  for(const entry of data.events){
    if(!entry || !Number.isSafeInteger(entry.sequence) || entry.sequence<=0 ||
       !Number.isSafeInteger(entry.minute) || entry.minute<0 || entry.minute>150 ||
       !Number.isSafeInteger(entry.extra_time)||entry.extra_time<0||entry.extra_time>60 ||
       !Object.hasOwn(EVENT_TYPE_ES,entry.type)||typeof entry.period!=='string') continue;
    if(unique.has(entry.sequence)) throw Error('Secuencia de eventos duplicada');
    unique.add(entry.sequence);
    const period=entry.period;
    if(!['first_half','second_half','extra_time_first_half','extra_time_second_half','penalties'].includes(period)) continue;
    events.push({
      id:expectedMatchId+':'+entry.sequence,
      match_id:expectedMatchId,sequence:entry.sequence,
      minute:entry.minute,extra_time:entry.extra_time,period,
      type:entry.type,label:EVENT_TYPE_ES[entry.type],
      team:entity(entry.team),player:entity(entry.player),
      source:'Soccer Data',reviewStatus:'provider_event_unverified_on_video',
      tacticalPhase:null,videoTime:null
    });
    if(events.length>1500)throw Error('Cronologia demasiado grande');
  }
  events.sort((a,b)=>a.sequence-b.sequence);
  return {
    match_id:expectedMatchId,coverage,events,
    reason:text(meta?.reason)||null,
    updated_at:typeof meta?.last_updated==='string'?meta.last_updated:null,
    event_count:events.length
  };
}
export function minuteLabel(e){
  if(!e || !Number.isInteger(e.minute))return '?';
  return String(e.minute)+(e.extra_time?('+'+e.extra_time):'')+'\u2032';
}
export function exportEventCSV(events){
  const fields=['id','sequence','minute','extra_time','period','type','team_id','team','player_id','player','source','reviewStatus','tacticalPhase','videoTime'];
  function cell(v){let raw=String(v??'');if(/^[=+@\-\t\r]/.test(raw))raw="'"+raw;return '"'+raw.replace(/"/g,'""')+'"'}
  return '\uFEFF'+[fields.join(','),...events.map(e=>fields.map(k=>cell(k==='team_id'?e.team?.id:k==='team'?e.team?.name:k==='player_id'?e.player?.id:k==='player'?e.player?.name:e[k])).join(','))].join('\r\n');
}