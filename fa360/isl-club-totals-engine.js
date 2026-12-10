/* FA360 · Contrato compartido de estadísticas colectivas ISL.
 * Cada corte se carga entero. La cronología archivada puede validar su corte
 * anterior sin promoverlo como una consulta nueva del proveedor.
 */
(function(root,factory){
 const api=root.FA360ClubTotals||factory(root);
 root.FA360ClubTotals=api;
 if(typeof module!=="undefined"&&module.exports)module.exports=api;
})(typeof globalThis!=="undefined"?globalThis:this,function(root){
"use strict";
const SCHEMA="fa360.isl.club-totals-v1",COMPETITION="IND_1_super-league",SEASON="2026/27";
const MANIFEST_URL="./data/verified/isl-club-totals-current.json";
const ARCHIVE_URL="./data/verified/isl-club-totals-2026-12-07.json";
const CLUB_IDS=new Set(["496","498","504","505","506","656","1101","1102","1252","1499","1874","2354","3234"]);
const CLUB_NAMES={"496":["fcgoa"],"498":["keralablastersfc"],"504":["northeastunitedfc"],"505":["chennaiyinfc"],"506":["mumbaicityfc"],"656":["bengalurufc"],"1101":["churchillbrothers","churchillbrotherssc"],"1102":["eastbengalfc"],"1252":["punjabfc"],"1499":["odishafc"],"1874":["mohunbagansupergiant"],"2354":["interkashi","interkashifc"],"3234":["sportingclubdelhi"]};
const SOURCE_URLS={standings:"https://www.indiansuperleague.com/standings",shots:"https://www.indiansuperleague.com/stats/944-129-shots-club-statistics",chances_created:"https://www.indiansuperleague.com/stats/944-198-chances-created-club-statistics"};
const FIELDS=["played","won","drawn","lost","points","gf","ga","shots","chances_created","official_rank"];
const SOURCES=["standings","shots","chances_created"];
const integer=n=>Number.isSafeInteger(n)&&n>=0;
const normalize=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const instant=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}T/.test(s)&&Number.isFinite(Date.parse(s));
const official=url=>{try{const u=new URL(url);return u.protocol==="https:"&&u.hostname==="www.indiansuperleague.com"&&!u.username&&!u.password}catch{return false}};
const fail=message=>{throw Error(message)};
function dates(doc,now){
 if(!day(doc.results_cutoff)||!day(doc.snapshot_date)||doc.results_cutoff>doc.snapshot_date||
  doc.results_cutoff<"2026-07-01"||doc.results_cutoff>"2027-06-30"||
  doc.snapshot_date>new Date(now).toISOString().slice(0,10))fail("Fecha de corte o consulta incompatible.");
}
function validateSnapshot(doc,{current=false,now=Date.now()}={}){
 if(!doc||doc.schema!==SCHEMA||doc.competition!==COMPETITION||doc.season!==SEASON||
  !Array.isArray(doc.clubs)||doc.clubs.length!==13||!doc.sources||!SOURCES.every(k=>doc.sources[k]===SOURCE_URLS[k]))fail("Esquema, temporada o fuentes colectivas incompatibles.");
 dates(doc,now);
 const documented=current||doc.checked_at!==undefined;
 if(documented&&(!instant(doc.checked_at)||Date.parse(doc.checked_at)>now||doc.checked_at.slice(0,10)!==doc.snapshot_date))fail("Consulta del corte actual no acreditada.");
 const ids=new Set(),ranks=new Set();
 for(const club of doc.clubs){
  const id=String(club?.isl_club_id||"");
  if(!club||!CLUB_IDS.has(id)||ids.has(id)||typeof club.name!=="string"||!club.name.trim()||!CLUB_NAMES[id]?.includes(normalize(club.name))||
   !FIELDS.every(k=>integer(club[k]))||club.official_rank<1||club.official_rank>13||ranks.has(club.official_rank)||
   club.played!==club.won+club.drawn+club.lost||club.points!==3*club.won+club.drawn)fail("Club, rango o balance colectivo incompatible.");
  ids.add(id);ranks.add(club.official_rank);
  if(documented||club.metric_provenance){
   for(const field of SOURCES){
    const p=club.metric_provenance?.[field];
    if(!p||!integer(p.games_played)||p.games_played!==club.played||p.source_url!==doc.sources[field]||
     !instant(p.checked_at)||!instant(doc.checked_at)||Date.parse(p.checked_at)>Date.parse(doc.checked_at)||
     p.checked_at.slice(0,10)!==doc.snapshot_date||
     p.source_updated_at!=null&&(!instant(p.source_updated_at)||Date.parse(p.source_updated_at)>Date.parse(p.checked_at)))fail("Cobertura o procedencia de "+field+" incompatible con los partidos del club.");
   }
  }
 }
 const sum=k=>doc.clubs.reduce((n,c)=>n+c[k],0);
 if(sum("gf")!==sum("ga")||sum("won")!==sum("lost")||sum("drawn")%2||sum("played")%2)fail("Totales de la competición sin conciliación interna.");
 return doc;
}
function audit(doc,options){
 try{validateSnapshot(doc,options);return {ok:true,reason:doc.checked_at?"Cobertura por métrica y balances validados; consulta documental "+doc.snapshot_date:"Coherencia interna validada; contraste independiente de fuentes aún pendiente"}}
 catch(error){return {ok:false,reason:String(error.message||error)}}
}
function validateManifest(doc,{now=Date.now()}={}){
 if(!doc||doc.schema!=="fa360.isl.club-totals-manifest-v1"||doc.competition!==COMPETITION||doc.season!==SEASON||
  !/^\.\/data\/verified\/isl-club-totals-\d{4}-\d{2}-\d{2}\.json$/.test(doc.path||"")||
  !instant(doc.checked_at)||Date.parse(doc.checked_at)>now||doc.checked_at.slice(0,10)!==doc.snapshot_date||
  !Array.isArray(doc.evidence)||!doc.evidence.length||!doc.evidence.every(official))fail("Puntero al corte colectivo actual no verificable.");
 dates(doc,now);
 if(!doc.path.endsWith(doc.snapshot_date+".json"))fail("El archivo no corresponde a la fecha del corte publicado.");
 return doc;
}
function perMatch(club,key){
 if(!club||!integer(club[key])||!integer(club.played)||club.played<=0)return null;
 const family=key==="shots"||key==="chances_created"?key:"standings";
 const coverage=club.metric_provenance?.[family];
 if(club.metric_provenance&&(!coverage||coverage.games_played!==club.played))return null;
 return club[key]/(coverage?.games_played??club.played);
}
function formatDay(value){return day(value)?value.slice(8,10)+"/"+value.slice(5,7)+"/"+value.slice(0,4):"N/D"}
function createLoader({fetcher=root.fetch?.bind(root),manifestURL=MANIFEST_URL,fallbackURL=ARCHIVE_URL,clock=()=>Date.now()}={}){
 let previous=null,pending=null;
 async function read(url){const response=await fetcher(url,{cache:"no-store"});if(!response.ok)fail("HTTP "+response.status);return response.json()}
 function load(){
  if(pending)return pending;
  pending=(async()=>{
   try{
    const manifest=validateManifest(await read(manifestURL),{now:clock()});
    const snapshot=validateSnapshot(await read(manifest.path),{current:true,now:clock()});
    for(const field of ["results_cutoff","snapshot_date","checked_at"])if(snapshot[field]!==manifest[field])fail("Puntero y archivo colectivo pertenecen a cortes distintos.");
    if(!SOURCES.every(k=>manifest.evidence.includes(snapshot.sources[k])))fail("Las fuentes del archivo no coinciden con la evidencia declarada.");
    if(previous&&(snapshot.results_cutoff<previous.snapshot.results_cutoff||snapshot.snapshot_date<previous.snapshot.snapshot_date||
     Date.parse(snapshot.checked_at)<Date.parse(previous.snapshot.checked_at||previous.snapshot.snapshot_date)))fail("Regresión del corte colectivo: se conserva la última copia válida.");
    previous={snapshot,manifest,status:"current",warning:null};return previous;
   }catch(error){
    if(previous){previous={...previous,status:"retained",warning:"No se pudo renovar el corte colectivo. Se conserva la última copia válida del "+formatDay(previous.snapshot.results_cutoff)+"."};return previous;}
    try{
     const snapshot=validateSnapshot(await read(fallbackURL),{now:clock()});
     if(snapshot.results_cutoff!=="2026-12-06"||snapshot.snapshot_date!=="2026-12-07")fail("La copia de respaldo no corresponde al archivo conocido.");
     previous={snapshot,manifest:null,status:"archive",warning:"El corte actual no está disponible. Se muestra el archivo documental del "+formatDay(snapshot.results_cutoff)+"."};return previous;
    }catch{throw Error("No hay un corte colectivo válido disponible: "+String(error.message||error));}
   }
  })().finally(()=>{pending=null});
  return pending;
 }
 return {load};
}
let shared=null;
function loadCurrent(){if(!shared)shared=createLoader();return shared.load()}
return Object.freeze({SCHEMA,COMPETITION,SEASON,MANIFEST_URL,ARCHIVE_URL,validateSnapshot,validateManifest,audit,perMatch,formatDay,createLoader,loadCurrent});
});
