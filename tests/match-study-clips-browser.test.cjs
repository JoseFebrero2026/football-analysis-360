const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
// Synthetic fixture and simulated YouTube API. These tests never claim to
// verify actual match footage, remote availability or a real iPad browser.
function setup(mode="valid"){
 return '('+function(mode){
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
    this.node=document.createElement("div");this.node.textContent="Reproductor simulado";this.node.dataset.syntheticPlayer="true";
    element.replaceWith(this.node);window.__ytPlayers.push(this);
    this.ready=()=>options.events.onReady({target:this});
    if(mode!=="delayed")setTimeout(this.ready,0);
   }
   loadVideoById(v){this.loads.push(v);this.t=v.startSeconds;this.state=1;this.options.events.onStateChange({data:1,target:this});}
   cueVideoById(v){this.cues.push(v);this.t=v.startSeconds;this.state=5;}
   pauseVideo(){this.pauses++;this.state=2;}
   getCurrentTime(){return this.t;}
   getDuration(){return 300;}
   getPlayerState(){return this.state;}
   destroy(){this.destroyed=true;this.state=2;this.node.remove();}
   emit(code){this.state=code;this.options.events.onStateChange({data:code,target:this});}
   error(code){this.options.events.onError({data:code,target:this});}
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
