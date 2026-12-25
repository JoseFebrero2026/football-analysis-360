import {expanded,additions,chartsByRole,enrich} from './isl-scouting-metrics.js';
import {dataset} from './isl-scouting-data.js';

import {data as progression} from './isl-progression-data.js';
import {aggregate} from './isl-progression.js';
const season = new Map(progression.rows.map(p=>[p.pid,aggregate(p,p.apps).rates]));
const progressiveAxes={
 C:['progress90','progressPct'], M:['progress90','boxPass90'],
 A:['pa90','through90'], W:['boxPass90','carryBox90'],
 D:['boxPass90','receive90'], L:['carryThird90','boxPass90']
};
const progressionFields={
 progress90:[0,'Pases progresivos completados /90','Pases completados que acercan significativamente el balón a portería según StepOut.'],
 progressPct:[22,'Acierto progresivo %','Pases progresivos completados entre intentados. Sin intentos se muestra N/D.'],
 boxPass90:[9,'Pases completados al área /90','Envíos completados hacia el área rival. Pueden incluir centros.'],
 through90:[12,'Pases al espacio completados /90','Envíos completados al espacio a la espalda de la línea rival.'],
 carryBox90:[8,'Conducciones al área /90','Conducciones del jugador que entran en el área rival.'],
 receive90:[3,'Recepciones progresivas /90','Pases progresivos recibidos por el jugador.'],
 carryThird90:[5,'Conducciones al último tercio /90','Conducciones del jugador que entran en el último tercio.']
};
function progressionValues(q,role){
 const values=season.get(q.pid);
 return Object.fromEntries((progressiveAxes[role]||[]).filter(k=>progressionFields[k]).map(k=>[k,values?.[progressionFields[k][0]]??null]));
}

export const profiles={
 K:['Porteros','¿Cuánto evita en relación con los remates que recibe?',['shf90','ga90'],['ga','inGa'],['highN','high']],
 L:['Laterales','¿Recupera y transforma sus centros en remates?',['tk90','rec90'],['cr90','ch90'],['vol','passP'],['tatt','tsucc']],
 C:['Centrales','¿Domina el área y da continuidad al primer pase?',['daN','daP'],['tatt','tsucc'],['vol','passP'],['tk90','rec90']],
 M:['Mediocentros','¿Sostiene la circulación y gana disputas?',['vol','passP'],['tatt','tsucc'],['duN','duP'],['tk90','rec90']],
 A:['Mediapuntas','¿Genera remates y encuentra compañeros dentro del área?',['xg90','g90'],['xa90','a90'],['pai90','pa90'],['kp90','pa90']],
 W:['Extremos','¿Desborda y convierte la ventaja en ocasiones?',['xg90','g90'],['xa90','a90'],['datt','dri'],['cr90','ch90']],
 D:['Delanteros','¿Llega a buenas posiciones y resuelve partidos?',['xg90','g90'],['tar90','dec90'],['gw','eq'],['goals','first']]
};
// Etiqueta, definición y sentido. "context" indica que el volumen por sí solo no expresa calidad.
export const metrics={
 g90:['Goles /90','Goles propios del jugador sin penaltis ni autogoles. Incluye otras acciones a balón parado.'],
 xg90:['xG /90','Suma del xG de los remates tras retirar todos los penaltis, también los fallados. Se divide por minutos y se multiplica por 90.'],
 dif:['Goles − xG /90','Diferencia entre goles y xG por 90, con idénticos remates. Puede fluctuar en muestras pequeñas.'],
 goals:['Goles','Tantos sin penalti, excluidas las propias puertas.'],
 gplay:['Goles en juego abierto','Solo juego regular, contraataques y acciones individuales. Excluye todas las acciones a balón parado.'],
 xplay:['xG en juego abierto','xG acumulado de esos mismos tipos de jugada.'],
 tar90:['A puerta /90','Remates a puerta sin penalti, incluidos los salvados en la línea.'],
 dec90:['Decisivos /90','Suma de tantos de victoria y empate por 90. Se usa el resultado real para identificar el gol y se excluye si fue penalti o autogol.'],
 gw:['Victoria','Gol del ganador cuyo ordinal supera en uno los goles finales del rival. En un 3–1, el segundo. No mide puntos causados por el jugador.'],
 eq:['Empate','Último gol que establece un empate definitivo. Un empate provisional no cuenta.'],
 first:['A un toque · mínimo','Cabeceos y finalizaciones directas identificadas. Recuento mínimo, sin extrapolar el resto. Sin evidencia se muestra N/D.','context'],
 a90:['Asistencias /90','Últimos pases acreditados que acabaron en gol.'],
 xa90:['xA /90','Suma del valor esperado de las asistencias de FotMob por 90. No se estima a partir de las asistencias reales.'],
 kp90:['Pase clave sin gol /90','Ocasiones creadas menos asistencias. El compañero remata y no marca.'],
 pa90:['Al área completados /90','Pases que StepOut clasifica como completados al área, divididos por los minutos ISL y multiplicados por 90. Pueden incluir centros.'],
 pai90:['Al área intentados /90','Pases intentados al área en StepOut. No exige un remate posterior.','context'],
 pap:['Acierto al área %','Pases al área completados entre intentados, ambos de StepOut, por 100.'],
 cc90:['Ocasiones /90','Ocasiones creadas registradas por la ISL, incluidas las asistencias.'],
 cr90:['Centros al área /90','Centros ISL con destino en el área (16,5 × 40,32 m) y reloj utilizable. Se excluyen los córneres y el añadido sin segundo preciso.'],
 ch90:['Centros con remate /90','El evento siguiente al centro debe ser un remate del mismo equipo en un máximo de 10 s. Es una asociación secuencial.'],
 crP:['Centro → remate %','Centros al área seguidos de remate entre todos los centros al área evaluables, por 100.'],
 datt:['Regates intentados /90','Intentos de regate de FotMob por 90.','context'],
 dri:['Regates logrados /90','Regates completados de FotMob por 90.'],
 drP:['Regate %','Regates logrados entre intentados, por 100.'],
 vol:['Pases /90','Pases totales intentados de la ISL por 90.'],
 passP:['Pase preciso %','Pases acertados entre ejecutados, por 100. Leer junto al volumen y al riesgo del pase.'],
 rec90:['Recuperaciones /90','Recuperaciones registradas por FotMob. Pueden producirse sin una entrada previa.'],
 tk90:['Entradas /90','Entradas de FotMob por 90. Para medir eficacia se utilizan los dos recuentos de StepOut.'],
 tatt:['Entradas StepOut','Intentos de entrada de StepOut. Es el denominador del porcentaje de robo.','context'],
 tsucc:['Robo por entrada %','Entradas en las que el defensor quita el balón al rival entre intentos de entrada, por 100. Ambos datos de StepOut.'],
 duN:['Duelos disputados','Duelos ganados más perdidos en FotMob.','context'],
 duP:['Duelos ganados %','Duelos ganados entre disputados, por 100.'],
 du90:['Duelos ganados /90','Duelos ganados por 90. Aporta volumen al porcentaje.'],
 daN:['Duelos aéreos','Disputas aéreas registradas por FotMob.','context'],
 daP:['Éxito aéreo %','Duelos aéreos ganados entre duelos aéreos disputados, por 100.'],
 da90:['Aéreos ganados /90','Duelos aéreos ganados por 90.'],
 int90:['Intercepciones /90','Intercepciones de pase registradas por la ISL por 90.'],
 shf90:['Tiros recibidos /90','Todos los remates rivales sin penalti ni propia puerta, incluso desviados o bloqueados.','context'],
 ga90:['Encajados /90','Goles recibidos por remate, sin penalti ni propia puerta, por 90.','low'],
 ga:['Encajados','Total recibido por remate sin penalti ni propia puerta.','low'],
 inGa:['Dentro del área','Goles encajados en remates desde el área.','context'],
 insideP:['Dentro del área %','Goles encajados desde el área entre todos los encajados válidos, por 100. Describe la exposición.','context'],
 ngcper:['Goles por 100 tiros','Goles encajados entre todos los tiros recibidos, por 100. Cuanto menor, mejor. Depende de la defensa.','low'],
 ps:['Paradas %','Paradas entre paradas más goles válidos, por 100. Excluye penaltis y autogoles.'],
 del90:['Goles evitados /90','xG a puerta (xGOT) recibido menos goles encajados, por 90. El xGOT incorpora la colocación del tiro. Positivo indica goles evitados respecto al modelo.'],
 highN:['Alta ocasión a puerta','Tiros a puerta afrontados con xG previo al remate ≥ 0,30. Umbral de trabajo de FA360.','context'],
 high:['Paradas de alto xG','Paradas del portero ante esos tiros. Se excluyen bloqueos, despejes de defensores y penaltis.','context'],
 eff:['Paradas de alto xG %','Paradas de alto xG entre ocasiones de alto xG a puerta, por 100. Una muestra escasa impide conclusiones firmes.','context']
};
export const extra={K:['ga','inGa','insideP','highN','high','eff','shf90','ga90'],L:['tatt','tsucc','crP'],C:['daN','tatt','tsucc'],M:['duN','tatt','tsucc'],W:['datt','drP','cr90','crP'],A:['pai90','pap'],D:['gw','eq','first','goals','dif','gplay','xplay']};
Object.assign(metrics,expanded);
for(const [key,[,title,description]] of Object.entries(progressionFields))metrics[key]=[title,description,'context','StepOut'];
for(const [role,pair] of Object.entries(progressiveAxes)){
 profiles[role].splice(2,0,pair);
 extra[role].unshift(...pair.filter(k=>progressionFields[k]));
}
for(const r of Object.keys(profiles)){
 profiles[r].push(...chartsByRole[r]);
 extra[r].push(...additions[r]);
}
export function rank(role,accuracy=false){
 const weights={...dataset.weights[role]};
 if(accuracy&&weights.tk90){weights.tk90-=10;weights.tsucc=10}
 const rows=dataset.rows[role].map(q=>({...q,...enrich(q),...progressionValues(q,role),ngcper:q.gcper,parts:{},score:q.mins>=180?50:null,power:0}));
 const eligible=rows.filter(q=>q.score!==null);
 for(const [key,weight] of Object.entries(weights)){
  const sample=eligible.map(q=>q[key]).filter(Number.isFinite);
  for(const q of eligible){
   const x=q[key];
   if(!Number.isFinite(x))continue;
   const below=sample.filter(y=>metrics[key][2]==='low'?y>x:y<x).length;
   const tied=sample.filter(y=>y===x).length;
   const pct=sample.length===1?50:100*(below+(tied-1)/2)/(sample.length-1);
   const delta=(pct-50)*weight/100*q.mins/(q.mins+270);
   q.parts[key]={pct,delta};q.score+=delta;q.power+=weight;
  }
 }
 eligible.sort((a,b)=>b.score-a.score||b.mins-a.mins||a.disp.localeCompare(b.disp,'es'));
 eligible.forEach((q,i)=>q.rank=i+1);
 return {weights,eligible,rows:[...eligible,...rows.filter(q=>q.score===null)],market:eligible.filter(q=>q.club!=='FCG').slice(0,3)};
}
