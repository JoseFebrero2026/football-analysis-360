/* Smoke de publicación CSU 5. No requiere dependencias externas. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");

test("La demo pública mantiene datos públicos sin dependencias de SDK externo",()=>{
 assert.match(html,/<!doctype html>/i);
 assert.match(html,/<meta name="viewport"/);
 assert.match(html,/<script src="\.\/assets\/fa360-spatial-lab\.js"><\/script>/);
 assert.doesNotMatch(html,/<script[^>]+src="https?:/i);
 assert.match(html,/const ROOT="https:\/\/raw\.githubusercontent\.com\/JoseFebrero2026\/football-analysis-360\/data\/weekly\/warehouse\//);
});
test("Cada script inline y el laboratorio externo se compilan, y existen los cuatro módulos",()=>{
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
 assert.ok(scripts.length>=2);
 scripts.forEach((s,i)=>assert.doesNotThrow(()=>new vm.Script(s,{filename:"csu5-"+i+".js"})));
 const spatial=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-spatial-lab.js"),"utf8");
 assert.doesNotThrow(()=>new vm.Script(spatial,{filename:"fa360-spatial-lab.js"}));
 for(const name of ["rival","scouting","videos"]){
  assert.match(html,new RegExp('id="pane-'+name+'"'));
  assert.match(html,new RegExp('data-tab="'+name+'"'));
  assert.match(html,new RegExp('data-pane="'+name+'"'));
 }
 assert.match(html,/id="pane-espacial"/);
 assert.match(html,/id="rivalVisualReport"/);
 assert.match(html,/fa360\/isl-current-rival-visuals\.js/);
});
test("El visor no convierte snapshots históricos ni archivos de jugadores en tracking actual",()=>{
 assert.match(html,/ISL 2021\/22/);
 assert.match(html,/StatsBomb/);
 assert.match(html,/original_capture_date/);
 assert.match(html,/provider_player_id/);
 assert.match(html,/Sin dato/);
 assert.match(html,/no se generan radar/i);
 assert.match(html,/sin sincronización con eventos/);
});
test("Las fuentes de Scouting y vídeos se cargan desde rutas reales del almacén",()=>{
 assert.match(html,/live\/players\/index\.json/);
 assert.match(html,/live\/players\//);
 assert.match(html,/videos\/isl-catalog\.json/);
 assert.match(html,/advanced\//);
 assert.match(html,/historic\/isl-2021-22\/teams\.json/);
});
test("La navegación y el uso móvil son accesibles",()=>{
 assert.match(html,/role="tablist"/);
 assert.match(html,/aria-selected="true"/);
 assert.match(html,/@media\(max-width:480px\)/);
 assert.match(html,/<button[^>]+id="printRival"/);
 assert.match(html,/role="status"/);
});

test("La presentación espacial contiene datos históricos separados de los actuales",()=>{
 for(const field of ["passNetworkPitch","shotsForPitch","shotsAgainstPitch","historyCoverage","currentCoverage","histMatch","passPlayer"]){assert.match(html,new RegExp('id="'+field+'"'))}
 assert.match(html,/SIN EVENTOS ESPACIALES ACTUALES VERIFICADOS/);
 assert.match(html,/2021\/22/);
 const spatial=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-spatial-lab.js"),"utf8");
 assert.match(spatial,/raw\.githubusercontent\.com\/hudl\/open-data\/master\/data\/events/);
 assert.match(spatial,/Recuento de tiros diferente/);
 assert.match(spatial,/originales de los tiros/);
});
