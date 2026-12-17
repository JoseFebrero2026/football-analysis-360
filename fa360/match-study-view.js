import {buildAvailableMatchStudy, filterMatchStudyEvents} from "./match-study-engine.js?v=20261210-selectable-study";
import {validateMatchStudyCatalog} from "./match-study-catalog.js?v=20261210-selectable-study";
import {matchStudyEditorial} from "./match-study-editorial.js?v=20261210-selectable-study";
import {mountStudyVideoReferences} from "./match-study-video-references.js?v=20261211-video-retry";
import {studyComparisonReturnLink} from "./isl-player-comparison-context.js?v=20261211-demo-ready";
import {canonicalStudyTeam,readStudyTeamRoute} from "./team-study-context.js?v=20261211-team-fixtures";
import {createCurrentResultsStore,currentResultsContext,formatCurrentStamp} from "./isl-current-results-engine.js";
import {STUDY_SCHEDULE_URL,validateStudySchedule,buildStudyFixtureIndex} from "./match-study-fixtures.js?v=20261211-team-fixtures";

const CATALOG="./data/verified/isl-match-study-catalog.json";
const SVG="http://www.w3.org/2000/svg";
const byId=id=>document.getElementById(id);
const number=(n,d=2)=>n===null||n===undefined?"N/D":n.toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:d});
const scoreLabel=score=>score===null?"N/D":score.join("–");
const make=(tag,text,className)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e};
const svg=(tag,attrs={})=>{const e=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const svgText=(x,y,text,attrs={})=>{const e=svg("text",{x,y,...attrs});e.textContent=text;return e};
const link=(url,label)=>{const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const option=(select,value,label)=>{const o=make("option",label);o.value=value;select.append(o)};
const state={model:null,selected:null,catalog:null,entry:null,editorial:null,context:null,focusTeam:null,version:0,controller:null,video:null,
 index:null,fixture:null,activeKey:null,pendingKey:null,club:"",loadedClub:null,schedule:null,results:null,sourcesVersion:0,sourcesLoading:false,catalogError:false,scheduleError:false};
const resultsStore=createCurrentResultsStore({includeAdvanced:false,fetcher:boundedFetch});
const backComparison=byId("studyBackComparison");
if(backComparison)backComparison.href=studyComparisonReturnLink(location.search);

function updateMultiAnalysisLink(matchId=state.activeKey){
 const anchor=byId("studyMultiAnalysis");if(!anchor)return;
 const query=new URLSearchParams({league:"IND_1_super-league",season:"2026/27",mode:matchId?"single":"all"});
 if(state.club)query.set("team",state.club);
 if(matchId)query.set("matches",matchId);
 const original=new URLSearchParams(location.search);
 if(["compare","metric","basis","from"].some(key=>original.has(key))){
  const comparison=new URL(studyComparisonReturnLink(location.search),location.href);
  for(const [key,value] of comparison.searchParams)query.set(key,value);
  query.set("from",comparison.pathname.endsWith("/directorio-jugadores.html")?"directorio-jugadores":"scouting");
 }
 if(state.context){query.set("studyTeam",state.context.team);query.set("studyFrom",state.context.origin)}
 anchor.href="./analisis-partidos.html?"+query;
}
function updateTeamContext(){
 state.context=readStudyTeamRoute(location.search).returnContext;
 const back=byId("studyBackTeam");back.hidden=!state.context;
 if(state.context){back.href=state.context.href;back.textContent=state.context.label}
 else back.removeAttribute("href");
 if(backComparison){
  backComparison.href=studyComparisonReturnLink(location.search);
  backComparison.hidden=!!state.context&&!new URLSearchParams(location.search).has("compare");
 }
 updateMultiAnalysisLink();
}
function renderTeamContext(){
 const note=byId("studyTeamContext");note.hidden=!state.context;
 if(!state.context){note.textContent="";return}
 note.textContent=state.focusTeam?
  "Análisis de "+state.focusTeam.name+" · selección inicial de remates y jugadores de este equipo. El marcador y la cobertura corresponden al partido completo.":
  "Partidos de "+state.context.team+" · ISL 2026/27. El enlace superior regresa a la ficha de este equipo.";
}

function fact(label,value){const e=make("div");e.append(make("strong",value),make("span",label));return e}
function dateLabel(value){return new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"}).format(new Date(value+"T12:00:00Z"))}
async function boundedFetch(url,options={}){
 const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
 try{return await fetch(url,{...options,signal:controller.signal})}finally{clearTimeout(timeout)}
}
function visibleFixtures(){return (state.index?.matches||[]).filter(row=>!state.club||row.home===state.club||row.away===state.club)}
function fixtureLabel(row){
 const shortDate=row.date.slice(8,10)+"/"+row.date.slice(5,7)+"/"+row.date.slice(2,4);
 return row.home+" "+(row.score?scoreLabel(row.score):"–")+" "+row.away+" · "+shortDate+
  (row.study?" · análisis disponible":row.kind==="scheduled"?" · sin resultado registrado":" · resultado disponible");
}
function renderFixtureSelectors(){
 const club=byId("studyClubSelect"),select=byId("studyMatchSelect"),rows=visibleFixtures();
 club.replaceChildren();option(club,"","Todos los equipos");
 for(const team of state.index?.teams||[])option(club,team.name,team.name);
 club.value=state.club;club.disabled=state.sourcesLoading||!state.index?.teams.length;
 select.replaceChildren();option(select,"",state.sourcesLoading?"Consultando el calendario…":"Elige un partido");
 for(const [kind,label] of [["played","Con resultado"],["scheduled","Sin resultado registrado"]]){
  const entries=rows.filter(row=>row.kind===kind).sort((a,b)=>kind==="played"?b.date.localeCompare(a.date)||a.key.localeCompare(b.key):a.date.localeCompare(b.date)||a.key.localeCompare(b.key));
  if(!entries.length)continue;
  const group=make("optgroup");group.label=label+" ("+entries.length+")";
  for(const row of entries)option(group,row.key,fixtureLabel(row));select.append(group);
 }
 select.value=rows.some(row=>row.key===state.activeKey)?state.activeKey:"";
 select.disabled=state.sourcesLoading||!rows.length;
 renderCalendarStatus();
}
function renderCalendarStatus(){
 const host=byId("studyCalendarStatus"),retry=byId("studyCalendarRetry");
 const rows=visibleFixtures(),played=rows.filter(row=>row.kind==="played").length,scheduled=rows.length-played;
 const current=currentResultsContext(state.results||{});
 if(state.sourcesLoading){host.dataset.state="loading";host.textContent="Consultando todos los partidos de la temporada. Los análisis ya disponibles conservan su propio contenido.";retry.hidden=true;return}
 const complete=state.index?.resultsAvailable&&state.index?.scheduleAvailable&&!current.warning&&!state.catalogError&&!state.scheduleError;
 host.dataset.state=complete?"ready":rows.length?"partial":"unavailable";
 const parts=[(state.club||"ISL 2026/27")+" · "+played+" con resultado · "+scheduled+" sin resultado registrado · "+rows.filter(row=>row.study).length+" con análisis avanzado."];
 if(current.available)parts.push("Resultados consultados: "+formatCurrentStamp(current.checkedAt)+".");
 else parts.push("Listado de resultados: N/D. Se conservan los encuentros acreditados por las otras fuentes disponibles.");
 if(state.index?.scheduleAvailable)parts.push("Calendario consultado: "+formatCurrentStamp(state.schedule.updated_at)+".");
 else parts.push("Calendario pendiente de resultado: N/D; no se ha podido consultar.");
 if(current.available&&current.warning)parts.push(current.message);
 if(state.scheduleError&&state.schedule)parts.push("No se pudo renovar el calendario; se conserva la última copia válida.");
 if(state.catalogError)parts.push("No se pudo renovar el catálogo de análisis avanzados.");
 if(state.index?.notices?.length)parts.push(...state.index.notices);
 parts.push("Cobertura de los archivos consultados; cada partido indica sus datos disponibles.");
 host.textContent=parts.join(" ");retry.hidden=complete;retry.disabled=false;
}
function renderFixtureSummary(row){
 const host=byId("studyFixtureContent");host.replaceChildren();host.hidden=false;host.dataset.fixtureKey=row.key;
 const title=make("h2",row.home+" "+(row.score?scoreLabel(row.score):"–")+" "+row.away);
 host.append(title,make("p",dateLabel(row.date)+" · ISL 2026/27"));
 host.append(make("p",row.score?"Resultado registrado: "+scoreLabel(row.score)+".":"Resultado: N/D · Este encuentro figura en el calendario y todavía no tiene un resultado registrado."));
 host.append(make("p",row.conflictReason?"Análisis avanzado: N/D · "+row.conflictReason:"Análisis avanzado: N/D · No hay un estudio validado de remates y mapas individuales para este encuentro."));
 host.append(make("p","Selecciona otro partido del equipo para consultar el análisis cuando esté disponible."));
 if(row.sourceUrl)host.append(link(row.sourceUrl,"Consultar la fuente de este encuentro"));
 if(row.checkedAt)host.append(make("p","Consulta de esta fuente: "+(row.checkedAtPrecision==="day"?dateLabel(row.checkedAt):formatCurrentStamp(row.checkedAt))+".","muted"));
 byId("studyMatchLabel").textContent=title.textContent+" · "+dateLabel(row.date);
 document.title=row.home+"–"+row.away+" | Estudio de partido | FOOTBALL ANALYSIS 360°";
 renderTeamContext();
}
function selectedRequest(){
 const query=new URLSearchParams(location.search),route=readStudyTeamRoute(location.search),values=query.getAll("match");
 state.club=route.team||(!query.has("studyTeam")&&!values.length&&location.pathname.endsWith("/caso-goa-kerala.html")?"FC Goa":"");
 updateTeamContext();
 if(route.invalid)return {key:null,notice:route.notice};
 if(values.length>1||values.length===1&&(!values[0]||values[0].length>200))return {key:null,notice:"El enlace no contiene un partido válido. Elige un encuentro del selector."};
 let key=values[0]||null;
 if(!values.length&&location.pathname.endsWith("/caso-goa-kerala.html")){
  const candidate=state.index?.matches.find(row=>row.key==="194669");
  if(candidate&&(!state.club||candidate.home===state.club||candidate.away===state.club))key=candidate.key;
 }
 if(!key)return {key:null,notice:null};
 const row=state.index?.matches.find(entry=>entry.key===key||key.startsWith("fixture:")&&entry.fixtureId===key.slice(8));
 if(!row)return {key:null,notice:"El partido del enlace no está disponible en los archivos consultados. Selecciona un encuentro del equipo."};
 if(state.club&&row.home!==state.club&&row.away!==state.club)return {key:null,notice:"El partido del enlace no pertenece a "+state.club+". Elige uno de sus encuentros."};
 return {key:row.key,notice:null};
}
async function applyRequestedSelection({early=false}={}){
 const selected=selectedRequest();renderFixtureSelectors();
 if(selected.key){
  const row=state.index.matches.find(entry=>entry.key===selected.key);
  if(state.activeKey===selected.key&&state.loadedClub===state.club&&((state.model&&row.studyId===state.model.match.islId)||(row.study&&state.pendingKey===selected.key)||(!state.model&&state.fixture===row)))return;
  await loadMatch(selected.key);return;
 }
 if(early)return;
 ++state.version;clearStudy();renderFixtureSelectors();renderTeamContext();
 if(selected.notice)unavailable(selected.notice);
 else{const status=byId("studyStatus");status.dataset.error="false";status.textContent=state.club?"Selecciona uno de los partidos de "+state.club+".":"Elige un equipo y un partido para consultar sus datos.";}
}
function renderCapabilities(){
 const {coverage:c,capabilities:k}=state.model,host=byId("studyCapabilities");
 host.replaceChildren();
 const items=[
  ["Remates localizados",number(c.shots,0),null],
  ["Jugadores con mapa",number(c.totalPlayers,0),"Acciones con balón del partido completo"],
  ["Acciones documentadas",number(c.documentedActions,0),null],
  ["Comparación por mitades",k.periods.available?"Disponible":"N/D",k.periods.reason],
  ["Marcador de cada acción",k.scoreContext.available?"Con revisión del orden":"N/D",k.scoreContext.available?"Los minutos sin orden acreditado conservan N/D.":k.scoreContext.reason],
  ["Remates vinculados a mapas",c.linkedShots+" / "+c.shots,k.playerLinks.reason]
 ];
 for(const [label,value,reason] of items){const item=make("div",undefined,"study-capability");item.append(make("dt",label),make("dd",value));if(reason)item.append(make("p",reason));host.append(item)}
}
function renderOverview(){
 const model=state.model,home=model.teams[0],away=model.teams[1],editorial=state.editorial,periodTeam=state.focusTeam||home;
 byId("studyMatchLabel").textContent=model.match.home+" "+model.match.score.join("–")+" "+model.match.away+" · "+dateLabel(model.match.date)+" · ISL "+model.match.season;
 document.title=model.match.home+"–"+model.match.away+" · Estudio de partido | FOOTBALL ANALYSIS 360°";
 byId("studyFactHeading").textContent=editorial?"El mismo volumen puede contener ocasiones diferentes":"Lo que documenta este partido";
 const halves=byId("studyHalfComparison");halves.replaceChildren();
 if(model.capabilities.periods.available){
  for(const period of periodTeam.periods){const card=make("article",undefined,"study-half-card"),xg=fact("xG del proveedor",number(period.xg));xg.className="half-xg";card.append(make("h3",periodTeam.name+" · "+period.label),fact("remates",number(period.shots,0)),xg);halves.append(card)}
 }else{
  const note=make("article",undefined,"study-coverage-gap");note.append(make("h3","Comparación por mitades · N/D"),make("p",model.capabilities.periods.reason));halves.append(note);
 }
 byId("studyFinding").textContent=editorial?
  (home.periods[0].shots===home.periods[1].shots?"Goa registró el mismo número de remates en cada mitad.":"Goa registró "+home.periods[0].shots+" remates en la primera mitad y "+home.periods[1].shots+" en la segunda.")+" La suma de xG pasó de "+number(home.periods[0].xg)+" a "+number(home.periods[1].xg)+". La pregunta para el analista es qué cambió en las situaciones que precedieron al remate.":
  home.name+" registró "+home.shots+" remates y "+number(home.xg)+" xG; "+away.name+", "+away.shots+" remates y "+number(away.xg)+" xG. Estos totales describen las acciones documentadas de este encuentro; la explicación táctica requiere revisar su contexto.";
 const teams=byId("studyTeams");teams.replaceChildren();
 for(const t of model.teams){const card=make("article",undefined,"study-team-card");card.append(make("h3",t.name),fact("goles",number(t.goals,0)),fact("remates",number(t.shots,0)),fact("xG",number(t.xg)),fact("fuera del área",t.outside+" / "+t.shots));teams.append(card)}
 byId("studyInterpretation").textContent=editorial?
  "Lectura de esta muestra: "+home.outside+" de los "+home.shots+" remates de Goa se produjeron fuera del área. La diferencia de xG entre mitades invita a estudiar la selección y el contexto de tiro. Los datos no identifican por sí solos un ajuste del entrenador, un cambio del rival o la calidad de una decisión individual.":
  "Lectura de esta muestra: "+home.name+" registró "+home.inside+" remates dentro del área y "+home.outside+" fuera; "+away.name+", "+away.inside+" dentro y "+away.outside+" fuera. Conviene revisar cómo se alcanzaron esas posiciones, qué oposición hubo y qué alternativas tenían los jugadores. Los recuentos no demuestran por sí solos un patrón táctico ni una causa del resultado.";
 renderCapabilities();
}

function filteredEvents(){return filterMatchStudyEvents(state.model,{teamId:byId("studyTeam").value,playerId:byId("studyPlayer").value,period:byId("studyPeriod").value,scoreState:byId("studyScoreState").value})}
function populatePlayers(){
 const select=byId("studyPlayer"),teamId=byId("studyTeam").value;
 select.replaceChildren();option(select,"","Todos los jugadores");
 const teams=state.model.teams.filter(t=>!teamId||t.id===teamId),known=new Set();
 for(const team of teams)for(const p of team.players){known.add(p.id);option(select,p.id,p.name+(!teamId?" · "+team.name:""))}
 for(const event of state.model.events){if((teamId&&event.teamId!==teamId)||known.has(event.playerId))continue;known.add(event.playerId);option(select,event.playerId,event.playerName+" · sin mapa individual")}
}
function populatePlayerComparison(){
 const players=state.model.teams.flatMap(team=>team.players.map(player=>({...player,teamName:team.name})));
 for(const id of ["studyComparePlayerA","studyComparePlayerB"]){const select=byId(id);select.replaceChildren();for(const player of players)option(select,player.id,player.name+" · "+player.teamName)}
 const focused=state.focusTeam?.players||[],initial=focused.length>=2?focused:players;
 const defaults=state.editorial?.players||[initial[0]?.id,initial[1]?.id];
 byId("studyComparePlayerA").value=defaults[0]||"";byId("studyComparePlayerB").value=defaults[1]||"";
}

function point(event,fullPitch){return {x:30+(100-event.y)/100*620,y:55+(100-event.x)/(fullPitch?100:50)*(fullPitch?960:480)}}
function paintShots(events){
 // A documented shot from the team's own half expands the field instead of
 // clipping the observation. Current samples keep their larger half-field view.
 const fullPitch=events.some(event=>event.x<50),height=fullPitch?960:480,length=fullPitch?105:52.5;
 const host=byId("studyShotMap"),s=svg("svg",{viewBox:"0 0 680 "+(height+105),role:"img","aria-label":"Remates localizados en "+(fullPitch?"campo completo":"medio campo")+". Ataque hacia arriba."});
 s.append(svg("rect",{x:0,y:0,width:680,height:height+105,rx:14,fill:"#0b3541"}));
 const field=svg("g",{fill:"none",stroke:"#c9e2e5","stroke-width":1.8});
 field.append(svg("rect",{x:30,y:55,width:620,height}),svg("rect",{x:30+620*(34-20.16)/68,y:55,width:620*40.32/68,height:height*16.5/length}),svg("rect",{x:30+620*(34-9.16)/68,y:55,width:620*18.32/68,height:height*5.5/length}),svg("rect",{x:30+620*(34-3.66)/68,y:45,width:620*7.32/68,height:10}),svg("circle",{cx:340,cy:55+height*11/length,r:2.4,fill:"#c9e2e5"}));
 if(fullPitch){
  field.append(svg("line",{x1:30,y1:535,x2:650,y2:535}),svg("circle",{cx:340,cy:535,r:83.4}),svg("rect",{x:30+620*(34-20.16)/68,y:55+height-height*16.5/length,width:620*40.32/68,height:height*16.5/length}),svg("rect",{x:30+620*(34-9.16)/68,y:55+height-height*5.5/length,width:620*18.32/68,height:height*5.5/length}),svg("rect",{x:30+620*(34-3.66)/68,y:55+height,width:620*7.32/68,height:10}),svg("circle",{cx:340,cy:55+height-height*11/length,r:2.4,fill:"#c9e2e5"}));
 }else field.append(svg("path",{d:"M 256.6 535 A 83.4 83.4 0 0 1 423.4 535"}));
 s.append(field,svgText(340,27,"PORTERÍA RIVAL",{fill:"#dcecef","font-size":14,"text-anchor":"middle"}),svgText(340,height+85,(fullPitch?"CAMPO COMPLETO · ":"")+"SENTIDO DEL ATAQUE ↑",{fill:"#dcecef","font-size":13,"text-anchor":"middle","font-weight":700}));
 for(const event of events){const p=point(event,fullPitch),r=event.xg===null?7:7+22*Math.sqrt(event.xg);const g=svg("g",{"data-event-id":event.id});const title=svg("title");title.textContent=event.minuteLabel+" · "+event.playerName+" · xG "+number(event.xg);g.append(title,svg("circle",{cx:p.x,cy:p.y,r:r+5,fill:"transparent",stroke:event.id===state.selected?"#fff":"transparent","stroke-width":3}),svg("circle",{cx:p.x,cy:p.y,r,fill:event.goal?"#f4d16e":"#eaf3f3",stroke:"#092c3d","stroke-width":1.5,opacity:.94}));g.addEventListener("click",()=>{state.selected=event.id;renderEvents()});s.append(g)}
 host.replaceChildren(s);
}
function renderDetail(event){
 const host=byId("studyEventDetail");host.replaceChildren();delete host.dataset.eventId;
 if(!event){host.append(make("p","No hay remates documentados con estos filtros."));return}
 host.dataset.eventId=event.id;
 host.append(make("h3",event.minuteLabel+" · "+event.playerName),make("p","Marcador en orden "+state.model.match.home+" – "+state.model.match.away,"muted"));
 const dl=make("dl");
 for(const [label,value] of [["Marcador antes",scoreLabel(event.scoreContext.before)],["Marcador después",scoreLabel(event.scoreContext.after)],["xG del proveedor",number(event.xg)],["Localización",event.inside?"Dentro del área":"Fuera del área"],["Situación",event.situationLabel],["Resultado",event.goal?"Gol":event.outcome==="Miss"?"Fuera":event.outcome==="AttemptSaved"?"Intento detenido*":event.outcome]]){
  const box=make("div");box.append(make("dt",label),make("dd",value));dl.append(box);
 }
 host.append(dl);
 if(event.scoreContext.reason)host.append(make("p",event.scoreContext.reason,"study-score-pending"));
 if(event.playerLinked===false)host.append(make("p","Este remate conserva la identidad de su fuente, pero no se ha vinculado a un mapa individual por ID. No se asigna a otro jugador por coincidencia de nombre.","study-score-pending"));
 host.append(link(state.model.match.sourceUrl,"Abrir acta del partido"),make("p","Registro "+event.id+" · jugador "+event.playerId,"event-id"));
 if(event.outcome==="AttemptSaved")host.append(make("p","*Etiqueta del proveedor; este estudio no distingue paradas de bloqueos.","muted"));
 host.append(make("p","Minuto de juego; no es una marca sincronizada del vídeo.","muted"));
}
function renderEvents(){
 const events=filteredEvents();
 if(!events.some(e=>e.id===state.selected))state.selected=events[0]?.id||null;
 const xg=!events.length||events.some(e=>e.xg===null)?null:events.reduce((sum,e)=>sum+e.xg,0);
 const selection=id=>byId(id).selectedOptions[0]?.textContent||"";
 byId("studyFilterContext").textContent=[selection("studyTeam"),selection("studyPlayer"),selection("studyPeriod"),"Marcador previo: "+selection("studyScoreState")].join(" · ");
 byId("studyFilteredSummary").textContent=events.length+" remates · "+number(xg)+" xG · "+events.filter(e=>e.inside).length+" dentro del área · "+events.filter(e=>!e.inside).length+" fuera";
 paintShots(events);renderDetail(events.find(e=>e.id===state.selected));
 const list=byId("studyEventList");list.replaceChildren();
 for(const e of events){const b=make("button",undefined,"study-event-button");b.type="button";b.dataset.eventId=e.id;b.setAttribute("aria-pressed",String(e.id===state.selected));b.append(make("span",e.minuteLabel+" · "+e.playerName),make("span",(e.goal?"Gol · ":"")+number(e.xg)+" xG"));b.addEventListener("click",()=>{state.selected=e.id;renderEvents()});list.append(b)}
 if(!events.length)list.append(make("p","No hay remates documentados con estos filtros. Esta ausencia no permite valorar el rendimiento en ese contexto.","study-empty"));
}
function paintHeat(player,maximum){const s=svg("svg",{viewBox:"0 0 640 440",role:"img","aria-label":"Acciones con balón de "+player.name+"; partido completo; escala compartida."});s.append(svg("rect",{width:640,height:440,rx:10,fill:"#0b3541"}));for(const [x,y,n] of player.cells){if(n)s.append(svg("rect",{x:18+x*604/16,y:38+(11-y)*364/12,width:604/16+.3,height:364/12+.3,fill:"#f4d16e",opacity:.15+.8*n/maximum}))}const field=svg("g",{stroke:"#dcecef","stroke-width":1.3,fill:"none"});field.append(svg("rect",{x:18,y:38,width:604,height:364}),svg("line",{x1:320,y1:38,x2:320,y2:402}),svg("circle",{cx:320,cy:220,r:52}),svg("rect",{x:18,y:112,width:95,height:216}),svg("rect",{x:527,y:112,width:95,height:216}),svg("rect",{x:18,y:171,width:32,height:98}),svg("rect",{x:590,y:171,width:32,height:98}));s.append(field,svgText(18,23,"ACCIONES CON BALÓN",{fill:"#dcecef","font-size":13}),svgText(18,425,"Partido completo",{fill:"#dcecef","font-size":13}),svgText(621,425,"ATAQUE →",{fill:"#dcecef","font-size":13,"text-anchor":"end"}));return s}
function renderPlayers(){
 const all=state.model.teams.flatMap(team=>team.players.map(player=>({...player,teamName:team.name})));
 const players=["studyComparePlayerA","studyComparePlayerB"].map(id=>all.find(p=>p.id===byId(id).value));
 if(players.some(p=>!p))throw Error("No se pudo vincular la muestra individual por identificador.");
 byId("studyPlayersHeading").textContent=state.editorial&&players[0].id===state.editorial.players[0]&&players[1].id===state.editorial.players[1]?"Nemil y Chiki: qué aportaron en este partido":"Comparar acciones de dos jugadores del partido";
 const maximum=Math.max(1,...players.flatMap(p=>p.cells.map(c=>c[2]))),host=byId("studyPlayerMaps");host.replaceChildren();
 for(const p of players){
  const card=make("article",undefined,"study-player-card");
  card.append(make("h3",p.name),make("p",p.teamName+" · "+p.actions+" acciones documentadas con balón · partido completo","muted"),make("span",p.id,"player-id"),paintHeat(p,maximum));
  if(p.shotLinkageComplete===false)card.append(make("p","Remates vinculados al ID: "+p.shots+". Hay "+p.unlinkedTeamShots+" remates del equipo pendientes de vincular a mapas; este recuento no acredita su total individual.","study-score-pending"));
  host.append(card);
 }
 byId("studyHeatScale").textContent="Escala común: máxima intensidad = "+maximum+" acciones por celda. La misma intensidad significa el mismo recuento en ambos mapas.";
 const table=make("table"),caption=make("caption","Muestra del "+dateLabel(state.model.match.date)+" · comparación descriptiva, sin ajuste por minutos"),head=make("thead"),tr=make("tr"),body=make("tbody");
 for(const text of ["Métrica",...players.map(p=>p.name+(p.shotLinkageComplete===false?" · vínculo de remates parcial":""))]){const th=make("th",text);th.scope="col";tr.append(th)}head.append(tr);
 for(const [label,value] of [["Remates vinculados al ID",p=>p.shots],["Dentro / fuera del área",p=>p.inside+" / "+p.outside],["xG del proveedor",p=>number(p.xg)],["xG por remate",p=>number(p.xgPerShot,3)],["Acciones con balón",p=>p.actions],["Minutos acreditados",()=>"N/D"]]){
  const row=make("tr"),th=make("th",label);th.scope="row";row.append(th);players.forEach(p=>row.append(make("td",String(value(p)))));body.append(row);
 }
 table.append(caption,head,body);byId("studyPlayerTable").replaceChildren(table);
 if(players.some(p=>p.shotLinkageComplete===false))byId("studyPlayerTable").append(make("p","Remates y xG se calculan solo con los registros vinculados al identificador mostrado. Un cero significa ningún remate encontrado con ese ID; no resuelve los remates pendientes de vinculación.","study-note"));
}

function selectEvent(id){const e=state.model.events.find(x=>x.id===id);if(!e)return;byId("studyTeam").value=e.teamId;populatePlayers();byId("studyPlayer").value=e.playerId;byId("studyPeriod").value="";byId("studyScoreState").value="";state.selected=e.id;renderEvents();byId("studyMapHeading").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}
function recordButton(event,label=event.minuteLabel+" · "+number(event.xg)+" xG"){
 const button=make("button","Ver registro · "+label);button.type="button";button.dataset.reviewEvent=event.id;button.addEventListener("click",()=>selectEvent(event.id));return button;
}
function goalComparison(){
 const selected=state.editorial.goalComparison.map(reference=>{
  const event=state.model.events.find(e=>e.id===reference.id);
  if(!event||!event.goal||event.playerId!==reference.playerId||event.teamId!==state.model.teams[0].id)throw Error("Falta un gol vinculado a los jugadores de la comparación.");
  return {...reference,event};
 });
 const card=make("article",undefined,"study-review-card study-review-comparison"),goals=make("div",undefined,"study-review-goals");card.dataset.reviewComparison="nemil-chiki";
 card.append(make("h3","Nemil y Chiki · dos goles, dos momentos"));
 if(selected.every(({event:e})=>e.scoreContext.status==="known"&&e.scoreContext.before[1]-e.scoreContext.before[0]===2))card.append(make("p","Dato documentado: ambos goles redujeron una desventaja de dos goles, en momentos distintos del partido. El minuto y el marcador contextualizan la acción; no determinan quién rindió mejor."));
 card.append(make("p","Marcadores en orden "+state.model.match.home+" – "+state.model.match.away,"muted"));
 for(const {event,name} of selected){
  const action=make("section",undefined,"study-review-goal"),scores=make("div",undefined,"study-review-scores"),buttons=make("div",undefined,"review-buttons");
  action.append(make("h4",name+" · "+event.minuteLabel),make("p","Gol · "+number(event.xg)+" xG del proveedor"));
  scores.append(fact("Marcador antes",scoreLabel(event.scoreContext.before)),fact("Marcador después",scoreLabel(event.scoreContext.after)));action.append(scores);
  if(event.scoreContext.reason)action.append(make("p",event.scoreContext.reason,"study-score-pending"));
  buttons.append(recordButton(event,name+" "+event.minuteLabel));action.append(buttons);goals.append(action);
 }
 card.append(goals,make("p","Pregunta de visionado: ¿cómo recibió cada jugador, qué oposición encontró y qué alternativas tenía el poseedor antes del último pase? Contrastar las secuencias antes de atribuirles funciones complementarias."));
 const hypothesis=make("div",undefined,"study-review-hypothesis");hypothesis.append(make("strong","Hipótesis de trabajo · pendiente de visionado"),make("p","Dos opciones de pase a distinta altura y cobertura por detrás ante pérdida. Si el visionado confirma que esa coordinación responde a una necesidad del equipo, ensayarla en una tarea de finalización y revisar su efecto en nuevas secuencias."));card.append(hypothesis);
 return card;
}
function renderReview(){
 const host=byId("studyReviewCards");host.replaceChildren();
 if(state.editorial){
  host.append(goalComparison());
  for(const c of state.editorial.questions){
   const card=make("article",undefined,"study-review-card"),buttons=make("div",undefined,"review-buttons");card.append(make("h3",c.title));
   for(const id of c.ids){const e=state.model.events.find(x=>x.id===id);if(!e)throw Error("Falta una acción de referencia del estudio.");buttons.append(recordButton(e))}
   card.append(make("p",c.question),buttons);host.append(card);
  }
  byId("studyReviewHelp").textContent="Pulsa «Ver vídeo» para revisar las referencias disponibles dentro de la plataforma. «Ver registro» abre su detalle estadístico.";
 }else{
  for(const team of state.focusTeam?[state.focusTeam]:state.model.teams){
   const events=state.model.events.filter(e=>e.teamId===team.id);
   const chosen=[events.find(e=>e.inside),events.find(e=>!e.inside)].filter(Boolean);
   const card=make("article",undefined,"study-review-card"),buttons=make("div",undefined,"review-buttons");
   card.append(make("h3",team.name+" · preparación del remate"),make("p","¿Qué presión recibió el rematador y qué opciones de pase había? Revisar el origen y la oposición de estas acciones antes de atribuir una intención o proponer un ejercicio."));
   for(const event of chosen)buttons.append(recordButton(event,event.playerName+" · "+event.minuteLabel));
   if(!chosen.length)card.append(make("p","No hay remates documentados de este equipo para seleccionar una secuencia."));
   card.append(buttons);host.append(card);
  }
  const goals=state.model.events.filter(event=>event.goal&&(!state.focusTeam||event.teamId===state.focusTeam.id)),card=make("article",undefined,"study-review-card"),buttons=make("div",undefined,"review-buttons");
  card.append(make("h3","Acciones con gol · confirmar la secuencia"),make("p","¿Cómo se alcanzó la posición de remate y qué alternativas tenía el poseedor antes del último pase? Cada enlace abre el registro; la explicación de los apoyos y movimientos requiere visionado."));
  for(const event of goals)buttons.append(recordButton(event,event.playerName+" · "+event.minuteLabel));
  if(!goals.length)card.append(make("p",state.focusTeam?"No hay goles documentados de este equipo en el encuentro.":"No hay goles documentados en este encuentro."));
  card.append(buttons);host.append(card);
  byId("studyReviewHelp").textContent="«Ver registro» abre la acción documentada. No hay referencias de vídeo vinculadas a esta selección en el estudio.";
 }
}
function renderSources(){
 const m=state.model,host=byId("studySources");host.replaceChildren(link(m.match.sourceUrl,"Acta oficial ISL · "+m.match.islId));
 if(state.editorial?.chronicleUrl)host.append(link(state.editorial.chronicleUrl,"Crónica oficial del partido"));
 host.append(link(m.provenance.sourceUrl,"Proveedor de eventos: "+m.provenance.provider),link(m.provenance.termsUrl,"Condiciones del proveedor"),link(m.provenance.coordinateDocumentation,"Método de coordenadas y xG"),link(state.entry.sources.spatial,"Archivo de remates documentados"),link(state.entry.sources.grids,"Archivo de acciones individuales"));
 const limits=byId("studyLimits");limits.replaceChildren();for(const item of m.limits)limits.append(make("li",item));
 limits.append(make("li","Archivo espacial validado el "+m.provenance.updatedAt+". Partido del "+dateLabel(m.match.date)+": no es una estadística de temporada ni implica que sea el último encuentro del equipo."));
}
function clearStudy(){
 state.controller?.abort();state.controller=null;state.video?.destroy();state.video=null;
 state.model=null;state.entry=null;state.editorial=null;state.focusTeam=null;state.selected=null;state.fixture=null;state.activeKey=null;state.pendingKey=null;state.loadedClub=null;
 const fixture=byId("studyFixtureContent");fixture.hidden=true;fixture.replaceChildren();delete fixture.dataset.fixtureKey;
 byId("studyTeamContext").textContent="";byId("studyTeamContext").hidden=true;
 const content=byId("studyContent");content.hidden=true;delete content.dataset.matchId;
 byId("studyPrint").disabled=true;byId("studyRetry").hidden=true;
 for(const id of ["studyCapabilities","studyHalfComparison","studyFinding","studyTeams","studyFilterContext","studyFilteredSummary","studyShotMap","studyEventDetail","studyEventList","studyPlayerMaps","studyHeatScale","studyPlayerTable","studyReviewCards","studyInterpretation","studySources","studyLimits"])byId(id).replaceChildren();
 delete byId("studyEventDetail").dataset.eventId;
 for(const id of ["studyTeam","studyPlayer","studyComparePlayerA","studyComparePlayerB"])byId(id).replaceChildren();
 for(const id of ["studyPeriod","studyScoreState"]){byId(id).value="";byId(id).disabled=true}
 const previous=byId("studyVideoReferences"),next=previous.cloneNode(false);delete next.dataset.status;previous.replaceWith(next);
 byId("studyMatchLabel").textContent="Elige un equipo y uno de sus partidos de la temporada.";
 byId("studyPlayersHeading").textContent="Comparar acciones de dos jugadores del partido";
 document.title="Estudio de partido | FOOTBALL ANALYSIS 360°";
 updateMultiAnalysisLink();
}
function unavailable(message,{retry=false}={}){
 const status=byId("studyStatus");status.dataset.error="true";status.textContent="N/D · "+message;byId("studyRetry").hidden=!retry;
}
function setMatchUrl(matchId){
 const url=new URL(location.href);if(matchId)url.searchParams.set("match",matchId);else url.searchParams.delete("match");if(state.club)url.searchParams.set("studyTeam",state.club);url.searchParams.delete("review");history.replaceState(null,"",url);
}
function verifyCatalogIdentity(model,entry){
 const m=model.match;
 if(m.islId!==entry.id||m.id!==entry.providerMatchId||m.date!==entry.date||m.home!==entry.home||m.away!==entry.away||JSON.stringify(m.score)!==JSON.stringify(entry.score))throw Error("La identidad del partido no coincide con el catálogo.");
 for(const key of ["shots","totalPlayers","documentedActions","linkedShots","unlinkedShots"])if(model.coverage[key]!==entry.coverage[key])throw Error("La cobertura de la evidencia ha cambiado; es necesario actualizar el catálogo.");
 for(const key of ["periods","scoreContext","playerLinks"])if(model.capabilities[key].available!==entry.capabilities[key].available)throw Error("Las capacidades del partido no coinciden con el catálogo.");
}
async function fetchJSON(url,signal){
 const controller=new AbortController(),abort=()=>controller.abort(),timeout=setTimeout(abort,12000);
 if(signal?.aborted)abort();else signal?.addEventListener("abort",abort,{once:true});
 try{const response=await fetch(url,{cache:"no-store",signal:controller.signal});if(!response.ok)throw Error("Archivo no disponible (HTTP "+response.status+").");return await response.json()}
 finally{clearTimeout(timeout);signal?.removeEventListener("abort",abort)}
}
async function loadMatch(matchId,{updateUrl=false}={}){
 const version=++state.version;clearStudy();
 const row=visibleFixtures().find(match=>match.key===matchId),entry=row?.study||null;
 byId("studyMatchSelect").value=row?.key||"";
 if(updateUrl)setMatchUrl(row?.key||"");
 updateTeamContext();
 if(!row){unavailable("Selecciona uno de los partidos disponibles para este equipo.");return}
 state.fixture=row;state.activeKey=row.key;state.loadedClub=state.club;
 updateMultiAnalysisLink();
 if(!entry){
  renderFixtureSummary(row);
  const status=byId("studyStatus");status.dataset.error="false";
  status.textContent=row.kind==="played"?"Resultado disponible. Análisis avanzado de este encuentro: N/D.":"Partido del calendario sin resultado registrado. Análisis avanzado: N/D.";
  return;
 }
 const status=byId("studyStatus");status.dataset.error="false";status.textContent="Comprobando los datos de "+entry.home+"–"+entry.away+"…";
 state.pendingKey=row.key;
 const controller=new AbortController();state.controller=controller;
 try{
  const [spatial,grids]=await Promise.all([entry.sources.spatial,entry.sources.grids].map(url=>fetchJSON(url,controller.signal)));
  if(version!==state.version)return;
  const model=buildAvailableMatchStudy(spatial,grids,entry.id);verifyCatalogIdentity(model,entry);
  state.model=model;state.entry=entry;
  state.focusTeam=state.club?model.teams.find(team=>canonicalStudyTeam(team.name)===state.club)||null:null;
  // The Goa coaching profile applies to Goa. A visitor's club route opens its
  // own evidence and neutral questions, while direct demo links keep the case.
  state.editorial=!state.club||state.focusTeam?.id===model.teams[0].id?matchStudyEditorial(model):null;
  renderOverview();renderTeamContext();
  const team=byId("studyTeam");option(team,"","Todos los equipos");for(const t of model.teams)option(team,t.id,t.name);team.value=state.focusTeam?.id||(state.editorial?model.teams[0].id:"");
  byId("studyPeriod").disabled=!model.capabilities.periods.available;
  byId("studyScoreState").disabled=!model.capabilities.scoreContext.available;
  byId("studyPeriod").title=model.capabilities.periods.reason||"";byId("studyScoreState").title=model.capabilities.scoreContext.reason||"";
  populatePlayers();populatePlayerComparison();renderEvents();renderPlayers();renderReview();renderSources();
  byId("studyContent").dataset.matchId=model.match.islId;byId("studyContent").hidden=false;byId("studyPrint").disabled=false;
  status.textContent="Muestra de un partido: "+model.coverage.shots+" remates localizados · "+model.coverage.totalPlayers+" jugadores con mapa · fuente PitchAPI · acta ISL "+model.match.islId+". "+(model.capabilities.periods.available&&model.capabilities.playerLinks.available?"Consulta el alcance de cada análisis.":"Cobertura parcial: los análisis sin datos suficientes se muestran N/D.");
  if(state.editorial?.videoManifest){
   const host=byId("studyVideoReferences"),reviewRoot=byId("studyReviewCards");
   void mountStudyVideoReferences({host,reviewRoot,model,manifestUrl:state.editorial.videoManifest}).then(result=>{if(version!==state.version)result.destroy();else state.video=result});
  }else{const host=byId("studyVideoReferences");host.dataset.status="unavailable";host.append(make("p","Vídeo vinculado: N/D. Puedes examinar los registros de remate y los mapas individuales.","study-video-status"))}
 }catch(error){
  if(version!==state.version)return;
  clearStudy();byId("studyMatchSelect").value=row.key;updateMultiAnalysisLink(row.key);
  unavailable("No se pudo cargar un estudio verificable. "+String(error.message||error),{retry:true});
 }finally{if(version===state.version)state.pendingKey=null}
}
async function initialize(){
 const sourceVersion=++state.sourcesVersion;++state.version;clearStudy();state.sourcesLoading=true;
 byId("studyMatchSelect").disabled=true;byId("studyClubSelect").disabled=true;
 const status=byId("studyStatus");status.dataset.error="false";status.textContent="Consultando los partidos de la temporada…";
 renderCalendarStatus();
 const read=async url=>{const response=await boundedFetch(url,{cache:"no-store"});if(!response.ok)throw Error("Archivo no disponible (HTTP "+response.status+").");return response.json()};
 const catalogRequest=read(CATALOG).then(validateMatchStudyCatalog);
 const complete=Promise.allSettled([catalogRequest,resultsStore.refresh(),read(STUDY_SCHEDULE_URL).then(validateStudySchedule)]);
 // The local analysis can open while independent calendar sources are loading.
 try{
  const catalog=await catalogRequest;if(sourceVersion!==state.sourcesVersion)return;
  state.catalog=catalog;state.catalogError=false;
  state.index=buildStudyFixtureIndex({catalog});
  void applyRequestedSelection({early:true});
 }catch(_){if(sourceVersion!==state.sourcesVersion)return;state.catalogError=true}
 const sources=await complete;if(sourceVersion!==state.sourcesVersion)return;
 state.catalogError=sources[0].status!=="fulfilled";
 if(sources[0].status==="fulfilled")state.catalog=sources[0].value;
 state.results=resultsStore.state;
 state.scheduleError=sources[2].status!=="fulfilled";
 if(sources[2].status==="fulfilled"){
  const next=sources[2].value;
  if(state.schedule&&Date.parse(next.updated_at)<Date.parse(state.schedule.updated_at))state.scheduleError=true;
  else state.schedule=next;
 }
 state.sourcesLoading=false;
 try{
  state.index=buildStudyFixtureIndex({catalog:state.catalog,results:state.results.data,schedule:state.schedule});
  await applyRequestedSelection();
 }catch(error){
  ++state.version;clearStudy();state.index=null;renderFixtureSelectors();
  unavailable("No se pudo construir una lista verificable de partidos. "+String(error.message||error));
  byId("studyCalendarRetry").hidden=false;
 }
}
byId("studyClubSelect").addEventListener("change",()=>{
 state.club=byId("studyClubSelect").value;const url=new URL(location.href);
 if(url.pathname.endsWith("/caso-goa-kerala.html"))url.pathname=url.pathname.replace(/caso-goa-kerala\.html$/,"estudio-partido.html");
 const origins=url.searchParams.getAll("studyFrom");if(origins.length!==1||!["piloto-isl","rival"].includes(origins[0]))url.searchParams.delete("studyFrom");
 if(state.club)url.searchParams.set("studyTeam",state.club);else{url.searchParams.delete("studyTeam");url.searchParams.delete("studyFrom")}
 url.searchParams.delete("match");url.searchParams.delete("review");history.replaceState(null,"",url);
 ++state.version;clearStudy();updateTeamContext();renderFixtureSelectors();renderTeamContext();
 const status=byId("studyStatus");status.dataset.error="false";status.textContent=state.club?"Selecciona uno de los partidos de "+state.club+".":"Selecciona un partido de la temporada.";
});
byId("studyCalendarRetry").addEventListener("click",()=>{void initialize()});
byId("studyMatchSelect").addEventListener("change",()=>{void loadMatch(byId("studyMatchSelect").value,{updateUrl:true})});
byId("studyTeam").addEventListener("change",()=>{if(!state.model)return;populatePlayers();renderEvents()});
for(const id of ["studyPlayer","studyPeriod","studyScoreState"])byId(id).addEventListener("change",()=>{if(state.model)renderEvents()});
for(const id of ["studyComparePlayerA","studyComparePlayerB"])byId(id).addEventListener("change",()=>{if(state.model)renderPlayers()});
byId("studyRetry").addEventListener("click",()=>{if(state.index)void loadMatch(byId("studyMatchSelect").value);else void initialize()});
byId("studyPrint").addEventListener("click",()=>{if(state.model)window.print()});
window.addEventListener("popstate",()=>{if(state.index)void applyRequestedSelection()});
let methodWasOpen=false;window.addEventListener("beforeprint",()=>{methodWasOpen=byId("studyMethod").open;byId("studyMethod").open=true});window.addEventListener("afterprint",()=>{byId("studyMethod").open=methodWasOpen});
void initialize();
