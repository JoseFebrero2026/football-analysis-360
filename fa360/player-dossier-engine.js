// FA360 · Expediente individual por fuente e identidad original, v1.0.
import {METRICS} from "./player-season-engine.js";
import {observeMetric} from "./player-comparison-policy.js";
import {ageAt} from "./player-directory-engine.js";
const text=v=>typeof v==="string"&&v.trim().length>0;
const num=v=>typeof v==="number"&&Number.isFinite(v)&&v>=0?v:null;
const exact=(a,b)=>a!=null&&b!=null&&String(a)===String(b);
const route=(page,params)=>"./"+page+"?"+new URLSearchParams(params).toString();
export function rosterDossierUrl(p){
 if(!text(p?.clubId)||!text(p?.rosterId))throw Error("Falta ID de plantilla");
 return route("ficha-jugador.html",{source:"roster",club:p.clubId,id:p.rosterId});
}
export function spatialDossierUrl(team,id){
 if(!text(team)||!/^\d+$/.test(String(id)))throw Error("Falta identidad StatsBomb");
 return route("ficha-jugador.html",{source:"statsbomb",club:team,id:String(id)});
}
export function spatialStudyUrl(team,id){
 if(!text(team)||!/^\d+$/.test(String(id)))throw Error("Falta identidad StatsBomb");
 return route("estudio-individual.html",{club:team,player:String(id)});
}
export function parseDossierRoute(search){
 const p=new URLSearchParams(search);
 if(["source","club","id"].some(k=>p.getAll(k).length!==1))throw Error("Selecciona una ficha con fuente, club e ID exactos.");
 const source=p.get("source"),club=p.get("club"),id=p.get("id");
 if(source==="roster"&&/^[a-z0-9-]{1,80}$/.test(club)&&/^fa360_[a-f0-9]{20}$/.test(id))return {source,club,id};
 if(source==="statsbomb"&&text(club)&&club.length<=120&&/^\d{1,12}$/.test(id))return {source,club,id};
 throw Error("Identidad de ficha no válida.");
}
export function rosterDossier(records,selection,asOf){
 if(selection.source!=="roster")throw Error("Fuente distinta de plantilla");
 const matches=records.filter(p=>p.clubId===selection.club&&p.rosterId===selection.id);
 if(matches.length!==1)throw Error("No existe la ficha exacta en la instantánea");
 const p=matches[0];
 return {...p,kind:"roster",age:ageAt(p.fields.dateOfBirth?.value,asOf),
  metrics:p.snapshotMetrics||{},metricScope:p.statisticalScope||"Muestra de plantilla archivada",
  history:[],spatialUrl:null,
  limits:["Trayectoria estadística y eventos de otras fuentes: identidad no vinculada.","Contrato actual y pie dominante: no acreditados."]};
}
export function historicalDossier(summary,selection){
 if(selection.source!=="statsbomb"||summary?.schema!=="fa360.spatial-season-summary-v1"||summary.season!=="2021/22"||!Array.isArray(summary.teams))throw Error("Archivo histórico no válido.");
 const selected=summary.teams.filter(t=>t.team===selection.club&&Array.isArray(t.players));
 if(selected.length!==1)throw Error("Club histórico no encontrado.");
 const people=selected[0].players.filter(p=>exact(p.id,selection.id));
 if(people.length!==1)throw Error("ID histórico no encontrado.");
 const p=people[0],history=[];
 for(const t of summary.teams){
  if(t.season!=="2021/22"||!Array.isArray(t.players))continue;
  const rows=t.players.filter(x=>exact(x.id,selection.id));if(rows.length>1)throw Error("ID duplicado en archivo.");
  if(rows.length===1){const x=rows[0];history.push({team:t.team,season:"2021/22",matches:num(x.matches_with_events),passes:num(x.passes),shots:num(x.shots),goals:num(x.goals),xg:num(x.xg),url:spatialStudyUrl(t.team,x.id)})}
 }
 const metrics={matches:num(p.matches_with_events),passes:num(p.passes),completed:num(p.passes_success),shots:num(p.shots),goals:num(p.goals),xg:num(p.xg),receipts:num(p.receives),carries:num(p.carries),minutes:null};
 return {kind:"statsbomb",id:String(p.id),name:p.name,club:selected[0].team,season:"2021/22",position:p.position||null,metrics,history,spatialUrl:spatialStudyUrl(selected[0].team,p.id),source:"StatsBomb Open Data / Hudl",limits:["Eventos históricos 2021/22, no rendimiento actual.","Minutos no acreditados: no se calculan tasas /90.","Datos biográficos y contratos de otras fuentes no vinculados."]};
}
export function privateDossier(p,history=null){
 if(p?.source!=="PitchAPI"||!/^p_[A-Za-z0-9]+$/.test(p.id)||!text(p.season))throw Error("Identidad PitchAPI no válida");
 const stints=history?.players?.filter(x=>x.source===p.source&&x.id===p.id)||[];
 if(stints.length>1)throw Error("Trayectoria duplicada");
 const h=stints[0];
 const rows=(h?.stints||[]).filter(s=>s.id===p.id&&s.source===p.source);
 const metrics=METRICS.map(m=>({...m,...observeMetric(p,m.key)}));
 return {kind:"pitch",id:p.id,source:p.source,name:p.name,season:p.season,team:p.team,
  minutes:num(p.minutes),records:num(p.appearances),heatmapRecords:num(p.hasHeatmap),metrics,history:rows,historyCoverage:history?.coverage||[],
  limits:["Biografía y contrato: no vinculados a un ID oficial.","Campogramas de otras fuentes: no vinculados.","Muestra almacenada, no totales oficiales."]};
}
export function resolveHistoricalStudy(teams,search){
 const p=new URLSearchParams(search);
 const explicit=p.has("club")||p.has("player");
 if(!explicit)return null;
 if(p.getAll("club").length!==1||p.getAll("player").length!==1||!/^\d+$/.test(p.get("player")))throw Error("Enlace de estudio individual inválido.");
 const clubs=teams.filter(t=>t.team===p.get("club"));
 if(clubs.length!==1||clubs[0].players.filter(x=>exact(x.id,p.get("player"))).length!==1)throw Error("El jugador solicitado no consta en el club histórico.");
 return {club:clubs[0].team,id:p.get("player")};
}
