// FA360 statistical engine. Null means missing, never zero by default.
export const num=x=>typeof x==="number"&&Number.isFinite(x)&&x>=0?x:null;
export const ratio=(n,d,scale=1)=>num(n)!==null&&num(d)!==null&&d>0?n/d*scale:null;
export function teamMetrics(r){
 const a=r?.all||{},g=a.goals||{};
 return {played:num(a.played),wins:num(a.win),draws:num(a.draw),losses:num(a.lose),points:num(r?.points),gf:num(g.for),ga:num(g.against),gf90:ratio(g.for,a.played),ga90:ratio(g.against,a.played),ppg:ratio(r?.points,a.played),winPct:ratio(a.win,a.played,100)};
}
export const playerFields=[["goals","Goles"],["assists","Asistencias"],["shots","Tiros"],["key_passes","Pases clave"],["progressive_passes","Pases progresivos"],["tackles","Entradas"],["interceptions","Intercepciones"],["xg","xG"],["xa","xA"]];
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
