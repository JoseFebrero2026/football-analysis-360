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
