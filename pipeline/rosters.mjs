/* FOOTBALL ANALYSIS 360 — public club roster snapshots, with honest freshness.
 * Source is a versioned academic compilation citing each club's original page.
 * Weekly re-fetch of CSV does NOT imply that the club has refreshed its squad.
 */
import path from "node:path";
import {createHash} from "node:crypto";
import {parseCSV,val} from "./normalize.mjs";
const ORIGIN="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/codex/csu-demo-14-diciembre-2026/csu-demo/datos-publicos/";
export const CLUBS=[
 {id:"racing",league:"ESP_1_la-liga",team:"R. Racing Club",file:"racing-plantilla-oficial.csv"},
 {id:"barcelona",league:"ESP_1_la-liga",team:"FC Barcelona",file:"barcelona-plantilla-oficial.csv"},
 {id:"real-madrid",league:"ESP_1_la-liga",team:"Real Madrid",file:"real-madrid-plantilla-oficial.csv"},
 {id:"atletico",league:"ESP_1_la-liga",team:"Atlético de Madrid",file:"atletico-plantilla-oficial.csv"},
 {id:"athletic",league:"ESP_1_la-liga",team:"Athletic Club",file:"athletic-plantilla-oficial.csv"},
 {id:"betis",league:"ESP_1_la-liga",team:"Real Betis",file:"betis-plantilla-oficial.csv"},
 {id:"deportivo",league:"ESP_1_la-liga",team:"RC Deportivo",file:"deportivo-plantilla-oficial.csv"},
 {id:"malaga",league:"ESP_1_la-liga",team:"Málaga CF",file:"malaga-plantilla-oficial.csv"},
 {id:"goa",league:"IND_1_super-league",team:"FC GOA",file:"goa-plantilla-publicada.csv"}
];
const text=(x,n=120)=>String(x??"").trim().slice(0,n);
const stable=(...parts)=>createHash("sha256").update(parts.join("|")).digest("hex").slice(0,20);
function nullableInt(x){
 const num=val(x);
 return num===null||num<0||!Number.isInteger(num)?null:num;
}
export function normalizeRosterCSV(info,source,checkedAt){
 const rows=parseCSV(source||"");
 if(!rows.length)throw Error("CSV de plantilla vacío");
 const parsed=[],seen=new Set();
 for(const r of rows){
  const name=text(r.jugador),team=text(r.equipo);
  if(!name||team!==info.team)continue;
  const season=text(r.temporada,40)||"Temporada no especificada";
  const key=stable(info.league,info.team,season,name.toLocaleLowerCase("es"));
  if(seen.has(key))continue;seen.add(key);
  const original=String(r.fuente||"").trim();
  const url=/^https:\/\//i.test(original)?original:null;
  const snapshotDate=/^\d{4}-\d{2}-\d{2}$/.test(r.fecha_extraccion||"")?r.fecha_extraccion:"2026-12-05";
  const player={
   id:"fa360_"+key,provider_player_id:null,
   name,team:info.team,league:info.league,position:text(r.posicion,65)||null,
   shirt_number:nullableInt(r.dorsal),age:nullableInt(r.edad),
   season,appearances:nullableInt(r.partidos),minutes:nullableInt(r.minutos),
   goals:nullableInt(r.goles),assists:nullableInt(r.asistencias),
   source_url:url,original_snapshot_date:snapshotDate,
   statistical_scope:text(r.alcance_estadistico,300)||"Fuente de plantilla; métricas individuales solo donde consten.",
   spatial_actions_available:false,photo_url:null
  };
  parsed.push(player);
 }
 if(!parsed.length)throw Error("La plantilla no identifica jugadores del club esperado");
 const metrics=parsed.filter(p=>p.minutes!==null||p.goals!==null||p.assists!==null||p.appearances!==null).length;
 return {
  schema:"fa360.club-roster-snapshot-v1",
  league:info.league,team:info.team,club_id:info.id,
  checked_at:checkedAt,original_snapshot_date:parsed.reduce((v,p)=>p.original_snapshot_date<v?p.original_snapshot_date:v,parsed[0].original_snapshot_date),
  record_count:parsed.length,with_individual_metrics:metrics,
  source:{provider:"FA360 academic compilation of published club pages",
   input_url:ORIGIN+encodeURIComponent(info.file),
   original_club_urls:[...new Set(parsed.map(p=>p.source_url).filter(Boolean))],
   license_notice:"Names, positions and public match statistics with original attribution; images/video not copied.",
   update_notice:"This checks the versioned snapshot weekly. It does NOT directly scrape official clubs or guarantee 2026/27 freshness."},
  players:parsed
 };
}
export async function ingestRosters({output,now,fetchText,readJson,writeJson}){
 const base=path.join(output,"live","players");
 const results=[];
 for(const cfg of CLUBS){
  const dest=path.join(base,"rosters",cfg.id+".json");
  try{
   const csv=await fetchText(ORIGIN+encodeURIComponent(cfg.file),{maxBytes:200000});
   if(!csv)throw Error("Published snapshot not found");
   const normalized=normalizeRosterCSV(cfg,csv,now);
   await writeJson(dest,normalized);
   results.push({id:cfg.id,league:cfg.league,team:cfg.team,records:normalized.record_count,
    with_individual_metrics:normalized.with_individual_metrics,original_snapshot_date:normalized.original_snapshot_date,
    status:"archived-snapshot",url:"rosters/"+cfg.id+".json"});
  }catch(e){
   const old=await readJson(dest);
   results.push({id:cfg.id,league:cfg.league,team:cfg.team,records:old?.record_count||0,
    with_individual_metrics:old?.with_individual_metrics||0,
    original_snapshot_date:old?.original_snapshot_date||null,
    status:old?"stale":"unavailable",error:String(e.message||e).slice(0,180),
    url:old?"rosters/"+cfg.id+".json":null});
  }
 }
 const index={schema:"fa360.player-roster-index-v1",checked_at:now,
  origin:"FA360 club snapshots with official source links",
  coverage_note:"These are nine club snapshots, not the full squads of 101 competitions; re-fetch is automatic, verification of transfers remains pending.",
  teams:results,available_clubs:results.filter(x=>x.records).length,
  player_records:results.reduce((n,x)=>n+x.records,0),
  records_with_metrics:results.reduce((n,x)=>n+x.with_individual_metrics,0)};
 await writeJson(path.join(base,"index.json"),index);
 return {index,status:{source:"FA360 archived public squad snapshots",status:index.available_clubs?"ok":"unavailable",
  clubs:index.available_clubs,player_records:index.player_records,
  note:"Checked weekly; original snapshot remains dated."}};
}
