// Shared contract for reviewed match-level player maps. No shots, playing
// minutes, tracking or season aggregates are inferred from the grid cells.
const COMPETITION="IND_1_super-league",SEASON="2026/27";
const IDS=/^[1-9]\d{0,14}$/,HASH=/^[a-f0-9]{64}$/;
const record=v=>v!==null&&typeof v==="object"&&!Array.isArray(v);
const whole=v=>Number.isSafeInteger(v)&&v>=0;
const text=v=>typeof v==="string"&&v.trim().length>0&&v.length<=250&&!/[\u0000-\u001f\u007f]/.test(v);
const providerId=(v,prefix)=>typeof v==="string"&&new RegExp("^"+prefix+"_[A-Za-z0-9]+$").test(v);
const day=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const requireValue=(condition,message)=>{if(!condition)throw Error("Mapas individuales no disponibles: "+message);};
const CLUB_IDS=new Map([
 ["1874","Mohun Bagan Super Giant"],["656","Bengaluru FC"],["504","NorthEast United FC"],
 ["505","Chennaiyin FC"],["498","Kerala Blasters FC"],["496","FC Goa"],["1252","Punjab FC"],
 ["3234","Sporting Club Delhi"],["1102","East Bengal FC"],["1101","Churchill Brothers SC"],
 ["1499","Odisha FC"],["506","Mumbai City FC"],["2354","Inter Kashi"]
]);
const NAMES=new Map([...CLUB_IDS.values()].map(name=>[name,name]));
for(const [alias,name] of [["FC GOA","FC Goa"],["Churchill Brothers","Churchill Brothers SC"],
 ["Inter Kashi FC","Inter Kashi"],["Northeast United FC","NorthEast United FC"]])NAMES.set(alias,name);

/** SC Delhi is an explicit alias of one documented provider ID, never a fuzzy
 * name match. The remaining aliases are exact spellings in the current files. */
export function canonicalPlayerMapTeam(name,providerTeamId){
 // Mohun Bagan SG is the exact provider spelling of one verified club ID only.
 if(name==="Mohun Bagan SG")return providerTeamId==="t_3p0lpu"?"Mohun Bagan Super Giant":null;
 if(name==="SC Delhi")return providerTeamId==="t_2YlYYn"?"Sporting Club Delhi":null;
 return typeof name==="string"?NAMES.get(name)||null:null;
}
function instant(v){
 if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|\+00:00)$/.test(v)||!Number.isFinite(Date.parse(v)))return false;
 const normalized=v.replace(/\+00:00$/,"Z").replace(/(?:\.(\d{1,3}))?Z$/,(all,fraction)=>"."+(fraction||"").padEnd(3,"0")+"Z");
 return new Date(v).toISOString()===normalized;
}
function timestamps(source,matchDate,reviewedOn=null){
 const values=[source.fetchedAt,source.sourceExportedAt];
 requireValue(values.some(value=>value!==null)&&values.every(value=>value===null||instant(value)&&value.slice(0,10)>=matchDate&&(!reviewedOn||value.slice(0,10)<=reviewedOn)),"fechas originales de captura o exportación no acreditadas.");
}
function validateEntry(entry,updatedAt){
 requireValue(record(entry)&&typeof entry.id==="string"&&IDS.test(entry.id)&&providerId(entry.providerMatchId,"m")&&day(entry.date)&&entry.date<=updatedAt,"identidad o fecha del partido no válidas.");
 requireValue(Array.isArray(entry.score)&&entry.score.length===2&&entry.score.every(whole),"marcador de catálogo no válido.");
 const flat="./data/verified/isl-player-action-heatmaps-"+entry.id+".json",nested="./data/verified/player-maps/isl-player-action-heatmaps-"+entry.id+".json";
 requireValue([flat,nested].includes(entry.path)&&typeof entry.sha256==="string"&&HASH.test(entry.sha256),"ruta local o huella del archivo incompatibles.");
 requireValue(Array.isArray(entry.teams)&&entry.teams.length===2&&entry.teams[0]?.side==="home"&&entry.teams[1]?.side==="away","faltan las identidades local y visitante.");
 const teamIds=new Set(),clubIds=new Set();let players=0,actions=0;
 for(const team of entry.teams){
  requireValue(record(team)&&providerId(team.id,"t")&&!teamIds.has(team.id)&&typeof team.islClubId==="string"&&!clubIds.has(team.islClubId)&&CLUB_IDS.get(team.islClubId)===team.name&&text(team.providerName)&&canonicalPlayerMapTeam(team.providerName,team.id)===team.name&&whole(team.players)&&team.players>0&&whole(team.actions),"identidad, alias o cobertura de equipo incompatibles.");
  if(team.name==="Sporting Club Delhi")requireValue(team.id==="t_2YlYYn","el ID acreditado de Sporting Club Delhi no coincide.");
  teamIds.add(team.id);clubIds.add(team.islClubId);players+=team.players;actions+=team.actions;
 }
 requireValue(entry.home===entry.teams[0].name&&entry.away===entry.teams[1].name&&record(entry.coverage)&&entry.coverage.players===players&&entry.coverage.actions===actions&&whole(players)&&whole(actions),"los equipos o totales del partido no coinciden.");
 const p=entry.provenance,kind=entry.path===nested?"reviewed_workflow_normalized_export":"reviewed_original_project_export";
 requireValue(record(p)&&p.provider==="PitchAPI"&&p.kind===kind&&p.sourceUrl==="https://www.indiansuperleague.com/matchcentre/"+entry.id&&day(p.reviewedOn)&&p.reviewedOn>=entry.date&&p.reviewedOn<=updatedAt&&p.auditPath==="./data/audits/isl-player-map-coverage-"+p.reviewedOn+".json","falta la procedencia revisada del archivo.");
 timestamps(p,entry.date,p.reviewedOn);
 return entry;
}

/** Global uniquePlayers is a bounded audit result here. The pipeline checks the
 * exact union against all files; one selected match must never imply that union. */
export function validatePlayerMapCatalog(doc){
 requireValue(record(doc)&&doc.schema==="fa360.isl.player-map-catalog-v1"&&doc.competition===COMPETITION&&doc.season===SEASON&&day(doc.updatedAt)&&typeof doc.scope==="string"&&doc.scope.trim().length>0,"esquema, competición, temporada o alcance incompatibles.");
 requireValue(Array.isArray(doc.matches)&&doc.matches.length>0,"faltan muestras revisadas.");
 const matchIds=new Set(),providerIds=new Set(),clubs=new Map(),providerClubs=new Map();let players=0,actions=0,largest=0;
 for(const entry of doc.matches){
  validateEntry(entry,doc.updatedAt);
  requireValue(!matchIds.has(entry.id)&&!providerIds.has(entry.providerMatchId),"partido duplicado en el catálogo.");
  matchIds.add(entry.id);providerIds.add(entry.providerMatchId);
  for(const team of entry.teams){
   requireValue(!clubs.has(team.islClubId)||clubs.get(team.islClubId)===team.id,"un club oficial está vinculado a distintos IDs del proveedor.");
   requireValue(!providerClubs.has(team.id)||providerClubs.get(team.id)===team.islClubId,"un ID del proveedor está vinculado a distintos clubes.");
   clubs.set(team.islClubId,team.id);providerClubs.set(team.id,team.islClubId);
  }
  players+=entry.coverage.players;actions+=entry.coverage.actions;largest=Math.max(largest,entry.coverage.players);
 }
 const c=doc.coverage;
 requireValue(record(c)&&c.matches===matchIds.size&&c.clubs===clubs.size&&c.playerMatchRecords===players&&c.documentedActions===actions&&whole(players)&&whole(actions)&&whole(c.uniquePlayers)&&c.uniquePlayers>=largest&&c.uniquePlayers<=players,"los totales del catálogo no corresponden a sus muestras.");
 return doc;
}

/** Structural compatibility retained for the historical global valid() helper.
 * Publication and rendering additionally require an exact catalog entry/hash. */
export function validatePlayerMapStructure(doc){
 requireValue(record(doc)&&doc.schema==="fa360.isl.player-action-heatmaps-v1"&&doc.competition===COMPETITION&&doc.season===SEASON&&typeof doc.isl_match_id==="string"&&IDS.test(doc.isl_match_id)&&providerId(doc.pitchapi_match_id,"m")&&day(doc.match_date)&&doc.official_match_url==="https://www.indiansuperleague.com/matchcentre/"+doc.isl_match_id&&doc.measurement==="documented_on_ball_actions","identidad, temporada o medida del archivo incompatibles.");
 const s=doc.source;
 requireValue(record(s)&&s.provider==="PitchAPI"&&s.endpoint_documentation==="https://pitchapi.dev/docs/matches"&&(s.terms===undefined||s.terms==="https://pitchapi.dev/terms")&&(s.permission===undefined||s.permission==="verified")&&(s.verified_on_utc===undefined||day(s.verified_on_utc)&&s.verified_on_utc>=doc.match_date),"procedencia del archivo no acreditada.");
 timestamps({fetchedAt:s.fetched_at??null,sourceExportedAt:s.source_exported_at??null},doc.match_date,s.verified_on_utc||null);
 const g=doc.grid;
 requireValue(record(g)&&g.frame==="acting_ltr"&&g.columns===16&&g.rows===12&&g.field_length_m===105&&g.field_width_m===68&&g.index_origin===0&&JSON.stringify(g.cell_encoding)===JSON.stringify(["x_index","y_index","action_count"]),"marco geométrico incompatible.");
 requireValue(Array.isArray(doc.teams)&&doc.teams.length===2&&doc.teams[0]?.side==="home"&&doc.teams[1]?.side==="away"&&doc.coverage?.matches===1,"faltan los dos equipos del partido.");
 const teamIds=new Set(),teamNames=new Set(),playerIds=new Set();let players=0,actions=0;
 for(const team of doc.teams){
  const name=canonicalPlayerMapTeam(team?.name,team?.pitchapi_team_id);
  requireValue(record(team)&&providerId(team.pitchapi_team_id,"t")&&!teamIds.has(team.pitchapi_team_id)&&name&&!teamNames.has(name)&&whole(team.player_count)&&team.player_count>0&&whole(team.team_actions)&&Array.isArray(team.players)&&team.players.length===team.player_count,"identidad o cobertura de equipo inválida.");
  teamIds.add(team.pitchapi_team_id);teamNames.add(name);let subtotal=0;
  for(const player of team.players){
   requireValue(record(player)&&providerId(player.pitchapi_player_id,"p")&&!playerIds.has(player.pitchapi_player_id)&&text(player.name)&&whole(player.actions)&&(player.shirt_number==null||whole(player.shirt_number))&&Array.isArray(player.cells),"identidad o cobertura de jugador inválida.");
   playerIds.add(player.pitchapi_player_id);let count=0;const cells=new Set();
   for(const cell of player.cells){
    requireValue(Array.isArray(cell)&&cell.length===3&&cell.every(whole)&&cell[0]<16&&cell[1]<12&&!cells.has(cell[0]+":"+cell[1]),"celda fuera del campo, duplicada o no válida.");
    cells.add(cell[0]+":"+cell[1]);count+=cell[2];
   }
   requireValue(whole(count)&&count===player.actions,"las acciones individuales no coinciden con sus celdas.");
   subtotal+=count;players++;
  }
  requireValue(whole(subtotal)&&subtotal===team.team_actions,"las acciones del equipo no coinciden con sus jugadores.");actions+=subtotal;
 }
 requireValue(whole(actions)&&doc.coverage.players_with_grid===players&&doc.coverage.documented_actions===actions,"la cobertura global no coincide con los registros individuales.");
 return doc;
}

export function validatePlayerMapEvidence(doc,entry){
 validateEntry(entry,entry?.provenance?.reviewedOn);
 validatePlayerMapStructure(doc);
 requireValue(doc.isl_match_id===entry.id&&doc.pitchapi_match_id===entry.providerMatchId&&doc.match_date===entry.date&&doc.official_match_url===entry.provenance.sourceUrl,"el archivo corresponde a otro partido.");
 requireValue((doc.source.fetched_at??null)===entry.provenance.fetchedAt&&(doc.source.source_exported_at??null)===entry.provenance.sourceExportedAt&&(!doc.source.verified_on_utc||doc.source.verified_on_utc<=entry.provenance.reviewedOn),"fechas del archivo distintas de la evidencia revisada.");
 for(let i=0;i<2;i++){
  const team=doc.teams[i],expected=entry.teams[i];
  requireValue(team.side===expected.side&&team.pitchapi_team_id===expected.id&&team.name===expected.providerName&&team.player_count===expected.players&&team.team_actions===expected.actions,"equipo, nombre original o recuentos ajenos al catálogo.");
 }
 requireValue(doc.coverage.players_with_grid===entry.coverage.players&&doc.coverage.documented_actions===entry.coverage.actions,"cobertura del archivo distinta del catálogo.");
 return doc;
}

export function playerMapTeam(entry,selected){
 if(!text(selected)||!Array.isArray(entry?.teams))return null;
 return entry.teams.find(team=>canonicalPlayerMapTeam(selected,team.id)===team.name)||null;
}
export function playerMapEntriesForTeam(catalog,selected){
 validatePlayerMapCatalog(catalog);
 return catalog.matches.filter(entry=>playerMapTeam(entry,selected));
}
