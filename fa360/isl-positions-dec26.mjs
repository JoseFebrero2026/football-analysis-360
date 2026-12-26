// ISL 2026/27 · Revisión de plantillas del 26/12, independiente del corte estadístico.
// https://github.com/JoseFebrero2026/football-analysis-360/issues/8#issuecomment-8091291256
// Un puesto de plantilla no acredita el rol ni los minutos tácticos.
const day='2026-12-26',season='2026/27',site='https://www.indiansuperleague.com';
const entries=new Map();
for(const [club,slug,groups] of [
 ['498','498-kerala-blasters-fc-profile',{GK:[3997, 70538]}],
 ['506','506-mumbai-city-fc-profile',{GK:[10682, 162826]}],
 ['656','656-bengaluru-fc-profile',{GK:[13370],DEF:[226390]}],
 ['1101','1101-churchill-brothers-sc-profile',{GK:[35066, 162932],DEF:[176164, 233748]}],
 ['1102','1102-east-bengal-fc-profile',{GK:[35200],MID:[69065]}],
 ['1252','1252-punjab-fc-profile',{GK:[35236, 144516]}],
 ['505','505-chennaiyin-fc-profile',{GK:[55648, 63455],FWD:[163104]}],
 ['2354','2354-inter-kashi-fc-profile',{GK:[68805],MID:[163102]}],
 ['1499','1499-odisha-fc-profile',{GK:[157109]}],
 ['496','496-fc-goa-profile',{GK:[162980]}],
 ['3234','3234-sporting-club-delhi-profile',{GK:[176157]}],
 ['504','504-northeast-united-fc-profile',{DEF:[69571, 175575]}]
]){
 for(const [value,ids] of Object.entries(groups))for(const id of ids)
  entries.set(club+'/'+id,{value,season,checked_at:day,source_url:site+'/clubs/'+slug+'/squad'});
}
// Perfil más acta del 18 de octubre. Acredita el puesto de temporada, no la inscripción actual.
entries.set('1101/233514',{value:'FWD',season,checked_at:day,source_url:site+'/players/forward-233514-john-okoli-profile'});
export function reviewedPosition(p){
 const entry=entries.get(p.club_id+'/'+p.isl_player_id);return entry&&{...entry};
}
export function withReviewedPositions(doc,asOf=Date.now()){
 if(doc.season!==season||doc.competition!=='IND_1_super-league'||doc.snapshot_date!=='2026-12-25'||asOf<Date.parse(day))return doc;
 const players=doc.players.map(p=>{
  const pos=reviewedPosition(p);
  if(p.position||!pos)return p;
  const profile=p.isl_player_id==='233514';
  if(profile&&p.profile_url!==pos.source_url)return p;
  return {...p,position:{...pos},position_evidence:{
   ...pos,matched_on:['season','isl_club_id','isl_player_id'],
   evidence_origin:profile?'official_profile_and_match':'official_squad',
   ...(profile?{match_url:site+'/matchcentre/194643'}:{})
  }};
 });
 return {...doc,players};
}
