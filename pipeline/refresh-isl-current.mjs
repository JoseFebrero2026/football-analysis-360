/* FA360 · Current ISL results. No advanced statistics or live-match claims.
 * Reads a public, attributed non-commercial CSV plus documented official results.
 * A failed or regressive refresh never overwrites the last valid result package.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {fileURLToPath,pathToFileURL} from "node:url";
import {normalizeLeague,parseCSV} from "./normalize.mjs";

export const COMPETITION="IND_1_super-league",SEASON="2026/27";
export const SOURCE_URL="https://raw.githubusercontent.com/oladeeayo/open-matchday/master/data/IND_1_super-league/results_2627.csv";
export const RESULT_FILE="current/isl-2026-27.json",STATUS_FILE="current/isl-2026-27-status.json";
export const CLUBS=Object.freeze([
 ["1874","Mohun Bagan Super Giant",[]], ["656","Bengaluru FC",[]],
 ["504","NorthEast United FC",[]], ["505","Chennaiyin FC",[]],
 ["498","Kerala Blasters FC",[]], ["496","FC Goa",["FC GOA"]],
 ["1252","Punjab FC",[]], ["3234","Sporting Club Delhi",[]],
 ["1102","East Bengal FC",[]], ["1101","Churchill Brothers SC",["Churchill Brothers"]],
 ["1499","Odisha FC",[]], ["506","Mumbai City FC",[]],
 ["2354","Inter Kashi",["Inter Kashi FC"]]
]);
const clubNames=new Map(CLUBS.flatMap(([id,team,aliases])=>[team,...aliases].map(name=>[name,{id,team}])));
const fields=["played","wins","draws","losses","goals_for","goals_against","points"];
const statsFields=["home_shots","away_shots","home_target","away_target","home_corners","away_corners","home_fouls","away_fouls","home_yellow","away_yellow"];
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const timestamp=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&Number.isFinite(Date.parse(s));
const indiaDay=now=>new Date(Date.parse(now)+330*60000).toISOString().slice(0,10);
const knownClub=name=>typeof name==="string"?clubNames.get(name.trim().normalize("NFKC")):null;
const key=m=>JSON.stringify([m.date,String(m.home_id),String(m.away_id)]);
const unorderedKey=m=>JSON.stringify([m.date,...[String(m.home_id),String(m.away_id)].sort()]);
const officialURL=id=>"https://www.indiansuperleague.com/matchcentre/"+id;
const fail=message=>{throw Error(message)};

function validDate(date,now){
 if(!day(date)||date<"2026-07-01"||date>"2027-06-30"||date>indiaDay(now))fail("Fecha fuera de temporada, inválida o futura.");
}
function score(value){
 const text=String(value??"").trim();
 if(!/^(0|[1-9]\d*)$/.test(text)||!integer(Number(text)))fail("Marcador ausente, negativo o no entero.");
 return Number(text);
}
function emptyStats(){return Object.fromEntries(statsFields.map(field=>[field,null]))}
function teamBalances(matches){
 const map=new Map(CLUBS.map(([id,team])=>[id,{isl_club_id:id,team,played:0,wins:0,draws:0,losses:0,goals_for:0,goals_against:0,points:0}]));
 for(const m of matches)for(const side of ["home","away"]){
  const t=map.get(String(m[side+"_id"]));
  if(!t)fail("Club desconocido.");
  const gf=m[side+"_goals"],ga=m[(side==="home"?"away":"home")+"_goals"];
  t.played++;t.goals_for+=gf;t.goals_against+=ga;
  if(gf>ga){t.wins++;t.points+=3}else if(gf===ga){t.draws++;t.points++}else t.losses++;
 }
 return [...map.values()].sort((a,b)=>a.team.localeCompare(b.team,"es"));
}

export function validateSupplement(doc){
 if(!record(doc)||doc.schema!=="fa360.isl-current-results-supplement-v1"||doc.competition!==COMPETITION||doc.season!==SEASON||!timestamp(doc.verified_at)||!Array.isArray(doc.matches))fail("Suplemento oficial incompatible.");
 return doc.matches.map(m=>({...m,verified_at:m.verified_at??doc.verified_at}));
}

export function validateCurrentSnapshot(doc){
 if(!record(doc)||doc.schema!=="fa360.isl-current-results-v1"||doc.competition!==COMPETITION||doc.season!==SEASON||!timestamp(doc.checked_at)||!Array.isArray(doc.matches)||!doc.matches.length||doc.match_count!==doc.matches.length||!Array.isArray(doc.teams)||doc.teams.length!==13||doc.provenance?.url!==SOURCE_URL||!Array.isArray(doc.provenance.sources))fail("Paquete de resultados ISL incompatible.");
 const ids=new Set(),pairs=new Set(),seenClubs=new Set();
 for(const m of doc.matches){
  const h=knownClub(m?.home),a=knownClub(m?.away);
  if(!m||typeof m.id!=="string"||!m.id||ids.has(m.id)||!h||!a||h.id===a.id||m.home!==h.team||m.away!==a.team||String(m.home_id)!==h.id||String(m.away_id)!==a.id||!integer(m.home_goals)||!integer(m.away_goals)||pairs.has(unorderedKey(m)))fail("Partido duplicado, marcador o identidad incompatible.");
  validDate(m.date,doc.checked_at);
  if(!record(m.stats)||statsFields.some(k=>m.stats[k]!==null&&!integer(m.stats[k])))fail("Métricas ausentes deben ser null; las presentes, enteros no negativos.");
  if(m.sourceMatchId!==null&&m.sourceMatchId!==undefined){
   if(typeof m.sourceMatchId!=="string"||!/^\d{5,12}$/.test(m.sourceMatchId)||m.source_url!==officialURL(m.sourceMatchId)||!timestamp(m.verified_at)||Date.parse(m.verified_at)>Date.parse(doc.checked_at))fail("Referencia oficial incompatible.");
  }else if(m.source_url!==SOURCE_URL)fail("Fuente de resultados no reconocida.");
  ids.add(m.id);pairs.add(unorderedKey(m));seenClubs.add(h.id);seenClubs.add(a.id);
 }
 if(seenClubs.size!==13||doc.latest_result_date!==doc.matches.map(m=>m.date).sort().at(-1)||!day(doc.source_results_through)||doc.source_results_through>doc.latest_result_date)fail("Cobertura de clubes o última fecha incompatible.");
 const expected=new Map(teamBalances(doc.matches).map(t=>[t.isl_club_id,t]));
 const seen=new Set();
 for(const t of doc.teams){
  const e=expected.get(String(t?.isl_club_id));
  if(!e||seen.has(e.isl_club_id)||t.team!==e.team||fields.some(k=>!integer(t[k])||t[k]!==e[k]))fail("Balance de equipo no conciliado con sus partidos.");
  seen.add(e.isl_club_id);
 }
 const total=field=>doc.teams.reduce((n,t)=>n+t[field],0);
 if(total("goals_for")!==total("goals_against")||total("played")!==2*doc.matches.length||doc.teams.some(t=>t.played!==t.wins+t.draws+t.losses||t.points!==3*t.wins+t.draws))fail("Totales de competición no conciliados.");
 return doc;
}

export function assertNoRegression(previous,next){
 if(!previous)return next;
 validateCurrentSnapshot(previous);validateCurrentSnapshot(next);
 if(next.matches.length<previous.matches.length||next.latest_result_date<previous.latest_result_date)fail("Regresión de cobertura: se conserva la copia anterior.");
 const rows=new Map(next.matches.map(m=>[key(m),m]));
 for(const old of previous.matches){
  const m=rows.get(key(old));
  if(!m)fail("Un resultado previo ha desaparecido o cambiado de fecha/localía.");
  if(m.home_goals!==old.home_goals||m.away_goals!==old.away_goals)fail("Corrección de marcador pendiente de verificación.");
  if(old.sourceMatchId&&(m.sourceMatchId!==old.sourceMatchId||m.source_url!==old.source_url))fail("Referencia oficial previa ausente o incompatible.");
 }
 return next;
}

export function buildCurrentSnapshot(csv,{now=new Date().toISOString(),previous=null,supplementalMatches=[]}={}){
 if(!timestamp(now)||typeof csv!=="string"||!csv.trim()||!Array.isArray(supplementalMatches))fail("Entrada o fecha de consulta incompatible.");
 const rows=parseCSV(csv);
 if(!rows.length||!["date","home","away","ft_home","ft_away"].every(k=>Object.hasOwn(rows[0],k)))fail("CSV de resultados vacío o esquema inesperado.");
 const pairs=new Set();
 for(const r of rows){
  validDate(r.date,now);
  const h=knownClub(r.home),a=knownClub(r.away);
  if(!h||!a||h.id===a.id)fail("Nombre de club no reconocido: se requiere equivalencia explícita.");
  score(r.ft_home);score(r.ft_away);
  const pair=unorderedKey({date:r.date,home_id:h.id,away_id:a.id});
  if(pairs.has(pair))fail("Resultado duplicado o localía contradictoria en CSV.");pairs.add(pair);
  for(const field of statsFields)if(String(r[field]??"").trim()!=="")score(r[field]);
 }
 const normalized=normalizeLeague(COMPETITION,csv,"","",now);
 if(normalized.matches.length!==rows.length)fail("El normalizador ha omitido resultados: no se publica una copia parcial.");
 const matches=normalized.matches.map(m=>{
  const h=knownClub(m.home),a=knownClub(m.away);
  return {id:m.id,date:m.date,time:m.time,home:h.team,away:a.team,home_id:h.id,away_id:a.id,source_home:m.home,source_away:m.away,home_goals:m.home_goals,away_goals:m.away_goals,source_url:SOURCE_URL,sourceMatchId:null,original_provider:m.original_provider,stats:m.stats};
 });
 const byPair=new Map(matches.map(m=>[key(m),m]));
 const byUnordered=new Map(matches.map(m=>[unorderedKey(m),m]));
 const officialIds=new Set(),officialPairs=new Set();
 for(const s of supplementalMatches){
  const h=knownClub(s?.home),a=knownClub(s?.away);
  if(!s||s.status!=="FT"||typeof s.sourceMatchId!=="string"||!/^\d{5,12}$/.test(s.sourceMatchId)||officialIds.has(s.sourceMatchId)||s.source_url!==officialURL(s.sourceMatchId)||!timestamp(s.verified_at)||Date.parse(s.verified_at)>Date.parse(now)||!h||!a||h.id===a.id||!integer(s.home_goals)||!integer(s.away_goals))fail("Resultado suplementario sin verificación oficial suficiente.");
  validDate(s.date,now);
  if(s.date<="2026-12-06"||s.date>indiaDay(s.verified_at))fail("Suplemento fuera de su corte posterior al 06/12 o verificado antes del partido.");
  const m={id:"ISL_"+s.sourceMatchId,date:s.date,time:null,home:h.team,away:a.team,home_id:h.id,away_id:a.id,source_home:s.home,source_away:s.away,home_goals:s.home_goals,away_goals:s.away_goals,source_url:s.source_url,sourceMatchId:s.sourceMatchId,verified_at:s.verified_at,original_provider:"Indian Super League",stats:emptyStats()};
  const k=key(m),pair=unorderedKey(m),old=byPair.get(k);
  if(officialPairs.has(pair)||byUnordered.has(pair)&&!old)fail("Suplemento duplicado o localía contradictoria.");
  if(old&&(old.home_goals!==m.home_goals||old.away_goals!==m.away_goals))fail("Conflicto de marcador entre CSV y acta oficial.");
  officialIds.add(s.sourceMatchId);officialPairs.add(pair);
  if(old){
   Object.assign(old,{source_url:m.source_url,sourceMatchId:m.sourceMatchId,verified_at:m.verified_at,source_urls:[SOURCE_URL,m.source_url]});
  }else{matches.push(m);byPair.set(k,m);byUnordered.set(pair,m)}
 }
 matches.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
 const official=matches.filter(m=>m.sourceMatchId);
 const sourceResultsThrough=normalized.matches.at(-1).date;
 const provenance={provider:official.length?"open-matchday + Indian Super League":"open-matchday",url:SOURCE_URL,upstream:"https://github.com/oladeeayo/open-matchday",license:"informational-non-commercial",attribution:"open-matchday y proveedores originales; resultados suplementarios con enlace al Matchcentre de Indian Super League.",scope:"Resultados publicados. No directo ni actualización de xG, plantillas o mapas. La última fecha no acredita una jornada completa.",time_note:"Hora conservada tal como la entrega la fuente; no convertirla en hora de inicio verificada.",sources:[{provider:"open-matchday",url:SOURCE_URL,checked_at:now,results_through:sourceResultsThrough},...official.map(m=>({provider:"Indian Super League · Matchcentre",url:m.source_url,sourceMatchId:m.sourceMatchId,verified_at:m.verified_at}))]};
 const doc={schema:"fa360.isl-current-results-v1",competition:COMPETITION,season:SEASON,checked_at:now,source_results_through:sourceResultsThrough,latest_result_date:matches.at(-1)?.date??null,match_count:matches.length,provenance,matches,teams:teamBalances(matches)};
 validateCurrentSnapshot(doc);return assertNoRegression(previous,doc);
}

async function readJson(file){try{return JSON.parse(await fs.readFile(file,"utf8"))}catch(e){if(e.code==="ENOENT")return null;throw e}}
async function atomicJson(file,value){
 await fs.mkdir(path.dirname(file),{recursive:true});
 const tmp=file+".tmp-"+process.pid;
 await fs.writeFile(tmp,JSON.stringify(value,null,2)+"\n","utf8");await fs.rename(tmp,file);
}
export async function fetchResults(fetchImpl=globalThis.fetch){
 const response=await fetchImpl(SOURCE_URL,{headers:{accept:"text/csv,text/plain", "user-agent":"FA360-Academic-Research/1.0; source-attributed; noncommercial"},signal:AbortSignal.timeout(30000)});
 if(!response.ok)fail("Fuente de resultados no disponible: HTTP "+response.status);
 if(Number(response.headers?.get?.("content-length")||0)>3000000)fail("CSV demasiado grande.");
 const text=await response.text();if(text.length>3000000)fail("CSV demasiado grande.");return text;
}
export async function refreshISL({output="warehouse",now=new Date().toISOString(),fetchImpl=globalThis.fetch,supplementalMatches=null,supplementPath=path.resolve(fileURLToPath(new URL("../data/verified/isl-current-results-supplement.json",import.meta.url)))}={}){
 if(!timestamp(now))fail("Fecha de consulta inválida.");
 const resultFile=path.resolve(output,RESULT_FILE),statusFile=path.resolve(output,STATUS_FILE);
 let previous=null;
 try{const old=await readJson(resultFile);if(old)previous=validateCurrentSnapshot(old)}catch{/* A corrupt local package is never called a valid fallback. */}
 try{
  let additions=supplementalMatches;
  if(additions===null){const supplement=await readJson(supplementPath);additions=supplement?validateSupplement(supplement):[]}
  const csv=await fetchResults(fetchImpl);
  const current=buildCurrentSnapshot(csv,{now,previous,supplementalMatches:additions});
  await atomicJson(resultFile,current);
  const status={schema:"fa360.isl-current-results-status-v1",competition:COMPETITION,season:SEASON,status:"ok",checked_at:now,last_success_at:now,latest_result_date:current.latest_result_date,match_count:current.match_count,error:null,source_url:SOURCE_URL};
  await atomicJson(statusFile,status);return {status,snapshot:current};
 }catch(error){
  const status={schema:"fa360.isl-current-results-status-v1",competition:COMPETITION,season:SEASON,status:previous?"stale":"unavailable",checked_at:now,last_success_at:previous?.checked_at??null,latest_result_date:previous?.latest_result_date??null,match_count:previous?.match_count??0,error:String(error.message||error).slice(0,350),source_url:SOURCE_URL};
  await atomicJson(statusFile,status);return {status,snapshot:previous};
 }
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2),i=args.indexOf("--output"),output=i>=0&&args[i+1]?args[i+1]:"warehouse";
 refreshISL({output}).then(({status})=>{console.log(JSON.stringify(status,null,2));if(status.status!=="ok")process.exitCode=2}).catch(error=>{console.error("ISL refresh failed:",error.message);process.exitCode=1});
}
