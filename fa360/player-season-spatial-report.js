// Informe privado de la misma selección espacial de temporada que se muestra en el visor.
import {summarizeClubSpatial} from "./player-season-spatial-engine.js";
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const condition=v=>({all:"Todos los encuentros",home:"Local",away:"Visitante"}[v]||null);
const val=v=>finite(v)||typeof v==="string"&&v.trim()?v:null;
const row=(...values)=>values.map(val);
const table=(title,headers,rows)=>({title,headers,rows});
export function buildClubSpatialReport(sample,{playerId,venue="all",generatedAt=new Date().toISOString()}={}){
 if(typeof playerId!=="string"||!/^p_[A-Za-z0-9]{1,120}$/.test(playerId)||!condition(venue)||!date(generatedAt)||!date(sample?.consultedAt)||generatedAt<sample.consultedAt||sample.source!=="PitchAPI · Supabase")throw Error("Identidad, fuente o consulta de informe no válida.");
 const s=summarizeClubSpatial(sample,venue),p=s.players.find(x=>x.id===playerId);
 if(!p||!p.name||!s.club)throw Error("El jugador no figura en esta selección.");
 const c=s.coverage,byMatch=new Map(p.matchRows.map(r=>[r.matchId,r]));
 const located=p.shots===null?null:p.shots.filter(x=>Array.isArray(x.loc)&&x.loc.length===2&&x.loc.every(finite)).length;
 const xg=p.shots&&p.shots.length>0&&p.shots.every(x=>finite(x.xg))?p.shots.reduce((a,b)=>a+b.xg,0):null;
 const model={schema:"fa360.individual-report-v1",kind:"pitch-season-spatial",visual:true,generatedAt,consultedAt:sample.consultedAt,identity:{name:p.name,id:p.id,club:s.club,season:s.season,position:null,source:"PitchAPI · Supabase"},
 scope:"ISL · "+s.season+" · "+condition(venue)+" · "+c.read+" de "+c.stored+" partidos finalizados almacenados leídos · "+p.observedMatches+" con evidencia individual. Muestra observada, no temporada oficial completa."+(c.failed||c.unread?" Cobertura parcial.":""),
 kpis:[row("Partidos con evidencia",p.observedMatches),row("Minutos conocidos",p.knownMinutes||null),row("Partidos con calor",p.heatMatches),row("Acciones de calor",p.heat?.total),row("Remates observados",p.shots?.length),row("Remates con coordenadas",located)],
 temporal:[],tables:[
 table("Cobertura de la muestra",["Indicador","Valor observado"],[row("Partidos finalizados almacenados",c.stored),row("Lecturas correctas",c.read),row("Errores de lectura",c.failed),row("Partidos sin leer",c.unread),row("Partidos con conflicto individual",p.conflicts),row("Partidos individuales sin minutos",p.minutesUnknown)]),
 table("Cobertura y exposición por indicador",["Indicador","Partidos con dato","Minutos conocidos","Partidos sin minutos","Total observado","Por 90 min."],[row("Calor de acciones",p.heatMatches,p.heatMinutes||null,p.heatMinutesUnknown,p.heat?.total,p.heatPer90),row("Remates observados",p.shotMatches,p.shotMinutes||null,p.shotMinutesUnknown,p.shots?.length,p.shotsPer90)]),
 table("Detalle de finalización",["Indicador","Valor observado"],[row("Remates con coordenadas",located),row("xG de remates observados (solo si todos tienen xG)",xg),row("Autogoles registrados por separado",p.ownGoals)]),
 table("Trazabilidad por partido del club",["Fecha","Rival","Condición","ID partido","Estado del registro individual","Minutos","Calor","Remates"],s.fixtures.map(f=>{const r=byMatch.get(f.matchId);return row(f.date,f.opponent,condition(f.venue),f.matchId,f.state!=="read"?(f.state==="failed"?"Error de lectura":"Sin leer"):r?.conflict||(!r?"Sin evidencia individual":"Observado"),r?.minutes,r?.heatActions,r?.shots)}))],
 limits:["Selección de un club, temporada e identidad PitchAPI. No se combinan proveedores ni se acredita la trayectoria completa.","La cuadrícula de calor representa acciones registradas, no GPS ni ocupación sin balón. Los remates se muestran solo si sus coordenadas están reconocidas.","Los partidos no leídos, ausencias y conflictos no se consideran ceros. Una lista observada sin remates atribuidos no acredita por sí sola el cero oficial.","Las tasas /90 describen exclusivamente la exposición de cada indicador; N/D si faltan minutos.","Los registros no acreditan el calendario oficial completo, la exactitud estadística del proveedor ni el rol táctico.","Sin vídeo vinculado verificado. Las notas nuevas son opcionales; no se incorporan notas privadas automáticamente."],
 sources:[{label:"PitchAPI · bloques almacenados en Supabase",url:null,detail:"Lectura autenticada; IDs de los encuentros en la tabla de trazabilidad. Sin credenciales ni datos de otros jugadores."},{label:"Contrato de datos espaciales PitchAPI",url:"https://pitchapi.dev/docs/matches",detail:"Cuadrícula 16 × 12 y orientación acting_ltr."},{label:"Contrato de remates PitchAPI",url:"https://pitchapi.dev/docs/shots",detail:"Coordenadas y eventos de remate."}]};
 return {model,player:p,coverage:c};
}
