/* Synthetic fixture for automated QA. NOT professional event data. */
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const demo=path.join(__dirname,'..','csu-demo');
function read(name){return fs.readFileSync(path.join(demo,'assets',name),'utf8')}
function bundle(name,key){return JSON.parse(read(name).match(new RegExp('window\\.'+key+'=(\\{[\\s\\S]+\\});\\s*$'))[1])}
function boot(eventing){
 const win={__fa360CaseStudy:eventing,__fa360BundledLeagueCSV:bundle('csu4-bundle-leagues.js','__fa360BundledLeagueCSV'),__fa360BundledRosterCSV:bundle('csu4-bundle-rosters.js','__fa360BundledRosterCSV'),scrollTo(){},print(){}};
 class El{constructor(){this.value='';this.innerHTML='';this.textContent='';this.dataset={};this.events={};}addEventListener(n,f){this.events[n]=f;}setAttribute(){}}
 const elements=new Map();const get=id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id)};
 const doc={getElementById:get,querySelectorAll:()=>[],querySelector:()=>null,createElement:()=>new El()};
 const js=read('centro-mando.js'),end='start();\n})();';assert.ok(js.endsWith(end));
 const injected=js.slice(0,-end.length)+'start();\nreturn {state,setView,renderEventing,attachEvent,phaseNote,dossierData,dossierSheet,caseMatchesContext};\n})();';
 const api=new Function('window','document','localStorage','alert','return '+injected.replace(/^\/\*[\s\S]*?\*\/\s*/,''))(win,doc,{getItem(){return null},setItem(){}},()=>{});
 return {api,get};
}
const fake={
 schema:'FA360-test-only',match:{competition:'Test league',date:'2026-12-05',home_team:'FC Goa',away_team:'Mumbai City FC',official_matchcentre:'https://example.com/match'},
 capture:{match_status:'FT',last_check_madrid:'2026-12-05T15:00:00+01:00'},
 data_quality:{observations:'Provider-reported synthetic test, not verified by video'},
 score_snapshots:[{match_status:'FT',home_score:2,away_score:0}],
 events:[
  {id:'test1',period:2,minute:76,match_minute:76,event_type:'goal',team:'FC Goa',player:'Test A',source:'QA provider',source_url:'https://example.com/e1',verification:'provider_reported_not_video_verified',video_offset_seconds:null},
  {id:'test2',period:2,minute:'90+3',match_minute:'90+3',event_type:'goal',team:'FC Goa',player:'Test B',source:'QA provider',source_url:'https://example.com/e2',verification:'provider_reported_not_video_verified',video_offset_seconds:null}
 ]
};
test('Banco de eventos muestra datos de proveedor sin inventar vídeo',()=>{
 const {api,get}=boot(fake);api.setView('eventing');
 const html=get('workspaceContent').innerHTML;
 assert.match(html,/2 eventos reportados|Eventos recopilados/);
 assert.match(html,/Sin enlace temporal de vídeo/);
 assert.match(html,/Verificación|Estado de verificación/);
 assert.match(html,/Referenciar en análisis/);
 assert.doesNotMatch(html,/NaN|Infinity|No se ha podido iniciar la demo/);
});
test('Un evento referenciado inicia nota pendiente, no hallazgo táctico contrastado',()=>{
 const {api}=boot(fake);api.attachEvent(0);
 assert.equal(api.state.league,'IND_1_super-league');
 assert.equal(api.state.team,'FC GOA');
 assert.equal(api.state.opponent,'Mumbai City FC');
 assert.equal(api.state.view,'rival');
 const note=api.phaseNote('conbalon');
 assert.equal(note.status,'pendiente');
 assert.match(note.text,/minuto 76/);
 assert.match(note.source,/https:\/\/example.com\/e1/);
 const sheet=api.dossierSheet();
 assert.match(sheet,/Registro de eventos del partido/);
 assert.match(sheet,/Criterio de entrega/);
 assert.match(JSON.stringify(api.dossierData()),/provider_reported_not_video_verified/);
});
