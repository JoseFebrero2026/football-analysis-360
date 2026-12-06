// FA360 · Modelo de informe individual imprimible v1.0.
import {summarize,SEASON} from "./player-spatial-engine.js";
import {observeMetric} from "./player-comparison-policy.js";
const text=v=>typeof v==="string"&&v.trim().length>0;
const val=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:text(v)?v:null;
const num=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null;
const row=(...values)=>values.map(val);
const table=(title,headers,rows)=>({title,headers,rows});
const safeLink=url=>{try{const u=new URL(url);return u.protocol==="https:"&&!u.username&&!u.password?u.href:null}catch{return null}};
const source=(label,url=null,detail=null)=>({label,url:safeLink(url),detail});
const HISTORY="2021/22",SB="StatsBomb Open Data / Hudl";
const BASE_SOURCE="https://github.com/hudl/open-data";
export const WINDOWS=Object.freeze(["1-15","16-30","31-45+","46-60","61-75","76-90+","extra"]);
function date(v){if(typeof v!=="string"||!Number.isFinite(Date.parse(v))||new Date(v).toISOString()!==v)throw Error("Fecha de informe no válida.");return v}
function identity(d){
 if(!d||!text(d.name)||!text(d.season))throw Error("Ficha sin identidad o temporada.");
 if(d.kind==="statsbomb"&&d.season===HISTORY&&/^\d+$/.test(d.id)&&text(d.club))return {name:d.name,id:d.id,club:d.club,season:d.season,position:val(d.position),source:SB};
 if(d.kind==="roster"&&/^fa360_[a-f0-9]{20}$/.test(d.rosterId)&&text(d.club))return {name:d.name,id:d.identity?.id||d.rosterId,club:d.club,season:d.season,position:val(d.position),source:d.identity?.source||"Instantánea de plantilla"};
 if(d.kind==="pitch"&&d.source==="PitchAPI"&&/^p_[A-Za-z0-9]+$/.test(d.id)&&text(d.team))return {name:d.name,id:d.id,club:d.team,season:d.season,position:null,source:"PitchAPI"};
 throw Error("Identidad o fuente de informe no válida.");
}
function historicalHistory(d){
 return table("Trayectoria en el archivo · 2021/22",["Club","Partidos con eventos","Pases","Goles","xG"],(d.history||[]).filter(s=>s.season===HISTORY).map(s=>row(s.team,s.matches,s.passes,s.goals,s.xg)));
}
export function buildDossierReport(d,{generatedAt=new Date().toISOString(),consultedAt=null}={}){
 const i=identity(d),base={schema:"fa360.individual-report-v1",identity:i,kind:d.kind,generatedAt:date(generatedAt),consultedAt:consultedAt===null?null:date(consultedAt),scope:"",kpis:[],tables:[],limits:[...(d.limits||[])],sources:[],temporal:[],visual:false};
 if(d.kind==="roster"){
  const f=d.fields||{},m=d.metrics||{};
  base.scope="Plantilla archivada · "+d.snapshotDate+" · "+d.metricScope;
  base.kpis=[row("Edad calculada",d.age),row("Altura (cm)",f.heightCm?.value),row("Minutos",m.minutes),row("Goles",m.goals),row("Asistencias",m.assists),row("Registros/partidos",m.appearances)];
  base.tables.push(table("Identidad deportiva",["Campo","Valor"],[row("País publicado",f.country?.value),row("Nacimiento",f.dateOfBirth?.value),row("Dorsal archivado",d.shirt),row("Edad de la instantánea",d.reportedAge),row("Posición publicada",f.publishedPosition?.value),row("Pie dominante",null),row("Contrato vigente",null)]));
  base.tables.push(table("Anuncios contractuales históricos",["Fecha","Club","Tipo","Alcance anunciado"],(d.contractEvents||[]).map(e=>row(e.announcedAt,e.club,e.kind,e.term))));
  if(d.rosterSource)base.sources.push(source("Plantilla archivada",d.rosterSource,d.snapshotDate));
  if(d.identity?.url)base.sources.push(source("Ficha oficial ISL",d.identity.url,d.identity.id));
  for(const [k,e] of Object.entries(f))base.sources.push(source("Evidencia · "+k,e.url,"Consulta "+e.checkedAt+(e.publishedAt?" · publicación "+e.publishedAt:"")));
  for(const e of d.contractEvents||[])base.sources.push(source("Anuncio "+e.kind,e.url,e.announcedAt));
  base.limits.push("No se acredita inscripción, rendimiento o contrato actual.","Sin coordenadas individuales vinculadas: no se incluyen campogramas.");
 }else if(d.kind==="pitch"){
  base.scope="Estadísticas de los partidos almacenados de la temporada seleccionada. No equivale al calendario oficial completo.";
  const metrics=Array.isArray(d.metrics)?d.metrics:[];
  base.kpis=[row("Minutos observados",d.minutes),row("Registros de partido",d.records),...["goals","assists","passes","recoveries"].map(k=>{const m=metrics.find(x=>x.key===k);return row((m?.label||k)+" /90",m?.value)})];
  base.tables.push(table("Rendimiento de la muestra",["Indicador","Total observado","Por 90","Filas con dato / filas"],metrics.map(m=>row(m.label,m.observedTotal,m.value,(m.reported??"N/D")+" / "+(m.records??"N/D")))));
  const h=(d.history||[]).filter(p=>p.id===i.id&&p.source===i.source&&["2025/2026","2026/2027"].includes(p.season));
  base.tables.push(table("Trayectoria observada · dos temporadas",["Temporada","Club","Registros","Minutos","Goles","Pases /90"],h.map(p=>row(p.season,p.team,p.appearances,p.minutes,observeMetric(p,"goals").observedTotal,observeMetric(p,"passes").value))));
  base.tables.push(table("Cobertura de lectura del calendario",["Temporada","Partidos almacenados","Con filas individuales","Errores"],(d.historyCoverage||[]).map(c=>row(c.season,c.finished,c.withRows,c.unreadable))));
  base.sources.push(source("PitchAPI · almacén privado Supabase",null,"Lectura autenticada; sin URL pública ni credenciales en el informe."));
  base.limits.push("No se imprimen notas privadas de seguimiento de forma automática.","Los bloques de calor detectados no certifican coordenadas. Sin mapas ni vídeo acreditado.");
 }else{
  const m=d.metrics||{};
  base.scope="Acumulado histórico del club seleccionado · archivo ISL 2021/22, no rendimiento actual.";
  base.kpis=[row("Partidos con eventos",m.matches),row("Pases",m.passes),row("Remates",m.shots),row("Goles",m.goals),row("xG",m.xg),row("Minutos acreditados",null)];
  base.tables.push(table("Indicadores de eventos archivados",["Indicador","Total observado"],[row("Pases completos",m.completed),row("Recepciones",m.receipts),row("Conducciones",m.carries)]));
  base.tables.push(historicalHistory(d));
  base.sources.push(source(SB,BASE_SOURCE,"ISL 2021/22 · uso académico."));
  base.limits.push("Este resumen no contiene los eventos de una selección de partido. Abre el estudio visual para exportar los campogramas reales.");
 }
 return base;
}
export function buildSpatialReport(d,{matches,actions,filters={},generatedAt=new Date().toISOString(),consultedAt=null}={}){
 const i=identity(d);
 if(d.kind!=="statsbomb"||i.season!==SEASON||!Array.isArray(matches)||!matches.length||!Array.isArray(actions))throw Error("Muestra espacial no válida.");
 const ids=new Set();
 for(const m of matches){if(m.season!==SEASON||!/^\d{5,12}$/.test(String(m.id))||ids.has(String(m.id))||m.home!==i.club&&m.away!==i.club)throw Error("Partido ajeno a la muestra histórica.");ids.add(String(m.id))}
 const seen=new Set();
 for(const a of actions){if(!ids.has(String(a.matchId))||!text(a.id)||seen.has(a.id))throw Error("Evento ajeno o duplicado.");seen.add(a.id)}
 const f={window:filters.window||"all",pattern:filters.pattern||"all",outcome:filters.outcome||"all"};
 if(!["all","first","second",...WINDOWS].includes(f.window)||!["all","yes","no","unknown"].includes(f.outcome)||!text(f.pattern))throw Error("Filtros no válidos.");
 if(f.pattern!=="all"&&!actions.some(a=>a.pattern===f.pattern))throw Error("Contexto no observado en la muestra.");
 const s=summarize(actions,f),counts=WINDOWS.map(w=>({label:w==="extra"?"Prórroga":w,value:s.actions.filter(a=>a.window===w).length}));
 const model={schema:"fa360.individual-report-v1",kind:"spatial",identity:i,generatedAt:date(generatedAt),consultedAt:consultedAt===null?null:date(consultedAt),visual:true,
  scope:"ISL 2021/22 · "+matches.length+" encuentro(s) del club contrastados · "+new Set(actions.map(a=>String(a.matchId))).size+" con acciones clasificadas del jugador · "+s.actions.length+" acciones tras el filtro.",
  filters:f,kpis:[row("Acciones seleccionadas",s.actions.length),row("Pases",s.groups.passes.length),row("Pases completos (%)",s.passRate===null?null:100*s.passRate),row("Remates",s.groups.shots.length),row("Goles",s.goals),row("xG",s.xg)],
  temporal:counts,tables:[table("Partidos de la muestra",["Fecha","Encuentro","Resultado","ID partido"],matches.map(m=>row(m.date,m.home+" – "+m.away,Number.isInteger(m.home_goals)&&Number.isInteger(m.away_goals)?m.home_goals+"–"+m.away_goals:null,String(m.id)))),
  historicalHistory(d)],
  limits:["Fuente histórica ISL 2021/22. No representa el rendimiento actual.","Mapa de calor de acciones registradas con balón, no tracking/GPS ni ocupación sin balón.","Sin minutos acreditados: no se calcula rendimiento /90.","La tasa de pase corresponde al filtro seleccionado. Los resultados se interpretan según la acción.","La trayectoria del archivo es un contexto separado de la muestra filtrada.","Sin vídeo vinculado verificado."],
  sources:[source(SB,BASE_SOURCE,"Datos originales · coordenadas 120 × 80"),...matches.map(m=>source("Eventos · "+m.date+" · "+m.home+" – "+m.away,"https://raw.githubusercontent.com/hudl/open-data/master/data/events/"+m.id+".json","ID "+m.id))]};
 return {model,summary:s};
}
