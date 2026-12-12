/* CSU14 — regresiones de portada. Datos sintéticos solo para las pruebas. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const html=fs.readFileSync(path.resolve(__dirname,"../presentacion-csu14.html"),"utf8");
const css=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-presentation.css"),"utf8");
const source=fs.readFileSync(path.resolve(__dirname,"../assets/fa360-presentation.js"),"utf8");
const app={};
vm.runInNewContext(source,{window:app,document:{readyState:"loading",addEventListener(){}},console},{filename:"fa360-presentation.js"});
const compute=app.FA360Presentation.teamStats;
test("La portada usa identidad FA360 y conserva fuentes verificables",()=>{
 assert.match(html,/id="homeWatermark"/);
 assert.match(html,/id="navCrest"/);
 assert.match(html,/class="league-emblem"/);
 assert.match(html,/aria-label="Balance de FC Goa en la ISL"/);
 assert.match(html,/id="liveGames">—<\/strong><small>Partidos de FC Goa<\/small>/);
 assert.match(html,/fa360-club-theme\.js/);
 assert.doesNotMatch(html,/fa360-three-lane-pitch\.js/);
 assert.doesNotMatch(html,/fa360-league-audit\.js/);
 assert.match(source,/isl-current-results-engine\.js/);
 assert.match(html,/fa360-presentation\.js/);
 assert.match(css,/\.club-watermark img/);
 assert.match(css,/\.page-shell\{position:relative;z-index:1/);
 for(const target of ["#rival","#videos"])assert.ok(html.includes('demo-csu5.html'+target),target);
 assert.match(html,/href="\.\/piloto-isl\.html"/);
 assert.match(html,/href="\.\/scouting\.html"/);
 assert.match(html,/href="\.\/warehouse\.html"/);
});
test("La portada no crea marcadores: el calculo auxiliar usa resultados disponibles",()=>{
 const data={schema:"fa360.league-v1",season:"2026/27",
  matches:[
   {date:"2026-10-10",home:"FC GOA",away:"Rival A",home_goals:2,away_goals:0},
   {date:"2026-10-20",home:"Rival B",away:"FC GOA",home_goals:1,away_goals:1},
   {date:"2026-11-10",home:"FC GOA",away:"Rival C",home_goals:0,away_goals:1},
   {date:"2026-12-05",home:"FC GOA",away:"Rival D",home_goals:null,away_goals:null}
  ]};
 const r=compute(data,"FC GOA");
 assert.equal(r.played,3);assert.equal(r.wins,1);assert.equal(r.draws,1);assert.equal(r.losses,1);
});
test("El balance de portada usa el paquete diario sin atribuirse posición oficial",()=>{
 assert.match(source,/currentEngine\.createCurrentResultsStore/);
 assert.match(source,/includeAdvanced:false/);
 assert.match(source,/Balance calculado de estos marcadores, no posición oficial de liga/);
 assert.doesNotMatch(source,/fc-goa-isl-2026-12-06/);
 assert.match(html,/Ver clasificación oficial ISL/);
 assert.match(html,/No se mostrarán contadores de liga hasta verificar/);
 assert.doesNotMatch(html,/id="visual"/);
 assert.doesNotMatch(html,/Laboratorio de análisis visual/);
 assert.match(html,/Jugadores e histórico/);
 assert.match(html,/Las estadísticas individuales ausentes no se sustituyen por estimaciones/);
 assert.doesNotMatch(source,/spatial-season-summary-v1/);
 assert.match(source,/metadata_reverified_at/);
});
test("La portada es responsive y tiene enlaces seguros",()=>{
 assert.match(css,/@media\(max-width:650px\)/);
 assert.match(css,/@media\(max-width:920px\)/);
 assert.match(css,/backdrop-filter:blur/);
 assert.match(css,/\.club-watermark\{position:fixed/);
 assert.match(html,/rel="noopener noreferrer"/);
});

test("El centro de scouting enlaza a los módulos reales, separados por acceso",()=>{
 const hub=fs.readFileSync(path.resolve(__dirname,"../scouting.html"),"utf8");
 const pilot=fs.readFileSync(path.resolve(__dirname,"../piloto-isl.html"),"utf8");
 assert.match(pilot,/href="\.\/scouting\.html"/);
 for(const target of ["directorio-jugadores.html","estudio-individual.html","index.html#5/5","index.html#4/2"]){
  assert.ok(hub.includes('href="./'+target+'"'),target);
  assert.ok(fs.existsSync(path.resolve(__dirname,"../"+target.split("#")[0])),target);
 }
 assert.match(hub,/Trabajo privado del analista/);
 assert.match(hub,/ISL 2021\/22/);
 assert.match(hub,/ISL 2025\/26 y 2026\/27/);
 assert.match(hub,/fa360\/scouting-hub\.js/);
});

test("Los informes tienen acceso propio y distinguen público, privado y alcance histórico",()=>{
 assert.match(html,/id="herramientas-complementarias"/);
 assert.match(html,/<summary>Herramientas complementarias/);
 assert.match(html,/id="informes-fa360"/);
 for(const target of ["./demo-csu5.html#rival","./directorio-jugadores.html","./estudio-individual.html","./index.html#5/5","./index.html#4/4"])assert.ok(html.includes('href="'+target+'"'),target);
 assert.match(html,/id="homeRivalClub"/);
 assert.match(html,/id="homeRivalOpen"/);
 assert.match(html,/id="homePrivateClub"/);
 assert.match(html,/id="homePrivateSeason"/);
 assert.match(html,/fa360-home-routes\.js/);
 assert.doesNotMatch(html,/href="\.\/informe-rival-odisha\.html"/);
 assert.match(html,/Herramientas complementarias: informes PDF, vídeo/);
 assert.match(html,/quedan por contrastar su cobertura efectiva/);
});
test("El centro de scouting muestra planificación y encaje y conserva los enlaces existentes",()=>{
 const hub=fs.readFileSync(path.resolve(__dirname,"../scouting.html"),"utf8");
 assert.match(hub,/href="\.\/index\.html#4\/4"/);
 assert.match(hub,/Encaje y perfiles de contratación/);
 assert.match(hub,/href="\.\/presentacion-csu14\.html#informes-fa360"/);
});
test("Cuadernos privados mantienen claves y no se presentan como motores",()=>{
 const workspace=fs.readFileSync(path.resolve(__dirname,"../index.html"),"utf8");
 assert.match(workspace,/function showWorkNotebookLinks\(i,sub\)/);
 assert.match(workspace,/showWorkNotebookLinks\(i,sub\);editor\(i\+"\/"\+Number\(sub\)\)/);
 assert.match(workspace,/if\(i===4&&sub==="4"\)/);
 assert.match(workspace,/if\(i===5&&sub==="5"\)/);
 assert.match(workspace,/Volver a la portada pública/);
 const demo=fs.readFileSync(path.resolve(__dirname,"../demo-csu5.html"),"utf8");
 assert.match(demo,/href="\.\/presentacion-csu14\.html"/);
 assert.match(demo,/href="\.\/scouting\.html"/);
});

test("La portada prioriza exactamente cinco funciones y conserva las herramientas de apoyo",()=>{
 const cards=html.match(/class="module paper-card core-module"/g)||[];
 assert.equal(cards.length,5);
 for(const expected of [
  "Seguimiento de equipos","Comparar equipos","Datos de la competición",
  "Jugadores e histórico","Comparar jugadores"
 ])assert.ok(html.includes("<strong>"+expected+"</strong>"),expected);
 assert.match(html,/id="funciones-principales"/);
 assert.match(html,/id="herramientas-complementarias"/);
 assert.match(html,/id="homeRivalClub"/);
 assert.match(html,/id="homePrivateClub"/);
 assert.match(html,/temporada\.? Mapas de calor/);
 assert.match(html,/hasta cinco jugadores/i);
 assert.match(css,/\.core-priorities\{display:grid/);
 assert.match(css,/@media\(max-width:650px\)\{\.core-priorities\{grid-template-columns:1fr/);
});


test("El guion del 14 sigue el recorrido público y declara cobertura espacial por partido",()=>{
 const route=html.match(/<section[^>]*id="guion-demo"[^>]*>([\s\S]*?)<\/section>/)?.[1];
 assert.ok(route,"Guion público visible");
 assert.ok(html.indexOf('id="guion-demo"')<html.indexOf('<details'),"El guion no depende del panel plegado");
 const steps=["resultados actuales","Rival","Scouting","Nemil y Chiki","Goa–Kerala"].map(label=>route.indexOf(label));
 assert.ok(steps.every((at,i)=>at>=0&&(i===0||at>steps[i-1])),"Orden de resultados a caso profesional");
 assert.doesNotMatch(route,/privad|planificador/i);
 assert.match(route,/basis=per_appearance/);
 assert.match(route,/por PJ no equivale a por 90 minutos/);
 assert.match(route,/Preparar informe para el técnico/);
 assert.match(html,/href="\.\/piloto-isl\.html#actual">Comenzar por los resultados actuales/);
 assert.match(html,/ampliación pendiente de comprobar con sesión autorizada/);
 assert.match(html,/cobertura espacial actual se limita a partidos identificados/);
 assert.doesNotMatch(html,/No existe confirmación de eventos de pase/);
 assert.match(route,/id="demoHistoricalPassNetwork"/);
 assert.match(route,/warehouse-season\.html\?season=2021%2F22/);
 assert.match(route,/red de pases 2026\/27 permanece N\/D/i);
 assert.match(route,/eventos StatsBomb de esa temporada/);
});
