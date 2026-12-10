/* FA360 — Contrato compartido de resultados ISL. La copia diaria y su estado
   conservan fechas propias; las métricas avanzadas son opcionales e independientes. */
import "./isl-club-totals-engine.js";
const CLUB_TOTALS=globalThis.FA360ClubTotals;
const LEAGUE="IND_1_super-league",SEASON="2026/27";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/current/";
export const CURRENT_RESULTS_URLS=Object.freeze({
 data:ROOT+"isl-2026-27.json",
 status:ROOT+"isl-2026-27-status.json",
 advanced:CLUB_TOTALS.MANIFEST_URL,
 advancedFallback:CLUB_TOTALS.ARCHIVE_URL
});
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const instant=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&Number.isFinite(Date.parse(s));
const name=s=>typeof s==="string"&&s.trim().length>0&&s.length<150;
const safeURL=s=>{try{return new URL(s).protocol==="https:"}catch{return false}};
const alias={"FC GOA":"FC Goa","Churchill Brothers":"Churchill Brothers SC","Inter Kashi FC":"Inter Kashi"};
const canonical=s=>String(alias[s]||s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const basicKeys=["played","wins","draws","losses","goals_for","goals_against","points"];

export function validateCurrentResults(data){
 if(!data||data.schema!=="fa360.isl-current-results-v1"||data.competition!==LEAGUE||data.season!==SEASON||
  !instant(data.checked_at)||!day(data.latest_result_date)||!Array.isArray(data.matches)||!data.matches.length||
  data.matches.length!==data.match_count||!Array.isArray(data.teams)||data.teams.length!==13||
  !safeURL(data.provenance?.url))throw Error("Archivo de resultados de otro ámbito o sin fechas verificables.");
 const teams=new Map(),names=new Set(),ids=new Set(),pairs=new Set();
 for(const team of data.teams){
  const id=String(team?.isl_club_id||""),key=canonical(team?.team);
  if(!id||teams.has(id)||!name(team?.team)||names.has(key)||!basicKeys.every(k=>integer(team[k])))throw Error("Club o balance básico inválido.");
  teams.set(id,{team,sum:Object.fromEntries(basicKeys.map(k=>[k,0]))});names.add(key);
 }
 let latest="";
 for(const match of data.matches){
  const home=teams.get(String(match?.home_id)),away=teams.get(String(match?.away_id));
  const pair=JSON.stringify([match?.date,match?.home_id,match?.away_id]);
  if(!match||!name(match.id)||ids.has(match.id)||pairs.has(pair)||!day(match.date)||
   match.date>new Date(Date.parse(data.checked_at)+330*60000).toISOString().slice(0,10)||!home||!away||home===away||
   canonical(match.home)!==canonical(home.team.team)||canonical(match.away)!==canonical(away.team.team)||
   !integer(match.home_goals)||!integer(match.away_goals)||!safeURL(match.source_url))throw Error("Partido duplicado, fecha o marcador incompatible.");
  ids.add(match.id);pairs.add(pair);if(match.date>latest)latest=match.date;
  for(const [entry,gf,ga] of [[home,match.home_goals,match.away_goals],[away,match.away_goals,match.home_goals]]){
   const s=entry.sum;s.played++;s.goals_for+=gf;s.goals_against+=ga;
   if(gf>ga){s.wins++;s.points+=3}else if(gf===ga){s.draws++;s.points++}else s.losses++;
  }
 }
 if(latest!==data.latest_result_date)throw Error("La fecha del último resultado no coincide con los partidos.");
 for(const {team,sum} of teams.values())if(basicKeys.some(k=>team[k]!==sum[k]))throw Error("Balance del club incompatible con los resultados incluidos.");
 return data;
}
export function validateCurrentStatus(status){
 if(!status||status.schema!=="fa360.isl-current-results-status-v1"||status.competition!==LEAGUE||status.season!==SEASON||
  !["ok","stale","unavailable"].includes(status.status)||!instant(status.checked_at)||
  status.last_success_at!==null&&!instant(status.last_success_at)||
  status.latest_result_date!==null&&!day(status.latest_result_date)||!integer(status.match_count))throw Error("Estado de actualización no verificable.");
 return status;
}
function advancedContext(result){
 const doc=result.snapshot;
 return {cut:doc.results_cutoff,collected:doc.snapshot_date,checkedAt:doc.checked_at||null,status:result.status,warning:result.warning};
}
export function currentTeam(data,selected){return data?.teams.find(t=>canonical(t.team)===canonical(selected))||null}
export function latestCurrentMatches(data,selected,limit=8){
 const team=currentTeam(data,selected);
 if(selected&&!team)return [];
 return (data?.matches||[]).filter(m=>!team||String(m.home_id)===String(team.isl_club_id)||String(m.away_id)===String(team.isl_club_id))
  .slice().sort((a,b)=>b.date.localeCompare(a.date)||String(a.id).localeCompare(String(b.id))).slice(0,limit);
}

export function createCurrentResultsStore({fetcher=globalThis.fetch,urls=CURRENT_RESULTS_URLS,onUpdate=()=>{},includeAdvanced=true}={}){
 const state={data:null,status:null,advanced:null,dataError:false,statusError:false,advancedError:false,loading:false};
 let pending=null;
 const advancedLoader=includeAdvanced?CLUB_TOTALS.createLoader({fetcher,manifestURL:urls.advanced,fallbackURL:urls.advancedFallback}):null;
 async function read(url){const response=await fetcher(url,{cache:"no-store"});if(!response.ok)throw Error("HTTP "+response.status);return response.json()}
 function refresh(){
  if(pending)return pending;
  state.loading=true;onUpdate(state);
  pending=(async()=>{
   const requests=[read(urls.data).then(validateCurrentResults),read(urls.status).then(validateCurrentStatus)];
   if(advancedLoader)requests.push(advancedLoader.load().then(advancedContext));
   const entries=await Promise.allSettled(requests);
   for(let i=0;i<entries.length;i++){
    const key=["data","status","advanced"][i],result=entries[i];state[key+"Error"]=result.status==="rejected";
    if(result.status!=="fulfilled")continue;
    const next=result.value;
    if(key==="data"&&state.data&&(next.latest_result_date<state.data.latest_result_date||next.match_count<state.data.match_count||Date.parse(next.checked_at)<Date.parse(state.data.checked_at))){state.dataError=true;continue;}
    if(key==="status"&&state.status&&Date.parse(next.checked_at)<Date.parse(state.status.checked_at)){state.statusError=true;continue;}
    state[key]=next;
   }
  })().finally(()=>{pending=null;state.loading=false;onUpdate(state)});
  return pending;
 }
 return {state,refresh};
}

export const formatCurrentDay=s=>day(s)?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"N/D";
export const formatCurrentStamp=s=>instant(s)?new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s))+" · Madrid":"N/D";
// Mantener los valores usados por enlaces, temas y selectores del catálogo ISL.
export function currentSelectorName(team){
 const value=typeof team==="string"?team:team?.team;
 return ({fcgoa:"FC GOA",churchillbrotherssc:"Churchill Brothers",interkashi:"Inter Kashi"})[canonical(value)]||value||"";
}
export function currentResultsContext(state={}){
 const {data,status}=state;
 let warning=true,message;
 if(!data)message=state.loading?"Consultando resultados…":"N/D · No se ha podido obtener un archivo válido de resultados. Puedes volver a consultar.";
 else if(state.dataError)message="No se pudo renovar el archivo. Se conserva la última copia válida, obtenida de la fuente el "+formatCurrentStamp(data.checked_at)+".";
 else if(state.statusError||!status)message="Resultados disponibles; no se ha podido comprobar el estado del último intento de actualización.";
 else if(status.status!=="ok")message="La última consulta a la fuente no permitió actualizar los resultados. Se conserva la copia válida del "+formatCurrentStamp(data.checked_at)+".";
 else if(status.last_success_at!==data.checked_at||status.latest_result_date!==data.latest_result_date||status.match_count!==data.match_count)message="Resultados disponibles. El estado de consulta y la copia recibida corresponden a momentos distintos; se muestran las fechas de esta copia.";
 else{warning=false;message=data.match_count+" resultados documentados · "+data.teams.length+" clubes · cobertura del archivo, sin certificar una jornada completa.";}
 const sources=(data?.provenance?.sources||[{provider:data?.provenance?.provider,url:data?.provenance?.url}]).filter(s=>safeURL(s.url));
 return {available:!!data,warning,message,cut:data?.latest_result_date||null,checkedAt:data?.checked_at||null,attemptAt:status?.checked_at||null,sources};
}
export function currentTeamEvidence(state,selected){
 const context=currentResultsContext(state),data=state?.data,team=currentTeam(data,selected);
 if(!selected)return {...context,available:false,rows:[],source:"none",reason:"Selecciona un equipo."};
 if(!data||!team)return {available:false,rows:[],source:"current-results",reason:data?"N/D · Equipo no incluido en el archivo de resultados.":context.message,cut:context.cut,warning:true};
 const rows=latestCurrentMatches(data,selected,Infinity).reverse();
 const reason="Resultados incluidos hasta "+formatCurrentDay(data.latest_result_date)+" · copia consultada "+formatCurrentStamp(data.checked_at)+". Balance calculado de los marcadores incluidos; no certifica una jornada completa."+(context.warning?" "+context.message:"");
 return {...context,available:true,rows,team,season:data.season,source:"current-results",reason};
}
