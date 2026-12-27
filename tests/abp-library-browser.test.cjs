const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Videoteca · Goa · secuencia de córners, cambio de partido y filtros",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=for&scope=last6",async({evaluate,wait})=>{
 await wait('document.querySelector("article .pick")!==null');
 assert.ok(await evaluate('!document.querySelector("#mode").hidden'));
 assert.equal(await evaluate('document.querySelectorAll("iframe, script[src*=youtube]").length'),0);
 assert.ok(await evaluate('document.querySelectorAll("article .one").length>0'));
 assert.equal(await evaluate('document.querySelector("#recordingMatch").options.length'),7);
 await wait('document.querySelector("#play")?.disabled===false');
 assert.equal(await evaluate('document.querySelector("#queue").textContent'),"11:37");
 // Signal a genuine end at the actual time of each corner, including after seekTo.
 const {actions}=await import("../fa360/abp-library.js");
 const {matches}=require("../data/verified/isl-advanced-spatial-2026-12-16.json");
 const ends=Object.fromEntries(actions(matches,"496","FromCorner","for").filter(r=>r.times).map(r=>[r.key,r.times[1]]));
 // The 22 December fixture is later than the spatial archive's cutoff.
 const {cornerIntervals}=await import("../fa360/isl-intervals-dec22.js");
 for(const [id,,eventNo,team,,,end] of cornerIntervals){
  if(team==="496")ends[id+"-isl"+eventNo]=end;
 }
 await evaluate("window.cornerEnds="+JSON.stringify(ends)+";true");
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loaded.length===1");
 assert.equal(await evaluate("window.loaded[0].videoId"),"KDvN0-x_IeM");
 await wait('window.startedMuted===true');
 assert.equal(await evaluate('new URL(window.frameSrc).hostname'),"www.youtube-nocookie.com");
 assert.equal(await evaluate('new URL(window.frameSrc).searchParams.has("autoplay")'),false);
 await evaluate("window.blockStart()");
 assert.match(await evaluate('document.querySelector("#status").textContent'),/dentro del vídeo/);
 let jumps=0;
 for(const [video,starts] of [["KDvN0-x_IeM",[7671,8207]],["mqe2MK5Flw0",[1615,4978,7286,7309]],["sZXF1bHiSnY",[3773,4285]],["JTWVWk4gnXU",[7432]],["qg-2RG0C8Ck",[6594,6653,6880,7084,7581,7645,7987,8468]],["q31odCjdzVo",[2712,4273,4316,7433,8556]]]){
  if(jumps)await evaluate("window.finish()");
  assert.equal(await evaluate("window.loaded.at(-1).videoId"),video);
  for(const start of starts){
   await evaluate("window.finish()");
   await wait("window.jumps.length==="+(++jumps));
   assert.deepEqual(await evaluate("window.jumps.at(-1)"),[start,true]);
   await evaluate("window.shotClock="+(start+1));
   await wait('window.lastTick==='+ (start+1));
  }
 }
 assert.equal(await evaluate("window.loaded.length"),6);
 await evaluate("window.shotClock=8584");
 await wait('document.querySelector("#status").textContent==="Fin de la selección."');
 await evaluate("window.shotClock=0");
 await evaluate('document.querySelector("#side").value="against";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.ok(await evaluate('Array.from(document.querySelectorAll("article")).every(n=>n.innerText.includes("En contra"))'));
 assert.ok(await evaluate('document.querySelector("#source").hidden'));
 await evaluate('document.querySelector("#scope").value="last1";document.querySelector("#scope").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelectorAll("#fixtures li").length'),1);
 assert.match(await evaluate('document.querySelector("#notice").textContent'),/Mohun/);
 await evaluate('document.querySelector("#scope").value="194685";document.querySelector("#scope").dispatchEvent(new Event("change",{bubbles:true}))');
 await evaluate('document.querySelector("#side").value="for";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelectorAll("article .goal").length'),2);
 await evaluate('document.querySelector("article .one").click()');
 await wait('document.querySelector("#now .goal")?.textContent==="GOL A FAVOR"');
 assert.equal(await evaluate('getComputedStyle(document.querySelector("#now .goal")).backgroundColor'),"rgb(57, 255, 20)");
 await evaluate("window.shotClock=3541");
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 assert.equal(await evaluate('document.querySelectorAll("#screen iframe").length'),1);
 await evaluate('window.shotClock=0;document.querySelector("#play").click();document.querySelector("#direct").click()');
 const manual=await evaluate('document.querySelector("#screen iframe").src');
 assert.equal(new URL(manual).hostname,"www.youtube-nocookie.com");
 assert.match(manual,/qg-2RG0C8Ck.*start=3519&end=3541&playsinline=1/);
 assert.doesNotMatch(manual,/autoplay|enablejsapi/);
 assert.match(await evaluate('document.querySelector("#source").href'),/qg-2RG0C8Ck&t=3519s/);
 assert.equal(await evaluate('document.querySelector("article .jump").href'),await evaluate('document.querySelector("#source").href'));
 // The last match changes after a new round. Pin the derby before flipping sides.
 await evaluate('document.querySelector("#scope").value="194685";document.querySelector("#scope").dispatchEvent(new Event("change",{bubbles:true}))');
 await evaluate('document.querySelector("#team").value="Churchill Brothers SC";document.querySelector("#team").dispatchEvent(new Event("change",{bubbles:true}));document.querySelector("#side").value="against";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate('document.querySelector("#scope").value'),"194685");
 assert.equal(await evaluate('document.querySelectorAll("article .goal.against").length'),2);
 assert.equal(await evaluate('document.querySelector("article .goal.against").textContent'),"GOL EN CONTRA");
 assert.equal(await evaluate('getComputedStyle(document.querySelector("article .goal.against")).backgroundColor'),"rgb(255, 37, 37)");
 await evaluate('document.querySelector("article .goal.against").parentElement.querySelector(".one").click()');
 assert.equal(await evaluate('getComputedStyle(document.querySelector("#now .goal.against")).backgroundColor'),"rgb(255, 37, 37)");

},`window.loaded=[];window.jumps=[];window.YT={Player:class {
 constructor(host,options){window.frameSrc=host.src;window.shotClock=Number(new URL(host.src).searchParams.get("start"));window.loaded.push({videoId:new URL(host.src).pathname.split("/").pop()});host.removeAttribute("src");this.events=options.events;window.blockStart=()=>this.events.onAutoplayBlocked();window.finish=()=>{const id=document.querySelector("article.current").id;window.shotClock=window.cornerEnds[id];if(!Number.isFinite(window.shotClock))throw Error("Falta el segundo final de "+id);this.events.onStateChange({target:this,data:0})};queueMicrotask(()=>this.events.onReady({target:this}))}
 seekTo(t,allow){window.jumps.push([t,allow]);window.shotClock=t}
 mute(){window.mutedFirst=true}
 getPlayerState(){return -1}
 getCurrentTime(){window.lastTick=window.shotClock;return window.shotClock||0}
 pauseVideo(){this.events.onStateChange({target:this,data:2})}
 playVideo(){window.startedMuted=window.mutedFirst===true;this.events.onStateChange({target:this,data:1})}
 loadVideoById(args){window.shotClock=args.startSeconds;window.loaded.push(args);this.events.onStateChange({target:this,data:1})}
 destroy(){}
}};window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
test("ABP local · archivo generado en el navegador, sin iframe ni envío",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=for&scope=194685",async({evaluate,wait,send})=>{
 await wait('document.querySelector("article input[type=file]")!==null');
 await evaluate(`(async()=>{
  const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");
  const stream=canvas.captureStream(12),recorder=new MediaRecorder(stream,{mimeType:"video/webm"});
  const chunks=[];recorder.ondataavailable=e=>chunks.push(e.data);
  const completed=new Promise(resolve=>recorder.onstop=resolve);
  recorder.start();for(let i=0;i<10;i++){ctx.fillRect(i,0,1,1);await new Promise(r=>setTimeout(r,90))}
  recorder.stop();await completed;stream.getTracks().forEach(t=>t.stop());
  window.attachCut=name=>{
   const dt=new DataTransfer();dt.items.add(new File(chunks,name,{type:"video/webm"}));
   const input=document.querySelector("article input[type=file]");input.files=dt.files;input.dispatchEvent(new Event("change"));
  };
  window.attachCut("primero.webm");
 })()`);
 await wait('document.querySelector(".remove")!==null');
 assert.equal(await evaluate('document.querySelectorAll("iframe, a[href*=youtube]").length'),0);
 await send("Runtime.evaluate",{expression:'document.querySelector("#play").click()',userGesture:true});

 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),1);
 assert.equal(await evaluate('document.querySelectorAll("article").length'),9);
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 await wait('document.querySelector("#status").textContent==="Fin de la selección."');
 await evaluate('document.querySelector("#switchView").click()');
 assert.equal(await evaluate('document.querySelectorAll("iframe,article .one").length'),0);
 await evaluate('document.querySelector("#switchView").click()');
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),1);
 await evaluate('window.attachCut("segundo.webm")');
 await wait('document.querySelectorAll("article .one").length===2');
 await evaluate(`window.screens=new Set();window.sources=new Set();
  document.addEventListener("playing",({target})=>{
   if(target.matches("#screen video[playsinline]")){
    screens.add(target);sources.add(target.currentSrc);
   }
  },true);`);
 await send("Runtime.evaluate",{expression:'document.querySelector("#play").click()',userGesture:true});
 await wait('document.querySelector("#status").textContent==="Fin de la selección."');
 assert.deepEqual(await evaluate('[screens.size,sources.size,document.querySelector("#resume").hidden]'),[1,2,true]);
 await evaluate('document.querySelector(".remove").click()');
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),1);
 await evaluate('document.querySelector(".remove").click()');
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),0);
 await evaluate('document.querySelector("#online").click()');
 assert.ok(await evaluate('!document.querySelector("#mode").hidden'));
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),9);
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));
test("ABP · identidad de los 13 clubes, goles destacados y espacio del reproductor",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&scope=194685",async({evaluate,wait,send})=>{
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
 assert.match(await read(),/31 en contra.*6 de 6.*vídeo de córner · 31/);
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),31);
 const review=()=>evaluate('document.querySelector("#cornerArchive").textContent');
 assert.doesNotMatch(await read(),/pendiente de vídeo|Cobertura parcial/);
 assert.match(await review(),/Anotaciones excluidas.*sin ejecución verificada/);
 assert.match(await review(),/90\+3′.*Inglés.*Hindi/);
 await evaluate('document.querySelector("#cornerArchive summary").click()');
 for(const [i,video,start] of [[0,"JTWVWk4gnXU",7692],[1,"Fp03xDLay20",7732],[2,"JTWVWk4gnXU",7724],[3,"s2FUHxyppeo",7736]]){
  await evaluate('document.querySelectorAll("#cornerArchive details summary")['+i+'].click()');
  await wait('document.querySelectorAll("#cornerArchive iframe").length===1 && document.querySelector("#cornerArchive iframe").src.includes("'+video+'")');
  const url=new URL(await evaluate('document.querySelector("#cornerArchive iframe").src'));
  assert.equal(url.hostname,"www.youtube-nocookie.com");
  assert.equal(url.searchParams.get("start"),String(start));
  assert.equal(url.searchParams.get("end"),String(start+30));
  assert.equal(await evaluate('document.querySelector("#cornerArchive details[open] a").href'),"https://www.youtube.com/watch?v="+video+"&t="+start+"s");
 }
 await evaluate('document.querySelector("#clean").click()');
 await wait('document.querySelector("#safeRoom iframe")?.contentDocument?.getElementById("omitted")?.textContent?.includes("31 de YouTube")');
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),1);
 assert.equal(await evaluate('document.querySelector("#safeRoom iframe").contentDocument.querySelector("#start").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#safeRoom iframe").contentDocument.querySelector("#team").value'),"FC Goa");
 assert.equal(await evaluate('document.querySelector("#safeRoom iframe").contentDocument.querySelector("#browse").offsetHeight>0'),true);
 await evaluate('document.querySelector("#safeRoom iframe").contentDocument.querySelector("#exit").click()');
 await wait('!document.querySelector("#safeRoom iframe")');
 await evaluate('document.querySelector("#cornerArchive summary").click()');
 await wait('!document.querySelector("#cornerArchive iframe")');
 await evaluate('document.querySelector("#timed").click()');
 assert.match(await read(),/31 en contra/);
 await set("scope","194679");
 assert.match(await read(),/3 en contra.*45\+2′, 61′, 71′.*Acta ISL · 4 · 45\+2′, 61′, 71′, 90\+3′/);
 await set("team","Odisha FC");await set("scope","194679");
 assert.match(await read(),/2 en contra.*33′, 88′/);
 await set("scope","194658");
 assert.match(await read(),/12 en contra.*vídeo de córner · 12.*minutos del proveedor en revisión/);
 assert.equal(await evaluate('document.querySelector("#cornerArchive").hidden'),true);
 await set("side","for");
 assert.match(await read(),/7 a favor.*vídeo de córner · 7/);
 assert.equal(await evaluate('document.querySelector("#cornerArchive").hidden'),true);
 await set("side","against");
 await set("scope","194673");assert.match(await read(),/8 en contra.*vídeo de córner · 8/);
 await set("scope","194641");await set("side","for");
 assert.match(await read(),/5 a favor.*vídeo de córner · 5/);
 assert.equal(await evaluate('document.querySelector("article .goal").textContent'),"GOL A FAVOR");
 await set("team","FC Goa");await set("scope","all");await set("side","");
 assert.match(await read(),/47 a favor · 43 en contra.*10 de 10.*vídeo de córner · 90/);
 await set("side","against");assert.match(await read(),/43 en contra.*vídeo de córner · 43/);
 await set("side","for");await set("scope","194635");
 assert.match(await read(),/7 a favor.*vídeo de córner · 7.*Dos saques distintos.*59′, 59′/);
 await set("side","");
 await set("scope","last1");assert.match(await read(),/6 a favor · 9 en contra/);
 await set("scope","last3");assert.match(await read(),/17 a favor · 14 en contra/);
 await set("scope","last5");assert.match(await read(),/25 a favor · 24 en contra/);
 await set("team","Kerala Blasters FC");await set("scope","194649");
 assert.match(await read(),/4 a favor · 6 en contra.*1 aviso sin sumar.*4–6.*5–6.*45′.*Revisar el 45′/);
 assert.match(await read(),/vídeo de córner · 10.*4 para 4 córners.*6 para 6 córners/);
 await set("scope","194653");
 assert.match(await read(),/4 a favor · 9 en contra.*Duplicado.*9 para 9 córners/);
 assert.doesNotMatch(await read(),/pendiente de vídeo|Cobertura parcial/);
 await set("scope","194686");
 assert.match(await read(),/5 a favor · 3 en contra.*90\+6′, 90\+7′/);
 assert.match(await read(),/vídeo de córner · 8.*5 para 5 córners.*3 para 3 córners/);
 await set("team","Mumbai City FC");await set("scope","194684");
 assert.match(await read(),/3 a favor · 4 en contra.*vídeo de córner · 7.*dos saques de Puipuia.*3 para 3 córners/);
 assert.doesNotMatch(await read(),/Revisar vídeo|Cobertura parcial/);
 assert.equal(await evaluate('document.getElementById("194684-s_2mQQLd")!==null'),true);
 assert.match(await evaluate('document.getElementById("194684-cue5850").querySelector("a.jump").href'),/BFg89hcudy4&t=5850s/);
 await set("side","against");assert.doesNotMatch(await read(),/dos saques de Puipuia/);
 await set("side","");
 await set("team","Punjab FC");await set("scope","194686");
 assert.match(await read(),/3 a favor · 5 en contra/);
 await set("team","Bengaluru FC");await set("scope","194642");
 assert.match(await read(),/3 a favor · 7 en contra.*reconstruida.*9′, 10′, 88′.*38′, 40′, 41′, 69′, 76′, 83′, 90′/);
 await set("team","Inter Kashi");await set("scope","194676");
 assert.match(await read(),/0 a favor · 5 en contra.*Ninguno/);
 await set("kind","Penalty");assert.ok(await evaluate('document.querySelector("#cornerBook").hidden'));
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));

test("ISL · control de fuentes, saques y cobertura en los 13 clubes al 16 de diciembre",()=>{
 const fs=require("node:fs"),path=require("node:path");
 const src=fs.readFileSync(path.join(__dirname,"../fa360/abp-view.js"),"utf8");
 const ledger=JSON.parse(src.split("const cornerBook=")[1].split(";")[0]);
 const fixtures=JSON.parse(fs.readFileSync(path.join(__dirname,"../data/verified/isl-advanced-spatial-2026-12-16.json"))).matches;
 for(const m of fixtures){
  const c=ledger[m.id];assert.deepEqual([c.date,c.home,c.away,c.score],[m.date,m.home.id,m.away.id,m.score]);
 }
 const all=Object.values(ledger).filter(c=>c.date<="2026-12-16");
 assert.equal(new Set(all.map(c=>[c.date,c.home,c.away].join())).size,55);
 assert.equal(all.length,55);
 assert.equal(new Set(all.flatMap(c=>[c.home,c.away])).size,13);
 assert.equal(all.filter(c=>c.dispute).length,1);
 let total=0;
 for(const c of all){
  assert.notEqual(new URL(c.url).hostname,new URL(c.second).hostname);
  if(c.dispute){assert.ok(c.official&&c.review);assert.equal(c.pending,"45")}
  assert.ok(!c.totals);
  for(const time of [...c.h,...c.a])assert.match(time,/^\d+(?:\+\d+)?$/);
  total+=c.h.length+c.a.length;
 }
 assert.equal(total,517);
});
test("Videoteca · la entrada de liga abre cortes, filtra por tipo y separa el vídeo completo",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html",async({evaluate,wait})=>{
 await wait('document.querySelector("#clipKinds button")!==null');
 assert.equal(await evaluate('document.querySelector("#timed").checked'),true);
 assert.ok(await evaluate('document.querySelectorAll("#fixtures li").length>=57'));
 assert.ok(await evaluate('document.querySelector("#fixtures").textContent.includes("2026-12-17")'));
 assert.equal(await evaluate('document.querySelectorAll("article:not(:has(.one))").length'),0);
 assert.ok(await evaluate('document.querySelectorAll("article .one").length>=197'));
 assert.equal(await evaluate('new Set([...document.querySelectorAll("article")].map(a=>a.id)).size===document.querySelectorAll("article").length'),true);
 assert.equal(await evaluate('new URL(document.querySelector("#seasonVideos").href).searchParams.get("view")'),"full");
 await evaluate('[...document.querySelectorAll("#clipKinds button")].find(b=>b.textContent.startsWith("Saques de banda")).click()');
 assert.equal(await evaluate('document.querySelector("#kind").value'),"ThrowInSetPiece");
 assert.ok(await evaluate('document.querySelectorAll("article .one").length>=2'));
 assert.ok(await evaluate('[...document.querySelectorAll("article .tag")].every(x=>x.innerText.includes("Saque de banda"))'));
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));

test("Videoteca · goles de Goa y filtros por sentido",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=FC+Goa",async({evaluate,wait})=>{
 await wait('document.querySelector("article .one")!==null');
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),33);
 for(const [side,n] of [["for",19],["against",14]]){
  await evaluate('document.getElementById("side").value="'+side+'";document.getElementById("side").dispatchEvent(new Event("change",{bubbles:true}));true');
  assert.equal(await evaluate('document.querySelectorAll("article .one").length'),n);
  assert.equal(await evaluate('document.querySelectorAll("article .goal.against").length'),side==="for"?0:n);
 }
 assert.equal(await evaluate('document.querySelectorAll("iframe, script[src*=youtube]").length'),0);
}));

test("Videoteca · retomar respeta los filtros y el origen del vídeo",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=FC+Goa",async({evaluate,wait})=>{
 await wait('document.querySelectorAll("article .one").length===33');
 const click=selector=>evaluate('document.querySelector('+JSON.stringify(selector)+').click()');
 await click("#play");
 await click("#next");
 assert.equal(await evaluate('document.querySelector("#resume").textContent'),"▶ Retomar · 2 / 33");
 await click("#localOnly");
 assert.ok(await evaluate('document.querySelector("#resume").hidden'));
 await click("#online");
 await evaluate('document.querySelector("#side").value="for";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}));true');
 assert.ok(await evaluate('document.querySelector("#resume").hidden'));
 await evaluate('document.querySelector("#side").value="";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}));true');
 await click("#resume");
 assert.equal(await evaluate('document.querySelector("#now .goal").textContent'),"GOL A FAVOR");
 assert.match(await evaluate('document.querySelector("#now").textContent'),/^GOL A FAVOR 2 \/ 33 · FC Goa – Chennaiyin FC · 75′ · Chiki$/);
 assert.equal(await evaluate('document.querySelector("article.current .one")!==null'),true);
}, "window.YT={Player:class {destroy(){}}}"));

test("Videoteca · East Bengal mantiene los totales por sentido y el enlace identifica una sola jugada",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=East+Bengal+FC&scope=last3&side=against",async({evaluate,wait})=>{
 await wait('document.querySelectorAll("#clipKinds button").length===3');
 const counts=()=>evaluate('[...document.querySelectorAll("#clipKinds button")].map(b=>b.textContent)');
 const expected=["Todos · 9","Marcados · 5","Encajados · 4"];
 assert.deepEqual(await counts(),expected);
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),4);
 await evaluate('document.querySelectorAll("#clipKinds button")[1].click()');
 assert.deepEqual(await counts(),expected);
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),5);
 const id="194684-goal-s_2YLkPA";
 const url=new URL(await evaluate('document.getElementById("'+id+'").querySelector(".actionLink").href'));
 assert.deepEqual(Object.fromEntries(url.searchParams),{team:"East Bengal FC",scope:"194684",view:"goals",side:"for",event:id});
 await evaluate('setTimeout(()=>location.assign('+JSON.stringify(url.href)+'),0);true');
 await wait('document.querySelector("article.current .one")===document.activeElement && document.activeElement?.classList.contains("one")');
 assert.equal(await evaluate('document.querySelector("article.current").id'),id);
 assert.equal(await evaluate('document.querySelectorAll("article").length'),2);
 assert.equal(await evaluate('document.querySelectorAll("iframe,script[src*=youtube]").length'),0);
 await evaluate('document.querySelector("#localOnly").click()');
 assert.deepEqual(await counts(),["Todos · 0","Marcados · 0","Encajados · 0"]);
 assert.equal(await evaluate('document.querySelectorAll(".actionLink, .jump").length'),0);
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));

test("Goles tras córner · móvil, propia puerta, enlaces y selección de Goa",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?kind=CornerGoal",async({send,wait,evaluate})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:2,mobile:true});
 await wait('document.querySelector("article .one")!==null');
 const set=(id,value)=>evaluate(`(()=>{const n=document.getElementById("${id}");n.value="${value}";n.dispatchEvent(new Event("change",{bubbles:true}))})()`);
 const count=()=>evaluate('document.querySelectorAll("article .one").length');
 assert.equal(await count(),18);
 assert.match(await evaluate('document.querySelector("#clipKinds [aria-pressed=true]").textContent'),/Goles tras córner · 18/);
 assert.ok(await evaluate('document.querySelector("#cornerArchive").hidden && document.querySelector("#cornerBook").hidden'));
 assert.equal(await evaluate('document.querySelectorAll("article .goal").length'),18);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 const url=new URL(await evaluate('document.getElementById("194641-s_3XN6Ye").querySelector(".actionLink").href'));
 assert.deepEqual(Object.fromEntries(url.searchParams),{team:"Odisha FC",scope:"194641",kind:"CornerGoal",side:"for",event:"194641-s_3XN6Ye"});
 await set("team","FC Goa");
 assert.equal(await count(),3);
 await set("side","against");
 assert.equal(await count(),1);
 assert.match(await evaluate('document.querySelector("article").textContent'),/GOL EN CONTRA.*Freddy/);
 await set("side","for");
 assert.equal(await count(),2);
 await evaluate('document.querySelector("#switchView").click()');
 await evaluate('document.querySelector("#switchView").click()');
 assert.equal(await count(),2);
 assert.equal(await evaluate('document.querySelector("#kind").value'),"CornerGoal");
 await evaluate('document.querySelector("#localOnly").click()');
 assert.equal(await count(),0);
 assert.equal(await evaluate('document.querySelectorAll("iframe, script[src*=youtube], .jump, .actionLink").length'),0);
},`window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));

const offlineISL=`window.fetch=new Proxy(window.fetch,{apply(target,self,args){
 return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)
}});
Object.defineProperty(navigator,"clipboard",{value:{writeText:async url=>{window.copied=url}}});`;
test("Móvil · repetición de Mumbai, 0–0 sin goles y copia con inicio sin salir de la página",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=Mumbai+City+FC&scope=last1",async({send,wait,evaluate})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:2,mobile:true});
 const set=(id,value)=>evaluate(`(()=>{const n=document.getElementById("${id}");n.value="${value}";n.dispatchEvent(new Event("change",{bubbles:true}))})()`);
 await wait('document.querySelector("article .browserCopy button")!=null');
 assert.match(await evaluate('document.querySelector("article").innerText'),/38′ · Noufal/);
 assert.match(await evaluate('document.querySelector("#summary").innerText'),/1 corte de 1 gol/);
 assert.ok(await evaluate('!document.querySelector("#play").disabled'));
 await evaluate('document.querySelector("article details").open=true;document.querySelector("article .browserCopy button").click()');
 assert.equal(await evaluate('window.copied'),"https://www.youtube.com/watch?v=SxeRmJxI30c&t=4140s");
 assert.equal(await evaluate('document.querySelector("iframe")'),null);
 await evaluate('document.querySelector("#localOnly").click()');
 assert.ok(await evaluate('document.querySelector("#uncovered").hidden && !document.querySelector(".browserCopy")'));
 await evaluate('document.querySelector("#online").click()');
 await set("team","Odisha FC");
 assert.match(await evaluate('document.querySelector("#uncovered").innerText'),/Partido sin goles/);
 await set("team","FC Goa");
 await evaluate('document.querySelector("article details").open=true;document.querySelector("article .browserCopy button").click()');
 assert.equal(await evaluate('window.copied'),await evaluate('document.querySelector("article .jump").href'));
 assert.match(await evaluate('window.copied'),/&t=\d+s$/);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 await set("team","");await set("scope","all");
 assert.match(await evaluate('document.querySelector("#summary").textContent'),/172 cortes de 172 goles registrados/);
 await evaluate('document.querySelector("#switchView").click()');
 assert.match(await evaluate('document.querySelector("#summary").textContent'),/62 de 62 partidos/);
 assert.match(await evaluate('document.querySelector("#cornerBook").textContent'),/594 de 594.*0 pendientes.*596 anotaciones de origen · 2/);
},offlineISL));

test("Partidos completos · fecha fija, restablecer filtros y copia manual si se deniega el portapapeles",{skip:!chrome,timeout:60000},async()=>withPage("partidos-isl.html?view=full&scope=IND_1_super-league_3a9fc810405b0ac899ef",async({send,wait,evaluate})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:375,height:812,deviceScaleFactor:2,mobile:true});
 await wait('document.querySelector("#list .browserCopy button")!=null');
 assert.equal(await evaluate('document.querySelector("#day").value'),"2026-12-21");
 assert.equal(await evaluate('document.querySelectorAll("#list article").length'),1);
 assert.match(await evaluate('document.querySelector("#list").textContent'),/Mumbai City FC.*Inter Kashi.*Ver partido/);
 await evaluate('document.querySelector("#list .browserCopy button").click()');
 await wait('document.querySelector("#list input[readonly]")!=null');
 assert.equal(await evaluate('document.querySelector("#list input").value'),"https://www.youtube.com/watch?v=SxeRmJxI30c");
 assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth'));
 await evaluate('document.querySelector("#clear").click()');
 assert.equal(await evaluate('document.querySelectorAll("#list article").length'),60);
 assert.match(await evaluate('document.querySelector("#count").textContent'),/60 de 60.*60 repeticiones/);
},`const RealDate=Date;window.Date=class extends RealDate{constructor(...args){super(...(args.length?args:["2026-12-21T16:00:00Z"]))}};
 Object.defineProperty(navigator,"clipboard",{value:{writeText:async()=>{throw Error("denied")}}});`));
test("Sala · filtros, privacidad por defecto y aislamiento de la fuente local",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&view=goals",async({evaluate,wait,send})=>{
 await wait('document.querySelector("#sourceBreakdown")?.textContent.includes("33 de YouTube")');
 await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true});
 const click=id=>evaluate('document.getElementById("'+id+'").click()');
 await click("setup");await evaluate('document.querySelector("#setup").open=true');
 await evaluate('document.querySelector("#byRecording button").click()');
 assert.ok(await evaluate('document.querySelector("#libraryFiles").open&&!!document.querySelector("#recordingMatch").value'));
 await click("useAccount");
 await click("play");
 await wait('document.querySelector("#screen iframe")?.src.startsWith("https://www.youtube.com/embed/")');
 await evaluate('window.firstFrame=document.querySelector("#screen iframe");true');
 await click("room");
 assert.ok(await evaluate('document.body.classList.contains("room")&&document.documentElement.scrollWidth<=innerWidth'));
 await click("room");
 assert.ok(await evaluate('window.firstFrame===document.querySelector("#screen iframe")'));
 await click("localOnly");
 assert.ok(await evaluate('!document.querySelector("iframe,a[href*=youtube]")&&document.querySelector("#room").disabled&&!document.querySelector("#useAccount").checked'));
 await click("online");await click("play");
 await wait('document.querySelector("#screen iframe")?.src.startsWith("https://www.youtube-nocookie.com/embed/")');
},offlineISL+';window.YT={Player:class {destroy(){}}}'));

test("Sala ISL · los cuatro accesos mantienen el modo local incluso sin almacenamiento",{skip:!chrome,timeout:60000},async()=>withPage("sala-isl.html?team=FC+Goa",async({wait,evaluate})=>{
 await wait('document.querySelector("#goals")?.href.includes("team=")');
 const links=await evaluate('[...document.querySelectorAll("#browse a")].map(a=>a.href)');
 assert.equal(links.length,4);
 for(const url of links){
  const params=new URL(url).searchParams;
  assert.equal(params.get("source"),"local");
  assert.equal(params.get("team"),"FC Goa");
 }
 await evaluate('setTimeout(()=>location.assign(document.querySelector("#corners").href),0);true');
 await wait('document.querySelector("#localOnly")?.getAttribute("aria-pressed")==="true"');
 assert.ok(await evaluate('document.querySelector("#play").disabled&&!document.querySelector("a[href*=youtube],iframe,script[src*=youtube]")'));
 assert.equal(await evaluate('new URL(document.querySelector("#seasonVideos").href).searchParams.get("source")'),"local");
},'Storage.prototype.getItem=Storage.prototype.setItem=()=>{throw Error("disabled")}'));
test("Videoteca · la protección local pasa a partidos completos y la activación de YouTube es explícita",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&view=goals",async({wait,evaluate})=>{
 await wait('document.querySelector("article .one")');
 await evaluate('document.querySelector("#localOnly").click();sessionStorage.clear();setTimeout(()=>location.assign("partidos-isl.html?view=full&scope=194679"),0);true');
 await wait('document.querySelector("#list article button")');
 assert.equal(await evaluate('document.querySelector("#localOnly").getAttribute("aria-pressed")'),"true");
 assert.ok(await evaluate('!document.querySelector("a[href*=youtube],iframe,.browserCopy")&&document.querySelector("#back").href.includes("source=local")'));
 await evaluate('document.querySelector("#online").click()');
 assert.ok(await evaluate('document.querySelector("#list .browserCopy")!==null'));
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"1"}))');
 assert.ok(await evaluate('!document.querySelector("a[href*=youtube],iframe,.browserCopy")'));
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"0"}))');
 assert.equal(await evaluate('document.querySelector("#localOnly").getAttribute("aria-pressed")'),"true");
},offlineISL));

test("ISL · fragmento local continuo, conserva el partido pendiente y separa goles y ABP",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?source=local&team=FC+Goa&view=goals&scope=IND_1_super-league_105bcfa4a8697e84fa18",async({evaluate,wait,send})=>{
 await wait('!!document.querySelector("#recordingMatch")?.value');
 // Synthetic 900 s WebM. ffmpeg -f lavfi -i color=c=navy:s=32x32:r=1/75:d=900 -c:v libvpx -g 1 -an sample.webm
 const sample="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";
 await evaluate(`(()=>{
  document.querySelector("#partialRecording").click();
  document.querySelector("#offset").value="-1600";
  const dt=new DataTransfer();
  dt.items.add(new File([Uint8Array.from(atob("${sample}"),c=>c.charCodeAt(0))],"sample.webm",{type:"video/webm"}));
  const input=document.querySelector("#recording");
  input.files=dt.files;input.dispatchEvent(new Event("change"));
 })()`);
 await wait('document.querySelector("#loadNotice").textContent.includes("sample.webm")');
 assert.equal(await evaluate('document.querySelector("#requestList").disabled'),false);
 for(const start of [475,175]){
  if(start===175)await evaluate('document.querySelector("#switchView").click()');
  assert.equal(await evaluate('document.querySelectorAll("article .one").length'),1);
  await send("Runtime.evaluate",{expression:'document.querySelector("article .one").click()',userGesture:true});
  await wait(`[...document.querySelectorAll("#screen video")].some(v=>v.currentSrc.startsWith("blob:")&&v.currentTime>=${start}&&v.currentTime<${start+30}&&!v.paused)`);
  assert.equal(await evaluate('document.querySelectorAll("iframe, a[href*=youtube]").length'),0);
 }
 await evaluate('document.querySelector("#unlink").click()');
 assert.equal(await evaluate('document.querySelectorAll("article .one").length'),0);
 assert.equal(await evaluate('document.querySelector("#partialRecording").checked'),false);
},offlineISL));
test("Videoteca · siguiente y anterior conservan el reproductor del partido y el límite del corte",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=FC+Goa&scope=IND_1_super-league_105bcfa4a8697e84fa18",async({evaluate,wait})=>{
 await wait('document.querySelectorAll("article .one").length===3');
 await evaluate('document.querySelector("#play").click()');
 await wait("window.ready===true");
 await evaluate('document.querySelector("#next").click()');
 await wait('window.jumps.length===1');
 assert.equal(await evaluate('window.jumps[0]'),4636);
 await wait('window.reads>=3');
 await evaluate('document.querySelector("#prev").click()');
 await wait('window.jumps.length===2');
 assert.equal(await evaluate('window.jumps[1]'),2075);
 assert.equal(await evaluate('window.instances'),1);
 await wait('window.reads>=3');
 await evaluate('window.clock=2105');
 await wait('document.getElementById("status").textContent==="Fin de la acción."');
 assert.equal(await evaluate('document.querySelectorAll("#screen iframe").length'),1);
 await evaluate('document.querySelector("#next").click()');
 await wait('window.jumps.length===3&&window.reads>=3');
 assert.equal(await evaluate('window.jumps.at(-1)'),4636);
 await evaluate('window.clock=4667');
 await wait('document.getElementById("status").textContent==="Fin de la acción."');
 await evaluate('document.querySelectorAll("article .one")[1].click()');
 await wait('window.jumps.length===4');
 assert.equal(await evaluate('window.jumps.at(-1)'),4636);
 assert.equal(await evaluate('window.instances'),1);
 await evaluate('document.querySelector("#localOnly").click()');
 assert.equal(await evaluate('document.querySelectorAll("#screen iframe").length'),0);
},offlineISL+`
window.jumps=[];window.instances=0;window.clock=2075;window.reads=0;
window.YT={Player:class {
 constructor(frame,opts){window.instances++;frame.removeAttribute("src");queueMicrotask(()=>{opts.events.onReady({target:this});window.ready=true})}
 getPlayerState(){return 1}
 getCurrentTime(){window.reads++;return window.clock}
 seekTo(t){window.reads=0;window.jumps.push(t);window.clock=t}
 playVideo(){} pauseVideo(){} destroy(){}
}}`));

test("Videoteca · retomar tras una espera conserva la emisión y no salta la jugada",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?view=goals&team=FC+Goa&scope=IND_1_super-league_105bcfa4a8697e84fa18",async({evaluate,wait})=>{
 await wait('document.querySelectorAll("article .one").length===3');
 await evaluate('document.querySelector("#play").click()');
 await wait('window.ready===true');
 await evaluate('document.querySelector("#next").click();window.shift=5000');
 await wait('!document.querySelector("#retryClip").hidden');
 await evaluate('window.signal(0);window.signal(3)');
 await wait('!document.querySelector("#retryClip").hidden');
 assert.equal(await evaluate('window.reloads'),0);
 assert.deepEqual(await evaluate('window.jumps'),[4636]);
 await evaluate('document.querySelector("#retryClip").click()');
 await wait('window.reads>=3');
 assert.deepEqual(await evaluate('window.jumps'),[4636,4636]);
 assert.equal(await evaluate('window.instances'),1);
 assert.equal(await evaluate('document.querySelector("#retryClip").hidden'),true);
 await evaluate('window.clock=4667');
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 assert.equal(await evaluate('window.reloads'),0);
},offlineISL+`
window.jumps=[];window.instances=window.reloads=window.shift=0;window.clock=2075;
const realNow=Date.now;Date.now=()=>realNow()+window.shift;
const later=window.setTimeout.bind(window);window.setTimeout=(f,d,...args)=>later(f,d===9000?180:d,...args);
window.YT={Player:class {
 constructor(frame,opts){window.instances++;frame.removeAttribute("src");window.signal=data=>opts.events.onStateChange({target:this,data});queueMicrotask(()=>{opts.events.onReady({target:this});window.ready=true})}
 getPlayerState(){return 1}
 getCurrentTime(){window.reads++;return window.clock}
 seekTo(t){window.reads=0;window.jumps.push(t);if(window.jumps.length>1)window.clock=t}
 loadVideoById(){window.reloads++}
 playVideo(){} pauseVideo(){} destroy(){}
}}`));

const goaDelhi='videoteca-abp.html?team=FC+Goa&scope=194651';
const filterPlayer=offlineISL+`
window.loads=0;window.jumps=[];window.destroyed=0;window.clock=3312;window.mode=1;
window.YT={Player:class {
 constructor(frame,opts){
  window.loads++;frame.removeAttribute("src");
  window.signal=data=>{window.mode=data;opts.events.onStateChange({target:this,data})};
  queueMicrotask(()=>{opts.events.onReady({target:this});window.ready=true});
 }
 getPlayerState(){return window.mode}
 getCurrentTime(){return window.clock}
 getVideoData(){return {video_id:"Ay1gYmJoFMk"}}
 pauseVideo(){window.signal(2)}
 seekTo(t){window.jumps.push(t);window.clock=t}
 playVideo(){window.signal(1)}
 destroy(){window.destroyed++}
}}`;
test("Goa–Delhi · córner, gol y cambio de fase con un solo reproductor",{skip:!chrome,timeout:60000},()=>withPage(goaDelhi,async({evaluate,wait,send})=>{
 await send("Network.enable");
 await send("Network.setBlockedURLs",{urls:["*youtube.com*","*youtube-nocookie.com*"]});
 await wait('document.querySelector("#play")?.disabled===false&&!!document.querySelector("article .one")');
 const click=id=>evaluate('document.getElementById("'+id+'").click()');
 await click("play");await wait("window.ready===true");
 await click("online");
 assert.ok(await evaluate('window.mode===1&&window.destroyed===0'));
 await click("switchView");
 assert.ok(await evaluate('window.mode===2&&document.querySelector("#screen").hidden'));
 assert.ok(await evaluate('!document.querySelector("#source[href],#copySource button")&&document.querySelector("#next").disabled'));
 await evaluate("window.signal(1);window.signal(0)");
 assert.deepEqual(await evaluate("window.jumps"),[]);
 await click("play");
 await wait('document.querySelector("#status").textContent.includes("Gol")');
 assert.deepEqual(await evaluate("window.jumps"),[6116]);
 await evaluate('document.querySelector("#side").value="for";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.equal(await evaluate("window.mode"),2);
 await click("play");
 await wait('document.querySelector("#status").textContent.includes("Gol")');
 assert.deepEqual(await evaluate("window.jumps"),[6116,8728]);
 assert.equal(await evaluate("window.loads"),1);
 await click("localOnly");
 assert.ok(await evaluate('window.destroyed===1&&!document.querySelector("#screen iframe")&&document.querySelector("#transitionLink").href.includes("source=local")'));
},filterPlayer));
test("Goa–Delhi · descartar la emisión si el nuevo filtro excluye ese partido",{skip:!chrome,timeout:60000},()=>withPage(goaDelhi,async({evaluate,wait,send})=>{
 await send("Network.enable");
 await send("Network.setBlockedURLs",{urls:["*youtube.com*","*youtube-nocookie.com*"]});
 await wait('!!document.querySelector("article .one")');
 await evaluate('document.querySelector("#play").click()');
 await wait("window.ready===true");
 await evaluate('document.querySelector("#scope").value="194685";document.querySelector("#scope").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.ok(await evaluate('window.destroyed===1&&!document.querySelector("#screen iframe")'));
 assert.deepEqual(await evaluate("window.jumps"),[]);
},filterPlayer));
