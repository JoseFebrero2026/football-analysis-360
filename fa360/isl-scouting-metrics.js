import {totals,matchIndex,highlights} from './isl-scouting-evidence.js';

// Etiqueta, criterio, sentido, procedencia. Todos los indicadores de este bloque tienen peso cero.
export const expanded={
 target90:['Tiros a puerta recibidos /90','SoTA adaptado. Suma de paradas y goles recibidos por remate, sin penaltis ni autogoles.','context','FotMob'],
 save90:['Paradas /90','Intervenciones ante remates a puerta sin penalti. No incluye bloqueos de jugadores de campo.','context','FotMob'],
 cleanPct:['Sin encajar ajustado %','Adaptación de CS%. Titularidades sin un gol de remate válido entre titularidades. Se excluyen penaltis y propias puertas, por lo que puede diferir de la portería a cero oficial.','high','ISL + FotMob'],
 quality:['xGOT por tiro a puerta','xG a puerta afrontado entre remates a puerta válidos. Expresa la dificultad tras el golpeo. El modelo es el de FotMob.','context','FotMob'],
 sweep90:['Acciones de líbero /90','Intervenciones clasificadas como portero líbero. La fuente no garantiza que todas ocurran fuera del área.','context','FotMob'],
 highs90:['Balones altos atrapados /90','Balones altos que atrapa el guardameta. Para medir el acierto faltan los centros defendibles.','context','FotMob'],
 punch90:['Despejes de puños /90','Intervenciones de puños, contabilizadas aparte de los balones atrapados.','context','FotMob'],
 gkPass:['Pase del portero %','Pases acertados entre intentos de pase del portero.','high','FotMob'],
 long90:['Envíos largos /90','Intentos largos según FotMob, sin imponer un umbral de distancia de otro proveedor. Se exige registro de todos los partidos jugados.','context','FotMob'],
 longPct:['Envío largo preciso %','Envíos largos completados entre intentados con ambos recuentos disponibles en todos los partidos.','high','FotMob'],
 third90:['Pases al último tercio /90','Pases al último tercio registrados por el proveedor. Se exige registro en todas las apariciones. No equivale a pases progresivos.','context','FotMob'],
 touch90:['Toques /90','Contactos con el balón en todas las zonas del campo.','context','FotMob'],
 area90:['Toques en área rival /90','Toques del jugador en el área rival. No son pases al área ni posesiones únicas.','context','FotMob'],
 lost90:['Desposesiones /90','Veces en que un contrario le quita el balón. No incluye necesariamente todas las pérdidas.','low','FotMob'],
 clear90:['Despejes /90','Despejes defensivos por 90 minutos. Depende de la exposición del equipo.','context','FotMob'],
 block90:['Remates bloqueados /90','Bloqueos defensivos de remates registrados por el proveedor.','context','FotMob'],
 foul90:['Faltas cometidas /90','Infracciones del jugador. Leer junto a sus acciones defensivas.','low','ISL'],
 drawn90:['Faltas recibidas /90','Infracciones recibidas por el jugador según las actas de liga.','context','ISL'],
 shots90:['Tiros /90','Sh/90. Todos los remates sin penalti, incluidos los bloqueados.','context','FotMob'],
 sotPct:['A puerta %','SoT%. Remates a puerta entre tiros sin penalti. Incluye los salvados sobre la línea por un defensa.','high','FotMob'],
 conversion:['Goles por tiro','G/Sh. Goles sin penalti entre remates sin penalti, expresado como razón.','high','FotMob'],
 finishing:['Goles por tiro a puerta','G/SoT. Goles sin penalti entre remates a puerta sin penalti.','high','FotMob'],
 xShot:['xG por tiro','xG acumulado sin penalti entre tiros sin penalti. Mide la calidad media de las ocasiones.','context','FotMob']
};
const build=['long90','longPct','third90','touch90'];
const defending=['clear90','block90','foul90'];
const attack=['area90','shots90','sotPct','conversion','finishing','xShot','drawn90'];
export const additions={
 K:['target90','save90','quality','cleanPct','highs90','punch90','sweep90','gkPass','long90','longPct'],
 L:[...build,...defending,'area90','lost90','drawn90'],
 C:[...defending,...build,'drawn90'],
 M:[...build,'lost90','drawn90','foul90','area90','block90'],
 A:[...attack,'third90','touch90','lost90'],
 W:[...attack,'touch90','lost90','third90'],
 D:[...attack,'touch90','lost90']
};
export const chartsByRole={
 K:[['target90','save90'],['long90','longPct'],['highs90','punch90'],['sweep90','gkPass']],
 L:[['touch90','third90'],['long90','longPct'],['area90','ch90']],
 C:[['clear90','block90'],['long90','longPct'],['touch90','third90']],
 M:[['touch90','third90'],['long90','longPct'],['touch90','lost90']],
 A:[['touch90','area90'],['area90','kp90'],['shots90','xShot']],
 W:[['datt','drawn90'],['area90','shots90'],['shots90','sotPct']],
 D:[['area90','shots90'],['shots90','sotPct'],['xShot','conversion']]
};
export const gaps={
 K:'No se calcula el porcentaje de centros detenidos ni la distancia media de salida. Faltan los centros defendibles y las coordenadas de cada intervención.',
 C:'El pase progresivo sigue el criterio de StepOut. No se deduce que haya superado una línea rival.',
 L:'StepOut permite contar conducciones progresivas. Faltan la distancia exacta y los desmarques de ruptura. Los centros con remate sí tienen eventos identificados.',
 M:'No podemos determinar los pases que rompen líneas ni las recepciones bajo presión con los registros actuales.',
 A:'No se atribuye la segunda acción previa a un tiro sin una cadena de eventos completa. Se conservan los pases clave y los pases al área.',
 W:'No se puede medir la distancia de conducción progresiva. Los regates superados y los toques en el área se observan por separado.',
 D:'Los goles a un toque son mínimos documentados. Para medir su eficacia faltaría identificar también los remates a un toque fallados.'
};
const ratio=(n,d,m=1)=>Number.isFinite(n)&&Number.isFinite(d)&&d>0?n*m/d:null;
export function enrich(q){
 const t=totals[q.pid];if(!t)return {};
 const rate=n=>ratio(n,q.mins,90);
 return {target90:rate(q.onGoal),save90:rate(q.saves),quality:ratio(q.xgot,q.onGoal),
  cleanPct:ratio(t.clean,q.gp,100),sweep90:rate(t.sweep),highs90:rate(t.claim),punch90:rate(t.punch),
  gkPass:ratio(t.pc,t.pa,100),long90:rate(t.la),longPct:ratio(t.lb,t.la,100),third90:rate(t.third),
  touch90:rate(t.touch),area90:rate(t.area),lost90:rate(t.lost),clear90:rate(t.clr),block90:rate(t.blk),
  foul90:rate(t.fl),drawn90:rate(t.wonF),shots90:rate(t.sh),sotPct:ratio(t.sot,t.sh,100),
  conversion:ratio(t.g,t.sh),finishing:ratio(t.g,t.sot),xShot:ratio(t.x,t.sh)};
}
const matchesById=new Map(matchIndex.map(m=>[m[0],m]));
export function videoFor(q){
 return highlights.filter(([,shooter,keeper])=>shooter===q.pid||keeper===q.pid).map(([id,shooter,keeper,minute,start,end,xg,outcome,contact,key])=>{
  const [,date,home,away,h,a,video,url]=matchesById.get(id);
  const vs=totals[q.pid].clubId===home?away:home;
  const title=outcome==='P'?(keeper===q.pid?'Parada de alto xG':'Remate detenido'):(keeper===q.pid?'Gol encajado':({V:'Gol de victoria',E:'Gol de empate',G:'Gol'})[outcome]);
  return {id,date,vs,opponent:keeper===q.pid?shooter:keeper,h,a,video,minute,start,end,xg,title,contact,key,url,outcome};
 }).reverse();
}
// Identificadores de partido distintos entre fuentes. La fecha y las dos localías son obligatorias.
export function reconcile(results){
 const toKey=(d,h,a)=>[d,h,a].join('/');
 const index=new Map(matchIndex.map(([,d,h,a,x,y])=>[toKey(d,h,a),[x,y]]));
 const extra=[],changed=[];
 for(const m of results.matches){
  const k=toKey(m.date,m.home_id,m.away_id),score=index.get(k);
  if(!score)extra.push(m);
  else if(score[0]!==m.home_goals||score[1]!==m.away_goals)changed.push(m);
  index.delete(k);
 }
 return {extra,changed,missing:[...index.keys()]};
}
