import {browserTools} from './isl-browser.js?v=1';
import {draft,bindClips,requestInventory,excerptCuts} from './isl-clip-request.js?v=20261225t';
import {matchesKind,recordingBatch,archivedCorners,cornerExclusions,cornerCoverage,broadcasts,actions,goals,kinds,playlist,link,cut,goalLabel,recordingCuts} from "./abp-library.js?v=isl25r";
import {initialSource,rememberSource,protectSource} from "./isl-video-source.js?v=20261225s";
import {browserCopy} from "./browser-link.js";
import {rivalsAvailable,selectRivalSampleFixtures} from "./isl-dynamic-rival-report-engine.js?v=20261217-league1";
import {CURRENT_RESULTS_URLS,validateCurrentResults} from "./isl-current-results-engine.js";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const showAccess=location.hash==="#access"||query.get("panel")==="access";
if(showAccess)$("access").open=true;
let goalMode=query.get("view")==="goals";
const selectRows=(...args)=>(goalMode?goals:actions)(...args);
const session=document.body.hasAttribute("data-session");
const actionName=r=>session?"Revisión":goalMode?"Gol":matchesKind(r,"CornerGoal")?"Gol tras córner":kinds[r.situation];
const cornerGoalTitle="Goles tras córner";
const abpTitle=document.title,abpHelp=$("coverageText")?.textContent;
function configureView(){
 $("kind").closest("label").hidden=goalMode;
 if(!goalMode){
  document.title=abpTitle;
  document.querySelector("h1").textContent="Cortes de balón parado";
  ["Ambas","A favor","En contra"].forEach((name,i)=>$("side").options[i].text=name);
  $("switchView").textContent="Ver goles";
  $("coverageText").textContent=abpHelp;
  return;
 }
 document.title="Goles · FOOTBALL ANALYSIS 360°";
 document.querySelector("h1").textContent="Goles marcados y encajados";
 $("kind").closest("label").hidden=true;
 $("side").options[0].text="Todos los goles";
 $("side").options[1].text="Marcados";
 $("side").options[2].text="Encajados";
 $("switchView").textContent="Ver balón parado";
 $("coverageText").textContent="Cada gol se asigna al equipo que suma el tanto, incluso en propia puerta. Los minutos son del partido. Los intervalos se estiman por narración o por el reloj y las imágenes de la emisión. Desmarca «Solo acciones con corte» para ver también los goles registrados sin tiempo de vídeo.";
}
if(!session){
configureView();
$("letter").value=draft;
$("copyLetter").onclick=async()=>{
 try{await navigator.clipboard.writeText(draft);$("copied").textContent="Solicitud copiada."}
 catch{$("letter").focus();$("letter").select();$("copied").textContent="Selecciona Copiar en el menú del dispositivo."}
};
}
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const fixture=m=>m.home.name+" – "+m.away.name;
const label=r=>r.key==="194672-s_1pJSG9"?"72′ · Falta de Gogoi · remate de Ajaraie":r.key==="194672-s_0t3Uk5"?"5′ · Córner en corto de NorthEast · rematador en revisión":r.key==="194684-s_2mQQLd"?"49′ · Primer córner de Mumbai · Puipuia · Remate de "+r.playerName:r.resultingOwnGoal?"56′ · Remate de Stephen Eze · Gol en propia puerta de Pratik Chaudhari":r.match.id==="194665"&&r.id==="s_2g8kss"?"52′ · Córner de NorthEast · remate de "+r.playerName+" (53′)":(r.minute?r.minute+(r.addedMinutes?"+"+r.addedMinutes:"")+"′ · "+r.playerName:r.description);
const localFiles=new Map(),recordings=new Map();
// Keep the source preference only. Files and their object URLs stay in memory.
let accountPlayer=false;
let presentation=initialSource();
function showClub(club){
 const host=$("clubMark");
 if(club&&host.dataset.team===club.id)return;
 host.replaceChildren();host.dataset.team=club?.id||"";
 if(!club)return;
 const alias=club.id==="1101"?"Churchill Brothers":club.name;
 const src=globalThis.FA360ClubTheme?.identify("IND_1_super-league",alias)?.crest;
 const fallback=()=>host.replaceChildren(el("strong",club.name));
 if(!src){fallback();return}
 const img=new Image();
 img.alt="Escudo de "+club.name;img.decoding="async";
 img.onerror=()=>{if(host.firstChild===img)fallback()};
 host.append(img);img.src=src;
}
const direction=r=>r.leagueTeam||(r.side==="for"?"A favor":"En contra");
function badge(node,r){
 const name=goalLabel(r);if(!name)return;
 const chip=el("span",name);chip.className="goal"+(name==="GOL EN CONTRA"?" against":"");
 node.prepend(chip," ");
}
function displayTime(n){return Number(n.toFixed(1)).toLocaleString("es-ES")+" s"}

const clock=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
let timer,watch,parked=false,holdPlayer;
let queue=[],pos=-1,player,jumpInPlayer,api,generation=0;
function youtube(){
 if(window.YT?.Player)return Promise.resolve();
 if(!api)api=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  window.onYouTubeIframeAPIReady=resolve;
  script.src="https://www.youtube.com/iframe_api";
  script.onerror=()=>{api=null;reject()};document.head.append(script);
 });
 return api;
}
function sameRecording(a,b){
 return !!a&&!!b&&!a.local&&!b.local&&a.match.id===b.match.id&&a.video===b.video;
}
function clearSelection(){
 pos=-1;
 $("source").hidden=true;$("source").removeAttribute("href");$("copySource").replaceChildren();
 $("prev").disabled=$("next").disabled=true;
 $("status").textContent="";
}
function stop(){
 clearTimeout(timer);clearInterval(watch);$("direct").hidden=true;
 $("retryClip").hidden=true;$("retryClip").onclick=null;
 $("mark").hidden=true;$("mark").onclick=null;
 const video=$("screen").querySelector("video");if(video)video.pause();
 parked=false;holdPlayer=null;jumpInPlayer=null;generation++;player?.destroy?.();player=null;
 $("screen").hidden=false;$("screen").replaceChildren();clearSelection();
}
// Store only the action ID and source type. Never persist files or blob URLs.
let progressKey="";
function updateResume(row){
 if(session)return;
 const button=$("resume");
 button.hidden=true;button.onclick=null;
 try{
  if(row===null){sessionStorage.removeItem(progressKey);return}
  if(row)sessionStorage.setItem(progressKey,JSON.stringify([row.key,!!row.local]));
  const saved=JSON.parse(sessionStorage.getItem(progressKey));
  if(!Array.isArray(saved))return;
  const index=queue.findIndex(r=>r.key===saved[0]&&!!r.local===saved[1]);
  if(index<0||queue.length<2)return;
  button.textContent="▶ Retomar · "+(index+1)+" / "+queue.length;
  button.onclick=()=>play(index,true,true);
  button.hidden=false;
 }catch{/* Storage may be disabled in private browsing. */}
}
function select(i){
 pos=i;const r=queue[i];updateResume(r);
 if(session)sessionUI.select(i);
 else if(!r.local){
  const url=new URL(location.href);url.searchParams.set("event",r.key);
  $("sessionLink").replaceChildren(browserTools(url));
 }
 $("now").textContent=(i+1)+" / "+queue.length+" · "+fixture(r.match)+" · "+label(r);
 badge($("now"),r);
 $("copySource").replaceChildren();
 if(!r.local){if(!session)$("copySource").append(browserCopy(link(r)));$("source").textContent="Abrir en YouTube · "+clock(r.times[0])+" ↗";$("source").href=link(r);$("source").hidden=false}
 $("prev").disabled=i===0;$("next").disabled=i===queue.length-1;
 document.querySelectorAll("article").forEach(n=>n.classList.toggle("current",n.id===r.key));
 $("status").textContent="Cargando · "+actionName(r)+" · "+direction(r);
}
function frameFor(r,automatic){
 const frame=document.createElement("iframe");
 frame.title=fixture(r.match)+" · "+label(r);
 frame.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";
 frame.allowFullscreen=true;
 frame.referrerPolicy="strict-origin-when-cross-origin";
 const params=new URLSearchParams({start:r.times[0],end:r.times[1],playsinline:1,controls:1,rel:0});
 if(automatic){params.set("origin",location.origin);params.set("enablejsapi","1");}
 frame.src=(accountPlayer?"https://www.youtube.com/embed/":"https://www.youtube-nocookie.com/embed/")+r.video+"?"+params;
 return frame;
}
function localPlay(i,sequence,token,existing=null){
 const r=queue[i],video=existing||document.createElement("video");
 const start=r.times[0],sameFile=video.src===r.local.url;
 if(!existing){
  video.controls=true;video.playsInline=true;
  $("screen").replaceChildren(video);$("screen").scrollIntoView({block:"center"});
 }
 video.onloadedmetadata=()=>{if(token===generation)video.currentTime=start};
 video.onseeking=()=>{if(token===generation&&video.currentTime<start-0.1)video.currentTime=start};
 // WebKit grants playback with sound to the element, even across source changes.
 if(!sameFile)video.src=r.local.url;
 if(sameFile||start>0)video.currentTime=start;
 $("status").textContent="Corte propio · "+displayTime(r.times[1]-start);
 let done=false;
 function finish(){
  if(done||token!==generation)return;
  done=true;clearInterval(watch);$("mark").hidden=true;
  if(sequence&&queue[i+1]?.local){
   generation++;select(i+1);
   localPlay(i+1,true,generation,video);
   return;
  }
  video.pause();
  if(sequence&&queue[i+1]){
   video.remove();
   $("status").textContent="Pausa antes de YouTube. El siguiente vídeo puede mostrar anuncios. Pulsa Siguiente para abrirlo o elige la sala local.";
  }
  else {if(sequence)updateResume(null);video.remove();$("status").textContent=sequence?"Fin de la selección.":"Fin de la acción."}
 }
 function check(){
  const end=Math.min(start+30,r.times[1]);
  if(video.currentTime>=end-0.075*video.playbackRate)finish();
 }
 video.ontimeupdate=check;
 video.onended=()=>{if(video.ended)finish()};
 video.onplay=()=>{if(token!==generation||done)return;clearInterval(watch);watch=setInterval(check,50)};
 video.onpause=()=>{if(token===generation&&video.paused)clearInterval(watch)};
 video.onerror=()=>{if(token===generation)$("status").textContent="Archivo incompatible. Selecciona otro vídeo."};
 $("mark").hidden=false;$("mark").onclick=()=>{
  const cue=video.currentTime;
  if(cue<start||cue>=start+30||done)return;
  r.times[1]=Math.min(r.local.duration,cut(start,cue)[1]);
  $("status").textContent="Remate marcado · fin en "+displayTime(r.times[1]-start);
  $("queue").textContent=clock(Math.ceil(queue.reduce((n,x)=>n+x.times[1]-x.times[0],0)));
  const button=document.getElementById(r.key)?.querySelector(".one");if(button)button.textContent="▶ Ver acción · "+displayTime(r.times[1]-start);
 };
 if(sameFile&&!video.paused&&!video.ended){video.onplay();return}
 video.play().catch(()=>{if(token===generation&&!done)$("status").textContent="Toca ▶ para reproducir tu corte."});
}
async function play(i,automatic=true,sequence=false){
 if(!queue[i]||(presentation&&!queue[i].local))return;
 for(const open of document.querySelectorAll("#cornerArchive details[open]"))open.open=false;
 if(automatic&&!queue[i].local&&$("reuse").checked&&jumpInPlayer?.(i,sequence))return;
 stop();select(i);
 const token=generation;
 if(queue[i].local){localPlay(i,sequence,token);return}
 const frame=frameFor(queue[i],automatic);
 $("screen").replaceChildren(frame);
 $("screen").scrollIntoView({block:"center"});
 $("direct").hidden=!automatic;
 if(!automatic){$("status").textContent="Toca ▶ en el vídeo para ver esta acción. En modo manual no se enlazan los cortes.";return}
 const current=()=>token===generation;
 const hint=message=>{if(current())$("status").textContent=message};
 const retry=$("retryClip");
 const language=Math.max(0,["es","en","fr","de","ar"].indexOf(document.documentElement.lang.split("-")[0]));
 retry.textContent=["Retomar sin recargar","Resume without reloading","Reprendre sans recharger","Ohne Neuladen fortsetzen","استئناف دون إعادة التحميل"][language];
 const fail=()=>{
  if(!current()||finished||!retry.hidden)return;
  if(!retry.onclick){hint("El vídeo no avanza. Pulsa «Reproducir manualmente» y después ▶ dentro del visor.");return}
  retry.hidden=false;
  hint(["El reloj no avanza. Si hay un anuncio, espera a que termine. Después pulsa «Retomar sin recargar».",
   "Wait for any ad to finish, then resume the clip without reloading.",
   "Attendez la fin de la publicité, puis reprenez l’extrait sans recharger.",
   "Warte bis zum Ende der Werbung und setze den Clip ohne Neuladen fort.",
   "انتظر انتهاء الإعلان ثم استأنف المقطع دون إعادة التحميل."][language]);
 };
 let started=false,finished=false,seeking=null,requested=queue[i];
 // While the API loads or buffers, keep one frame and the latest user choice.
 // requested is the cut sent to the player, queue[pos] is the desired cut.
 function pending(index,continuous){
  if(!current()||!sameRecording(requested,queue[index]))return false;
  sequence=continuous;
  if(index!==pos){
   select(index);
   frame.title=fixture(queue[index].match)+" · "+label(queue[index]);
  }
  $("screen").scrollIntoView({block:"center"});
  return true;
 }
 jumpInPlayer=pending;
 function inside(t,r){
  return Number.isFinite(t)&&t>=Math.max(0,r.times[0]-2)&&t<r.times[1];
 }
 function sameFeed(p,r){
  const id=p.getVideoData?.()?.video_id;
  return !id||id===r.video;
 }
 function reloadCut(p,r){
  if(!current()||queue[pos]!==r)return;
  requested=r;seeking=null;started=false;monitor();
  p.loadVideoById({videoId:r.video,startSeconds:r.times[0],endSeconds:r.times[1]});
 }
 let buffering=false;
 const manualStart=()=>{if(current()&&!finished){buffering=false;clearTimeout(timer);hint("Pulsa ▶ dentro del vídeo para iniciar la jugada.")}};
 function monitor(continuing=false){
  if(continuing&&buffering)return;
  buffering=true;
  clearTimeout(timer);clearInterval(watch);
  // Slow buffering is not a reason to request a new stream.
  retry.hidden=true;
  timer=setTimeout(fail,9000);
 }
 function seekCut(p,r){
  requested=r;started=false;seeking=r;monitor();
  p.seekTo(r.times[0],true);
  p.playVideo();
  if(p.getPlayerState()===1)stateChanged({target:p,data:1});
 }
 function reachedEnd(p,t){
  return started&&requested===queue[pos]&&sameFeed(p,requested)&&
   Number.isFinite(t)&&t>=requested.times[1]-0.15&&t<=requested.times[1]+1;
 }
 function interrupted(){
  started=false;
  clearInterval(watch);clearTimeout(timer);
  fail();
 }
 function advance(p){
  if(!current()||!started||finished||requested!==queue[pos])return;
  started=false;clearTimeout(timer);clearInterval(watch);
  retry.hidden=true;
  if(!sequence||pos+1>=queue.length){
   if(sequence)updateResume(null);
   finished=true;$("direct").hidden=true;
   // Only retain the player for cuts from the same match and edition.
   if(!$("reuse").checked||!jumpInPlayer||typeof p.seekTo!=="function"){
    generation++;holdPlayer=null;jumpInPlayer=null;player=null;p.destroy();$("screen").replaceChildren();
   }else{parked=true;if(p.getPlayerState()===1)p.pauseVideo()}
   $("status").textContent=sequence?"Fin de la selección.":"Fin de la acción.";return
  }
  if(queue[pos+1].local){play(pos+1,true,true);return}
  const previous=queue[pos];
  select(pos+1);
  const r=queue[pos];
  if($("reuse").checked && sameRecording(previous,r) && typeof p.seekTo==="function"){
   try{
    seekCut(p,r);
    return;
   }catch{/* Fall back to the original bounded load. */}
  }
  reloadCut(p,r);
 }
 function stateChanged(e){
    if(!current())return;
    const p=e.target,r=requested;
    if(finished){
     if(e.data===1){p.pauseVideo();if($("screen").hidden)return;hint("Corte finalizado. Elige otra jugada o repite el corte con los controles de FA360.")}
     return;
    }
    if(e.data!==3)buffering=false;
    if(e.data===1){
     // Provisional PLAYING/ENDED before the correct clock must not consume a cut.
     const first=p.getCurrentTime();
     started=!seeking&&queue[pos]===r&&sameFeed(p,r)&&inside(first,r);
     clearTimeout(timer);clearInterval(watch);retry.hidden=true;
     const desc=actionName(r)+" · "+direction(r);
     if(started)hint(desc);
     let last=first,since=Date.now();
     watch=setInterval(()=>{
      if(!current()||finished||requested!==r)return;
      const t=p.getCurrentTime(),desired=queue[pos];
      if(requested!==desired){
       if(sameFeed(p,desired)&&inside(t,requested))seekCut(p,desired);
       else if(Date.now()-since>9000)fail();
       return;
      }
      if(desired!==r)return;
      // seekTo drops endSeconds. Require the right clock before using it.
      if(!started){
       if(!sameFeed(p,r)||!inside(t,r)){
        if(Date.now()-since>(seeking?3500:9000))fail();
        return;
       }
       seeking=null;started=true;last=t;since=Date.now();retry.hidden=true;hint(desc);
      }
      if(t>=r.times[1]-0.15){
       const done=reachedEnd(p,t);
       p.pauseVideo();
       if(done)advance(p);else interrupted();
       return;
      }
      if(t>last){since=Date.now();last=t;retry.hidden=true;hint(desc)}
      else if(Date.now()-since>10000)fail();
     },100);
    }else if(e.data===0){
     // ENDED may be provisional, even after PLAYING inside this cut.
     if(!reachedEnd(p,p.getCurrentTime())){interrupted();return}
     advance(p);
    }
    else if(e.data===2){clearTimeout(timer);clearInterval(watch);hint("En pausa · toca ▶ para continuar.")}
    else if(e.data===3)monitor(true);
   }
 monitor();
 try{
  await youtube();if(!current())return;
  player=new YT.Player(frame,{events:{
   onReady:e=>{
     if(!current())return;
     const p=e.target,state=p.getPlayerState();
     if(typeof p.seekTo!=="function"&&requested!==queue[pos]){stop();$("status").textContent="El visor no admite el salto. Selecciona de nuevo la jugada.";return}
     if(typeof p.seekTo==="function")retry.onclick=()=>{
      if(!current()||finished||retry.hidden)return;
      const r=queue[pos];
      try{
       if(!sameFeed(p,r))throw Error();
       seekCut(p,r);
      }catch{
       clearTimeout(timer);clearInterval(watch);retry.hidden=true;
       hint("No se pudo retomar el corte. Prueba la reproducción manual.");
      }
     };
     // Selecting a row is a preview, never a request to play or seek.
     // Only retain a controllable player from the same broadcast.
     holdPlayer=row=>{
      if(!current()||presentation||!$("reuse").checked||(row&&!sameRecording(requested,row))||
         typeof p.seekTo!=="function"||typeof p.pauseVideo!=="function")return false;
      try{
       if(!sameFeed(p,requested))return false;
       if(!parked){
        if(![1,2].includes(p.getPlayerState())||!inside(p.getCurrentTime(),requested))return false;
        finished=true;
        clearTimeout(timer);clearInterval(watch);
        p.pauseVideo();
        parked=true;
       }
       $("screen").hidden=true;
       $("direct").hidden=retry.hidden=true;
       clearSelection();
       return requested;
      }catch{return false}
     };
     // Keep the active embed for user-selected clips from the same broadcast.
     // A seek may not trigger a new PLAYING event when already playing.
     jumpInPlayer=(index,continuous)=>{
      const target=queue[index];
      if(!current()||!sameRecording(requested,target)||typeof p.seekTo!=="function")return false;
      try{
       if(!finished&&p.getPlayerState()!==2&&(!started||seeking||p.getPlayerState()===3||!sameFeed(p,target))){
        return pending(index,continuous);
       }
       if(!finished&&![0,1,2].includes(p.getPlayerState()))return false;
       if(!sameFeed(p,target))return false;
       parked=false;finished=false;sequence=continuous;
       $("screen").hidden=false;$("direct").hidden=false;
       select(index);
       frame.title=fixture(target.match)+" · "+label(target);
       seekCut(p,target);
       $("screen").scrollIntoView({block:"center"});
       return true;
      }catch{return false}
     };
     // A spectator may already have pressed Play while the API was loading.
     if(state===1){if(!started)stateChanged({target:p,data:1});return}
     if(state===2||state===3||started)return;
     p.mute();
     p.playVideo();
    },
   onError:e=>{if(!current())return;
    if(parked&&$("screen").hidden){stop();return}
    holdPlayer=null;jumpInPlayer=null;clearTimeout(timer);clearInterval(watch);retry.hidden=true;
    hint([101,150].includes(e.data)?"El canal limita la reproducción integrada. Abre la acción en YouTube.":"Vídeo no disponible en este visor. Prueba el modo manual o YouTube.")},
   onAutoplayBlocked:manualStart,
   onStateChange:stateChanged
  }});
 }catch{if(current()){holdPlayer=null;jumpInPlayer=null;clearTimeout(timer);hint("Pulsa ▶ dentro del vídeo. El control de la secuencia no está disponible.")}}
}
$("direct").onclick=()=>play(pos,false);
$("play").onclick=()=>play(0,true,true);$("prev").onclick=()=>play(pos-1);$("next").onclick=()=>play(pos+1);
const json=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error();return r.json()};
// ISL 2026/27 · checked 17 Dec 2026. Minutes supplied by the first source.
// h and a preserve repeated restarts within the same minute. totals means no chronology.
// An unresolved conflict is displayed separately, never counted in either direction.
const cornerBook={
 "IND_1_super-league_3a9fc810405b0ac899ef":{"date":"2026-12-21","home":"506","away":"2354","score":[1,0],"h":["3","89"],"a":["90+4"],"url":"https://www.indiansuperleague.com/matchcentre/194694","second":"https://www.mykhel.com/football/x-match-center-194694/"},
 "IND_1_super-league_377a1af9f62427b4eda8":{"date":"2026-12-20","home":"3234","away":"1101","score":[1,2],"h":["30","76"],"a":["44","52","68","80","82","86","87"],"url":"https://www.mykhel.com/football/x-match-center-194692/","second":"https://www.indiansuperleague.com/matchcentre/194692"},
 "IND_1_super-league_8a38b2e8562b367b8387":{"date":"2026-12-20","home":"1499","away":"498","score":[0,0],"h":["5","25","44","54","65","66"],"a":["23","48","84","87","90+2"],"url":"https://www.totalcorner.com/stats/odisha-fc-vs-kerala-blasters/204741675","second":"https://www.mykhel.com/football/x-match-center-194693/"},
 "IND_1_super-league_bcec4f584b4bb143bdd8":{"date":"2026-12-17","home":"506","away":"1874","score":[2,2],"h":["15","23","37","57","66","73","74","74"],"a":["1","5","6","6","21","26","27","28","33","90+7"],"url":"https://www.totalcorner.com/stats/mumbai-city-fc-vs-mohun-bagan-sg/204741666"},
 "IND_1_super-league_ff1a7d04921efd0f2628":{"date":"2026-12-17","home":"656","away":"1102","score":[3,3],"h":["15","19","60","61","70","79","86","86","87","90+4"],"a":["37","44","45+4","82"],"url":"https://www.totalcorner.com/stats/bengaluru-vs-east-bengal-club/204741668"},
 "194634":{"date":"2026-10-10","home":"656","away":"3234","h":["30","36","43","51","79","87","89"],"a":["45"],"url":"https://www.totalcorner.com/stats/bengaluru-vs-sporting-club-delhi/201970132","second":"https://gioscore.com/football/match/bengaluru-sporting-delhi/19888234","score":[3,2]},
 "194635":{"date":"2026-10-10","home":"496","away":"505","h":["14","25","45","47","56","59","59"],"a":["17","90+7"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-chennaiyin-fc/201970134","second":"https://gioscore.com/football/match/chennaiyin-goa/19888233","score":[1,1]},
 "194636":{"date":"2026-10-11","home":"2354","away":"498","h":["20","23","25","28","84"],"a":["64","80"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-kerala-blasters/201970136","second":"https://gioscore.com/football/match/inter-kashi-kerala-blasters/19888231","score":[0,2]},
 "194637":{"date":"2026-10-11","home":"1101","away":"506","h":["12","21","45+2","56"],"a":["5","8","10","10","29","80","81","90+2","90+3","90+6"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-mumbai-city-fc/201970139","second":"https://gioscore.com/football/match/churchill-brothers-mumbai-city/19888229","score":[2,1]},
 "194638":{"date":"2026-10-12","home":"504","away":"1874","h":["28","56","64","72"],"a":["5","7","24","33","42","45+3","76","80"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-mohun-bagan-sg/201970143","second":"https://gioscore.com/football/match/atk-mohun-bagan-northeast-united/19888227","score":[1,0]},
 "194639":{"date":"2026-10-14","home":"1252","away":"1499","h":["30","59","61","77"],"a":["18","64","81","81"],"url":"https://www.totalcorner.com/stats/punjab-fc-vs-odisha-fc/201970146","second":"https://www.besoccer.com/match/minerva/delhi-dynamos-fc/2027244167","score":[2,1]},
 "194640":{"date":"2026-10-16","home":"3234","away":"1874","h":["8"],"a":["11","51","63","86","90+2"],"url":"https://www.totalcorner.com/stats/sporting-club-delhi-vs-mohun-bagan-sg/201970148","second":"https://gioscore.com/football/match/atk-mohun-bagan-sporting-delhi/19888224","score":[1,2]},
 "194641":{"date":"2026-10-17","home":"2354","away":"1499","h":["26","59","82"],"a":["39","42","56","56","63"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-odisha-fc/201970150","second":"https://gioscore.com/football/match/inter-kashi-odisha-fc/19888222","score":[1,1]},
 "194642":{"date":"2026-10-17","home":"656","away":"505","url":"https://www.netscores.com/football/bengaluru-chennaiyin-fc-live-112010","second":"https://www.besoccer.com/match/chennaiyin-fc/bengaluru-fc/2027244170","score":[2,0],"h":["9","10","88"],"a":["38","40","41","69","76","83","90"],"timeline":"https://soccertonic.com/match/19888220/Bengaluru-Chennaiyin-17-October-2026-Indian-Super-League/","replay":"https://www.youtube.com/watch?v=0XReoY9GNr4","reconstructed":true},
 "194643":{"date":"2026-10-18","home":"1101","away":"1102","url":"https://www.netscores.com/football/east-bengal-club-churchill-brothers-sc-live-288706","second":"https://www.besoccer.com/match/churchill-brothers/east-bengal-club/2027244171","score":[0,4],"h":["15","34","61"],"a":["70"],"timeline":"https://soccertonic.com/match/19888219/Churchill-Brothers-East-Bengal-18-October-2026-Indian-Super-League/","replay":"https://www.youtube.com/watch?v=b4Xo33p3SXo","reconstructed":true},
 "194644":{"date":"2026-10-18","home":"504","away":"498","h":["7","19","47","48","57","75","86","86","90+6"],"a":["9","12","13","38","50","72","90+4"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-kerala-blasters/201970171","second":"https://gioscore.com/football/match/kerala-blasters-northeast-united/19888217","score":[4,1]},
 "194645":{"date":"2026-10-19","home":"1252","away":"506","h":["4","58","79","90+3"],"a":["11","27","56","74"],"url":"https://www.totalcorner.com/stats/punjab-fc-vs-mumbai-city-fc/201970173","second":"https://www.besoccer.com/match/minerva/mumbai-city-fc/2027244173","score":[1,1]},
 "194646":{"date":"2026-10-23","home":"2354","away":"1102","h":["12","40"],"a":["90+5"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-east-bengal-club/202427405","second":"https://gioscore.com/football/match/east-bengal-inter-kashi/19888214","score":[1,5]},
 "194647":{"date":"2026-10-24","home":"1499","away":"504","h":["16","21","36","36"],"a":["5","24","48","78","79","90+5"],"url":"https://www.totalcorner.com/stats/odisha-fc-vs-northeast-united/202427407","second":"https://gioscore.com/football/match/northeast-united-odisha-fc/19888212","score":[0,0]},
 "194648":{"date":"2026-10-25","home":"1101","away":"1252","h":["54","59","60"],"a":["2","28","67"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-punjab-fc/202427416","second":"https://www.besoccer.com/match/churchill-brothers/minerva/2027244176","score":[2,3]},
 "194649":{"date":"2026-10-25","home":"498","away":"506","h":["14","16","19","40"],"a":["3","24","35","59","72","88"],"url":"https://www.totalcorner.com/stats/kerala-blasters-vs-mumbai-city-fc/202427420","second":"https://gioscore.com/football/match/kerala-blasters-mumbai-city/19888209","dispute":"https://www.besoccer.com/match/kerala-blasters-fc/mumbai-city-fc/2027244177","alt":[5,6],"score":[0,0],"official":"https://www.mumbaicityfc.com/schedule-fixtures-results/india-sl-kerala-blasters-fc-vs-mumbai-city-fc-live-score-match-194649","timeline":"https://soccertonic.com/match/19888209/Kerala-Blasters-Mumbai-City-25-October-2026-Indian-Super-League/","review":"https://www.youtube.com/watch?v=FgVvdqYDmW4&t=4121s","pending":"45"},
 "194650":{"date":"2026-10-26","home":"1874","away":"505","h":["10","11","13","45","65","69","69"],"a":["25","42","50","59","81","90+4","90+5"],"url":"https://www.totalcorner.com/stats/mohun-bagan-sg-vs-chennaiyin-fc/202427425","second":"https://www.besoccer.com/match/mohun-bagan-sg/chennaiyin-fc/2027244178","score":[1,0]},
 "194651":{"date":"2026-10-28","home":"496","away":"3234","h":["24","79","80","88"],"a":["30","34","46","47","90+4"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-sporting-club-delhi/202427429","second":"https://gioscore.com/football/match/goa-sporting-delhi/19888205","score":[1,1]},
 "194652":{"date":"2026-10-30","home":"504","away":"656","h":["69"],"a":["6","14","19","37","38","38","45+1","45+2","49","75","79"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-bengaluru/202427431","second":"https://gioscore.com/football/match/bengaluru-northeast-united/19888204","score":[1,1]},
 "194653":{"date":"2026-10-31","home":"505","away":"498","score":[0,0],"h":["4","17","17","18","32","36","41","42","66","81"],"a":["45","54","62","70"],"url":"https://www.indiansuperleague.com/matchcentre/194653","second":"https://www.livescore.mobi/football/india/indian-super-league/chennaiyin-fc-vs-kerala-blasters-fc/1900677/","timeline":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-kerala-blasters/202427444"},
 "194654":{"date":"2026-10-31","home":"1874","away":"1252","h":["22","63","74","83","86","86","86"],"a":["8","28","66","68","90+4","90+6"],"url":"https://www.totalcorner.com/stats/mohun-bagan-sg-vs-punjab-fc/202427460","second":"https://www.besoccer.com/match/minerva/mohun-bagan-sg/2027244182","score":[2,1]},
 "194655":{"date":"2026-11-01","home":"506","away":"3234","h":["23","54","82","87"],"a":["41","45+1","52","61","65","73"],"url":"https://www.totalcorner.com/stats/mumbai-city-fc-vs-sporting-club-delhi/202427462","second":"https://gioscore.com/football/match/mumbai-city-sporting-delhi/19888198","score":[2,3]},
 "194656":{"date":"2026-11-01","home":"2354","away":"496","h":["10","16","88"],"a":["23","30","64","65","73"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-fc-goa/202427464","second":"https://gioscore.com/football/match/goa-inter-kashi/19888197","score":[1,2]},
 "194657":{"date":"2026-11-05","home":"1101","away":"504","h":["15","35"],"a":["12","23","72"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-northeast-united/203203043","second":"https://www.besoccer.com/match/churchill-brothers/northeast-united-fc/2027244185","score":[0,2]},
 "194658":{"date":"2026-11-05","home":"1874","away":"1499","h":["1","12","18","32","32","34","35","37","41","59","71","90+5"],"a":["32","32","39","40","61","61","78"],"url":"https://www.totalcorner.com/stats/mohun-bagan-sg-vs-odisha-fc/203203046","second":"https://gioscore.com/football/match/atk-mohun-bagan-odisha-fc/19888193","halvesUrl":"https://www.besoccer.com/match/mohun-bagan-sg/delhi-dynamos-fc/2027244186","unreliableMinutes":true,"score":[3,2]},
 "194659":{"date":"2026-11-06","home":"496","away":"656","h":["61","70","90+7"],"a":["21","85"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-bengaluru/203203048","second":"https://www.besoccer.com/match/fc-goa/bengaluru-fc/2027244187","score":[1,2]},
 "194660":{"date":"2026-11-07","home":"2354","away":"3234","h":["16","17","23","56","71","45+39","90+3"],"a":["5","50","62"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-sporting-club-delhi/203203050","second":"https://gioscore.com/football/match/inter-kashi-sporting-delhi/19888190","score":[0,3]},
 "194661":{"date":"2026-11-07","home":"505","away":"1102","h":["7","17","21","22","31","72","82","90+2"],"a":["14","23","45+3","55","69","70","77","78","78"],"url":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-east-bengal-club/203203052","second":"https://gioscore.com/football/match/chennaiyin-east-bengal/19888187","score":[5,3]},
 "194662":{"date":"2026-11-20","home":"1102","away":"3234","h":["9","20","28","34","38","38","74","76","90+3"],"a":["49","56","67"],"url":"https://www.totalcorner.com/stats/east-bengal-club-vs-sporting-club-delhi/203964202","second":"https://www.besoccer.com/match/east-bengal-club/hyderabad-fc/2027244190","score":[2,2]},
 "194663":{"date":"2026-11-20","home":"656","away":"506","h":["7","10","22","27"],"a":["15","39","44","76"],"url":"https://www.totalcorner.com/stats/bengaluru-vs-mumbai-city-fc/203964211","second":"https://gioscore.com/football/match/bengaluru-mumbai-city/19665496","score":[2,0]},
 "194664":{"date":"2026-11-21","home":"505","away":"1252","h":["6","34","45+2","49","52"],"a":["22","41","88"],"url":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-punjab-fc/203964215","second":"https://www.besoccer.com/match/chennaiyin-fc/minerva/2027244192","score":[1,1]},
 "194665":{"date":"2026-11-21","home":"504","away":"496","h":["5","27","29","38","52","55","67"],"a":["3","82","90+1"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-fc-goa/203964217","second":"https://gioscore.com/football/match/goa-northeast-united/19665498","score":[0,1]},
 "194666":{"date":"2026-11-22","home":"1101","away":"1874","h":["29","40","45+3","60","71"],"a":["44","90+5"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-mohun-bagan-sg/203964219","second":"https://gioscore.com/football/match/atk-mohun-bagan-churchill-brothers/19888260","score":[1,2]},
 "194667":{"date":"2026-11-24","home":"504","away":"3234","h":["2","2","22","33","47","68","68","70","87"],"a":["11","12","13","19","65"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-sporting-club-delhi/203964221","second":"https://www.besoccer.com/match/northeast-united-fc/hyderabad-fc/2027244195","score":[1,1]},
 "194668":{"date":"2026-11-27","home":"2354","away":"1101","h":["81"],"a":["45+1","57"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-churchill-brothers-sc/203964223","second":"https://gioscore.com/football/match/churchill-brothers-inter-kashi/19325151","score":[0,1]},
 "194669":{"date":"2026-11-29","home":"496","away":"498","h":["9","11","49","88","88"],"a":["37","40","42","45","56"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-kerala-blasters/203964225","second":"https://gioscore.com/football/match/goa-kerala-blasters/19676262","score":[2,3]},
 "194670":{"date":"2026-11-29","home":"1102","away":"1874","h":["23","47","48","55","71","84","90+1"],"a":["6","26","33","64","88"],"url":"https://www.totalcorner.com/stats/east-bengal-club-vs-mohun-bagan-sg/203964227","second":"https://www.besoccer.com/match/east-bengal-club/mohun-bagan-sg/2027244198","score":[0,1]},
 "194671":{"date":"2026-11-28","home":"505","away":"506","h":["13","55","60","66","90"],"a":["26","33","52","74","83","90+6"],"url":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-mumbai-city-fc/205115038","second":"https://gioscore.com/football/match/chennaiyin-mumbai-city/19665556","score":[2,0]},
 "194672":{"date":"2026-11-30","home":"504","away":"1252","h":["5","60","73","74","90+4"],"a":["66","80","86"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-punjab-fc/203964238","second":"https://www.netscores.com/football/punjab-fc-northeast-united-live-105490","timeline":"https://www.sportytrader.com/en/results-live/northeast-united-punjfc-8861450/","score":[3,0]},
 "194673":{"date":"2026-12-04","home":"1499","away":"656","h":["26","38"],"a":["3","29","30","34","45","45+3","74","78"],"url":"https://www.totalcorner.com/stats/odisha-fc-vs-bengaluru/204346128","second":"https://gioscore.com/football/match/bengaluru-odisha-fc/19665486","score":[1,2]},
 "194674":{"date":"2026-12-04","home":"1102","away":"1252","h":["6","7","9","16","18","46","46","57","58","59","67","68","82","90+5"],"a":["8","29","44","72"],"url":"https://www.totalcorner.com/stats/east-bengal-club-vs-punjab-fc/204346136","second":"https://www.besoccer.com/match/minerva/east-bengal-club/2027244202","score":[0,1]},
 "194675":{"date":"2026-12-05","home":"496","away":"506","h":["31","32","41"],"a":["7","13","59","67","82"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-mumbai-city-fc/204346138","second":"https://gioscore.com/football/match/goa-mumbai-city/19665503","score":[2,0]},
 "194676":{"date":"2026-12-05","home":"2354","away":"1874","h":[],"a":["8","12","82","84","90+4"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-mohun-bagan-sg/204346140","second":"https://www.netscores.com/football/mohun-bagan-sg-inter-kashi-fc-live-259524","score":[2,2]},
 "194677":{"date":"2026-12-06","home":"498","away":"1101","h":["7","7","36","43","44","49","89"],"a":["28","47","63","69","70","84"],"url":"https://www.totalcorner.com/stats/kerala-blasters-vs-churchill-brothers-sc/204346143","second":"https://gioscore.com/football/match/churchill-brothers-kerala-blasters/19888249","score":[4,1]},
 "194678":{"date":"2026-12-06","home":"504","away":"505","h":[],"a":["2","4","7","44","81"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-chennaiyin-fc/204346145","second":"https://gioscore.com/football/match/chennaiyin-northeast-united/19665480","score":[1,3]},
 "194679":{"date":"2026-12-09","home":"1499","away":"496","h":["45+2","61","71","90+3"],"a":["33","88"],"url":"https://www.totalcorner.com/stats/odisha-fc-vs-fc-goa/204346148","second":"https://gioscore.com/football/match/goa-odisha-fc/19665513","timeline":"https://www.playmakerstats.com/live/2026-12-09-odisha-fc-fc-goa/12735155","score":[3,5]},
 "194680":{"date":"2026-12-09","home":"1874","away":"656","h":["20","21","58","74","75","86"],"a":["7","15","34"],"url":"https://www.totalcorner.com/stats/mohun-bagan-sg-vs-bengaluru/204346150","second":"https://www.besoccer.com/match/mohun-bagan-sg/bengaluru-fc/2027244208","score":[0,1]},
 "194681":{"date":"2026-12-10","home":"498","away":"3234","h":["9","28","60","60"],"a":["16","37","44","45+3","62","65","90"],"url":"https://www.totalcorner.com/stats/kerala-blasters-vs-sporting-club-delhi/204346156","second":"https://www.besoccer.com/match/kerala-blasters-fc/hyderabad-fc/2027244209","score":[1,1]},
 "194682":{"date":"2026-12-10","home":"505","away":"1101","h":["11","26","52"],"a":["31","45","45","45+2","90","90"],"url":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-churchill-brothers-sc/204346158","second":"https://www.besoccer.com/match/chennaiyin-fc/churchill-brothers/2027244210","score":[4,0]},
 "194683":{"date":"2026-12-12","home":"2354","away":"504","h":["86"],"a":["45+1","53","61","61","64","65"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-northeast-united/204741643","second":"https://betmaansports.com/match/football/17212475/inter-kashi-fc-vs-northeast-united-fc/","score":[0,4]},
 "194684":{"date":"2026-12-13","home":"506","away":"1102","h":["12","49","49"],"a":["16","17","63","90"],"url":"https://www.totalcorner.com/stats/mumbai-city-fc-vs-east-bengal-club/204741646","second":"https://www.besoccer.com/match/mumbai-city-fc/east-bengal-club/2027244212","official":"https://www.mumbaicityfc.com/schedule-fixtures-results/india-sl-mumbai-city-fc-vs-east-bengal-fc-live-score-match-194684","score":[0,2]},
 "194685":{"date":"2026-12-13","home":"1101","away":"496","h":["33","45"],"a":["35","66","67","71","74","82","83","89","90+7"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-fc-goa/204741648","second":"https://gioscore.com/football/match/churchill-brothers-goa/19888241","score":[2,2]},
 "194686":{"date":"2026-12-14","home":"498","away":"1252","h":["24","58","58","90+6","90+7"],"a":["19","22","45"],"url":"https://www.netscores.com/football/punjab-fc-kerala-blasters-live-126695","second":"https://betmaansports.com/match/football/17212472/kerala-blasters-vs-punjab-fc/","score":[0,0]},
 "IND_1_super-league_25d0456c2c38f4294fb1":{"date":"2026-12-16","home":"505","away":"2354","score":[2,0],"h":["24"],"a":["56","85","86"],"url":"https://www.totalcorner.com/stats/chennaiyin-fc-vs-inter-kashi-fc/204741658","second":"https://scorwave.com/football/match/chennaiyin-vs-inter-kashi-2026-12-16/"},
 "IND_1_super-league_7b05fe823a9b9bc4bf7b":{"date":"2026-12-16","home":"1499","away":"3234","score":[0,1],"h":["11","32","36","51","86","88"],"a":["7","12"],"url":"https://www.netscores.com/football/odisha-fc-sporting-club-delhi-live-249923","second":"https://www.scorestv.com/en/match/odisha-fc-sc-delhi-2749878/stats"},
 "IND_1_super-league_f03656e75e4efcfd8dc3":{"date":"2026-12-22","home":"656","away":"1252","score":[0,0],"h":["7","7","44","59","70"],"a":["18","18","28","58"],"url":"https://www.indiansuperleague.com/matchcentre/194696"},
 "IND_1_super-league_105bcfa4a8697e84fa18":{"date":"2026-12-22","home":"496","away":"1874","score":[2,1],"h":["2","17","43","44","76","90+5"],"a":["31","40","48","54","55","80","81","86","88"],"url":"https://www.indiansuperleague.com/matchcentre/194697"}
};
const sourceNames={"www.playmakerstats.com":"PlaymakerStats","www.sportytrader.com":"SportyTrader","www.mykhel.com":"myKhel","www.indiansuperleague.com":"ISL","www.mumbaicityfc.com":"Mumbai City FC","soccertonic.com":"SoccerTonic","www.youtube.com":"ISL","www.totalcorner.com":"TotalCorner","gioscore.com":"GioScore","www.netscores.com":"NetScores","www.besoccer.com":"BeSoccer","betmaansports.com":"Betmaan Sports","www.scorestv.com":"ScoresTV","scorwave.com":"Scorwave"};
const sourceName=url=>sourceNames[new URL(url).hostname]||new URL(url).hostname;
function cornerEntry(m){
 const same=c=>c.date===m.date&&c.home===m.home.id&&c.away===m.away.id;
 // Result-only fixtures receive a different identifier when spatial data arrive.
 const c=cornerBook[m.id]||Object.values(cornerBook).find(same);
 return c&&m.score&&same(c)&&c.score.join()===m.score.join()?c:null;
}
function closureLabel(row){
 return row[7].status==="duplicate"?"17′ · Duplicado de 16:44. Se conserva el saque de 17:08.":"90+3′ · Córner concedido sin ejecución verificada.";
}
function reviewPanel(matches,club,side,kind){
 const panel=$("cornerArchive");
 panel.hidden=true;panel.replaceChildren();
 if(goalMode||presentation||kind&&kind!=="FromCorner")return;
 const report=cornerCoverage(matches,matches.flatMap(m=>actions([m],m.home.id,"FromCorner")),cornerEntry);
 const entries=archivedCorners(report,club?.id,side);
 if(!entries.length)return;
 panel.hidden=false;
 const n=entries.reduce((sum,e)=>sum+e.minutes.length,0);
 const count=entries.filter(e=>e.refs.length).length;
 panel.append(el("summary","Anotaciones excluidas del vídeo · "+n),
  el("p","Se conserva el acta. Estas referencias quedan fuera de la reproducción y de los pendientes."));
 const grid=el("div","");
 if(count&&count<entries.length){
  const only=el("button","Grupos con vídeo de revisión · "+count);
  only.setAttribute("aria-pressed","false");
  only.onclick=()=>{
   const enabled=only.getAttribute("aria-pressed")!=="true";
   only.setAttribute("aria-pressed",String(enabled));
   only.textContent=enabled?"Mostrar todos · "+entries.length:"Grupos con vídeo de revisión · "+count;
   for(const card of grid.children)card.hidden=enabled&&card.dataset.hasReview==="0";
  };
  panel.append(only);
 }
 for(const {match,team,minutes,refs} of entries){
  const card=el("section","");
  card.dataset.hasReview=String(refs.length);
  card.append(el("small",match.date+" · "+fixture(match)),el("strong",team.name+" · "+minutes.join(", ")));
  for(const row of cornerExclusions(match,cornerEntry(match)))card.append(el("p",closureLabel(row)));
  for(const [minute,lang,video,cue,note,start=cue-12,context] of refs){
   const details=el("details","");
   const title=(context||minute)+" · "+(lang==="hi"?"Hindi":lang==="vertical"?"Vertical":"Inglés")+" · "+clock(cue);
   const r={match,video,times:[start,start+30],description:title};
   const jump=el("a","Abrir en YouTube desde "+clock(start)+" ↗");
   jump.href=link(r);jump.rel="noopener";jump.target="_blank";
   details.append(el("summary","Revisar "+title),el("p",note+" Tramo orientativo de 30 s."),jump);
   details.ontoggle=()=>{
    details.querySelector("iframe")?.remove();
    if(!details.open||!details.isConnected||presentation)return;
    stop();
    for(const other of panel.querySelectorAll("details[open]"))if(other!==details)other.open=false;
    details.append(frameFor(r,false));
   };
   card.append(details);
  }
  grid.append(card);
 }
 panel.append(grid);
 panel.ontoggle=()=>{if(!panel.open)for(const child of panel.querySelectorAll("details[open]"))child.open=false};
}
function leagueCorners(matches,clips,kind){
 const panel=$("cornerBook");
 if(kind&&kind!=="FromCorner")return;
 const report=cornerCoverage(matches,clips,cornerEntry);
 const detail=el("details",""),grid=el("div","");
 detail.append(el("summary",report.known?"Córners por partido · "+report.linked+" de "+report.eligible+" con corte estimado · "+report.missing+" pendientes":"Córners por partido · recuento pendiente"));
 detail.append(el("p","Recuento disponible en "+report.known+" de "+matches.length+" partidos. "+(report.withoutCount?report.withoutCount+" cortes adicionales sin recuento de referencia. ":"")+"Las cifras comparan cantidades por equipo. Los tiempos se estiman con la narración."));
 if(report.excluded)detail.append(el("p",report.total+" anotaciones de origen · "+report.excluded+" fuera del recuento de vídeo"));
 for(const {m,sides,missing,closed} of report.fixtures){
  const card=el("div","");
  card.append(el("strong",m.date+" · "+(missing===null?"Sin recuento":missing?missing+(missing===1?" pendiente":" pendientes"):"Cifras coincidentes")));
  for(const row of closed)card.append(el("p",closureLabel(row)));
  for(const {team,n,eligible:total=null} of sides){
   const link=el("a",team.name+" · "+n+(total===null?" cortes":" de "+total)+" ↗");
   link.href="videoteca-abp.html?"+new URLSearchParams({...(presentation?{source:"local"}:{}),team:team.name,scope:m.id,kind:"FromCorner",side:"for"});
   card.append(link);
  }
  grid.append(card);
 }
 detail.append(grid);panel.replaceChildren(detail);panel.hidden=false;
}
function showCorners(matches,team,kind,side,rows){
 const panel=$("cornerBook");
 panel.replaceChildren();
 panel.hidden=!!kind&&kind!=="FromCorner";
 if(panel.hidden)return;
 const list=el("details",""),body=el("div","");
 const byMatch=new Map();
 let clips=0;
 for(const r of rows){
  if(r.situation!=="FromCorner"||!r.times||!(r.local||r.video)||(presentation&&!r.local))continue;
  const key=r.match.id+"/"+r.side;
  byMatch.set(key,(byMatch.get(key)||0)+1);
  clips++;
 }
 let pending=0,unmatched=0,wonClips=0,againstClips=0;
 let count=0,won=0,against=0,dated=0,disputed=0;
 for(const m of matches){
  const c=cornerEntry(m),line=el("div","");
  line.append(el("strong",m.date+" · "+fixture(m)));
  if(!c){
   line.append(el("p","Recuento de córners no disponible"));
  }else{
   if(c.dispute){
    disputed++;
    line.append(el("p","Local–visitante · "+sourceName(c.official)+" identifica los lanzadores de los "+(c.h.length+c.a.length)+" saques ("+c.h.length+"–"+c.a.length+"). "+sourceName(c.dispute)+" registra "+c.alt.join("–")+". SoccerTonic señala un córner adicional en el "+c.pending+"′ sin confirmar equipo ni ejecución. Su resumen coincide con el club. Se conserva el aviso sin sumarlo."));
   }
   if(m.id==="194672"){
    if(!side||side===(team===c.home?"for":"against")){
     line.append(el("p","NorthEast · La narración en hindi y el registro de eventos sitúan una falta antes de los córneres del 73′ y el 74′. El cabezazo de Ajaraie del 72′ figura en Otras ABP, aunque PitchAPI lo clasifica como córner."));
    }
    if(!side||side===(team===c.away?"for":"against")){
     line.append(el("p","Punjab · Suhail remata en el 80′. En el 86′ se cuentan un saque y dos intentos registrados, sin asignar el primer contacto."));
    }
    if(!presentation){
     const homeSide=side?side===(team===c.home?"for":"against"):team===c.home;
     const a=el("a","Contrastar en hindi · "+(homeSide?"falta del 72′":"córner del 80′")+" ↗");
     a.href="https://www.youtube.com/watch?v=m6rWnGAeT6U&t="+(homeSide?7180:7653)+"s";
     a.target="_blank";a.rel="noopener";line.append(a);
    }
   }
   if(m.id==="194684"&&(!side||side===(team===c.home?"for":"against"))){
    line.append(el("p","El club registra dos saques de Puipuia en el 48′ de su reloj, con un remate a puerta de Majcen entre ambos. TotalCorner los sitúa en el 49′."));
   }
   const closed=cornerExclusions(m,c);
   if(!side||side===(team===c.home?"for":"against"))
    for(const row of closed)line.append(el("p",closureLabel(row)));
   if(m.id==="194682")line.append(el("p","El primer córner de Chennaiyin figura en el 11′ de TotalCorner. El remate de gol de Imanishimwe figura en el 9′. Se conserva una sola jugada."));
   if(m.id==="194639")line.append(el("p","El primer córner de Odisha aparece en el 18′ del proveedor. La ISL sitúa el gol de Thoiba tras ese saque en el 15′. Se cuenta una sola vez."));
   if(m.id==="194658")line.append(el("p","BeSoccer registra 9–4 córners en la primera parte y 3–3 en la segunda (local–visitante). TotalCorner agrupa cuatro en el 32′. Los minutos de esa fuente están en revisión. El minuto del remate puede diferir del saque."));
   if(m.id==="194635"&&(!side||side===(team===c.home?"for":"against"))){
    line.append(el("p","Goa · Dos saques distintos en el 59′. Sin asignación individual del remate de Ortiz. El remate de Udanta Singh del 71′ figura como córner en los datos de remates, pero la narración en hindi indica saque de banda. Se conserva para revisión fuera del recuento de saques."));
    if(!presentation){
     const a=el("a","Revisar el 71′ · narración en hindi ↗");
     a.href="https://www.youtube.com/watch?v=wSlqW9VBdec&t=6370s";a.target="_blank";a.rel="noopener";line.append(a);
    }
   }
   if(c.reconstructed)line.append(el("p","Asignación por equipo reconstruida a partir de los minutos de SoccerTonic, el reparto por partes de BeSoccer y la narración de la ISL."));
   {
    const home=team===c.home;
    const minutes=c.totals?null:[c.h.slice(),c.a.slice()];
    for(const row of closed)minutes[0].splice(minutes[0].indexOf(row[4]),1);
    const pair=c.totals||minutes.map(ts=>ts.length);
    count++;won+=pair[home?0:1];against+=pair[home?1:0];
    if(!c.totals)dated++;
    for(const [key,name,i] of [["for","A favor",home?0:1],["against","En contra",home?1:0]]){
     if(side&&side!==key)continue;
     const times=c.totals?"Minutos pendientes":minutes[i].map(x=>x+"′").join(", ")||"Ninguno";
     line.append(el("p",name+" ("+pair[i]+")"+((c.unreliableMinutes)?" · minutos del proveedor en revisión":" · "+times)));
     if(i===0&&closed.length)line.append(el("p","Acta ISL · "+c.h.length+" · "+c.h.map(x=>x+"′").join(", ")));
     const linked=byMatch.get(m.id+"/"+key)||0;
     pending+=Math.max(0,pair[i]-linked);
     unmatched+=Math.max(0,linked-pair[i]);
     if(key==="for")wonClips+=linked;else againstClips+=linked;
     if(pair[i]||linked)line.append(el("p",(presentation?"Cortes propios":"Intervalos estimados o propios")+" · "+linked+" para "+pair[i]+(pair[i]===1?" córner":" córners")+(linked<pair[i]?" · Cobertura parcial":"")));
     if(c.unreliableMinutes){
      const raw=el("details","");
      raw.append(el("summary","Ver minutos originales de "+sourceName(c.url)+" · "+name),el("p",times));
      line.append(raw);
     }
    }
   }
   for(const url of [c.url,c.second,c.halvesUrl,c.official,c.dispute,c.timeline,c.replay,c.review].filter(Boolean)){
    if(presentation&&/youtube\.com|youtu\.be/.test(url))continue;
    const a=el("a",(url===c.review?"Revisar el "+c.pending+"′ en la retransmisión":sourceName(url)+(url===c.halvesUrl?" · por partes":url===c.official?" · lanzadores":url===c.replay?" · partido":url===c.timeline||url===c.url&&!c.totals&&!c.reconstructed?" · minutos":" · total"))+" ↗");
    a.href=url;a.target="_blank";a.rel="noopener";line.append(a);
   }
  }
  body.append(line);
 }
 const totals=[side!=="against"?won+" a favor":"",side!=="for"?against+" en contra":""].filter(Boolean).join(" · ");
 const full=count===matches.length;
 panel.append(el("h2",count?(full?"Córners para vídeo":"Córners para vídeo · recuento parcial")+" · "+totals:"Córners · sin recuento verificado"));
 panel.append(el("p","Cobertura de córners · "+count+" de "+matches.length+" partidos de liga · "+dated+" con minutos"+(disputed?" · "+disputed+" aviso sin sumar en revisión":"")+(!full?" · Solo se suman los partidos contrastados.":"")));

 panel.append(el("p","Intervalos de vídeo de córner · "+clips+" · Un saque puede generar varios remates o ninguno. El filtro de vídeo no cambia el recuento."));
 if(count){
  const progress=[side!=="against"?wonClips+" de "+won+" a favor":"",side!=="for"?againstClips+" de "+against+" en contra":""].filter(Boolean).join(" · ");
  panel.append(el("strong",(presentation?"Cortes propios":"Cortes en partidos con recuento")+" · "+progress));
  if(pending)panel.append(el("p",pending+(presentation?" sin archivo local":pending===1?" córner pendiente de vídeo":" córners pendientes de vídeo")+" en estos partidos."));
  if(unmatched)panel.append(el("p",unmatched+" cortes por contrastar con el recuento."));
  const other=clips-wonClips-againstClips;
  if(other)panel.append(el("p",other+(other===1?" corte adicional en partidos sin recuento.":" cortes adicionales en partidos sin recuento.")));
 }
 if(count||disputed){
  list.append(el("summary","Minutos, vídeos y fuentes por partido"),body);list.open=matches.length===1;
  panel.append(list);
 }
}
async function init(){
 const manifest=await json("./data/verified/isl-advanced-spatial-current.json");
 const advanced=await json(manifest.path),clubs=rivalsAvailable(advanced);
 let results=null;
 try{results=validateCurrentResults(await json(CURRENT_RESULTS_URLS.data))}catch{}
 for(const c of clubs)$("team").add(new Option(c.name,c.name));
 for(const [key,name] of Object.entries(kinds)){
  $("kind").add(new Option(name,key));
  if(key==="FromCorner")$("kind").add(new Option(cornerGoalTitle,"CornerGoal"));
 }
 const field=id=>$(id).value;
 const restore=id=>{if([...$(id).options].some(o=>o.value===query.get(id)))$(id).value=query.get(id)};
 restore("team");if(!goalMode)restore("kind");restore("side");
 const replays=new Map();
 const leagueMatches=[...new Map(clubs.flatMap(c=>selectRivalSampleFixtures({advanced,team:c.name,results,sampleMode:"all"})).map(m=>[m.id,m])).values()].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 // A replay can arrive before the event feed. Keep the fixture in the sample
 // without assigning a score, shot or clip from any other match.
 try{
  const catalog=await json("./data/verified/isl-streams.json");
  if(catalog.season==="2026/27")for(const item of catalog.matches){
   if(!item.replay||!/^[-a-zA-Z0-9_]{11}$/.test(item.video||""))continue;
   const home=clubs.find(c=>c.name===item.home),away=clubs.find(c=>c.name===item.away);
   if(!home||!away)continue;
   const existing=leagueMatches.find(m=>m.date===item.date&&m.home.id===home.id&&m.away.id===away.id);
   if(existing){
    // Keep detailed shot IDs. Only normalize a result-only row for the same fixture.
    if(existing.resultOnly&&cornerBook[item.id]&&cornerEntry(existing)&&!broadcasts[existing.id])existing.id=item.id;
    replays.set(existing.id,item);
    continue;
   }
   if(item.date<=advanced.cutoff||leagueMatches.some(m=>m.id===item.id||(m.home.id===home.id&&m.away.id===away.id)))continue;
   replays.set(item.id,item);
   const known=cornerBook[item.id];
   const score=known?.date===item.date&&known.home===home.id&&known.away===away.id?known.score:null;
   leagueMatches.push({id:item.id,date:item.date,home,away,score,shots:null,resultOnly:true});
  }
  leagueMatches.sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 }catch{} // The event feed is still usable independently.
 let referenceCount=0;
 function labelSources(){
  const i=Math.max(0,['es','en','fr','de','ar'].indexOf(document.documentElement.lang.split('-')[0]));
  const text=s=>s.split('|')[i];
  const source=$("librarySources"),button=$("showReferences");
  source.hidden=false;
  $("kindSource").textContent=text(presentation?'Cortes locales por tipo|Local clips by type|Extraits locaux par type|Lokale Clips nach Typ|المقاطع المحلية حسب النوع':'Cortes locales y de YouTube por tipo|Local and YouTube clips by type|Extraits locaux et YouTube par type|Lokale und YouTube-Clips nach Typ|المقاطع المحلية ويوتيوب حسب النوع');
  button.hidden=!presentation||!referenceCount;
  button.textContent=text('Ver referencias en YouTube|Show YouTube references|Voir les repères YouTube|YouTube-Verweise anzeigen|عرض مراجع يوتيوب')+' ('+referenceCount+') · '+text('Posibles anuncios|Ads possible|Publicité possible|Werbung möglich|قد تظهر إعلانات');
 }
 $("showReferences").onclick=()=>{if(presentation&&referenceCount)$("online").click()};
 window.addEventListener('fa360-language',labelSources);
 const sample=club=>leagueMatches.filter(m=>!club||[m.home.id,m.away.id].includes(club.id));
 const resultText=m=>m.score?m.score.join("–"):"Marcador pendiente";
 function showUncovered(matches,rows,queue){
  const panel=$("uncovered");
  panel.replaceChildren();panel.hidden=true;
  if(presentation)return;
  const timed=new Set(queue.map(r=>r.match.id));
  const missing=matches.filter(m=>!timed.has(m.id));
  if(!missing.length)return;
  panel.hidden=false;panel.open=missing.length===1||!queue.length;
  panel.append(el("summary",missing.length===1?"1 partido sin corte con estos filtros":missing.length+" partidos sin corte con estos filtros"));
  for(const m of missing){
   const card=el("section",""),bar=el("div",""),replay=replays.get(m.id),video=replay?.video||broadcasts[m.id];
   const recorded=rows.filter(r=>r.match.id===m.id);
   const reason=goalMode&&m.score?.every(n=>n===0)?"Partido sin goles.":
    goalMode&&recorded.length?recorded.map(r=>r.description).join(" · ")+" · Tiempo de vídeo pendiente.":
    goalMode&&m.score&&m.score[0]+m.score[1]>0&&!field("side")?"Goles pendientes de registrar.":"Sin cortes disponibles para esta selección.";
   card.append(el("strong",m.date+" · "+fixture(m)+" · "+resultText(m)),el("p",reason));
   if(video){
    const a=el("a",replay?"Ver partido en FA360 ↗":"Partido completo ↗");
    a.href=replay?"partidos-isl.html?"+new URLSearchParams({view:"full",scope:replay.id,team:m.home.name}):link({video});
    a.target="_blank";a.rel="noopener";bar.className="bar";
    bar.append(a,browserCopy(link({video})));card.append(bar);
   }else card.append(el("small","Repetición pendiente"));
   panel.append(card);
  }
 }
 function scopes(){
  const previous=field("scope");
  $("scope").length=5;
  const club=clubs.find(c=>c.name===field("team"));
  for(const m of sample(club))
   $("scope").add(new Option(m.date+" · "+fixture(m),m.id));
  // An explicit fixture survives a change of perspective to the other club.
  $("scope").value=[...$("scope").options].some(o=>o.value===previous)?previous:"all";
 }
 scopes();restore("scope");
 if(field('team')&&query.has('matchDate')&&!query.has('scope')){
  const candidates=sample(clubs.find(c=>c.name===field('team'))).filter(m=>m.date===query.get('matchDate'));
  if(candidates.length===1)$('scope').value=candidates[0].id;
 }
 if(query.get("event")||query.get("pending")==="1")$("timed").checked=false;
 // Audit the actual cut selection, including timed rows excluded by local-only mode.
 function preparation(rows){
  const clips=playlist(rows), own=clips.filter(r=>r.local).length, online=clips.length-own;
  remoteCount=online;
  $("sourceBreakdown").textContent=own+" locales · "+online+" de YouTube";
  const uncut=rows.length-clips.length;
  $("extraRows").textContent=uncut?uncut+(goalMode?" goles sin corte propio.":" acciones sin corte propio. Varios remates pueden proceder de un mismo saque."):"";
  $("sourceNote").textContent=presentation?
    (own?"Se reproducirán solo los "+own+" cortes locales.":"Sin cortes locales. La reproducción no abrirá YouTube.") :
    (online?"La selección incluye YouTube. Puede haber anuncios.":own?"Todos los cortes disponibles tienen archivo local.":"No hay cortes para estos filtros.");
  const list=$("byRecording");
  list.replaceChildren();
  const files=new Map();
  for(const r of clips){
   if(!files.has(r.match.id))files.set(r.match.id,{m:r.match,total:0,n:0});
   const item=files.get(r.match.id);item.total++;if(r.local)item.n++;
  }
  for(const {m,total,n} of [...files.values()].sort((a,b)=>(b.total-b.n)-(a.total-a.n))){
   const row=el("div",""),title=el("span",m.date+" · "+fixture(m));
   title.append(el("small",n+" de "+total+" cortes con archivo local"));
   row.append(title);
   if(n<total&&[...$("recordingMatch").options].some(o=>o.value===m.id)){
    const btn=el("button","Vincular");
    btn.onclick=()=>{
     $("recordingMatch").value=m.id;recordingInfo();$("libraryFiles").open=true;
     $("setup").open=false;$("recordingMatch").focus();$("libraryFiles").scrollIntoView({block:"center"});
    };
    row.append(btn);
   }
   list.append(row);
  }
  $("accountOption").hidden=presentation;
  if(presentation){
   accountPlayer=false;$("useAccount").checked=false;$("accountHelp").removeAttribute("href");
  }else $("accountHelp").href="https://support.google.com/youtube/answer/7437519?hl=es";
  $("useAccount").disabled=presentation;
  $("room").disabled=!queue.length;
  if(!document.body.classList.contains("room"))$("room").textContent=online&&!presentation?"Modo sala · YouTube":"Modo sala";
  $("roomSource").textContent=presentation?"Solo archivos locales":online?"Incluye YouTube · posibles anuncios":"Archivos locales";
  if(!queue.length)room(false);
 }
 function room(enabled){
  document.body.classList.toggle("room",enabled);
  $("room").textContent=enabled?"Salir de sala":remoteCount&&!presentation?"Modo sala · YouTube":"Modo sala";
  $("room").setAttribute("aria-pressed",String(enabled));
  $("roomSource").hidden=!enabled;
  if(enabled){
   for(const detail of $("cornerArchive").querySelectorAll("details[open]"))detail.open=false;
   document.querySelector(".stage").scrollTop=0;
  }
 }
 const safe=$("safeRoom");
 $("clean").onclick=()=>{
  stop();
  for(const detail of $("cornerArchive").querySelectorAll("details[open]"))detail.open=false;
  for(const frame of $("cornerArchive").querySelectorAll("iframe"))frame.remove();
  const cuts=queue.filter(r=>r.local?.file).map(r=>({file:r.local.file,title:fixture(r.match)+" · "+label(r),a:r.times[0],b:r.times[1],length:r.local.duration}));
  const frame=document.createElement("iframe");
  frame.title="Sala local ISL";frame.src="./sala-isl.html?v=20261225s&"+new URLSearchParams({lang:document.documentElement.lang,team:field("team")});
  frame.onload=()=>frame.contentWindow?.postMessage({type:"fa360:cuts",cuts,remote:remoteCount},location.origin);
  safe.replaceChildren(frame);safe.showModal();
 };
 let remoteCount=0;
 window.addEventListener("message",e=>{
  if(e.origin===location.origin&&e.source===safe.firstChild?.contentWindow&&e.data==="fa360:close")safe.close();
 });
 safe.onclose=()=>{safe.replaceChildren();$("clean").focus()};
 $("room").onclick=()=>room(!document.body.classList.contains("room"));
 document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&document.body.classList.contains("room")){room(false);$("room").focus()}
 });
 $("useAccount").onchange=()=>{
  accountPlayer=$("useAccount").checked;
  render();
 };
 function refilter(){render(undefined,true)}
 function render(focus,keepPlayer=false){
  // A filter change can pause a loaded cut, but must never start a stream.
  const held=keepPlayer&&holdPlayer?.();
  if(!held)stop();
  $("rows").replaceChildren();queue=[];$("reuseOption").hidden=true;$("queue").textContent="";$("play").disabled=true;
  const club=clubs.find(c=>c.name===field("team"));
  $("summary").textContent="";$("notice").textContent="";$("now").textContent="Selecciona un equipo para empezar";
  $("side").disabled=!club;
  if(!club)$("side").value="";
  if(presentation)rememberSource(true);
  $("side").closest("label").hidden=!club;
  const params=new URLSearchParams(["team","scope","kind","side"].map(k=>[k,field(k)]));
  if(!$("timed").checked)params.set("pending","1");
  if(presentation)params.set("source","local");
  if(goalMode)params.set("view","goals");
  $("switchView").href="?"+new URLSearchParams({...(presentation?{source:"local"}:{}),view:goalMode?"abp":"goals",team:field("team"),scope:field("scope"),side:field("side")});
  if(focus)params.set("event",focus);
  if(query.has("lang"))params.set("lang",document.documentElement.lang);
  history.replaceState(null,"","?"+params);
  $("transitionLink").href="./sesion-isl.html"+(presentation?"?source=local":"");
  $("browserOption").hidden=presentation;
  $("sessionLink").replaceChildren();
  if(!presentation)$("sessionLink").append(browserTools(new URL(location.href)));
  const selection=field("scope");
  window.dispatchEvent(new CustomEvent("fa360-context",{detail:{
   name:field("team"),range:/^last[135]$/.test(selection)?selection.slice(4):'all',
   day:club?sample(club).find(m=>m.id===selection)?.date||null:null
  }}));
  $("seasonVideos").href="partidos-isl.html?view=full&"+new URLSearchParams({team:field("team"),scope:field("scope")});
  if(presentation)$("seasonVideos").href+="&source=local";
  $("requestMatches").href="partidos-isl.html?view=full"+(presentation?"&source=local":"");
  $("cornerBook").hidden=true;showClub(club);
  $("games").hidden=false;$("fixtures").replaceChildren();$("back").href="informe-rival-isl.html";
  $("libraryFiles").hidden=false;
  const hasFiles=localFiles.size+recordings.size>0;
  $("mode").hidden=false;
  $("localOnly").setAttribute("aria-pressed",String(presentation));
  $("online").setAttribute("aria-pressed",String(!presentation));
  $("modeInfo").textContent=presentation?(hasFiles?"Solo archivos del dispositivo. Las jugadas sin archivo quedan fuera de la reproducción.":club?"Sin anuncios de YouTube. Vincula una grabación autorizada o un corte para empezar.":"Sin anuncios de YouTube. Vincula una grabación autorizada."):accountPlayer?"YouTube estándar activado · FA360 no puede comprobar tu suscripción. En Safari, abre la jugada en YouTube si no reconoce tu sesión.":"YouTube con privacidad mejorada. Puede mostrar anuncios. Para presentar sin depender de YouTube, usa grabaciones propias.";
  const scope=field("scope"),single=/^\d+$/.test(scope),daily=scope.startsWith("IND_1_");
  const pool=sample(club);
  const matches=single||daily?pool.filter(m=>m.id===scope):pool.slice(0,Number(scope.slice(4))||pool.length);
  requestInventory(matches,recordings,broadcasts);
  if(club)$("back").href="informe-rival-isl.html?"+new URLSearchParams({team:club.name,scope:single?"single":daily||scope==="last6"?"all":scope,...single?{match:scope}:{}});
  for(const m of matches)$("fixtures").append(el("li",m.date+" · "+fixture(m)+" · "+resultText(m)+(m.resultOnly&&m.score?" · Remates pendientes":"")));
  const before=field("recordingMatch");
  $("recordingMatch").replaceChildren(new Option("Selecciona el partido",""));
  for(const m of matches)if(recordings.has(m.id)||selectRows([m],m.home.id).some(r=>r.times))
   $("recordingMatch").add(new Option((recordings.get(m.id)?.partial?"◐ ":recordings.has(m.id)?"✓ ":"")+m.date+" · "+fixture(m)+" · "+broadcasts[m.id],m.id));
  $("recordingMatch").value=matches.length===1?matches[0].id:before;
  if(presentation&&!hasFiles&&!showAccess)$("libraryFiles").open=true;
  recordingInfo();
  const allRows=club?selectRows(matches,club.id,"",goalMode?"":field("side")):matches.flatMap(m=>[m.home,m.away].flatMap(t=>selectRows([m],t.id,"","for").map(r=>({...r,leagueTeam:t.name}))));
  for(const r of allRows){
   const recording=recordings.get(r.match.id);
   const times=recording?.cuts.get(r.key);
   const file=localFiles.get(r.key)||(times?{...recording,times,full:true}:null);
   if(file){r.referenceStart=r.times?.[0];r.times=file.times;r.local=file}
  }
  const rows=allRows.filter(r=>goalMode?(!field("side")||r.side===field("side")):matchesKind(r,field("kind")));
  const available=playlist(allRows.filter(r=>!presentation||r.local));
  referenceCount=playlist(allRows).filter(r=>!r.local).length;
  labelSources();
  $("clipKinds").replaceChildren();
  if(!goalMode)for(const [key,name] of Object.entries({"":"Todas",FromCorner:"Córners",CornerGoal:cornerGoalTitle,ThrowInSetPiece:"Saques de banda",FreeKick:"Faltas directas",SetPiece:"Otras ABP",Penalty:"Penaltis"})){
   const n=available.filter(r=>matchesKind(r,key)).length;
   const button=el("button",name+" · "+n);
   button.setAttribute("aria-pressed",String(key===field("kind")));
   button.onclick=()=>{if(field("kind")===key&&$("timed").checked)return;$("kind").value=key;$("timed").checked=true;refilter()};
   $("clipKinds").append(button);
  }
  if(goalMode && club){
   for(const [value,title] of [["","Todos"],["for","Marcados"],["against","Encajados"]]){
    const n=available.filter(r=>!value||r.side===value).length;
    const button=el("button",title+" · "+n);button.setAttribute("aria-pressed",String(field("side")===value));
    button.onclick=()=>{if(field("side")===value)return;$("side").value=value;refilter()};$("clipKinds").append(button);
   }
  }
  reviewPanel(matches,club,field("side"),field("kind"));
  if(!goalMode && club)showCorners(matches,club.id,field("kind"),field("side"),rows);else if(!goalMode)leagueCorners(matches,presentation?playlist(allRows):available,field("kind"));
  // Keep the sporting list in fixture order, then by time for consecutive clips.
  rows.sort((a,b)=>b.match.date.localeCompare(a.match.date)||(a.times?.[0]??Infinity)-(b.times?.[0]??Infinity));
  const own=presentation;
  // Local clips all start at zero. Preserve the broadcast order within a fixture.
  queue=playlist(own?rows.filter(r=>r.local):rows).sort((a,b)=>a.match.date.localeCompare(b.match.date)||a.match.id.localeCompare(b.match.id)||(a.referenceStart??a.times[0])-(b.referenceStart??b.times[0]));
  if(held&&!queue.some(row=>sameRecording(held,row)))stop();
  preparation(rows);
  bindClips(rows,localFiles,()=>{presentation=true;render()});
  showUncovered(matches,rows,queue);
  const shots=rows.filter(r=>r.minute!=null).length;
  const extras=rows.length-shots,covered=matches.filter(m=>m.shots).length;
  $("summary").textContent=covered?shots+(shots===1?" remate":" remates")+" · "+extras+(extras===1?" saque":" saques")+" sin remate vinculado · "+queue.length+(own?" cortes propios":queue.length===1?" intervalo localizado":" intervalos localizados") :"Remates a balón parado pendientes"+(queue.length?" · "+queue.length+" intervalos localizados":"");
  if($("timed").checked)$("summary").textContent=queue.length+" cortes · "+new Set(queue.map(r=>r.match.id)).size+" de "+matches.length+" partidos de la selección con cortes · Máximo 30 s por acción";
  if(goalMode||field("kind")==="CornerGoal")$("summary").textContent=queue.length+(queue.length===1?" corte de ":" cortes de ")+rows.length+(goalMode?(rows.length===1?" gol registrado":" goles registrados"):" goles tras córner")+" · "+new Set(queue.map(r=>r.match.id)).size+" de "+matches.length+" partidos con cortes · Máximo 30 s";
  if(own)$("summary").textContent=queue.length+" cortes locales · "+remoteCount+" de YouTube excluidos de la sala.";
  if(rows.some(r=>r.clockReview))$("summary").textContent+=" · Incluye ventanas aproximadas por reloj e imágenes cada 10 s";
  $("notice").textContent=(matches.length===1?matches[0].date+" · "+fixture(matches[0])+" · "+resultText(matches[0]):covered+" de "+matches.length+" partidos con datos de remate")+(results?" · Servicio de resultados hasta "+results.latest_result_date:" · Datos de remate hasta "+advanced.cutoff);
  $("queue").textContent=clock(Math.ceil(queue.reduce((n,r)=>n+r.times[1]-r.times[0],0)));
  $("reuseOption").hidden=!queue.some((r,i)=>i>0&&!r.local&&!queue[i-1].local&&r.video===queue[i-1].video);
  progressKey="fa360.isl.resume."+JSON.stringify([goalMode,presentation,field("team"),field("scope"),field("kind"),field("side"),$("timed").checked]);
  updateResume();
  $("play").disabled=!queue.length;
  $("play").textContent=queue.some(r=>!r.local)?"▶ Ver selección · incluye YouTube":"▶ Ver selección";
  $("now").textContent=queue.length?"Reproducción seguida · "+(club?.name||"Toda la liga"):own?"Vincula un archivo para reproducir sin YouTube.":"Sin intervalos localizados en esta selección";
  let focused;
  for(const r of rows){
   if($("timed").checked&&!own&&!r.times)continue;
   if(own&&!club&&!r.local&&!r.times)continue;
   const node=el("article","");node.id=r.key;
   const tag=el("div",r.match.date+" · "+(r.key==="194635-s_3dPkM6"?"Remate · origen en revisión":r.situation==="FromCorner"&&r.minute!=null&&!matchesKind(r,"CornerGoal")?"Remate tras córner":actionName(r))+" · "+direction(r));tag.className="tag";
   node.append(tag,el("h2",fixture(r.match)),el("p",label(r)));badge(node,r);
   if(r.times&&!r.local&&!own)node.append(el("small",r.clockReview?"Vídeo · ventana aproximada por acta, reloj e imágenes cada 10 s":"Vídeo · intervalo estimado por narración"));
   const bar=el("div","");bar.className="bar";
   if(r.times&&(!own||r.local)){
    const button=el("button","▶ Ver acción · "+displayTime(r.times[1]-r.times[0]));button.className="one";if(!r.local)button.textContent+=" · YouTube";
    button.onclick=()=>play(queue.indexOf(r));bar.append(button);
   }else bar.append(el("small",own?(r.times?"Tiempo localizado · falta archivo":"Sin corte propio"):r.video?"Tiempo pendiente":"Vídeo pendiente"));
   const a=el("a",r.times?"Vídeo continuo en YouTube ↗":r.video?"Partido completo ↗":"Acta ↗");
   a.href=r.video?link(r):r.match.sourceUrl;a.target="_blank";a.rel="noopener";if(!r.local&&!own){
    if(r.times){
     a.className="jump";
     // The link identifies a single action in a fixed fixture. Never serialize files,
     // an evolving "last N" filter, the player position or the source page query.
     const ref=el("a","Enlace a la jugada en FA360 ↗");
     ref.className="actionLink";ref.target="_blank";ref.rel="noopener";
     ref.href="?"+new URLSearchParams({team:club?.name||r.leagueTeam,scope:r.match.id,
      ...(goalMode?{view:"goals"}:{kind:field("kind")==="CornerGoal"?"CornerGoal":r.situation}),side:club?r.side:"for",event:r.key});
     const more=el("details","");
     more.append(el("summary","Enlaces de vídeo"),browserCopy(link(r)),ref,a);bar.append(more);
    }else{bar.append(a);if(r.video)bar.append(browserCopy(link(r)))}
   }
   node.append(bar);
   if(!club&&!r.local&&!own){$("rows").append(node);if(r.key===focus)focused=node;continue}
   if(r.local?.full){
    node.append(el("small","Grabación propia · "+r.local.name));
   }else if(r.local){
    const remove=el("button","Desvincular corte");remove.className="remove";
    remove.onclick=()=>{stop();URL.revokeObjectURL(r.local.url);localFiles.delete(r.key);render()};
    node.append(el("small","Corte propio · "+r.local.name+" "),remove);
   }else{
    const picker=el("label","Vincular corte propio");picker.className="pick";
    const input=el("input","");input.type="file";input.accept="video/*";picker.append(input);node.append(picker);
    input.onchange=()=>{
     const file=input.files[0];if(!file)return;
     const probe=document.createElement("video"),url=URL.createObjectURL(file);
     const reject=()=>{URL.revokeObjectURL(url);node.append(el("p","No se puede leer el corte. Prueba otro archivo."))};
     probe.onloadedmetadata=()=>{
      if(!node.isConnected||!(probe.duration>0)){reject();return}
      localFiles.set(r.key,{file,name:file.name,url,duration:probe.duration,times:[0,Math.min(30,probe.duration)]});presentation=true;render(r.key);
     };
     probe.onerror=reject;probe.preload="metadata";probe.src=url;
    };
   }$("rows").append(node);
   if(r.key===focus)focused=node;
  }
  if(!$("rows").children.length)$("rows").textContent=own&&!club?"Selecciona un equipo para vincular archivos.":rows.length?"Hay acciones registradas sin corte. Desmarca «Solo acciones con corte» para consultarlas.":"Sin acciones registradas para estos filtros.";;
  if(focused){
   focused.classList.add("current");
   focused.querySelector(".one")?.focus({preventScroll:true});
   focused.scrollIntoView({block:"center"});
  }else if(focus){
   $("notice").textContent+=" · La jugada solicitada no está disponible con estos filtros.";
  }
 }
 $("filters").onchange=e=>{if(e.target.id==="team")scopes();refilter()};
 $("timed").onchange=refilter;
 // Switch in place so the browser keeps the authorized recordings.
 let previousKind=field("kind");
 $("switchView").onclick=e=>{
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
  e.preventDefault();
  if(!goalMode)previousKind=field("kind");
  goalMode=!goalMode;
  $("kind").value=goalMode?"":previousKind;
  configureView();
  refilter();
 };
 function mode(value){
  if(value&&!localFiles.size&&!recordings.size)$("libraryFiles").open=true;
  if(value){accountPlayer=false;$("useAccount").checked=false}
  presentation=value;rememberSource(value);
  render();
 }
 protectSource(()=>{if(!presentation)mode(true)});
 $("localOnly").onclick=()=>mode(true);
 $("online").onclick=()=>{if(presentation)mode(false)};
 function recordingInfo(){
  const id=field("recordingMatch"),file=recordings.get(id);
  $("unlink").hidden=!file;$("recording").disabled=!id;
  $("offset").value=file?.offset||0;
  $("partialRecording").checked=!!file?.partial;
  $("partialHint").hidden=!file?.partial;
  if(file?.partial){
   $("loadNotice").replaceChildren(el("span","Fragmento · cortes vinculados")," "+file.cuts.size+" · "+file.name);
   return;
  }
  $("loadNotice").textContent=file?file.name+" · "+file.cuts.size+" cortes de ambos equipos. Solo en esta pestaña.":$("recordingMatch").options.length===1?"No hay tiempos en esta muestra. Puedes vincular cortes individuales.":id?"Verifica que el archivo corresponde al partido indicado.":"Elige un partido para cargar sus cortes.";
 }
 $("partialRecording").onchange=()=>{$("partialHint").hidden=!$("partialRecording").checked};
 $("recordingMatch").onchange=recordingInfo;
 $("unlink").onclick=()=>{
  const id=field("recordingMatch"),file=recordings.get(id);if(!file)return;
  stop();recordings.delete(id);URL.revokeObjectURL(file.url);render();
 };
 $("batch").onchange=async()=>{
  const input=$("batch"),notice=$("batchNotice");
  const ids=new Set([...$("recordingMatch").options].map(o=>o.value));
  const {accepted,skipped}=recordingBatch(input.files,leagueMatches.filter(m=>ids.has(m.id)),recordings);
  input.value="";input.disabled=true;
  let count=0;
  try{
   for(const {file,match} of accepted){
    notice.textContent="Comprobando "+file.name;
    const url=URL.createObjectURL(file),probe=document.createElement("video");
    try{
     await new Promise((resolve,reject)=>{
      const timer=setTimeout(reject,15000);
      probe.onerror=()=>{clearTimeout(timer);reject()};
      probe.onloadedmetadata=()=>{clearTimeout(timer);resolve()};
      probe.preload="metadata";probe.src=url;
     });
     const cuts=recordingCuts(match,0,probe.duration,(ms,t)=>[...actions(ms,t),...goals(ms,t)]);
     if(recordings.has(match.id))throw Error();
     recordings.set(match.id,{file,url,cuts,duration:probe.duration,name:file.name,offset:0});
     count++;
    }catch{URL.revokeObjectURL(url);skipped.push(file.name)}
    finally{probe.removeAttribute("src");probe.load()}
   }
   if(count){presentation=true;render()}
   notice.textContent="Partidos vinculados en esta pestaña · "+count+(skipped.length?" · Revisa el nombre, duplicados o duración de "+skipped.join(", "):"");
  }finally{input.disabled=false}
 };
 $("recording").onchange=()=>{
  const id=field("recordingMatch"),match=leagueMatches.find(m=>m.id===id);
  const file=$("recording").files[0],offset=$("offset").valueAsNumber;
  const partial=$("partialRecording").checked;
  $("recording").value="";
  if(!file||!match)return;
  const url=URL.createObjectURL(file),probe=document.createElement("video");
  const reject=message=>{URL.revokeObjectURL(url);$("loadNotice").textContent=message};
  $("loadNotice").textContent="Comprobando duración…";
  probe.onerror=()=>reject("No se puede leer esta grabación.");
  probe.onloadedmetadata=()=>{
   if(field("recordingMatch")!==id){URL.revokeObjectURL(url);return}
   let cuts;
   try{
    if(partial){
     const rows=[...goals([match],match.home.id),...actions([match],match.home.id)];
     cuts=excerptCuts(rows,offset,probe.duration);
    }else{
     cuts=recordingCuts(match,offset,probe.duration,selectRows);
     const other=goalMode?actions:goals;
     for(const r of other([match],match.home.id)){
      if(!r.times)continue;
      const [a,b]=r.times.map(t=>t+offset);
      if(a>=0&&b<=probe.duration&&b>a&&b-a<=30)cuts.set(r.key,[a,b]);
     }
    }
   }catch(error){reject(error.message);return}
   stop();const previous=recordings.get(id);if(previous)URL.revokeObjectURL(previous.url);
   recordings.set(id,{file,url,cuts,duration:probe.duration,name:file.name,offset,partial});presentation=true;render();
  };
  probe.preload="metadata";probe.src=url;
 };
 render(query.get("event"));
 if(showAccess)$("access").scrollIntoView({block:"start"});
}
let sessionUI;
async function startSession(){
 const {prepare}=await import("./isl-session.js?v=4");
 const data=await json("./data/verified/isl-review-index-2026-12-26.json?v=3");
 sessionUI=prepare(data,query,(index,continuous)=>{
  if(presentation)return;
  play(index,true,continuous);
 },stop,row=>holdPlayer?.(row),presentation);
 queue=sessionUI.queue;
 const account=$("sessionAccount");
 account.checked=false;
 account.disabled=presentation;
 account.onchange=()=>{
  if(presentation){account.checked=false;return}
  const index=queue.findIndex(r=>r.key===new URL(location.href).searchParams.get("event"));
  stop();
  accountPlayer=account.checked;
  if(index>=0)sessionUI.select(index);
  $("status").textContent="Preferencia aplicada. Pulsa Ver en línea para iniciar el corte.";
 };
 const lockSession=()=>{
  presentation=true;
  accountPlayer=false;
  account.checked=false;
  account.disabled=true;
  stop();sessionUI.lock();
 };
 $("local").onclick=()=>{rememberSource(true);lockSession()};
 protectSource(lockSession);
}
(session?startSession():init()).catch(()=>{$("summary").textContent="No se pudo cargar la videoteca. Vuelve a abrir la página."});
