const test=require("node:test"),assert=require("node:assert/strict");
const {chrome,withPage}=require("./helpers/browser.cjs");
const {multiMatchSetup}=require("./fixtures/multi-match-spatial.cjs");
for(const rival of [true,false]){
 const route=rival?"informe-rival-isl.html?team=FC%20Goa&match=194669":"analisis-partidos.html?league=IND_1_super-league&season=2026%2F27&team=FC%20Goa&mode=single&matches=194669";
 test("Goa–Kerala · todos y a portería · "+route.split("?")[0],{skip:!chrome,timeout:90000},async()=>withPage(route,async({wait,evaluate})=>{
  const selector='select[aria-label="Remates a favor y en contra"]';
  const counts=rival?'[...document.querySelectorAll(".shot-grid article")].map(n=>n.querySelectorAll("[data-shot-id]").length)':'["analysisShotsFor","analysisShotsAgainst"].map(id=>document.getElementById(id).querySelectorAll("[data-event-id]").length)';
  // Page.navigate can return before the shot panels exist. Wait for the filter and both panels.
  await wait('document.querySelector('+JSON.stringify(selector)+')!==null'+(rival?'':' && !!document.getElementById("analysisShotsFor") && !!document.getElementById("analysisShotsAgainst")'));
  await wait('JSON.stringify('+counts+')==="[18,12]"');
  for(const [mode,expected] of [["target",[5,6]],["all",[18,12]]]){
   await evaluate('(()=>{const s=document.querySelector('+JSON.stringify(selector)+');s.value="'+mode+'";s.dispatchEvent(new Event("change",{bubbles:true}))})()');
   assert.deepEqual(await evaluate(counts),expected);
   if(!rival&&mode==="target"){
    await evaluate('document.querySelector("#analysisShotsFor [data-event-id]").dispatchEvent(new MouseEvent("click",{bubbles:true}))');
    assert.match(await evaluate('document.querySelector("#analysisShotsForDetail").textContent'),/acta oficial/);
   }
  }
 },rival?"":multiMatchSetup({publishedMaps:true,allowAdvanced:true})));
}
