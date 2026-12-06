/* FA360 native Odisha profile. Local dossier loading; no upload, no third-party scraping. */
(function(root){
"use strict";
const SEASON="2026/27",LEAGUE="IND_1_super-league",IDS=[194639,194641,194647,194658,194673];
const metrics=[["Remates","shots"],["A portería","sot"],["Dentro del área","inside"],["Pases intentados","passes"],["Pases completados","complete"],["Centros","crosses"],["Centros completados","cross_complete"],["Balones largos","long"],["Balones largos completados","long_complete"],["Córneres","corners"],["Entradas último tercio*","entries"],["Toques área rival*","touches"],["Recuperaciones","recoveries"],["Despejes","clearances"]];
const number=v=>Number.isSafeInteger(v)&&v>=0;
const str=v=>typeof v==="string"&&v.trim().length>0;
const fmt=v=>typeof v==="number"&&Number.isFinite(v)?v.toLocaleString("es-ES",{maximumFractionDigits:2}):"—";
const safeUrl=v=>str(v)&&/^https:\/\/[^\s]+$/.test(v);
function goalPeriod(clock){
 const m=String(clock).trim().match(/^(\d{1,2})(?:\s*\+\s*(\d{1,2}))?\s*['′’]?$/);
 if(!m)return null;const n=Number(m[1]),added=m[2]==null?0:Number(m[2]);
 if(n<1||n>90||added&&(n!==45&&n!==90))return null;
 return Math.min(5,Math.floor((n-1)/15));
}
function validate(d){
 if(d?.schema!=="fa360.odisha.opponent-evidence-v2"||d.competition!==LEAGUE||d.season!==SEASON||d.match?.home!=="Odisha FC"||!Array.isArray(d.matches)||!Array.isArray(d.players)||!Array.isArray(d.goals)||!Array.isArray(d.documented_shot_actions)||!Array.isArray(d.chance_creation_edges)||!d.sources)throw Error("Paquete de rival incompatible");
 if(d.matches.length!==IDS.length||new Set(d.matches.map(x=>x.match_id)).size!==IDS.length||!d.matches.every(x=>IDS.includes(x.match_id)&&number(x.gf)&&number(x.ga)&&metrics.every(([,k])=>["f","a"].every(s=>number(x[k+"_"+s])))&&typeof x.possession==="number"&&x.possession>=0&&x.possession<=100))throw Error("Muestra de partidos incompleta o inconsistente");
 if(!d.players.every(p=>str(p.name)&&str(p.position_official)&&p.season===SEASON&&(p.minutes==null||number(p.minutes))))throw Error("Plantilla incompatible");
 const unique=new Set(d.players.map(p=>p.number+"|"+p.name));if(unique.size!==d.players.length)throw Error("Plantilla duplicada");
 if(!d.goals.every(g=>IDS.includes(g.match_id)&&["F","A"].includes(g.side)&&str(g.clock)&&str(g.scorer))||!d.documented_shot_actions.every(g=>IDS.includes(g.match_id)&&["F","A"].includes(g.side)&&str(g.clock)))throw Error("Acción incompatible");
 for(const m of d.matches){if(d.goals.filter(g=>g.match_id===m.match_id&&g.side==="F").length!==m.gf||d.goals.filter(g=>g.match_id===m.match_id&&g.side==="A").length!==m.ga)throw Error("Goles no cuadran con resultado")}
 return d;
}
function videoValidate(v){
 if(v?.schema!=="fa360.odisha.video-evidence-v1"||v.season!==SEASON||(v.competition!=null&&v.competition!==LEAGUE)||!Array.isArray(v.goals)||!Array.isArray(v.shot_actions)||!Array.isArray(v.match_video_sources)||!v.goals.every(g=>IDS.includes(g.match_id)&&["F","A"].includes(g.side)&&str(g.clock)&&str(g.scorer))||new Set(v.goals.map(g=>g.match_id+"|"+g.clock+"|"+g.side+"|"+g.scorer)).size!==v.goals.length||(v.documented_actions!=null&&(!Array.isArray(v.documented_actions)||!v.documented_actions.every(e=>IDS.includes(e.match_id)&&["for","against"].includes(e.side)&&str(e.clock)&&str(e.event_id))||new Set(v.documented_actions.map(e=>e.event_id)).size!==v.documented_actions.length)))throw Error("Paquete audiovisual incompatible");
 return v;
}
function validateLineups(d){
 if(d?.schema!=="fa360.isl.nominal-lineups-v1"||d.competition!==LEAGUE||d.season!==SEASON||d.team!=="Odisha FC"||!Array.isArray(d.matches)||d.matches.length!==IDS.length||new Set(d.matches.map(x=>x.match_id)).size!==IDS.length)throw Error("Onces nominales incompatibles");
 for(const m of d.matches){if(!IDS.includes(m.match_id)||!safeUrl(m.source)||!Array.isArray(m.lines)||!m.lines.every(Array.isArray)||m.lines[0]?.length!==1||m.lines.flat().length!==11||new Set(m.lines.flat()).size!==11||!m.lines.flat().every(number)||m.lines.slice(1).map(l=>l.length).join("-")!==m.formation)throw Error("Once nominal incompatible: "+m.match_id)}
 return d;
}
function aggregates(rows){
 if(!rows.length)return null;
 const sum=k=>rows.every(r=>number(r[k]))?rows.reduce((n,r)=>n+r[k],0):null;
 return {n:rows.length,gf:sum("gf"),ga:sum("ga"),possession:rows.reduce((n,r)=>n+r.possession,0)/rows.length,metrics:metrics.map(([label,k])=>({label,k,f:sum(k+"_f"),a:sum(k+"_a")}))};
}
function actionUrl(event){
 if(event?.frame_verified!==true||!number(event.video_offset_seconds)||!safeUrl(event.video_url))return null;
 const m=event.video_url.match(/^https:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})(?:&[^#]*)?$/);
 return m?"https://www.youtube.com/watch?v="+m[1]+"&t="+event.video_offset_seconds+"s":null;
}
function navigationAnchor(event){
 const a=event?.navigation_anchor;
 if(!a||!["youtube_auto_transcript_cue_observed","youtube_chapter_observed","youtube_auto_transcript_candidate"].includes(a.type)||a.not_exact_action_start_or_end!==true||!number(a.second)||!number(a.video_duration_seconds)||a.second>=a.video_duration_seconds||!str(a.source_url))return null;
 const m=a.source_url.match(/^https:\/\/(?:www\.)?youtube\.com\/watch\?v=([\w-]{11})$/);
 if(!m)return null;
 const url="https://www.youtube.com/watch?v="+m[1]+"&t="+a.second+"s";
 if(a.link!==url)return null;
 return {url,second:a.second,type:a.type,label:str(a.label)?a.label:"",candidate:a.type==="youtube_auto_transcript_candidate"};
}
function officialAssist(e){
 const a=e?.assist;
 return a&&str(a.name)&&Number.isSafeInteger(a.isl_player_id)&&a.isl_player_id>0&&a.source_url==="https://www.indiansuperleague.com/matchcentre/"+e.match_id?a:null;
}
function assistCell(e){
 const a=officialAssist(e);return a?link(a.source_url,a.name+" · acta ISL"):el("span","muted","—");
}
function reconciledDescription(e){
 if(!officialAssist(e)||!e.provider_disagreement)return e.description;
 return str(e.description_reconciled)?e.description_reconciled:"Asistencia acreditada en acta: "+e.assist.name+". La atribución de la crónica es discordante; no se utiliza.";
}
function shotEvidence(e,v){
 const candidates=(v?.shot_actions||[]).filter(x=>x.match_id===e.match_id&&x.clock===e.clock&&x.side===e.side&&x.finisher===e.finisher);
 const corrected=candidates.filter(x=>officialAssist(x)&&x.provider_disagreement);
 if(candidates.length===1&&corrected.length===1)return corrected[0];
 return candidates.find(x=>x.passer===e.passer);
}
function revisionKey(v){
 const m=String(v?.revision||"").match(/^(\d{4}-\d{2}-\d{2})\.r(\d+)$/);
 return m?[m[1],Number(m[2])]:null;
}
function chooseVideo(next,previous){
 const v=videoValidate(next),a=revisionKey(v),b=revisionKey(previous);
 if(b&&(!a||a[0]<b[0]||(a[0]===b[0]&&a[1]<b[1])))throw Error("La revisión audiovisual es anterior a la ya cargada.");
 return v;
}
function playbackEvidence(e){
 const exact=actionUrl(e);
 if(exact)return {url:exact,label:"Acción verificada",detail:"Fotograma verificado"};
 const a=navigationAnchor(e);
 if(a)return {url:a.url,label:(a.candidate?"Ancla candidata ":"Ir al entorno ")+Math.floor(a.second/60)+":"+String(a.second%60).padStart(2,"0"),detail:(a.type==="youtube_chapter_observed"?"Capítulo":a.candidate?"Transcripción candidata":"Transcripción automática")+" · sin verificación visual"+(a.label?" · "+a.label:"")};
 return {url:null,label:"Instante pendiente",detail:""};
}
function evidenceCell(e){
 const p=playbackEvidence(e),n=el("div","odn-video-evidence");
 n.append(p.url?link(p.url,p.label):el("span","muted",p.label));
 if(p.detail)n.append(el("small","muted",p.detail));return n;
}
const isOdisha=(l,t)=>l===LEAGUE&&String(t||"").trim().toUpperCase()==="ODISHA FC";
const el=(tag,cls,txt)=>{const n=root.document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=String(txt);return n};
const link=(url,txt)=>{if(!safeUrl(url))return el("span","muted","Sin enlace");const a=el("a","",txt);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const option=(select,val,label)=>{const o=el("option","",label);o.value=val;select.append(o)};
let data=null,video=null,lineups=null,host=null,status=null,view=null,match=null,player=null;
function stat(parent,label,value){const n=el("div","odn-stat");n.append(el("small","",label),el("strong","",value));parent.append(n)}
function section(parent,title,sub){const x=el("section","odn-card");x.append(el("h3","",title));if(sub)x.append(el("p","muted",sub));parent.append(x);return x}
function table(parent,headers,rows){const wrap=el("div","odn-scroll"),t=el("table"),thead=el("thead"),tr=el("tr");headers.forEach(h=>tr.append(el("th","",h)));thead.append(tr);t.append(thead);const body=el("tbody");for(const row of rows){const r=el("tr");for(const v of row){const c=el("td");if(v&&typeof v==="object")c.append(v);else c.textContent=v==null?"—":String(v);r.append(c)}body.append(r)}t.append(body);wrap.append(t);parent.append(wrap)}
function source(id){const s=data?.sources?.[id];return s?link(s.url,s.label):el("span","muted","Fuente sin identificar")}
function bar(parent,label,a,b){const row=el("div","odn-bar");row.append(el("strong","",label));const max=Math.max(a||0,b||0,1);for(const [v,cls,name] of [[a,"odn-own","Odisha"],[b,"odn-opp","Rivales"]]){const line=el("div","odn-barline"),n=el("span","",name+" "+fmt(v)),track=el("div","odn-track"),fill=el("i",cls);fill.style.width=(v==null?0:100*v/max)+"%";track.append(fill);line.append(n,track);row.append(line)}parent.append(row)}
const svg=(tag,attrs,txt)=>{const n=root.document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs||{}))n.setAttribute(k,String(v));if(txt!==undefined)n.textContent=String(txt);return n};
function lineupPitch(m,roster,selected){
 const names=new Map(roster.map(p=>[p.number,p]));const field=svg("svg",{viewBox:"0 0 360 470",role:"img","aria-label":m.opponent+" · "+m.formation+" · once nominal"});
 field.append(svg("rect",{x:1,y:1,width:358,height:468,rx:12,fill:"#0b3440"}));
 const g=svg("g",{stroke:"#c9e0df","stroke-width":1,fill:"none"});
 for(const a of [["rect",{x:18,y:19,width:324,height:431}],["path",{d:"M18 234.5H342 M91 19V100H269V19 M135 19V48H225V19 M91 450V369H269V450 M135 450V421H225V450"}],["circle",{cx:180,cy:234.5,r:40}]])g.append(svg(a[0],a[1]));
 field.append(g);field.append(svg("text",{x:180,y:12,"font-size":8,"text-anchor":"middle",fill:"#e5efee"},"ATAQUE ↑ · ESQUEMA NOMINAL"));
 m.lines.forEach((row,i)=>row.forEach((n,j)=>{
  const p=names.get(n),x=18+324*(j+1)/(row.length+1),y=410-i*335/Math.max(1,m.lines.length-1),active=selected===String(n)+"|"+p?.name;
  const marker=svg("g",{});marker.append(svg("circle",{cx:x,cy:y,r:13,fill:active?"#ffc548":"#7950ae",stroke:"#fff","stroke-width":1.3}),svg("text",{x,y:y+4,"text-anchor":"middle","font-size":11,"font-weight":800,fill:active?"#211529":"#fff"},n),svg("text",{x,y:y+27,"text-anchor":"middle","font-size":9,fill:"#fff"},p?.name?.split(" (")[0].split(" ").slice(-1)[0]||"Sin identificar"),svg("title",{},p?.name||"Dorsal "+n));field.append(marker);
 }));return field;
}
function renderLineups(rows){
 if(!lineups)return;const ids=new Set(rows.map(m=>m.match_id)),available=lineups.matches.filter(m=>ids.has(m.match_id));
 const panel=section(view,"Sistemas de juego · onces nominales","Registros archivados de proveedor. Ataque hacia arriba; las posiciones son esquemáticas, no medias ni tracking. El orden lateral no está verificado en vídeo.");
 const grid=el("div","odn-lineup-grid");
 for(const m of available){const card=el("div","odn-lineup");card.append(el("strong","",m.formation+" · "+m.opponent),el("p","muted",m.date),lineupPitch(m,data.players,player.value));const sourceRow=el("p","muted");sourceRow.append(link(m.source,"Ficha original"));if(m.alternate_formation)sourceRow.append(el("span",""," · Discrepancia: "+m.alternate_formation));card.append(sourceRow);grid.append(card)}panel.append(grid);
}
function profileCard(parent,p){
 const card=el("div","odn-profile");card.append(el("strong","",p.number+" · "+p.name),el("p","muted",p.position_official+" · "+(p.age==null?"Edad no documentada":p.age+" años")+" · ISL "+SEASON));const stats=el("div","odn-kpis");
 for(const [label,k] of [["Minutos","minutes"],["Partidos","appearances"],["Titularidades","starts"],["Goles","goals"],["Asistencias","assists"],["Remates","shots"],["A portería","shots_on_target"],["Centros","crosses"],["Entradas ganadas","tackles_won"],["Intercepciones","interceptions"],["Paradas","saves"],["Tiros a puerta recibidos","shots_on_target_faced"]])if(p[k]!=null)stat(stats,label,fmt(p[k]));
 if(!stats.children.length)card.append(el("p","muted","Identidad de plantilla: estadísticas individuales todavía no documentadas."));else card.append(stats);
 const row=el("p","muted","Fuente: ");row.append(source(p.stats_source||p.source));card.append(row);parent.append(card);
}
function render(){
 view.replaceChildren();
 if(!data){status.textContent="Carga el paquete privado de Odisha. Los datos no salen del navegador.";return}
 status.textContent="ISL "+SEASON+" · consulta "+data.checked_on+" · "+data.players.length+" jugadores · "+data.matches.length+" partidos · datos locales";
 const rows=match.value==="all"?data.matches:data.matches.filter(m=>String(m.match_id)===match.value),agg=aggregates(rows),cards=el("div","odn-kpis");
 if(!agg)return;
 stat(cards,"Partidos",agg.n);stat(cards,"Goles a favor / contra",agg.gf+" / "+agg.ga);stat(cards,"Posesión media",fmt(agg.possession)+" %");const shots=agg.metrics.find(x=>x.k==="shots");stat(cards,"Remates F / C",shots.f+" / "+shots.a);view.append(cards);
 const c=section(view,"Season comparison · rendimiento colectivo","Muestra seleccionada: Odisha frente a sus adversarios. Fuente Scoretab; totales no mezclados con FBref.");
 const bars=el("div","odn-grid");for(const m of agg.metrics)bar(bars,m.label, m.f,m.a);c.append(bars);c.append(el("p","muted","*Denominación de la tabla de trabajo; comprobar definición de proveedor. Pases: "+fmt(100*agg.metrics.find(x=>x.k==="complete").f/agg.metrics.find(x=>x.k==="passes").f)+" % completados."));
 const matchCard=section(view,"Partidos · sistemas nominales","Los sistemas publicados no equivalen a posiciones medias ni estructuras tácticas verificadas.");
 table(matchCard,["Fecha","Rival","Resultado","Sistema","Posesión","Tiros F/C","Pases C/I","Fuente"],rows.map(m=>[m.date,m.opponent,m.gf+"–"+m.ga,m.formation,m.possession+" %",m.shots_f+"/"+m.shots_a,m.complete_f+"/"+m.passes_f,source(m.source)]));
 renderLineups(rows);
 const roster=section(view,"Plantilla y rendimiento individual","Plantilla de temporada: 30 identidades en el paquete original. Las estadísticas son de temporada y no cambian con el filtro de partido; — significa sin dato.");
 const filtered=data.players.filter(p=>player.value==="all"||String(p.number)+"|"+p.name===player.value);
 if(player.value!=="all"&&filtered.length===1)profileCard(roster,filtered[0]);
 table(roster,["#","Jugador","Pos.","Min","PJ","Tit.","G","A","Tiros","A puerta","Centros","Interc.","Fuente"],filtered.map(p=>[p.number,p.name,p.position_official,p.minutes,p.appearances,p.starts,p.goals,p.assists,p.shots,p.shots_on_target,p.crosses,p.interceptions,source(p.stats_source||p.source)]));
 const timeline=section(view,"Cuándo marca y encaja","Reloj oficial del partido. No es tiempo del reproductor.");
 const games=new Set(rows.map(m=>m.match_id)),goals=data.goals.filter(g=>games.has(g.match_id)),base=video?.goals||[];
 const bands=["1–15′","16–30′","31–45+′","46–60′","61–75′","76–90+′"];
 if(goals.some(g=>goalPeriod(g.clock)===null))timeline.append(el("p","muted","Distribución no disponible: hay relojes de partido sin formato válido."));
 else for(let i=0;i<bands.length;i++){const f=goals.filter(g=>g.side==="F"&&goalPeriod(g.clock)===i).length,a=goals.filter(g=>g.side==="A"&&goalPeriod(g.clock)===i).length;bar(timeline,bands[i],f,a)}
 table(timeline,["Rival","Min","F/C","Autor","Asistencia acreditada","Zona documentada","Acta","Vídeo"],goals.map(g=>{const v=base.find(v=>v.match_id===g.match_id&&v.clock===g.clock&&v.side===g.side&&v.scorer===g.scorer),a=evidenceCell(v);return [g.opponent,g.clock,g.side==="F"?"Favor":"Contra",g.scorer,assistCell(v),g.zone,source(g.official_source||g.stats_source),a]}));
 const passes=section(view,"Conexiones que originan remates","Solo conexiones descritas en las crónicas. No es la red total de circulación ni representa posiciones reales.");
 const actions=data.documented_shot_actions.filter(e=>games.has(e.match_id)).map(e=>{const v=shotEvidence(e,video),a=officialAssist(v);return a?{...e,passer:a.name,assist:a}:e});
 const pair=new Map();for(const e of actions){if(e.side==="F"&&str(e.passer)&&str(e.finisher)){const k=e.passer+" → "+e.finisher;pair.set(k,(pair.get(k)||0)+1)}}
 table(passes,["Pasador → rematador","Acciones descritas"],[...pair.entries()].sort((a,b)=>b[1]-a[1]));
 const shotsCard=section(view,"Remates · evidencia por acción","Las ubicaciones son categorías textuales, no coordenadas. Se conserva el modelo espacial existente; no se rellenan mapas de calor o redes con posiciones inventadas.");
 table(shotsCard,["Partido","Min","F/C","Rematador","Pasador","Zona","Resultado","Fuente","Vídeo"],actions.map(e=>{const v=shotEvidence(e,video),u=actionUrl(v);return [rows.find(m=>m.match_id===e.match_id)?.opponent,e.clock,e.side,e.finisher,e.assist?assistCell(e):e.passer,e.zone,e.outcome,source(e.source),u?link(u,"Abrir acción"):el("span","muted","Instante pendiente")]}));
 if(video?.documented_actions?.length){
 const doc=section(view,"Evidencias por concepto · "+(video.revision||"revisión no indicada"),"Reloj del partido y ancla del reproductor por separado. Los enlaces aproximados proceden de capítulos o transcripciones; no equivalen a cortes verificados. No se suman estas acciones a los 44 remates previos.");
 const concepts={open_play_cross:"Centro en juego",attacking_corner:"Córner ofensivo",open_play:"Juego abierto",defending_corner_followup:"Segunda acción de córner defensivo",immediate_response_after_save:"Respuesta tras parada",forced_deflection:"Desvío a propia puerta",defending_set_play_followup:"Segunda acción ABP defensiva",defending_corner_to_penalty:"Córner defensivo y penalti",open_play_through_ball:"Pase filtrado",open_play_low_cross:"Centro raso",second_ball_after_deflected_clearance:"Segunda jugada",unknown_build_up:"Origen no determinado",open_play_unverified_origin:"Juego abierto, origen pendiente"};
 const records=video.documented_actions.filter(e=>games.has(e.match_id));
 const stats=el("div","odn-kpis");stat(stats,"Acciones documentadas",records.length);stat(stats,"Anclas de navegación",records.filter(e=>navigationAnchor(e)).length);stat(stats,"Instantes verificados",records.filter(e=>actionUrl(e)).length);doc.append(stats);
 table(doc,["Rival","Min","F/C","Concepto","Protagonistas","Descripción","Vídeo","Fuente"],records.map(e=>[rows.find(m=>m.match_id===e.match_id)?.opponent,e.clock,e.side==="for"?"Favor":"Contra",concepts[e.motif]||e.motif,e.actors,reconciledDescription(e),evidenceCell(e),link(officialAssist(e)?.source_url||e.source_url,"Evidencia documental")]));
 }
 const videos=section(view,"Videoteca de la muestra","Enlaces base identificados, no verificación de clips; no se confunden con enlaces exactos de acciones.");
 table(videos,["Partido","Vídeo base","Estado"],(video?.match_video_sources||[]).filter(v=>games.has(v.match_id)).map(v=>[v.match,link(v.video_url,"Repetición / resumen"),v.playback_from_spain_verified?"Reproducción verificada":"Reproducción pendiente"]));
 const notes=section(view,"Fuentes y alcance","Diferencias de proveedor, cobertura y permisos");for(const n of data.scope_notes||[])notes.append(el("p","muted",n));for(const [id,s] of Object.entries(data.sources)){const p=el("p","muted",id+" · ");p.append(link(s.url,s.label));notes.append(p)}
}
function populate(){
 match.replaceChildren();option(match,"all","Temporada · 5 partidos");for(const m of data.matches)option(match,m.match_id,m.date+" · "+m.opponent);
 player.replaceChildren();option(player,"all","Plantilla completa");for(const p of data.players)option(player,p.number+"|"+p.name,p.number+" · "+p.name);render();
}
function load(d,v){const next=validate(d),nextVideo=v?chooseVideo(v,video):video;data=next;video=nextVideo;if(host)populate();return {matches:data.matches.length,players:data.players.length,goals:data.goals.length,shots:data.documented_shot_actions.length}}
function select(league,team){if(host)host.hidden=!isOdisha(league,team)}
function mount(){
 host=root.document.getElementById("odishaNativePanel");if(!host)return;
 host.replaceChildren();const h=el("div","odn-head"),crest=el("img");crest.alt="Escudo de Odisha FC";crest.src="https://www.indiansuperleague.com/static-assets/images/club/1499.png?v=103.77";crest.onerror=()=>{crest.hidden=true};h.append(crest);const title=el("div");title.append(el("small","","FOOTBALL ANALYSIS 360° · ISL 2026/27"),el("h2","","Odisha FC · análisis nativo"));h.append(title);host.append(h);
 status=el("p","muted");host.append(status);
 const controls=el("div","odn-controls");
 for(const [label,isVideo] of [["Datos de rival (JSON)",false],["Evidencias de vídeo (JSON)",true]]){const box=el("label","",label),file=el("input");file.type="file";file.accept=".json,application/json";file.addEventListener("change",async()=>{try{const f=file.files[0];if(!f)return;if(f.size>5000000)throw Error("Archivo demasiado grande");const d=JSON.parse(await f.text());if(isVideo){video=chooseVideo(d,video);render()}else load(d)}catch(e){status.textContent="Archivo rechazado: "+e.message}});box.append(file);controls.append(box)}
 match=el("select");player=el("select");for(const [label,control] of [["Partido",match],["Jugador",player]]){const box=el("label","",label);option(control,"all","Sin datos");box.append(control);controls.append(box);control.addEventListener("change",render)}
 host.append(controls);view=el("div","odn-view");host.append(view);render();
 const lineupScript=root.document.getElementById("odishaNominalLineups");if(lineupScript)try{lineups=validateLineups(JSON.parse(lineupScript.textContent))}catch(e){status.textContent="Onces rechazados: "+e.message}
 const embedded=root.document.getElementById("odishaNativeData"),embeddedVideo=root.document.getElementById("odishaNativeVideo");if(embedded)try{load(JSON.parse(embedded.textContent),embeddedVideo?JSON.parse(embeddedVideo.textContent):null)}catch(e){status.textContent="Paquete integrado rechazado: "+e.message}
 select(root.document.getElementById("competition")?.value||LEAGUE,root.document.getElementById("team")?.value||"Odisha FC");
}
const api=Object.freeze({goalPeriod,validate,videoValidate,validateLineups,aggregates,actionUrl,navigationAnchor,playbackEvidence,officialAssist,shotEvidence,reconciledDescription,chooseVideo,isOdisha,load,select,mount});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else{root.FA360OdishaNative=api;if(root.document?.readyState==="loading")root.document.addEventListener("DOMContentLoaded",mount,{once:true});else mount()}
})(typeof globalThis!=="undefined"?globalThis:this);