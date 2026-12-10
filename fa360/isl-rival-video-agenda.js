// FA360 · Adaptador de evidencia pública al cuaderno de vídeo V2 existente.
import {buildRivalReport,scoreLabel} from "./isl-rival-report-engine.js";
import {buildISLVideoCandidates,ISL_VIDEO_CANDIDATES_SCHEMA} from "./isl-video-catalog-engine.js";
const token=s=>String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"");
const minute=e=>e.minute+(e.added?"+"+e.added:"")+"′";
const sourceKey="fa360.isl-video-agenda-v1";
const clock=e=>e.minute*100+e.added;
const score=v=>v?v.join("–"):"N/D";
const byPhase={build:"fase_ofensiva",progress:"fase_ofensiva",finish:"fase_ofensiva",loss:"transicion_ataque_defensa",defence:"fase_defensiva",gain:"transicion_defensa_ataque",setFor:"abp_ofensivas",setAgainst:"abp_defensivas"};
const section=(kind)=>kind==="attacking-corner-goal"?["abp_ofensivas","ABP ofensivas","Córneres"]:kind==="opponent-missed-penalty"?["abp_defensivas","ABP defensivas","Penalti rival"]:["unclassified","Sin clasificar",""];
const iso=v=>typeof v==="string"&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString()===v;
function checkModel(M){if(!M||M.SCHEMA!=="fa360-rival-v2"||typeof M.createDossier!=="function"||typeof M.hasClip!=="function")throw Error("Modelo de cuaderno incompatible.");}
export function buildVideoAgenda(goals,lineups,media,M,catalogInput=null){
 checkModel(M);
 const report=buildRivalReport(goals,lineups,media),id="d_isl_"+token([report.season,report.cut,report.fixture.date,report.team,report.ownTeam].join("_"));
 if(id.length>100)throw Error("Identificador de agenda demasiado largo.");
 const origin={schema:sourceKey,id,team:report.team,ownTeam:report.ownTeam,season:report.season,cut:report.cut,fixtureDate:report.fixture.date};
 const actions=[];
 const descriptions=report.evidence.describedEvents;
 for(const m of report.matches){
  const events=[];
  function make(e,index,kind,details,documentary,description=null){
   const [sectionId,phase,subphase]=section(description?.kind);
   const v=m.video?.url||"";
   const ref={schema:sourceKey,matchId:m.id,minute:e.minute,added:e.added,kind,source:documentary,videoUrl:v,descriptionSource:description?.source||null};
   const a={id:"a_isl_"+m.id+"_"+kind+"_"+index,sectionId,phase,subphase:subphase||details.title,team:"Rival",playername:details.player||"",sourcematch:report.team+" – "+m.opponent+" · "+m.date+" · "+minute(e)+" de partido",videourl:v,start:"",end:"",extraurl:documentary,observation:details.observation+(description?" "+description.description:""),interpretation:"Pendiente de visionado. La referencia documental no acredita el comportamiento táctico.",preparation:details.question,review:"Reportado por fuente",priority:details.high?"Alta":"Media",draft:true,agendaRef:ref};
   events.push(a);
  }
  m.events.forEach((g,i)=>{
   const description=descriptions.find(d=>d.matchId===m.id&&d.kind==="attacking-corner-goal"&&clock(d)===clock(g)&&g.forTeam);
   const who=g.scorer+(g.ownGoal?" (propia puerta)":"");
   make(g,i,"goal",{title:g.forTeam?"Gol a favor":"Gol en contra",player:who,observation:"Matchcentre · "+minute(g)+" de partido · "+(g.forTeam?"Gol a favor":"Gol en contra")+" · "+who+" · marcador del rival estudiado "+scoreLabel(g)+".",question:g.forTeam?"Identificar fase, origen de la acción y ocupación del área.":"Revisar el origen, altura, coberturas y cierre del área; no atribuir causa sin vídeo.",high:!!description||!g.forTeam&&(g.bin===0||g.bin===5)},m.source,description||null);
  });
  (m.changes||[]).forEach((c,i)=>make(c,i,"change",{title:"Sustitución",player:c.outName+" → "+c.intoName,observation:"Matchcentre · "+minute(c)+" de partido · sale "+c.outName+"; entra "+c.intoName+". Marcador previo de "+report.team+": "+score(c.score)+".",question:"Comprobar el ajuste de funciones y estructura tras el cambio. No inferir el sistema de la sustitución.",high:c.minute>=76},m.source));
  descriptions.filter(d=>d.matchId===m.id&&d.kind==="opponent-missed-penalty").forEach((d,i)=>make(d,i,"penalty",{title:"Penalti rival sin gol",observation:"Referencia de la descripción oficial del vídeo · "+minute(d)+" de partido. No figura como gol.",question:"Contrastar la secuencia del penalti y su contexto; no extrapolar frecuencia ni atribuir causa.",high:true},d.source,d));
  events.sort((a,b)=>clock(a.agendaRef)-clock(b.agendaRef)||a.id.localeCompare(b.id));actions.push(...events);
 }
 const blocks={};for(const p of report.phases){const sid=byPhase[p.id],b=blocks[sid]||{summary:"",cue:"",status:"pending"};b.summary+=(b.summary?"\n":"")+p.title+" · "+p.observation;b.cue+=(b.cue?"\n":"")+p.title+" · "+p.question;blocks[sid]=b;}
 const system=report.matches.map(m=>m.opponent+": "+m.systems.map(s=>"1-"+s).join(" / ")).join("\n");
 blocks.estructura={status:"pending",summary:"Estructuras publicadas por encuentro; no son sistemas observados en fase.\n"+system,cue:"Confirmar las estructuras con y sin balón mediante vídeo."};
 const d=M.createDossier({id,own:report.ownTeam,name:report.team,comp:"ISL "+report.season,date:report.fixture.date,official:report.fixture.source,primaryvideo:"",context:"Agenda documental FA360 · corte "+report.cut+". "+actions.length+" referencias de "+report.matches.length+" encuentros. Minutos de partido, no tiempos de vídeo. Pendiente de visionado y clasificación; prioridad de revisión por regla, no valoración táctica. La agenda conserva los datos y discrepancias del informe público.",agendaOrigin:origin,actions,reportProfile:{brand:report.ownTeam==="FC Goa"?"fc_goa":"fa360",structure:{system:"",notes:system},blocks},matchPlan:{decisions:[]},videoWorkspace:{source:null,inPoint:null,outPoint:null},videoPlaylist:{actionIds:[]}});
 if(catalogInput)d.agendaCatalog=buildISLVideoCandidates(catalogInput.catalog,report.matches.map(m=>({id:m.id,date:m.date,home:m.venue==="home"?report.team:m.opponent,away:m.venue==="home"?m.opponent:report.team})),{season:report.season,status:catalogInput.status,associations:report.evidence.videos});
 if(d.actions.some(a=>M.hasClip(a)))throw Error("Una agenda documental no puede contener intervalos inferidos.");
 return {schema:M.SCHEMA,selected:d.id,dossiers:[d]};
}
export function mergeVideoAgenda(current,incoming,M){
 checkModel(M);const before=M.migrateWorkspace(current),seed=M.migrateWorkspace(incoming);
 if(seed.dossiers.length!==1)throw Error("Agenda no válida.");
 const fresh=seed.dossiers[0],origin=fresh.agendaOrigin;
 if(origin?.schema!==sourceKey||origin.id!==fresh.id||fresh.actions.some(a=>!a.agendaRef||M.hasClip(a)))throw Error("Agenda no válida.");
 const same=before.dossiers.filter(d=>d.agendaOrigin?.schema===sourceKey&&d.agendaOrigin.id===origin.id);
 if(same.length>1)throw Error("Ya existen varias copias de este corte. Selecciona la que desees conservar desde Dossier activo.");
 if(same.length===1){
  const d=same[0];for(const k of ["team","ownTeam","season","cut","fixtureDate"])if(d.agendaOrigin[k]!==origin[k])throw Error("Identidad del dossier existente incompatible.");
  // Only refresh the separate discovery panel. Analyst work, source URLs and times stay untouched.
  if(fresh.agendaCatalog?.schema===ISL_VIDEO_CANDIDATES_SCHEMA){
   if((!fresh.agendaCatalog.available||fresh.agendaCatalog.publications===0&&fresh.agendaCatalog.freshness!=="ok")&&d.agendaCatalog?.available){
    d.agendaCatalog={...d.agendaCatalog,freshness:"stale",checkedAt:fresh.agendaCatalog.checkedAt,matches:d.agendaCatalog.matches.map(m=>({...m,candidates:m.candidates.map(c=>({...c,metadataRechecked:false}))}))};
   }else d.agendaCatalog=fresh.agendaCatalog;
  }
  return {workspace:{...before,selected:d.id},created:false,count:d.actions.length};
 }
 if(before.dossiers.some(d=>d.id===fresh.id))throw Error("El identificador de esta agenda está ocupado. No se sobrescribirá.");
 const merged=M.mergeWorkspaces(before,seed);
 return {workspace:{...merged,selected:fresh.id},created:true,count:fresh.actions.length};
}
// Only a user-selected interval from the same original video; no change of phase/review.
export function attachAgendaInterval(dossier,actionId,segment,M,at=new Date().toISOString()){
 checkModel(M);
 const next=M.normalizeDossier(dossier),a=next.actions.find(x=>x.id===actionId),ref=a?.agendaRef;
 if(ref?.schema!==sourceKey||!ref.videoUrl||!iso(at)||segment?.media||!segment||!M.youtube(ref.videoUrl)||M.youtube(ref.videoUrl)!==M.youtube(a.videourl)||M.youtube(ref.videoUrl)!==M.youtube(segment.videourl)||M.hasClip(a))throw Error("El tramo no corresponde al vídeo original de la referencia, o ya tiene intervalo. No se ha modificado.");
 const start=M.seconds(segment.start),end=M.seconds(segment.end);
 if(start===null||end===null||end<=start)throw Error("Intervalo de reproducción inválido.");
 a.start=M.formatTime(start);a.end=M.formatTime(end);
 a.agendaTiming={method:"user-marked-in-out",capturedAt:at,videoUrl:ref.videoUrl,start,end};
 a.draft=true;
 if(!M.hasClip(a))throw Error("No se pudo validar el intervalo.");
 return M.normalizeDossier(next);
}
const get=async(url,timeoutMs=0)=>{
 const controller=timeoutMs?new AbortController():null,timer=controller?setTimeout(()=>controller.abort(),timeoutMs):null;
 try{const r=await fetch(url,{cache:"no-store",...(controller?{signal:controller.signal}:{})});if(!r.ok)throw Error("HTTP "+r.status+" · "+url.pathname);return await r.json();}
 finally{if(timer!==null)clearTimeout(timer);}
};
export async function loadOdishaVideoAgenda(M){
 const base=new URL("../data/verified/",import.meta.url),catalogBase=new URL("https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/videos/");
 const [evidence,discovery]=await Promise.all([
  Promise.all(["isl-goal-events-2026-12-06.json","odisha-lineups-2026-12-06.json","odisha-media-2026-12-06.json"].map(p=>get(new URL(p,base)))),
  Promise.allSettled(["isl-catalog.json","isl-status.json"].map(p=>get(new URL(p,catalogBase),8000)))
 ]);
 const [g,l,m]=evidence;
 return buildVideoAgenda(g,l,m,M,{catalog:discovery[0].status==="fulfilled"?discovery[0].value:null,status:discovery[1].status==="fulfilled"?discovery[1].value:null});
}
