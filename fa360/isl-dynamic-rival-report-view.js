import {windows} from "./abp-library.js?v=cuts2";
import {shotCode,shotSet,shotControl,shotCaption} from "./isl-shot-filter.js?v=20261217-1";
let targetOnly=false;
/* FOOTBALL ANALYSIS 360° — dynamic multi-club rival dossier; print is identical to browser evidence. */
import {buildDynamicRivalReport,rivalsAvailable,selectRivalSampleFixtures} from "./isl-dynamic-rival-report-engine.js?v=20261217-league1";
import {buildSetPieceAndMediaEvidence} from "./isl-set-piece-media-evidence.js?v=20261217-sample";
import {CURRENT_RESULTS_URLS,validateCurrentResults} from "./isl-current-results-engine.js";
import {validateAdvancedSpatial} from "./isl-advanced-spatial-engine.js?v=20261216";
import {validatePlayerMapCatalog,validatePlayerMapEvidence} from "./isl-player-map-catalog.js?v=20261216";
const by=id=>document.getElementById(id),made=(tag,text,klass)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(klass)e.className=klass;return e};
const sv=(tag,attr={})=>{const e=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attr))e.setAttribute(k,String(v));return e};
const fmt=n=>typeof n==="number"?n.toLocaleString("es-ES",{maximumFractionDigits:2}):"N/D";
const day=d=>d.slice(8)+"/"+d.slice(5,7)+"/"+d.slice(0,4);
const safeLink=(url,label)=>{const a=made("a",label);a.href=url;a.rel="noopener noreferrer";a.target="_blank";return a};
const note=t=>made("p",t,"fine");
const state={advanced:null,results:null,totals:null,catalog:null,media:null,team:"",matchId:"",sampleMode:"all",mapCache:new Map(),map:null,model:null,loading:false,sequence:0};
const fetchJson=async url=>{const response=await fetch(url,{cache:"no-store"});if(!response.ok)throw Error("Fuente HTTP "+response.status);return response.json()};
const field=({name="CAMPO NORMALIZADO",width=680,height=416}={})=>{
 const svg=sv("svg",{viewBox:"0 0 "+width+" "+height,role:"img","aria-label":name});
 svg.append(sv("rect",{x:4,y:4,width:width-8,height:height-8,rx:14,fill:"#0b3541"}));
 const g=sv("g",{stroke:"#c9e6e9","stroke-width":1.5,fill:"none"});
 g.append(sv("rect",{x:24,y:24,width:width-48,height:height-48}),
 sv("line",{x1:width/2,y1:24,x2:width/2,y2:height-24}),
 sv("circle",{cx:width/2,cy:height/2,r:53}),
 sv("rect",{x:24,y:104,width:96,height:208}),
 sv("rect",{x:width-120,y:104,width:96,height:208}),
 sv("rect",{x:24,y:164,width:31,height:88}),
 sv("rect",{x:width-55,y:164,width:31,height:88}));
 svg.append(g);return svg
};
const xy=(x,y)=>[24+(x/105)*632,24+(1-y/68)*368];
function header(number,title,model,description){
 const page=made("section",undefined,"dossier-page");page.dataset.page=number;
 const top=made("div",undefined,"page-head"),intro=made("div"),crest=made("div",model.name.slice(0,2).toUpperCase(),"crest-fallback");
 const slug={ "Bengaluru FC":"Bengaluru_FC.svg","Chennaiyin FC":"Chennaiyin_FC.svg","East Bengal FC":"East_Bengal_FC.svg","Inter Kashi":"Inter_Kashi.svg",
 "Kerala Blasters FC":"Kerala_Blasters_FC.svg","Mohun Bagan Super Giant":"Mohun_Bagan_Super_Giant.svg","Mumbai City FC":"Mumbai_City_FC.svg",
 "NorthEast United FC":"NorthEast_United_FC.svg","Odisha FC":"Odisha_FC.svg","Punjab FC":"Punjab_FC.svg"}[model.name];
 const alias=model.team==="1101"?"Churchill Brothers":model.name;
 const src=slug?"./assets/isl-crests/"+slug:globalThis.FA360ClubTheme?.identify(model.competition,alias)?.crest;
 if(src){const img=made("img");img.onerror=()=>crest.replaceChildren(model.name.slice(0,2).toUpperCase());img.src=src;img.alt="Escudo de "+model.name;img.className="club-crest";crest.replaceChildren(img)}
 intro.append(made("span","FOOTBALL ANALYSIS 360° · ISL "+model.season,"page-eyebrow"),made("h2",title),note(description));
 top.append(crest,intro,made("span",String(number).padStart(2,"0"),"page-number"));page.append(top);
 const foot=made("footer","Informe documental · Corte "+day(model.cutoff)+" · "+model.name+" · Identificadores y fuentes al pie · Del análisis a la toma de decisiones");
 page.append(foot);return page
}
function panel(title,content,foot){const p=made("article",undefined,"dossier-panel");p.append(made("h3",title));if(Array.isArray(content))p.append(...content);else if(content)p.append(content);if(foot)p.append(note(foot));return p}
function figures(rows){const host=made("div",undefined,"numbers");for(const [label,value] of rows){const a=made("div",undefined,"number");a.append(made("strong",String(value)),made("span",label));host.append(a)}return host}
function table(headers,rows){const wrapper=made("div",undefined,"table-wrap"),t=made("table"),h=made("thead"),tr=made("tr"),body=made("tbody");
 for(const value of headers)tr.append(made("th",value));h.append(tr);
 for(const row of rows){const r=made("tr");for(const value of row){const d=made("td");if(value?.nodeType)d.append(value);else d.textContent=String(value??"N/D");r.append(d)}body.append(r)}
 t.append(h,body);wrapper.append(t);return wrapper}
function heat(doc){
 if(!doc)return note("N/D · La muestra no tiene mapas de acciones con balón conciliado.");
 const svg=field({name:"Mapa de actividad con balón de "+state.model.name}),highest=Math.max(1,...doc.cells);
 for(let y=0;y<12;y++)for(let x=0;x<16;x++){const n=doc.cells[y*16+x];if(!n)continue;svg.append(sv("rect",{x:24+x*632/16,y:24+(11-y)*368/12,width:632/16+.2,height:368/12+.2,fill:"#eac460",opacity:(.14+.8*n/highest).toFixed(3)}))}
 return svg
}
function network(n){
 if(!n.matchIds.length)return note("N/D · Sin redes verificadas en la muestra.");
 const svg=field({name:"Red de pases dirigida · "+state.model.sample.title});
 const nodes=new Map(n.nodes.map(x=>[x.id,x])),top=n.links.filter(e=>nodes.has(e.from)&&nodes.has(e.to)).sort((a,b)=>b.count-a.count).slice(0,42);
 const max=Math.max(1,...top.map(e=>e.count));
 for(const e of top){const a=nodes.get(e.from),b=nodes.get(e.to),[x1,y1]=xy(a.x,a.y),[x2,y2]=xy(b.x,b.y);
  const line=sv("line",{x1,y1,x2,y2,stroke:"#f5c96b","stroke-width":(1+6*e.count/max).toFixed(2),opacity:.78});
  const tip=sv("title");tip.textContent=a.name+" → "+b.name+": "+e.count+" pases";line.append(tip);svg.append(line)}
 for(const item of n.nodes){
  const [x,y]=xy(item.x,item.y);const circle=sv("circle",{cx:x,cy:y,r:13,fill:"#dff5f4",stroke:"#eeac35","stroke-width":2});
  const title=sv("title");title.textContent=item.name+" · origen medio de "+item.passes+" pases completados";circle.append(title);svg.append(circle);
  const shirt=sv("text",{x,y:y+4,"text-anchor":"middle",fill:"#0b3541","font-size":12,"font-weight":800});
  shirt.textContent=item.shirt??"•";svg.append(shirt)
 }
 return svg
}
function shotPitch(rows,type){
 // Rotate the goal to the top: x in metres points at goal, y spans field width.
 const svg=sv("svg",{viewBox:"0 0 680 530",role:"img","aria-label":"Origen de los remates "+type+" con nombre y minuto del tirador"});
 svg.append(sv("rect",{x:3,y:3,width:674,height:524,rx:12,fill:"#0b3541"}));
 const g=sv("g",{fill:"none",stroke:"#bde0e5","stroke-width":1.6});
 g.append(sv("rect",{x:30,y:46,width:620,height:430}),
 sv("rect",{x:154,y:46,width:372,height:136}),
 sv("rect",{x:255,y:46,width:170,height:46}),
 sv("path",{d:"M 260 182 Q 340 270 420 182"}),
 sv("line",{x1:306,y1:39,x2:374,y2:39}));
 svg.append(g);
 const displayed=rows.filter(s=>s.x>=52.5),outside=rows.length-displayed.length;
 for(const shot of displayed){
  const x=30+(1-shot.y/68)*620,y=46+(105-shot.x)/52.5*430,angle=shot.goal?"#ffd37a":"#dceef0";
  const point=sv("circle",{cx:x,cy:y,r:shot.goal?7:5,fill:angle,stroke:"#114b59","stroke-width":1.4,"data-match-id":shot.matchId,"data-shot-id":shot.id,"data-player-id":shot.playerId});
  const title=sv("title");title.textContent=shot.matchId+" · "+shot.playerName+" · "+shot.minute+(shot.addedMinutes?"+"+shot.addedMinutes:"")+"′ · "+(shotCode(shot)==="B"?"Bloqueado":shotCode(shot)==="L"?"Despejado sobre la línea":shot.outcome)+" · xG "+fmt(shot.xg);
  point.append(title);svg.append(point);
 }
 const label=sv("text",{x:340,y:508,"text-anchor":"middle",fill:"#eaf5f5","font-size":13});label.textContent="PORTERÍA ARRIBA · "+displayed.length+" PUNTOS";svg.append(label);
 return {svg,outside}
}
function lanes(heatData){
 const host=made("div",undefined,"lanes");if(!heatData?.lanes?.total)return note("N/D · No hay acciones verificadas del último tercio en la muestra elegida.");
 for(const [i,name] of ["Banda izquierda","Carril central","Banda derecha"].entries()){
  const n=heatData.lanes.counts[2-i],share=100*n/heatData.lanes.total,a=made("div",undefined,"lane");
  a.append(made("span",name),made("strong",fmt(share)+" %"),made("small",n+" acciones con balón"));
  const track=made("div",undefined,"lane-track"),bar=made("div",undefined,"lane-bar");bar.style.width=share+"%";track.append(bar);a.append(track);host.append(a)
 }return host
}
function buildDocument(m,evidence){
 const root=by("report"),fragments=[],players=m.sample.events.topShooters;
 let first=header(1,"Informe de análisis · "+m.name,m,"Datos de la ISL 2026/27 · corte deportivo "+day(m.cutoff)+" · Fuente verificada "+day(m.reviewedOn));
 first.append(figures([["Posición oficial",m.official.rank],["Partidos",m.official.played],["V–E–D",[m.official.won,m.official.drawn,m.official.lost].join("–")],["GF / GC",m.official.gf+" / "+m.official.ga],["Remates oficiales",m.official.shots],["Ocasiones creadas oficiales",m.official.chancesCreated]]));
 first.append(panel("Resumen de rendimiento",[
  note("Indicadores oficiales de temporada arriba. Resumen de la muestra: "+m.sample.title+" · "+m.sample.matchIds.length+" partidos disputados · "+m.sample.events.matchIds.length+" con remates localizados. Resultados hasta "+day(m.sample.resultCutoff)+"."),
  figures([["Remates localizados (muestra)",fmt(m.sample.events.shotsFor)],["Remates recibidos localizados",fmt(m.sample.events.shotsAgainst)],
   ["xG a favor (proveedor)",fmt(m.sample.events.xgFor)],["xG en contra (proveedor)",fmt(m.sample.events.xgAgainst)]])
 ]));
 first.append(panel("Resultados de la muestra",table(["Partido / fecha","Rival","V/E/D","GF–GC","Tiros F / C","xG F / C","Fuente"],m.sample.matches.map(x=>[day(x.date)+" · "+x.id,x.opponent,x.result,x.score.join("–"),
 fmt(x.shotsFor)+" / "+fmt(x.shotsAgainst),fmt(x.xgFor)+" / "+fmt(x.xgAgainst),safeLink(x.source,x.resultOnly?"Resultado":"Acta")]))));
 fragments.push(first);
 let second=header(2,"Construcción y circulación · muestra seleccionada",m,m.sample.title+" · "+m.sample.matchIds.length+" partido(s) · "+day(m.sample.matches.at(-1).date)+" – "+day(m.sample.matches[0].date));
 second.append(panel("Red dirigida de pases",network(m.sample.passing),
  "Red acumulada de "+m.sample.passing.matchIds.length+" de "+m.sample.matchIds.length+" partido(s) · "+fmt(m.sample.passing.windowSeconds/60)+" min de ventanas hasta la primera sustitución · "+m.sample.passing.totalPasses+" pases. Nodos: origen medio de pases. Ataque → · izquierda arriba. Orientación inferida, sin validación por vídeo."));
 second.append(panel("Mapa colectivo de actividad con balón",heat(m.sample.heat),m.sample.heat?
  m.sample.heat.actions+" acciones · "+m.sample.heat.players+" jugadores distintos · "+m.sample.heat.matchIds.length+" de "+m.sample.matchIds.length+" partidos con mapa. Intensidad por celdas, no tiempo de ocupación.":"Sin archivo validado para esta muestra."));
 second.append(panel("Actividad con balón en último tercio · tres carriles",lanes(m.sample.heat),"Son acciones documentadas, NO porcentajes de ataques ni progresiones ofensivas."));
 fragments.push(second);
 let third=header(3,"Finalización · remates a favor y en contra",m,"Un punto = un tiro del proveedor. Dorado = gol; coordenadas de "+m.sample.events.matchIds.length+" de "+m.sample.matchIds.length+" partidos. Portería arriba desde el punto de vista del rematador.");
 const own=m.sample.shots.filter(s=>s.side==="for"),against=m.sample.shots.filter(s=>s.side==="against");
 const filter=shotControl(targetOnly,value=>{targetOnly=value;drawShots()});
 const grid=made("div",undefined,"shot-grid");
 function drawShots(){
  grid.replaceChildren();
  for(const [rows,side] of [[own,"a favor"],[against,"en contra"]]){
   const set=shotSet(rows,targetOnly),covered=m.sample.events.matchIds.length>0;
   const title=(targetOnly?"A portería ":"Remates ")+side;
   if(!covered||!set.rows){grid.append(panel(title,note("N/D")));continue}
   const pitch=shotPitch(set.rows,side);
   grid.append(panel(title+" · "+shotCaption(set),pitch.svg,pitch.outside+" remate(s) desde campo propio fuera del medio campo ampliado."));
  }
 }
 drawShots();
 third.append(filter,grid);
 third.append(panel("Rematadores documentados · todos los remates de la muestra",table(["Jugador","Remates","Goles sin propia puerta","xG"],players.map(p=>[p.name,p.shots,p.goals,fmt(p.xg)]))));
 fragments.push(third);
 let fourth=header(4,"Evidencia, límites y tareas de visionado",m,"Separa lo publicado de las hipótesis de trabajo; no se atribuyen comportamientos sin vídeo observado.");
 fourth.append(panel("Cobertura de la muestra seleccionada",[
  figures([["Partidos",m.sample.matchIds.length],["Remates",m.sample.events.matchIds.length?m.sample.shots.length:"N/D"],["Redes acreditadas",m.sample.passing.matchIds.length],["Mapas de balón",(m.sample.heat?.matchIds.length||0)+" / "+m.sample.matchIds.length]]),
  safeLink("./analisis-partidos.html?"+new URLSearchParams({team:m.name,league:"IND_1_super-league",season:"2026/27",mode:m.sample.mode==="single"?"single":m.sample.mode==="all"?"played":m.sample.mode,...(m.sample.id?{matches:m.sample.id}:{})}),"Abrir campogramas interactivos de esta muestra")
 ]));
 fourth.append(panel("Qué revisar antes de decidir",[
  ...[
  ["Fase ofensiva","Observar salida, apoyos y recepción entre líneas. Los nodos de pase no prueban una estructura táctica permanente."],
  ["Progresión","Revisar secuencias de avance y cambios de orientación. El reparto por carriles mide acciones en zona, no número de ataques."],
  ["Finalización","Relacionar cada remate con la recepción previa, oposición, situación y último pase."],
  ["Transiciones y defensa","Verificar reacción tras pérdida y tras recuperación; estas variables no están cubiertas por el archivo."],
  ["ABP ofensiva y defensiva","Confirmar ejecutor, bloqueos y patrones con vídeo. Un remate tras córner no acredita un mecanismo repetido."]
  ].map(([label,body])=>{const p=made("div",undefined,"review");p.append(made("strong",label),note(body));return p})
 ]));
 fourth.append(panel("Cobertura y límites",[
  ...m.constraints.map(x=>note("• "+x)),
  note("53 partidos con remates y redes en la liga; "+m.coverage.fixtures+" del club seleccionado. Mapas con acciones individuales: "+m.coverage.onBallMapMatches+" de temporada; "+(m.sample.heat?.matchIds.length||0)+" de "+m.sample.matchIds.length+" en la muestra. Los tiempos de la videoteca proceden de la narración y están pendientes de revisión visual."),
  ...Object.entries(m.sources).filter(([k])=>k!=="sample"||m.sample.mode==="single").map(([k,v])=>v?.startsWith("https://")?safeLink(v,k==="sample"?"Acta del partido":k==="standings"?"Clasificación":k==="shots"?"Remates oficiales":k==="chances"?"Ocasiones oficiales":k==="provider"?"Documentación proveedor":"Condiciones proveedor"):note("Fuente "+k+" N/D"))
 ]));
 fragments.push(fourth);
 const library=(text,kind="",side="",event="")=>safeLink("./videoteca-abp.html?"+new URLSearchParams({team:m.name,scope:m.sample.id||m.sample.mode,kind,side,event}),text);
 by("libraryABP").href=library("ABP").href;
 const videoFor=s=>{
  const times=windows[s.matchId]?.[s.id];
  return library(times?"▶ Ver acción":"Ficha",s.situation,s.side==="A favor"?"for":"against",s.matchId+"-"+s.id);
 };
 let fifth=header(5,"Balón parado · remates y referencias audiovisuales",m,
 "Eventos de remate clasificados por el proveedor · "+m.sample.events.matchIds.length+" de "+m.sample.matchIds.length+" partidos con remates clasificados · ISL "+m.season);
 fifth.append(panel("ABP: remates a favor y recibidos · muestra seleccionada",[
  library("▶ Videoteca ABP · ver selección completa"),
  table(["Tipo de situación","A favor (remates)","A favor (goles)","En contra (remates)","En contra (goles)"],
   evidence.selectedFor.map((kind,i)=>[library(kind.label,kind.id),...(m.sample.events.matchIds.length?[library(kind.shots,kind.id,"for"),kind.goals,library(evidence.selectedAgainst[i].shots,kind.id,"against"),evidence.selectedAgainst[i].goals]:["N/D","N/D","N/D","N/D"])])),
  note("Recuentos exclusivamente de remates, no de córners, faltas ni saques ejecutados. No prueban mecanismos de marcaje ni patrones repetidos.")
 ]));
 fifth.append(panel("Acciones a revisar en la muestra",[
  table(["Condición","Partido / minuto","Jugador","Remate","Vídeo","Fuente"],[
   ...evidence.selectedFor.flatMap(x=>x.events.map(s=>({...s,kind:x.label,side:"A favor"}))),
   ...evidence.selectedAgainst.flatMap(x=>x.events.map(s=>({...s,kind:x.label,side:"En contra"})))
  ].sort((a,b)=>a.minute-b.minute||a.id.localeCompare(b.id)).slice(0,12)
   .map(s=>[s.side+" · "+s.kind,s.matchId+" · "+s.minute+(s.addedMinutes?"+"+s.addedMinutes:"")+"′",s.playerName,s.outcome,videoFor(s),safeLink(s.sourceUrl,"Acta") ])),
  note("Se muestran hasta 12 remates ABP de la muestra seleccionada. Los eventos completos permanecen en la evidencia del proveedor.")
 ]));
 fragments.push(fifth);
 let sixth=header(6,"Fuentes audiovisuales y límites de observación",m,
 "Referencias documentales del informe. Consulta la videoteca ABP para ver las secuencias localizadas.");
 const videos=evidence.videos.filter(v=>m.sample.matchIds.includes(v.matchId));
 const descriptions=evidence.descriptions.filter(v=>m.sample.matchIds.includes(v.matchId));
 if(videos.length){
  sixth.append(panel("Vídeo oficial · enlaces de publicación (no clips)",[
   table(["Partido","Tipo","Verificación","Abrir publicación"],videos.map(v=>[v.matchId,v.kind==="full-replay"?"Repetición publicada":"Enlace retransmisión","Metadatos "+day(v.verifiedOn),safeLink(v.url,"YouTube oficial")])),
   note("Estos enlaces abren publicaciones completas. La videoteca separa las referencias temporales obtenidas por narración.")
  ]));
 }else sixth.append(panel("Vídeo oficial",note("Consulta la videoteca de la página anterior para ver los enlaces disponibles por acción.")));
 if(descriptions.length){
  sixth.append(panel("Acciones cruzadas con descripción oficial",descriptions.map(x=>{
    const row=made("p",undefined,"fine");row.append(document.createTextNode(x.matchId+" · "+x.minute+(x.addedMinutes?"+"+x.addedMinutes:"")+"′ · "+x.playerName+" · "+x.description+" "),safeLink(x.source,"Publicación original"));return row
  }),"Descripción y remate cotejados, sin confirmación por visionado ni reproducción."));
 }
 sixth.append(panel("Límites de interpretación",[...evidence.limitations,...evidence.notes].map(x=>note("• "+x))));
 fragments.push(sixth);
 root.replaceChildren(...fragments);
 root.dataset.teamId=m.team;root.dataset.matchId=m.sample.id||"";root.dataset.sampleMode=m.sample.mode;root.dataset.sampleIds=JSON.stringify(m.sample.matchIds);root.dataset.networkIds=JSON.stringify(m.sample.passing.matchIds);root.dataset.sampleCount=String(m.sample.matchIds.length);root.dataset.mapCount=String(m.sample.heat?.matchIds.length||0);root.dataset.passCount=String(m.sample.passing.matchIds.length);root.dataset.shotCount=String(m.sample.events.shotsFor);
 document.title="Informe rival · "+m.name+" · FOOTBALL ANALYSIS 360°";
}
async function loadTeam({preserveMatch=true}={}){
 const current=++state.sequence,team=by("team").value;
 state.team=team;state.model=null;by("printReport").disabled=true;
 if(!team){by("sampleMode").disabled=true;by("match").disabled=true;by("reportStatus").textContent="Selecciona uno de los 13 clubes.";by("report").replaceChildren();return}
 const options=state.advanced.matches.filter(m=>m.home.name===team||m.away.name===team)
  .sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id));
 const matches=by("match"),keep=preserveMatch?(state.matchId||matches.value):"";
 matches.replaceChildren();
 for(const m of options){const o=made("option",day(m.date)+" · "+m.home.name+" "+m.score.join("–")+" "+m.away.name);o.value=m.id;matches.append(o)}
 const covered=new Set(state.catalog.matches.filter(x=>x.teams.some(t=>t.name===team)).map(x=>x.id));
 const chosen=(options.some(x=>x.id===keep)?keep:options.find(x=>covered.has(x.id))?.id)||options[0].id;
 matches.value=chosen;state.matchId=chosen;matches.disabled=state.sampleMode!=="single";by("sampleMode").disabled=false;
 await loadMatch(current);
}
async function loadMatch(current=++state.sequence){
 const team=state.team,matchId=by("match").value,mode=by("sampleMode").value;
 state.matchId=matchId;state.sampleMode=mode;by("match").disabled=mode!=="single";
 by("reportStatus").textContent="Verificando selección y huellas SHA256 de los mapas individuales…";
 by("printReport").disabled=true;
 try{
  const selected=selectRivalSampleFixtures({advanced:state.advanced,catalog:state.catalog,team,sampleMode:mode,focusMatchId:mode==="single"?matchId:null,results:state.results});
  const ids=new Set(selected.map(m=>m.id));
  const entries=state.catalog.matches.filter(x=>ids.has(x.id)&&x.teams.some(t=>t.name===team));
  const mapEvidence=await Promise.all(entries.map(async entry=>{
   let mapDocument=state.mapCache.get(entry.id);
   if(!mapDocument){
    const response=await fetch(entry.path,{cache:"no-store"});if(!response.ok)throw Error("Mapa HTTP "+response.status);
    const bytes=await response.arrayBuffer();
    if(!crypto?.subtle)throw Error("Navegador sin función SHA256 para verificar los mapas.");
    const digest=[...new Uint8Array(await crypto.subtle.digest("SHA-256",bytes))].map(x=>x.toString(16).padStart(2,"0")).join("");
    if(digest!==entry.sha256)throw Error("Mapa cambiado respecto al catálogo auditado.");
    mapDocument=validatePlayerMapEvidence(JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes)),entry);
    state.mapCache.set(entry.id,mapDocument);
   }
   return {entry,document:mapDocument};
  }));
  if(current!==state.sequence)return;
  state.model=buildDynamicRivalReport({advanced:state.advanced,totals:state.totals,catalog:state.catalog,team,
   sampleMode:mode,focusMatchId:mode==="single"?matchId:null,mapEvidence,results:state.results});
  const media=team==="Odisha FC"?state.media:null;
  const evidence=buildSetPieceAndMediaEvidence({advanced:state.advanced,report:state.model,media});
  buildDocument(state.model,evidence);
  const url=new URL(location.href);url.searchParams.set("team",team);url.searchParams.set("scope",mode);if(mode==="single")url.searchParams.set("match",matchId);else url.searchParams.delete("match");
  history.replaceState(null,"",url.pathname+url.search);
  by("reportStatus").textContent="Informe listo · "+team+" · "+state.model.sample.matchIds.length+" partidos seleccionados · "+(state.model.sample.heat?.matchIds.length||0)+" con mapa individual · "+state.model.sample.events.matchIds.length+" con remates. Resultados hasta "+day(state.model.sample.resultCutoff)+". Las fuentes y sus límites están dentro del documento.";
  by("printReport").disabled=false;
 }catch(error){if(current!==state.sequence)return;state.model=null;by("report").replaceChildren(made("p","No se puede generar el informe con esta evidencia: "+String(error.message||error),"error"));
  by("reportStatus").textContent="Informe no disponible · la información contradictoria se descarta.";by("printReport").disabled=true}
}
async function init(){
 try{
  const sources=await Promise.all([fetchJson("./data/verified/isl-advanced-spatial-2026-12-16.json"),
   fetchJson("./data/verified/isl-club-totals-2026-12-15.json"),
   fetchJson("./data/verified/isl-player-map-catalog.json")]);
  state.advanced=validateAdvancedSpatial(sources[0]);state.totals=sources[1];state.catalog=validatePlayerMapCatalog(sources[2]);
  state.media=await fetchJson("./data/verified/odisha-media-2026-12-06.json");
  try{const response=await fetch(CURRENT_RESULTS_URLS.data,{cache:"no-store",signal:AbortSignal.timeout(3500)});if(response.ok)state.results=validateCurrentResults(await response.json())}catch{state.results=null}
  const clubs=rivalsAvailable(state.advanced),select=by("team"),query=new URLSearchParams(location.search);
  if(query.getAll("team").length>1||query.getAll("match").length>1||query.getAll("scope").length>1)throw Error("Selección duplicada.");
  select.replaceChildren();select.append((()=>{const x=made("option","Selecciona club");x.value="";return x})());
  for(const club of clubs){const x=made("option",club.name);x.value=club.name;select.append(x)}
  select.disabled=false;
  const requested=query.get("team")||"";
  if(requested&&!clubs.some(x=>x.name===requested))throw Error("El enlace contiene un club no reconocido");
  state.matchId=query.get("match")||"";
  state.sampleMode=query.get("scope")||(state.matchId?"single":"all");
  if(!["single","all","last5","last3","last1"].includes(state.sampleMode))throw Error("Ámbito de selección no reconocido.");
  by("sampleMode").value=state.sampleMode;
  if(requested){select.value=requested;await loadTeam()}else by("reportStatus").textContent="Selecciona un equipo para generar su informe de rival con datos verificados de la ISL 2026/27.";
  select.addEventListener("change",()=>loadTeam({preserveMatch:false}));
  by("match").addEventListener("change",()=>loadMatch());
  by("sampleMode").addEventListener("change",()=>loadMatch());
  by("printReport").addEventListener("click",()=>{if(!state.model)return;window.print()});
 }catch(e){by("reportStatus").textContent="No hay un lote válido para generar el informe · "+String(e.message||e);by("printReport").disabled=true}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
