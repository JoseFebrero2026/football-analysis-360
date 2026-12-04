// FA360 statistical engine. Null means missing, never zero by default.
export const num=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0?x:null;
export const ratio=(n,d,scale=1)=>num(n)!==null&&num(d)!==null&&d>0?n/d*scale:null;
export function teamMetrics(r){
 const a=r?.all||{},g=a.goals||{};
 return {played:num(a.played),wins:num(a.win),draws:num(a.draw),losses:num(a.lose),points:num(r?.points),gf:num(g.for),ga:num(g.against),gf90:ratio(g.for,a.played),ga90:ratio(g.against,a.played),ppg:ratio(r?.points,a.played),winPct:ratio(a.win,a.played,100)};
}
export const playerFields=[["goals","Goles"],["assists","Asistencias"],["shots","Tiros"],["key_passes","Pases clave"],["progressive_passes","Pases progresivos"],["tackles","Entradas"],["interceptions","Intercepciones"],["xg","xG"],["xa","xA"],["passes","Pases"],["accurate_passes","Pases completados"],["duels_won","Duelos ganados"],["recoveries","Recuperaciones"],["shots_on_target","Tiros a puerta"]];
export function validatePlayers(data){
 if(!data||data.schema!=="fa360-players-v1"||typeof data.source!=="string"||!data.source.trim()||typeof data.competition!=="string"||!data.competition.trim()||typeof data.season!=="string"||!data.season.trim()||!/^\d{4}-\d{2}-\d{2}$/.test(data.as_of||"")||!Array.isArray(data.players)||data.players.length>5000)throw Error("Faltan metadatos de fuente, competición, temporada, fecha o jugadores.");
 const seen=new Set();
 for(const p of data.players){
 if(!p||typeof p.id!=="string"||!p.id.trim()||seen.has(p.id)||[p.name,p.team,p.position].some(x=>typeof x!=="string"||!x.trim())||num(p.minutes)===null)throw Error("Jugador inválido o duplicado.");
 seen.add(p.id);
 for(const [k] of playerFields){if(p[k]!=null&&num(p[k])===null)throw Error("Indicador inválido: "+k);}
 }
 return data;
}
export function percentile(value,values){const v=values.filter(x=>num(x)!==null);if(num(value)===null||v.length<5)return null;return 100*(v.filter(x=>x<value).length+0.5*v.filter(x=>x===value).length)/v.length;}
export function playerMetrics(p,cohort){
 return playerFields.map(([key,label])=>{const per90=ratio(p[key],p.minutes,90);const sample=cohort.map(x=>ratio(x[key],x.minutes,90)).filter(x=>x!==null);return {key,label,total:num(p[key]),per90,percentile:percentile(per90,sample),n:sample.length};});
}

export function soccerMatchDataset(match,rows){
 if(!match||typeof match.id!=="string"||!Array.isArray(rows)||!match.home_team?.id||!match.away_team?.id||typeof match.utc_date!=="string")throw Error("Datos del partido incompletos");
 const teamNames=new Map([[match.home_team.id,match.home_team.name],[match.away_team.id,match.away_team.name]]);
 const positions={G:"Portero",D:"Defensa",M:"Centrocampista",F:"Delantero"};
 const players=rows.filter(p=>p?.played===true&&num(p.minutes_played)!==null&&p.minutes_played>0&&teamNames.has(p.team_id)).map(p=>({
 id:p.player_id,name:p.player_name,team:teamNames.get(p.team_id),team_id:p.team_id,position:positions[p.position]||"Sin clasificar",minutes:p.minutes_played,
 goals:num(p.shooting?.goals),assists:num(p.passing?.assists),shots:num(p.shooting?.total_shots),shots_on_target:num(p.shooting?.shots_on_target),
 key_passes:num(p.passing?.key_passes),progressive_passes:null,tackles:num(p.defending?.tackles),interceptions:num(p.defending?.interceptions),
 xg:num(p.shooting?.expected_goals),xa:num(p.shooting?.expected_assists),passes:num(p.passing?.total_passes),accurate_passes:num(p.passing?.accurate_passes),duels_won:num(p.duels?.duel_won),recoveries:num(p.defending?.ball_recoveries)
 }));
 return validatePlayers({schema:"fa360-players-v1",source:"Soccer Data · un partido · "+match.home_team.name+" – "+match.away_team.name,competition:"Indian Super League",season:"2026/27",as_of:match.utc_date.slice(0,10),match_id:match.id,players});
}
