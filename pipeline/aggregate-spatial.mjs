/* FOOTBALL ANALYSIS 360 — Historical team-season spatial aggregation
 * Combines only source-tagged StatsBomb event-derived match summaries.
 * This is not tracking, does not infer a player's minutes and never mixes seasons.
 */
const numbers=["passes","passes_success","shots","goals","xg","carries","ball_actions","progressions","attacking_third_actions"];
const playerNumbers=["passes","passes_success","receives","shots","goals","xg","carries","actions"];
const safe=(x)=>typeof x==="number"&&Number.isFinite(x)?x:0;
const round=(x,places=3)=>Number(x.toFixed(places));
const lanes=["lateral superior","interior superior","central","interior inferior","lateral inferior"];
const init=team=>({
 team,season:"2021/22",matches:0,passes:0,passes_success:0,shots:0,goals:0,xg:0,carries:0,
 ball_actions:0,progressions:0,attacking_third_actions:0,
 progression_lanes:Array.from({length:5},(_,i)=>({lane:i,label:lanes[i],count:0})),
 attacking_third_lanes:Array.from({length:5},(_,i)=>({lane:i,label:lanes[i],count:0})),
 heat_grid:Array(96).fill(0),players:[],pass_network:{nodes:[],links:[]}
});
export function aggregateSpatialMatches(dossiers,updatedAt){
 if(!Array.isArray(dossiers))throw Error("Expected source-tagged match dossiers");
 const teams=new Map(),seen=new Set(),provenance=[];
 for(const d of dossiers){
  if(d?.schema!=="fa360.spatial-events-v1"||d?.season!=="2021/22"||!d.match?.source_match_id)continue;
  const matchId=String(d.match.source_match_id);
  if(seen.has(matchId))continue;seen.add(matchId);
  if(d.provenance?.provider&&!provenance.includes(d.provenance.provider))provenance.push(d.provenance.provider);
  for(const entry of d.teams||[]){
   if(!entry.team)continue;
   if(!teams.has(entry.team)){
    teams.set(entry.team,{report:init(entry.team),playerMap:new Map(),edgeMap:new Map()});
   }
   const {report,playerMap,edgeMap}=teams.get(entry.team);
   report.matches++;
   for(const k of numbers)report[k]+=safe(entry[k]);
   for(let i=0;i<96;i++)report.heat_grid[i]+=safe(entry.heat_grid?.[i]);
   for(let i=0;i<5;i++){
    report.progression_lanes[i].count+=safe(entry.progression_lanes?.[i]?.count);
    report.attacking_third_lanes[i].count+=safe(entry.attacking_third_lanes?.[i]?.count);
   }
   for(const p of entry.players||[]){
    const id=String(p.id??p.name??"").trim();if(!id)continue;
    let acc=playerMap.get(id);
    if(!acc){
     acc={id,name:p.name||"No identificado",position:p.position||null,
       passes:0,passes_success:0,receives:0,shots:0,goals:0,xg:0,carries:0,actions:0,
       matches_with_events:0,weight:0,xSum:0,ySum:0};
     playerMap.set(id,acc);
    }
    acc.matches_with_events++;
    if(!acc.position&&p.position)acc.position=p.position;
    for(const k of playerNumbers)acc[k]+=safe(p[k]);
    if(Array.isArray(p.mean_location)&&p.mean_location.length===2){
     const n=safe(p.actions);
     acc.xSum+=safe(p.mean_location[0])*n;
     acc.ySum+=safe(p.mean_location[1])*n;
     acc.weight+=n;
    }
   }
   for(const link of entry.pass_network?.links||[]){
    const from=String(link.from||""),to=String(link.to||"");
    const count=safe(link.passes);
    if(!from||!to||!count)continue;
    const edge=from+"|"+to;
    edgeMap.set(edge,(edgeMap.get(edge)||0)+count);
   }
  }
 }
 const aggregated=[...teams.values()].map(({report:d,playerMap,edgeMap})=>{
  d.xg=round(d.xg);
  for(const k of ["progression_lanes","attacking_third_lanes"]){
   const sum=d[k].reduce((s,x)=>s+x.count,0);
   d[k]=d[k].map(r=>({...r,fraction:sum?round(r.count/sum,4):null}));
  }
  d.players=[...playerMap.values()].map(p=>{
   const {xSum,ySum,weight,...rest}=p;
   return {...rest,xg:round(rest.xg),
    mean_location:weight>0?[round(xSum/weight,1),round(ySum/weight,1)]:null};
  }).sort((a,b)=>b.actions-a.actions||b.passes-a.passes);
  const known=new Set(d.players.map(p=>String(p.id)));
  const links=[...edgeMap.entries()].map(([key,passes])=>{
   const [from,to]=key.split("|");return {from,to,passes}
  }).filter(x=>known.has(x.from)&&known.has(x.to)).sort((a,b)=>b.passes-a.passes);
  d.pass_network={
   nodes:d.players.filter(p=>p.mean_location).slice(0,30).map(p=>({
    id:String(p.id),name:p.name,position:p.position,location:p.mean_location,actions:p.actions,passes:p.passes
   })),
   links:links.slice(0,110)
  };
  return d;
 }).sort((a,b)=>b.matches-a.matches||a.team.localeCompare(b.team));
 return {
  schema:"fa360.spatial-season-summary-v1",
  competition:"IND_1_super-league",season:"2021/22",
  updated_at:updatedAt,source_matches:seen.size,clubs:aggregated.length,
  players_with_events:aggregated.reduce((n,t)=>n+t.players.length,0),
  teams:aggregated,
  provenance:{
   provider:provenance.join(" / ")||"StatsBomb Open Data / Hudl",
   url:"https://github.com/hudl/open-data",attribution:"StatsBomb",
   event_coordinates:"StatsBomb 120×80; attacking orientation by event provider",
   interpretation:"Match event actions only; not GPS, not distance covered, not current 2026/27. Player actions are a proxy, not player minutes.",
   network_caveat:"Network aggregates top 100 complete-pass edges from each match; sampling and substitutions affect counts.",
   season_scope:"Only matches imported; coverage per team is listed."
  }
 };
}
