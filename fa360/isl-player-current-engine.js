/* FA360 — Individual ISL metrics explicitly published by the original provider.
 * A missing leaderboard row is unknown, never a zero. This is not a roster census.
 */
export const PLAYER_METRICS=Object.freeze([
 {key:"goals",label:"Goles"},
 {key:"assists",label:"Asistencias"},
 {key:"shots",label:"Remates"},
 {key:"chances_created",label:"Ocasiones creadas"},
 {key:"saves",label:"Paradas"},
 {key:"clean_sheets",label:"Porterías a cero"}
]);
export const PLAYER_METRIC_SOURCES=Object.freeze({
 goals:"https://www.indiansuperleague.com/stats/944-138-goals-player-statistics",
 assists:"https://www.indiansuperleague.com/stats/944-153-assists-player-statistics",
 shots:"https://www.indiansuperleague.com/stats/944-139-shots-player-statistics",
 chances_created:"https://www.indiansuperleague.com/stats/944-199-chances-created-player-statistics",
 saves:"https://www.indiansuperleague.com/stats/944-140-saves-player-statistics",
 clean_sheets:"https://www.indiansuperleague.com/stats/944-141-clean-sheets-player-statistics"
});
export const GOALKEEPER_METRIC_KEYS=Object.freeze(["saves","clean_sheets"]);
export const GOA_KERALA_COMPARISON_IDS=Object.freeze(["157105","186472"]);
const SEASON_START="2026-07-01",SEASON_END="2027-06-30";
const KEYS=PLAYER_METRICS.map(x=>x.key);
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const nonempty=s=>typeof s==="string"&&s.trim().length>0&&s.length<200;
const id=s=>typeof s==="string"&&/^\d{1,15}$/.test(s);
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const instant=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(s)&&day(s.slice(0,10))&&Number.isFinite(Date.parse(s));
const indiaDay=stamp=>new Date(Date.parse(stamp)+330*60000).toISOString().slice(0,10);
const inSeason=s=>day(s)&&s>=SEASON_START&&s<=SEASON_END;
function validSnapshotDates(doc,now){
 const current=typeof now==="number"?now:Date.parse(now);
 if(!Number.isFinite(current)||!instant(doc.checked_at)||Date.parse(doc.checked_at)>current||!inSeason(doc.snapshot_date)||doc.snapshot_date!==indiaDay(doc.checked_at)||doc.results_cutoff!=null&&(!inSeason(doc.results_cutoff)||doc.results_cutoff>doc.snapshot_date))throw Error("Fechas individuales incompatibles: consulta futura o corte fuera de temporada.");
}
const normal=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function officialPlayerSource(url){
 try{const u=new URL(url);return u.protocol==="https:"&&["www.indiansuperleague.com","indiansuperleague.com"].includes(u.hostname)&&!u.username&&!u.password}catch{return false}
}
export function validatePlayerMetricsManifest(manifest,{now=Date.now()}={}){
 if(!manifest||manifest.schema!=="fa360.isl.player-metrics-manifest-v1"||manifest.competition!=="IND_1_super-league"||manifest.season!=="2026/27"||!day(manifest.snapshot_date)||!instant(manifest.checked_at)||manifest.path!=="./data/verified/isl-player-metrics-"+manifest.snapshot_date+".json"||manifest.results_cutoff!=null&&(!day(manifest.results_cutoff)||manifest.results_cutoff>manifest.snapshot_date))throw Error("Índice de métricas individuales inválido o ruta no permitida.");
 // Snapshot dates use the match competition's calendar: India (UTC+05:30).
 validSnapshotDates(manifest,now);
 return manifest;
}
export function validatePlayerMetricsPair(manifest,data,{now=Date.now()}={}){
 validatePlayerMetricsManifest(manifest,{now});validatePlayerMetrics(data,{now});
 if(["competition","season","snapshot_date","checked_at"].some(k=>manifest[k]!==data[k])||(manifest.results_cutoff??null)!==(data.results_cutoff??null))throw Error("El archivo individual no corresponde al índice publicado.");
 return data;
}
function verifiedPosition(player,checkedAt){
 const p=player.position;
 if(p==null)return null;
 if(!p||typeof p!=="object"||!nonempty(p.value)||!officialPlayerSource(p.source_url)||!(instant(p.checked_at)||day(p.checked_at))||p.season!=="2026/27"||Date.parse(p.checked_at)>Date.parse(checkedAt))throw Error("Posición sin evidencia de la temporada.");
 const path=new URL(p.source_url).pathname;
 if(!path.startsWith("/clubs/"+player.club_id+"-")&&!path.includes("-"+player.isl_player_id+"-"))throw Error("Posición vinculada a otra identidad.");
 return p.value;
}
export function validatePlayerMetrics(doc,{now=Date.now()}={}){
 if(!doc||doc.schema!=="fa360.isl.player-metrics-v1"||doc.competition!=="IND_1_super-league"||doc.season!=="2026/27"||!day(doc.snapshot_date)||!instant(doc.checked_at)||!Array.isArray(doc.players)||!doc.players.length||!doc.sources||typeof doc.sources!=="object")throw Error("Archivo individual de otra temporada o sin procedencia.");
 validSnapshotDates(doc,now);
 const sources=new Map(),counts=Object.fromEntries(KEYS.map(k=>[k,0]));
 for(const key of KEYS){
  const s=doc.sources[key];if(s==null)continue;
  if(s.source_url!==PLAYER_METRIC_SOURCES[key]||Object.hasOwn(s,"season")&&s.season!=="2026/27"||Object.hasOwn(s,"season_id")&&String(s.season_id)!=="944"||!instant(s.checked_at)||!inSeason(indiaDay(s.checked_at))||Date.parse(s.checked_at)>Date.parse(doc.checked_at)||!integer(s.published_count)||typeof s.pagination_exhausted!=="boolean"||!nonempty(s.coverage_note))throw Error("Fuente, temporada o cobertura de métrica inválida.");
  sources.set(key,s);
 }
 if(!sources.size)throw Error("No hay ninguna categoría documentada.");
 const ids=new Set(),clubs=new Map();
 for(const p of doc.players){
  if(!p||!id(p.isl_player_id)||ids.has(p.isl_player_id)||!id(p.club_id)||!nonempty(p.name)||!nonempty(p.club_name)||!officialPlayerSource(p.profile_url)||!p.metrics||typeof p.metrics!=="object")throw Error("Identidad de jugador duplicada o incompatible.");
  if(!new URL(p.profile_url).pathname.startsWith("/players/")||!new URL(p.profile_url).pathname.includes("-"+p.isl_player_id+"-"))throw Error("El enlace de perfil no corresponde al ID del jugador.");
  if(clubs.has(p.club_id)&&normal(clubs.get(p.club_id))!==normal(p.club_name))throw Error("Identidad de club contradictoria.");
  clubs.set(p.club_id,p.club_name);ids.add(p.isl_player_id);
  // The current contract contains no season-specific minute source. Reject rather than discard it.
  if(p.minutes!=null)throw Error("Minutos sin contrato de evidencia acreditado.");
  verifiedPosition(p,doc.checked_at);
  let observed=0;
  for(const key of KEYS){
   const m=p.metrics[key];if(m==null)continue;
   const s=sources.get(key);
   if(!s||!integer(m.value)||!integer(m.appearances)||m.appearances<1||m.source_url!==s.source_url||!instant(m.checked_at)||!inSeason(indiaDay(m.checked_at))||Date.parse(m.checked_at)>Date.parse(s.checked_at))throw Error("Métrica individual sin cobertura compatible.");
   if(key==="clean_sheets"&&m.value>m.appearances)throw Error("Las porterías a cero no pueden superar los PJ publicados.");
   counts[key]++;observed++;
  }
  if(!observed)throw Error("Jugador sin ninguna métrica publicada.");
 }
 for(const [key,s] of sources)if(s.published_count!==counts[key])throw Error("Las filas individuales no coinciden con la cobertura declarada.");
 return doc;
}
export function metricOf(player,key){
 const m=KEYS.includes(key)?player?.metrics?.[key]:null;
 return m==null?{available:false,value:null,appearances:null,source_url:null,checked_at:null}:{available:true,...m};
}
export function validateComparisonBasis(basis="total"){
 if(!["total","per_appearance"].includes(basis))throw Error("Base de comparación no admitida. Usa totales o por PJ publicado.");
 return basis;
}
// Derived measures never replace the published count or its own appearance denominator.
export function measuredMetricOf(player,key,basis="total"){
 validateComparisonBasis(basis);
 const original=metricOf(player,key);
 if(!original.available)return {...original,measuredValue:null};
 if(!integer(original.value)||!integer(original.appearances)||original.appearances<1)throw Error("Métrica sin total o PJ publicados válidos.");
 return {...original,measuredValue:basis==="total"?original.value:original.value/original.appearances};
}
const measureFormats=Object.freeze({
 total:new Intl.NumberFormat("es-ES",{maximumFractionDigits:0}),
 per_appearance:new Intl.NumberFormat("es-ES",{minimumFractionDigits:2,maximumFractionDigits:2})
});
export function formatMetricMeasure(value,basis="total"){
 validateComparisonBasis(basis);
 if(value==null)return "N/D";
 if(typeof value!=="number"||!Number.isFinite(value)||value<0||basis==="total"&&!Number.isSafeInteger(value))throw Error("Medida de comparación inválida.");
 return measureFormats[basis].format(value);
}
export function positionOf(player){return player?.position?.value||null}
export function hasGoalkeeperMetrics(player){return GOALKEEPER_METRIC_KEYS.some(key=>metricOf(player,key).available)}
const isGoalkeeper=player=>positionOf(player)==="GK"||hasGoalkeeperMetrics(player);
export function availablePlayerMetrics(doc){return PLAYER_METRICS.filter(m=>doc?.sources?.[m.key]!=null)}
export function filterPlayerMetrics(doc,{metric="goals",clubId="",query="",position="",order="highest",group="all",basis="total"}={}){
 validateComparisonBasis(basis);
 if(!KEYS.includes(metric)||!["highest","lowest","name"].includes(order)||!["all","goalkeepers"].includes(group))throw Error("Orden, grupo o métrica no válida.");
 const q=normal(query),pos=normal(position);
 return doc.players.filter(p=>(group!=="goalkeepers"||hasGoalkeeperMetrics(p))&&(!clubId||p.club_id===String(clubId))&&(!q||normal(p.name+" "+p.isl_player_id).includes(q))&&(!pos||normal(positionOf(p))===pos)).slice().sort((a,b)=>{
  if(order==="name")return a.name.localeCompare(b.name,"es")||a.isl_player_id.localeCompare(b.isl_player_id);
  const aa=measuredMetricOf(a,metric,basis),bb=measuredMetricOf(b,metric,basis);
  if(aa.available!==bb.available)return aa.available?-1:1;
  const delta=aa.available?(order==="lowest"?1:-1)*(aa.measuredValue-bb.measuredValue):0;
  return delta||a.name.localeCompare(b.name,"es")||a.isl_player_id.localeCompare(b.isl_player_id);
 });
}
export function comparePlayerMetrics(doc,playerIds,{metric=null,basis="total"}={}){
 validateComparisonBasis(basis);
 if(!Array.isArray(playerIds)||playerIds.length<2||playerIds.length>5||new Set(playerIds).size!==playerIds.length)throw Error("Selecciona entre dos y cinco identidades distintas.");
 const index=new Map(doc.players.map(p=>[p.isl_player_id,p]));
 const players=playerIds.map(x=>index.get(String(x)));
 if(players.some(p=>!p))throw Error("Jugador ausente de la colección documentada.");
 const hasKeeperSources=GOALKEEPER_METRIC_KEYS.some(key=>doc.sources?.[key]!=null);
 const fieldMetricRequested=KEYS.includes(metric)&&!GOALKEEPER_METRIC_KEYS.includes(metric)&&players.some(p=>metricOf(p,metric).available);
 const goalkeeperSelection=hasKeeperSources&&players.some(isGoalkeeper),fieldSelection=!goalkeeperSelection||players.some(p=>!isGoalkeeper(p))||fieldMetricRequested;
 const definitions=PLAYER_METRICS.filter(m=>GOALKEEPER_METRIC_KEYS.includes(m.key)?goalkeeperSelection:fieldSelection);
 return {basis,players,metrics:definitions.map(m=>({...m,values:players.map(p=>measuredMetricOf(p,m.key,basis)),source:doc.sources[m.key]||null})),minutesAvailable:false};
}

const COMPARISON_FOCUSES=Object.freeze([
 {
  key:"finishing",title:"Remate y finalización",metricKeys:["goals","shots"],
  question:"¿Desde qué zonas remata cada jugador, con qué oposición y qué tipo de asistencia recibe?",
  application:"Si necesitas más presencia en el área, confirma qué llegadas y tipos de remate puede repetir cada jugador antes de asignarle esa función."
 },
 {
  key:"creation",title:"Creación y último pase",metricKeys:["chances_created","assists"],
  question:"¿Desde dónde genera el último pase cada jugador, en qué fase del ataque y qué ventaja obtiene el compañero que remata?",
  application:"Si el equipo necesita generar ocasiones, comprueba que esos pases aparecen en el tipo de ataque que quieres preparar antes de elegir a un jugador para esa tarea."
 },
 {
  key:"goalkeeping",title:"Portería · paradas y porterías a cero",metricKeys:["saves","clean_sheets"],
  question:"¿Qué dificultad tienen los remates recibidos, dónde coloca el portero los rechaces y cómo contribuye la defensa a las porterías a cero?",
  application:"Revisa las intervenciones y el trabajo defensivo del equipo antes de elegir un portero para tu modelo de juego. Más paradas pueden reflejar más remates recibidos; las porterías a cero son también un resultado colectivo."
 }
]);

// Descriptive totals open questions for observation. They do not establish a role,
// finishing quality or a ranking, even when the published appearance counts agree.
export function buildPlayerComparisonReading(doc,playerIds,{metric=null,basis="total"}={}){
 const comparison=comparePlayerMetrics(doc,playerIds,{metric,basis}),players=comparison.players;
 const cards=COMPARISON_FOCUSES.filter(focus=>focus.metricKeys.every(key=>comparison.metrics.some(metric=>metric.key===key))).map(focus=>{
  const metrics=focus.metricKeys.map(key=>comparison.metrics.find(metric=>metric.key===key));
  const facts=players.map((player,i)=>({
   isl_player_id:player.isl_player_id,name:player.name,
   metrics:metrics.map(metric=>({key:metric.key,label:metric.label,...metric.values[i]}))
  }));
  const available=facts.flatMap(fact=>fact.metrics).filter(metric=>metric.available);
  return {
   key:focus.key,title:focus.title,question:focus.question,application:focus.application,facts,
   sources:metrics.map(metric=>({key:metric.key,label:metric.label,source:metric.source})),
   coverage:available.length===0?"none":available.length===players.length*metrics.length?"complete":"partial",
   appearancesDiffer:new Set(available.map(metric=>metric.appearances)).size>1
  };
 });
 const appearances=cards.flatMap(card=>card.facts.flatMap(fact=>fact.metrics)).filter(metric=>metric.available).map(metric=>metric.appearances);
 const selectedIds=new Set(players.map(player=>player.isl_player_id));
 return {
  basis:comparison.basis,season:doc.season,checked_at:doc.checked_at,results_cutoff:doc.results_cutoff??null,minutesAvailable:false,
  playerCount:players.length,clubCount:new Set(players.map(player=>player.club_id)).size,
  positions:[...new Set(players.map(positionOf).filter(Boolean))],
  undocumentedPositions:players.filter(player=>!positionOf(player)).length,
  appearancesDiffer:new Set(appearances).size>1,
  sourceDatesDiffer:new Set(comparison.metrics.filter(metric=>metric.source).map(metric=>metric.source.checked_at)).size>1,
  cards,
  evidence:GOA_KERALA_COMPARISON_IDS.every(id=>selectedIds.has(id))?{
   href:"./caso-goa-kerala.html",title:"Chiki y Nemil · Goa–Kerala · 29/11/2026",scope:"1 partido",
   description:"Contrasta sus zonas de remate y las preguntas de visionado en este encuentro. Esta evidencia tiene un alcance distinto a los totales de temporada."
  }:null
 };
}
