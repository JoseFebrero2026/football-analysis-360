const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
test("Videoteca · Goa · secuencia de córners, cambio de partido y filtros",{skip:!chrome,timeout:60000},async()=>withPage("videoteca-abp.html?team=FC+Goa&kind=FromCorner&side=for",async({evaluate,wait})=>{
 await wait('document.querySelector("#play").disabled===false');
 assert.equal(await evaluate('document.querySelector("#queue").textContent'),"4:20");
 await evaluate('document.querySelector("#play").click()');
 await wait("window.loaded.length===1");
 assert.equal(await evaluate("window.loaded[0].videoId"),"mqe2MK5Flw0");
 await evaluate("window.finish()");
 assert.equal(await evaluate("window.loaded[1].videoId"),"sZXF1bHiSnY");
 await evaluate("window.finish()");
 assert.equal(await evaluate("window.loaded[2].videoId"),"qg-2RG0C8Ck");
 await evaluate('document.querySelector("#side").value="against";document.querySelector("#side").dispatchEvent(new Event("change",{bubbles:true}))');
 assert.ok(await evaluate('Array.from(document.querySelectorAll("article")).every(n=>n.innerText.includes("En contra"))'));
 assert.ok(await evaluate('document.querySelector("#source").hidden'));
},`window.loaded=[];window.YT={Player:class {
 constructor(host,options){this.events=options.events;window.finish=()=>this.events.onStateChange({target:this,data:0});queueMicrotask(()=>this.events.onReady({target:this}))}
 loadVideoById(args){window.loaded.push(args);this.events.onStateChange({target:this,data:1})}
 destroy(){}
}};window.fetch=new Proxy(window.fetch,{apply(target,self,args){return String(args[0]).startsWith("https:")?Promise.reject(Error("offline")):Reflect.apply(target,self,args)}});`));