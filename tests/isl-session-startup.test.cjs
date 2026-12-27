const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const route="sesion-isl.html?event=194651-34&group=goa";
const init=`
window.loads=0;window.jumps=[];window.clock=0;window.mode=-1;
window.YT={Player:class {
 constructor(f,o){
  window.loads++;window.src=f.src;f.removeAttribute("src");
  window.ready=()=>o.events.onReady({target:this});
  window.signal=data=>{window.mode=data;o.events.onStateChange({target:this,data})};
 }
 getCurrentTime(){return window.clock}
 getPlayerState(){return window.mode}
 getVideoData(){return {video_id:"Ay1gYmJoFMk"}}
 seekTo(t){window.jumps.push(t);window.clock=t}
 mute(){} playVideo(){} pauseVideo(){window.mode=2} destroy(){}
}}`;
function scenario(name,run){
 test("Vídeo ISL · "+name,{skip:!chrome,timeout:60000},()=>withPage(route,async ctx=>{
  await ctx.send("Network.enable");
  await ctx.send("Network.setBlockedURLs",{urls:["*youtube.com*","*youtube-nocookie.com*"]});
  await ctx.wait('document.querySelector("#one")?.disabled===false');
  await run(ctx);
 },init));
}
scenario("doble toque y cambio durante la carga conservan la emisión y la última jugada",async({evaluate,wait})=>{
 await evaluate('document.querySelector("#one").click();document.querySelector("#one").click();document.querySelector("#next").click()');
 await wait("window.loads>0");
 assert.equal(await evaluate("window.loads"),1);
 assert.match(await evaluate("location.search"),/event=194651-38/);
 await evaluate("window.ready();window.signal(3);window.signal(1);window.signal(0)");
 assert.deepEqual(await evaluate("window.jumps"),[]);
 await evaluate("window.clock=3901;window.signal(1)");
 await wait("window.jumps.length===1");
 assert.deepEqual(await evaluate("window.jumps"),[3974]);
 await wait('document.querySelector("#status").textContent.includes("Revisión")');
 await evaluate("window.clock=4003");
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 assert.equal(await evaluate("window.loads"),1);
});
scenario("un final provisional con reloj cero no consume el primer corte",async({evaluate,wait})=>{
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loads===1");
 await evaluate("window.ready();window.signal(1);window.signal(0)");
 assert.deepEqual(await evaluate("window.jumps"),[]);
 assert.match(await evaluate("location.search"),/event=194651-34/);
 assert.ok(await evaluate('!document.querySelector("#retryClip").hidden'));
 await evaluate("window.clock=3901;window.signal(1);window.clock=3928");
 await wait("window.jumps.length===1");
 assert.deepEqual(await evaluate("window.jumps"),[3974]);
 await evaluate('window.signal(3);document.querySelector("#one").click()');
 assert.equal(await evaluate("window.loads"),1);
});
scenario("la sesión de cuenta es voluntaria y el modo local la cancela",async({evaluate,wait})=>{
 const click=id=>evaluate('document.getElementById("'+id+'").click()');
 await click("one");await wait("window.loads===1");
 assert.equal(await evaluate('new URL(window.src).hostname'),"www.youtube-nocookie.com");
 await click("sessionAccount");
 assert.equal(await evaluate('document.querySelectorAll("iframe").length'),0);
 assert.equal(await evaluate("window.loads"),1);
 await click("one");await wait("window.loads===2");
 assert.equal(await evaluate('new URL(window.src).hostname'),"www.youtube.com");
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"1"}))');
 assert.ok(await evaluate('!document.querySelector("iframe")&&document.querySelector("#one").disabled&&!document.querySelector("#sessionAccount").checked&&document.querySelector("#sessionAccount").disabled'));
});

scenario("fin en el primer segundo o a los cuatro segundos conserva la jugada hasta su final real",async({evaluate,wait})=>{
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loads===1");
 await evaluate("window.ready()");
 for(const t of [3900,3904,3920]){
  await evaluate("window.clock=3900;window.signal(1);window.clock="+t+";window.signal(0)");
  assert.deepEqual(await evaluate("window.jumps"),[]);
  assert.match(await evaluate("location.search"),/event=194651-34/);
  assert.ok(await evaluate('!document.querySelector("#retryClip").hidden'));
 }
 await evaluate("window.clock=3901;window.signal(1);window.clock=3928;window.signal(0)");
 assert.deepEqual(await evaluate("window.jumps"),[3974]);
 assert.match(await evaluate("location.search"),/event=194651-38/);
 assert.equal(await evaluate("window.loads"),1);
});
scenario("retomar tras un fin anticipado conserva el reproductor y permite Siguiente",async({evaluate,wait})=>{
 await evaluate('document.querySelector("#one").click()');
 await wait("window.loads===1");
 await evaluate("window.ready();window.clock=3900;window.signal(1);window.clock=3904;window.signal(0)");
 await evaluate('document.querySelector("#retryClip").click()');
 assert.deepEqual(await evaluate("window.jumps"),[3900]);
 await evaluate("window.signal(1)");
 await wait('document.querySelector("#status").textContent.includes("Revisión")');
 await evaluate('document.querySelector("#next").click()');
 assert.deepEqual(await evaluate("window.jumps"),[3900,3974]);
 assert.equal(await evaluate("window.loads"),1);
});

scenario("elegir otra fila de Goa–Delhi pausa sin recargar ni iniciar la siguiente",async({evaluate,wait})=>{
 assert.deepEqual(await evaluate('Array.from(document.querySelectorAll("#feedLinks a"),a=>a.href)'),[
  'https://www.youtube.com/watch?v=U1_pCu910Ps','https://www.youtube.com/watch?v=aW4jmBg3bDk'
 ]);
 assert.ok(await evaluate('!document.querySelector("iframe")'));
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loads===1");
 await evaluate("window.ready();window.clock=3902;window.signal(1)");
 await evaluate('document.querySelector("#clips button:nth-child(2)").click()');
 assert.equal(await evaluate("window.mode"),2);
 assert.ok(await evaluate('document.querySelector("#screen").hidden&&!document.querySelector("#source").hasAttribute("href")'));
 assert.match(await evaluate('document.querySelector("#matchClock").textContent'),/34:53/);
 await evaluate("window.signal(1);window.clock=3928;window.signal(0)");
 assert.deepEqual(await evaluate("window.jumps"),[]);
 assert.match(await evaluate("location.search"),/event=194651-38/);
 await evaluate('document.querySelector("#one").click()');
 assert.deepEqual(await evaluate("window.jumps"),[3974]);
 assert.equal(await evaluate("window.loads"),1);
 assert.ok(await evaluate('!document.querySelector("#screen").hidden'));
 await evaluate('document.querySelector("#clips button:nth-child(3)").click()');
 assert.ok(await evaluate('!document.querySelector("iframe")'));
});

scenario("Solo este partido conserva la emisión y termina al cerrar Goa–Delhi",async({evaluate,wait})=>{
 await evaluate('document.querySelector("#one").click()');
 await wait('window.loads===1');
 await evaluate('window.ready();window.clock=3901;window.signal(1)');
 await evaluate('document.querySelector("#type").value="match";document.querySelector("#type").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#clips button").length'),2);
 assert.match(await evaluate('location.search'),/group=match/);
 assert.equal(await evaluate('window.mode'),2);
 assert.ok(await evaluate('document.querySelector("#screen").hidden&&!document.querySelector("#source").hasAttribute("href")'));
 assert.deepEqual(await evaluate('window.jumps'),[]);
 await evaluate('document.querySelector("#play").click();window.signal(1)');
 await wait('document.querySelector("#status").textContent==="Revisión · FC Goa"');
 await evaluate('window.clock=3928;window.signal(0);window.signal(1)');
 await wait('document.querySelector("#status").textContent==="Revisión · Sporting Club Delhi"');
 assert.deepEqual(await evaluate('window.jumps'),[3900,3974]);
 await evaluate('window.clock=4003;window.signal(0)');
 assert.equal(await evaluate('document.querySelector("#status").textContent'),"Fin de la selección.");
 assert.equal(await evaluate('window.loads'),1);
 assert.match(await evaluate('location.search'),/event=194651-38/);
 assert.ok(await evaluate('document.querySelector("#next").disabled'));
});
test("Solo este partido desde enlace conserva la segunda jugada y el modo local",{skip:!chrome,timeout:60000},()=>withPage("sesion-isl.html?event=194651-38&group=match&source=local",async({wait,evaluate})=>{
 await wait('document.querySelector("#local")?.hidden===false');
 assert.equal(await evaluate('document.querySelector("#type").value'),'match');
 assert.equal(await evaluate('document.querySelectorAll("#clips button").length'),2);
 assert.match(await evaluate('document.querySelector("#summary").textContent'),/2 \/ 2/);
 assert.ok(await evaluate('!document.querySelector("iframe,a[href*=youtube]")&&document.querySelector("#one").disabled'));
}));
