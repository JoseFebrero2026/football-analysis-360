// FA360 · Informe de rival regenerado desde evidencia fechada; sin notas privadas.
import {validateOfficialGoals,clubGoalSummary,referenceMatches,goalBin,BINS} from "./isl-current-goals-engine.js";
import {studyLineups} from "./isl-lineup-evidence-engine.js";
const text=x=>typeof x==="string"&&x.trim().length>0;
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const day=s=>typeof s==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
const validUrl=s=>typeof s==="string"&&/^https:\/\//.test(s);
const instant=g=>g.minute*100+g.added;
const validMinute=g=>int(g.minute,1,90)&&int(g.added,0,30)&&(!g.added||[45,90].includes(g.minute));
const unique=a=>new Set(a).size===a.length;
const state=(a,b)=>a>b?"ahead":a<b?"behind":"level";
const labels=Object.freeze({ahead:"Ventaja",level:"Empate",behind:"Desventaja"});
function mediaEvidence(raw,goals,structure){
 if(raw==null)return {videos:[],describedEvents:[],discrepancies:[],notes:["No hay catálogo de vídeo validado para esta muestra."]};
 if(raw.schema!=="fa360.rival-media-evidence-v1"||raw.competition!==goals.competition||raw.season!==goals.season||raw.team!==structure.team||!day(raw.checkedOn)||raw.checkedOn!==goals.checkedOn||!Array.isArray(raw.videos)||!Array.isArray(raw.describedEvents)||!Array.isArray(raw.discrepancies)||!Array.isArray(raw.notes)||!raw.notes.every(text))throw Error("Catálogo de vídeo incompatible con el corte.");
 const byId=new Map(structure.rows.map(r=>[r.id,r]));
 if(!unique(raw.videos.map(v=>v.matchId))||!unique(raw.videos.map(v=>v.url)))throw Error("Vídeos duplicados.");
 const videos=raw.videos.map(v=>{
  const r=byId.get(v.matchId);
  if(!r||v.date!==r.match.date||!/^https:\/\/www\.youtube\.com\/watch\?v=[A-Za-z0-9_-]{11}$/.test(v.url)||!["full-replay","broadcast-link"].includes(v.kind)||!["en","hi"].includes(v.language)||v.channel!=="MG Indian Super League"||v.verifiedOn!==raw.checkedOn||v.verification!=="metadata-only")throw Error("Vídeo ajeno o identidad no validada.");
  return {matchId:v.matchId,date:v.date,url:v.url,kind:v.kind,language:v.language,channel:v.channel,verifiedOn:v.verifiedOn,verification:v.verification};
 });
 const byVideo=new Map(videos.map(v=>[v.matchId,v.url]));
 const describedEvents=raw.describedEvents.map(e=>{
  const r=byId.get(e.matchId);
  if(!r||!validMinute(e)||!text(e.description)||e.source!==byVideo.get(e.matchId)||!["attacking-corner-goal","opponent-missed-penalty"].includes(e.kind))throw Error("Referencia de acción no acreditada.");
  const side=r.match.home===structure.team?"home":"away";
  if(e.kind==="attacking-corner-goal"&&!r.match.goals.some(g=>g.side===side&&instant(g)===instant(e)))throw Error("El gol descrito no coincide con la cronología.");
  if(e.kind==="opponent-missed-penalty"&&r.match.goals.some(g=>g.side!==side&&instant(g)===instant(e)))throw Error("El supuesto penalti fallado coincide con un gol rival.");
  return {matchId:e.matchId,minute:e.minute,added:e.added,kind:e.kind,description:e.description,source:e.source};
 });
 const discrepancies=raw.discrepancies.map(d=>{
  if(!byId.has(d.matchId)||![d.metric,d.primary,d.alternative,d.note].every(text)||!validUrl(d.primarySource)||d.alternativeSource!==byVideo.get(d.matchId))throw Error("Discrepancia sin referencia.");
  return {matchId:d.matchId,metric:d.metric,primary:d.primary,alternative:d.alternative,primarySource:d.primarySource,alternativeSource:d.alternativeSource,note:d.note};
 });
 return {videos,describedEvents,discrepancies,notes:[...raw.notes]};
}
export function buildRivalReport(goals,structure,media=null){
 const snap=validateOfficialGoals(goals),lineups=studyLineups(structure,snap);
 const team=lineups.team,summary=clubGoalSummary(snap,team),fixture=snap.next;
 if(!summary||![fixture.home,fixture.away].includes(team)||!referenceMatches(summary,snap.reference))throw Error("El rival o su balance no coincide con el corte de referencia.");
 const evidence=mediaEvidence(media,snap,lineups),videos=new Map(evidence.videos.map(v=>[v.matchId,v])),matches=[];
 for(const r of lineups.rows){
  const m=r.match,side=m.home===team?"home":"away",venue=side==="home"?"home":"away",opponent=side==="home"?m.away:m.home;
  let f=0,a=0;
  const events=m.goals.map(g=>{
   const before=[f,a],previous=state(f,a),forTeam=g.side===side;
   if(forTeam)f++;else a++;
   const after=[f,a],next=state(f,a);
   return {id:m.id+":"+instant(g)+":"+g.side+":"+f+":"+a,minute:g.minute,added:g.added,bin:goalBin(g),scorer:g.scorer,ownGoal:g.ownGoal,forTeam,before,after,previous,next,changesState:previous!==next};
  });
  const result=state(f,a),halfTime=events.filter(g=>g.minute<=45).at(-1)?.after||[0,0];
  const late=events.filter(g=>g.minute>=76&&!g.forTeam);
  const lastEvent=events.at(-1),finalChangingConcession=lastEvent&&late.includes(lastEvent)&&lastEvent.changesState;
  const sources=[{label:"Matchcentre · goles y resultado",url:m.source},{label:r.xiSource.label,url:r.xiSource.url},...r.forms.map(f=>({label:f.source.label,url:f.source.url})),...(r.changesSource?[{label:"Matchcentre · cambios",url:r.changesSource.url}]:[]),...[r.stats,...r.otherStats].filter(Boolean).map(s=>({label:s.source.label,url:s.source.url}))];
  const stats=[r.stats,...r.otherStats].filter(Boolean).map(s=>({source:{label:s.source.label,url:s.source.url},values:s.values,note:s.note||""}));
  const lines=r.lines?.map(row=>row.map(n=>({number:n,name:structure.people[n]})))??null;
  matches.push({id:m.id,date:m.date,opponent,venue,score:[f,a],halfTime,result,events,finalChangingConcession:finalChangingConcession===true,systems:[...r.systems],forms:r.forms.map(f=>({system:f.system,label:f.source.label,url:f.source.url,kind:f.kind})),lines,linesSource:r.linesSource?{label:r.linesSource.label,url:r.linesSource.url}:null,xi:r.xi.map(n=>({number:n,name:structure.people[n]})),changes:r.changes?.map(c=>({...c,outName:structure.people[c.out],intoName:structure.people[c.into]}))??null,stats,sources,video:videos.get(m.id)||null,source:m.source});
 }
 const byVenue=["home","away"].map(venue=>{
  const rows=matches.filter(m=>m.venue===venue),wins=rows.filter(m=>m.result==="ahead").length,draws=rows.filter(m=>m.result==="level").length;
  return {venue,played:rows.length,wins,draws,losses:rows.length-wins-draws,gf:rows.reduce((n,m)=>n+m.score[0],0),ga:rows.reduce((n,m)=>n+m.score[1],0),points:3*wins+draws};
 });
 const lateConceded=matches.flatMap(m=>m.events.filter(g=>!g.forTeam&&g.minute>=76).map(g=>({matchId:m.id,opponent:m.opponent,date:m.date,minute:g.minute,added:g.added,before:g.before,after:g.after,changesState:g.changesState,finalEvent:g.id===m.events.at(-1)?.id,source:m.source,video:m.video})));
 const changesByBin=BINS.map(label=>({label,count:0}));
 for(const m of matches)for(const c of m.changes||[])changesByBin[goalBin(c)].count++;
 const allList=lineups.frequency.filter(x=>x.listed===matches.length);
 const earlyLate=summary.bins[0].against+summary.bins[5].against;
 const lateFinal=matches.filter(m=>m.finalChangingConcession).length;
 const corner=evidence.describedEvents.find(e=>e.kind==="attacking-corner-goal"),penalty=evidence.describedEvents.find(e=>e.kind==="opponent-missed-penalty");
 const phase=(id,title,observation,question,refs=[])=>({id,title,observation,question,refs,status:"Pendiente de contrastar en vídeo"});
 const phases=[
  phase("build","Fase ofensiva · inicio","Sin eventos de pase o posiciones actuales que acrediten la salida.","¿Cómo se organiza la primera línea? ¿Dónde aparecen el portero y los apoyos?",[]),
  phase("progress","Fase ofensiva · desarrollo","Los datos de posesión y pase de fuentes secundarias no identifican carriles, alturas ni receptores.","¿Por qué zonas progresa y qué relaciones utiliza para superar líneas?",[]),
  phase("finish","Fase ofensiva · finalización",summary.gf+" goles en "+matches.length+" partidos, sin zonas de remate acreditadas.","Revisar el origen, el último pase, la ocupación de área y el tipo de remate.",matches.filter(m=>m.score[0]>0).map(m=>m.id)),
  phase("loss","Transición ataque-defensa","No hay eventos enlazados de pérdida y reacción posterior.","¿Presiona tras pérdida, temporiza o repliega? ¿Qué coberturas mantiene?",[]),
  phase("defence","Fase defensiva",earlyLate+" de "+summary.ga+" goles encajados en los primeros o últimos 15 minutos; "+lateFinal+" partidos con último gol rival que cambia el resultado.","Contrastar altura del bloque, protección interior, cierres laterales y continuidad defensiva hasta el final.",matches.filter(m=>m.events.some(g=>!g.forTeam&&(g.bin===0||g.bin===5))).map(m=>m.id)),
  phase("gain","Transición defensa-ataque","No hay secuencias de recuperación y ataque sincronizadas.","¿Busca salida directa, primer pase seguro o ataque del espacio tras recuperación?",[]),
  phase("setFor","ABP a favor",corner?corner.description:"N/D · no hay tipología de ABP validada.","Revisar lanzador, movimientos y zona de remate; no extrapolar frecuencia a partir de un solo gol.",corner?[corner.matchId]:[]),
  phase("setAgainst","ABP en contra",penalty?penalty.description:"N/D · no hay secuencias de ABP en contra validadas.","Revisar defensa de córneres y faltas, marcajes y segundas acciones. No atribuir el penalti a un patrón de ABP.",penalty?[penalty.matchId]:[])
 ];
 return {schema:"fa360.rival-pre-match-v1",season:snap.season,cut:snap.checkedOn,team,ownTeam:fixture.home===team?fixture.away:fixture.home,fixture:{date:fixture.date,home:fixture.home,away:fixture.away,venue:fixture.venue||null,source:fixture.source},reference:{...snap.reference},summary:{played:matches.length,wins:summary.wins,draws:summary.draws,losses:summary.losses,points:summary.points,gf:summary.gf,ga:summary.ga,bins:summary.bins,scorers:summary.scorers,ownGoals:summary.ownGoals,firstScored:summary.firstScored,firstConceded:summary.firstConceded,noGoals:summary.noGoals,earlyLate,lateFinal,byVenue},matches,lateConceded,formationCoverage:{withAgreement:matches.filter(m=>m.lines!==null).length,disagreements:lineups.disagreements,allList},changes:{matches:lineups.observedChanges,total:lineups.totalChanges,late:lineups.lateChanges,bins:changesByBin},coverage:{stats:lineups.statMatches,videos:evidence.videos.length,replays:evidence.videos.filter(v=>v.kind==="full-replay").length},phases,evidence,limits:[...structure.notes,...evidence.notes,"Datos fechados; regenerar con fuentes contrastadas antes de usar para otro encuentro. No hay vídeo visualizado, fotogramas, coordenadas ni eventing táctico sincronizado. Este informe es un dossier de evidencia pública, no un plan de partido aprobado por el entrenador."]};
}
export function scoreLabel(g){return g.before.join("–")+" → "+g.after.join("–")}
export function matchStateLabel(s){return labels[s]||"N/D"}
