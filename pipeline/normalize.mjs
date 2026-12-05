/* FOOTBALL ANALYSIS 360 — parsers and spatial metrics.
 * Source-specific schemas, with no synthetic player events or imaginary coordinates.
 */
import {createHash} from "node:crypto";

export function parseCSV(raw) {
  const rows=[]; let cell="",row=[],quoted=false;
  raw=String(raw||"").replace(/^\uFEFF/,"");
  for(let i=0;i<raw.length;i++){
    const ch=raw[i];
    if(ch==='"' && quoted && raw[i+1]==='"'){cell+='"';i++;continue}
    if(ch==='"'){quoted=!quoted;continue}
    if(ch===","&&!quoted){row.push(cell);cell="";continue}
    if((ch==="\n"||ch==="\r")&&!quoted){
      if(ch==="\r"&&raw[i+1]==="\n")i++;
      row.push(cell);if(row.some(v=>v!==""))rows.push(row);
      cell="";row=[];continue;
    }
    cell+=ch;
  }
  if(cell||row.length){row.push(cell);rows.push(row)}
  const head=(rows.shift()||[]).map(x=>x.trim());
  return rows.map(values=>Object.fromEntries(head.map((k,i)=>[k,values[i]??""])));
}
export function val(x) {
  if(x===undefined||x===null||String(x).trim()==="")return null;
  const n=Number(String(x).trim().replace(",","."));
  return Number.isFinite(n)?n:null;
}
export function dateOK(x) {
  return /^\d{4}-\d\d-\d\d$/.test(String(x||""));
}
const id=(str)=>createHash("sha256").update(str).digest("hex").slice(0,20);
function stable(match,league) {
  return league+"_"+id([league,match.date,match.home,match.away].join("|"));
}
function metric(row,field) {return val(row[field])}
export function normalizeLeague(slug,source,fixtureText,goalsText,updatedAt) {
  const resultRows=parseCSV(source), fixtureRows=parseCSV(fixtureText||""),goalRows=parseCSV(goalsText||"");
  const matches=[],fixtures=[],teamMap=new Map(),scorerMap=new Map(),goals=[];
  const base=(r)=>({
    id:stable(r,slug),league:slug,season:"2026/27",date:r.date,
    time:r.time||null,round:r.gw||null,home:r.home,away:r.away
  });
  for(const row of resultRows){
    if(!dateOK(row.date)||!row.home||!row.away)continue;
    const h=metric(row,"ft_home"),a=metric(row,"ft_away");
    if(h===null||a===null)continue;
    const b=base(row);
    matches.push({...b,home_goals:h,away_goals:a,half_home:metric(row,"ht_home"),half_away:metric(row,"ht_away"),
      stats:{home_shots:metric(row,"home_shots"),away_shots:metric(row,"away_shots"),
        home_target:metric(row,"home_target"),away_target:metric(row,"away_target"),
        home_corners:metric(row,"home_corners"),away_corners:metric(row,"away_corners"),
        home_fouls:metric(row,"home_fouls"),away_fouls:metric(row,"away_fouls"),
        home_yellow:metric(row,"home_yellow"),away_yellow:metric(row,"away_yellow")},
      original_provider:row.source||null});
  }
  for(const row of fixtureRows){
    if(!dateOK(row.date)||!row.home||!row.away)continue;
    fixtures.push(base(row));
  }
  const byId=new Set(matches.map(m=>m.id));
  const finished=matches.sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
  for(const m of finished){
    for(const side of ["home","away"]){
      const team=m[side],goalsFor=m[side+"_goals"],against=m[(side==="home"?"away":"home")+"_goals"];
      const shots=m.stats[side+"_shots"],target=m.stats[side+"_target"],corners=m.stats[side+"_corners"];
      let t=teamMap.get(team);
      if(!t){t={team,league:slug,season:"2026/27",played:0,wins:0,draws:0,losses:0,goals_for:0,goals_against:0,
        shots:0,shots_matches:0,target:0,target_matches:0,corners:0,corners_matches:0,points:0};teamMap.set(team,t)}
      t.played++;t.goals_for+=goalsFor;t.goals_against+=against;
      if(goalsFor>against){t.wins++;t.points+=3}
      else if(goalsFor===against){t.draws++;t.points++}else t.losses++;
      if(shots!==null){t.shots+=shots;t.shots_matches++}
      if(target!==null){t.target+=target;t.target_matches++}
      if(corners!==null){t.corners+=corners;t.corners_matches++}
    }
  }
  for(const r of goalRows){
    if(!dateOK(r.date)||!r.home||!r.away)continue;
    const pair={date:r.date,home:r.home,away:r.away};const matchId=stable(pair,slug);
    if(!byId.has(matchId))continue;
    const scorer=String(r.scorer||"").trim();
    // In many leagues, the dataset lists goal minutes WITHOUT a scorer. Never invent one.
    if(!scorer)continue;
    const g={match_id:matchId,minute:val(r.minute),scorer,team:null,source:"open-matchday",team_verification:"missing_in_source"};
    goals.push(g);
    const key=scorer.toLocaleLowerCase("es");
    const p=scorerMap.get(key)||{name:scorer,team:null,goals:0,club_unknown:true};
    p.goals++;scorerMap.set(key,p);
  }
  return {
    schema:"fa360.league-v1",competition:slug,season:"2026/27",updated_at:updatedAt,
    provenance:{provider:"open-matchday",url:"https://github.com/oladeeayo/open-matchday",
      license:"informational-non-commercial",coverage:"Partial by provider; missing metrics are null",
      attribution:"open-matchday and its upstream providers"},
    coverage:{matches:matches.length,fixtures:fixtures.length,teams:teamMap.size,
      named_goal_events:goals.length,players_identified:scorerMap.size},
    matches:finished,fixtures:fixtures.sort((a,b)=>a.date.localeCompare(b.date)),
    teams:[...teamMap.values()].sort((a,b)=>b.points-a.points||b.goals_for-b.goals_against-a.goals_for+a.goals_against),
    scorers:[...scorerMap.values()].sort((a,b)=>b.goals-a.goals),named_goal_events:goals
  };
}
const eventLoc=(x)=>Array.isArray(x)&&x.length>=2&&x.every((n,i)=>i>=2||typeof n==="number"&&Number.isFinite(n))&&x[0]>=0&&x[0]<=120&&x[1]>=0&&x[1]<=80?[x[0],x[1]]:null;
const laneLabels=["lateral superior","interior superior","central","interior inferior","lateral inferior"];
function lane(y){return Math.min(4,Math.max(0,Math.floor(y/16)))}
const keyPlayer=(p)=>String(p?.id||p?.name||"");
export function spatialSummary(match,events,updatedAt){
  if(!match||!Array.isArray(events)||events.length<30)throw Error("Datos de eventos insuficientes");
  // StatsBomb can retain a stable team ID while retrospectively relabelling a club:
  // 7289 is historical Hyderabad FC (recent metadata says "SC Delhi").
  // Match events are joined by provider team ID, never by a mutable display name.
  const historicalNameById={"7289":"Hyderabad FC","7282":"ATK Mohun Bagan"};
  const participants=[
    {id:match.home_team?.home_team_id??null,source_name:match.home_team?.home_team_name},
    {id:match.away_team?.away_team_id??null,source_name:match.away_team?.away_team_name}
  ].filter(t=>t.source_name);
  const teams=participants.map(t=>historicalNameById[String(t.id)]||t.source_name);
  const per=new Map(),aliasToKey=new Map();
  participants.forEach((spec,i)=>{
    const team=teams[i],key=spec.id!=null?"id:"+String(spec.id):"name:"+spec.source_name;
    const d={team,team_id:spec.id,played_match_id:match.match_id,passes:0,passes_success:0,shots:0,goals:0,xg:0,
      carries:0,ball_actions:0,progressions:0,progression_lanes:[0,0,0,0,0],attacking_third_actions:0,
      attacking_third_lanes:[0,0,0,0,0],heat_grid:Array(96).fill(0),players:[],pass_network:{nodes:[],links:[]}};
    per.set(key,{summary:d,playerMap:new Map(),edgeMap:new Map()});
    aliasToKey.set(spec.source_name,key);aliasToKey.set(team,key);
  });
  for(const e of events){
    const id=e.team?.id,info=per.get(id!=null?"id:"+String(id):"")||per.get(aliasToKey.get(e.team?.name));
    const kind=e.type?.name;
    if(!info||!kind)continue;
    const d=info.summary,loc=eventLoc(e.location);
    const player=e.player;
    let p=null;
    if(player?.name){
      const idp=keyPlayer(player);
      p=info.playerMap.get(idp);
      if(!p){p={id:player.id||null,name:player.name,position:e.position?.name||null,
        passes:0,passes_success:0,receives:0,shots:0,goals:0,xg:0,carries:0,actions:0,
        sample_x:0,sample_y:0,sample_n:0};info.playerMap.set(idp,p)}
      if(!p.position&&e.position?.name)p.position=e.position.name;
    }
    // Touch proxy: events with an explicit on-ball location, not tracking data.
    if(loc&&["Pass","Ball Receipt*","Carry","Shot","Dribble","Miscontrol"].includes(kind)){
      d.ball_actions++;const xbin=Math.min(11,Math.floor(loc[0]/10)),ybin=Math.min(7,Math.floor(loc[1]/10));
      d.heat_grid[ybin*12+xbin]++;
      if(loc[0]>=80){d.attacking_third_actions++;d.attacking_third_lanes[lane(loc[1])]++}
      if(p){p.actions++;p.sample_x+=loc[0];p.sample_y+=loc[1];p.sample_n++}
    }
    if(kind==="Pass"){
      d.passes++;if(p)p.passes++;
      const completed=!e.pass?.outcome;
      if(completed){d.passes_success++;if(p)p.passes_success++}
      const destination=eventLoc(e.pass?.end_location);
      if(completed&&loc&&destination&&destination[0]-loc[0]>=10 &&loc[0]>=40){
        d.progressions++;d.progression_lanes[lane((loc[1]+destination[1])/2)]++;
      }
      const target=e.pass?.recipient;
      if(completed&&p&&target?.name){
        const recipientId=keyPlayer(target);
        let rec=info.playerMap.get(recipientId);
        if(!rec){rec={id:target.id||null,name:target.name,position:null,passes:0,passes_success:0,
            receives:0,shots:0,goals:0,xg:0,carries:0,actions:0,sample_x:0,sample_y:0,sample_n:0};
          info.playerMap.set(recipientId,rec)}
        rec.receives++;
        const from=keyPlayer(player),edge=from+"|"+recipientId;
        info.edgeMap.set(edge,(info.edgeMap.get(edge)||0)+1);
      }
    }
    if(kind==="Carry"){
      d.carries++;if(p)p.carries++;
      const end=eventLoc(e.carry?.end_location);
      if(loc&&end&&end[0]-loc[0]>=5&&loc[0]>=40){d.progressions++;d.progression_lanes[lane((loc[1]+end[1])/2)]++}
    }
    if(kind==="Shot"){
      d.shots++;if(p)p.shots++;
      const xg=val(e.shot?.statsbomb_xg);
      if(xg!==null){d.xg+=xg;if(p)p.xg+=xg}
      if(e.shot?.outcome?.name==="Goal"){d.goals++;if(p)p.goals++}
    }
  }
  const out=[];
  for(const [team,{summary:d,playerMap,edgeMap}] of per){
    const players=[...playerMap.values()].map(p=>{
      const {sample_x,sample_y,sample_n,...rest}=p;
      return {...rest,mean_location:sample_n?[Number((sample_x/sample_n).toFixed(1)),Number((sample_y/sample_n).toFixed(1))]:null,
        xg:Number(rest.xg.toFixed(3))};
    }).sort((a,b)=>b.actions-a.actions||b.passes-a.passes);
    const edges=[...edgeMap.entries()].map(([key,count])=>{
      const [from,to]=key.split("|");return {from,to,passes:count}
    }).sort((a,b)=>b.passes-a.passes).slice(0,100);
    d.xg=Number(d.xg.toFixed(3));
    d.players=players;d.pass_network={nodes:players.filter(p=>p.mean_location).slice(0,25).map(p=>({
      id:String(p.id||p.name),name:p.name,position:p.position,location:p.mean_location,actions:p.actions,passes:p.passes
    })),links:edges};
    d.progression_lanes=d.progression_lanes.map((count,i)=>({lane:i,label:laneLabels[i],count,
      fraction:d.progressions?Number((count/d.progressions).toFixed(4)):null}));
    d.attacking_third_lanes=d.attacking_third_lanes.map((count,i)=>({lane:i,label:laneLabels[i],count,
      fraction:d.attacking_third_actions?Number((count/d.attacking_third_actions).toFixed(4)):null}));
    out.push(d);
  }
  return {schema:"fa360.spatial-events-v1",competition:"IND_1_super-league",season:"2021/22",updated_at:updatedAt,
    match:{source_match_id:match.match_id,date:match.match_date,home:teams[0],away:teams[1],
      home_team_id:participants[0]?.id??null,away_team_id:participants[1]?.id??null,
      source_home_team_name:participants[0]?.source_name||null,source_away_team_name:participants[1]?.source_name||null,
      identity_version:2,home_score:match.home_score,away_score:match.away_score},
    provenance:{provider:"StatsBomb Open Data / Hudl",license:"Open Data terms - research with attribution",
      url:"https://github.com/hudl/open-data",raw_events_url:"https://raw.githubusercontent.com/hudl/open-data/master/data/events/"+match.match_id+".json",
      coordinate_system:"StatsBomb 120x80, attacking orientation provider-defined",
      metric_definition:"Progressive on-ball events: passes +10m or carries +5m in opponent 2/3 (x>=40); not a tracking model",
      method:"Team events linked by stable StatsBomb team ID, not mutable team name; selected on-ball actions, not tracking. Network counts completed passes only.",
      historical_name_rule:"Source team ID 7289 => Hyderabad FC in 2021/22; 7282 => ATK Mohun Bagan; preserves source names in match metadata.",
      attribution:"StatsBomb (Hudl), credit and logo when publishing"},
    teams:out,events_read:events.length};
}
