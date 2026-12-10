import {buildMatchStudy, filterMatchStudyEvents} from "./match-study-engine.js?v=20261210-public-report";
import {mountStudyVideoReferences} from "./match-study-video-references.js?v=20261210-startup";
import {studyComparisonReturnLink} from "./isl-player-comparison-context.js?v=20261210-public-report";

const SPATIAL="./data/verified/isl-current-spatial-evidence-2026-12-07.json";
const GRIDS="./data/verified/isl-player-action-heatmaps-194669.json";
const SVG="http://www.w3.org/2000/svg";
const byId=id=>document.getElementById(id);
const number=(n,d=2)=>n===null||n===undefined?"N/D":n.toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:d});
const scoreLabel=score=>score===null?"N/D":score.join("–");
const make=(tag,text,className)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e};
const svg=(tag,attrs={})=>{const e=document.createElementNS(SVG,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
const svgText=(x,y,text,attrs={})=>{const e=svg("text",{x,y,...attrs});e.textContent=text;return e};
const link=(url,label)=>{const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const option=(select,value,label)=>{const o=make("option",label);o.value=value;select.append(o)};
const state={model:null,selected:null,loading:false};
const backComparison=byId("studyBackComparison");
if(backComparison)backComparison.href=studyComparisonReturnLink(location.search);

function fact(label,value){const e=make("div");e.append(make("strong",value),make("span",label));return e}
function renderOverview(){
 const model=state.model,goa=model.teams[0];
 const matchDate=new Intl.DateTimeFormat("es-ES",{dateStyle:"long",timeZone:"UTC"}).format(new Date(model.match.date+"T12:00:00Z"));
 byId("studyMatchLabel").textContent=model.match.home+" "+model.match.score.join("–")+" "+model.match.away+" · "+matchDate+" · ISL "+model.match.season;
 const halves=byId("studyHalfComparison");halves.replaceChildren();
 for(const p of goa.periods){const card=make("article",undefined,"study-half-card"),xg=fact("xG del proveedor",number(p.xg));xg.className="half-xg";card.append(make("h3","FC Goa · "+p.label),fact("remates",number(p.shots,0)),xg);halves.append(card)}
 byId("studyFinding").textContent="Goa registró el mismo número de remates en cada mitad. La suma de xG pasó de "+number(goa.periods[0].xg)+" a "+number(goa.periods[1].xg)+". La pregunta para el analista es qué cambió en las situaciones que precedieron al remate.";
 const teams=byId("studyTeams");teams.replaceChildren();
 for(const t of model.teams){const card=make("article",undefined,"study-team-card");card.append(make("h3",t.name),fact("goles",number(t.goals,0)),fact("remates",number(t.shots,0)),fact("xG",number(t.xg)),fact("fuera del área",t.outside+" / "+t.shots));teams.append(card)}
 byId("studyInterpretation").textContent="Lectura de esta muestra: "+goa.outside+" de los "+goa.shots+" remates de Goa se produjeron fuera del área. La diferencia de xG entre mitades invita a estudiar la selección y el contexto de tiro. Los datos no identifican por sí solos un ajuste del entrenador, un cambio del rival o la calidad de una decisión individual.";
}
function filteredEvents(){return filterMatchStudyEvents(state.model,{teamId:byId("studyTeam").value,playerId:byId("studyPlayer").value,period:byId("studyPeriod").value,scoreState:byId("studyScoreState").value})}
function populatePlayers(){const select=byId("studyPlayer"),team=state.model.teams.find(t=>t.id===byId("studyTeam").value);select.replaceChildren();option(select,"","Todos los jugadores");for(const p of team.players)option(select,p.id,p.name)}
function point(e){return {x:30+e.y/100*620,y:55+(100-e.x)/50*480}}
function paintShots(events){
 const host=byId("studyShotMap"),s=svg("svg",{viewBox:"0 0 680 585",role:"img","aria-label":"Remates localizados en medio campo. Ataque hacia arriba."});
 s.append(svg("rect",{x:0,y:0,width:680,height:585,rx:14,fill:"#0b3541"}));
 const field=svg("g",{fill:"none",stroke:"#c9e2e5","stroke-width":1.8});
 field.append(svg("rect",{x:30,y:55,width:620,height:480}),svg("rect",{x:30+620*(34-20.16)/68,y:55,width:620*40.32/68,height:480*16.5/52.5}),svg("rect",{x:30+620*(34-9.16)/68,y:55,width:620*18.32/68,height:480*5.5/52.5}),svg("rect",{x:30+620*(34-3.66)/68,y:45,width:620*7.32/68,height:10}),svg("path",{d:"M 256.6 535 A 83.4 83.4 0 0 1 423.4 535"}),svg("circle",{cx:340,cy:55+480*11/52.5,r:2.4,fill:"#c9e2e5"}));
 s.append(field,svgText(340,27,"PORTERÍA RIVAL",{fill:"#dcecef","font-size":14,"text-anchor":"middle"}),svgText(340,565,"SENTIDO DEL ATAQUE ↑",{fill:"#dcecef","font-size":13,"text-anchor":"middle","font-weight":700}));
 for(const e of events){const p=point(e),r=e.xg===null?7:7+22*Math.sqrt(e.xg);const g=svg("g",{"data-event-id":e.id});const title=svg("title");title.textContent=e.minuteLabel+" · "+e.playerName+" · xG "+number(e.xg);g.append(title,svg("circle",{cx:p.x,cy:p.y,r:r+5,fill:"transparent",stroke:e.id===state.selected?"#fff":"transparent","stroke-width":3}),svg("circle",{cx:p.x,cy:p.y,r,fill:e.goal?"#f4d16e":"#eaf3f3",stroke:"#092c3d","stroke-width":1.5,opacity:.94}));g.addEventListener("click",()=>{state.selected=e.id;renderEvents()});s.append(g)}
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
function paintHeat(player,maximum){const s=svg("svg",{viewBox:"0 0 640 440",role:"img","aria-label":"Acciones con balón de "+player.name+"; partido completo; escala compartida."});s.append(svg("rect",{width:640,height:440,rx:10,fill:"#0b3541"}));for(const [x,y,n] of player.cells){if(n)s.append(svg("rect",{x:18+x*604/16,y:38+y*364/12,width:604/16+.3,height:364/12+.3,fill:"#f4d16e",opacity:.15+.8*n/maximum}))}const field=svg("g",{stroke:"#dcecef","stroke-width":1.3,fill:"none"});field.append(svg("rect",{x:18,y:38,width:604,height:364}),svg("line",{x1:320,y1:38,x2:320,y2:402}),svg("circle",{cx:320,cy:220,r:52}),svg("rect",{x:18,y:112,width:95,height:216}),svg("rect",{x:527,y:112,width:95,height:216}),svg("rect",{x:18,y:171,width:32,height:98}),svg("rect",{x:590,y:171,width:32,height:98}));s.append(field,svgText(18,23,"ACCIONES CON BALÓN",{fill:"#dcecef","font-size":13}),svgText(18,425,"Partido completo",{fill:"#dcecef","font-size":13}),svgText(621,425,"ATAQUE →",{fill:"#dcecef","font-size":13,"text-anchor":"end"}));return s}
function renderPlayers(){const goa=state.model.teams[0],players=["p_0irspC","p_3DlFFr"].map(id=>goa.players.find(p=>p.id===id));if(players.some(p=>!p))throw Error("No se pudo vincular la muestra individual por identificador.");const maximum=Math.max(1,...players.flatMap(p=>p.cells.map(c=>c[2]))),host=byId("studyPlayerMaps");host.replaceChildren();for(const p of players){const card=make("article",undefined,"study-player-card");card.append(make("h3",p.name),make("p",p.actions+" acciones documentadas con balón · partido completo","muted"),make("span",p.id,"player-id"),paintHeat(p,maximum));host.append(card)}byId("studyHeatScale").textContent="Escala común: máxima intensidad = "+maximum+" acciones por celda. La misma intensidad significa el mismo recuento en ambos mapas.";const table=make("table"),caption=make("caption","Muestra del 29/11/2026 · comparación descriptiva, sin ajuste por minutos"),head=make("thead"),tr=make("tr"),body=make("tbody");for(const text of ["Métrica",...players.map(p=>p.name)]){const th=make("th",text);th.scope="col";tr.append(th)}head.append(tr);for(const [label,value] of [["Remates",p=>p.shots],["Dentro / fuera del área",p=>p.inside+" / "+p.outside],["xG del proveedor",p=>number(p.xg)],["xG por remate",p=>number(p.xgPerShot,3)],["Acciones con balón",p=>p.actions],["Minutos acreditados",()=>"N/D"]]){const row=make("tr"),th=make("th",label);th.scope="row";row.append(th);players.forEach(p=>row.append(make("td",String(value(p)))));body.append(row)}table.append(caption,head,body);byId("studyPlayerTable").replaceChildren(table)}
function selectEvent(id){const e=state.model.events.find(x=>x.id===id);if(!e)return;byId("studyTeam").value=e.teamId;populatePlayers();byId("studyPlayer").value=e.playerId;byId("studyPeriod").value="";byId("studyScoreState").value="";state.selected=e.id;renderEvents();byId("studyMapHeading").scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"start"})}
function recordButton(event,label=event.minuteLabel+" · "+number(event.xg)+" xG"){
 const button=make("button","Ver registro · "+label);button.type="button";button.dataset.reviewEvent=event.id;button.addEventListener("click",()=>selectEvent(event.id));return button;
}
function goalComparison(){
 const selected=[{id:"s_1y72I1",playerId:"p_0irspC",name:"Nemil"},{id:"s_0r5BuC",playerId:"p_3DlFFr",name:"Chiki"}].map(reference=>{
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
 const cases=[{title:"Nemil · antes y después",ids:["s_4WoYe7","s_1y72I1"],question:"¿Qué opciones de pase y qué presión había antes del tiro de 65′? ¿Cómo se alcanza la posición de remate de 67′? Comparar la preparación de ambas acciones, sin asumir la causa del cambio."},{title:"Vallejo · remate dentro del área",ids:["s_0MVU5p"],question:"¿Cómo se genera el remate de 74′ y qué apoyos y opciones había en ese momento? Revisar el origen, el pase previo y la oposición antes de proponer una tarea."},{title:"Nemil · segunda ocasión",ids:["s_1zKU3m"],question:"¿La acción de 75′ repite un mecanismo de la de 67′ o responde a una situación diferente? Contrastar las secuencias antes de hablar de un patrón ofensivo."}];
 const host=byId("studyReviewCards");host.replaceChildren(goalComparison());
 for(const c of cases){
  const card=make("article",undefined,"study-review-card"),buttons=make("div",undefined,"review-buttons");card.append(make("h3",c.title));
  for(const id of c.ids){const e=state.model.events.find(x=>x.id===id);if(!e)throw Error("Falta una acción de referencia del estudio.");buttons.append(recordButton(e))}
  card.append(make("p",c.question),buttons);host.append(card);
 }
}
function renderSources(){const m=state.model;byId("studySources").replaceChildren(link(m.match.sourceUrl,"Acta oficial ISL · "+m.match.islId),link("https://www.indiansuperleague.com/news/kerala-blasters-hold-off-goa-to-secure-3-2-win","Crónica oficial del partido"),link(m.provenance.sourceUrl,"Proveedor de eventos: "+m.provenance.provider),link(m.provenance.termsUrl,"Condiciones del proveedor"),link(m.provenance.coordinateDocumentation,"Método de coordenadas y xG"),link(SPATIAL,"Archivo de remates documentados"),link(GRIDS,"Archivo de acciones individuales"));const limits=byId("studyLimits");limits.replaceChildren();for(const item of m.limits)limits.append(make("li",item));limits.append(make("li","Archivo espacial validado el "+m.provenance.updatedAt+". Partido del 29/11/2026: no es el último partido de Goa ni una estadística de temporada."))}
async function load(){if(state.loading)return;state.loading=true;byId("studyRetry").hidden=true;byId("studyPrint").disabled=true;const status=byId("studyStatus");status.dataset.error="false";status.textContent="Cargando la evidencia del partido…";try{const results=await Promise.all([SPATIAL,GRIDS].map(async url=>{const response=await fetch(url,{cache:"no-store"});if(!response.ok)throw Error("Archivo no disponible (HTTP "+response.status+").");return response.json()}));state.model=buildMatchStudy(...results);renderOverview();const team=byId("studyTeam");team.replaceChildren();for(const t of state.model.teams)option(team,t.id,t.name);populatePlayers();renderEvents();renderPlayers();renderReview();renderSources();byId("studyContent").hidden=false;void mountStudyVideoReferences({host:byId("studyVideoReferences"),reviewRoot:byId("studyReviewCards"),model:state.model,manifestUrl:"./data/media/goa-kerala-video-references.json"});byId("studyPrint").disabled=false;status.textContent="Muestra de un partido: "+state.model.events.length+" remates localizados · fuente PitchAPI · acta ISL "+state.model.match.islId+". Vídeo pendiente de visionado."}catch(error){state.model=null;byId("studyContent").hidden=true;byId("studyRetry").hidden=false;status.dataset.error="true";status.textContent="N/D · No se pudo cargar un estudio verificable. "+String(error.message||error)}finally{state.loading=false}}
byId("studyTeam").addEventListener("change",()=>{populatePlayers();renderEvents()});byId("studyPlayer").addEventListener("change",renderEvents);byId("studyPeriod").addEventListener("change",renderEvents);byId("studyScoreState").addEventListener("change",renderEvents);byId("studyRetry").addEventListener("click",load);byId("studyPrint").addEventListener("click",()=>window.print());let methodWasOpen=false;window.addEventListener("beforeprint",()=>{methodWasOpen=byId("studyMethod").open;byId("studyMethod").open=true});window.addEventListener("afterprint",()=>{byId("studyMethod").open=methodWasOpen});load();
