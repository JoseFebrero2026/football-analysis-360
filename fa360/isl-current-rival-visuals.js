/* CSU 9: campogramas del rival actual. No lee ni acepta eventos históricos.
 * Un dato espacial solo aparece con fuente declarada, permiso y cobertura completa
 * para esa familia de eventos. Los ejemplos sintéticos viven solo en tests.
 */
(function(global){
"use strict";
const SEASON="2026/27", LEAGUE="IND_1_super-league";
const PITCH_NS="http://www.w3.org/2000/svg";
const SPATIAL="./data/verified/isl-current-spatial-evidence-2026-12-07.json";
const PLAYER_GRID_URLS=["./data/verified/isl-player-action-heatmaps-194658.json","./data/verified/isl-player-action-heatmaps-194669.json"];
const KINDS=["actions","passes","shots","progressions"];
const cache={spatial:null,totals:null,totalsWarning:null,playerGrids:[],error:null,loaded:false};
const byId=id=>global.document.getElementById(id);
function number(n){return typeof n==="number"&&Number.isFinite(n)}
function coords(e){return e&&number(e.x)&&number(e.y)&&e.x>=0&&e.x<=100&&e.y>=0&&e.y<=100}
function endCoords(e){return e&&number(e.end_x)&&number(e.end_y)&&e.end_x>=0&&e.end_x<=100&&e.end_y>=0&&e.end_y<=100}
function okUrl(u){return typeof u==="string"&&/^https:\/\//.test(u)}
function normalize(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"")}
function audit(doc){
 if(!doc||doc.schema!=="fa360.isl.pitchapi-spatial-v2"||doc.competition!==LEAGUE||doc.season!==SEASON)return {ok:false,reason:"No se ha incorporado un conjunto actual y verificado de eventos ISL 2026/27."};
 if(!doc.source||!okUrl(doc.source.url)||doc.provider!=="PitchAPI"||doc.source.permission!=="verified"||!okUrl(doc.source.permission_url))return {ok:false,reason:"No se ha acreditado la procedencia y el permiso de reutilización."};
 if(!Array.isArray(doc.matches)||!doc.matches.length)return {ok:false,reason:"No hay partidos con eventos importados de la temporada actual."};
 return {ok:true,reason:"Importación con fuente declarada; cobertura variable por encuentro."};
}
function teamEvents(doc,team,kind){
 const check=audit(doc);if(!check.ok)return {available:false,reason:check.reason,matches:[]};
 const matched=doc.matches.filter(m=>m && (!m.season || m.season===SEASON) &&
  (!m.competition || m.competition===LEAGUE) &&
  (normalize(m.home)===normalize(team)||normalize(m.away)===normalize(team)));
 const flag={actions:"heatmaps",passes:"passes",shots:"shots",progressions:"progressions"}[kind];
 const subset=matched.filter(m=>{
  if(m.coverage?.[flag]!==true)return false;
  const id=identity(m,team);
  if(!id)return false;
  if(kind==="actions"){
   const g=m.heatmaps?.[id];
   return g?.frame==="acting_ltr"&&g.cols===16&&g.rows===12&&Array.isArray(g.cells)&&g.cells.every(c=>
    Array.isArray(c)&&c.length===3&&c.every(Number.isSafeInteger)&&c[0]>=0&&c[0]<16&&c[1]>=0&&c[1]<12&&c[2]>=0);
  }
  if(kind==="passes")return m.networks?.[id]?.frame==="acting_ltr"&&Array.isArray(m.networks?.[id]?.nodes)&&Array.isArray(m.networks?.[id]?.edges);
  if(kind==="shots")return Array.isArray(m.shots)&&m.shots.every(s=>coords(s)&&[m.home_id,m.away_id].includes(s.team_id));
  return false;
 });
 if(!subset.length)return {available:false,reason:"No hay "+kind+" actuales con coordenadas y cobertura declarada para "+team+".",matches:[]};
 return {available:true,reason:subset.length+" partido(s) con cobertura de "+kind+"; no equivale a temporada completa.",matches:subset};
}
function identity(m,team){return normalize(m.home)===normalize(team)?m.home_id:normalize(m.away)===normalize(team)?m.away_id:null}
function currentModel(doc,team){
 const kind={};for(const k of KINDS)kind[k]=teamEvents(doc,team,k);
 const heat=Array(192).fill(0),nodesMap=new Map(),edges=new Map(),shotsFor=[],shotsAgainst=[];
 if(kind.actions.available)for(const m of kind.actions.matches){
  const grid=m.heatmaps?.[identity(m,team)];if(!Array.isArray(grid?.cells))continue;
  for(const [x,y,val] of grid.cells){
   if(!Number.isInteger(x)||!Number.isInteger(y)||!number(val)||val<0||x<0||x>=16||y<0||y>=12)continue;
   heat[y*16+x]+=val;
  }
 }
 if(kind.passes.available)for(const m of kind.passes.matches){
  const network=m.networks?.[identity(m,team)];if(!network)continue;
  for(const n of network.nodes||[]){
   if(!n?.id||!coords(n))continue;
   const id=String(n.id),record=nodesMap.get(id)||{id,name:n.name||id,x:0,y:0,n:0};
   record.x+=n.x;record.y+=n.y;record.n++;nodesMap.set(id,record);
  }
  for(const l of network.edges||[]){
   if(!l?.from||!l?.to||!number(l.count)||l.count<=0)continue;
   const k=String(l.from)+"|"+String(l.to);edges.set(k,(edges.get(k)||0)+l.count);
  }
 }
 const nodes=[...nodesMap.values()].map(n=>({id:n.id,name:n.name,x:n.x/n.n,y:n.y/n.n}));
 const ids=new Set(nodes.map(n=>n.id));
 const links=[...edges].map(([key,count])=>{const [from,to]=key.split("|");return {from,to,count}}).filter(l=>ids.has(l.from)&&ids.has(l.to)).sort((a,b)=>b.count-a.count);
 if(kind.shots.available)for(const m of kind.shots.matches){
  const selected=identity(m,team);
  for(const s of m.shots||[]){
   if(!coords(s))continue;
   const entry={x:s.x,y:s.y,goal:!!s.goal,player:s.player_name||"N/D",
    minute:Number.isSafeInteger(s.minute)&&s.minute>=0?s.minute:null,
    addedMinutes:Number.isSafeInteger(s.added_minutes)&&s.added_minutes>=0?s.added_minutes:null};
   if(String(s.team_id)===String(selected))shotsFor.push(entry);
   else if([String(m.home_id),String(m.away_id)].includes(String(s.team_id))){
    // PitchAPI orienta todos los tiros hacia x=105, incluso los del rival.
    // En perspectiva del equipo estudiado, los tiros recibidos atacan
    // NUESTRA porteria (izquierda): rotacion completa de 180 grados.
    shotsAgainst.push({...entry,x:100-entry.x,y:100-entry.y});
   }
  }
 }
 const lanes=[0,0,0];
 return {kind,heat,nodes,links,shotsFor,shotsAgainst,lanes};
}
function svg(tag,props){const x=global.document.createElementNS(PITCH_NS,tag);for(const [k,v] of Object.entries(props||{}))x.setAttribute(k,String(v));return x}
function basePitch(label){
 const root=svg("svg",{viewBox:"0 0 640 400",role:"img","aria-label":label});
 root.append(svg("rect",{x:5,y:5,width:630,height:390,rx:9,fill:"#0b3541"}));
 const g=svg("g",{stroke:"#d8e9e9","stroke-width":1.5,fill:"none"});
 [
 svg("rect",{x:18,y:18,width:604,height:364}),
 svg("line",{x1:320,y1:18,x2:320,y2:382}),
 svg("circle",{cx:320,cy:200,r:52}),
 svg("rect",{x:18,y:120,width:104,height:160}),
 svg("rect",{x:518,y:120,width:104,height:160}),
 svg("rect",{x:18,y:160,width:32,height:80}),
 svg("rect",{x:590,y:160,width:32,height:80})
 ].forEach(x=>g.append(x));root.append(g);return root;
}
const px=x=>18+604*x/100,py=y=>18+364*(100-y)/100;
function clear(id){const e=byId(id);if(e)e.replaceChildren();return e}
function text(id,v){const el=byId(id);if(el)el.textContent=String(v)}
function stamp(svgRoot,msg){const t=svg("text",{x:320,y:204,"text-anchor":"middle",fill:"#e5f4ed","font-size":19,"font-weight":750});t.textContent=msg;svgRoot.append(t)}
function paint(id,title,draw,available,count,reason,kind){
 const holder=clear(id);if(!holder)return;
 const card=holder.closest(".rival-pitch-card");
 card?.classList.toggle("rival-no-spatial-data",!available);
 if(available){
  const pitch=kind==="shots"?halfPitch(title):basePitch(title);
  draw(pitch);if(count===0)stamp(pitch,"0 acciones registradas");
  holder.append(pitch);
 }else{
  // Mantener el terreno visible para que la ausencia sea comprensible, nunca
  // dibujar acciones o posiciones ficticias sobre él.
  const field=kind==="shots"?halfPitch(title):basePitch(title);
  field.classList.add("rival-pitch-unavailable");
  field.setAttribute("aria-label",title+"; N/D, sin eventos espaciales acreditados");
  holder.append(field);
  const info=global.document.createElement("div");
  info.className="rival-missing-indicator";
  info.setAttribute("role","status");
  const heading=global.document.createElement("strong");heading.textContent="N/D · Sin eventos geolocalizados";
  const detail=global.document.createElement("span");
  detail.textContent=kind==="progressions"?
   "No hay progresiones verificadas para calcular porcentajes por carril.":
   "Sin coordenadas actuales acreditadas para este club. Campo de referencia, no mapa de acciones.";
  info.append(heading,detail);holder.append(info);
 }
 const foot=byId(id+"Foot");if(foot)foot.textContent=available?reason:("N/D · "+reason);
}
function visual(id,title,model,kind,draw,count){
 const d=model.kind[kind];
 const units=kind==="actions"?"acciones con balón":kind==="shots"?"remates":kind==="passes"?"conexiones":"progresiones";
 paint(id,title,draw,d.available,count,d.available?count+" "+units+" · "+d.reason:d.reason,kind);
}
function drawHeat(p,m){
 const max=Math.max(0,...m.heat);if(!max)return;
 for(let i=0;i<192;i++){
  const n=m.heat[i];if(!n)continue;
  p.append(svg("rect",{x:px(i%16*100/16),y:py((Math.floor(i/16)+1)*100/12),
   width:604/16+.3,height:364/12+.3,fill:"#f1cb63",opacity:(.14+.77*n/max).toFixed(3)}));
 }
}
function drawNetwork(p,m){
 const byId=new Map(m.nodes.map(n=>[n.id,n]));
 const top=m.links.slice(0,40),max=Math.max(1,...top.map(x=>x.count));
 for(const l of top){
  const a=byId.get(l.from),b=byId.get(l.to);
  p.append(svg("line",{x1:px(a.x),y1:py(a.y),x2:px(b.x),y2:py(b.y),stroke:"#f5c955",
   "stroke-width":(1+5*l.count/max).toFixed(2),opacity:.8}));
 }
 for(const n of m.nodes.slice(0,35)){
  p.append(svg("circle",{cx:px(n.x),cy:py(n.y),r:5,fill:"#fdf9dd",stroke:"#b57d26","stroke-width":1.5}));
  const title=svg("title");title.textContent=n.name;p.lastChild.append(title);
 }
}
function halfPitch(label){
 // Vista de 90 grados: porteria arriba, medio campo abajo, proporciones 68 x 52,5 m.
 const p=svg("svg",{viewBox:"0 0 640 520",role:"img","aria-label":label+"; medio campo vertical"});
 p.append(svg("rect",{x:5,y:5,width:630,height:510,rx:11,fill:"#0b3541"}));
 const g=svg("g",{fill:"none",stroke:"#dcece9","stroke-width":2});
 const draw=(name,attrs)=>g.append(svg(name,attrs));
 draw("rect",{x:46,y:31,width:548,height:424});
 draw("line",{x1:46,y1:455,x2:594,y2:455});
 // Area grande: 40,32m de ancho y 16,5m de fondo; area pequena: 18,32 x 5,5.
 draw("rect",{x:157.4,y:31,width:325.2,height:133});
 draw("rect",{x:246.2,y:31,width:147.6,height:44.3});
 draw("circle",{cx:320,cy:119.7,r:2.7,fill:"#dcece9"});
 draw("path",{d:"M 260.5 164 Q 320 226 379.5 164"});
 draw("path",{d:"M 246.4 455 A 73.6 73.6 0 0 1 393.6 455"});
 p.append(g);
 const goal=svg("rect",{x:285,y:23,width:70,height:8,fill:"none",stroke:"#f5c955","stroke-width":2});
 p.append(goal);
 const legend=svg("text",{x:320,y:492,"text-anchor":"middle",fill:"#d6e7ea","font-size":15,"font-weight":600});
 legend.textContent="PORTERIA ARRIBA · MEDIO CAMPO";p.append(legend);
 return p;
}
function drawShots(p,arr,received=false){
 // ShotsFor en coordenadas atacando la derecha; ShotsAgainst reflejados a la izquierda.
 // La transformacion no modifica el dato original del evento.
 let outside=0;
 for(const shot of arr){
  const depth=received?shot.x:100-shot.x;
  if(depth>50){outside++;continue}
  const x=46+548*(received?shot.y:100-shot.y)/100,y=31+424*Math.max(0,depth)/50;
  const c=svg("circle",{cx:x,cy:y,r:shot.goal?8:5,
   fill:shot.goal?"#ffd762":"#e7f6f7",stroke:"#f28b47","stroke-width":1.8});
  const title=svg("title");
  const time=shot.minute===null?"Minuto N/D":shot.minute+(shot.addedMinutes?"+"+shot.addedMinutes:"")+"′";
  title.textContent=(shot.player||"Jugador no identificado")+" · "+time+(shot.goal?" · Gol":" · Remate");
  c.append(title);p.append(c);
 }
 if(outside){
  const note=svg("text",{x:320,y:474,"text-anchor":"middle",fill:"#f8d78e","font-size":12,"font-weight":650});
  note.textContent=outside+" remate(s) desde campo propio, fuera del medio campo ampliado";
  p.append(note);
 }
}
/* Perfil observacional: reparto transversal de REMATES, no avances por carril.
   Se respeta y=0…100 en la orientación normalizada del proveedor. */
function shotLaneSummary(model){
 if(!model?.kind?.shots?.available||!Array.isArray(model.shotsFor))return null;
 const counts=[0,0,0];
 for(const shot of model.shotsFor){
  if(!coords(shot))return null;
  counts[Math.min(2,Math.floor(shot.y*3/100))]++;
 }
 return {counts,total:counts.reduce((a,b)=>a+b,0)};
}
function drawShotLaneField(p,summary){
 // Preserve provider order in the data. PitchAPI high Y is the attacking left.
 const total=summary.total;
 const labels=["Banda izquierda","Carril central","Banda derecha"];
 for(let i=0;i<3;i++){
  const y=18+i*364/3,amount=summary.counts[2-i],share=total?amount/total:0;
  p.append(svg("rect",{x:19,y:y+1,width:602,height:364/3-2,
   fill:i===1?"#1e5361":"#13434e",opacity:".8"}));
  if(i) p.append(svg("line",{x1:19,y1:y,x2:621,y2:y,
   stroke:"#dcefeb","stroke-width":1,"stroke-dasharray":"7 7",opacity:".65"}));
  const title=svg("text",{x:38,y:y+35,fill:"#eaf4f5","font-size":18,"font-weight":750});
  title.textContent=labels[i];p.append(title);
  const number=svg("text",{x:600,y:y+35,"text-anchor":"end",fill:"#ffda73","font-size":18,"font-weight":850});
  number.textContent=amount+" / "+total+" · "+(total?100*share:0).toLocaleString("es-ES",{maximumFractionDigits:1})+" %";
  p.append(number);
  p.append(svg("rect",{x:38,y:y+63,width:560,height:22,rx:11,fill:"#325d69"}));
  if(amount) p.append(svg("rect",{x:38,y:y+63,width:(560*share).toFixed(2),height:22,rx:11,fill:"#e6b342"}));
 }
 const legend=svg("text",{x:320,y:380,"text-anchor":"middle",fill:"#e7efef","font-size":11});
 legend.textContent="Solo ubicación transversal de remates · NO progresiones";p.append(legend);
}
function drawLanes(p,m){
 const counts=m.lanes,total=counts.reduce((a,b)=>a+b,0);
 if(!total)return;
 for(let i=0;i<3;i++){
  const x=72+i*198,y=260;
  p.append(svg("rect",{x:x-22,y:90,width:180,height:240,rx:7,fill:"#f9d56d",opacity:.04+.32*counts[i]/total}));
  const label=svg("text",{x:x+68,y:170,"text-anchor":"middle",fill:"#ffffff","font-size":14,"font-weight":650});
  label.textContent=["Izquierdo","Central","Derecho"][i];p.append(label);
  const n=svg("text",{x:x+68,y:215,"text-anchor":"middle",fill:"#ffd46c","font-size":27,"font-weight":850});
  n.textContent=(100*counts[i]/total).toLocaleString("es-ES",{maximumFractionDigits:1})+" %";p.append(n);
 }
}
function teamTotals(){
 const d=cache.totals,team=byId("team")?.value||"";
 if(!global.FA360ClubTotals?.audit(d).ok)return null;
 return d.clubs.find(c=>normalize(c.name)===normalize(team))||null;
}
function sourceLink(holder, url, label){
 if(!okUrl(url))return;
 const a=global.document.createElement("a");
 a.href=url;a.textContent=label;a.target="_blank";a.rel="noopener noreferrer";
 holder.append(" · ",a);
}
function renderTotals(team){
 const root=clear("currentRivalTotals");if(!root)return;
 const d=teamTotals();
 const source=clear("rivalTotalsSource");
 if(!team){root.textContent="Selecciona un equipo para consultar estadísticas de 2026/27.";return}
 if(!d){root.textContent="No se dispone de una captura verificable de estadísticas de este club.";return}
 const items=[["Puesto ISL",d.official_rank??"N/D"],["PJ",d.played],["Puntos",d.points],["GF / GC",(d.gf??"N/D")+" / "+(d.ga??"N/D")],["Tiros",d.shots],["Ocasiones creadas",d.chances_created]];
 for(const [name,value] of items){
  const cell=global.document.createElement("div");cell.className="rival-total";
  const label=global.document.createElement("small");label.textContent=name;
  const strong=global.document.createElement("strong");strong.textContent=String(value??"N/D");
  cell.append(label,strong);root.append(cell);
 }
 const snapshot=cache.totals;
 source.textContent="ISL "+SEASON+" · corte colectivo "+snapshot.results_cutoff+" · consulta documental "+snapshot.snapshot_date+" · "+(snapshot.checked_at?"13 clubes con balances y cobertura por métrica validados.":"Archivo documental de 13 clubes; no es una nueva consulta a la fuente.")+" Los valores son colectivos; cada muestra espacial conserva su partido y su cobertura."+(cache.totalsWarning?" "+cache.totalsWarning:"");
 for(const [k,label] of [["standings","Clasificación"],["shots","Tiros"],["chances_created","Ocasiones creadas"]]){
  sourceLink(source,snapshot.sources?.[k],label);
 }
}

function renderIdentity(team){
 const report=byId("rivalVisualReport");if(!report)return;
 const theme=global.FA360ClubTheme?.identify?.(LEAGUE,team);
 let mark=byId("rivalReportWatermark");
 if(!mark){mark=global.document.createElement("img");mark.id="rivalReportWatermark";mark.className="rival-report-watermark";mark.alt="";mark.setAttribute("aria-hidden","true");report.prepend(mark)}
 let badge=byId("rivalReportClubBadge");
 if(!badge){
  badge=global.document.createElement("div");badge.id="rivalReportClubBadge";badge.className="rival-report-club-badge";
  const head=report.querySelector(".rival-report-heading");
  if(head)head.insertBefore(badge,head.firstElementChild);
 }
 badge.replaceChildren();badge.hidden=!theme;
 if(!theme){mark.hidden=true;mark.removeAttribute("src");return}
 const img=global.document.createElement("img");img.alt="Escudo de "+theme.name;img.className="rival-team-crest";
 const name=global.document.createElement("strong");name.textContent=theme.name;
 badge.append(img,name);
 img.addEventListener("error",()=>{img.hidden=true},{once:true});
 mark.hidden=false;
 mark.addEventListener("error",()=>{mark.hidden=true},{once:true});
 img.src=theme.crest;mark.src=theme.crest;
}
function renderAggregateDashboard(team,show){
 let box=byId("rivalAggregateDashboard");
 const report=byId("rivalVisualReport");
 if(!report)return;
 if(!box){
  box=global.document.createElement("section");box.id="rivalAggregateDashboard";box.className="rival-aggregate-dashboard";
  const grid=report.querySelector(".rival-visual-grid");
  if(grid)grid.before(box);else report.append(box);
 }
 box.replaceChildren();box.hidden=!show;
 if(!show)return;
 const snapshot=cache.totals;
 const entry=snapshot?.clubs?.find(c=>normalize(c.name)===normalize(team));
 if(!entry||!number(entry.played)||entry.played<=0){
  const n=global.document.createElement("p");n.textContent="Sin métricas colectivas verificadas para este equipo.";box.append(n);return;
 }
 const league=snapshot.clubs.filter(c=>number(c.played)&&c.played>0);
 const rate=(c,k)=>global.FA360ClubTotals.perMatch(c,k);
 const avg=k=>{
  let numerator=0,denominator=0;
  for(const c of league){if(number(c[k])){numerator+=c[k];denominator+=c.played}}
  return denominator?numerator/denominator:null;
 };
 const title=global.document.createElement("h3");title.textContent="Radiografía estadística · "+entry.name;
 const note=global.document.createElement("p");note.className="rival-aggregate-note";
 note.textContent="Indicadores colectivos ISL "+SEASON+" · corte "+snapshot.results_cutoff+". La referencia es la media ponderada de clubes documentados; no representa eventos espaciales."+(cache.totalsWarning?" "+cache.totalsWarning:"");
 box.append(title,note);
 const metrics=global.document.createElement("div");metrics.className="rival-aggregate-metrics";
 for(const [key,label] of [["shots","Remates / partido"],["chances_created","Ocasiones creadas / partido"],["gf","Goles a favor / partido"],["ga","Goles recibidos / partido"]]){
  const own=rate(entry,key),reference=avg(key);
  const card=global.document.createElement("article");card.className="rival-aggregate-card";
  const h=global.document.createElement("strong");h.textContent=label;card.append(h);
  const fmt=v=>v===null?"N/D":v.toLocaleString("es-ES",{minimumFractionDigits:1,maximumFractionDigits:2});
  const max=Math.max(own||0,reference||0,.01);
  for(const [name,value,cls] of [["Equipo",own,"club"],["Media ponderada ISL",reference,"reference"]]){
   const line=global.document.createElement("div");line.className="rival-bar-row";
   const k=global.document.createElement("span");k.textContent=name;
   const val=global.document.createElement("b");val.textContent=fmt(value);
   const track=global.document.createElement("div");track.className="rival-bar-track";
   const fill=global.document.createElement("i");fill.className="rival-bar-fill "+cls;
   fill.style.width=(value===null?0:100*value/max).toFixed(2)+"%";
   track.append(fill);line.append(k,val,track);card.append(line);
  }
  metrics.append(card);
 }
 box.append(metrics);
 const records=global.document.createElement("div");records.className="rival-aggregate-result";
 const played=entry.played,won=entry.won,drawn=entry.drawn,lost=entry.lost;
 const label=global.document.createElement("strong");label.textContent="Balance documentado · "+played+" partidos";records.append(label);
 if([won,drawn,lost].every(Number.isSafeInteger)&&won+drawn+lost===played){
  const bar=global.document.createElement("div");bar.className="rival-result-bar";
  for(const [value,cls] of [[won,"won"],[drawn,"drawn"],[lost,"lost"]]){
   const segment=global.document.createElement("i");segment.className=cls;segment.style.width=100*value/played+"%";bar.append(segment);
  }
  const cap=global.document.createElement("p");cap.textContent=won+" victorias · "+drawn+" empates · "+lost+" derrotas";records.append(bar,cap);
 }else{
  const cap=global.document.createElement("p");cap.textContent="Desglose V/E/D no disponible";records.append(cap);
 }
 box.append(records);
 const caution=global.document.createElement("p");caution.className="rival-aggregate-note";
 caution.textContent="Sin coordenadas verificadas para los campogramas colectivos de este equipo. Hay campogramas colectivos documentados de 2026/27 para Odisha FC, Mohun Bagan, FC Goa y Kerala Blasters FC.";
 box.append(caution);
}

function passEvidence(doc,team){
 if(!audit(doc).ok)return [];
 const matches=doc.matches.filter(m=>m?.season===SEASON&&m.competition===LEAGUE&&(normalize(m.home)===normalize(team)||normalize(m.away)===normalize(team)));
 return matches.map(m=>({match:m,summary:m.passes_summary?.[identity(m,team)]}))
  .filter(x=>x.summary?.frame==="orientation_not_certified"&&Array.isArray(x.summary.edges)&&x.summary.edges.length>0&&x.summary.window?.kind==="first_substitution"&&number(x.summary.window.until_seconds)&&x.summary.window.until_seconds>0&&x.summary.edges.every(e=>e?.from&&e?.to&&Number.isSafeInteger(e.count)&&e.count>0));
}
/* Datos de pases y centros de acciones, del MISMO partido y jugador.
   Las posiciones representan acciones con balón del partido COMPLETO,
   NO posiciones reales ni ubicaciones de pases hasta la sustitución. */
function renderPitchPassNetwork(doc,team){
 const holder=byId("currentNetwork"),note=byId("currentNetworkFoot");
 if(!holder||!note||!global.FA360PassPitch?.build||!audit(doc).ok)return false;
 const matches=passEvidence(doc,team);
 for(const {match} of matches){
  const grid=cache.playerGrids.find(g=>String(g?.isl_match_id)===String(match.isl_match_id));
  if(!grid)continue;
  const id=identity(match,team);
  const model=global.FA360PassPitch.build(grid,match,id);
  if(!model)continue;
  const p=basePitch("Red de relaciones de pases en campo, "+team+" · partido "+model.matchId);
  const nodes=new Map(model.nodes.map(n=>[n.id,n]));
  const strongest=model.links.slice(0,40),max=Math.max(1,...strongest.map(e=>e.count));
  for(const edge of strongest){
   const from=nodes.get(edge.from),to=nodes.get(edge.to);
   if(!from||!to)continue;
   const line=svg("line",{x1:px(from.x),y1:py(from.y),x2:px(to.x),y2:py(to.y),
    stroke:"#efb93f","stroke-width":(1+5*edge.count/max).toFixed(2),opacity:".66"});
   const tip=svg("title");tip.textContent=from.name+" → "+to.name+" · "+edge.count+" pases hasta la primera sustitución";
   line.append(tip);p.append(line);
  }
  for(const n of model.nodes){
   const point=svg("circle",{cx:px(n.x),cy:py(n.y),r:12,fill:"#f8d264",stroke:"#103a48","stroke-width":2});
   const tip=svg("title");tip.textContent=n.name+" · "+n.actions+" acciones con balón en todo el partido";
   point.append(tip);p.append(point);
   const shirt=svg("text",{x:px(n.x),y:py(n.y)+4,"text-anchor":"middle",fill:"#092d3b","font-size":12,"font-weight":900});
   shirt.textContent=String(n.shirt??"•");p.append(shirt);
  }
  holder.closest(".rival-pitch-card")?.classList.remove("rival-no-spatial-data");
  holder.replaceChildren(p);
  const minutes=(model.windowSeconds/60).toLocaleString("es-ES",{maximumFractionDigits:1});
  note.textContent="11 jugadores identificados · partido "+model.matchId+" ("+model.matchDate+
   "). Nodos = centro ponderado de acciones CON BALÓN durante el partido completo ("+
   model.actionsInMatch+" acciones), NO posición media real. Conexiones y grosor = "+
   model.links.reduce((sum,e)=>sum+e.count,0)+" pases hasta la primera sustitución ("+
   minutes+" min). Ventanas diferentes; sin extrapolar a temporada.";
  return true;
 }
 return false;
}
function renderPassEvidence(doc,team){
 const holder=byId("currentNetwork");
 const note=byId("currentNetworkFoot");
 if(!holder||!note)return false;
 const pieces=passEvidence(doc,team);
 if(!pieces.length)return false;
 const d=new Map(),sample=pieces[0].match;
 for(const {summary} of pieces){
  for(const e of summary.edges){
   if(!e.from||!e.to||!Number.isInteger(e.count)||e.count<=0)continue;
   const key=e.from+"|"+e.to,record=d.get(key)||{from:e.from_name||e.from,to:e.to_name||e.to,count:0};
   record.count+=e.count;d.set(key,record);
  }
 }
 if(!d.size)return false;
 const top=[...d.values()].sort((a,b)=>b.count-a.count).slice(0,12),max=Math.max(...top.map(e=>e.count));
 // Esquema de conexiones, NO posiciones medias: no se han acreditado coordenadas.
 const svgRoot=svg("svg",{viewBox:"0 0 760 490",role:"img","aria-label":"Diagrama esquematico de relaciones de pases de "+team});
 svgRoot.append(svg("rect",{x:5,y:5,width:750,height:480,rx:9,fill:"#0b3541"}));
 const header=svg("text",{x:26,y:35,fill:"#fff","font-size":18,"font-weight":750});
 header.textContent="Red de relaciones de pase · "+team;svgRoot.append(header);
 const caption=svg("text",{x:26,y:57,fill:"#c9dfe4","font-size":12});
 caption.textContent="Esquema de conexiones, NO posiciones sobre el terreno";svgRoot.append(caption);
 const senders=[...new Set(top.map(e=>e.from))],receivers=[...new Set(top.map(e=>e.to))];
 const positions=(names,x)=>new Map(names.map((name,i)=>[name,{x,y:92+(i+1)*355/(names.length+1)}]));
 const left=positions(senders,195),right=positions(receivers,552);
 for(const e of top){
  const from=left.get(e.from),to=right.get(e.to);
  const p=svg("path",{d:"M "+from.x+" "+from.y+" C 330 "+from.y+", 430 "+to.y+", "+to.x+" "+to.y,
   stroke:"#ffce55","stroke-width":(1.4+8*e.count/max).toFixed(2),opacity:".65",fill:"none"});
  const info=svg("title");info.textContent=e.from+" → "+e.to+" · "+e.count+" pases";p.append(info);svgRoot.append(p);
 }
 for(const [names,where,side] of [[senders,left,"left"],[receivers,right,"right"]]){
  for(const name of names){
   const p=where.get(name),cx=p.x,cy=p.y;
   svgRoot.append(svg("circle",{cx,cy,r:8,fill:side==="left"?"#f5c655":"#dcebf0",stroke:"#0b3541","stroke-width":2}));
   const label=svg("text",{x:side==="left"?cx-17:cx+17,y:cy+4,fill:"#fff","font-size":12,"font-weight":650,"text-anchor":side==="left"?"end":"start"});
   label.textContent=name.length>24?name.slice(0,23)+"…":name;svgRoot.append(label);
  }
 }
 holder.replaceChildren(svgRoot);
 const windows=pieces.map(x=>Math.round(x.summary.window.until_seconds/60)+"′").join(", ");
 note.textContent="PitchAPI · "+pieces.length+" partido(s): "+sample.home+"–"+sample.away+" · hasta primera sustitucion ("+windows+"). Grosor proporcional a pases registrados, nombres y conexiones reales. Nodos esquematicos: no se conocen posiciones medias verificadas.";
 return true;
}
function render(){
 const select=byId("team");
 const team=byId("competition")?.value===LEAGUE && select?.dataset.season===SEASON ? select.value : "";
 renderIdentity(team);
 text("rivalVisualTeam",team?team+" · "+SEASON:"Selecciona un equipo · "+SEASON);
 renderTotals(team);
 for(const id of ["printRival","printVisualReport"]){const button=byId(id);if(button)button.disabled=!team}
 clear("rivalVisualSource");
 if(!team){
  text("rivalVisualStatus","Selecciona Indian Super League 2026/27 y un equipo.");
  renderAggregateDashboard("",false);
  for(const id of ["currentHeat","currentNetwork","currentShotsFor","currentShotsAgainst","currentLanes"])paint(id,id,()=>{},false,0,"Sin equipo ISL 2026/27 seleccionado.");
  const grid=byId("currentHeat")?.closest(".rival-visual-grid");if(grid)grid.hidden=true;
  return
 }
 const doc=cache.spatial,model=currentModel(doc,team);
 const sourceOk=audit(doc);
 const coveredKinds=["actions","shots","passes","progressions"].filter(k=>model.kind[k].available);
 const counted=new Set(coveredKinds.flatMap(k=>model.kind[k].matches.map(m=>m.id)));
 const connections=passEvidence(doc,team);
 for(const {match} of connections)counted.add(match.id);
 const hasConnections=connections.length>0;
 const parts=[];
 if(model.kind.actions.available)parts.push("mapa de calor");
 if(model.kind.shots.available)parts.push("remates");
 if(model.kind.passes.available||hasConnections)parts.push("conexiones de pase");
 const status=byId("rivalVisualStatus");
 if(status)status.dataset.ready=parts.length?"true":"false";
 text("rivalVisualStatus",!cache.loaded?"Consultando datos espaciales del equipo…":
  !sourceOk.ok?"SIN DATOS ESPACIALES VERIFICADOS · "+sourceOk.reason:
  !parts.length?"N/D · Sin eventos espaciales del equipo "+team+" para los campogramas colectivos de 2026/27. El bloque de mapas individuales indica su propia cobertura por partido.":
  "Cobertura PARCIAL de "+team+": "+counted.size+" partido(s) documentados con "+parts.join(", ")+". No representan la temporada completa. Progresiones por carril: N/D."+(model.kind.shots.available?" Remates por zonas: disponibles.":""));
 const hasSpatial=parts.length>0;
 const grid=byId("currentHeat")?.closest(".rival-visual-grid");
 // Los cinco módulos tácticos permanecen accesibles con N/D cuando no hay
 // eventos. La radiografía estadística colectiva se presenta además.
 if(grid)grid.hidden=false;
 renderAggregateDashboard(team,!hasSpatial);
 const intro=byId("rivalVisualReport")?.querySelector(".rival-report-heading p");
 if(intro)intro.textContent=hasSpatial?
  "Visualizaciones basadas en partidos con eventos espaciales acreditados; cobertura parcial.":
  "Análisis estadístico colectivo con datos reales. Cada campograma exige sus propios registros. Los mapas individuales conservan el partido y el alcance indicados en su bloque.";
 const source=byId("rivalVisualSource");if(source){
  source.replaceChildren();
  const t=global.document.createElement("span");t.textContent="Fuente espacial: "+(sourceOk.ok?(doc.provider||"No identificado"):"Sin cobertura acreditada")+" · Temporada "+SEASON;
  source.append(t);
  if(sourceOk.ok){
   sourceLink(source,doc.source.url,"Calendario PitchAPI");
   sourceLink(source,doc.source.permission_url,"Condiciones de PitchAPI");
   const sample=new Set([...Object.values(model.kind).flatMap(k=>k.matches),...connections.map(x=>x.match)]);
   for(const m of sample)sourceLink(source,m.source_url,[m.date,m.home,"–",m.away].join(" "));
  }else{
   sourceLink(source,"https://github.com/JoseFebrero2026/football-analysis-360/blob/bee1b158aad6eb33ae3e813ca6f791ea71882e76/data/verified/isl-spatial-2026-27.json","Estado documental de la cobertura");
  }
 }
 const sum=a=>a.reduce((x,y)=>x+y,0);
 visual("currentHeat","Densidad de acciones actuales de "+team,model,"actions",p=>drawHeat(p,model),sum(model.heat));
 if(!renderPitchPassNetwork(doc,team)&&!renderPassEvidence(doc,team))
  visual("currentNetwork","Conexiones de pase actuales de "+team,model,"passes",p=>drawNetwork(p,model),model.links.length);
 if(model.kind.passes.available){
  const firstSub=model.kind.passes.matches.every(m=>m.networks[identity(m,team)].window?.kind==="first_substitution");
  const foot=byId("currentNetworkFoot");if(foot&&firstSub)foot.textContent+=" · Red hasta la primera sustitución.";
 }
 visual("currentShotsFor","Remates realizados por "+team,model,"shots",p=>drawShots(p,model.shotsFor,false),model.shotsFor.length);
 visual("currentShotsAgainst","Remates recibidos por "+team,model,"shots",p=>drawShots(p,model.shotsAgainst,true),model.shotsAgainst.length);
 if(model.kind.shots.available){const foot=byId("currentShotsAgainstFoot");if(foot)foot.textContent+=" · Medio campo ampliado y girado 90°: portería del equipo analizado arriba."}
 const laneHolder=byId("currentLanes");
 const laneTitle=laneHolder?.closest(".rival-pitch-card")?.querySelector("h3");
 if(model.kind.progressions.available){
  if(laneTitle)laneTitle.textContent="05 · Progresiones ofensivas por carril";
  visual("currentLanes","Progresiones por carril de "+team,model,"progressions",p=>drawLanes(p,model),sum(model.lanes));
 }else if(model.kind.shots.available){
  const shotProfile=shotLaneSummary(model);
  if(laneTitle)laneTitle.textContent="05 · Zonas de remate · NO progresiones ofensivas";
  const evidence=model.kind.shots.matches.length;
  paint("currentLanes","Distribución transversal de remates de "+team,
   p=>drawShotLaneField(p,shotProfile),!!shotProfile,shotProfile?.total||0,
   shotProfile?"Distribución de "+shotProfile.total+" remates en "+evidence+" partido(s) con coordenadas. Bandas izquierda/derecha y carril central en el sentido de ataque de izquierda a derecha (campo normalizado). No refleja trayectorias, progresiones por carril ni toda la temporada.":"No hay perfil de remates válido.",
   "progressions");
 }else{
  if(laneTitle)laneTitle.textContent="05 · Progresiones ofensivas · carriles N/D";
  visual("currentLanes","Progresiones por carril de "+team,model,"progressions",p=>drawLanes(p,model),sum(model.lanes));
 }
}
async function load(){
 const read=async url=>{
  const response=await global.fetch(url+"?v=20261207",{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status);return response.json();
 };
 const reads=await Promise.allSettled([
  read(SPATIAL),
  global.FA360ClubTotals?global.FA360ClubTotals.loadCurrent():Promise.reject(Error("Contrato colectivo no disponible")),
  ...PLAYER_GRID_URLS.map(read)
 ]);
 cache.spatial=reads[0].status==="fulfilled"?reads[0].value:null;
 cache.totals=reads[1].status==="fulfilled"?reads[1].value.snapshot:null;
 cache.totalsWarning=reads[1].status==="fulfilled"?reads[1].value.warning:null;
 cache.playerGrids=reads.slice(2).filter(r=>r.status==="fulfilled").map(r=>r.value);
 cache.loaded=true;cache.error=reads.filter(r=>r.status==="rejected").map(r=>r.reason.message).join(" · ");
 render();
}
const API=Object.freeze({audit,teamEvents,currentModel,passEvidence,shotLaneSummary,coords,normalize,render,load});
global.FA360CurrentRivalVisuals=API;
if(global.document&&global.document.readyState==="loading")global.document.addEventListener("DOMContentLoaded",load);
else if(global.document)load();
})(typeof window!=="undefined"?window:globalThis);
