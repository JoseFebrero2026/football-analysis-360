/* Smoke de publicación CSU 5. No requiere dependencias externas. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");

test("La demo pública se puede abrir como un solo HTML sin JS externo",()=>{
 assert.match(html,/<!doctype html>/i);
 assert.match(html,/<meta name="viewport"/);
 assert.doesNotMatch(html,/<script[^>]+src=/i);
 assert.match(html,/const ROOT="https:\/\/raw\.githubusercontent\.com\/JoseFebrero2026\/football-analysis-360\/data\/weekly\/warehouse\//);
});
test("Cada script se compila y los cuatro recorridos tienen paneles",()=>{
 const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(x=>x[1]);
 assert.ok(scripts.length>=2);
 scripts.forEach((s,i)=>assert.doesNotThrow(()=>new vm.Script(s,{filename:"csu5-"+i+".js"})));
 for(const name of ["rival","scouting","espacial","videos"]){
  assert.match(html,new RegExp('id="pane-'+name+'"'));
  assert.match(html,new RegExp('data-tab="'+name+'"'));
  assert.match(html,new RegExp('data-pane="'+name+'"'));
 }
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
