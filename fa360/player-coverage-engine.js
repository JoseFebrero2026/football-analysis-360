// FA360: cobertura de partidos almacenados, nunca del calendario oficial.
import {METRICS} from "./player-season-engine.js";
import {observeMetric} from "./player-comparison-policy.js";
const TYPES=["players","advancedPlayers","heatmaps"];
export function inspectMatch(match,blocks,rows){
 if(!match?.match_id||!Array.isArray(blocks)||!Array.isArray(rows))throw Error("Lectura de partido no válida.");
 const data=new Map();
 for(const b of blocks){if(b.match_id!==match.match_id||data.has(b.data_type))throw Error("Bloque ajeno o duplicado.");data.set(b.data_type,b.payload)}
 if(rows.some(r=>r.matchId!==match.match_id||![match.home_team_id,match.away_team_id].includes(r.teamId)))throw Error("Registro individual ajeno al partido.");
 const positive=rows.filter(r=>Number.isFinite(r.minutes)&&r.minutes>0),clubs=new Set(positive.map(r=>r.teamId));
 const usable=positive.filter(r=>METRICS.some(m=>Number.isFinite(r.metrics?.[m.key])&&r.metrics[m.key]>=0&&typeof r.metricDefinitions?.[m.key]==="string"));
 return {id:match.match_id,read:true,home:match.home_team_name||match.home_team_id,away:match.away_team_name||match.away_team_id,blocks:Object.fromEntries(TYPES.map(k=>[k,data.has(k)])),rows:rows.length,positive:positive.length,usable:usable.length,bothTeams:clubs.has(match.home_team_id)&&clubs.has(match.away_team_id),heatRows:positive.filter(r=>r.heatmapAvailable).length};
}
export function failedMatch(match){
 return {id:match.match_id,read:false,home:match.home_team_name||match.home_team_id,away:match.away_team_name||match.away_team_id,blocks:null,rows:null,positive:null,usable:null,bothTeams:null,heatRows:null};
}
export function summarizeCoverage(matches,reports,players=null){
 if(!Array.isArray(matches)||!Array.isArray(reports)||players!==null&&!Array.isArray(players))throw Error("Cobertura no válida.");
 const expected=new Set(matches.map(m=>m.match_id)),seen=new Set();
 if(expected.size!==matches.length)throw Error("Calendario duplicado.");
 for(const r of reports){if(!expected.has(r.id)||seen.has(r.id))throw Error("Auditoría duplicada o ajena al calendario.");seen.add(r.id)}
 const read=reports.filter(r=>r.read);
 return {stored:matches.length,processed:reports.length,read:read.length,failed:reports.length-read.length,unprocessed:matches.length-reports.length,
 withMinutes:read.filter(r=>r.positive>0).length,bothTeams:read.filter(r=>r.bothTeams).length,withMetrics:read.filter(r=>r.usable>0).length,
 withHeatBlocks:read.filter(r=>r.blocks.heatmaps).length,withHeatRows:read.filter(r=>r.heatRows>0).length,
 playerRows:read.reduce((s,r)=>s+r.rows,0),positiveRows:read.reduce((s,r)=>s+r.positive,0),players:players===null?null:players.length,
 metrics:players===null?null:METRICS.map(m=>({key:m.key,label:m.label,available:players.filter(p=>observeMetric(p,m.key).value!==null).length})),
 reports:[...reports].sort((a,b)=>a.id.localeCompare(b.id))};
}
