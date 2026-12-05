/* FOOTBALL ANALYSIS 360° — Estudio Visual de Rival.
   REAL 2021/22: StatsBomb Open Data, ocho partidos ISL: mapas espaciales y red real.
   ACTUAL 2026/27: LaLiga oficial, datos por jugador SIN localizaciones: no mezcla temporadas.
   El orden de los jugadores y la orientación de ataque son los datos del proveedor.
*/
(()=>{"use strict";
const D=window.__fa360SpatialRealData,C=window.__fa360CurrentPlayerLeaders;
const $=id=>document.getElementById(id);
const esc=v=>String(v??"").replace(/[&<>"']/g,x=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[x]));
const fmt=(x,n=0)=>!Number.isFinite(Number(x))?"—":Number(x).toLocaleString("es-ES",{minimumFractionDigits:n,maximumFractionDigits:n});
const state={mode:"spatial",team:"Mumbai City",player:null,currentTeam:"RC Deportivo",rank:"passes"};
const rawHash=String(window.location?.hash||"");const hash=rawHash.toLowerCase();if(hash==="#actual")state.mode="current";if(hash==="#goa")state.team="Goa";if(hash.startsWith("#club=")){state.mode="current";try{const selected=decodeURIComponent(rawHash.slice(6));if((window.__fa360AdvancedSnapshots?.["ESP_1_la-liga"]?.advanced||[]).some(x=>x.team===selected))state.currentTeam=selected}catch(e){}}
const CLANE=["Exterior izquierdo","Interior izquierdo","Central","Interior derecho","Exterior derecho"];
const ALIAS={"Mumbai City":"Mumbai City FC","Goa":"FC Goa"};
function mainNav(){
 return '<div class="appbar"><div><div class="logo">FOOTBALL ANALYSIS <b>360°</b></div><div class="subline">DEL ANÁLISIS A LA TOMA DE DECISIONES · PROYECTO CSU</div></div><div class="topactions"><a class="btn soft" href="./centro-mando.html#dafo">Centro de Mando ↗</a><button type="button" class="btn primary" data-print="1">Imprimir informe / PDF</button></div></div>';
}
function pitchOpen(kind,label){
 const grass=[0,1,2,3,4,5].map(i=>'<rect x="'+(30+115*i)+'" y="20" width="115" height="440" fill="'+(i%2?"#0e4250":"#104653")+'" opacity=".65"/>').join("");
 return '<svg class="pitch" viewBox="0 0 750 480" role="img" aria-label="'+esc(label)+'"><rect width="750" height="480" fill="#0b3645"/>'+grass;
}
function pitchLines(){
 return '<g stroke="#c9e6e2" fill="none" stroke-width="1.7" opacity=".8"><rect x="30" y="20" width="690" height="440"/><path d="M375 20 V460"/><circle cx="375" cy="240" r="67"/><circle cx="375" cy="240" r="2" fill="#c9e6e2"/><rect x="30" y="132" width="95" height="216"/><rect x="625" y="132" width="95" height="216"/><rect x="30" y="176" width="38" height="128"/><rect x="682" y="176" width="38" height="128"/><path d="M125 182 A70 70 0 0 1 125 298 M625 182 A70 70 0 0 0 625 298"/></g><text x="375" y="15" class="pitch-caps" text-anchor="middle">ATAQUE HACIA LA DERECHA → · Coordenadas normalizadas StatsBomb</text>';
}
const px=x=>30+x/120*690,py=y=>20+y/80*440;
function svgLane(A){
 const total=A.progressionLanes.reduce((a,b)=>a+b,0)||1,max=Math.max(...A.progressionLanes);
 let s=pitchOpen("lanes","Cinco carriles según pases completos que progresan hacia el último tercio");
 A.progressionLanes.forEach((v,i)=>{
  const y=20+88*i,opacity=(.13+.56*v/max).toFixed(2);
  s+='<rect x="30" y="'+y+'" width="690" height="88" fill="#ffbf31" fill-opacity="'+opacity+'"/><text x="355" y="'+(y+48)+'" class="pitch-label" style="font-size:20px;fill:white;paint-order:stroke;stroke:#0b3041;stroke-width:3">'+fmt(100*v/total,1)+'%</text><text x="45" y="'+(y+17)+'" class="lane-side" text-anchor="start">'+esc(CLANE[i])+'</text>';
 });
 return s+pitchLines()+'</svg>';
}
function svgHeat(A,player){
 const counts=player?player.heatmap:A.heatmap,high=Math.max(1,...counts);
 let s=pitchOpen("heat","Distribución espacial de acciones con balón según StatsBomb");
 for(let i=0;i<12;i++)for(let j=0;j<8;j++){
  const n=counts[i*8+j]||0;if(!n)continue;
  const alpha=Math.min(.87,.11+.75*Math.sqrt(n/high)).toFixed(2);
  s+='<rect x="'+(30+i*57.5)+'" y="'+(20+j*55)+'" width="57.5" height="55" fill="#ffbf31" fill-opacity="'+alpha+'"><title>'+n+' acciones en esta celda</title></rect>';
 }
 return s+pitchLines()+'</svg>';
}
function short(name){const x=String(name||"").split(" ");return (x.length>1?x.at(-1):x[0]).slice(0,13);}
function svgNetwork(A){
 const nodes=A.players.filter(p=>p.locCount!==0&&p.avgX!==null&&p.completed>=35).sort((a,b)=>b.completed-a.completed).slice(0,12);
 const nmap=Object.fromEntries(nodes.map(p=>[p.name,p]));
 const edges=A.edges.filter(e=>nmap[e.source]&&nmap[e.target]).slice(0,44);
 let s=pitchOpen("network","Red de pases COMPLETADOS entre futbolistas y posición media de pase, ISL histórica");
 for(const e of edges){const a=nmap[e.source],b=nmap[e.target];
  s+='<line x1="'+px(a.avgX)+'" y1="'+py(a.avgY)+'" x2="'+px(b.avgX)+'" y2="'+py(b.avgY)+'" stroke="#ffcc58" opacity="'+Math.min(.85,.2+e.passes/35).toFixed(2)+'" stroke-width="'+Math.max(1,Math.min(7,e.passes/8)).toFixed(1)+'"><title>'+esc(short(a.name)+" → "+short(b.name)+": "+e.passes+" pases completados")+'</title></line>';
 }
 s+=pitchLines();
 for(const p of nodes){const x=px(p.avgX),y=py(p.avgY);s+='<circle cx="'+x+'" cy="'+y+'" r="'+Math.max(13,Math.min(24,12+p.completed/30))+'" fill="#0f5674" stroke="#fdd375" stroke-width="2.3" opacity=".98"><title>'+esc(p.name+", "+p.completed+" pases completados")+'</title></circle><text class="pitch-label" x="'+x+'" y="'+(y+3)+'" style="font-size:9px;paint-order:stroke;stroke:#133f59;stroke-width:2">'+esc(short(p.name))+'</text>';}
 return s+'</svg>';
}
function svgShots(A){
 const max=0.25;let s=pitchOpen("shots","Remates, goles y xG según las coordenadas de StatsBomb");
 for(const v of A.shots){const r=Math.max(4,Math.min(13,4+Math.sqrt(v.xg/max)*7));
  s+='<circle cx="'+px(v.x)+'" cy="'+py(v.y)+'" r="'+r+'" fill="'+(v.goal?"#ffbb3c":"#7ccee3")+'" fill-opacity="'+(v.goal?".94":".67")+'" stroke="'+(v.goal?"#fff1c4":"#dff6f8")+'" stroke-width="'+(v.goal?"2.5":"0.8")+'"><title>'+esc(v.player+" | "+v.minute+"' | xG "+fmt(v.xg,3)+(v.goal?" | GOL":" | tiro"))+'</title></circle>';
 }
 return s+pitchLines()+'</svg>';
}
function kpi(label,value,detail){return '<div class="kpi"><div class="label">'+esc(label)+'</div><div class="number">'+esc(value)+'</div><div class="detail">'+esc(detail)+'</div></div>';}
function pitchPanel(title,small,svg,caption){
 return '<article class="panel"><div class="sectionhead"><div><h2>'+esc(title)+'</h2><p>'+esc(small)+'</p></div></div>'+svg+'<p class="caption">'+esc(caption)+'</p></article>';
}
function playerTile(p){
 const active=state.player===p.name;
 return '<button class="player '+(active?"active":"")+'" type="button" data-player="'+esc(p.name)+'"><span class="avatar">'+esc(short(p.name).slice(0,2).toUpperCase())+'</span><span class="player-main"><span class="name">'+esc(p.name)+'</span><span class="role">'+esc(p.position||"Sin posición declarada")+'</span><span class="stat">'+p.actions+' acciones · '+p.completed+' pases · '+p.shots+' tiros</span></span></button>';
}
function historical(){
 const A=D.teams[state.team],P=A.players.find(x=>x.name===state.player)||null,goals=A.shots.filter(x=>x.goal).length;
 const lane=A.progressionLanes.map((v,i)=>({lane:i,count:v})).sort((a,b)=>b.count-a.count)[0],share=100*lane.count/A.progressions;
 const leagueNames={Goa:"FC GOA","Mumbai City":"MUMBAI CITY FC"};
 return '<div class="hero"><div><span class="eyebrow">MÓDULO ESPACIAL · STATS BOMB OPEN DATA · TEMPORADA HISTÓRICA 2021/22</span><h1>'+esc(leagueNames[state.team])+' · Radiografía de juego</h1><p>Carriles, distribución de intervenciones, red de pases y mapa de remates construidos a partir de las coordenadas reales de <strong>cinco partidos</strong> de la ISL 2021/22. No representan la plantilla ni el entrenador de 2026/27.</p><div class="topactions">'+badge("Fuente: StatsBomb Open Data","green")+badge("5 partidos reales","gold")+badge("Sin inferencias gráficas","green")+'</div></div><div class="hero-side"><div class="number">'+fmt(share,1)+'%</div><div class="sub">Progresiones al último tercio por '+CLANE[lane.lane].toLowerCase()+' · definición en el pie del campo</div></div></div>'+
 '<div class="kpi-grid">'+kpi("Pases completados",fmt(A.completed),fmt(A.passes)+" intentados en cinco partidos")+kpi("Progresiones al último tercio",fmt(A.progressions),"pases completos con avance medido")+kpi("Remates registrados",fmt(A.shots.length),goals+" goles en la muestra")+kpi("Futbolistas registrados",A.players.length,"participación en acciones con coordenadas")+'</div>'+
 '<section class="section"><div class="sectionhead"><h2>MAPA DEL EQUIPO · ATAQUE, INTERVENCIÓN Y PASE</h2><p>Los tres gráficos representan hechos del proveedor</p></div><div class="grid-2">'+
 pitchPanel("1. Carriles de progresión","5 carriles · pases completados hacia último tercio",svgLane(A),"Progresión: pase exitoso con x inicial ≥36, x final ≥80 y avance ≥10 m de coordenada StatsBomb. La banda de color indica volumen, no probabilidad de gol.")+
 pitchPanel("2. Mapa espacial de intervenciones",P?"Futbolista: "+P.name:"Equipo completo · acciones de juego",svgHeat(A,P),"Conteo de ubicaciones de pases, conducciones, tiros, regates, recuperaciones e interceptaciones; no es tracking ni ocupación sin balón.")+'</div></section>'+
 '<section class="section grid-2">'+
 pitchPanel("3. Diagrama REAL de pases","Conexiones entre jugadores · pases exitosos",svgNetwork(A),"Aristas por número de pases jugador→receptor; nodos según posición media del origen del pase. Red calculada sobre cinco partidos 2021/22; no equivale a once inicial.")+
 pitchPanel("4. Mapa real de finalizaciones","Remates con coordenadas y xG",svgShots(A),"Puntos dorados: gol. Puntos azul claro: remate sin gol. Tamaño proporcional al xG del proveedor. Datos de la misma muestra histórica.")+
 '</section>'+
 '<section class="section grid-2"><article class="panel"><div class="sectionhead"><h2>Futbolistas con mayor intervención</h2><p>Selecciona uno para ver su mapa espacial</p></div><div class="player-list">'+A.players.slice(0,12).map(playerTile).join("")+'</div></article>'+
 '<article class="panel"><div class="sectionhead"><h2>Distribución por carriles</h2><p>'+A.progressions+' progresiones totales</p></div>'+A.progressionLanes.map((n,i)=>'<div class="ribbon"><span class="name">'+esc(CLANE[i])+'</span><div class="bar"><span style="width:'+(100*n/Math.max(...A.progressionLanes)).toFixed(1)+'%"></span></div><b class="count">'+fmt(100*n/A.progressions,1)+'%</b></div>').join("")+'<div class="callout"><strong>Hallazgo medido:</strong> '+esc(CLANE[lane.lane])+' concentra '+fmt(share,1)+'% de las progresiones al último tercio en esta muestra. No permite atribuir el mismo patrón a 2026/27.</div><div class="sectionhead"><h2>Partidos incorporados</h2></div>'+A.matches.map(m=>'<a class="video-card" target="_blank" rel="noopener noreferrer" href="https://github.com/hudl/open-data/blob/master/data/events/'+m.id+'.json"><span class="avatar">↗</span><span class="video-info"><b>'+esc(m.home+' '+m.homeGoals+'–'+m.awayGoals+' '+m.away)+'</b><span>'+esc(m.date)+' · Datos de eventos StatsBomb</span></span></a>').join("")+'</article></section>'+
 '<p class="sticky-note"><strong>Validez profesional:</strong> esta sección prueba el motor espacial con <strong>datos reales</strong>, pero es una muestra HISTÓRICA. Para aplicar exactamente el mismo proceso a una plantilla actual se necesita acceso autorizado a sus eventos con coordenadas. El sistema no reutiliza indebidamente estos mapas como si fueran de 2026.</p>';
}
function rankBars(items,label){const high=Math.max(1,...items.map(x=>x[1]));return '<div class="panel"><div class="sectionhead"><h2>'+esc(label)+'</h2><p>LaLiga · 2026/27</p></div>'+items.map(([name,n])=>'<div class="ribbon"><span class="name">'+esc(name)+'</span><div class="bar"><span style="width:'+Math.round(n/high*100)+'%"></span></div><b class="count">'+fmt(n)+'</b></div>').join("")+'</div>'}
function videoCard(v){const youtube=v.url.match(/[?&]v=([A-Za-z0-9_-]+)/),thumb=youtube?'<img class="video-thumb" loading="lazy" src="https://i.ytimg.com/vi/'+youtube[1]+'/hqdefault.jpg" alt="Vista previa del vídeo oficial de LaLiga">':'<div class="video-thumb" style="display:grid;place-items:center;color:#fff;font-size:30px">▶</div>';
 return '<a class="video-card" href="'+esc(v.url)+'" target="_blank" rel="noopener noreferrer">'+thumb+'<span class="video-info"><b>'+esc(v.title)+'</b><span>'+esc(v.kind)+' · Fuente enlazada, no analizada automáticamente</span></span></a>';
}
function portraitPanel(){
 const rows=(C.portraits||[]).filter(p=>p.team===state.currentTeam);
 if(!rows.length)return "";
 return '<section class="section"><div class="sectionhead"><h2>FUTBOLISTAS CLAVE · RETRATOS REALES</h2><p>Fotografías originales enlazadas a su fuente; la imagen puede ser de una temporada anterior</p></div><div class="photo-grid">'+rows.map(p=>'<a class="photo-card" href="'+esc(p.page)+'" target="_blank" rel="noopener noreferrer"><img src="'+esc(p.url)+'" loading="lazy" alt="Retrato original de '+esc(p.name)+'" onerror="this.style.display=\'none\'"><span class="photo-label"><strong>'+esc(p.name)+'</strong><span>'+esc(p.source)+'</span></span></a>').join("")+'</div></section>';
}

function advancedCard(){
 const src=window.__fa360AdvancedSnapshots?.["ESP_1_la-liga"];
 const player=src?.advanced?.find(x=>x.team===state.currentTeam);
 if(!player)return '<section class="section"><div class="panel">No hay una ficha avanzada fechada para este equipo.</div></section>';
 const league=src.advanced.filter(x=>x.games>0);
 const leagueAvg=field=>league.reduce((sum,x)=>sum+x[field]/x.games,0)/league.length;
 const goals90=player.goals/player.games,xg90=player.xg/player.games,shots90=player.shots/player.games,shotsOn90=player.shots_on_target/player.games;
 const big90=player.big_chances/player.games;
 const max=Math.max(goals90,xg90,shots90,shotsOn90,big90,1);
 const rows=[
  ["Goles / encuentro",goals90,leagueAvg("goals")],
  ["xG / encuentro",xg90,leagueAvg("xg")],
  ["Remates / encuentro",shots90,leagueAvg("shots")],
  ["Remates a puerta / encuentro",shotsOn90,leagueAvg("shots_on_target")],
  ["Ocasiones claras / encuentro",big90,leagueAvg("big_chances")]
 ];
 const scale=Math.max(...rows.flatMap(r=>r.slice(1)),1);
 const bars=rows.map(([name,own,avg])=>
  '<div class="radar-row"><span class="radar-name">'+esc(name)+'</span><div class="radar-twin">'+
  '<div class="radar-track"><i style="width:'+(100*own/scale).toFixed(1)+'%"></i></div>'+
  '<div class="radar-track compare"><i style="width:'+(100*avg/scale).toFixed(1)+'%"></i></div>'+
  '</div><span class="radar-value">'+fmt(own,2)+' <small>/ '+fmt(avg,2)+'</small></span></div>'
 ).join("");
 return '<section class="section"><div class="sectionhead"><h2>RADIOGRAFÍA ESTADÍSTICA 2026/27 · '+esc(state.currentTeam)+'</h2><p>OrcaScore + 20 equipos de LaLiga · 05/12/2026</p></div><div class="grid-2">'+
 '<article class="panel"><div class="sectionhead"><h2>Ataque: producción, calidad y eficacia</h2><p>Normalizado por encuentro</p></div>'+bars+
 '<div class="keybar"><span><i class="legend-dot" style="background:#1b7189"></i>'+esc(state.currentTeam)+'</span><span><i class="legend-dot" style="background:#f1b839"></i>Media de 20 clubes</span></div><div class="callout">Los xG representan un modelo de probabilidad del proveedor. No permiten identificar carriles de ataque, destinatarios de pase ni comportamiento sin balón.</div></article>'+
 '<article class="panel"><div class="sectionhead"><h2>Indicadores destacados</h2><p>Muestra de '+player.games+' partidos</p></div><div class="kpi-grid" style="grid-template-columns:repeat(2,minmax(0,1fr))">'+
 kpi("xG acumulados",fmt(player.xg,2),"Goles: "+fmt(player.goals))+kpi("Tiros totales",fmt(player.shots),"A puerta: "+fmt(player.shots_on_target))+
 kpi("Ocasiones claras",fmt(player.big_chances),"Criterio de proveedor")+kpi("Posesión",fmt(player.possession,0)+"%","Promedio declarado")+'</div>'+
 '<p class="caption">Fuentes de la ficha avanzada: <a href="'+esc(src.sources[0].url)+'" target="_blank" rel="noopener noreferrer">OrcaScore LaLiga ↗</a>. Dato de terceros con fecha y muestra. Los totales por jugador, cuando existen, provienen de LaLiga oficial y pueden diferir de este proveedor.</p></article></div></section>';
}

function officialLeaderExtras(){
 const T=C.officialLeaderExtras?.[state.currentTeam];
 if(!T)return '<section class="section"><div class="panel"><h2>Fichas individuales todavía no disponibles</h2><p class="caption">La plataforma conserva los datos colectivos con sus fuentes, pero no asigna goles, pases o receptores inventados a los jugadores. Consulta la fuente oficial hasta incorporar el resto de clubes.</p><div class="topactions"><a class="btn soft" href="https://www.laliga.com/estadisticas/laliga-easports/equipo" target="_blank" rel="noopener noreferrer">Abrir datos oficiales ↗</a><a class="btn soft" href="https://www.laliga.com/videos" target="_blank" rel="noopener noreferrer">Videoteca LaLiga ↗</a></div></div></section>';
 const categories=[["goals","Goleadores"],["shots","Rematadores"],["passes","Mayor participación en pases"],["assists","Asistentes"],["interceptions","Intercepciones"]];
 const charts=categories.filter(([key])=>Array.isArray(T[key])&&T[key].length).map(([key,title])=>rankBars(T[key],title)).join("");
 return '<section class="section"><div class="sectionhead"><h2>JUGADORES IMPORTANTES · DATOS OFICIALES</h2><p>Máximos cinco futbolistas por indicador disponible · corte del '+esc(T.asOf)+'</p></div><div class="grid-2">'+charts+'</div><div class="sticky-note" style="margin-top:13px"><strong>Origen: </strong><a href="'+esc(T.sourceUrl)+'" target="_blank" rel="noopener noreferrer">LaLiga · ficha del partido con líderes del club ↗</a>. Los valores representan totales individuales de la temporada según la fuente. No muestran coordenadas, destinatarios de pases ni permiten deducir una red espacial.</div></section>';
}

function current(){

 const T=C.teams[state.currentTeam],V=C.video.filter(v=>v.team===state.currentTeam||v.team==="todos");if(!T)return '<div class="hero"><div><span class="eyebrow">LALIGA 2026/27 · PERFIL DE EQUIPO · FUENTE EXTERNA</span><h1>'+esc(state.currentTeam)+' · Rendimiento actual</h1><p>Radiografía comparativa frente a la liga: xG, remates, remates a puerta, grandes ocasiones y posesión. Los mapas de coordenadas no están disponibles en esta muestra.</p></div><div class="hero-side"><div class="number">2026/27</div><div class="sub">Corte de datos del 5 de diciembre de 2026 · no en directo</div></div></div>'+advancedCard()+officialLeaderExtras();
 const names={goals:"Goles",shots:"Tiros",passes:"Pases",assists:"Asistencias",interceptions:"Intercepciones"};
 return '<div class="hero"><div><span class="eyebrow">LALIGA EA SPORTS 2026/27 · CORTE PREVIO JORNADA 15 · FUENTE OFICIAL</span><h1>'+esc(state.currentTeam)+' · Protagonistas reales</h1><p>Ficha visual elaborada a partir de la clasificación de líderes publicada por LaLiga y de material de vídeo oficial. No se asignan falsamente carriles ni destinos de pases cuando la fuente solo ofrece totales.</p><div class="topactions">'+badge("Jugadores y rendimiento verificados","green")+badge("Sin coordenadas de eventos 2026/27","warn")+'</div></div><div class="hero-side"><div class="number">'+fmt(T.totals.goals)+'</div><div class="sub">Goles del equipo en 14 jornadas de la muestra oficial (5 diciembre 2026, antes del partido Racing–Deportivo)</div></div></div>'+
 portraitPanel()+advancedCard()+'<div class="kpi-grid">'+kpi("Goles en liga",T.totals.goals,"14 partidos registrados")+kpi("Pases del equipo",fmt(T.totals.passes),"conteo agregado oficial")+kpi("Tiros del equipo",T.totals.shots,"conteo agregado oficial")+kpi("Goles recibidos",T.totals.conceded,"recuento de la misma muestra")+'</div>'+
 '<section class="section"><div class="sectionhead"><h2>QUIÉN JUEGA · QUIÉN FINALIZA · QUIÉN CONECTA</h2><p>Datos por jugador de fuente oficial</p></div><div class="grid-2">'+rankBars(T.goals,"Goleadores")+rankBars(T.passes,"Mayor volumen de pases")+rankBars(T.shots,"Rematadores")+rankBars(T.assists,"Asistentes")+'</div></section>'+
 '<section class="section grid-2"><article class="panel"><div class="sectionhead"><h2>Intercepciones</h2><p>Participación defensiva</p></div>'+T.interceptions.map(([name,n])=>'<div class="ribbon"><span class="name">'+esc(name)+'</span><div class="bar"><span style="width:'+Math.round(n/T.interceptions[0][1]*100)+'%"></span></div><b class="count">'+n+'</b></div>').join("")+
 '<div class="callout"><strong>Lectura de analista:</strong> los pases completados no indican a quién se entregó el balón ni la coordenada del pase. Es incorrecto convertir estos totales en un diagrama de conexiones.</div><a class="btn soft" href="'+esc(C.sourceUrl)+'" target="_blank" rel="noopener noreferrer">Abrir ficha oficial y datos del partido ↗</a></article>'+
 '<article class="panel"><div class="sectionhead"><h2>Vídeos y evidencias oficiales</h2><p>Reproducción mediante la fuente; no se han inventado minutajes</p></div>'+V.map(videoCard).join("")+'</article></section>'+
 '<section class="section"><div class="panel"><h2>Cobertura espacial para temporada 2026/27</h2><div class="grid-2"><div class="callout"><strong>Mapa por carriles:</strong> todavía no hay un conjunto de eventos posicionales autorizado y comprobado para esta temporada. La plantilla operativa se muestra en el modo «ISL histórica», calculada con datos reales.</div><div class="callout"><strong>Mapa de calor y red de pase:</strong> faltan las coordenadas de acciones y la relación pasador-receptor. Los rankings de arriba sí están contrastados. Es una limitación de fuente, no un fallo del gráfico.</div></div></div></section>';
}
function badge(t,kind){return '<span class="badge '+(kind||"")+'">'+esc(t)+'</span>'}
function render(){
 $("stage").innerHTML=mainNav()+'<main class="visual-shell"><div class="controlbar"><div class="controlgroup"><button class="btn '+(state.mode==="spatial"?"active":"soft")+'" data-mode="spatial">ESPACIAL REAL · ISL 2021/22</button><button class="btn '+(state.mode==="current"?"active":"soft")+'" data-mode="current">JUGADORES ACTUALES · LALIGA 2026/27</button></div><div class="controlgroup"><div><label for="teamChoice">'+(state.mode==="spatial"?"Equipo de la muestra histórica":"Equipo actual")+'</label><select id="teamChoice">'+(state.mode==="spatial"?Object.keys(D.teams):(window.__fa360AdvancedSnapshots?.["ESP_1_la-liga"]?.advanced||[]).map(x=>x.team)).map(v=>'<option value="'+esc(v)+'"'+((state.mode==="spatial"?state.team:state.currentTeam)===v?" selected":"")+'>'+esc(ALIAS[v]||v)+'</option>').join("")+'</select></div></div></div>'+(state.mode==="spatial"?historical():current())+
 '<footer><span>FOOTBALL ANALYSIS 360° · Proyecto CSU · Del análisis a la toma de decisiones</span><span>Fuentes: <a href="https://github.com/hudl/open-data" target="_blank" rel="noopener noreferrer">StatsBomb Open Data</a> · <a href="'+esc(C.sourceUrl)+'" target="_blank" rel="noopener noreferrer">LaLiga oficial</a></span></footer></main>';
}
document.addEventListener("click",e=>{const b=e.target.closest("[data-mode],[data-player],[data-print]");if(!b)return;
 if(b.dataset.print){window.print();return}
 if(b.dataset.mode){state.mode=b.dataset.mode;state.player=null;render();return}
 if(b.dataset.player){state.player=state.player===b.dataset.player?null:b.dataset.player;render()}
});
document.addEventListener("change",e=>{if(e.target.id!=="teamChoice")return;if(state.mode==="spatial"){state.team=e.target.value;state.player=null;}else state.currentTeam=e.target.value;render()});
render();
})();