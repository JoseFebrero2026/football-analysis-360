/* FOOTBALL ANALYSIS 360 - CSU Control Room regression */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const demo=path.join(__dirname,'..','csu-demo');
const source=(p)=>fs.readFileSync(path.join(demo,p),'utf8');

function loadJsonBundle(filename,variable){
 const src=source('assets/'+filename);
 const match=src.match(new RegExp('window\\.'+variable+'=(\\{[\\s\\S]+\\});\\s*$'));
 assert.ok(match,'bundle '+variable+' should exist');
 return JSON.parse(match[1]);
}
function boot(){
 const leagues=loadJsonBundle('csu4-bundle-leagues.js','__fa360BundledLeagueCSV');
 const rosters=loadJsonBundle('csu4-bundle-rosters.js','__fa360BundledRosterCSV');
 const advanced=JSON.parse(source('datos-publicos/advanced-isl-2026-27.json'));
 const laliga=JSON.parse(source('datos-publicos/advanced-laliga-2026-27.json'));
 assert.equal(laliga.advanced.length,20);
 const dafo=require(path.join(demo,'assets','auto-dafo.js'));
 assert.equal(typeof dafo.generate,'function');
 const elements=new Map(),storage=new Map(),alerts=[];
 class El{
  constructor(){this.value='';this.innerHTML='';this.textContent='';this.dataset={};this.events={};this.disabled=false;this.title='';this.selectionStart=0;}
  addEventListener(type,fn){this.events[type]=fn;}
  setAttribute(){}
  focus(){}
  setSelectionRange(){}
 }
 const el=id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id)};
 const doc={getElementById:el,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>new El()};
 const win={__fa360BundledLeagueCSV:leagues,__fa360BundledRosterCSV:rosters,__fa360AdvancedSnapshots:{'IND_1_super-league':advanced,'ESP_1_la-liga':laliga},__fa360AdvancedSnapshot:advanced,FA360AutoDAFO:dafo,scrollTo(){},print(){}};
 const localStorage={getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,String(v))};
 let js=source('assets/centro-mando.js');
 const suffix='start();\n})();';
 assert.ok(js.endsWith(suffix),'main script should end in start call');
 js=js.slice(0,-suffix.length)+'start();\nreturn {state,setupLeague,chooseTeam,setView,summary,roster,dossierData,render,writeNote,phaseNote,saveStatus,questions,leaderboard,renderAnalytics,renderRival,renderDafo,getAutomaticDAFO,renderScouting,renderDossier,leagueData,notes:getNotes};\n})();';
 const fn=new Function('window','document','localStorage','alert','return '+js.replace(/^\/\*[\s\S]*?\*\/\s*/,''));
 const app=fn(win,doc,localStorage,(value)=>alerts.push(value));
 return {app,el,alerts,storage,win};
}
test('El Centro de Mando inicia en LaLiga con partido real de la copia',()=>{
 const {app,el}=boot();
 assert.equal(app.state.league,'ESP_1_la-liga');
 assert.equal(app.state.team,'R. Racing Club');
 assert.ok(app.state.opponent && app.state.opponent !== app.state.team,'Debe seleccionar el siguiente rival realmente futuro en la copia');
 assert.equal(app.summary('R. Racing Club').p,14);
 assert.equal(app.summary('R. Racing Club').pts,20);
 assert.match(el('workspaceContent').innerHTML,/hero-vs/);
 assert.equal(el('mainTitle').textContent,'Centro de mando');
 assert.doesNotMatch(el('workspaceContent').innerHTML,/No se ha podido iniciar/);
});
test('Las siete ligas renderizan los seis módulos sin fallo',()=>{
 const {app,el}=boot();
 const leagues=[['ESP_1_la-liga',142],['ESP_2_segunda-division',173],
  ['ENG_1_premier-league',130],['GER_1_bundesliga',100],
  ['ITA_1_serie-a',131],['FRA_1_ligue-1',109],['IND_1_super-league',41]];
 for(const [id,n] of leagues){
  app.setupLeague(id);
  assert.equal(app.leagueData().results.length,n,id);
  assert.ok(app.state.team&&app.state.opponent,'must have selected club and rival: '+id);
  for(const view of ['inicio','dafo','rival','analytics','scouting','dossier','metodo']){
   app.setView(view);
   const html=el('workspaceContent').innerHTML;
   assert.ok(html.length>600,id+'/'+view+' is empty');
   assert.doesNotMatch(html,/No se ha podido iniciar|NaN|Infinity/,id+'/'+view);
  }
 }
});
test('El informe conserva evidencias y no permite marcar contrastado sin fuente',()=>{
 const {app,storage,alerts}=boot();
 app.saveStatus('conbalon','contrastado',{value:'contrastado'});
 assert.equal(app.phaseNote('conbalon').status,'pendiente');
 assert.ok(alerts.length===1,'must warn about absent evidence');
 app.writeNote('conbalon',{text:'Observación hipotética validable: progresión por fuera',status:'observado'});
 app.writeNote('conbalon',{source:'Vídeo autorizado, minuto 13:15'});
 app.saveStatus('conbalon','contrastado',{value:'contrastado'});
 const report=app.dossierData();
 assert.equal(report.progress.contrasted,1);
 assert.match(report.observations.conbalon.source,/13:15/);
 assert.ok(storage.has('fa360_csu4_pro_notes'));
 app.setView('dossier');
 assert.match(app.renderDossier(),/Observación hipotética validable/);
});
test('Scouting: ocho plantillas de LaLiga y FC Goa, sin inventar minutos',()=>{
 const {app}=boot();const counts=[
  ['R. Racing Club',24],['FC Barcelona',27],['Real Madrid',26],
  ['Atlético de Madrid',24],['Athletic Club',30],['Real Betis',27],
  ['RC Deportivo',26],['Málaga CF',28]
 ];
 for(const [club,n] of counts){app.chooseTeam(club);assert.equal(app.roster().length,n,club);}
 app.chooseTeam('R. Racing Club');
 assert.ok(app.roster().every(p=>p.minutes===null));
 app.setupLeague('IND_1_super-league');
 assert.equal(app.roster().length,28);
});
test('Acceso a módulo por evento de interfaz y navegación al dosier',()=>{
 const {el,app}=boot();
 const click=el('workspaceContent').events.click;
 assert.equal(typeof click,'function');
 click({target:{closest(selector){
  if(selector==='[data-nav]')return {dataset:{nav:'rival'}};return null;
 }}});
 assert.equal(app.state.view,'rival');
 assert.match(el('workspaceContent').innerHTML,/Cuaderno de observación/);
 app.setView('dossier');
 assert.match(el('workspaceContent').innerHTML,/Dosier profesional de partido/);
});

test('El sistema genera automáticamente un DAFO para Mumbai sin observaciones escritas',()=>{
 const {app,el}=boot();
 app.setupLeague('IND_1_super-league');
 app.chooseTeam('FC GOA');
 app.state.opponent='Mumbai City FC';
 const report=app.getAutomaticDAFO();
 assert.equal(report.rival,'Mumbai City FC');
 assert.equal(report.quality.hasAdvanced,true);
 assert.equal(report.advanced.xg,7.94);
 assert.equal(report.quality.videoReviewed,false);
 assert.equal(report.quality.officialContext,true);
 for(const key of ['fortalezas','debilidades','oportunidades','amenazas'])assert.ok(report.sections[key].length>=1,key);
 assert.match(report.sections.debilidades.map(x=>x.title).join(','),/Conversión por debajo de los goles esperados/);
 assert.match(report.sections.amenazas.map(x=>x.title).join(','),/Peligro latente/);
 app.setView('dafo');
 const screen=el('workspaceContent').innerHTML;
 assert.match(screen,/FORTALEZAS/);
 assert.match(screen,/OrcaScore/);
 assert.match(screen,/Qué preparar/);
 assert.doesNotMatch(screen,/No se pudo generar el DAFO/);
 const exported=app.dossierData();
 assert.equal(exported.automatic_dafo.advanced.xg,7.94);
 assert.match(app.renderDossier(),/DAFO automático del rival/);
});
test('En LaLiga se incorporan xG de tercero sin inventar secuencias de vídeo',()=>{
 const {app,el}=boot();
 app.state.opponent='RC Deportivo'; // Este caso valida específicamente la captura del Deportivo, no un rival próximo predefinido.
 app.setView('dafo');
 const data=app.getAutomaticDAFO();
 assert.equal(data.quality.hasAdvanced,true);
 assert.equal(data.advanced.xg,15.9);
 assert.equal(data.quality.videoReviewed,false);
 assert.match(el('workspaceContent').innerHTML,/Incluye xG y posesión/);
 assert.match(el('workspaceContent').innerHTML,/OrcaScore/);
 assert.doesNotMatch(el('workspaceContent').innerHTML,/7,94 xG/);
});
