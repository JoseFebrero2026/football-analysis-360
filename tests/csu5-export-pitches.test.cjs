/* CSU5: pruebas de trazabilidad de exportación sin datos inventados. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const code=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-export-pitches.js"),"utf8");
const doc={
 readyState:"loading",
 addEventListener(){},
 getElementById(id){return this.nodes[id]||null},
 nodes:{
  historic:{value:"Goa"},
  histMatch:{value:"3827767"},
  matchPeriod:{selectedOptions:[{textContent:"Primer tiempo"}]},
  networkScope:{value:"season"},
  spatialDataStatus:{dataset:{warning:"false"}},
  pitch:{querySelector(){return {tagName:"svg"}}},
  passNetworkPitch:{querySelector(){return {tagName:"svg"}}},
  shotsForPitch:{querySelector(){return null}},
  shotsAgainstPitch:{querySelector(){return null}},
  lanes:{querySelector(){return {tagName:"svg"}}}
 }
};
const window={document:doc};vm.runInNewContext(code,{window,Map,Object,Number,Array},{filename:"fa360-export-pitches.js"});
const lib=window.FA360PitchExport;
test("Los PNG incluyen club, competición histórica y ámbito de datos",()=>{
 const a=lib.snapshotInfo(doc,"pitch");
 assert.equal(a.club,"Goa");
 assert.match(a.file,/fa360-mapa-calor-goa-temporada-2021-22\.png/);
 assert.match(lib.sourceLine(a),/StatsBomb Open Data \/ Hudl · ISL 2021\/22/);
 const b=lib.snapshotInfo(doc,"lanes");
 assert.match(b.temporal,/temporada 2021\/22/);
});
test("No exportar cuando el campograma no contiene SVG",()=>{
 assert.equal(lib.snapshotInfo(doc,"shotsForPitch"),null);
 assert.equal(lib.snapshotInfo(doc,"shotsAgainstPitch"),null);
 assert.equal(lib.snapshotInfo(doc,"not-existing"),null);
});
test("La red de pases identifica partido al seleccionar alcance por partido",()=>{
 doc.nodes.networkScope.value="match";
 const info=lib.snapshotInfo(doc,"passNetworkPitch");
 assert.match(info.temporal,/3827767/);
 assert.match(info.file,/3827767/);
 doc.nodes.spatialDataStatus.dataset.warning="true";
 assert.equal(lib.snapshotInfo(doc,"passNetworkPitch"),null);
 doc.nodes.spatialDataStatus.dataset.warning="false";
 doc.nodes.networkScope.value="season";
});
test("Los cinco gráficos son exportables desde botones y archivo JS versionado",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.equal((html.match(/data-export-target=/g)||[]).length,5);
 assert.match(html,/fa360-export-pitches\.js\?v=/);
 assert.match(code,/canvas\.toBlob/);
 assert.match(code,/image\/png/);
});
