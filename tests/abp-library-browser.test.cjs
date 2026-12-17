const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Videoteca · Goa · secuencia de córners, cambio de partido y filtros",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=for",async({evaluate,wait})=>{
 await wait('document.querySelector("article .pick")!==null');
 assert.ok(await evaluate('document.querySelector("#mode").hidden'));
 assert.equal(await evaluate('document.querySelectorAll("iframe, script[src*=youtube]").length'),0);
 assert.ok(await evaluate('document.querySelectorAll("article .one").length>0'));
 assert.equal(await evaluate('document.querySelector("#recordingMatch").options.length'),4);
 await wait('document.querySelector("#play")?.disabled===false');
 assert.equal(await evaluate('document.querySelector("#queue").textContent'),"3:23");
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loaded.length===1");
 assert.equal(await evaluate("window.loaded[0].videoId"),"mqe2MK5Flw0");
 await wait('window.startedMuted===true');
 assert.equal(await evaluate('new URL(window.frameSrc).hostname'),"www.youtube.com");
 assert.equal(await evaluate('new URL(window.frameSrc).searchParams.has("autoplay")'),false);
 await evaluate("window.blockStart()");
 assert.match(await evaluate('document.querySelector("#status").textContent'),/dentro del vídeo/);
 await evaluate("window.finish()");
 assert.equal(await evaluate("window.loaded[1].videoId"),"sZXF1bHiSnY");
 await evaluate("window.finish()");
 assert.equal(await evaluate("window.loaded[2].videoId"),"qg-2RG0C8Ck");
 for(const [index,start] of [6594,6653,6880,7581,7645,8468].entries()){
  await evaluate("window.finish()");
  await wait("window.jumps.length==="+(index+1));
  assert.deepEqual(await evaluate("window.jumps.at(-1)"),[start,true]);
  await evaluate("window.shotClock="+(start+1));
  await wait('document.querySelector("#status").textContent==="Córner · A favor" && window.shotClock==='+ (start+1));
  await wait('window.lastTick==='+ (start+1));
 }
 assert.equal(await evaluate("window.loaded.length"),3);
 await evaluate("window.shotClock=8492");
 await wait('document.querySelector("#status").textContent==="Fin de la selección."');
 await evaluate("window.shotClock=0");
 await evaluate('document.querySelector("#side").value="against";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.ok(await evaluate('Array.from(document.querySelectorAll("article")).every(n=>n.innerText.includes("En contra"))'));
 assert.ok(await evaluate('document.querySelector("#source").hidden'));
 await evaluate('document.querySelector("#scope").value="last1";document.querySelector("#scope").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelectorAll("#fixtures li").length'),1);
 assert.match(await evaluate('document.querySelector("#notice").textContent'),/Churchill/);
 await evaluate('document.querySelector("#side").value="for";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelectorAll("article .goal").length'),2);
 await evaluate('document.querySelector("article .one").click()');
 await wait('document.querySelector("#now .goal")?.textContent==="GOL A FAVOR"');
 assert.equal(await evaluate('getComputedStyle(document.querySelector("#now .goal")).backgroundColor'),"rgb(57, 255, 20)");
 await evaluate("window.shotClock=3541");
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 assert.equal(await evaluate('document.querySelector("#screen iframe")'),null);
 await evaluate('window.shotClock=0;document.querySelector("#play").click();document.querySelector("#direct").click()');
 const manual=await evaluate('document.querySelector("#screen iframe").src');
 assert.equal(new URL(manual).hostname,"www.youtube.com");
 assert.match(manual,/qg-2RG0C8Ck.*start=3519&end=3541&playsinline=1/);
 assert.doesNotMatch(manual,/autoplay|enablejsapi/);
 assert.match(await evaluate('document.querySelector("#source").href'),/qg-2RG0C8Ck&t=3519s/);
 assert.equal(await evaluate('document.querySelector("article .jump").href'),await evaluate('document.querySelector("#source").href'));
 await evaluate('document.querySelector("#team").value="Churchill Brothers SC";document.querySelector("#team").dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("#side").value="against";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelector("article .goal.against").textContent'),"GOL EN CONTRA");
 assert.equal(await evaluate('getComputedStyle(document.querySelector("article .goal.against")).backgroundColor'),"rgb(255, 37, 37)");
 await evaluate('document.querySelector("article .goal.against").parentElement.querySelector(".one").click()');
 assert.equal(await evaluate('getComputedStyle(document.querySelector("#now .goal.against")).backgroundColor'),"rgb(255, 37, 37)");

},`window.loaded=[];window.jumps=[];window.YT={Player:class {
 constructor(host,options){window.frameSrc=host.src;window.loaded.push({videoId:new URL(host.src).pathname.split("/").pop()});host.removeAttribute("src");this.events=options.events;window.blockStart=()=>this.events.onAutoplayBlocked();window.finish=()=>this.events.onStateChange({target:this,data:0});queueMicrotask(()=>this.events.onReady({target:this}))}
 seekTo(t,allow){window.jumps.push([t,allow]);window.shotClock=t}
 mute(){window.mutedFirst=true}
 getPlayerState(){return -1}
 getCurrentTime(){window.lastTick=window.shotClock;return window.shotClock||0}
 pauseVideo(){this.events.onStateChange({target:this,data:2})}
 playVideo(){window.startedMuted=window.mutedFirst===true;this.events.onStateChange({target:this,data:1})}
 loadVideoById(args){window.loaded.push(args);this.events.onStateChange({target:this,data:1})}
 destroy(){}
}};window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
test("ABP local · archivo generado en el navegador, sin iframe ni envío",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=for&scope=last1",async({evaluate,wait,send})=>{
 await wait('document.querySelector("article input[type=file]")!==null');
 await evaluate(`(async()=>{
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  const stream=canvas.captureStream(12),recorder=new MediaRecorder(stream,{mimeType:"video/webm"});
  const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
  const completed=new Promise(resolve=>recorder.onstop=resolve);
  recorder.start();for(let i=0;i<10;i++){ctx.fillRect(i,0,1,1);await new Promise(r=>setTimeout(r,90))}
  recorder.stop();await completed;stream.getTracks().forEach(t=>t.stop());
  const dt=new DataTransfer();dt.items.add(new File(chunks,"prueba.webm",{type:"video/webm"}));
  const input=document.querySelector("article input[type=file]");input.files=dt.files;input.dispatchEvent(new Event("change"));
 })()`);
 await wait('document.querySelector(".remove")!==null');
 assert.equal(await evaluate('document.querySelectorAll("iframe, a[href*=youtube]").length'),0);
 await send("Runtime.evaluate",{expression:'document.querySelector("#play").click()',userGesture:true});

 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),1);
 assert.equal(await evaluate('document.querySelectorAll("article").length'),7);
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 await wait('document.querySelector("#status").textContent==="Fin de la selección."');
 await evaluate('document.querySelector(".remove").click()');
 assert.ok(await evaluate('document.querySelector("#mode").hidden'));
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),7);
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
test("ABP · identidad de los 13 clubes, goles destacados y espacio del reproductor",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&scope=last1",async({evaluate,wait,send})=>{
 await wait('document.querySelector("#clubMark img")?.naturalWidth>0');
 const clubs=await evaluate('[...document.querySelector("#team").options].map(o=>o.value).filter(Boolean)');
 assert.equal(clubs.length,13);
 assert.equal(await evaluate('getComputedStyle(document.querySelector(".goal")).backgroundColor'),"rgb(57, 255, 20)");
 const change=name=>evaluate('(()=>{const t=document.querySelector("#team");t.value='+JSON.stringify(name)+';t.dispatchEvent(new Event("change",{bubbles:true}))})()');
 for(const name of clubs){
  await change(name);
  if(["Sporting Club Delhi","Churchill Brothers SC"].includes(name)){
   assert.equal(await evaluate('document.querySelector("#clubMark img")?.alt||"Escudo de "+document.querySelector("#clubMark").textContent'),"Escudo de "+name);
  }else{
   await wait('document.querySelector("#clubMark img")?.naturalWidth>0');
   assert.equal(await evaluate('document.querySelector("#clubMark img").alt'),"Escudo de "+name);
  }
 }
 await change("FC Goa");
 await evaluate('document.querySelector("#screen").append(document.createElement("video"))');
 assert.equal(await evaluate('document.querySelector("#clubMark").offsetHeight'),0);
 await evaluate('document.querySelector("#screen").replaceChildren()');
 for(const width of [1024,390]){
  await send("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
  assert.ok(await evaluate('Array.from(document.querySelectorAll("article>.goal")).every(g=>g.offsetWidth>=g.parentElement.offsetWidth-4 && g.offsetHeight>=40)'));
  assert.ok(await evaluate('document.querySelector("#clubMark").offsetHeight>=120 && document.documentElement.scrollWidth<=innerWidth'));
 }
 await change("");
 assert.equal(await evaluate('document.querySelector("#clubMark").childElementCount'),0);
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
test("Córners · recuento independiente de remates, intervalos y localía",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=against&scope=last6",async({evaluate,wait})=>{
 await wait('document.querySelector("#cornerBook h2")!==null');
 const read=()=>evaluate('document.querySelector("#cornerBook").textContent');
 const set=(id,value)=>evaluate(`(()=>{const n=document.getElementById("${id}");n.value="${value}";n.dispatchEvent(new Event("change",{bubbles:true}))})()`);
 assert.match(await read(),/25 en contra.*6 de 6.*vídeo de córner · 4/);
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),4);
 await evaluate('document.querySelector("#timed").click()');
 assert.match(await read(),/25 en contra/);
 await set("scope","194679");
 assert.match(await read(),/4 en contra.*45\+2′, 61′, 71′, 90\+3′/);
 await set("team","Odisha FC");await set("scope","194679");
 assert.match(await read(),/2 en contra.*33′, 88′/);
 await set("team","FC Goa");await set("scope","all");await set("side","");
 assert.match(await read(),/41 a favor · 35 en contra.*9 de 9/);
 await set("scope","last1");assert.match(await read(),/9 a favor · 2 en contra/);
 await set("scope","last3");assert.match(await read(),/14 a favor · 11 en contra/);
 await set("scope","last5");assert.match(await read(),/22 a favor · 23 en contra/);
 await set("kind","Penalty");assert.ok(await evaluate('document.querySelector("#cornerBook").hidden'));
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
