import {actions,kinds,playlist,link} from "./abp-library.js";
import {rivalsAvailable,selectRivalSampleFixtures} from "./isl-dynamic-rival-report-engine.js";
import {CURRENT_RESULTS_URLS,validateCurrentResults} from "./isl-current-results-engine.js";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search);
const el=(tag,text)=>{const n=document.createElement(tag);n.textContent=text;return n};
const fixture=m=>m.home.name+" – "+m.away.name;
const label=r=>(r.minute?r.minute+(r.addedMinutes?"+"+r.addedMinutes:"")+"′ · "+r.playerName:r.description)+(r.goal?" · Gol":"");
const clock=n=>Math.floor(n/60)+":"+String(n%60).padStart(2,"0");
let queue=[],pos=-1,player,api,generation=0;
function youtube(){
 if(window.YT?.Player)return Promise.resolve();
 if(!api)api=new Promise((resolve,reject)=>{
  const script=document.createElement("script");
  window.onYouTubeIframeAPIReady=resolve;
  script.src="https://www.youtube.com/iframe_api";
  script.onerror=reject;document.head.append(script);
 });
 return api;
}
function stop(){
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
async function play(i){
 if(!queue[i])return;
 select(i);$("screen").closest("section").scrollIntoView({block:"nearest"});
 const token=++generation;
 const fail=()=>{if(token===generation)$("status").textContent="No se ha podido reproducir aquí. Abre la acción en YouTube o pasa a la siguiente."};
 player?.destroy?.();player=null;
 const host=document.createElement("div");$("screen").replaceChildren(host);
 const slow=setTimeout(()=>{if(token===generation&&$("status").textContent.startsWith("Cargando"))fail()},12000);
 try{
  await youtube();if(token!==generation)return;
  const load=p=>{
   const r=queue[pos];
   p.loadVideoById({videoId:r.video,startSeconds:r.times[0],endSeconds:r.times[1]});
  };
  let started=false;
  player=new YT.Player(host,{host:"https://www.youtube-nocookie.com",width:"100%",height:"100%",
   playerVars:{playsinline:1,origin:location.origin},events:{
    onReady:e=>{if(token===generation)load(e.target)},
    onError:fail,onAutoplayBlocked:()=>{if(token===generation)$("status").textContent="Pulsa reproducir en el vídeo para continuar."},
    onStateChange:e=>{
     if(token!==generation)return;
     if(e.data===1){started=true;clearTimeout(slow);$("status").textContent=kinds[queue[pos].situation]+" · "+(queue[pos].side==="for"?"A favor":"En contra")}
     if(e.data===0&&started){
      started=false;
      if(pos+1<queue.length){select(pos+1);load(e.target)}
      else $("status").textContent="Fin de la selección.";
     }
    }
   }});
 }catch{fail()}
}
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
  $("scope").length=3;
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
  if(!club)return;
  const scope=field("scope"),single=/^\d+$/.test(scope);
  const matches=selectRivalSampleFixtures({advanced,team:club.name,results,sampleMode:single?"single":scope,focusMatchId:single?scope:null});
  $("back").href="informe-rival-isl.html?"+new URLSearchParams({team:club.name,scope:single?"single":scope,...single?{match:scope}:{}});
  const rows=actions(matches,club.id,field("kind"),field("side"));
  queue=playlist(rows);
  const shots=rows.filter(r=>r.minute!=null).length;
  $("summary").textContent=shots+" remates · "+(rows.length-shots)+" saques sin remate asociado · "+queue.length+" intervalos localizados";
  $("notice").textContent=matches.filter(m=>m.shots).length+" de "+matches.length+" partidos con datos de remate · Resultados hasta "+(results?.latest_result_date||advanced.cutoff);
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
  if(!$("rows").children.length)$("rows").textContent="Sin acciones para estos filtros.";
  if(focused){focused.classList.add("current");focused.scrollIntoView({block:"center"})}
 }
 $("filters").onchange=e=>{if(e.target.id==="team")scopes();render()};
 $("timed").onchange=()=>render();render(query.get("event"));
}
init().catch(()=>{$("summary").textContent="No se pudo cargar la videoteca. Vuelve a abrir la página."});
