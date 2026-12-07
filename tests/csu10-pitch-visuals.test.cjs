/* CSU10 · Visualizaciones tácticas y aclaración de cobertura. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const engine=fs.readFileSync(path.join(root,"fa360/isl-current-rival-visuals.js"),"utf8");
const shell=fs.readFileSync(path.join(root,"fa360/isl-rival-shell.js"),"utf8");
const css=fs.readFileSync(path.join(root,"assets/fa360-current-rival.css"),"utf8");
const evidence=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-current-spatial-evidence-2026-12-07.json"),"utf8"));
test("La red de pases se representa en campo y no como barras, con aviso de coordenadas esquemáticas",()=>{
 assert.match(engine,/function renderPassEvidence\(doc,team\)/);
 assert.match(engine,/const root=basePitch\(/);
 assert.match(engine,/RED RELACIONAL · POSICIONES ESQUEMÁTICAS/);
 assert.doesNotMatch(engine,/compare-metric-track/);
 assert.match(engine,/Los recuentos y nombres de las conexiones sí proceden de los eventos/);
 for(const m of evidence.matches)for(const net of Object.values(m.passes_summary)){
  assert.equal(net.frame,"orientation_not_certified");
  assert.ok(net.edges_count>0);
 }
});
test("Remates se proyectan sobre media cancha vertical con la portería arriba y recorte explícito",()=>{
 assert.match(engine,/function halfPitch\(label\)/);
 assert.match(engine,/viewBox:"0 0 420 500"/);
 assert.match(engine,/function drawHalfShots\(root,arr,received\)/);
 assert.match(engine,/received\?100-shot.x:shot.x/);
 assert.match(engine,/forward<50/);
 assert.match(engine,/remates localizados en medio campo ofensivo/);
 assert.match(shell,/rival-shot-half/);
 assert.match(css,/#rivalVisualReport \.rival-shot-half \.rival-pitch-box svg/);
});
test("Progresiones por carril siguen sin inventarse y su procedencia permanece diferenciada",()=>{
 for(const match of evidence.matches)assert.equal(match.coverage.progressions,false);
 assert.match(engine,/const lanes=\[0,0,0\]/);
 assert.match(engine,/Carriles: N\/D/);
});
