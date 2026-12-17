import {actions,kinds,playlist,link} from "./abp-library.js";
import {rivalsAvailable,selectRivalSampleFixtures} from "./isl-dynamic-rival-report-engine.js?v=20261217-league1";
import {CURRENT_RESULTS_URLS,validateCurrentResults} from "./isl-current-results-engine.js";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const fixture=m=>m.home.name+" – "+m.away.name;
const label=r=>(r.minute?r.minute+(r.addedMinutes?"+"+r.addedMinutes:"")+"′ · "+r.playerName:r.description)+(r.goal?" · Gol":"");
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
 generation++;player?.destroy?.();player=null;pos=-1;
 $("screen").replaceChildren();$("source").hidden=true;
 $("prev").disabled=$("next").disabled=true;
 $("status").textContent="";
}
function select(i){
 pos=i;const r=queue[i];
 $("now").textContent=(i+1)+" / "+queue.length+" · "+fixture(r.match)+" · "+label(r);
 $("source").href=link(r);$("source").hidden=false;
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
 if(automatic){
  params.set("origin",location.origin);params.set("enablejsapi","1");params.set("autoplay","1");
 }
 frame.src="https://www.youtube-nocookie.com/embed/"+r.video+"?"+params;
 return frame;
}
async function play(i,automatic=true){
 if(!queue[i])return;
 stop();select(i);
 const token=generation;
 const frame=frameFor(queue[i],automatic);
 $("screen").replaceChildren(frame);
 $("screen").closest("section").scrollIntoView({block:"nearest"});
 $("direct").hidden=!automatic;
 if(!automatic){
  $("status").textContent="Pulsa ▶ dentro del vídeo. Usa Siguiente para cambiar de acción.";
  return;
 }
 const current=()=>token===generation;
 const hint=message=>{if(current())$("status").textContent=message};
 const fail=()=>hint("Sin avance de vídeo. Prueba el reproductor manual o abre la acción en YouTube.");
 let started=false,finished=false;
 function monitor(){
  clearTimeout(timer);clearInterval(watch);
  timer=setTimeout(fail,12000);
 }
 function advance(p){
  if(!current()||!started||finished)return;
  started=false;clearTimeout(timer);clearInterval(watch);
  if(pos+1>=queue.length){finished=true;hint("Fin de la selección.");return}
  select(pos+1);monitor();
  const r=queue[pos];
  p.loadVideoById({videoId:r.video,startSeconds:r.times[0],endSeconds:r.times[1]});
 }
 monitor();
 try{
  await youtube();if(!current())return;
  player=new YT.Player(frame,{events:{
   onReady:e=>{if(current()&&e.target.getPlayerState()!==1)e.target.playVideo()},
   onError:e=>{if(!current())return;clearTimeout(timer);clearInterval(watch);
    hint([101,150].includes(e.data)?"El canal limita la reproducción integrada. Abre la acción en YouTube.":"Vídeo no disponible en este visor. Prueba el modo manual o YouTube.")},
   onAutoplayBlocked:()=>{if(current()){clearTimeout(timer);hint("Toca ▶ en el vídeo para iniciar la reproducción.")}},
   onStateChange:e=>{
    if(!current()||finished)return;
    const p=e.target,r=queue[pos];
    if(e.data===1){
     started=true;clearTimeout(timer);clearInterval(watch);
     const desc=kinds[r.situation]+" · "+(r.side==="for"?"A favor":"En contra");
     hint(desc);
     let last=p.getCurrentTime(),since=Date.now();
     watch=setInterval(()=>{
      if(!current()||queue[pos]!==r)return;
      const t=p.getCurrentTime();
      if(t>=r.times[1]){p.pauseVideo();advance(p);return}
      if(t>last){since=Date.now();last=t;hint(desc)}
      else if(Date.now()-since>10000)fail();
     },500);
    }else if(e.data===0)advance(p);
    else if(e.data===2){clearTimeout(timer);clearInterval(watch);hint("En pausa · toca ▶ para continuar.")}
    else if(e.data===3)monitor();
   }
  }});
 }catch{if(current()){clearTimeout(timer);hint("Usa ▶ dentro del vídeo y Siguiente para cambiar de acción.")}}
}
$("direct").onclick=()=>play(pos,false);
$("play").onclick=()=>play(0);$("prev").onclick=()=>play(pos-1);$("next").onclick=()=>play(pos+1);
const json=async path=>{const r=await fetch(path,{signal:AbortSignal.timeout(7000)});if(!r.ok)throw Error();return r.json()};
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
  $("scope").length=4;
  $("scope").value=["all","last3","last5","last1"].includes(previous)?previous:"all";
  const club=clubs.find(c=>c.name===field("team"));
  if(club)for(const m of advanced.matches.filter(m=>[m.home.id,m.away.id].includes(club.id)).sort((a,b)=>b.date.localeCompare(a.date)))
   $("scope").add(new Option(m.date+" · "+fixture(m),m.id));
 }
 scopes();restore("scope");
 function render(focus){
  stop();$("rows").replaceChildren();queue=[];$("queue").textContent="";$("play").disabled=true;
  const club=clubs.find(c=>c.name===field("team"));
  $("summary").textContent="";$("notice").textContent="";$("now").textContent="Selecciona un equipo para empezar";
  const params=new URLSearchParams(["team","scope","kind","side"].map(k=>[k,field(k)]));
  if(focus)params.set("event",focus);
  history.replaceState(null,"","?"+params);
  $("games").hidden=!club;$("fixtures").replaceChildren();$("back").href="informe-rival-isl.html";
  if(!club)return;
  const scope=field("scope"),single=/^\d+$/.test(scope);
  const matches=selectRivalSampleFixtures({advanced,team:club.name,results,sampleMode:single?"single":scope,focusMatchId:single?scope:null});
  $("back").href="informe-rival-isl.html?"+new URLSearchParams({team:club.name,scope:single?"single":scope,...single?{match:scope}:{}});
  for(const m of matches)$("fixtures").append(el("li",m.date+" · "+fixture(m)+" · "+m.score.join("–")+(m.resultOnly?" · ABP pendientes":"")));
  const rows=actions(matches,club.id,field("kind"),field("side"));
  queue=playlist(rows);
  const shots=rows.filter(r=>r.minute!=null).length;
  const extras=rows.length-shots,covered=matches.filter(m=>m.shots).length;
  $("summary").textContent=covered?shots+(shots===1?" remate":" remates")+" · "+extras+(extras===1?" saque":" saques")+" sin remate asociado · "+queue.length+(queue.length===1?" intervalo localizado":" intervalos localizados"):"Datos de balón parado pendientes";
  $("notice").textContent=(matches.length===1?matches[0].date+" · "+fixture(matches[0])+" · "+matches[0].score.join("–"):covered+" de "+matches.length+" partidos con datos de remate")+(results?" · Resultados hasta "+results.latest_result_date:" · Sin actualización diaria. Datos disponibles hasta "+advanced.cutoff);
  $("queue").textContent=clock(queue.reduce((n,r)=>n+r.times[1]-r.times[0],0));
  $("play").disabled=!queue.length;
  $("now").textContent=queue.length?"Reproducción seguida · "+club.name:"Sin intervalos localizados en esta selección";
  let focused;
  for(const r of rows){
   if($("timed").checked&&!r.times)continue;
   const node=el("article","");node.id=r.key;
   const tag=el("div",r.match.date+" · "+kinds[r.situation]+" · "+(r.side==="for"?"A favor":"En contra"));tag.className="tag";
   node.append(tag,el("h2",fixture(r.match)),el("p",label(r)));
   const bar=el("div","");bar.className="bar";
   if(r.times){
    const button=el("button","▶ Ver desde aquí · "+(r.times[1]-r.times[0])+" s");
    button.onclick=()=>play(queue.indexOf(r));bar.append(button);
   }else bar.append(el("small",r.video?"Tiempo pendiente":"Vídeo pendiente"));
   const a=el("a",r.times?"YouTube ↗":r.video?"Partido completo ↗":"Acta ↗");
   a.href=r.video?link(r):r.match.sourceUrl;a.target="_blank";a.rel="noopener";bar.append(a);node.append(bar);$("rows").append(node);
   if(r.key===focus)focused=node;
  }
  if(!$("rows").children.length)$("rows").textContent=covered?"Sin acciones para estos filtros.":"El resultado está registrado. Aún no hay acciones disponibles de este partido.";
  if(focused){focused.classList.add("current");focused.scrollIntoView({block:"center"})}
 }
 $("filters").onchange=e=>{if(e.target.id==="team")scopes();render()};
 $("timed").onchange=()=>render();render(query.get("event"));
}
init().catch(()=>{$("summary").textContent="No se pudo cargar la videoteca. Vuelve a abrir la página."});
