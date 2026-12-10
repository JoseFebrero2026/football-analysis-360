/* FA360 — Resultados documentados ISL. Las fechas de consulta, partido y
   estadísticas avanzadas son independientes. No representa seguimiento en directo. */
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
 return (data?.matches||[]).filter(m=>!team||String(m.home_id)===String(team.isl_club_id)||String(m.away_id)===String(team.isl_club_id))
  .slice().sort((a,b)=>b.date.localeCompare(a.date)||String(a.id).localeCompare(String(b.id))).slice(0,limit);
}

export function createCurrentResultsStore({fetcher=globalThis.fetch,urls=CURRENT_RESULTS_URLS,onUpdate=()=>{}}={}){
 const state={data:null,status:null,advanced:null,dataError:false,statusError:false,advancedError:false,loading:false};
 let pending=null;
 const advancedLoader=CLUB_TOTALS.createLoader({fetcher,manifestURL:urls.advanced,fallbackURL:urls.advancedFallback});
 async function read(url){const response=await fetcher(url,{cache:"no-store"});if(!response.ok)throw Error("HTTP "+response.status);return response.json()}
 function refresh(){
  if(pending)return pending;
  state.loading=true;onUpdate(state);
  pending=(async()=>{
   const entries=await Promise.allSettled([read(urls.data).then(validateCurrentResults),read(urls.status).then(validateCurrentStatus),advancedLoader.load().then(advancedContext)]);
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

const mounted=new WeakMap();
const shortDay=s=>day(s)?s.slice(8,10)+"/"+s.slice(5,7)+"/"+s.slice(0,4):"N/D";
const stamp=s=>instant(s)?new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s))+" · Madrid":"N/D";
export function mountCurrentResults(host,{fetcher=globalThis.fetch,urls=CURRENT_RESULTS_URLS,clock=()=>Date.now()}={}){
 if(mounted.has(host))return mounted.get(host);
 const doc=host.ownerDocument;
 const make=(tag,text,cls)=>{const x=doc.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
 const anchor=(url,label)=>{const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
 host.classList.add("isl-current-results");host.replaceChildren();
 const heading=make("div",undefined,"icr-heading"),title=make("div"),refresh=make("button","Recargar datos","icr-refresh");
 title.append(make("h2","Seguimiento de resultados · ISL 2026/27"),make("p","Balances de los partidos incluidos y fechas de actualización. Sin seguimiento en directo.","icr-note"));
 refresh.type="button";heading.append(title,refresh);host.append(heading);
 const notice=make("p","Consultando resultados…","icr-status");notice.setAttribute("role","status");notice.setAttribute("aria-live","polite");host.append(notice);
 const dates=make("dl",undefined,"icr-dates");host.append(dates);
 const external=doc.getElementById("currentClub"),selector=external||make("select"),selection=make("div",undefined,"icr-selection");
 if(!external){selector.id="islCurrentResultsClub";const label=make("label","Equipo");label.htmlFor=selector.id;selection.append(label,selector)}
 else selection.append(make("p","El balance sigue al equipo seleccionado en ISL Piloto.","icr-note"));
 host.append(selection);
 const balance=make("div",undefined,"icr-balance"),results=make("div",undefined,"icr-matches"),sources=make("div",undefined,"icr-sources");
 host.append(balance,results,sources);
 let lastConsult=0;
 function render(state){
  refresh.disabled=state.loading;refresh.textContent=state.loading?"Consultando…":"Recargar datos";
  const data=state.data,status=state.status;
  const failed=state.dataError||state.statusError||status?.status!=="ok";
  notice.dataset.warning=String(failed);
  if(!data)notice.textContent=state.loading?"Consultando resultados…":"N/D · No se ha podido obtener un archivo válido de resultados. Puedes volver a consultar.";
  else if(state.dataError)notice.textContent="No se pudo renovar el archivo. Se conserva la última copia válida, obtenida de la fuente el "+stamp(data.checked_at)+".";
  else if(state.statusError)notice.textContent="Resultados disponibles; no se ha podido comprobar el estado del último intento de actualización.";
  else if(status?.status==="stale"||status?.status==="unavailable")notice.textContent="La última consulta a la fuente no permitió actualizar los resultados. Se conserva la copia válida del "+stamp(data.checked_at)+".";
  else if(status&&status.last_success_at!==data.checked_at)notice.textContent="Resultados disponibles. El estado de consulta y la copia recibida corresponden a momentos distintos; se muestran las fechas de esta copia.";
  else notice.textContent=data.match_count+" resultados documentados · "+data.teams.length+" clubes · cobertura del archivo, sin certificar una jornada completa.";
  dates.replaceChildren();
  for(const [label,value,detail] of [
   ["Consulta automática al proveedor",stamp(status?.checked_at||data?.checked_at),state.statusError?"Estado no disponible":status?.status==="ok"?"Consulta del archivo base completada":status?"Último intento sin actualización":"Consulta válida del archivo base"],
   ["Último resultado incluido",shortDay(data?.latest_result_date),"No equivale al último partido disputado"],
   ["Estadísticas avanzadas",shortDay(state.advanced?.cut),state.advanced?(state.advanced.warning||"Corte independiente · recopiladas "+shortDay(state.advanced.collected)):"Corte no disponible"]
  ]){const item=make("div");item.append(make("dt",label),make("dd",value),make("small",detail));dates.append(item)}
  selection.hidden=!data;
  if(!external&&data){
   const previous=selector.value;selector.replaceChildren();const all=make("option","Todos los resultados");all.value="";selector.append(all);
   for(const team of [...data.teams].sort((a,b)=>a.team.localeCompare(b.team,"es"))){const option=make("option",team.team);option.value=team.team;selector.append(option)}
   selector.value=currentTeam(data,previous)?.team||"";
  }
  balance.replaceChildren();results.replaceChildren();sources.replaceChildren();
  if(!data)return;
  const team=currentTeam(data,selector.value),rows=latestCurrentMatches(data,selector.value);
  if(team&&team.played>0){
   balance.append(make("h3",team.team+" · balance de resultados incluidos"));
   const indicators=make("div",undefined,"icr-indicators");
   for(const [label,value] of [["Partidos",team.played],["V / E / D",team.wins+" / "+team.draws+" / "+team.losses],["GF / GC",team.goals_for+" / "+team.goals_against],["Puntos",team.points]]){
    const item=make("div");item.append(make("small",label),make("strong",value));indicators.append(item);
   }
   balance.append(indicators,make("p","Último partido incluido del club: "+shortDay(rows[0]?.date)+". Balance calculado con estos marcadores; no es una posición oficial en la clasificación.","icr-note"));
  }else if(team)balance.append(make("h3",team.team),make("p","N/D · No hay resultados incluidos para calcular el balance de este equipo.","icr-note"));
  else if(external)balance.append(make("p","Selecciona un equipo para consultar su balance. Ahora se muestran los últimos resultados de la competición.","icr-note"));
  results.append(make("h3",team?"Últimos resultados incluidos del club":"Últimos resultados incluidos"));
  if(!rows.length)results.append(make("p","N/D · No hay resultados incluidos para este equipo.","icr-note"));
  else{
   const wrap=make("div",undefined,"icr-table-scroll"),table=make("table"),thead=make("thead"),header=make("tr"),tbody=make("tbody");
   for(const label of ["Fecha","Partido","Resultado","Fuente"]){const th=make("th",label);th.scope="col";header.append(th)}thead.append(header);
   for(const match of rows){const row=make("tr");row.append(make("td",shortDay(match.date)),make("td",match.home+" – "+match.away),make("td",match.home_goals+"–"+match.away_goals));
    const source=make("td");source.append(anchor(match.source_url,new URL(match.source_url).hostname.endsWith("indiansuperleague.com")?"ISL oficial":"Resultado"));row.append(source);tbody.append(row);
   }
   table.append(thead,tbody);wrap.append(table);results.append(wrap);
  }
  const list=data.provenance.sources||[{provider:data.provenance.provider,url:data.provenance.url}];
  for(const entry of list)if(safeURL(entry.url))sources.append(anchor(entry.url,(entry.provider||"Fuente de resultados")+(instant(entry.verified_at)?" · comprobado "+stamp(entry.verified_at):"")));
  if(day(data.source_results_through)&&data.source_results_through!==data.latest_result_date)sources.append(make("p","El archivo del proveedor incluye resultados hasta "+shortDay(data.source_results_through)+". Los resultados posteriores proceden de las fichas oficiales enlazadas; su fecha de comprobación es independiente de la consulta automática.","icr-note"));
  sources.append(make("p","Los balances de este bloque pueden incorporar partidos posteriores al corte de remates, ocasiones y radar. Cada análisis conserva su alcance.","icr-note"));
 }
 const store=createCurrentResultsStore({fetcher,urls,onUpdate:render});
 const reload=()=>{lastConsult=clock();return store.refresh()};
 refresh.addEventListener("click",reload);
 selector.addEventListener("change",()=>render(store.state));
 const visible=()=>{if(doc.visibilityState==="visible"&&clock()-lastConsult>=15*60*1000)reload()};
 doc.addEventListener("visibilitychange",visible);
 const api={refresh:reload,state:store.state};mounted.set(host,api);reload();return api;
}
if(typeof document!=="undefined"){
 const boot=()=>{const host=document.getElementById("islCurrentResults");if(host)mountCurrentResults(host)};
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
}
