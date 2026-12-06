const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
const root=document.getElementById("publicKpis"),status=document.getElementById("publicStatus");
const valid=n=>Number.isSafeInteger(n)&&n>=0;
function card(label,value){const c=document.createElement("div");c.className="kpi";const n=document.createElement("strong"),s=document.createElement("span");n.textContent=value==null?"N/D":value.toLocaleString("es-ES");s.textContent=label;c.append(n,s);root.append(c)}
async function get(path){const r=await fetch(ROOT+path,{cache:"no-cache"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
async function init(){
 const results=await Promise.allSettled([get("live/players/index.json"),get("historic/isl-2021-22/index.json")]);
 const roster=results[0].status==="fulfilled"?results[0].value:null,history=results[1].status==="fulfilled"?results[1].value:null;
 const r=roster?.schema==="fa360.player-roster-index-v1"&&Array.isArray(roster.teams)&&valid(roster.player_records)&&valid(roster.available_clubs)&&roster.teams.length===roster.available_clubs?roster:null;
 const h=history?.schema==="fa360.spatial-catalog-v1"&&history.season==="2021/22"&&Array.isArray(history.matches)&&valid(history.available_matches)&&valid(history.events_total)&&valid(history.player_season_records)&&history.matches.length===history.available_matches?history:null;
 card("Registros de plantilla",r?.player_records);card("Clubes con instantánea",r?.available_clubs);card("Partidos históricos ISL",h?.available_matches);card("Eventos históricos ISL",h?.events_total);card("Registros jugador-temporada históricos",h?.player_season_records);
 status.textContent=(r?"Plantillas: "+String(r.checked_at||"fecha N/D"):"Índice de plantillas no disponible")+". "+(h?"Archivo espacial: "+String(h.updated_at||"fecha N/D"):"Índice de eventos no disponible")+". Las cifras describen los índices, no una auditoría de la base privada.";
}
init().catch(()=>{status.textContent="No se pudo consultar la cobertura pública."});
