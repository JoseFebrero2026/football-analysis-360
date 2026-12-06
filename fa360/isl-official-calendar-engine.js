// Calendario oficial ISL 2025/26: 14 clubes, una vuelta, 91 cruces.
export const ISL_2526_REFERENCE=Object.freeze({
 season:"2025/2026",leagueId:"l_1qpFVw",expected:91,checkedOn:"2026-12-06",
 sources:Object.freeze([
 {label:"AIFF · anuncio oficial de calendario (07/02/2026)",url:"https://www.the-aiff.com/index.php/article/isl-2025-26-fixtures-announced"},
 {label:"ISL · formato de competición (17/02/2026)",url:"https://www.indiansuperleague.com/press-releases/indian-super-league-2025-26-key-facts-and-figures"},
 {label:"RSSSF · clasificación final de 2025/26",url:"https://www.rsssf.org/tablesi/india2026.html"}])
});
const clubs=[
 ["East Bengal FC",["East Bengal","East Bengal SC"]],
 ["Mohun Bagan Super Giant",["Mohun Bagan SG"]],
 ["Mumbai City FC",["Mumbai City"]],
 ["Bengaluru FC",["Bengaluru"]],
 ["Jamshedpur FC",["Jamshedpur"]],
 ["Punjab FC",[]],
 ["FC Goa",[]],
 ["Kerala Blasters FC",["Kerala Blasters"]],
 ["NorthEast United FC",["North East United FC","NorthEast United","North East United"]],
 ["Inter Kashi FC",["Inter Kashi"]],
 ["Odisha FC",["Odisha"]],
 ["Sporting Club Delhi",["SC Delhi"]],
 ["Chennaiyin FC",["Chennaiyin"]],
 ["Mohammedan SC",["Mohammedan Sporting Club","Mohammedan Sporting"]]
];
export const OFFICIAL_CLUBS=Object.freeze(clubs.map(c=>c[0]));
const norm=s=>typeof s==="string"?s.normalize("NFKC").trim().toLowerCase().replace(/\s+/g," "):"";
const labels=new Map(clubs.flatMap(([n,a])=>[n,...a].map(x=>[norm(x),n])));
export const officialClubName=value=>labels.get(norm(value))||null;
const text=v=>typeof v==="string"&&v.trim().length>0;
const key=(a,b)=>JSON.stringify([a,b].sort());
const expected=OFFICIAL_CLUBS.flatMap((a,i)=>OFFICIAL_CLUBS.slice(i+1).map(b=>({a,b,key:key(a,b)})));
export function reconcileOfficialCalendar(matches,season){
 if(season!==ISL_2526_REFERENCE.season)return null;
 if(!Array.isArray(matches))throw Error("Calendario no válido.");
 const ids=new Map(),names=new Map(),issues=[],seen=new Set(),rows=[];
 for(const m of matches){
  const id=m?.match_id;
  if(!text(id)||seen.has(id)||m.status!=="finished"||m.season!==undefined&&m.season!==season||m.league_id!==undefined&&m.league_id!==ISL_2526_REFERENCE.leagueId){issues.push({id:id||"N/D",reason:"ID duplicado, estado o ámbito incompatible."});continue}
  seen.add(id);
  const a=labels.get(norm(m.home_team_name)),b=labels.get(norm(m.away_team_name)),x=m.home_team_id,y=m.away_team_id;
  if(!a||!b||a===b||!text(x)||!text(y)||x===y){issues.push({id,reason:"Identidad de club no resuelta: "+String(m.home_team_name||x||"?")+" / "+String(m.away_team_name||y||"?")});continue}
  for(const [club,tid] of [[a,x],[b,y]]){
   if(!ids.has(tid))ids.set(tid,new Set());ids.get(tid).add(club);
   if(!names.has(club))names.set(club,new Set());names.get(club).add(tid);
  }
  rows.push({id,a,b,x,y});
 }
 const counts=new Map();
 for(const r of rows){
  if(ids.get(r.x).size!==1||ids.get(r.y).size!==1||names.get(r.a).size!==1||names.get(r.b).size!==1){issues.push({id:r.id,reason:"Cruce excluido: correspondencia nombre-ID ambigua."});continue}
  const k=key(r.a,r.b);if(!counts.has(k))counts.set(k,[]);counts.get(k).push(r.id);
 }
 const duplicates=expected.filter(r=>(counts.get(r.key)?.length||0)>1).map(r=>({home:r.a,away:r.b,ids:counts.get(r.key)}));
 const missing=expected.filter(r=>!counts.has(r.key)).map(r=>({clubA:r.a,clubB:r.b}));
 const clubRows=OFFICIAL_CLUBS.map(club=>({club,expected:13,located:expected.filter(r=>(r.a===club||r.b===club)&&counts.has(r.key)).length}));
 const pairs=expected.map(r=>({clubA:r.a,clubB:r.b,ids:[...(counts.get(r.key)||[])]}));
 return {reference:ISL_2526_REFERENCE,stored:matches.length,located:counts.size,missing,duplicates,issues,clubs:clubRows,pairs,
 clean:issues.length===0&&duplicates.length===0,complete:counts.size===91&&issues.length===0&&duplicates.length===0};
}
