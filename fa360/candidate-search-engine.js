// FA360 · Búsqueda exploratoria de candidatos, no ranking deportivo.
import {observeMetric,APPROVED_EQUIVALENCES} from "./player-comparison-policy.js";
import {getRoleProfile} from "./player-role-profiles.js";
const finite=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0;
const text=v=>typeof v==="string"&&v.trim().length>0;
const normal=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export const candidateKey=p=>JSON.stringify([p.source,p.id]);
export function metricGroup(p,metric,registry=APPROVED_EQUIVALENCES){
 const observation=observeMetric(p,metric,registry);
 if(observation.definition===null||!text(p.minutesDefinition))return {key:null,observation};
 return {key:JSON.stringify([observation.definition,p.minutesDefinition]),observation};
}
export function metricDefinitions(players,metric,registry=APPROVED_EQUIVALENCES){
 const groups=new Map();
 for(const p of players){
  const g=metricGroup(p,metric,registry);
  if(g.key===null||g.observation.value===null)continue;
  const item=groups.get(g.key)||{key:g.key,label:p.source+" · "+p.metricDefinitions[metric][0]+" · "+p.minutesDefinition,records:0};
  item.records++;groups.set(g.key,item);
 }
 return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label,"es"));
}
export function searchCandidates(players,{roleId="general",query="",clubId="",minimumMinutes=0,criteria=[],registry=APPROVED_EQUIVALENCES}={}){
 if(!Array.isArray(players)||!Array.isArray(criteria)||criteria.length>3||!finite(minimumMinutes))throw Error("Filtros no válidos.");
 const profile=getRoleProfile(roleId),allowed=new Set([...profile.base,...profile.advanced]);
 if(new Set(criteria.map(c=>c.metric)).size!==criteria.length||
  criteria.some(c=>!allowed.has(c.metric)||!["min","max"].includes(c.direction)||!finite(c.threshold)||!text(c.group)))throw Error("Criterios estadísticos no válidos.");
 const seen=new Set(),contexts=new Set();
 for(const p of players){
  if(!text(p.id)||!text(p.source)||!text(p.competition)||!text(p.season)||!text(p.asOf)||!text(p.scope))throw Error("Identidad o alcance de búsqueda no acreditado.");
  const k=candidateKey(p);if(seen.has(k))throw Error("Jugador duplicado: "+k);seen.add(k);
  contexts.add(JSON.stringify([p.competition,p.season,p.asOf,p.scope]));
 }
 if(contexts.size>1)throw Error("La búsqueda debe usar una competición, temporada y alcance comunes.");
 // Cada umbral exige la definición exacta y la convención de minutos seleccionadas.
 for(const c of criteria){
  if(!metricDefinitions(players,c.metric,registry).some(g=>g.key===c.group))throw Error("La definición seleccionada no tiene observaciones válidas en esta muestra.");
 }
 const found=[];
 for(const p of players){
  if(query&&!normal([p.name,p.id].join(" ")).includes(normal(query)))continue;
  if(clubId&&!(p.teams||[]).some(t=>t.id===clubId))continue;
  const checks=[];
  if(minimumMinutes>0){
   const value=finite(p.minutes)?p.minutes:null;
   checks.push({metric:"minutes",value,state:value===null?"unknown":value>=minimumMinutes?"pass":"fail",reason:value===null?"Minutos no acreditados":null});
  }
  for(const c of criteria){
   const g=metricGroup(p,c.metric,registry);
   const v=g.key===c.group?g.observation.value:null;
   checks.push({metric:c.metric,value:v,state:v===null?"unknown":(c.direction==="min"?v>=c.threshold:v<=c.threshold)?"pass":"fail",reason:v===null?(g.observation.reason||"Definición o convención distinta"):null});
  }
  // Un incumplimiento demostrado es distinto de un dato ausente.
  const status=checks.some(x=>x.state==="fail")?"excluded":checks.some(x=>x.state==="unknown")?"pending":"included";
  const indicators=Object.fromEntries([...profile.base,...profile.advanced].map(k=>[k,observeMetric(p,k,registry)]));
  found.push({key:candidateKey(p),player:p,status,checks,indicators});
 }
 found.sort((a,b)=>String(a.player.name||"").localeCompare(String(b.player.name||""),"es")||a.key.localeCompare(b.key));
 return {profile,found,counts:Object.fromEntries(["included","pending","excluded"].map(k=>[k,found.filter(r=>r.status===k).length])),criteriaCount:criteria.length+(minimumMinutes>0?1:0)};
}
