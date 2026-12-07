/* CSU9: no mezclar temporadas, coordenadas ni estadísticas con eventos actuales. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const body=fs.readFileSync(path.resolve(__dirname,"../fa360/isl-current-rival-visuals.js"),"utf8");
const env={window:{document:{readyState:"loading",addEventListener(){}}},document:{},console};
vm.runInNewContext(body,env);
const engine=env.window.FA360CurrentRivalVisuals;
test("El informe actual rechaza StatsBomb historico, ausencia de proveedor y temporada incorrecta",()=>{
 assert.equal(engine.audit(null).ok,false);
 assert.equal(engine.audit({schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",season:"2021/22",matches:[]}).ok,false);
 assert.equal(engine.audit({schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",season:"2026/27",matches:[],source:{url:"https://example.com",permission:"pending"}}).ok,false);
});
test("Sin fuente de eventos de 2026/27 todos los campogramas quedan sin cobertura",()=>{
 const data={schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",season:"2026/27",
  matches:[],provider:"PitchAPI",source:{url:"https://pitchapi.dev",permission:"verified",permission_url:"https://example.org/test-permission"}};
 assert.equal(engine.audit(data).ok,false);
 for(const kind of ["actions","passes","shots","progressions"])assert.equal(engine.teamEvents(data,"FC GOA",kind).available,false);
});
test("Con cobertura parcial no se fabrica progresion y se filtra por equipo",()=>{
 const data={schema:"fa360.isl.pitchapi-spatial-v2",competition:"IND_1_super-league",season:"2026/27",
 provider:"PitchAPI",source:{url:"https://pitchapi.dev",permission:"verified",permission_url:"https://example.org/test-permission"},matches:[
 {id:"m_1",home:"FC GOA",home_id:"11",away:"Odisha FC",away_id:"12",
  coverage:{shots:true,heatmaps:false,passes:false,progressions:false},
  shots:[{team_id:"11",x:72,y:31,goal:true},{team_id:"12",x:76,y:42,goal:false}]},
 {id:"m_2",home:"Other FC",away:"Mumbai City FC",coverage:{shots:false}}]};
 assert.equal(engine.teamEvents(data,"FC Goa","shots").available,true);
 assert.equal(engine.teamEvents(data,"Mumbai City FC","shots").available,false);
 const model=engine.currentModel(data,"FC Goa");
 assert.equal(model.shotsFor.length,1);
 assert.equal(model.shotsAgainst.length,1);
 assert.equal(model.shotsAgainst[0].x,24,"Remate recibido debe situarse hacia la portería propia");
 assert.equal(model.shotsAgainst[0].y,58,"También se invierte el eje transversal al rotar 180 grados");
 assert.equal(model.kind.progressions.available,false);
 assert.equal(model.kind.actions.available,false);
});
test("Localizacion requiere coordenadas 0-100 y equipo normalizado",()=>{
 assert.equal(engine.coords({x:101,y:2}),false);
 assert.equal(engine.coords({x:50,y:50}),true);
 assert.equal(engine.normalize("FC GOA"),engine.normalize("FC Goa"));
});
test("El informe imprime PDF y el laboratorio historico no figura como pestaña de rival",()=>{
 const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 const shell=fs.readFileSync(path.resolve(__dirname,"../fa360/isl-rival-shell.js"),"utf8");
 assert.match(html,/id="rivalVisualReport"/);
 assert.match(html,/Exportar informe PDF/);
 assert.match(shell,/currentHeat/);
 assert.match(shell,/currentLanes/);
 assert.doesNotMatch(html,/data-tab="espacial"/);
 assert.match(html,/estudio-individual\.html/);
});
