// FA360 · Informe comparativo de dos candidatos, con ámbitos explícitamente separados.
import {METRICS} from "./player-season-engine.js";
import {compareRole} from "./player-role-profiles.js";
import {MIN_MINUTES,POLICY_VERSION} from "./player-comparison-policy.js";
import {compareSpatialPair} from "./player-spatial-comparison-engine.js";
import {summarizeClubSpatial} from "./player-season-spatial-engine.js";
const text=v=>typeof v==="string"&&v.trim().length>0;
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const date=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
const id=v=>typeof v==="string"&&/^p_[A-Za-z0-9]{1,120}$/.test(v);
const val=v=>finite(v)||text(v)?v:null;
const row=(...values)=>values.map(val);
const table=(title,headers,rows)=>({title,headers,rows});
const label=k=>METRICS.find(m=>m.key===k)?.label||k;
const condition=v=>({all:"Todos los encuentros",home:"Local",away:"Visitante"}[v]||null);
const definition=(p,k)=>{const a=p.metricDefinitions?.[k];return Array.isArray(a)&&a.length===1&&text(a[0])?a[0]:null};
function validateSelection(players,clubIds,generatedAt){
 if(!Array.isArray(players)||players.length!==2||!Array.isArray(clubIds)||clubIds.length!==2||!date(generatedAt))throw Error("El informe comparativo requiere exactamente dos candidatos.");
 if(players[0].id===players[1].id)throw Error("Los candidatos deben tener IDs distintos.");
 for(let i=0;i<2;i++){
  const p=players[i];
  if(!id(p?.id)||!text(p.name)||p.source!=="PitchAPI"||p.competition!=="IND_1_super-league"||!["2025/2026","2026/2027"].includes(p.season)||p.scope!=="stored-match-sample"||!date(p.asOf)||p.asOf>generatedAt||!text(p.minutesDefinition)||!Array.isArray(p.teams)||!p.teams.length||!p.teams.every(t=>text(t.id)&&text(t.name))||!p.teams.some(t=>t.id===clubIds[i])||!finite(p.minutes)||p.minutes<=0||!Number.isSafeInteger(p.appearances)||p.appearances<1)throw Error("Identidad, exposición o club no acreditados en la muestra de temporada.");
 }
 if(players[0].season!==players[1].season||players[0].asOf!==players[1].asOf||players[0].minutesDefinition!==players[1].minutesDefinition)throw Error("Las estadísticas no pertenecen a la misma sesión, temporada y convención de minutos.");
}
export function buildComparisonReport(players,{clubIds,roleId="general",pair=null,venue="all",mode="share",common=false,generatedAt=new Date().toISOString()}={}){
 validateSelection(players,clubIds,generatedAt);
 if(!condition(venue)||!["share","per90"].includes(mode)||typeof common!=="boolean"||common&&clubIds[0]!==clubIds[1])throw Error("Filtro espacial no válido.");
 const [a,b]=players,{profile,base,advanced}=compareRole(players,roleId);
 const selectedClubs=players.map((p,i)=>p.teams.find(t=>t.id===clubIds[i]).name);
 const names=["A · "+a.name,"B · "+b.name],metrics=[...base.rows,...advanced.rows];
 const metricTable=(title,m)=>table(title,["Indicador","A /90","B /90","Filas A","Filas B","Comparabilidad","Definiciones originales A / B"],m.rows.map(r=>row(label(r.key),r.cells[0].value,r.cells[1].value,(r.cells[0].reported??"N/D")+" / "+(r.cells[0].records??"N/D"),(r.cells[1].reported??"N/D")+" / "+(r.cells[1].records??"N/D"),r.comparable?"Comparable · descriptivo":r.reason,(definition(a,r.key)||"N/D o mezclada")+" / "+(definition(b,r.key)||"N/D o mezclada"))));
 const tables=[table("Identidades y exposición · estadísticas de temporada",["Candidato","ID original","Clubes de la muestra estadística","Club del estudio espacial","Registros","Minutos"],players.map((p,i)=>row(names[i],p.id,p.teams.map(t=>t.name).join(" / "),selectedClubs[i],p.appearances,p.minutes))),
 table("Perfil buscado",["Criterio","Descripción"],[row("Demarcación y función buscadas",profile.position+" · "+profile.label),row("Pauta de lectura",profile.reading),row("Evidencias no integradas",profile.missing.length?profile.missing.join(" · "):"Sin requisitos complementarios en este perfil general; no certifica cobertura."),row("Visualizaciones prioritarias",profile.visuals.join(" · ")),row("Rol real de los candidatos","No acreditado por seleccionar el perfil.")])];
 if(base.requested)tables.push(metricTable("Indicadores de base · muestra de temporada",base));
 if(advanced.requested)tables.push(metricTable("Indicadores avanzados · muestra de temporada",advanced));
 const model={schema:"fa360.individual-report-v1",kind:"pitch-comparison",visual:false,generatedAt,consultedAt:a.asOf,
 identity:{name:a.name+" / "+b.name,id:a.id+" / "+b.id,club:selectedClubs.join(" / "),season:a.season,position:profile.position+" · "+profile.label+" (búsqueda)",source:"PitchAPI · Supabase"},
 scope:"ISL · "+a.season+" · perfil buscado: "+profile.position+" / "+profile.label+". Estadísticas acumuladas de todos los clubes observados de cada jugador; mapas limitados al club seleccionado. No es un calendario oficial completo.",
 kpis:[row("A · minutos",a.minutes),row("B · minutos",b.minutes),row("A · registros",a.appearances),row("B · registros",b.appearances),row("Base común",base.common+" / "+base.requested),row("Avanzada común",advanced.common+" / "+advanced.requested)],
 comparisonBars:{names,rows:metrics.filter(r=>r.comparable).map(r=>({label:label(r.key)+" /90",values:r.cells.map(c=>c.value)}))},
 tables,temporal:[],limits:["El perfil es un criterio de búsqueda, no un rol verificado. No se asigna puntuación global, ranking ni recomendación automática.","La cobertura de datos no mide rendimiento. Los indicadores no equivalentes no se representan en barras. Sus valores descriptivos y definiciones se conservan en tablas.","Las estadísticas incluyen los clubes observados de cada futbolista; la muestra espacial puede ser más estrecha y corresponde a una lectura posterior separada.","El calendario almacenado y sus minutos no certifican cobertura oficial completa. Las diferencias de rival, contexto y función limitan la interpretación.","Sin vídeo acreditado ni notas privadas incorporadas automáticamente. Valoración opcional del analista."],
 sources:[{label:"PitchAPI · almacén privado Supabase",url:null,detail:"Consulta estadística "+a.asOf+" · política de comparación FA360 "+POLICY_VERSION+". No se exportan credenciales ni bloques brutos."}]};
 if(!base.sampleAdequate)model.limits.push("Algún futbolista tiene menos de "+MIN_MINUTES+" minutos observados. Umbral provisional de prudencia, no una calificación.");
 let spatial=null;
 if(pair!==null){
  if(pair?.source!=="PitchAPI · Supabase"||pair.season!==a.season||pair.a?.season!==a.season||pair.b?.season!==a.season||pair.a?.source!==pair.source||pair.b?.source!==pair.source||pair.a?.clubId!==clubIds[0]||pair.b?.clubId!==clubIds[1]||![pair.a.consultedAt,pair.b.consultedAt].every(d=>date(d)&&d<=generatedAt&&d>=a.asOf))throw Error("La muestra espacial no corresponde a los clubes, temporada o consulta seleccionados.");
  const sa=summarizeClubSpatial(pair.a,venue),sb=summarizeClubSpatial(pair.b,venue);
  tables.push(table("Lectura espacial · "+condition(venue),["Candidato","Club del mapa","Fecha de consulta","Partidos almacenados","Leídos","Errores","Sin leer"],[row("A",sa.club,pair.a.consultedAt,sa.coverage.stored,sa.coverage.read,sa.coverage.failed,sa.coverage.unread),row("B",sb.club,pair.b.consultedAt,sb.coverage.stored,sb.coverage.read,sb.coverage.failed,sb.coverage.unread)]));
  if(sa.players.some(p=>p.id===a.id)&&sb.players.some(p=>p.id===b.id)){
   spatial=compareSpatialPair(pair,{playerA:a.id,playerB:b.id,venue,mode,common});
   model.visual=true;
   model.spatialScope=condition(venue)+" · "+(mode==="share"?"Distribución porcentual sobre acciones localizadas":"Acciones localizadas por 90 minutos")+" · "+(common?"Encuentros comunes por indicador":"Muestras observadas de cada club");
   for(const m of spatial.metrics){
    const title=m.key==="heat"?"Actividad registrada":"Remates localizados";
    tables.push(table("Cobertura espacial · "+title,["Candidato","Partidos con dato","Minutos conocidos","Sin minutos","Acciones observadas","Localizadas","Comparabilidad"],m.players.map((p,i)=>row(names[i],p.records,p.minutes,p.unknown,p.total,p.located,m.comparable?"Misma escala":p.reason||"El otro candidato no permite la normalización"))));
    if(m.commonMatches!==null)model.limits.push(title+": "+m.commonMatches+" encuentros comunes con datos en ambos candidatos.");
   }
   model.limits.push("Mapas: "+model.spatialScope+". Actividad registrada no significa GPS ni ocupación sin balón. Los porcentajes usan las acciones localizadas; las tasas requieren exposición y coordenadas completas según el indicador. La escala es común a ambos jugadores en cada gráfico.");
  }else model.limits.push("N/D espacial: uno o ambos IDs no tienen evidencia individual en los clubes y condición seleccionados. Se conservan las estadísticas de temporada y la auditoría de lectura.");
  model.sources.push({label:"PitchAPI · contratos de datos de partido y mapas",url:"https://pitchapi.dev/docs/matches",detail:"Lectura espacial A "+pair.a.consultedAt+" · B "+pair.b.consultedAt+"."},{label:"PitchAPI · remates",url:"https://pitchapi.dev/docs/shots",detail:"Cuadrícula 16 × 12 sobre campo 105 × 68 m."});
 }else model.limits.push("Estudio espacial no solicitado o no disponible. El informe conserva solo los indicadores estadísticos seleccionados; no dibuja mapas inferidos.");
 return {model,spatial};
}
