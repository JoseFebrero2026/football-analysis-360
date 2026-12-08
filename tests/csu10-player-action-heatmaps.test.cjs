/* CSU10: do not present partial player maps as season totals. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const doc=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-player-action-heatmaps-194658.json"),"utf8"));
const source=fs.readFileSync(path.join(root,"fa360/isl-player-action-heatmaps-view.js"),"utf8");
const html=fs.readFileSync(path.join(root,"demo-csu5.html"),"utf8");
const ctx={window:{document:{readyState:"loading",addEventListener(){}},addEventListener(){}}};
vm.runInNewContext(source,ctx,{filename:"fa360/isl-player-action-heatmaps-view.js"});
const api=ctx.window.FA360PlayerHeatmaps;
test("30 mapas y 1382 acciones validadas para un partido ISL 2026/27",()=>{
 assert.ok(api.valid(doc));
 assert.equal(doc.teams.length,2);
 assert.equal(doc.coverage.matches,1);
 assert.equal(doc.coverage.players_with_grid,30);
 assert.equal(doc.coverage.documented_actions,1382);
 assert.deepEqual(doc.teams.map(t=>t.player_count),[14,16]);
 assert.deepEqual(doc.teams.map(t=>t.team_actions),[762,620]);
});
test("Rechaza totales adulterados y coordenadas fuera del campo",()=>{
 const altered=structuredClone(doc);altered.teams[0].players[0].actions++;assert.equal(api.valid(altered),false);
 const bad=structuredClone(doc);bad.teams[1].players[0].cells[0][0]=16;assert.equal(api.valid(bad),false);
 const repeated=structuredClone(doc);repeated.teams[0].players[1].pitchapi_player_id=repeated.teams[0].players[0].pitchapi_player_id;assert.equal(api.valid(repeated),false);
 const old=structuredClone(doc);old.season="2021/22";assert.equal(api.valid(old),false);
});
test("Vista por jugador incluye datos de procedencia y se monta en Rival",()=>{
 assert.match(html,/isl-player-action-heatmaps-view\.js/);
 assert.match(source,/fa360PlayerHeatSelect/);
 assert.match(source,/documented_on_ball_actions|acciones con balón/);
 assert.match(source,/NO representa desplazamientos sin balón ni totales de temporada/);
 assert.match(source,/getElementById|function byId/);
});

const second=JSON.parse(fs.readFileSync(path.join(root,"data/verified/isl-player-action-heatmaps-194669.json"),"utf8"));
test("Segunda muestra verificable: Goa-Kerala, 30 jugadores y 1208 acciones",()=>{
 assert.ok(api.valid(second));
 assert.equal(second.isl_match_id,"194669");
 assert.equal(second.coverage.players_with_grid,30);
 assert.equal(second.coverage.documented_actions,1208);
 assert.deepEqual(second.teams.map(t=>t.player_count),[15,15]);
 assert.deepEqual(second.teams.map(t=>t.team_actions),[661,547]);
 assert.equal(doc.coverage.documented_actions+second.coverage.documented_actions,2590);
});
test("Rechaza mapa alterado Goa-Kerala y mantiene cobertura por partido",()=>{
 const altered=structuredClone(second);altered.teams[0].players[0].actions++;
 assert.equal(api.valid(altered),false);
 const old=structuredClone(second);old.season="2021/22";
 assert.equal(api.valid(old),false);
});
