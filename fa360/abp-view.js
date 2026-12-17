import {actions,kinds,playlist,link,cut,goalLabel,recordingCuts} from "./abp-library.js?v=show1";
import {rivalsAvailable,selectRivalSampleFixtures} from "./isl-dynamic-rival-report-engine.js?v=20261217-league1";
import {CURRENT_RESULTS_URLS,validateCurrentResults} from "./isl-current-results-engine.js";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const fixture=m=>m.home.name+" – "+m.away.name;
const label=r=>(r.minute?r.minute+(r.addedMinutes?"+"+r.addedMinutes:"")+"′ · "+r.playerName:r.description);
const localFiles=new Map(),recordings=new Map();
let presentation=false;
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
function badge(node,r){
 const name=goalLabel(r);if(!name)return;
 const chip=el("span",name);chip.className="goal"+(name==="GOL EN CONTRA"?" against":"");
 node.prepend(chip);
}
function displayTime(n){return Number(n.toFixed(1)).toLocaleString("es-ES")+" s"}

const clock=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
let timer,watch;
let queue=[],pos=-1,player,api,generation=0;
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
function stop(){
 clearTimeout(timer);clearInterval(watch);$("direct").hidden=true;
 $("mark").hidden=true;$("mark").onclick=null;
 const video=$("screen").querySelector("video");if(video)video.pause();
 generation++;player?.destroy?.();player=null;pos=-1;
 $("screen").replaceChildren();$("source").hidden=true;$("source").removeAttribute("href");
 $("prev").disabled=$("next").disabled=true;
 $("status").textContent="";
}
function select(i){
 pos=i;const r=queue[i];
 $("now").textContent=(i+1)+" / "+queue.length+" · "+fixture(r.match)+" · "+label(r);
 badge($("now"),r);
 if(!r.local){$("source").textContent="Abrir en YouTube · "+clock(r.times[0])+" ↗";$("source").href=link(r);$("source").hidden=false}
 $("prev").disabled=i===0;$("next").disabled=i===queue.length-1;
 document.querySelectorAll("article").forEach(n=>n.classList.toggle("current",n.id===r.key));
 $("status").textContent="Cargando · "+kinds[r.situation]+" · "+(r.side==="for"?"A favor":"En contra");
}
function frameFor(r,automatic){
 const frame=document.createElement("iframe");
 frame.title=fixture(r.match)+" · "+label(r);
 frame.allow="autoplay; encrypted-media; picture-in-picture; fullscreen";
 frame.allowFullscreen=true;
 frame.referrerPolicy="strict-origin-when-cross-origin";
 const params=new URLSearchParams({start:r.times[0],end:r.times[1],playsinline:1,controls:1,rel:0});
 if(automatic){params.set("origin",location.origin);params.set("enablejsapi","1");}
 frame.src="https://www.youtube.com/embed/"+r.video+"?"+params;
 return frame;
}
function localPlay(i,sequence,token){
 const r=queue[i],video=document.createElement("video");
 video.controls=true;video.playsInline=true;video.src=r.local.url;
 const start=r.times[0];
 if(start>0){
  video.currentTime=start;
  video.onloadedmetadata=()=>{if(token===generation)video.currentTime=start};
  video.onseeking=()=>{if(token===generation&&video.currentTime<start-0.1)video.currentTime=start};
 }
 $("screen").replaceChildren(video);$("screen").scrollIntoView({block:"center"});
 $("status").textContent="Corte propio · "+displayTime(r.times[1]-start);
 let done=false;
 function finish(){
  if(done||token!==generation)return;
  done=true;clearInterval(watch);video.pause();$("mark").hidden=true;
  if(sequence&&queue[i+1])play(i+1,true,true);
  else {video.remove();$("status").textContent=sequence?"Fin de la selección.":"Fin de la acción."}
 }
 function check(){if(video.currentTime>=r.times[1]-0.05)finish()}
 video.ontimeupdate=check;video.onended=finish;
 video.onplay=()=>{if(token!==generation||done)return;clearInterval(watch);watch=setInterval(check,50)};
 video.onpause=()=>{if(token===generation)clearInterval(watch)};
 video.onerror=()=>{if(token===generation)$("status").textContent="Archivo incompatible. Selecciona otro vídeo."};
 $("mark").hidden=false;$("mark").onclick=()=>{
  const cue=video.currentTime;
  if(cue<start||cue>=start+30||done)return;
  r.times[1]=Math.min(r.local.duration,cut(start,cue)[1]);
  $("status").textContent="Remate marcado · fin en "+displayTime(r.times[1]-start);
  $("queue").textContent=clock(Math.ceil(queue.reduce((n,x)=>n+x.times[1]-x.times[0],0)));
  const button=document.getElementById(r.key)?.querySelector(".one");if(button)button.textContent="▶ Ver acción · "+displayTime(r.times[1]-start);
 };
 video.play().catch(()=>{if(token===generation&&!done)$("status").textContent="Toca ▶ para reproducir tu corte."});
}
async function play(i,automatic=true,sequence=false){
 if(!queue[i]||(presentation&&!queue[i].local))return;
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
 const fail=()=>hint("El vídeo no avanza. Pulsa «Reproducir manualmente» y después ▶ dentro del visor.");
 let started=false,finished=false,seeking=null;
 function reloadCut(p,r){
  if(!current()||queue[pos]!==r)return;
  seeking=null;started=false;monitor();
  p.loadVideoById({videoId:r.video,startSeconds:r.times[0],endSeconds:r.times[1]});
 }
 const manualStart=()=>{if(current()){clearTimeout(timer);hint("Pulsa ▶ dentro del vídeo para iniciar la jugada.")}};
 function monitor(){
  clearTimeout(timer);clearInterval(watch);
  timer=setTimeout(()=>{
   if(current()&&seeking&&player)reloadCut(player,seeking);
   else fail();
  },9000);
 }
 function advance(p){
  if(!current()||!started||finished)return;
  started=false;clearTimeout(timer);clearInterval(watch);
  if(!sequence||pos+1>=queue.length){
   finished=true;generation++;player=null;p.destroy();$("screen").replaceChildren();$("direct").hidden=true;
   $("status").textContent=sequence?"Fin de la selección.":"Fin de la acción.";return
  }
  if(queue[pos+1].local){play(pos+1,true,true);return}
  const previous=queue[pos];
  select(pos+1);
  const r=queue[pos];
  if($("reuse").checked && previous.video===r.video && r.times[0]>=previous.times[1] && typeof p.seekTo==="function"){
   seeking=r;monitor();
   try{
    p.seekTo(r.times[0],true);
    p.playVideo();
    return;
   }catch{/* Fall back to the original bounded load. */}
  }
  reloadCut(p,r);
 }
 function stateChanged(e){
    if(!current()||finished)return;
    const p=e.target,r=queue[pos];
    if(e.data===1){
     started=!seeking;clearTimeout(timer);clearInterval(watch);
     const desc=kinds[r.situation]+" · "+(r.side==="for"?"A favor":"En contra");
     hint(desc);
     let last=p.getCurrentTime(),since=Date.now();
     watch=setInterval(()=>{
      if(!current()||queue[pos]!==r)return;
      const t=p.getCurrentTime();
      // After seekTo YouTube ignores endSeconds. Check the clock even on the last cut.
      if(seeking===r){
       if(t<r.times[0]-2 || t>=r.times[1]){
        if(Date.now()-since>3500)reloadCut(p,r);
        return;
       }
       seeking=null;started=true;
      }
      if(t>=r.times[1]-0.15){p.pauseVideo();advance(p);return}
      if(t>last){since=Date.now();last=t;hint(desc)}
      else if(Date.now()-since>10000)fail();
     },100);
    }else if(e.data===0)advance(p);
    else if(e.data===2){clearTimeout(timer);clearInterval(watch);hint("En pausa · toca ▶ para continuar.")}
    else if(e.data===3)monitor();
   }
 monitor();
 try{
  await youtube();if(!current())return;
  player=new YT.Player(frame,{events:{
   onReady:e=>{
     if(!current())return;
     const p=e.target,state=p.getPlayerState();
     // A spectator may already have pressed Play while the API was loading.
     if(state===1){if(!started)stateChanged({target:p,data:1});return}
     if(state===2||state===3||started)return;
     p.mute();
     p.playVideo();
    },
   onError:e=>{if(!current())return;clearTimeout(timer);clearInterval(watch);
    hint([101,150].includes(e.data)?"El canal limita la reproducción integrada. Abre la acción en YouTube.":"Vídeo no disponible en este visor. Prueba el modo manual o YouTube.")},
   onAutoplayBlocked:manualStart,
   onStateChange:stateChanged
  }});
 }catch{if(current()){clearTimeout(timer);hint("Pulsa ▶ dentro del vídeo. El control de la secuencia no está disponible.")}}
}
$("direct").onclick=()=>play(pos,false);
$("play").onclick=()=>play(0,true,true);$("prev").onclick=()=>play(pos-1);$("next").onclick=()=>play(pos+1);
const json=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error();return r.json()};
// ISL 2026/27 · checked 17 Dec 2026. Minutes from TotalCorner, totals cross-checked.
// h/a are home/away in fixture order. Repeated minutes are distinct restarts.
// Never convert a match minute to a broadcast time or infer corners from shots.
const cornerBook={
 194635:{"date":"2026-10-10","home":"496","away":"505","h":["14","25","45","47","56","59","59"],"a":["17","90+7"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-chennaiyin-fc/201970134","second":"https://gioscore.com/football/match/chennaiyin-goa/19888233"},
 194651:{"date":"2026-10-28","home":"496","away":"3234","h":["24","79","80","88"],"a":["30","34","46","47","90+4"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-sporting-club-delhi/202427429","second":"https://gioscore.com/football/match/goa-sporting-delhi/19888205"},
 194656:{"date":"2026-11-01","home":"2354","away":"496","h":["10","16","88"],"a":["23","30","64","65","73"],"url":"https://www.totalcorner.com/stats/inter-kashi-fc-vs-fc-goa/202427464","second":"https://gioscore.com/football/match/goa-inter-kashi/19888197"},
 194659:{"date":"2026-11-06","home":"496","away":"656","h":["61","70","90+7"],"a":["21","85"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-bengaluru/203203048","second":"https://www.besoccer.com/match/fc-goa/bengaluru-fc/2027244187"},
 194665:{"date":"2026-11-21","home":"504","away":"496","h":["5","27","29","38","52","55","67"],"a":["3","82","90+1"],"url":"https://www.totalcorner.com/stats/northeast-united-vs-fc-goa/203964217","second":"https://gioscore.com/football/match/goa-northeast-united/19665498"},
 194669:{"date":"2026-11-29","home":"496","away":"498","h":["9","11","49","88","88"],"a":["37","40","42","45","56"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-kerala-blasters/203964225","second":"https://gioscore.com/football/match/goa-kerala-blasters/19676262"},
 194675:{"date":"2026-12-05","home":"496","away":"506","h":["31","32","41"],"a":["7","13","59","67","82"],"url":"https://www.totalcorner.com/stats/fc-goa-vs-mumbai-city-fc/204346138","second":"https://gioscore.com/football/match/goa-mumbai-city/19665503"},
 194679:{"date":"2026-12-09","home":"1499","away":"496","h":["45+2","61","71","90+3"],"a":["33","88"],"url":"https://www.totalcorner.com/stats/odisha-fc-vs-fc-goa/204346148","second":"https://gioscore.com/football/match/goa-odisha-fc/19665513"},
 194685:{"date":"2026-12-13","home":"1101","away":"496","h":["33","45"],"a":["35","66","67","71","74","82","83","89","90+7"],"url":"https://www.totalcorner.com/stats/churchill-brothers-sc-vs-fc-goa/204741648","second":"https://gioscore.com/football/match/churchill-brothers-goa/19888241"}
};
function showCorners(matches,team,kind,side,rows){
 const panel=$("cornerBook");
 panel.replaceChildren();
 panel.hidden=!!kind&&kind!=="FromCorner";
 if(panel.hidden)return;
 const list=el("details",""),body=el("div","");
 let count=0,won=0,against=0;
 for(const m of matches){
  const c=cornerBook[m.id],line=el("div","");
  line.append(el("strong",m.date+" · "+fixture(m)));
  if(!c||m.date!==c.date||m.home.id!==c.home||m.away.id!==c.away){
   line.append(el("p","Recuento de córners no disponible"));
  }else{
   const [a,b]=team===c.home?[c.h,c.a]:[c.a,c.h];
   count++;won+=a.length;against+=b.length;
   for(const [key,name,minutes] of [["for","A favor",a],["against","En contra",b]]){
    if(side&&side!==key)continue;
    line.append(el("p",name+" ("+minutes.length+") · "+(minutes.map(x=>x+"′").join(", ")||"Ninguno")));
   }
   for(const [url,name] of [[c.url,"TotalCorner · minutos"],[c.second,c.second.includes("gioscore")?"GioScore · total":"BeSoccer · total"]]){
    const a=el("a",name+" ↗");a.href=url;a.target="_blank";a.rel="noopener";line.append(a);
   }
  }
  body.append(line);
 }
 const totals=[side!=="against"?won+" a favor":"",side!=="for"?against+" en contra":""].filter(Boolean).join(" · ");
 const full=count===matches.length;
 panel.append(el("h2",count?(full?"Córners":"Córners · recuento parcial")+" · "+totals:"Córners · sin recuento verificado"));
 panel.append(el("p","Cobertura de córners · "+count+" de "+matches.length+" partidos de liga"+(!full?" · Los partidos sin datos quedan fuera del recuento.":"")));
 const clips=rows.filter(r=>r.situation==="FromCorner"&&r.times&&(r.video||r.local)&&(!presentation||r.local)).length;
 panel.append(el("p","Intervalos de vídeo de córner · "+clips+" · Un saque puede generar varios remates o ninguno. El filtro de vídeo no cambia el recuento."));
 if(count){
  list.append(el("summary","Minutos y fuentes por partido"),body);list.open=matches.length===1;
  panel.append(list);
 }
}
async function init(){
 const manifest=await json("./data/verified/isl-advanced-spatial-current.json");
 const advanced=await json(manifest.path),clubs=rivalsAvailable(advanced);
 let results=null;
 try{results=validateCurrentResults(await json(CURRENT_RESULTS_URLS.data))}catch{}
 for(const c of clubs)$("team").add(new Option(c.name,c.name));
 for(const [key,name] of Object.entries(kinds))$("kind").add(new Option(name,key));
 const field=id=>$(id).value;
 const restore=id=>{if([...$(id).options].some(o=>o.value===query.get(id)))$(id).value=query.get(id)};
 restore("team");restore("kind");restore("side");
 function scopes(){
  const previous=field("scope");
  $("scope").length=5;
  $("scope").value=["all","last6","last3","last5","last1"].includes(previous)?previous:"all";
  const club=clubs.find(c=>c.name===field("team"));
  if(club)for(const m of advanced.matches.filter(m=>[m.home.id,m.away.id].includes(club.id)).sort((a,b)=>b.date.localeCompare(a.date)))
   $("scope").add(new Option(m.date+" · "+fixture(m),m.id));
 }
 scopes();restore("scope");
 function render(focus){
  stop();$("rows").replaceChildren();queue=[];$("reuseOption").hidden=true;$("queue").textContent="";$("play").disabled=true;
  const club=clubs.find(c=>c.name===field("team"));
  $("summary").textContent="";$("notice").textContent="";$("now").textContent="Selecciona un equipo para empezar";
  const params=new URLSearchParams(["team","scope","kind","side"].map(k=>[k,field(k)]));
  if(focus)params.set("event",focus);
  history.replaceState(null,"","?"+params);
  $("cornerBook").hidden=true;showClub(club);
  $("games").hidden=!club;$("fixtures").replaceChildren();$("back").href="informe-rival-isl.html";
  $("libraryFiles").hidden=!club;
  const hasFiles=localFiles.size+recordings.size>0;
  if(!hasFiles)presentation=false;
  $("mode").hidden=!club||!hasFiles;
  $("localOnly").setAttribute("aria-pressed",String(presentation));
  $("online").setAttribute("aria-pressed",String(!presentation));
  $("modeInfo").textContent=!club?"":presentation?"Solo archivos del dispositivo.":"Los vídeos de YouTube pueden incluir anuncios.";
  if(!club)return;
  const scope=field("scope"),single=/^\d+$/.test(scope);
  const matches=selectRivalSampleFixtures({advanced,team:club.name,results,sampleMode:single?"single":scope==="last6"?"all":scope,focusMatchId:single?scope:null});
  if(scope==="last6")matches.splice(6);
  $("back").href="informe-rival-isl.html?"+new URLSearchParams({team:club.name,scope:single?"single":scope==="last6"?"all":scope,...single?{match:scope}:{}});
  for(const m of matches)$("fixtures").append(el("li",m.date+" · "+fixture(m)+" · "+m.score.join("–")+(m.resultOnly?" · ABP pendientes":"")));
  const before=field("recordingMatch");
  $("recordingMatch").replaceChildren(new Option("Selecciona el partido",""));
  for(const m of matches)if(actions([m],club.id).some(r=>r.times))
   $("recordingMatch").add(new Option(m.date+" · "+fixture(m),m.id));
  $("recordingMatch").value=before;
  recordingInfo();
  const rows=actions(matches,club.id,field("kind"),field("side"));
  for(const r of rows){
   const recording=recordings.get(r.match.id);
   const times=recording?.cuts.get(r.key);
   const file=localFiles.get(r.key)||(times?{...recording,times,full:true}:null);
   if(file){r.times=file.times;r.local=file}
  }
  showCorners(matches,club.id,field("kind"),field("side"),rows);
  const own=presentation;
  queue=playlist(own?rows.filter(r=>r.local):rows);
  const shots=rows.filter(r=>r.minute!=null).length;
  const extras=rows.length-shots,covered=matches.filter(m=>m.shots).length;
  $("summary").textContent=covered?shots+(shots===1?" remate":" remates")+" · "+extras+(extras===1?" saque":" saques")+" de narración sin remate vinculado · "+queue.length+(own?" cortes propios":queue.length===1?" intervalo localizado":" intervalos localizados"):"Datos de balón parado pendientes";
  $("notice").textContent=(matches.length===1?matches[0].date+" · "+fixture(matches[0])+" · "+matches[0].score.join("–"):covered+" de "+matches.length+" partidos con datos de remate")+(results?" · Resultados hasta "+results.latest_result_date:" · Sin actualización diaria. Datos disponibles hasta "+advanced.cutoff);
  $("queue").textContent=clock(Math.ceil(queue.reduce((n,r)=>n+r.times[1]-r.times[0],0)));
  $("reuseOption").hidden=!queue.some((r,i)=>i>0&&!r.local&&!queue[i-1].local&&r.video===queue[i-1].video);
  $("play").disabled=!queue.length;
  $("now").textContent=queue.length?"Reproducción seguida · "+club.name:own?"Sin archivos para estos filtros. Elige «Todos los vídeos» para incluir YouTube.":"Sin intervalos localizados en esta selección";
  let focused;
  for(const r of rows){
   if($("timed").checked&&(!r.times||(own&&!r.local)))continue;
   const node=el("article","");node.id=r.key;
   const tag=el("div",r.match.date+" · "+(r.situation==="FromCorner"&&r.minute!=null?"Remate tras córner":kinds[r.situation])+" · "+(r.side==="for"?"A favor":"En contra"));tag.className="tag";
   node.append(tag,el("h2",fixture(r.match)),el("p",label(r)));badge(node,r);
   const bar=el("div","");bar.className="bar";
   if(r.times&&(!own||r.local)){
    const button=el("button","▶ Ver acción · "+displayTime(r.times[1]-r.times[0]));button.className="one";
    button.onclick=()=>play(queue.indexOf(r));bar.append(button);
   }else bar.append(el("small",own?(r.times?"Tiempo localizado · falta archivo":"Sin corte propio"):r.video?"Tiempo pendiente":"Vídeo pendiente"));
   const a=el("a",r.times?"YouTube · "+clock(r.times[0])+" ↗":r.video?"Partido completo ↗":"Acta ↗");
   a.href=r.video?link(r):r.match.sourceUrl;a.target="_blank";a.rel="noopener";if(!r.local&&!own){if(r.times)a.className="jump";bar.append(a)}node.append(bar);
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
      localFiles.set(r.key,{name:file.name,url,duration:probe.duration,times:[0,Math.min(30,probe.duration)]});presentation=true;render(r.key);
     };
     probe.onerror=reject;probe.preload="metadata";probe.src=url;
    };
   }$("rows").append(node);
   if(r.key===focus)focused=node;
  }
  if(!$("rows").children.length)$("rows").textContent=covered?"Sin acciones para estos filtros.":"El resultado está registrado. Aún no hay acciones disponibles de este partido.";
  if(focused){focused.classList.add("current");focused.scrollIntoView({block:"center"})}
 }
 $("filters").onchange=e=>{if(e.target.id==="team")scopes();render()};
 $("timed").onchange=()=>render();
 function mode(value){
  presentation=value;
  render();
 }
 $("localOnly").onclick=()=>mode(true);
 $("online").onclick=()=>mode(false);
 function recordingInfo(){
  const id=field("recordingMatch"),file=recordings.get(id);
  $("unlink").hidden=!file;$("recording").disabled=!id;
  $("offset").value=file?.offset||0;
  $("loadNotice").textContent=file?file.name+" · "+file.cuts.size+" cortes de ambos equipos. Solo en esta pestaña.":$("recordingMatch").options.length===1?"No hay tiempos en esta muestra. Puedes vincular cortes individuales.":id?"Verifica que el archivo corresponde al partido indicado.":"Elige un partido para cargar sus cortes.";
 }
 $("recordingMatch").onchange=recordingInfo;
 $("unlink").onclick=()=>{
  const id=field("recordingMatch"),file=recordings.get(id);if(!file)return;
  stop();recordings.delete(id);URL.revokeObjectURL(file.url);render();
 };
 $("recording").onchange=()=>{
  const id=field("recordingMatch"),match=advanced.matches.find(m=>m.id===id);
  const file=$("recording").files[0],offset=$("offset").valueAsNumber;
  $("recording").value="";
  if(!file||!match)return;
  const url=URL.createObjectURL(file),probe=document.createElement("video");
  const reject=message=>{URL.revokeObjectURL(url);$("loadNotice").textContent=message};
  $("loadNotice").textContent="Comprobando duración…";
  probe.onerror=()=>reject("No se puede leer esta grabación.");
  probe.onloadedmetadata=()=>{
   if(field("recordingMatch")!==id){URL.revokeObjectURL(url);return}
   let cuts;
   try{cuts=recordingCuts(match,offset,probe.duration)}catch(error){reject(error.message);return}
   stop();const previous=recordings.get(id);if(previous)URL.revokeObjectURL(previous.url);
   recordings.set(id,{url,cuts,duration:probe.duration,name:file.name,offset});presentation=true;render();
  };
  probe.preload="metadata";probe.src=url;
 };
 render(query.get("event"));
}
init().catch(()=>{$("summary").textContent="No se pudo cargar la videoteca. Vuelve a abrir la página."});
