/* FOOTBALL ANALYSIS 360° | Centro de Mando CSU 4
   Datos: CSV públicos de resultados (open-matchday, 05/12/2026) y plantillas descriptivas con fuente.
   Uso académico. Nunca inferir sistemas tácticos, métricas avanzadas o conclusiones no verificadas. */
(()=>{
"use strict";
const BRIDGE=window.FA360WarehouseBridge;
const SNAP=BRIDGE?.madridDate()||new Date().toISOString().slice(0,10);
const sharedAtStart=BRIDGE?.readContext()||null;
const sourceInfo=new Map();
const fetchTokens=new Map();
const LEAGUES=[
{id:"ESP_1_la-liga",name:"LaLiga EA SPORTS",country:"España",short:"LaLiga"},
{id:"ESP_2_segunda-division",name:"LaLiga Hypermotion",country:"España",short:"Segunda"},
{id:"ENG_1_premier-league",name:"Premier League",country:"Inglaterra",short:"Premier"},
{id:"GER_1_bundesliga",name:"Bundesliga",country:"Alemania",short:"Bundesliga"},
{id:"ITA_1_serie-a",name:"Serie A",country:"Italia",short:"Serie A"},
{id:"FRA_1_ligue-1",name:"Ligue 1",country:"Francia",short:"Ligue 1"},
{id:"IND_1_super-league",name:"Indian Super League",country:"India",short:"ISL India"}
];
const SQUADS={
"ESP_1_la-liga|R. Racing Club":"racing-plantilla-oficial.csv",
"ESP_1_la-liga|FC Barcelona":"barcelona-plantilla-oficial.csv",
"ESP_1_la-liga|Real Madrid":"real-madrid-plantilla-oficial.csv",
"ESP_1_la-liga|Atlético de Madrid":"atletico-plantilla-oficial.csv",
"ESP_1_la-liga|Athletic Club":"athletic-plantilla-oficial.csv",
"ESP_1_la-liga|Real Betis":"betis-plantilla-oficial.csv",
"ESP_1_la-liga|RC Deportivo":"deportivo-plantilla-oficial.csv",
"ESP_1_la-liga|Málaga CF":"malaga-plantilla-oficial.csv",
"IND_1_super-league|FC GOA":"goa-plantilla-publicada.csv"
};
const ALIASES={"FRA_1_ligue-1":{"Stade Rennais":"Stade Rennais FC"}};
const PHASES=[
{id:"conbalon",title:"Momentos con balón",label:"Inicio · Desarrollo · Finalización",prompt:"¿Cómo inicia, progresa y termina sus posesiones? Registrar alturas, estructuras y ejemplos con minuto de vídeo."},
{id:"sinbalon",title:"Momentos sin balón",label:"Bloque alto · Medio · Bajo",prompt:"¿Dónde orienta la presión? ¿Qué zonas protege? Observar alturas, coberturas y comportamiento de líneas."},
{id:"perdida",title:"Transición ataque-defensa",label:"Presión · Repliegue",prompt:"¿Qué hace inmediatamente después de perder el balón? Distinguir presión tras pérdida y reorganización."},
{id:"recuperacion",title:"Transición defensa-ataque",label:"Salida · Progresión",prompt:"¿Cómo aprovecha la recuperación? Revisar primer pase, apoyos y ocupación del espacio."},
{id:"abp",title:"Acciones a balón parado",label:"ABP a favor · En contra",prompt:"Separar córner, faltas y saques. Identificar responsabilidades y trayectorias con fotogramas."}
];
const $=id=>document.getElementById(id);
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clean=x=>String(x||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const toNumber=x=>x===undefined||x===null||String(x).trim()===""?null:Number.isFinite(Number(String(x).replace(",",".")))?Number(String(x).replace(",",".")):null;
const fmt=x=>x===null||x===undefined||!Number.isFinite(x)?"—":Number.isInteger(x)?String(x):x.toFixed(2).replace(".",",");
const pct=(x,den)=>den>0?Math.round(100*x/den):0;
function parseCSV(input){
 const lines=[];let row=[],cell="",quoted=false;const s=String(input||"");
 for(let i=0;i<s.length;i++){const c=s[i];if(c==='"'&&quoted&&s[i+1]==='"'){cell+='"';i++;continue}
  if(c==='"'){quoted=!quoted;continue}
  if(c===','&&!quoted){row.push(cell);cell="";continue}
  if((c==="\r"||c==="\n")&&!quoted){if(c==="\r"&&s[i+1]==="\n")i++;row.push(cell);if(row.some(v=>v!==""))lines.push(row);row=[];cell="";continue}
  cell+=c}
 if(cell||row.length){row.push(cell);lines.push(row)}
 const fields=(lines.shift()||[]).map((v,i)=>i===0?v.replace(/^\uFEFF/,""):v);
 return lines.map(r=>Object.fromEntries(fields.map((f,i)=>[f,r[i]??""])));
}
const rawLeagues=window.__fa360BundledLeagueCSV||{};
const rawRosters=window.__fa360BundledRosterCSV||{};
const cache=new Map(),rosterCache=new Map();
const state={league:"ESP_1_la-liga",team:"",opponent:"",view:"inicio",playerSearch:"",position:"",compareTeam:"",compareA:"",compareB:"",notes:{},selectedPlayer:"",imported:[],info:"",eventLog:window.__fa360CaseStudy||null,eventFilter:"all",eventShowAll:false};
try{const saved=localStorage.getItem("fa360_csu4_pro_notes");if(saved){const o=JSON.parse(saved);if(o&&typeof o==="object"&&!Array.isArray(o))state.notes=o}}catch(e){}
const currentLeague=()=>LEAGUES.find(l=>l.id===state.league)||LEAGUES[0];
function leagueData(id=state.league){
 if(cache.has(id))return cache.get(id);
 const root="datos-publicos/"+id;
 const results=rawLeagues[root+".csv"],fixture=rawLeagues[root+"-calendario.csv"];
 if(!results||!fixture)throw Error("Falta CSV de competición "+id);
 const normalize=row=>{const a=ALIASES[id]||{};return {...row,home:a[row.home]||row.home,away:a[row.away]||row.away}};
 const r=parseCSV(results).filter(x=>x.home&&x.away).map(normalize);
 const f=parseCSV(fixture).filter(x=>x.home&&x.away).map(normalize);
 const clubs=[...new Set([...r,...f].flatMap(x=>[x.home,x.away]))].sort((a,b)=>a.localeCompare(b,"es"));
 const out={results:r,fixtures:f,teams:clubs};cache.set(id,out);return out;
}
function roster(team=state.team){
 const key=state.league+"|"+team,file=SQUADS[key],c=state.imported.filter(p=>clean(p.team)===clean(team));
 if(!file)return c;
 if(!rosterCache.has(key)){
  const s=rawRosters["datos-publicos/"+file]||"";
  const parsed=parseCSV(s).filter(p=>p.jugador&&p.equipo).map((p,i)=>({
    id:key+"-"+i,name:p.jugador,team:p.equipo,position:p.posicion||"Sin demarcación",dorsal:p.dorsal||"",age:toNumber(p.edad),minutes:toNumber(p.minutos),goals:toNumber(p.goles),assists:toNumber(p.asistencias),matches:toNumber(p.partidos),season:p.temporada||"Sin confirmar",source:p.fuente||"",scope:p.alcance_estadistico||"Información descriptiva",kind:"oficial"
  }));
  rosterCache.set(key,parsed);
 }
 return [...c,...rosterCache.get(key).filter(x=>!c.some(y=>clean(y.name)===clean(x.name)))];
}
function matchesFor(team){return leagueData().results.filter(r=>r.home===team||r.away===team).sort((a,b)=>b.date.localeCompare(a.date))}
function fixturesFor(team){return leagueData().fixtures.filter(r=>r.home===team||r.away===team).sort((a,b)=>a.date.localeCompare(b.date))}
function nextFor(team){return fixturesFor(team).find(r=>BRIDGE?.isUpcoming(r,leagueData().results,SNAP)??(r.date>SNAP))||null}
function duelFixture(){return leagueData().fixtures.filter(r=>(BRIDGE?.isUpcoming(r,leagueData().results,SNAP)??(r.date>SNAP))&&((r.home===state.team&&r.away===state.opponent)||(r.home===state.opponent&&r.away===state.team))).sort((a,b)=>a.date.localeCompare(b.date))[0]||null}
function matchScore(r,team){return r.home===team?[toNumber(r.ft_home),toNumber(r.ft_away)]:[toNumber(r.ft_away),toNumber(r.ft_home)]}
function summary(team,subset=null){
 const rows=(subset||leagueData().results).filter(r=>r.home===team||r.away===team);
 const a={team,p:0,w:0,d:0,l:0,gf:0,ga:0,pts:0,shots:0,shotsN:0,target:0,targetN:0,corners:0,cornersN:0,fouls:0,foulsN:0,shotsAgainst:0,shotsAgainstN:0,targetAgainst:0,targetAgainstN:0,cornersAgainst:0,cornersAgainstN:0};
 for(const r of rows){
  const [gf,ga]=matchScore(r,team);if(gf===null||ga===null)continue;
  a.p++;a.gf+=gf;a.ga+=ga;if(gf>ga)a.w++;else if(gf===ga)a.d++;else a.l++;
  const home=r.home===team;for(const [field,fieldInCsv] of [["shots","shots"],["target","target"],["corners","corners"],["fouls","fouls"]]){
   const n=toNumber(r[(home?"home_":"away_")+fieldInCsv]);if(n!==null){a[field]+=n;a[field+"N"]++}
   if(["shots","target","corners"].includes(field)){const against=toNumber(r[(home?"away_":"home_")+fieldInCsv]);if(against!==null){a[field+"Against"]+=against;a[field+"AgainstN"]++}}
  }
 }
 a.pts=3*a.w+a.d;a.ppg=a.p?a.pts/a.p:null;a.gf90=a.p?a.gf/a.p:null;a.ga90=a.p?a.ga/a.p:null;
 for(const f of ["shots","target","corners","fouls"])a[f+"Avg"]=a[f+"N"]?a[f]/a[f+"N"]:null;
 for(const f of ["shots","target","corners"])a[f+"AgainstAvg"]=a[f+"AgainstN"]?a[f+"Against"]/a[f+"AgainstN"]:null;
 return a;
}
function leaderboard(){return leagueData().teams.map(team=>summary(team)).sort((a,b)=>b.pts-a.pts||(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf)}
function leagueRank(team){return leaderboard().findIndex(r=>r.team===team)+1}
function recent5(team){return matchesFor(team).slice(0,5).reverse()}
function resultDots(team){
 const rows=recent5(team);if(!rows.length)return '<p class="muted small">Sin resultados en la copia.</p>';
 return '<div class="form-strip">'+rows.map(r=>{const [f,a]=matchScore(r,team);const code=f>a?"w":f===a?"d":"l";const text=code==="w"?"V":code==="d"?"E":"D";
 return '<span class="minidot '+code+'" title="'+esc(r.date+" · "+r.home+" "+r.ft_home+"-"+r.ft_away+" "+r.away)+'">'+text+'</span>'}).join("")+'</div>';
}
function noteKey(){return [state.league,state.team,state.opponent||"-"].join("|")}
function getNotes(){return state.notes[noteKey()]||{}}
function writeNote(phase,patch){const key=noteKey();const own=state.notes[key]||{};state.notes[key]={...own,[phase]:{...own[phase],...patch}};try{localStorage.setItem("fa360_csu4_pro_notes",JSON.stringify(state.notes))}catch(e){state.info="El navegador no ha permitido almacenar las notas; expórtalas al dosier."}}
function phaseNote(id){return getNotes()[id]||{text:"",source:"",status:"pendiente"}}
function noteProgress(){const x=PHASES.map(p=>phaseNote(p.id));return {withText:x.filter(n=>(n.text||"").trim()).length,withSource:x.filter(n=>(n.source||"").trim()).length,withDecision:x.filter(n=>(n.action||"").trim()).length,contrasted:x.filter(n=>n.status==="contrastado").length}}
function badge(text,style="neutral"){return '<span class="tag '+style+'">'+esc(text)+'</span>'}
function renderSelect(id,items,selected,empty){const el=$(id);if(!el)return;el.innerHTML=(empty?'<option value="">'+esc(empty)+'</option>':"")+items.map(t=>'<option value="'+esc(t)+'"'+(selected===t?' selected':'')+'>'+esc(t)+'</option>').join("");el.value=selected}
function setupLeague(id){
 if(!LEAGUES.some(x=>x.id===id))return;
 state.league=id;const teams=leagueData().teams;
 const preferred=id==="ESP_1_la-liga"?"R. Racing Club":id==="IND_1_super-league"?"FC GOA":"";
 state.team=teams.includes(sharedAtStart?.team)&&sharedAtStart?.league===id?sharedAtStart.team:teams.includes(preferred)?preferred:teams[0]||"";
 const f=nextFor(state.team);state.opponent=teams.includes(sharedAtStart?.opponent)&&sharedAtStart.opponent!==state.team&&sharedAtStart.league===id?sharedAtStart.opponent:f?(f.home===state.team?f.away:f.home):"";
 state.compareTeam=state.team;state.selectedPlayer="";state.compareA="";state.compareB="";state.position="";state.playerSearch="";
 syncSelectors();render();persistContext();
}
function chooseTeam(team){
 if(!leagueData().teams.includes(team))return;
 state.team=team;const f=nextFor(team);state.opponent=f?(f.home===team?f.away:f.home):"";
 state.compareTeam=team;state.selectedPlayer="";state.compareA="";state.compareB="";state.position="";state.playerSearch="";
 syncSelectors();render();persistContext();
}
function persistContext(){BRIDGE?.saveContext({league:state.league,team:state.team,opponent:state.opponent,view:state.view});}
async function hydrateWarehouse(id){
 if(!BRIDGE)return;
 const token=Symbol(id);fetchTokens.set(id,token);
 try{
  const data=await BRIDGE.fetchLeague(id);
  if(fetchTokens.get(id)!==token)return;
  cache.set(id,{results:data.results,fixtures:data.fixtures,teams:data.teams});
  sourceInfo.set(id,{provider:data.provider,date:data.updated_at});
  if(id!==state.league)return;
  const teams=leagueData().teams;
  if(!teams.includes(state.team))state.team=teams[0]||"";
  if(!teams.includes(state.opponent)||state.opponent===state.team){const next=nextFor(state.team);state.opponent=next?(next.home===state.team?next.away:next.home):"";}
  syncSelectors();render();persistContext();
 }catch(err){if(id===state.league){state.info="No se pudo consultar data/weekly ("+err.message+"). Se conserva la copia académica.";render();}}
}
function syncSelectors(){
 renderSelect("leagueSelect",LEAGUES.map(x=>x.name),currentLeague().name);
 const select=$("leagueSelect");select.innerHTML=LEAGUES.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===state.league?' selected':'')+'>'+esc(x.country+" · "+x.name)+'</option>').join("");select.value=state.league;
 renderSelect("teamSelect",leagueData().teams,state.team);
 renderSelect("opponentSelect",leagueData().teams.filter(t=>t!==state.team),state.opponent,"Elegir rival");
}
function fixtureMarkup(f){
 if(!f)return 'No hay un enfrentamiento futuro entre ambos en la copia de calendario.';
 return 'Registrado en calendario: '+esc(f.date.slice(8,10)+"/"+f.date.slice(5,7)+"/"+f.date.slice(0,4))+(f.time?" · "+esc(f.time):"")+' · '+esc(f.home)+' vs '+esc(f.away);
}
function sharedMeta(){
 const info=sourceInfo.get(state.league);const pending=leagueData().fixtures.filter(f=>BRIDGE?.fixtureStatus(f,leagueData().results,SNAP)==="result-pending");return badge(currentLeague().name,"ink")+badge("Temporada 2026/27")+(info?badge("Almacén: "+info.date,"good"):badge("Copia local: 05/12/2026","warn"))+(pending.length?badge(pending.length+" partidos pasados sin marcador","warn"):"");
}
function hero(){
 const a=summary(state.team),b=summary(state.opponent),f=duelFixture(),rankA=leagueRank(state.team),rankB=leagueRank(state.opponent);
 const finalResult=caseMatchesContext()?state.eventLog?.score_snapshots?.at(-1):null;
 return '<div class="hero"><div><div class="eyebrow">'+esc(currentLeague().country+' · '+currentLeague().name+' / 2026–27')+'</div><div class="hero-vs"><span class="club">'+esc(state.team)+'</span><span class="vs">VS</span><span class="club">'+esc(state.opponent||"Selecciona rival")+'</span></div><div class="hero-meta">Tabla de muestra: <strong>'+rankA+'/'+leagueData().teams.length+'</strong> · '+esc(state.team)+' <span style="color:#ffdc89">|</span> <strong>'+(rankB||"—")+'/'+leagueData().teams.length+'</strong> · '+esc(state.opponent||"—")+'</div><p>Contexto competitivo basado en partidos registrados. Cualquier conclusión táctica deberá contrastarse con secuencias de vídeo o informes del analista.</p><div class="btn-row" style="margin-top:20px"><button class="btn gold" data-nav="rival">Abrir análisis del rival ↗</button><button class="btn ghost" data-nav="analytics">Comparar rendimiento</button></div></div><div class="hero-side"><span class="event-label">CONTEXTO DE PARTIDO</span><div class="event-big">'+(finalResult&&finalResult.match_status==="FT"?"FINAL "+esc(finalResult.home_score+" – "+finalResult.away_score):f?esc(f.date.slice(8,10)+"/"+f.date.slice(5,7)+"/2026"):"Sin fecha registrada")+'</div><div class="event-data">'+(f?esc(f.home)+" · "+esc(f.away)+'<br>'+(f.time?esc(f.time)+" · ":"")+'Horario indicado en la copia de calendario':'Selecciona otro rival para consultar un posible encuentro')+'</div><span class="chip dark">Sincronización en directo: no activada</span></div></div>';
}
function metric(label,value,sub){return '<div class="metric"><div class="mlabel">'+esc(label)+'</div><div class="mval">'+fmt(value)+'</div><div class="msub">'+esc(sub)+'</div></div>'}
function scorecards(){
 const a=summary(state.team),b=summary(state.opponent);
 return '<div class="grid grid-4">'+metric("Puntos / partido",a.ppg,"Rival: "+fmt(b.ppg)+" · muestra de "+a.p+" PJ")+metric("Goles a favor / partido",a.gf90,"Rival: "+fmt(b.gf90)+" · solo resultados")+metric("Goles encajados / partido",a.ga90,"Rival: "+fmt(b.ga90)+" · menos puede ser mejor")+metric("Partidos en la muestra",a.p,"Rival: "+b.p+" · clasificación no oficial")+'</div>';
}
function dualBar(label,a,b,explainer="",lower=false){
 const has=a!==null&&b!==null&&Number.isFinite(a)&&Number.isFinite(b);const value=has?(a+b||1):1,share=has?Math.round(100*a/value):50;
 return '<div class="comp-row"><div class="comp-title"><span>'+esc(label)+'</span><span>'+esc(explainer)+(lower?' · menos es mejor':'')+'</span></div>'+(has?'<div class="comp-bars"><span class="comp-number">'+fmt(a)+'</span><div class="dual"><span style="width:'+share+'%"></span><span style="width:'+(100-share)+'%"></span></div><span class="comp-number right">'+fmt(b)+'</span></div>':'<div class="stat-empty">No hay cobertura suficiente para comparar esta métrica.</div>')+'</div>';
}
function comparison(){
 const a=summary(state.team),b=summary(state.opponent);
 return '<div class="legend"><span class="key"><i class="dot blue"></i>'+esc(state.team)+'</span><span class="key"><i class="dot gold"></i>'+esc(state.opponent)+'</span></div>'+
 dualBar("Puntos por partido",a.ppg,b.ppg,"Puntos / PJ")+dualBar("Goles a favor",a.gf90,b.gf90,"Goles / PJ")+dualBar("Goles encajados",a.ga90,b.ga90,"Goles / PJ",true)+dualBar("Tiros",a.shotsAvg,b.shotsAvg,"Disponibilidad parcial");
}
function leagueContext(){
 const rank=leaderboard(),place=rank.findIndex(x=>x.team===state.team),a=summary(state.team),prev=rank[Math.max(0,place-1)],next=rank[Math.min(rank.length-1,place+1)];
 return '<div class="section-title"><h2>Contexto de competición</h2><p>Posición calculada sobre una muestra incompleta</p></div><div class="panel"><div class="grid grid-3">'+
 metric("Posición en muestra",place+1,"de "+rank.length+" equipos")+
 metric("Balance",a.w,"Victorias · "+a.d+" empates · "+a.l+" derrotas")+
 metric("Diferencia de goles",a.gf-a.ga,a.gf+" GF / "+a.ga+" GC")+'</div><p class="muted tiny" style="margin:15px 0 0">Club anterior en la tabla: '+esc(prev.team)+' · club siguiente: '+esc(next.team)+'. No constituye clasificación oficial de la liga.</p></div>';
}
function matchLog(team,count=6){
 const r=matchesFor(team).slice(0,count);
 if(!r.length)return '<div class="outline">No constan resultados para este equipo en el CSV importado.</div>';
 return '<div class="table-box"><table class="data-table"><thead><tr><th>Fecha</th><th>Partido</th><th>Resultado</th><th>Nota</th></tr></thead><tbody>'+r.map(x=>{const [gf,ga]=matchScore(x,team),result=gf>ga?"Victoria":gf===ga?"Empate":"Derrota";return '<tr><td>'+esc(x.date.slice(8,10)+"/"+x.date.slice(5,7))+'</td><td>'+esc(x.home+' – '+x.away)+'</td><td><strong>'+esc(x.ft_home+' – '+x.ft_away)+'</strong></td><td>'+esc(result)+'</td></tr>'}).join("")+'</tbody></table></div>';
}
function questions(){
 const a=summary(state.team),b=summary(state.opponent),last=recent5(state.opponent);
 const recentGF=last.reduce((t,r)=>t+(matchScore(r,state.opponent)[0]||0),0);
 const lastNum=last.length;
 const items=[
 {phase:"sinbalon",label:"PROTECCIÓN DEL ÁREA",signal:"El rival ha marcado "+fmt(b.gf90)+" goles por partido en "+b.p+" resultados.",q:"¿Qué patrones producen sus situaciones de gol y cómo podemos limitar esos accesos?"},
 {phase:"conbalon",label:"ESPACIOS PARA PROGRESAR",signal:fmt(b.ga90)+" goles encajados por partido en la muestra del rival.",q:"¿Cuándo aparecen espacios para progresar o finalizar? Revisar secuencias de pérdidas y defensa de área."},
 {phase:"perdida",label:"REACCIÓN EN TRANSICIÓN",signal: "En los últimos "+lastNum+" resultados disponibles, el rival registró "+recentGF+" goles a favor.",q:"¿Qué ocurre en los primeros segundos tras cada recuperación o pérdida? Localizar y etiquetar acciones de vídeo."}
 ];
 return items.map((item,i)=>({...item,id:"q"+i}));
}
function questionsHTML(){
 return questions().map((q,i)=>'<div class="question"><div class="qnum">0'+(i+1)+'</div><div style="min-width:0;flex:1"><h4>'+esc(q.label)+'</h4><p><strong>Señal:</strong> '+esc(q.signal)+'</p><p><strong>Pregunta de vídeo:</strong> '+esc(q.q)+'</p><div class="btn-row">'+badge("Hipótesis por contrastar","warn")+'<button type="button" class="btn soft small" data-addnote="'+esc(q.phase)+'" data-q="'+i+'">Llevar al cuaderno ↗</button></div></div></div>').join("");
}
function progressSteps(){
 const pr=noteProgress();const steps=[
 ["01","CONTEXTO","Datos de competición", "inicio"],
 ["02","OBSERVACIÓN",pr.withText+"/5 áreas anotadas", "rival"],
 ["03","CONTRASTE",pr.contrasted+"/5 áreas contrastadas","analytics"],
 ["04","DECISIÓN","Dosier exportable","dossier"]
 ];
 return '<div class="step-row">'+steps.map(s=>'<button type="button" class="step" data-nav="'+s[3]+'"><span class="step-index">FA360 / '+s[0]+'</span><strong>'+s[1]+'</strong><span class="status">'+esc(s[2])+'</span></button>').join("")+'</div>';
}

function getAutomaticDAFO(){
 if(!window.FA360AutoDAFO?.generate)return null;
 try{return window.FA360AutoDAFO.generate({
  leagueId:state.league,own:state.team,opponent:state.opponent,
  statsOwn:summary(state.team),statsOpp:summary(state.opponent),leagueStats:leaderboard(),
  advancedSnapshot:window.__fa360AdvancedSnapshots?.[state.league]||null,
  events:caseMatchesContext()?state.eventLog:null
 })}catch(e){state.info=e.message;return null}
}
function autoDafoQuadrant(rows,kind,brief){
 const names={fortalezas:"FORTALEZAS",debilidades:"DEBILIDADES",oportunidades:"OPORTUNIDADES",amenazas:"AMENAZAS"};
 return '<article class="dafo-quadrant '+kind+'"><div class="dafo-head"><h3>'+names[kind]+'</h3>'+badge(rows.length+' señales')+'</div><div class="dafo-items">'+rows.slice(0,brief?2:12).map(x=>{
  const link=safeExternal(x.source?.url);
  return '<div class="dafo-item">'+badge(x.certainty||"indicio",x.certainty==="dato oficial"?"good":"warn")+' '+badge(x.priority==="alta"?"Prioridad alta":x.priority==="media"?"Prioridad media":"Datos insuficientes")+
   '<h4>'+esc(x.title)+'</h4><p class="fact">'+esc(x.evidence)+'</p><p><strong>Interpretación:</strong> '+esc(x.interpretation)+'</p><p class="decision"><strong>Qué preparar:</strong> '+esc(x.action)+'</p>'+
   '<p class="source">Fuente: '+(link?'<a target="_blank" rel="noopener noreferrer" href="'+esc(link)+'">'+esc(x.source.provider)+' ↗</a>':esc(x.source?.provider||"No identificada"))+' · '+esc(x.source?.asOf||"Fecha de origen pendiente")+' · vídeo no contrastado</p></div>'
 }).join("")+'</div></article>'
}
function autoDafoMarkup(brief=false,forPrint=false){
 const r=getAutomaticDAFO();if(!r)return '<div class="panel"><h3>Informe DAFO no disponible</h3><p>'+esc(state.info||"No hay datos verificables.")+'</p></div>';
 const cats=["fortalezas","debilidades","oportunidades","amenazas"];
 const head='<div class="dafo-lead"><div class="eyebrow" style="color:#ffdc81">EVALUACIÓN DEL RIVAL · DAFO GENERADO SIN INTRODUCIR DATOS MANUALES</div>'+
  '<h2>'+esc(r.rival)+'</h2><p>El sistema genera señales, lectura táctica condicionada y recomendaciones a partir de estadísticas con fuente. No afirma haber visto los partidos: las estructuras, presión, desmarques y ABP requieren análisis audiovisual.</p>'+
  '<div class="dafo-quality">'+badge(r.quality.hasAdvanced?"Incluye xG y posesión":"Resultados y estadísticas básicas")+badge(r.quality.officialContext?"Balance oficial":"Muestra incompleta")+badge("Vídeo pendiente")+badge("Corte de datos: "+r.dataDate)+'</div></div>';
 const quadrants='<div class="dafo-grid">'+cats.map(key=>autoDafoQuadrant(r.sections[key],key,brief)).join("")+'</div>';
 if(brief)return '<section class="section"><div class="section-title"><h2>DAFO automático del rival</h2><p>Elaborado desde fuentes de datos</p></div>'+head+quadrants+(forPrint?"":'<div class="btn-row" style="margin-top:12px"><button class="btn gold" data-nav="dafo">Ver análisis táctico completo ↗</button></div>')+'</section>';
 const recommendations='<section class="section"><div class="section-title"><h2>Recomendaciones para el plan de partido</h2><p>Acciones propuestas por la herramienta, pendientes de contraste táctico</p></div>'+r.topRecommendations.map((x,i)=>'<div class="recommendation-row"><div class="priority-num">'+(i+1)+'</div><div><strong>'+esc(x.title)+'</strong><p>'+esc(x.category.toUpperCase())+' · '+esc(x.source)+' · vídeo no revisado</p></div></div>').join("")+'</section>';
 const phases='<section class="section"><div class="section-title"><h2>Comportamientos por momentos del juego</h2><p>Indicios frente a aspectos que requieren vídeo</p></div><div class="dafo-phases">'+r.phases.map(p=>'<article class="dafo-phase"><span class="eyebrow">'+esc(p.status)+'</span><h4>'+esc(p.name)+'</h4><p>'+esc(p.summary)+'</p><p class="verify">Verificación: '+esc(p.tacticalCheck)+'</p></article>').join("")+'</div></section>';
 const media=(window.__fa360AdvancedSnapshots?.[state.league]?.media||[]).filter(x=>!x.teams||x.teams.includes(state.opponent));
 const video=forPrint?"":'<section class="section"><div class="panel"><h3>Material de vídeo localizado</h3><p class="no-footage">Las fuentes de vídeo enlazadas no han sido procesadas por el sistema. No se asignan secuencias tácticas ni se producen clips sin análisis y permiso de uso.</p><div class="btn-row">'+media.filter(x=>safeExternal(x.url)).map(x=>'<a class="btn ghost small" href="'+esc(safeExternal(x.url))+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+' ↗</a>').join("")+'</div></div></section>';
 const links=forPrint?"":'<div class="btn-row" style="margin-top:12px"><button class="btn gold" data-nav="dossier">Generar dosier con este DAFO ↗</button><button class="btn ghost" data-export="json">Exportar resultados y DAFO</button></div>';
 return head+quadrants+recommendations+phases+video+links;
}
function renderDafo(){
 return '<div class="section-title"><h2>Diagnóstico táctico-estadístico automático</h2><p>'+esc(currentLeague().name)+' · '+esc(state.team)+' vs '+esc(state.opponent)+'</p></div>'+autoDafoMarkup();
}

function renderInicio(){
 const a=summary(state.team),b=summary(state.opponent);
 return hero()+autoDafoMarkup(true)+'<section class="section">'+scorecards()+'</section>'+
 '<section class="section"><div class="section-title"><h2>De la información a la decisión</h2><p>Itinerario de trabajo profesional</p></div>'+progressSteps()+'</section>'+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Radiografía comparativa</h2><p>Métricas / partido</p></div>'+comparison()+'<div class="story">Los resultados permiten priorizar qué observar, pero no demuestran un sistema de juego ni una debilidad táctica.</div></div>'+
 '<div class="panel"><div class="section-title"><h2>Forma reciente</h2><p>Últimos cinco partidos disponibles</p></div><div class="form-club"><strong>'+esc(state.team)+'</strong>'+badge(a.pts+" puntos muestra")+'</div>'+resultDots(state.team)+'<div class="separator"></div><div class="form-club"><strong>'+esc(state.opponent)+'</strong>'+badge(b.pts+" puntos muestra")+'</div>'+resultDots(state.opponent)+'<div class="btn-row" style="margin-top:22px"><button class="btn ghost small" data-nav="analytics">Ver resultados y tabla ↗</button></div></div></section>'+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Inteligencia aplicada</h2><p>Preguntas que orientan el videoanálisis</p></div>'+questionsHTML()+'</div><div class="panel"><div class="section-title"><h2>Últimos partidos: '+esc(state.opponent)+'</h2><p>Datos para decidir qué vídeo revisar</p></div>'+matchLog(state.opponent,6)+'<div class="btn-row" style="margin-top:17px"><button class="btn gold" data-nav="rival">Abrir ficha del rival</button></div></div></section>';
}
function pitchBoard(){
 return '<div class="heat"><svg class="pitch-svg" viewBox="0 0 600 370" role="img" aria-label="Campo táctico de referencia, no posicionamiento ni mapa de calor real"><defs><linearGradient id="pitchBg" x1="0" x2="1"><stop offset="0" stop-color="#0b394a"/><stop offset="1" stop-color="#0a3145"/></linearGradient></defs><rect width="600" height="370" fill="url(#pitchBg)"/><g stroke="#bce0dd" stroke-width="1.7" fill="none" opacity=".6"><rect x="36" y="24" width="528" height="322" rx="1"/><path d="M300 24V346"/><circle cx="300" cy="185" r="52"/><circle cx="300" cy="185" r="2" fill="#bce0dd"/><rect x="36" y="95" width="88" height="180"/><rect x="476" y="95" width="88" height="180"/><rect x="36" y="138" width="28" height="92"/><rect x="536" y="138" width="28" height="92"/><path d="M124 154A45 45 0 0 1 124 216M476 154A45 45 0 0 0 476 216"/></g><g stroke="#f8cb67" fill="#ffd47f" opacity=".9"><circle cx="112" cy="185" r="7"/><circle cx="300" cy="185" r="7"/><circle cx="488" cy="185" r="7"/></g><g font-family="system-ui,Arial" fill="#f3f5f6" text-anchor="middle" font-size="12" font-weight="700"><text x="112" y="167">INICIO</text><text x="300" y="167">PROGRESIÓN</text><text x="488" y="167">FINALIZACIÓN</text></g><text x="300" y="318" font-size="10" text-anchor="middle" fill="#f8c962">REFERENCIA METODOLÓGICA · NO ES TRACKING NI FORMACIÓN</text></svg><div class="pitch-cover"><strong>Tablero de observación</strong><p>Sirve para ordenar el registro de secuencias. No representa posiciones, mapas de calor, ni alineaciones de los equipos seleccionados.</p></div></div>';
}
function phaseForms(){
 return '<div class="grid grid-2">'+PHASES.map((p,i)=>{
 const n=phaseNote(p.id),status=n.status||"pendiente",statLabel=status==="contrastado"?"Contraste declarado":status==="observado"?"Observado":"Pendiente";
 const priority=n.priority||"sin-prioridad";
 return '<article class="phase-card"><div class="phase-head"><div><span class="eyebrow">MOMENTO '+String(i+1).padStart(2,"0")+'</span><h3>'+esc(p.title)+'</h3></div>'+badge(statLabel,status==="contrastado"?"good":status==="observado"?"neutral":"warn")+'</div><div class="phase-body">'+
  '<span class="tiny strong">'+esc(p.label)+'</span><p class="prompt">'+esc(p.prompt)+'</p>'+
  '<label for="phase-'+p.id+'">01 · Observación del analista</label>'+
  '<textarea data-note-text="'+p.id+'" id="phase-'+p.id+'" maxlength="3000" placeholder="Registra qué has observado. No deduzcas un comportamiento solo a partir del marcador.">'+esc(n.text||"")+'</textarea>'+
  '<label for="evidence-'+p.id+'" style="margin-top:13px">02 · Evidencia (partido, vídeo y minuto o fuente verificable)</label>'+
  '<input id="evidence-'+p.id+'" data-note-source="'+p.id+'" value="'+esc(n.source||"")+'" maxlength="350" placeholder="Ej.: partido FC Goa–X, vídeo autorizado, 24:10">'+
  '<label for="action-'+p.id+'" style="margin-top:13px">03 · Decisión / recomendación para el entrenador</label>'+
  '<textarea id="action-'+p.id+'" data-note-action="'+p.id+'" maxlength="2000" style="min-height:78px" placeholder="Acción concreta a entrenar o considerar. No se genera automáticamente.">'+esc(n.action||"")+'</textarea>'+
  '<div class="field2"><div><label for="priority-'+p.id+'">Prioridad de trabajo</label><select id="priority-'+p.id+'" data-note-priority="'+p.id+'">'+
  [["sin-prioridad","Sin asignar"],["alta","Alta"],["media","Media"],["baja","Baja"]].map(([value,label])=>'<option value="'+value+'"'+(priority===value?" selected":"")+'>'+label+'</option>').join("")+'</select></div>'+
  '<div><label for="status-'+p.id+'">Estado de revisión</label><select id="status-'+p.id+'" data-note-status="'+p.id+'">'+
  [["pendiente","Pendiente"],["observado","Observado"],["contrastado","Contrastado"]].map(([value,label])=>'<option value="'+value+'"'+(status===value?" selected":"")+'>'+label+'</option>').join("")+'</select></div></div>'+
  '<div class="phase-help">El contraste lo declara el analista. La plataforma exige texto y referencia, pero no puede verificar el contenido del vídeo por sí sola.</div>'+
  '</div></article>'}).join("")+'</div>';
}

function renderRival(){
 const h2h=leagueData().results.filter(r=>(r.home===state.team&&r.away===state.opponent)||(r.home===state.opponent&&r.away===state.team)).sort((a,b)=>b.date.localeCompare(a.date));
 const pr=noteProgress();
 return hero()+autoDafoMarkup(true)+'<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Hipótesis para validar</h2><p>Fuentes de resultados · sin inferir táctica</p></div>'+questionsHTML()+'</div><div>'+pitchBoard()+'</div></section>'+
 '<section class="section"><div class="section-title"><h2>Cuaderno de observación</h2><p>'+pr.withText+'/5 momentos anotados · '+pr.contrasted+'/5 contrastados</p></div>'+phaseForms()+'</section>'+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Enfrentamientos directos</h2><p>Copia de resultados 2026/27</p></div>'+(h2h.length?'<div class="table-box"><table class="data-table"><thead><tr><th>Fecha</th><th>Local</th><th>Resultado</th><th>Visitante</th></tr></thead><tbody>'+h2h.map(r=>'<tr><td>'+esc(r.date)+'</td><td>'+esc(r.home)+'</td><td>'+esc(r.ft_home+' – '+r.ft_away)+'</td><td>'+esc(r.away)+'</td></tr>').join("")+'</tbody></table></div>':'<div class="outline">No consta un enfrentamiento directo en la copia de resultados. No significa que nunca se hayan enfrentado.</div>')+'</div><div class="panel"><div class="section-title"><h2>Cerrar el análisis</h2></div><p class="muted small">Las observaciones se guardan en este navegador cuando es posible. Debes revisar su fuente antes de enviarlas a un cuerpo técnico.</p><div class="btn-row" style="margin-top:16px"><button class="btn gold" data-nav="dossier">Preparar dosier ↗</button><button class="btn ghost" data-export="json">Exportar observaciones (JSON)</button></div>'+badge("Datos externos distintos de observaciones propias","warn")+'</div></section>';
}
function trend(team){
 const rows=matchesFor(team).slice(0,8).reverse();
 if(!rows.length)return '<div class="outline">No hay resultados para graficar.</div>';
 const max=Math.max(2,...rows.flatMap(r=>matchScore(r,team).map(x=>x??0))),W=650,H=200,base=164,top=16,step=(W-40)/rows.length,bar=Math.min(20,step*.25);
 let svg='<svg viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Gráfico de goles a favor y en contra del equipo '+esc(team)+' en últimos ocho partidos" style="width:100%;height:auto;max-height:210px">';
 for(let n=0;n<=max;n++){const y=base-(base-top)*n/max;svg+='<line x1="22" y1="'+y+'" x2="630" y2="'+y+'" stroke="#e1e9f1" stroke-dasharray="4,4"/><text x="5" y="'+(y+3)+'" font-size="9" fill="#8a9bb0">'+n+'</text>'}
 rows.forEach((r,i)=>{
 const [gf,ga]=matchScore(r,team),x=22+(i+.5)*step,h1=(gf||0)/max*(base-top),h2=(ga||0)/max*(base-top);
 svg+='<rect x="'+(x-bar-2)+'" y="'+(base-h1)+'" width="'+bar+'" height="'+Math.max(h1,1)+'" rx="3" fill="#14617e"><title>'+esc(r.date+" · "+r.home+" "+r.ft_home+"-"+r.ft_away+" "+r.away)+'</title></rect>';
 svg+='<rect x="'+(x+2)+'" y="'+(base-h2)+'" width="'+bar+'" height="'+Math.max(h2,1)+'" rx="3" fill="#f9bd37"/><text x="'+x+'" y="185" text-anchor="middle" font-size="9" fill="#7489a3">'+esc(r.date.slice(8,10)+"/"+r.date.slice(5,7))+'</text>';
 });
 return svg+'</svg><div class="legend"><span class="key"><i class="dot blue"></i>Goles a favor</span><span class="key"><i class="dot gold"></i>Goles en contra</span><span>Últimos '+rows.length+' partidos de la muestra</span></div>';
}
function coverageCards(){
 const teams=[state.team,state.opponent],ind=[["Tiros","shotsN"],["Tiros a puerta","targetN"],["Córners","cornersN"]];
 return '<div class="grid grid-3">'+ind.map(([title,field])=>'<div class="panel"><span class="eyebrow">'+esc(title)+'</span>'+teams.map(team=>{const s=summary(team),n=s[field],r=pct(n,s.p);return '<div class="quality-track"><div style="flex:1;min-width:0"><div class="tiny strong">'+esc(team)+'</div><div class="track"><i style="width:'+r+'%"></i></div></div><span class="coverage-level">'+n+'/'+s.p+' · '+r+'%</span></div>'}).join("")+'</div>').join("")+'</div>';
}
function renderAnalytics(){
 const rows=leaderboard();
 return '<div class="section-title"><h2>Análisis contextual de rendimiento</h2><p>'+esc(currentLeague().name)+' · 2026/27 · muestra de '+leagueData().results.length+' resultados</p></div>'+scorecards()+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Comparativa de dos equipos</h2><p>Normalizado por partido cuando procede</p></div>'+comparison()+'</div><div class="panel"><div class="section-title"><h2>Tendencia reciente</h2><p>'+esc(state.team)+'</p></div>'+trend(state.team)+'</div></section>'+
 '<section class="section"><div class="section-title"><h2>Calidad del dato</h2><p>Porcentaje de partidos con el indicador presente</p></div>'+coverageCards()+'<p class="tiny muted" style="margin:10px 0">Las cifras sin cobertura se muestran como ausencia, no como cero. No se incluyen métricas de xG, presión, duelos ni GPS si el proveedor no las facilita.</p></section>'+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Tabla derivada de resultados</h2><p>No es clasificación oficial</p></div><div class="table-box"><table class="data-table"><thead><tr><th>#</th><th>Club</th><th>PJ</th><th>G</th><th>E</th><th>P</th><th>GF</th><th>GC</th><th>PTS</th></tr></thead><tbody>'+rows.map((r,i)=>'<tr class="'+(r.team===state.team||r.team===state.opponent?"selected":"")+'"><td>'+(i+1)+'</td><td>'+esc(r.team)+'</td><td>'+r.p+'</td><td>'+r.w+'</td><td>'+r.d+'</td><td>'+r.l+'</td><td>'+r.gf+'</td><td>'+r.ga+'</td><td><strong>'+r.pts+'</strong></td></tr>').join("")+'</tbody></table></div></div><div class="panel"><div class="section-title"><h2>Últimos resultados</h2><p>'+esc(state.team)+'</p></div>'+matchLog(state.team,9)+'<div class="story">Utiliza las series de resultados para orientar la revisión de partidos; cualquier explicación táctica sigue pendiente de vídeo.</div></div></section>';
}
function profileBadge(p){return p.minutes!==null&&p.goals!==null?badge("Rendimiento disponible","good"):badge("Solo identificación","warn")}
function scoutCards(){
 const all=roster(),s=clean(state.playerSearch);
 const selected=all.filter(p=>(!s||clean(p.name).includes(s))&&(!state.position||p.position===state.position));
 if(!all.length)return '<div class="outline">No hay plantilla de jugadores disponible para '+esc(state.team)+' en esta copia. Puedes cambiar a Racing, Barcelona, Madrid, Atlético, Athletic, Betis, Deportivo, Málaga o FC Goa. El club sí está disponible para análisis de equipo.</div>';
 if(!selected.length)return '<div class="outline">No hay jugadores que coincidan con los filtros seleccionados.</div>';
 return '<div class="scout-grid">'+selected.map(p=>'<button type="button" class="scout-card '+(state.selectedPlayer===p.id?"active":"")+'" data-player="'+esc(p.id)+'"><span class="avatar">'+esc(p.dorsal||p.name.trim().slice(0,2).toUpperCase())+'</span><span style="min-width:0"><span class="scout-name">'+esc(p.name)+'</span><span class="scout-role" style="display:block">'+esc(p.position)+'</span><span class="scout-stats"><span>'+esc(p.minutes===null?"Min s/d":fmt(p.minutes)+" min")+'</span><span>'+esc(p.goals===null?"Goles s/d":fmt(p.goals)+" goles")+'</span></span></span></button>').join("")+'</div>';
}
function profileDetail(){
 const p=roster().find(p=>p.id===state.selectedPlayer)||roster()[0];
 if(!p)return '<div class="outline">Selecciona un club con plantilla para consultar perfiles.</div>';
 const href=/^https:\/\//.test(p.source)?'<a href="'+esc(p.source)+'" target="_blank" rel="noopener noreferrer">Abrir fuente de la plantilla ↗</a>':'No hay enlace público de referencia';
 return '<div class="btn-row" style="justify-content:space-between"><div class="avatar" style="width:55px;height:55px;font-size:18px">'+esc(p.dorsal||"FA")+'</div>'+profileBadge(p)+'</div><h2 style="margin:13px 0 4px;line-height:1.15">'+esc(p.name)+'</h2><p class="muted small" style="margin:0">'+esc(p.position)+' · '+esc(p.team)+'</p><div class="grid grid-3" style="margin:20px 0">'+metric("Minutos",p.minutes,"De la fuente declarada")+metric("Goles",p.goals,"De la fuente declarada")+metric("Goles / 90",p.minutes>0&&p.goals!==null?p.goals*90/p.minutes:null,"Solo si hay minutos")+'</div><div class="story">Las fichas no incluyen valoraciones individuales, radar, mapa de calor ni atributos técnicos sin datos trazables.</div><p class="muted tiny">Temporada: '+esc(p.season)+'<br>Fuente: '+href+'</p>';
}
function playerSelect(id,value,team){
 const rows=roster(team);
 return '<select id="'+id+'" data-cmp="'+id+'" '+(!rows.length?'disabled':'')+'><option value="">'+(rows.length?'Elegir futbolista':'Sin fichas de jugadores')+'</option>'+rows.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===value?' selected':'')+'>'+esc(p.name)+' · '+esc(p.position)+'</option>').join("")+'</select>';
}
function selectedCompare(){
 const teamA=state.team,teamB=state.compareTeam||state.team,p=roster(teamA).find(x=>x.id===state.compareA),q=roster(teamB).find(x=>x.id===state.compareB);
 if(!p||!q)return '<div class="outline">Selecciona un jugador a cada lado. Los valores ausentes aparecerán como no disponibles y no se calcularán ratios por 90.</div>';
 if(p.id===q.id)return '<div class="outline">Selecciona dos futbolistas diferentes.</div>';
 const compatible=p.season===q.season&&p.source===q.source&&p.scope===q.scope&&p.minutes>0&&q.minutes>0&&p.kind==="oficial"&&q.kind==="oficial";
 const goalsP=compatible&&p.goals!==null?p.goals*90/p.minutes:null,goalsQ=compatible&&q.goals!==null?q.goals*90/q.minutes:null;
 const html=dualBar("Goles por 90",goalsP,goalsQ,compatible?"Mismo origen de datos":"Sin métricas comparables");
 return '<div class="section-title"><h2>'+esc(p.name)+' / '+esc(q.name)+'</h2></div><div class="grid grid-2">'+metric("Minutos A / Goles A",p.minutes,fmt(p.goals)+" goles · "+esc(teamA))+metric("Minutos B / Goles B",q.minutes,fmt(q.goals)+" goles · "+esc(teamB))+'</div><div style="margin-top:13px">'+html+'</div><p class="muted tiny">'+(compatible?"Mismo proveedor, temporada y alcance declarados; verificar metodología antes de inferir diferencias deportivas.":"Datos descriptivos de distinta procedencia o incompletos; se omiten ratios no homogéneos.")+'</p>';
}

const EVENT_LABELS={goal:"Gol",shot_on_target:"Remate a puerta",shot_off_target:"Remate fuera",shot_blocked:"Remate bloqueado",corner:"Saque de esquina",yellow_card:"Tarjeta amarilla",red_card:"Tarjeta roja",substitution:"Sustitución"};
function eventLabel(type){return EVENT_LABELS[type]||String(type||"Evento").replaceAll("_"," ")}
function eventMoment(e){return String(e.match_minute??e.minute??"—")}
function eventSort(a,b){
 const ma=Number(String(a.minute??0).split("+")[0])||0,mb=Number(String(b.minute??0).split("+")[0])||0;
 return ma-mb||(Number(a.period)||0)-(Number(b.period)||0);
}
function safeExternal(url){
 try{const u=new URL(String(url||""));return u.protocol==="https:"?u.toString():""}catch(e){return ""}
}
function caseEvents(){return Array.isArray(state.eventLog?.events)?state.eventLog.events.filter(x=>x&&typeof x==="object"):[]}
function caseMatchesContext(){
 const match=state.eventLog?.match||{};
 const home=clean(match.home_team),away=clean(match.away_team);
 return (home===clean(state.team)&&away===clean(state.opponent))||(away===clean(state.team)&&home===clean(state.opponent));
}
function validateEventing(o){
 if(!o||typeof o!=="object"||Array.isArray(o)||!Array.isArray(o.events))throw Error("El archivo no contiene un array de eventos.");
 if(o.events.length>3000)throw Error("El archivo supera el límite de 3000 eventos.");
 if(!o.match||typeof o.match!=="object")throw Error("El archivo no identifica el partido.");
 const limited=o.events.filter(e=>e&&typeof e==="object").map(e=>({
  id:String(e.id||""),minute:e.minute,match_minute:e.match_minute,period:e.period,
  event_type:String(e.event_type||""),team:String(e.team||""),player:String(e.player||""),
  source:String(e.source||""),source_url:String(e.source_url||""),video_offset_seconds:e.video_offset_seconds??null,
  verification:String(e.verification||"")
 }));
 return {schema:String(o.schema||"FA360-imported-eventing"),match:o.match,
  capture:o.capture||{},data_quality:o.data_quality||{},score_snapshots:Array.isArray(o.score_snapshots)?o.score_snapshots.slice(0,20):[],
  statistics_snapshots:Array.isArray(o.statistics_snapshots)?o.statistics_snapshots.slice(0,10):[],events:limited};
}
function eventTile(e,index){
 const url=safeExternal(e.source_url),video=e.video_offset_seconds;
 const className=e.event_type==="goal"?"good":e.event_type==="yellow_card"?"warn":"neutral";
 return '<div class="event-row"><span class="event-minute">'+esc(eventMoment(e))+"′"+'</span><div><div class="event-main">'+esc(eventLabel(e.event_type))+' · '+esc(e.player||"Jugador no identificado")+'</div><div class="event-detail">'+esc(e.team||"Equipo por revisar")+'</div></div><div><div class="event-tags">'+badge(e.source||"Fuente no declarada",className)+badge(video===null?"Sin enlace temporal de vídeo":"Vídeo sincronizado","warn")+'</div>'+(url?'<a class="tiny" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">Abrir fuente ↗</a>':'<span class="tiny muted">Sin enlace de fuente</span>')+'</div><div><button type="button" class="btn ghost small" data-event-attach="'+index+'">Referenciar en análisis</button></div></div>';
}
function renderEventing(){
 const log=state.eventLog,events=caseEvents(),counts={};
 for(const e of events)counts[e.event_type]=(counts[e.event_type]||0)+1;
 const match=log?.match||{},score=log?.score_snapshots?.at(-1)||null,filter=state.eventFilter;
 const meta=log?.capture||{};
 let head='<div class="section-title"><h2>Banco de eventos y evidencias</h2><p>Registro de proveedores · la verificación visual es otra capa</p></div>'+
 '<div class="panel"><div class="btn-row" style="justify-content:space-between"><div>'+badge("Privado en esta sesión","good")+' '+badge("Sin vídeo sincronizado","warn")+'</div><div class="event-controls"><label for="eventFile" style="margin:0">Importar eventing JSON</label><input id="eventFile" type="file" accept=".json,application/json" style="max-width:230px;font-size:11px"></div></div><p class="tiny muted">Importación local: no se envía el archivo a ningún servidor. Para registrar una evidencia táctica, el analista debe revisar el vídeo y documentar el minuto.</p></div>';
 if(!log||!events.length)return head+'<div class="panel section"><h3>No hay un registro de eventos incorporado</h3><div class="outline">Importa un eventing JSON con partido, fecha y eventos. La plataforma no genera eventos ni vídeos ficticios.</div></div>';
 const types=Object.entries(counts).sort((a,b)=>b[1]-a[1]);
 const selected=events.map((e,i)=>({...e,_index:i})).filter(e=>filter==="all"||e.event_type===filter).sort(eventSort);
 const shown=state.eventShowAll?selected:selected.slice(0,20);
 const hasMatch=caseMatchesContext(),top3=types.slice(0,3);
 head+='<div class="section grid grid-4">'+metric("Eventos recopilados",events.length,"Proveedor · no exhaustivos")+metric("Goles registrados",counts.goal||0,"Verificar con marcador final")+metric("Remates registrados",(counts.shot_on_target||0)+(counts.shot_off_target||0)+(counts.shot_blocked||0),"Cobertura parcial")+metric("Cortes de vídeo validados",events.filter(e=>e.video_offset_seconds!==null&&e.video_offset_seconds!==undefined).length,"No equiparar minuto con offset")+'</div>';
 head+='<div class="section grid grid-2"><div class="panel"><span class="eyebrow">CASO DE PARTIDO</span><h2 style="margin:8px 0">'+esc(match.home_team||"Club local")+' <span style="color:#e4b540">vs</span> '+esc(match.away_team||"Club visitante")+'</h2><p class="muted small">'+esc(match.competition||"Competición no declarada")+' · '+esc(match.date||"Fecha no declarada")+' · '+esc(meta.match_status||"Estado sin registrar")+'</p><div class="btn-row">'+(score?badge("Marcador informado: "+score.home_score+" – "+score.away_score,"good"):"")+badge(hasMatch?"Contexto actual coincidente":"Caso independiente",hasMatch?"good":"warn")+'</div><div class="story">Fuente: registro FA360 de eventos públicos reportados por proveedores. Ninguno está contrastado mediante visionado de vídeo en el fichero importado.</div>'+
 '<div class="btn-row" style="margin-top:16px"><button type="button" class="btn gold" data-event-context="1">Analizar este partido</button>'+(safeExternal(match.official_matchcentre)?'<a class="btn ghost small" href="'+esc(safeExternal(match.official_matchcentre))+'" target="_blank" rel="noopener noreferrer">Matchcentre ↗</a>':"")+'</div></div>'+
 '<div class="panel"><span class="eyebrow">FUENTES · TRAZABILIDAD</span><h2 style="margin:8px 0">Estado de verificación</h2><p class="small">'+esc(log.data_quality?.observations||"Eventos reportados por proveedor; verificación visual pendiente.")+'</p><div class="outline">Minuto de partido no equivale a segundo de vídeo. Sin sincronización comprobada no se generan clips ni fotogramas.</div><p class="tiny muted">Última consulta declarada: '+esc(meta.last_check_madrid||"Sin dato")+'</p></div></div>';
 head+='<section class="section"><div class="section-title"><h2>Cronología de eventos</h2><p>Distribución por minuto de partido · no es timeline del archivo audiovisual</p></div><div class="panel"><div class="event-timeline">'+events.filter(e=>e.event_type==="goal"||e.event_type==="shot_on_target"||e.event_type==="corner").slice().sort(eventSort).map(e=>{
  const key=e.event_type==="goal"?"goal":"",len=e.event_type==="goal"?85:e.event_type==="shot_on_target"?56:28;
  return '<div class="event-block '+key+'" title="'+esc(eventLabel(e.event_type)+' '+eventMoment(e)+' '+(e.player||""))+'"><span class="stem" style="height:'+len+'px"></span><span>'+esc(eventMoment(e))+"′"+'</span></div>';
 }).join("")+'</div><div class="legend" style="margin-top:12px"><span>Altura: categoría de evento, no intensidad ni posición</span><span>Goles en dorado</span></div></div></section>';
 head+='<section class="section"><div class="section-title"><h2>Registro auditado por procedencia</h2><p>'+shown.length+' de '+selected.length+' registros para el filtro</p></div><div class="panel"><div class="btn-row" style="margin-bottom:13px"><button class="btn '+(filter==="all"?"gold":"ghost")+' small" data-event-filter="all">Todos ('+events.length+')</button>'+types.map(([type,n])=>'<button class="btn '+(filter===type?"gold":"ghost")+' small" data-event-filter="'+esc(type)+'">'+esc(eventLabel(type))+' ('+n+')</button>').join("")+'</div>'+
 '<div class="event-controls" style="margin:10px 0 15px"><label for="eventPhase" style="margin:0">Momento para referencia:</label><select id="eventPhase">'+PHASES.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.title)+'</option>').join("")+'</select><span class="tiny muted">El analista elige la fase; no se clasifica tácticamente de forma automática.</span></div>'+
 shown.map(e=>eventTile(e,e._index)).join("")+(selected.length>20?'<div style="margin-top:12px"><button class="btn ghost small" data-event-more="1">'+(state.eventShowAll?"Mostrar menos":"Mostrar todos los "+selected.length+" eventos")+'</button></div>':"")+'</div></section>';
 return head;
}
function attachEvent(index){
 const e=caseEvents()[index];if(!e)return;
 const phase=$("eventPhase")?.value||"conbalon";if(!PHASES.some(p=>p.id===phase))return;
 const eventText="Referencia de proveedor: "+eventLabel(e.event_type)+" · "+(e.team||"")+" · "+(e.player||"")+" · minuto "+eventMoment(e)+". Pendiente de comprobar en vídeo.";
 const src=(e.source||"Origen no identificado")+(safeExternal(e.source_url)?" · "+safeExternal(e.source_url):"");
 const match=state.eventLog?.match||{};
 if(clean(match.home_team)==="fcgoa"&&clean(match.away_team)==="mumbaicityfc"){setupLeague("IND_1_super-league");chooseTeam("FC GOA");state.opponent="Mumbai City FC";syncSelectors()}
 const prior=phaseNote(phase),text=prior.text?prior.text+"\n\n"+eventText:eventText;
 writeNote(phase,{text,source:prior.source?prior.source+" | "+src:src,status:"pendiente"});
 setView("rival");
}

function renderScouting(){
 const players=roster(),positions=[...new Set(players.map(x=>x.position))].sort((a,b)=>a.localeCompare(b,"es")),teamCount=leagueData().teams.filter(t=>SQUADS[state.league+"|"+t]).length;
 const options=leagueData().teams.map(t=>'<option value="'+esc(t)+'"'+(t===(state.compareTeam||state.team)?' selected':'')+'>'+esc(t)+'</option>').join("");
 return '<div class="section-title"><h2>Directorio y evaluación de jugadores</h2><p>Identificación por club · rendimiento solo con fuente disponible</p></div><div class="grid grid-3">'+metric("Clubes con plantilla",teamCount,"de "+leagueData().teams.length+" en esta competición")+metric("Jugadores disponibles",players.length,esc(state.team))+metric("Con minutos registrados",players.filter(x=>x.minutes!==null).length,"Ausente ≠ cero")+'</div>'+
 '<section class="section grid grid-2"><div class="panel"><div class="section-title"><h2>Localizador de jugadores</h2><p>'+esc(state.team)+'</p></div><div class="grid grid-2"><div><label for="scoutSearch">Buscar nombre</label><input id="scoutSearch" value="'+esc(state.playerSearch)+'" placeholder="Nombre o apellido"></div><div><label for="scoutPosition">Posición</label><select id="scoutPosition"><option value="">Todas</option>'+positions.map(p=>'<option value="'+esc(p)+'"'+(p===state.position?' selected':'')+'>'+esc(p)+'</option>').join("")+'</select></div></div>'+scoutCards()+'</div><div class="panel"><div class="section-title"><h2>Ficha del futbolista</h2><p>Descriptivo · sin valoración inventada</p></div>'+profileDetail()+'</div></section>'+
 '<section class="section"><div class="panel"><div class="section-title"><h2>Comparador de perfiles</h2><p>Dos jugadores · igualar fuente y posición antes de sacar conclusiones</p></div><div class="grid grid-3"><div><label for="cmpTeam">Segundo club</label><select id="cmpTeam" data-cmp="team">'+options+'</select></div><div><label for="cmpA">Jugador · '+esc(state.team)+'</label>'+playerSelect("cmpA",state.compareA,state.team)+'</div><div><label for="cmpB">Jugador · '+esc(state.compareTeam||state.team)+'</label>'+playerSelect("cmpB",state.compareB,state.compareTeam||state.team)+'</div></div><div style="margin-top:17px">'+selectedCompare()+'</div></div></section>';
}
function dossierData(){
 const a=summary(state.team),b=summary(state.opponent),f=duelFixture(),notes=getNotes(),progress=noteProgress();
 return {competition:currentLeague().name,season:"2026/27",snapshot:SNAP,team:state.team,rival:state.opponent,fixture:f?{date:f.date,time:f.time,home:f.home,away:f.away}:null,partialStats:{team:a,rival:b},observations:notes,progress,questions:questions(),automatic_dafo:getAutomaticDAFO(),match_eventing:caseMatchesContext()?state.eventLog:null,sources:{results:"https://github.com/oladeeayo/open-matchday",rosters:"Páginas oficiales de club con ficha publicada"},warning:"Instantánea académica, no datos oficiales actualizados ni reporte táctico validado. Revisar evidencia."};
}
function summaryNotes(){
 return PHASES.map(p=>{const n=phaseNote(p.id);return '<div class="note-preview"><strong>'+esc(p.title)+'</strong> '+badge(n.status==="contrastado"?"Contrastado":n.status==="observado"?"Observado":"Pendiente",n.status==="contrastado"?"good":"warn")+'<p style="white-space:pre-wrap;margin:8px 0 4px">'+esc(n.text||"Sin observaciones registradas.")+'</p><span class="muted tiny">Evidencia: '+esc(n.source||"No aportada")+'</span><p style="white-space:pre-wrap;margin:9px 0 3px"><strong>Decisión:</strong> '+esc(n.action||"Sin recomendación registrada")+'</p><span class="muted tiny">Prioridad: '+esc(n.priority||"Sin asignar")+'</span></div>'}).join("");
}

function eventingAppendix(){
 const events=caseEvents();if(!events.length||!caseMatchesContext())return "";
 const goals=events.filter(e=>e.event_type==="goal"),score=state.eventLog?.score_snapshots?.at(-1);
 return '<h3>05 · Registro de eventos del partido (proveedores)</h3><div class="btn-row">'+badge(events.length+" eventos reportados","warn")+(score?badge("Marcador final informado: "+score.home_score+" – "+score.away_score,"good"):"")+'</div>'+
 '<p>Acciones seleccionadas del registro, no una captura exhaustiva ni verificación mediante vídeo. Los minutos de partido no son enlaces temporales de vídeo.</p>'+
 goals.map(e=>'<p><strong>'+esc(eventMoment(e))+"′ · "+esc(eventLabel(e.event_type))+':</strong> '+esc(e.player||"Jugador sin confirmar")+' ('+esc(e.team||"")+' ) · Fuente '+esc(e.source||"no declarada")+'</p>').join("")+
 '<p class="tiny muted">Para revisar los '+events.length+' registros y sus enlaces de procedencia, abre el módulo Banco de eventos.</p>';
}

function dossierSheet(){
 const a=summary(state.team),b=summary(state.opponent),f=duelFixture(),pr=noteProgress();
 return '<article class="dossier"><div class="dossier-cover"><div class="eyebrow">FOOTBALL ANALYSIS 360° / INFORME DE PARTIDO</div><h2>'+esc(state.team)+' <span style="color:#f4c252">VS</span> '+esc(state.opponent)+'</h2><p>'+esc(currentLeague().country+' · '+currentLeague().name)+' · Temporada 2026/27 · '+(f?f.date+' '+(f.time||""):"Sin partido futuro registrado")+'</p></div><div class="dossier-body"><div class="btn-row">'+badge("Copia de datos: 05/12/2026","warn")+badge("Uso académico")+badge("Observaciones sin validar automáticamente")+'</div><h3>01 · Contexto competitivo (muestra parcial)</h3><div class="grid grid-3">'+metric("Partidos",a.p,"Rival: "+b.p)+metric("Puntos / PJ",a.ppg,"Rival: "+fmt(b.ppg))+metric("Goles a favor / PJ",a.gf90,"Rival: "+fmt(b.gf90))+'</div><h3>02 · DAFO automático del rival</h3>'+autoDafoMarkup(true,true)+'<h3>03 · Preguntas para revisión de vídeo</h3>'+questions().map(q=>'<p><strong>'+esc(q.label)+':</strong> '+esc(q.q)+'</p>').join("")+'<h3>04 · Observaciones complementarias del analista</h3>'+summaryNotes()+'<h3>05 · Criterio de entrega</h3><p>'+pr.contrasted+' de 5 momentos marcados como contrastados por el analista; '+pr.withDecision+' con decisiones propuestas. Una observación solo podrá considerarse sustentada cuando aporte referencia de vídeo u otra evidencia concreta.</p>'+eventingAppendix()+'<p class="muted tiny">Fuente de resultados: open-matchday (https://github.com/oladeeayo/open-matchday). Copia 05/12/2026. La información de clubes no garantiza cobertura completa y no autoriza extrapolaciones tácticas.</p></div></article>';
}
function renderDossier(){
 const pr=noteProgress();return '<div class="section-title"><h2>Dosier profesional de partido</h2><p>Exportación y lectura para cuerpo técnico</p></div><div class="panel" style="margin-bottom:15px"><div class="btn-row" style="justify-content:space-between"><div>'+badge(pr.withText+"/5 momentos anotados",pr.withText?"good":"warn")+' '+badge(pr.contrasted+"/5 con contraste declarado",pr.contrasted?"good":"warn")+'</div><div class="btn-row"><button type="button" class="btn gold" data-print="1">Imprimir / Guardar PDF</button><button type="button" class="btn ghost" data-export="json">Exportar JSON</button></div></div><p class="tiny muted" style="margin:10px 0 0">El dosier es un formato profesional de trabajo; su apartado táctico depende de observaciones verificadas del analista, no de algoritmos que inventen comportamientos.</p></div>'+dossierSheet();
}
function sourceTile(name,description,link,desc2){
 return '<article class="panel"><span class="eyebrow">'+esc(name)+'</span><p class="small">'+esc(description)+'</p><a class="btn ghost small" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer">Consultar origen ↗</a><p class="tiny muted">'+esc(desc2)+'</p></article>';
}
function renderMetodo(){
 const s=leagueData();return '<div class="section-title"><h2>Gobierno de datos y trazabilidad</h2><p>Una fuente, una fecha, una definición por indicador</p></div><div class="grid grid-3">'+
 metric("Competiciones",LEAGUES.length,"Con resultados y calendario importados")+
 metric("Partidos en esta liga",s.results.length,"Incluidos en los CSV")+
 metric("Plantillas disponibles",Object.keys(SQUADS).length,"Ocho LaLiga + FC Goa")+'</div>'+
 '<section class="section grid grid-3">'+
 sourceTile("RESULTADOS","Goles, marcadores, tiros y otros campos disponibles en los CSV de open-matchday. No se presume cobertura completa ni carácter oficial.","https://github.com/oladeeayo/open-matchday","Uso académico no comercial y atribución; revisar términos de proveedores originales.")+
 sourceTile("PLANTILLAS","Identificación de futbolistas desde páginas oficiales de clubes y liga, con instantánea fechada. No se garantizan altas ni bajas posteriores.","https://www.laliga.com/laliga-easports/clubes","Los campos ausentes permanecen vacíos; las edades no se suponen.")+
 sourceTile("DATOS AVANZADOS","El proyecto contempla StatsBomb Open Data y otras fuentes, pero no asigna xG, PPDA ni mapas de calor a una competición sin eventos auditables.","https://github.com/statsbomb/open-data","Cobertura histórica distinta de la temporada 2026/27.")+'</section>'+
 '<section class="section"><div class="panel"><div class="section-title"><h2>Cadena de evidencia</h2><p>Arquitectura de decisión</p></div>'+progressSteps()+'<div class="story">Las señales estadísticas nunca sustituyen la observación: dato → pregunta → secuencia de vídeo → interpretación → decisión deportiva.</div><div class="separator"></div><h3 style="margin:0 0 10px">Estado de las integraciones</h3><div class="grid grid-3">'+
 '<div class="outline"><strong>Datos de equipos</strong><p class="tiny">Operativos en esta copia académica; actualización en directo no garantizada.</p>'+badge("Disponible","good")+'</div>'+
 '<div class="outline"><strong>Scouting individual</strong><p class="tiny">Fichas en nueve clubes; rendimiento individual incompleto.</p>'+badge("Cobertura parcial","warn")+'</div>'+
 '<div class="outline"><strong>Vídeo / Sportian / Supabase</strong><p class="tiny">Integraciones y permisos por verificar para producción. No se exponen claves ni datos privados.</p>'+badge("En desarrollo","warn")+'</div></div></div></section>';
}
const views={
inicio:{title:"Centro de mando",desc:"De la selección del rival al DAFO automático, scouting y dosier.",render:renderInicio},
dafo:{title:"DAFO automático",desc:"Fortalezas, debilidades, oportunidades, amenazas y recomendaciones calculadas sin redacción manual.",render:renderDafo},
rival:{title:"Análisis del rival",desc:"Análisis DAFO automático y cuaderno de observación audiovisual complementaria.",render:renderRival},
analytics:{title:"Data Analytics",desc:"Comparativas y evolución por equipo sin mezclar muestras ni fabricar indicadores.",render:renderAnalytics},
eventing:{title:"Banco de eventos",desc:"Acciones registradas por proveedores, cronología y enlace a evidencias, sin fingir sincronización con el vídeo.",render:renderEventing},
scouting:{title:"Scouting",desc:"Consulta de jugadores y comparación individual con controles de procedencia.",render:renderScouting},
dossier:{title:"Dosier de partido",desc:"Documento de trabajo para exportar y compartir tras verificar las observaciones.",render:renderDossier},
metodo:{title:"Fuentes y método",desc:"Estado de la información, licencias, cobertura y arquitectura de evidencias.",render:renderMetodo}
};
function render(){
 const view=views[state.view]||views.inicio;
 $("mainTitle").textContent=view.title;$("mainLead").textContent=view.desc;$("crumb").textContent=view.title.toUpperCase();
 document.querySelectorAll("[data-view]").forEach(b=>{b.classList.toggle("active",b.dataset.view===state.view);b.setAttribute("aria-current",b.dataset.view===state.view?"page":"false")});
 $("workspaceContent").innerHTML=view.render();
 const info=sourceInfo.get(state.league);$("footerSource").textContent="Origen: "+(info?.provider||"open-matchday")+" · "+leagueData().results.length+" resultados en "+currentLeague().name+" · "+(info?.date||"copia 05/12/2026");
  const topLabel=$("topSourceChip");if(topLabel)topLabel.textContent=info?"Almacén · "+info.date.slice(0,10):"Copia local · 05 dic 2026";
 $("printReport").innerHTML=dossierSheet();
}
function setView(id){if(!views[id])return;state.view=id;render();persistContext();window.scrollTo?.({top:0,behavior:"instant"})}
function saveStatus(phase,value,el){
 const n=phaseNote(phase);
 if(value==="contrastado"&&(!(n.text||"").trim()||!(n.source||"").trim())){state.info="Para contrastar una observación necesitas texto y referencia de evidencia.";if(el)el.value=n.status||"pendiente";alert("Añade una observación y una evidencia (partido y minuto, o fuente comprobable) antes de marcarla como contrastada.");return}
 writeNote(phase,{status:value});render();
}
function importQuestion(i,phase){
 const q=questions()[i];if(!q||q.phase!==phase)return;
 const existing=phaseNote(phase).text||"";
 const add="SEÑAL DE DATOS (NO ES HALLAZGO TÁCTICO)\n"+q.signal+"\nPregunta a verificar: "+q.q;
 if(!existing.includes(add))writeNote(phase,{text:existing?existing+"\n\n"+add:add,status:"pendiente"});
 setView("rival");const f=document.querySelector('[data-note-text="'+phase+'"]');if(f)f.focus();
}
function downloadJSON(){
 const text=JSON.stringify(dossierData(),null,2),blob=new Blob([text],{type:"application/json;charset=utf-8"}),url=URL.createObjectURL(blob);
 const a=document.createElement("a");a.href=url;a.download="FA360_"+state.league+"_"+clean(state.team).slice(0,30)+"_dossier.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1200);
}
function printDossier(){if(state.view!=="dossier")setView("dossier");$("printReport").innerHTML=dossierSheet();window.print()}
function bind(){
 const $league=$("leagueSelect");
 $league.addEventListener("change",()=>{setupLeague($league.value);hydrateWarehouse($league.value)});
 $("teamSelect").addEventListener("change",e=>chooseTeam(e.target.value));
 $("opponentSelect").addEventListener("change",e=>{state.opponent=e.target.value;state.compareB="";render();persistContext()});
 $("goDossier").addEventListener("click",()=>setView("dossier"));
 $("openRival").addEventListener("click",()=>setView("rival"));
 $("sideNav").addEventListener("click",e=>{const b=e.target.closest("[data-view]");if(b)setView(b.dataset.view)});
 const root=$("workspaceContent");
 root.addEventListener("click",e=>{
  const nav=e.target.closest("[data-nav]");if(nav){setView(nav.dataset.nav);return}
  const note=e.target.closest("[data-addnote]");if(note){importQuestion(Number(note.dataset.q),note.dataset.addnote);return}
  const caseNav=e.target.closest("[data-event-context]");if(caseNav){if(state.eventLog?.match){setupLeague("IND_1_super-league");chooseTeam("FC GOA");state.opponent="Mumbai City FC";syncSelectors();setView("eventing")}return}
  const eventFilter=e.target.closest("[data-event-filter]");if(eventFilter){state.eventFilter=eventFilter.dataset.eventFilter;state.eventShowAll=false;render();return}
  const eventMore=e.target.closest("[data-event-more]");if(eventMore){state.eventShowAll=!state.eventShowAll;render();return}
  const eventLink=e.target.closest("[data-event-attach]");if(eventLink){attachEvent(Number(eventLink.dataset.eventAttach));return}
  const profile=e.target.closest("[data-player]");if(profile){state.selectedPlayer=profile.dataset.player;render();return}
  const print=e.target.closest("[data-print]");if(print){printDossier();return}
  const exportBtn=e.target.closest("[data-export]");if(exportBtn){downloadJSON();return}
 });
 root.addEventListener("input",e=>{
  const target=e.target;
  if(target.matches("[data-note-text]")){writeNote(target.dataset.noteText,{text:target.value});return}
  if(target.matches("[data-note-source]")){writeNote(target.dataset.noteSource,{source:target.value});return}
  if(target.matches("[data-note-action]")){writeNote(target.dataset.noteAction,{action:target.value});return}
  if(target.id==="scoutSearch"){const caret=target.selectionStart;state.playerSearch=target.value;render();const next=$("scoutSearch");next?.focus();next?.setSelectionRange(caret,caret);return}
 });
 root.addEventListener("change",e=>{
  const target=e.target;
  if(target.matches("[data-note-status]")){saveStatus(target.dataset.noteStatus,target.value,target);return}
  if(target.matches("[data-note-priority]")){writeNote(target.dataset.notePriority,{priority:target.value});render();return}
  if(target.id==="scoutPosition"){state.position=target.value;render();return}
  if(target.id==="cmpTeam"){state.compareTeam=target.value;state.compareB="";render();return}
  if(target.id==="cmpA"){state.compareA=target.value;render();return}
  if(target.id==="cmpB"){state.compareB=target.value;render();return}
  if(target.id==="eventFile"){const file=target.files?.[0];if(!file)return;if(file.size>3000000){alert("Archivo demasiado grande (máximo 3 MB).");return}file.text().then(text=>{const parsed=validateEventing(JSON.parse(text));state.eventLog=parsed;state.eventFilter="all";state.eventShowAll=false;setView("eventing")}).catch(err=>alert("No se pudo importar el registro: "+err.message));return}
 });
}
function start(){try{bind();const initialLeague=LEAGUES.some(x=>x.id===sharedAtStart?.league)?sharedAtStart.league:state.league;setupLeague(initialLeague);const initial=String(window.location?.hash||"").replace(/^#/,"");if(views[initial])setView(initial);else if(views[sharedAtStart?.view])setView(sharedAtStart.view);hydrateWarehouse(initialLeague)}catch(e){$("workspaceContent").innerHTML='<div class="panel"><h2>No se ha podido iniciar la demo</h2><p>'+esc(e.message)+'</p><p>Comprueba que los paquetes de datos CSV están integrados.</p></div>'}}
start();
})();