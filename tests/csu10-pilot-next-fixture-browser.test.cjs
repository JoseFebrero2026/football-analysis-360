/* CSU10: reproduce Josefina's ISL Piloto bug in actual Chromium browser. */
const test=require("node:test");
const assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const historical='const live=window.fetch.bind(window);window.fetch=(url,init)=>live(String(url).replace("isl-goal-events-2026-12-22.json","isl-goal-events-2026-12-06.json"),init);';
test("Archivo del 6 de diciembre · ISL Piloto no asigna Odisha-Goa a NorthEast, Mumbai ni Bengaluru",
 {skip:!chrome&&"Requiere Chromium",timeout:90000},
 async()=>withPage("piloto-isl.html#actualidad",async({wait,evaluate})=>{
  await wait('!!document.querySelector("#currentClub") && !document.querySelector("#currentClub").disabled');
  await wait('!!document.querySelector("#currentGoalEvidence .cg-next")');
  await evaluate(`(() => {
   const BrowserDate=Date;
   window.fixtureTestNow=Date.parse("2026-12-08T12:00:00Z");
   window.Date=class extends BrowserDate {
    constructor(...args){super(...(args.length?args:[window.fixtureTestNow]))}
    static now(){return window.fixtureTestNow}
   };
  })()`);
  for(const name of ["NorthEast United FC","Mumbai City FC","Bengaluru FC"]){
   await evaluate('document.querySelector("#currentClub").value='+JSON.stringify(name)+';document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
   await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available==="false"');
   assert.doesNotMatch(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/Odisha FC — FC Goa/);
   assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/N\/D/);
  }
  await evaluate('document.querySelector("#currentClub").value="Odisha FC";document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available==="true"');
  assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/Odisha FC — FC Goa/);
  await evaluate('document.querySelector("#currentClub").value="Mumbai City FC";document.querySelector("#currentClub").dispatchEvent(new Event("change"))');
  await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available==="false"');
  assert.doesNotMatch(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/Odisha FC — FC Goa/);
  await evaluate(`window.fixtureTestNow=Date.parse("2026-12-14T12:00:00Z");
   document.querySelector("#currentClub").value="Odisha FC";
   document.querySelector("#currentClub").dispatchEvent(new Event("change"))`);
  await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available==="false"');
  assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/N\/D/);
  await evaluate(`window.fixtureTestNow=Date.parse("2026-12-09T18:30:00Z");
   document.querySelector("#currentClub").value="Odisha FC";
   document.querySelector("#currentClub").dispatchEvent(new Event("change"))`);
  await wait('document.querySelector("#currentGoalEvidence .cg-next")?.dataset.available==="false"');
  assert.match(await evaluate('document.querySelector("#currentGoalEvidence .cg-next").textContent'),/calendario oficial actualizado/);
 },historical));
