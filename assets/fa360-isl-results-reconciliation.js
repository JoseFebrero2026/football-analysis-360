(function(root){"use strict";
function reconcile(doc,patch){
 const league="IND_1_super-league",season="2026/27",cut="2026-12-05",bad=reason=>({ok:false,reason,records:[],teams:{}}),num=x=>Number.isSafeInteger(x)&&x>=0;
 if(doc?.schema!=="fa360.league-v1"||doc.competition!==league||doc.season!==season||!Array.isArray(doc.matches)||patch?.schema!=="fa360.isl-results-reconciliation-v1"||patch.competition!==league||patch.season!==season||patch.cutoff!==cut||patch.standing_source!=="https://www.indiansuperleague.com/"||!Array.isArray(patch.teams)||patch.teams.length!==13||!Array.isArray(patch.additions))return bad("Identidad de datos incompatible");
 const expected=new Map(patch.teams.map(t=>[t.team,t]));if(expected.size!==13||patch.teams.some(t=>!t.team||!num(t.played)||!num(t.points)||!Number.isSafeInteger(t.goal_difference)))return bad("Clasificación incompleta");
 const games=new Map(),key=m=>JSON.stringify([m.date,m.home,m.away]),valid=m=>m&&m.league===league&&m.season===season&&/^\d{4}-\d{2}-\d{2}$/.test(m.date)&&expected.has(m.home)&&expected.has(m.away)&&m.home!==m.away&&num(m.home_goals)&&num(m.away_goals);
 let later=0,added=0;
 for(const m of doc.matches){if(!valid(m))return bad("Registro incompatible en el almacén");if(m.date>cut){later++;continue}const k=key(m);if(games.has(k))return bad("Partido duplicado en el almacén");games.set(k,m)}
 for(const m of patch.additions){if(!valid(m)||m.date>cut||m.status!=="FT"||!m.source_url?.startsWith("https://www.indiansuperleague.com/"))return bad("Suplemento sin fuente válida");const k=key(m),old=games.get(k);if(old){if(old.home_goals!==m.home_goals||old.away_goals!==m.away_goals)return bad("Marcador en conflicto");continue}games.set(k,{...m,source:"official-supplement"});added++}
 const records=[...games.values()].sort((a,b)=>a.date.localeCompare(b.date)),teams=Object.create(null);
 for(const t of patch.teams){const rows=records.filter(m=>m.home===t.team||m.away===t.team);let gf=0,ga=0,w=0,d=0;for(const m of rows){const home=m.home===t.team,f=home?m.home_goals:m.away_goals,a=home?m.away_goals:m.home_goals;gf+=f;ga+=a;w+=Number(f>a);d+=Number(f===a)}const points=3*w+d;if(rows.length!==t.played||gf-ga!==t.goal_difference||points!==t.points)return bad("Descuadre con tabla oficial: "+t.team);teams[t.team]={rows,played:rows.length,gf,ga,wins:w,draws:d,losses:rows.length-w-d,points,position:t.position}}
 return {ok:true,cut,records,teams,added,later,reason:"Partidos, diferencia de goles y puntos coinciden con la portada oficial ISL al cierre del 05/12/2026."};
}
const api=Object.freeze({reconcile});if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360ISLResults=api;
})(typeof globalThis!=="undefined"?globalThis:this);
