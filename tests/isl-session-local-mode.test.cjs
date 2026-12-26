const test=require('node:test'),assert=require('node:assert/strict');
const {chrome,withPage}=require('./helpers/browser.cjs');
const route='sesion-isl.html?event=194651-34&group=goa';
const noRemote=()=>`!document.querySelector('iframe,script[src*="youtube"]')`;
async function check({evaluate,wait}){
 await wait('document.querySelector("#local")?.hidden===false');
 assert.equal(await evaluate('document.querySelector("#one").disabled'),true);
 assert.equal(await evaluate('document.querySelector("#play").disabled'),true);
 assert.ok(await evaluate(noRemote()));
 assert.ok(await evaluate('!document.querySelector("#clips").hidden&&document.querySelectorAll("#clips button").length>1'));
 assert.match(await evaluate('document.querySelector("#local").href'),/event=194651-34/);
 await evaluate('document.querySelector("#clips button:not([aria-current=true])").click()');
 assert.ok(await evaluate(noRemote()));
 assert.equal(await evaluate('document.querySelector("#one").disabled'),true);
 assert.match(await evaluate('location.search'),/source=local/);
 assert.match(await evaluate('document.querySelector("#local").href'),/source=local/);
 assert.match(await evaluate('document.querySelector("#abpLink").href'),/source=local/);
 assert.match(await evaluate('document.querySelector("#status").textContent'),/grabación autorizada/);
}
for(const [name,url,init] of [
 ['URL explícita',route+'&source=local',''],
 ['preferencia persistida',route,'localStorage.setItem("fa360.isl.localOnly","1")']
]) test('Sesión nueva · conserva modo local · '+name,{skip:!chrome,timeout:60000},()=>withPage(url,check,init));
test('Sesión online · bloqueo desde otra pestaña no borra la lista local',{skip:!chrome,timeout:60000},()=>withPage(route,async({evaluate,wait})=>{
 await wait('document.querySelector("#one")?.disabled===false');
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"1"}))');
 await check({evaluate,wait});
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"0"}))');
 assert.equal(await evaluate('document.querySelector("#one").disabled'),true);
}));
test('Sesión online · misma edición, fin de corte y bloqueo al activar local',{skip:!chrome,timeout:60000},()=>withPage(route,async({evaluate,wait,send})=>{
 await wait('document.querySelector("#one")?.disabled===false');
 await send('Network.enable');
 await send('Network.setBlockedURLs',{urls:['*youtube.com*','*youtube-nocookie.com*']});
 await evaluate('document.querySelector("#one").click()');
 await wait('window.ready===true');
 assert.equal(await evaluate('window.instances'),1);
 assert.ok(await evaluate('window.frameSrc.includes("start=3900")&&window.frameSrc.includes("end=3928")'));
 await evaluate('window.clock=3928');
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 await evaluate('document.querySelector("#next").click()');
 await wait('window.jumps.length===1');
 assert.deepEqual(await evaluate('window.jumps'),[3974]);
 assert.equal(await evaluate('window.instances'),1);
 await wait('window.reads>=3');
 await evaluate('window.clock=4003');
 await wait('document.querySelector("#status").textContent==="Fin de la acción."');
 await evaluate('window.dispatchEvent(new StorageEvent("storage",{key:"fa360.isl.localOnly",newValue:"1"}))');
 assert.equal(await evaluate('window.destroyed'),1);
 assert.equal(await evaluate('document.querySelector("#one").disabled'),true);
 assert.ok(await evaluate(noRemote()));
},`window.instances=0;window.destroyed=0;window.jumps=[];window.clock=3900;window.reads=0;window.YT={Player:class {
 constructor(frame,opts){window.instances++;window.frameSrc=frame.src;frame.removeAttribute('src');queueMicrotask(()=>{opts.events.onReady({target:this});window.ready=true})}
 getPlayerState(){return 1} getCurrentTime(){window.reads++;return window.clock} getVideoData(){return {video_id:'Ay1gYmJoFMk'}}
 seekTo(t){window.reads=0;window.jumps.push(t);window.clock=t} playVideo(){} pauseVideo(){} destroy(){window.destroyed++}
}}`));
test('Sesión · elegir archivo local recuerda esa modalidad al volver',{skip:!chrome,timeout:60000},()=>withPage(route,async({evaluate,wait})=>{
 await wait('document.querySelector("#one")?.disabled===false');
 await evaluate('document.querySelector("#local").click()');
 await wait('location.pathname.endsWith("revision-isl.html")');
 assert.equal(await evaluate('localStorage.getItem("fa360.isl.localOnly")'),"1");
 assert.ok(await evaluate(noRemote()));
 await evaluate('history.back()');
 await wait('location.pathname.endsWith("sesion-isl.html")&&document.querySelector("#local")?.hidden===false');
 assert.equal(await evaluate('document.querySelector("#one").disabled'),true);
 assert.ok(await evaluate(noRemote()));
}));
