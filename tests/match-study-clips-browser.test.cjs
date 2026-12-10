const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
// Synthetic fixture and simulated YouTube API. These tests never claim to
// verify actual match footage, remote availability or a real iPad browser.
function setup(mode="valid"){
 return '('+function(mode){
  // Only long deadlines are controlled. Short callbacks and polling retain
  // their real order, without spending 15–20 seconds on each timeout scenario.
  const nativeTimeout=window.setTimeout.bind(window),nativeClear=window.clearTimeout.bind(window),deadlines=new Map();
  let deadlineId=-1;
  window.setTimeout=(callback,ms=0,...args)=>{
   if(ms<10000)return nativeTimeout(callback,ms,...args);
   const id=deadlineId--;deadlines.set(id,()=>callback(...args));return id;
  };
  window.clearTimeout=id=>{if(!deadlines.delete(id))nativeClear(id);};
  window.__pendingClipDeadlines=()=>deadlines.size;
  window.__captureClipDeadline=()=>deadlines.values().next().value;
  window.__expireClipDeadline=()=>{
   const first=deadlines.entries().next().value;if(!first)return false;
   deadlines.delete(first[0]);first[1]();return true;
  };
  const mins=[65,67,74,75];
  window.__clipTestEvents=mins.map(n=>({id:"s_synthetic"+n,playerId:"p_synthetic"+n,minute:n}));
  const data={
   schema:"fa360.verified-review-clips-v1",competition:"IND_1_super-league",season:"2026/27",matchId:"194669",pitchapiMatchId:"m_2FQjQr",
   video:{id:"abcdefghijk",url:"https://www.youtube.com/watch?v=abcdefghijk",title:"Synthetic test source",
    channel:"Synthetic fixture — not match footage",durationSeconds:300,checkedAt:"2026-12-10T10:00:00Z",embeddingVerified:true},
   clips:mins.map((n,i)=>({id:"synthetic-"+n,eventId:"s_synthetic"+n,playerId:"p_synthetic"+n,matchMinute:n,
    startSeconds:10+i*40,endSeconds:38+i*40,actionStartSeconds:14+i*40,actionEndSeconds:34+i*40,actionSeconds:30+i*40,
    verification:{status:"visual",actionComplete:true,checkedAt:"2026-12-10T10:00:00Z",gameClock:(n-1)+":43",notes:"Synthetic test observation, no real footage."}}))
  };
  window.__clipManifest=data;
  const fetchOriginal=window.fetch.bind(window);
  window.fetch=(...args)=>String(args[0]).includes("synthetic-clips.json")
   ?Promise.resolve(new Response(mode==="unavailable"?"Unavailable":JSON.stringify(data),{status:mode==="unavailable"?503:200}))
   :fetchOriginal(...args);
  window.__ytPlayers=[];
  window.YT={Player:class {
   constructor(element,options){
    this.options=options;this.loads=[];this.cues=[];this.pauses=0;this.destroyed=false;this.t=0;this.state=2;
    this.duration=mode==="late-duration"?0:300;this.advanceTimer=null;
    this.node=document.createElement("div");this.node.textContent="Reproductor simulado";this.node.dataset.syntheticPlayer="true";
    element.replaceWith(this.node);window.__ytPlayers.push(this);
    this.ready=()=>options.events.onReady({target:this});
    if(mode!=="delayed")setTimeout(this.ready,0);
   }
   loadVideoById(v){this.loads.push(v);this.t=v.startSeconds;this.emit(mode==="buffering"?3:1);}
   cueVideoById(v){this.cues.push(v);this.t=v.startSeconds;this.state=5;}
   pauseVideo(){this.pauses++;this.state=2;clearInterval(this.advanceTimer);this.advanceTimer=null;}
   getCurrentTime(){return this.t;}
   getDuration(){return this.duration;}
   getPlayerState(){return this.state;}
   destroy(){this.destroyed=true;this.pauseVideo();this.node.remove();}
   startAdvancing(step=.16,ms=160){clearInterval(this.advanceTimer);this.advanceTimer=setInterval(()=>{if(this.state===1)this.t+=step;},ms);}
   emit(code){this.state=code;this.options.events.onStateChange({data:code,target:this});}
   error(code){this.options.events.onError({data:code,target:this});}
   blockAutoplay(){this.state=2;this.options.events.onAutoplayBlocked({target:this});}
  }};
 }.toString()+')('+JSON.stringify(mode)+');';
}
test("clips: linked actions enforce interval, replay and lifecycle using simulated player",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 assert.equal(await evaluate('window.__ytPlayers.length'),0);
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
 assert.deepEqual(await evaluate('window.__ytPlayers[0].loads[0]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:38});
 assert.match(await evaluate('location.href'),/\?clip=synthetic-65#studyReviewHeading$/);
 assert.match(await evaluate('document.querySelector(".study-clip-caption").textContent'),/64:43/);
 await evaluate('window.__ytPlayers[0].t=38.1');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/finalizada/);
 await evaluate('document.querySelector(".study-clip-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 await evaluate('window.__ytPlayers[0].t=5');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Fuera del intervalo/);
 await evaluate('document.querySelector(".study-clip-close").click()');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 await evaluate('document.querySelector("[data-clip-id=synthetic-74]").click()');
 await wait('window.__ytPlayers[1]?.loads.length===1');
 assert.deepEqual(await evaluate('window.__ytPlayers[1].loads[0]'),{videoId:"abcdefghijk",startSeconds:90,endSeconds:118});
 await evaluate('window.__ytPlayers[1].error(101)');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/no permite insertar/);
 assert.equal(await evaluate('document.querySelector(".study-clip-replay").disabled'),true);
 assert.ok(await evaluate('[...document.querySelectorAll(".study-clip-open,.study-clip-close,.study-clip-replay")].filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=44)'));
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));
test("hiding the page while the player loads cancels delayed autoplay",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers.length===1');
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));window.__ytPlayers[0].ready()');
 await wait('window.__ytPlayers[0].cues.length===1');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 await evaluate('document.querySelector(".study-clip-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
},setup("delayed")));
test("shared clip URL cues without autoplay or changing the requested URL",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html?clip=synthetic-67",async({evaluate,wait})=>{
 await wait('window.__ytPlayers[0]?.cues.length===1');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 assert.equal(await evaluate('location.hash'),"");
 assert.deepEqual(await evaluate('window.__ytPlayers[0].cues[0]'),{videoId:"abcdefghijk",startSeconds:50,endSeconds:78});
 await evaluate('document.querySelector(".study-clip-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 await evaluate('window.__studyClips.destroy()');
 assert.equal(await evaluate('document.querySelector("dialog")'),null);
},setup()));
test("unavailable clip manifest leaves documentary study intact and no active video buttons",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelector(".study-clip-status")?.textContent==="Clips pendientes de verificación."');
 assert.equal(await evaluate('document.querySelectorAll(".study-clip-open").length'),0);
 assert.equal(await evaluate('document.querySelectorAll("button[data-review-event]").length'),4);
 assert.match(await evaluate('document.querySelector("#statisticalContent").textContent'),/sigue disponible/);
 assert.equal(await evaluate('window.__ytPlayers.length'),0);
},setup("unavailable")));
test("player readiness timeout is recoverable and late callbacks cannot replace the retry",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers.length===1');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__oldDeadline=window.__captureClipDeadline();window.__expireClipDeadline()');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/no ha terminado de cargar/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 assert.equal(await evaluate('document.querySelector(".study-clip-replay").disabled'),false);
 assert.equal(await evaluate('document.querySelector(".study-clip-replay").textContent'),"Reintentar acción");
 await evaluate('document.querySelector(".study-clip-replay").click()');
 await wait('window.__ytPlayers.length===2');
 await evaluate('window.__ytPlayers[0].ready();window.__oldDeadline()');
 assert.equal(await evaluate('window.__ytPlayers[1].loads.length'),0);
 assert.equal(await evaluate('window.__ytPlayers[1].destroyed'),false);
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__ytPlayers[1].ready()');
 assert.equal(await evaluate('window.__ytPlayers[1].loads.length'),1);
 await evaluate('document.querySelector(".study-clip-close").click()');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 await evaluate('window.__oldDeadline()');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
},setup("delayed")));
test("PLAYING and a seek do not claim playback; clock progress confirms it and a buffering stall can retry",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Iniciando/);
 await evaluate('window.__oldDeadline=window.__captureClipDeadline();window.__ytPlayers[0].t=20;new Promise(resolve=>setTimeout(resolve,350))');
 assert.doesNotMatch(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Reproduciendo/);
 await evaluate('window.__ytPlayers[0].startAdvancing(1,1000)');
 await wait('document.querySelector(".study-clip-playback-status").textContent.startsWith("Reproduciendo")');
 await evaluate('window.__oldDeadline()');
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__ytPlayers[0].emit(3)');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Cargando/);
 await evaluate('window.__expireClipDeadline()');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/se ha interrumpido/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 await evaluate('document.querySelector(".study-clip-replay").click()');
 await wait('window.__ytPlayers[1]?.loads.length===1');
 assert.deepEqual(await evaluate('window.__ytPlayers[1].loads[0]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:38});
},setup()));
test("initial buffering without a source error cannot wait indefinitely",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Cargando/);
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__expireClipDeadline()');
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/no ha comenzado a reproducirse/);
 assert.equal(await evaluate('document.querySelector(".study-clip-replay").disabled'),false);
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 assert.equal(await evaluate('document.querySelector(".study-clip-original").href'),"https://www.youtube.com/watch?v=abcdefghijk&t=10s");
},setup("buffering")));
test("pause, autoplay block, visibility, source errors and destroy cancel playback deadlines",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
 await evaluate('window.__ytPlayers[0].emit(2)');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 await evaluate('document.querySelector(".study-clip-replay").click();window.__ytPlayers[0].blockAutoplay()');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/Pulsa reproducir dentro/);
 await evaluate('window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));document.querySelector(".study-clip-replay").click()');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__ytPlayers[0].error(153)');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/identificación de esta página \(error 153\)/);
 await evaluate('window.__ytPlayers[0].emit(1);window.__ytPlayers[0].ready()');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 assert.match(await evaluate('document.querySelector(".study-clip-playback-status").textContent'),/error 153/);
 await evaluate('window.__studyClips.open("synthetic-67",{autoplay:true})');
 await wait('window.__ytPlayers[1]?.loads.length===1');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),1);
 await evaluate('window.__studyClips.destroy()');
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
 assert.equal(await evaluate('document.querySelector("dialog")'),null);
},setup()));
test("duration is checked again after metadata arrives later than onReady",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("tests/fixtures/match-study-clips.html",async({evaluate,wait})=>{
 await wait('document.querySelectorAll(".study-clip-open").length===4');
 await evaluate('document.querySelector("[data-clip-id=synthetic-65]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
 assert.equal(await evaluate('window.__ytPlayers[0].getDuration()'),0);
 await evaluate('window.__ytPlayers[0].duration=20');
 await wait('document.querySelector(".study-clip-playback-status").textContent.includes("duración de la grabación")');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 assert.equal(await evaluate('document.querySelector(".study-clip-replay").disabled'),true);
 assert.equal(await evaluate('window.__pendingClipDeadlines()'),0);
},setup("late-duration")));
