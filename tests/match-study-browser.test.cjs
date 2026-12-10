const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");

test("Estudio Goa–Kerala: evidencia por mitad, jugador y selección de secuencias en 820px",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("caso-goa-kerala.html",async({send,evaluate,wait})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:820,height:1180,deviceScaleFactor:1,mobile:false});
 await wait('!document.querySelector("#studyContent").hidden');
 assert.match(await evaluate('document.querySelector("#studyStatus").textContent'),/30 remates/);
 assert.match(await evaluate('document.querySelector("#studyHalfComparison").textContent'),/0,33/);
 assert.match(await evaluate('document.querySelector("#studyHalfComparison").textContent'),/1,03/);
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),18);
 await evaluate('document.querySelector("#studyPeriod").value="FirstHalf";document.querySelector("#studyPeriod").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),9);
 await evaluate('document.querySelector("#studyPlayer").value="p_0irspC";document.querySelector("#studyPlayer").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),3);
 await evaluate('document.querySelector("#studyPeriod").value="SecondHalf";document.querySelector("#studyPeriod").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelectorAll("#studyEventList button").length'),4);
 await evaluate('document.querySelector("#studyEventList button[data-event-id=s_1y72I1]").click()');
 assert.equal(await evaluate('document.querySelector("#studyEventDetail").dataset.eventId'),"s_1y72I1");
 assert.match(await evaluate('document.querySelector("#studyEventDetail").textContent'),/0,22/);
 await evaluate('document.querySelector("#studyTeam").value="t_2DvCDD";document.querySelector("#studyTeam").dispatchEvent(new Event("change"))');
 assert.equal(await evaluate('document.querySelector("#studyPlayer").value'),"");
 await evaluate('document.querySelector("[data-review-event=s_0MVU5p]").click()');
 assert.equal(await evaluate('document.querySelector("#studyTeam").value'),"t_2KWKFi");
 assert.equal(await evaluate('document.querySelector("#studyPlayer").value'),"p_19elqT");
 assert.equal(await evaluate('document.querySelector("#studyEventDetail").dataset.eventId'),"s_0MVU5p");
 assert.match(await evaluate('document.querySelector("#studyPlayerTable").textContent'),/N\/D/);
 assert.equal(await evaluate('document.querySelectorAll("#studyPlayerMaps svg").length'),2);
 assert.ok(await evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'));
 assert.ok(await evaluate('[...document.querySelectorAll("button")].filter(b=>b.getClientRects().length).every(b=>b.getBoundingClientRect().height>=44)'));
}));

test("Estudio de partido: una fuente inaccesible deja N/D y no expone cifras simuladas",{skip:!chrome&&"Requiere Chromium",timeout:60000},async()=>withPage("caso-goa-kerala.html",async({evaluate,wait})=>{
 await wait('document.querySelector("#studyStatus").dataset.error==="true"');
 assert.match(await evaluate('document.querySelector("#studyStatus").textContent'),/N\/D/);
 assert.equal(await evaluate('document.querySelector("#studyContent").hidden'),true);
 assert.equal(await evaluate('document.querySelector("#studyPrint").disabled'),true);
 assert.equal(await evaluate('document.querySelectorAll("#studyShotMap circle").length'),0);
},'const originalFetch=window.fetch.bind(window);window.fetch=(...args)=>String(args[0]).includes("isl-current-spatial-evidence")?Promise.resolve(new Response("Offline",{status:503})):originalFetch(...args);'));
