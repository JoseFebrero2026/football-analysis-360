// FA360 · Club navigation for the current ISL study catalog. Names are joined
// through this explicit registry, never through fuzzy spelling or player IDs.
import {validateMatchStudyCatalog} from "./match-study-catalog.js?v=20261210-team-study";

const COMPETITION="IND_1_super-league",SEASON="2026/27";
// Current 13-club vocabulary used by the results and video catalogs. Historical
// clubs and names from other competitions are deliberately not inferred here.
const CLUBS=Object.freeze([
 "FC Goa","Kerala Blasters FC","Odisha FC","Punjab FC","Inter Kashi",
 "NorthEast United FC","Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC",
 "Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"
]);
const NAMES=new Map(CLUBS.map(name=>[name,name]));
for(const [alias,name] of [["FC GOA","FC Goa"],["Churchill Brothers","Churchill Brothers SC"],["Inter Kashi FC","Inter Kashi"]])NAMES.set(alias,name);
const SELECTOR_NAMES=new Map([["FC Goa","FC GOA"],["Churchill Brothers SC","Churchill Brothers"],["Inter Kashi","Inter Kashi"]]);
const ORIGINS=Object.freeze({
 "piloto-isl":{page:"./piloto-isl.html",hash:"actual",label:"← Volver a ISL Piloto"},
 rival:{page:"./demo-csu5.html",hash:"rival",label:"← Volver al análisis del rival"}
});
const ID=/^[1-9]\d{0,14}$/;
const requireValue=(condition,message)=>{if(!condition)throw Error("Contexto del estudio no disponible: "+message);};

/** Only the documented names and UI aliases are accepted. Whitespace, case,
 * abbreviations and other near-matches are not silently normalized. */
export function canonicalStudyTeam(name){
 return typeof name==="string"&&name.length<=150?NAMES.get(name)||null:null;
}

function originDefinition(origin){
 return typeof origin==="string"&&Object.hasOwn(ORIGINS,origin)?ORIGINS[origin]:null;
}
function participants(entry){
 if(!entry||typeof entry!=="object"||Array.isArray(entry)||
  entry.competition!==undefined&&entry.competition!==COMPETITION||
  entry.season!==undefined&&entry.season!==SEASON)return null;
 const home=canonicalStudyTeam(entry.home),away=canonicalStudyTeam(entry.away);
 return home&&away&&home!==away?{home,away}:null;
}
function hasTeam(entry,team){
 const clubs=participants(entry);
 return !!clubs&&(clubs.home===team||clubs.away===team);
}

/** Scope is explicit: changing competition or season never falls back to Goa
 * or to this catalog's default. Invalid catalogs throw for the caller's retry UI. */
export function selectTeamStudies(catalog,{team,competition,season}={}){
 validateMatchStudyCatalog(catalog);
 const canonical=canonicalStudyTeam(team),empty=reason=>({team:canonical,matches:[],reason});
 if(competition!==COMPETITION||season!==SEASON)return empty("N/D · Los estudios disponibles corresponden a la ISL 2026/27.");
 if(!canonical)return empty("Selecciona un equipo reconocido de la ISL.");
 const matches=catalog.matches.filter(entry=>hasTeam(entry,canonical));
 return {team:canonical,matches,reason:matches.length?null:"N/D · No hay estudios de partido validados para "+canonical+" en este catálogo."};
}

/** An entry passed independently must still meet the complete catalog-entry
 * contract. Its source paths cannot become arbitrary external destinations. */
function validateEntry(entry){
 requireValue(entry&&typeof entry==="object"&&!Array.isArray(entry),"falta la ficha del partido.");
 validateMatchStudyCatalog({schema:"fa360.isl.match-study-catalog-v1",competition:COMPETITION,season:SEASON,
  updatedAt:entry.date,defaultMatchId:entry.id,matches:[entry]});
 requireValue(participants(entry),"los equipos o el ámbito del partido no corresponden a este registro ISL.");
 return entry;
}

/** New club context has its own namespaced query parameters. The player
 * comparison's from/compare/metric parameters are neither read nor generated. */
export function buildTeamStudyLink(entry,team,origin){
 validateEntry(entry);
 const canonical=canonicalStudyTeam(team);
 requireValue(canonical&&hasTeam(entry,canonical),"el club seleccionado no participa en el partido.");
 requireValue(originDefinition(origin),"origen no permitido.");
 const query=new URLSearchParams({match:entry.id,studyTeam:canonical,studyFrom:origin});
 return "./estudio-partido.html?"+query.toString();
}

/** All documented team fixtures remain accessible without an advanced study. */
export function buildTeamMatchListLink(team,origin){
 const canonical=canonicalStudyTeam(team);
 requireValue(canonical,"selecciona un club reconocido de la ISL.");
 requireValue(originDefinition(origin),"origen no permitido.");
 return "./estudio-partido.html?"+new URLSearchParams({studyTeam:canonical,studyFrom:origin}).toString();
}

function teamReturnContext(team,origin){
 const definition=originDefinition(origin),selectorName=SELECTOR_NAMES.get(team)||team;
 const returnQuery=new URLSearchParams({team:selectorName});
 return {team,origin,href:definition.page+"?"+returnQuery.toString()+"#"+definition.hash,label:definition.label+" · "+team};
}

/** The team filter and its optional return route are independent of match
 * selection and advanced-data coverage. The match UI validates its own ID. */
export function readStudyTeamRoute(search){
 const empty={team:null,returnContext:null,invalid:false,notice:null};
 const invalid=()=>({...empty,invalid:true,notice:"El contexto de equipo del enlace no es válido. Puedes elegir un club de la ISL."});
 if(typeof search!=="string"||search.length>4096||/[\u0000-\u001f\u007f]/.test(search)||/%(?![0-9a-f]{2})/i.test(search))return invalid();
 try{
  decodeURIComponent(search.replace(/\+/g," "));
  const query=new URLSearchParams(search),teams=query.getAll("studyTeam"),origins=query.getAll("studyFrom");
  if(!teams.length&&!origins.length)return empty;
  if(teams.length!==1||origins.length>1)return invalid();
  const team=canonicalStudyTeam(teams[0]);
  if(!team||origins.length&&!originDefinition(origins[0]))return invalid();
  return {...empty,team,returnContext:origins.length?teamReturnContext(team,origins[0]):null};
 }catch{return invalid();}
}

function parse(search){
 if(typeof search!=="string"||search.length>4096||/[\u0000-\u001f\u007f]/.test(search)||/%(?![0-9a-f]{2})/i.test(search))return null;
 try{
  // URLSearchParams otherwise tolerates malformed UTF-8 percent sequences.
  decodeURIComponent(search.replace(/\+/g," "));
  const query=new URLSearchParams(search),values={};
  for(const name of ["match","studyTeam","studyFrom"]){
   const all=query.getAll(name);
   if(all.length!==1)return null;
   values[name]=all[0];
  }
  if(!ID.test(values.match)||!canonicalStudyTeam(values.studyTeam)||!originDefinition(values.studyFrom))return null;
  return values;
 }catch{return null;}
}

/** The origin club may differ from the newly selected match, so the return link
 * survives browsing the catalog. It must still have evidence somewhere in this
 * catalog; the page only focuses its team filter when that club participates. */
export function readTeamStudyContext(search,catalog){
 const query=parse(search);if(!query)return null;
 try{validateMatchStudyCatalog(catalog);}catch{return null;}
 const match=catalog.matches.find(entry=>entry.id===query.match);
 if(!match||!participants(match))return null;
 const team=canonicalStudyTeam(query.studyTeam);
 if(!catalog.matches.some(entry=>hasTeam(entry,team)))return null;
 return teamReturnContext(team,query.studyFrom);
}
