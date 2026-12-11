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
  window.__pendingReviewDeadlines=()=>deadlines.size;
  window.__captureReviewDeadline=()=>deadlines.values().next().value;
  window.__expireReviewDeadline=()=>{
   const first=deadlines.entries().next().value;if(!first)return false;
   deadlines.delete(first[0]);first[1]();return true;
  };
  const video={id:"abcdefghijk",url:"https://www.youtube.com/watch?v=abcdefghijk",durationSeconds:300,playbackVerified:false};
  const references=[
   {eventId:"synthetic-67",playerName:"Jugador sintético A",minuteLabel:"67′",anchorSeconds:10,evidence:{type:"youtube-transcript"}},
   {eventId:"synthetic-94",playerName:"Jugador sintético B",minuteLabel:"90+4′",anchorSeconds:50,evidence:{type:"youtube-transcript"}},
   {eventId:"synthetic-tail",playerName:"Jugador sintético C",minuteLabel:"90+7′",anchorSeconds:290,evidence:{type:"youtube-transcript"}}
  ];
  window.__reviewData={video,references};
  window.__originalReviewData=JSON.stringify(window.__reviewData);
  window.__ytPlayers=[];
  window.YT={Player:class {
   constructor(element,options){
    this.options=options;this.loads=[];this.cues=[];this.seeks=[];this.pauses=0;this.destroyed=false;this.t=0;this.state=2;
    this.duration=mode==="late-duration"?0:mode==="short-duration"?20:300;this.advanceTimer=null;
    this.clockReads=0;this.durationReads=0;
    this.node=document.createElement("iframe");this.node.src="about:blank";this.node.dataset.syntheticPlayer="true";
    element.replaceWith(this.node);window.__ytPlayers.push(this);
    this.ready=()=>options.events.onReady({target:this});
    if(mode!=="delayed")setTimeout(this.ready,0);
   }
   loadVideoById(v){this.loads.push(v);this.t=mode==="startup-zero"?0:v.startSeconds;this.emit(mode==="buffering"?3:1);}
   cueVideoById(v){this.cues.push(v);this.t=v.startSeconds;this.state=5;}
   seekTo(time){this.seeks.push(time);this.t=time;}
   pauseVideo(){this.pauses++;this.state=2;clearInterval(this.advanceTimer);this.advanceTimer=null;}
   getCurrentTime(){this.clockReads++;return this.t;}
   getDuration(){this.durationReads++;return this.duration;}
   getIframe(){return this.node;}
   getPlayerState(){return this.state;}
   destroy(){this.destroyed=true;this.pauseVideo();this.node.remove();}
   startAdvancing(step=.16,ms=160){clearInterval(this.advanceTimer);this.advanceTimer=setInterval(()=>{if(this.state===1)this.t+=step;},ms);}
   stopAdvancing(){clearInterval(this.advanceTimer);this.advanceTimer=null;}
   emit(code){this.state=code;this.options.events.onStateChange({data:code,target:this});}
   error(code){this.options.events.onError({data:code,target:this});}
   blockAutoplay(){this.state=2;this.options.events.onAutoplayBlocked({target:this});}
  }};
 }.toString()+')('+JSON.stringify(mode)+');';
}
const fixture="tests/fixtures/match-study-review-player.html";
const options={skip:!chrome&&"Requiere Chromium",timeout:60000};
const status='document.querySelector(".study-review-playback-status").textContent';
async function openFirst({evaluate,wait}) {
 await wait('Boolean(window.__studyReview)');
 await evaluate('document.querySelector("[data-review-window=synthetic-67]").focus();document.querySelector("[data-review-window=synthetic-67]").click()');
 await wait('window.__ytPlayers[0]?.loads.length===1');
}

test("review window: bounded playback, labels, replay, focus and unchanged documentary evidence",options,async()=>withPage(fixture,async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('Boolean(window.__studyReview)');
 assert.equal(await evaluate('window.__ytPlayers.length'),0);
 assert.equal(await evaluate('window.__reviewSeconds'),27);
 await openFirst({evaluate,wait});
 assert.deepEqual(await evaluate('window.__ytPlayers[0].loads[0]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:37});
 assert.match(await evaluate('location.href'),/\?review=synthetic-67#studyReviewHeading$/);
 assert.match(await evaluate('document.querySelector(".study-review-heading").textContent'),/Jugador sintético A · 67′ · revisión de 27 s/);
 assert.match(await evaluate('document.querySelector(".study-review-caption").textContent'),/Imágenes pendientes de revisión/);
 assert.doesNotMatch(await evaluate('document.querySelector("dialog").textContent'),/clip verificado|acción completa|reloj observado/i);
 assert.equal(await evaluate('window.__ytPlayers[0].options.playerVars.playsinline'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].options.playerVars.enablejsapi'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].options.playerVars.origin===location.origin'),true);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe().referrerPolicy'),"strict-origin-when-cross-origin");
 assert.match(await evaluate('window.__ytPlayers[0].getIframe().allow'),/autoplay/);
 assert.match(await evaluate('window.__ytPlayers[0].getIframe().title'),/Jugador sintético A · 67′/);
 assert.equal(await evaluate('document.activeElement.className'),"study-review-close");
 await evaluate('window.__ytPlayers[0].t=37.1');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 await evaluate('window.__ytPlayers[0].t=5');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Fuera de la ventana/);
 await evaluate('document.querySelector("dialog").dispatchEvent(new Event("cancel",{cancelable:true}))');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
 assert.equal(await evaluate('document.activeElement.dataset.reviewWindow'),"synthetic-67");
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 await evaluate('document.querySelector("[data-review-window=synthetic-94]").click()');
 await wait('window.__ytPlayers[1]?.loads.length===1');
 assert.deepEqual(await evaluate('window.__ytPlayers[1].loads[0]'),{videoId:"abcdefghijk",startSeconds:50,endSeconds:77});
 assert.match(await evaluate('document.querySelector(".study-review-heading").textContent'),/90\+4′/);
 assert.equal(await evaluate('JSON.stringify(window.__reviewData)===window.__originalReviewData'),true);
 assert.equal(await evaluate('window.__reviewData.video.playbackVerified'),false);
 assert.ok(await evaluate('[...document.querySelectorAll(".study-review-close,.study-review-replay")].every(b=>b.getBoundingClientRect().height>=44)'));
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
},setup()));

test("shared review URL cues without autoplay and window cannot exceed recording duration",options,async()=>withPage(fixture+"?review=synthetic-tail",async({evaluate,wait})=>{
 await wait('window.__ytPlayers[0]?.cues.length===1');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 assert.equal(await evaluate('location.hash'),"");
 assert.deepEqual(await evaluate('window.__ytPlayers[0].cues[0]'),{videoId:"abcdefghijk",startSeconds:290,endSeconds:300});
 assert.match(await evaluate('document.querySelector(".study-review-heading").textContent'),/revisión de 10 s/);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.equal(await evaluate('document.querySelector(".study-review-original").href'),"https://www.youtube.com/watch?v=abcdefghijk&t=290s");
 assert.match(await evaluate('document.querySelector(".study-review-original-note").textContent'),/no limita su duración/);
 await evaluate('window.__studyReview.destroy();window.__studyReview.destroy()');
 assert.equal(await evaluate('document.querySelector("dialog")'),null);
 assert.equal(await evaluate('window.__studyReview.open("synthetic-67",{fromClick:true})'),false);
},setup()));

test("review readiness timeout recovers and stale callbacks cannot replace the retry",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await wait('Boolean(window.__studyReview)');
 await evaluate('document.querySelector("[data-review-window=synthetic-67]").click()');
 await wait('window.__ytPlayers.length===1');
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),1);
 await evaluate('window.__oldDeadline=window.__captureReviewDeadline();window.__expireReviewDeadline()');
 assert.match(await evaluate(status),/no ha terminado de cargar/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Reintentar revisión");
 await evaluate('document.querySelector(".study-review-replay").click()');
 await wait('window.__ytPlayers.length===2');
 await evaluate('window.__ytPlayers[0].ready();window.__oldDeadline()');
 assert.equal(await evaluate('window.__ytPlayers[1].loads.length'),0);
 assert.equal(await evaluate('window.__ytPlayers[1].destroyed'),false);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),1);
 await evaluate('window.__ytPlayers[1].ready()');
 assert.equal(await evaluate('window.__ytPlayers[1].loads.length'),1);
 await evaluate('document.querySelector(".study-review-close").click()');
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 await evaluate('window.__oldDeadline()');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
},setup("delayed")));

test("review does not announce playback on PLAYING or a seek; advancing clock and stalled buffering are distinguished",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 assert.match(await evaluate(status),/Iniciando/);
 await evaluate('window.__oldDeadline=window.__captureReviewDeadline();window.__ytPlayers[0].t=20;new Promise(resolve=>setTimeout(resolve,350))');
 assert.doesNotMatch(await evaluate(status),/Reproduciendo/);
 await evaluate('window.__ytPlayers[0].startAdvancing(1,1000)');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 await evaluate('window.__oldDeadline()');
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),1);
 await evaluate('window.__ytPlayers[0].emit(3);window.__expireReviewDeadline()');
 assert.match(await evaluate(status),/está tardando en cargar/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe().isConnected'),true);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Reintentar revisión");
 await evaluate('window.__ytPlayers[0].emit(1)');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('window.__ytPlayers.length'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Repetir revisión");
},setup()));

test("loading beyond the playback deadline preserves the iframe, retry bounds and late native playback",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__waitingFrame=window.__ytPlayers[0].getIframe();window.__expireReviewDeadline()');
 assert.match(await evaluate(status),/está tardando en cargar/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.equal(await evaluate('window.__waitingFrame.isConnected'),true);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),false);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers.length'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__waitingFrame'),true);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].loads[1]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:37});
 await evaluate('window.__expireReviewDeadline();window.__ytPlayers[0].emit(1);window.__ytPlayers[0].startAdvancing()');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Repetir revisión");
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__waitingFrame'),true);
 await evaluate('window.__ytPlayers[0].t=37.1');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
},setup("buffering")));

test("Safari-style autoplay block, visibility and destroy pause playback and cancel deadlines",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__oldDeadline=window.__captureReviewDeadline();window.__expireReviewDeadline()');
 assert.match(await evaluate(status),/está tardando en cargar/);
 await evaluate('window.__ytPlayers[0].blockAutoplay()');
 await evaluate('window.__oldDeadline()');
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 assert.match(await evaluate(status),/Pulsa reproducir dentro/);
 await evaluate('window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),1);
 await evaluate('window.__oldDeadline=window.__captureReviewDeadline();window.__ytPlayers[0].emit(2);window.__oldDeadline()');
 assert.match(await evaluate(status),/Vídeo pausado/);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 await evaluate('window.__ytPlayers[0].emit(1)');
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 await evaluate('window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 await evaluate('window.dispatchEvent(new Event("pagehide"))');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 await evaluate('document.querySelector(".study-review-replay").click();window.__oldDeadline=window.__captureReviewDeadline();window.__expireReviewDeadline()');
 assert.match(await evaluate(status),/está tardando en cargar/);
 await evaluate('document.querySelector(".study-review-close").click();window.__oldDeadline()');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
 assert.equal(await evaluate('document.querySelector(".study-review-player").childElementCount'),0);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 await evaluate('window.__studyReview.destroy()');
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 assert.equal(await evaluate('document.querySelector("dialog")'),null);
},setup()));

test("hidden page while preparing a review cancels delayed autoplay",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await wait('Boolean(window.__studyReview)');
 await evaluate('document.querySelector("[data-review-window=synthetic-67]").click()');
 await wait('window.__ytPlayers.length===1');
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));window.__ytPlayers[0].ready()');
 await wait('window.__ytPlayers[0].cues.length===1');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),0);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
},setup("delayed")));

test("review error 5 permits a manual retry with a new bounded instance and ignores stale callbacks",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__failedReviewDeadline=window.__captureReviewDeadline();window.__failedReviewFrame=window.__ytPlayers[0].getIframe();window.__ytPlayers[0].error(5)');
 assert.match(await evaluate(status),/YouTube no puede reproducir.*Puedes reintentar/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 assert.equal(await evaluate('window.__failedReviewFrame.isConnected'),false);
 assert.equal(await evaluate('document.querySelector(".study-review-player").childElementCount'),0);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),false);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Reintentar revisión");
 assert.equal(await evaluate('document.querySelector(".study-review-original").href'),"https://www.youtube.com/watch?v=abcdefghijk&t=10s");
 assert.equal(await evaluate('window.__ytPlayers.length'),1,"El error no debe iniciar una recarga automática");
 await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"));Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"))');
 assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),false);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").textContent'),"Reintentar revisión");
 await evaluate('document.querySelector(".study-review-replay").click()');
 await wait('window.__ytPlayers[1]?.loads.length===1');
 assert.equal(await evaluate('window.__ytPlayers[1].getIframe()!==window.__failedReviewFrame'),true);
 assert.deepEqual(await evaluate('window.__ytPlayers[1].loads[0]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:37});
 await evaluate('window.__ytPlayers[0].ready();window.__ytPlayers[0].emit(1);window.__ytPlayers[0].emit(0);window.__ytPlayers[0].error(5);window.__ytPlayers[0].error(153);window.__failedReviewDeadline()');
 assert.equal(await evaluate('window.__ytPlayers.length'),2);
 assert.equal(await evaluate('window.__ytPlayers[1].destroyed'),false);
 assert.equal(await evaluate('window.__ytPlayers[1].getIframe().isConnected'),true);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),1);
 assert.match(await evaluate(status),/Iniciando la revisión/);
 await evaluate('window.__ytPlayers[1].startAdvancing()');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 await evaluate('window.__ytPlayers[1].stopAdvancing();window.__ytPlayers[1].t=37.1');
 await wait('window.__ytPlayers[1].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 assert.deepEqual(await evaluate('window.__ytPlayers[1].seeks'),[]);
 assert.equal(await evaluate('JSON.stringify(window.__reviewData)===window.__originalReviewData'),true);
 assert.equal(await evaluate('window.__reviewData.video.playbackVerified'),false);
 await evaluate('document.querySelector(".study-review-close").click();window.__ytPlayers[1].emit(1)');
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
 assert.equal(await evaluate('window.__ytPlayers[1].destroyed'),true);
 assert.equal(await evaluate('document.querySelector(".study-review-player").childElementCount'),0);
 assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 assert.equal(await evaluate('document.activeElement.dataset.reviewWindow'),"synthetic-67");
},setup()));

test("review terminal source diagnostics retain source access without retrying incompatible requests",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await wait('Boolean(window.__studyReview)');
 for(const [index,[code,message]] of [[2,/no reconoce la grabación/],[100,/no está disponible o es privada/],[153,/identificación de esta página \(error 153\)/],[101,/no permite insertar/],[150,/no permite insertar/]].entries()) {
  await evaluate('window.__studyReview.open("synthetic-67",{fromClick:true})');
  await wait('window.__ytPlayers['+index+']?.loads.length===1');
  await evaluate('window.__ytPlayers['+index+'].error('+code+')');
  const diagnostic=await evaluate(status);
  assert.match(diagnostic,message);
  assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),true);
  assert.equal(await evaluate('window.__ytPlayers['+index+'].destroyed'),true);
  assert.equal(await evaluate('document.querySelector(".study-review-player").childElementCount'),0);
  assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
  assert.equal(await evaluate('document.querySelector(".study-review-original").href'),"https://www.youtube.com/watch?v=abcdefghijk&t=10s");
  await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:true});document.dispatchEvent(new Event("visibilitychange"))');
  assert.equal(await evaluate(status),diagnostic,"Ocultar la página conserva el diagnóstico terminal");
  assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),true);
  await evaluate('Object.defineProperty(document,"hidden",{configurable:true,value:false});document.dispatchEvent(new Event("visibilitychange"));document.querySelector(".study-review-replay").click()');
  assert.equal(await evaluate(status),diagnostic,"Volver a la página conserva el diagnóstico terminal");
  assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),true);
  assert.equal(await evaluate('window.__ytPlayers.length'),index+1);
  assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
  await evaluate('window.__ytPlayers['+index+'].ready()');
  assert.equal(await evaluate('window.__pendingReviewDeadlines()'),0);
 }
 assert.match(await evaluate('document.querySelector("#statisticalContent").textContent'),/sigue disponible/);
},setup()));

test("startup at zero with source duration and an early ENDED keeps the same frame available for native playback",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__startupFrame=window.__ytPlayers[0].getIframe()');
 await wait('window.__ytPlayers[0].clockReads>=2');
 assert.equal(await evaluate('window.__ytPlayers[0].duration'),300);
 assert.equal(await evaluate('window.__ytPlayers[0].state'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.doesNotMatch(await evaluate(status),/Reproduciendo|finalizada|Fuera de la ventana/i);
 await evaluate('window.__ytPlayers[0].emit(0)');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.doesNotMatch(await evaluate(status),/finalizada/i);
 await evaluate('window.__clockBefore=window.__ytPlayers[0].clockReads;window.__ytPlayers[0].emit(1)');
 await wait('window.__ytPlayers[0].clockReads>=window.__clockBefore+2');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 await evaluate('window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1)');
 assert.doesNotMatch(await evaluate(status),/Reproduciendo/);
 await evaluate('window.__clockBefore=window.__ytPlayers[0].clockReads;window.__ytPlayers[0].t=10.16');
 await wait('window.__ytPlayers[0].clockReads>=window.__clockBefore+1');
 assert.doesNotMatch(await evaluate(status),/Reproduciendo/);
 await evaluate('window.__ytPlayers[0].t=10.32');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__startupFrame && window.__startupFrame.isConnected'),true);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
 await evaluate('window.__ytPlayers[0].t=37.1');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
},setup("startup-zero")));

test("zero and short temporary durations at the anchor remain preparation until compatible content metadata arrives",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 assert.equal(await evaluate('window.__ytPlayers[0].duration'),0);
 await evaluate('window.__durationBefore=window.__ytPlayers[0].durationReads;window.__ytPlayers[0].duration=20;window.__ytPlayers[0].startAdvancing()');
 await wait('window.__ytPlayers[0].durationReads>=window.__durationBefore+2 && window.__ytPlayers[0].t>10.4');
 await evaluate('window.__ytPlayers[0].stopAdvancing()');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),false);
 assert.doesNotMatch(await evaluate(status),/Reproduciendo|finalizada|no permite reproducir estas marcas/i);
 // This duration contains the interval but differs from the documentary source.
 await evaluate('window.__durationBefore=window.__ytPlayers[0].durationReads;window.__ytPlayers[0].duration=302;window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1);window.__ytPlayers[0].startAdvancing()');
 await wait('window.__ytPlayers[0].durationReads>=window.__durationBefore+2 && window.__ytPlayers[0].t>10.4');
 await evaluate('window.__ytPlayers[0].stopAdvancing()');
 assert.doesNotMatch(await evaluate(status),/Reproduciendo|finalizada/i);
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 // Compatible rounding and the keyframe pre-roll locate the bounded interval.
 await evaluate('window.__ytPlayers[0].duration=299.5;window.__ytPlayers[0].t=7.95;window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),1);
 assert.doesNotMatch(await evaluate(status),/Reproduciendo/);
 await evaluate('window.__ytPlayers[0].t=5');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Fuera de la ventana/);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
},setup("late-duration")));

test("short positive duration on readiness does not destroy a frame whose clock then advances near the requested anchor",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 assert.equal(await evaluate('window.__ytPlayers[0].duration'),20);
 await evaluate('window.__ytPlayers[0].startAdvancing()');
 await wait('window.__ytPlayers[0].t>10.4');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 assert.doesNotMatch(await evaluate(status),/Reproduciendo|finalizada/i);
 await evaluate('window.__ytPlayers[0].stopAdvancing();window.__ytPlayers[0].emit(0)');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.doesNotMatch(await evaluate(status),/finalizada/i);
 await evaluate('window.__ytPlayers[0].duration=300;window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1);window.__ytPlayers[0].startAdvancing()');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
},setup("short-duration")));

test("incompatible metadata suspends a located window until its clock returns without automatic reload or seeking",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__locatedFrame=window.__ytPlayers[0].getIframe();window.__ytPlayers[0].duration=20;window.__ytPlayers[0].t=0;window.__ytPlayers[0].emit(1);window.__durationBefore=window.__ytPlayers[0].durationReads');
 await wait('window.__ytPlayers[0].durationReads>=window.__durationBefore+2');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 await evaluate('window.__ytPlayers[0].emit(0)');
 assert.doesNotMatch(await evaluate(status),/finalizada/i);
 await evaluate('window.__ytPlayers[0].duration=300;window.__ytPlayers[0].emit(1);window.__clockBefore=window.__ytPlayers[0].clockReads');
 await wait('window.__ytPlayers[0].clockReads>=window.__clockBefore+2');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 await evaluate('window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1);window.__ytPlayers[0].startAdvancing()');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__locatedFrame && window.__locatedFrame.isConnected'),true);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
 await evaluate('window.__ytPlayers[0].t=37.1');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
},setup()));

test("a previously located window still stops beyond its end after incompatible metadata without re-entering the interval",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__boundedFrame=window.__ytPlayers[0].getIframe();window.__ytPlayers[0].duration=20;window.__ytPlayers[0].t=0;window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses'),0);
 await evaluate('window.__ytPlayers[0].duration=300;window.__ytPlayers[0].t=37.1;window.__ytPlayers[0].emit(1)');
 await wait('window.__ytPlayers[0].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 await evaluate('document.querySelector(".study-review-replay").click()');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__boundedFrame'),true);
 await evaluate('window.__ytPlayers[0].duration=20;window.__ytPlayers[0].t=0;window.__ytPlayers[0].emit(1)');
 await evaluate('window.__ytPlayers[0].duration=300;window.__ytPlayers[0].t=37.1;window.__ytPlayers[0].emit(0)');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
},setup()));

test("ENDED before the requested boundary is recoverable while a located compatible end completes the review",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__endedFrame=window.__ytPlayers[0].getIframe();window.__ytPlayers[0].t=12;window.__ytPlayers[0].emit(0)');
 assert.doesNotMatch(await evaluate(status),/finalizada/i);
 assert.match(await evaluate('document.querySelector(".study-review-replay").textContent'),/Reintentar/i);
 assert.equal(await evaluate('document.querySelector(".study-review-replay").disabled'),false);
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),false);
 await evaluate('window.__ytPlayers[0].emit(1);window.__ytPlayers[0].startAdvancing()');
 await wait('document.querySelector(".study-review-playback-status").textContent.startsWith("Reproduciendo")');
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].seeks'),[]);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__endedFrame'),true);
 await evaluate('window.__ytPlayers[0].stopAdvancing();window.__ytPlayers[0].t=36.95;window.__ytPlayers[0].emit(0)');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 await evaluate('window.__ytPlayers[0].emit(1)');
 assert.equal(await evaluate('window.__ytPlayers[0].state'),2);
},setup()));

test("replay and another reference reset localization before a new zero clock without inheriting the completed window",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await openFirst({evaluate,wait});
 await evaluate('window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1);window.__ytPlayers[0].t=37.1');
 await wait('window.__ytPlayers[0].state===2');
 await evaluate('window.__pauseBeforeReplay=window.__ytPlayers[0].pauses;window.__replayedFrame=window.__ytPlayers[0].getIframe();document.querySelector(".study-review-replay").click();window.__clockBefore=window.__ytPlayers[0].clockReads');
 await wait('window.__ytPlayers[0].clockReads>=window.__clockBefore+2');
 assert.equal(await evaluate('window.__ytPlayers[0].pauses===window.__pauseBeforeReplay'),true);
 assert.equal(await evaluate('window.__ytPlayers[0].state'),1);
 assert.equal(await evaluate('window.__ytPlayers[0].getIframe()===window.__replayedFrame'),true);
 assert.equal(await evaluate('window.__ytPlayers[0].loads.length'),2);
 assert.deepEqual(await evaluate('window.__ytPlayers[0].loads[1]'),{videoId:"abcdefghijk",startSeconds:10,endSeconds:37});
 assert.doesNotMatch(await evaluate(status),/finalizada|Fuera de la ventana/i);
 await evaluate('window.__ytPlayers[0].t=10;window.__ytPlayers[0].emit(1);window.__studyReview.open("synthetic-94",{fromClick:true})');
 await wait('window.__ytPlayers[1]?.loads.length===1 && window.__ytPlayers[1].clockReads>=2');
 assert.equal(await evaluate('window.__ytPlayers[0].destroyed'),true);
 assert.equal(await evaluate('window.__ytPlayers[1].pauses'),0);
 assert.equal(await evaluate('window.__ytPlayers[1].state'),1);
 assert.deepEqual(await evaluate('window.__ytPlayers[1].loads[0]'),{videoId:"abcdefghijk",startSeconds:50,endSeconds:77});
 assert.doesNotMatch(await evaluate(status),/finalizada|Fuera de la ventana/i);
 await evaluate('window.__ytPlayers[1].t=50;window.__ytPlayers[1].emit(1);window.__ytPlayers[1].t=77.1');
 await wait('window.__ytPlayers[1].state===2');
 assert.match(await evaluate(status),/Ventana de revisión finalizada/);
 assert.deepEqual(await evaluate('window.__ytPlayers[1].seeks'),[]);
},setup("startup-zero")));

test("review input cannot claim verified status, injected end marks or an unrelated source",options,async()=>withPage(fixture,async({evaluate,wait})=>{
 await wait('Boolean(window.__studyReview)');
 const outcomes=await evaluate(`[
  x=>{x.video.playbackVerified=true},
  x=>{x.video.url="https://example.com/watch?v=abcdefghijk"},
  x=>{x.references[0].endSeconds=37},
  x=>{x.references[0].evidence.type="visual"},
  x=>{x.references[0].anchorSeconds=300},
  x=>{x.references.push(x.references[0])}
 ].map(change=>{const data=structuredClone(window.__reviewData);change(data);try{window.__createReviewPlayer({document,...data});return false}catch{return true}})`);
 assert.deepEqual(outcomes,[true,true,true,true,true,true]);
 assert.equal(await evaluate('document.querySelectorAll("dialog").length'),1);
 assert.equal(await evaluate('window.__studyReview.open("missing-event",{fromClick:true})'),false);
 assert.equal(await evaluate('window.__ytPlayers.length'),0);
 assert.equal(await evaluate('document.querySelector("dialog").open'),false);
},setup()));
