/* CSU12 - Radar basado exclusivamente en métricas colectivas del corte ISL actual. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const snapshot=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-club-totals-2026-12-07.json"),"utf8"));
const js=fs.readFileSync(path.join(root,"fa360/isl-team-compare.js"),"utf8");
const html=fs.readFileSync(path.join(root,"demo-csu5.html"),"utf8");
const css=fs.readFileSync(path.join(root,"assets/fa360-current-rival.css"),"utf8");
const env={window:{document:{readyState:"loading",addEventListener(){}},addEventListener(){}}};
vm.runInNewContext(js,env,{filename:"fa360/isl-team-compare.js"});
const api=env.window.FA360TeamCompare;
const club=id=>snapshot.clubs.find(x=>x.isl_club_id===id);
test("Radar usa cinco métricas actuales y tasas por partido documentadas",()=>{
 const goa=api.radarValues(snapshot,club("496"));
 const northeast=api.radarValues(snapshot,club("504"));
 assert.equal(goa.length,5);
 assert.equal(northeast.length,5);
 for(const point of goa)assert.ok(point.relative>=0&&point.relative<=1);
 assert.equal(northeast[0].raw,15/9);
 assert.equal(northeast[3].raw,139/9);
 assert.equal(northeast[2].raw,7/9);
 assert.equal(northeast[2].relative,1-(7/9)/Math.max(...snapshot.clubs.map(c=>c.ga/c.played)));
});
test("Radar rechaza otra temporada, cobertura incompleta y jugadores inexistentes",()=>{
 const clone=structuredClone(snapshot);clone.season="2021/22";
 assert.equal(api.radarValues(clone,club("496")),null);
 assert.equal(api.radarValues(snapshot,null),null);
 const incomplete=structuredClone(snapshot);incomplete.clubs[2].shots=null;
 assert.equal(api.radarValues(incomplete,club("504")),null);
});
test("La interfaz distingue radar cuantitativo de redes de pase con coordenadas",()=>{
 assert.match(html,/id="compareRadar"/);
 assert.match(html,/id="compareInterpretation"/);
 assert.match(html,/id="rivalCoachingInterpretation"/);
 assert.match(html,/Interpretación para el cuerpo técnico · equipo seleccionado/);
 assert.match(html,/<h3>Interpretación para el cuerpo técnico · comparación A\/B<\/h3>/);
 assert.match(js,/function renderRadar\(/);
 assert.match(js,/function interpretation\(/);
 assert.match(js,/No es un radar de métricas tácticas ni de eventos espaciales/);
 assert.match(html,/rivalCoachingInterpretation"\)\.hidden=name!=="rival"/);
 assert.match(css,/\.compare-radar svg/);
 assert.match(css,/\.compare-coaching-interpretation/);
 assert.match(css,/\.compare-goal-bin>strong\{white-space:nowrap/);
 assert.match(css,/\.compare-radar svg\{width:min\(100%,720px\)/);
 assert.match(js,/viewBox:"0 0 640 450"/);
});
