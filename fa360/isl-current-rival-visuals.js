/* CSU 9: campogramas del rival actual. No lee ni acepta eventos históricos.
 * Un dato espacial solo aparece con fuente declarada, permiso y cobertura completa
 * para esa familia de eventos. Los ejemplos sintéticos viven solo en tests.
 */
(function(global){
"use strict";
const SEASON="2026/27", LEAGUE="IND_1_super-league";
const PITCH_NS="http://www.w3.org/2000/svg";
const SPATIAL="./data/verified/isl-current-spatial-evidence-2026-12-07.json";
const TOTALS="./data/verified/isl-club-totals-2026-12-07.json";
const KINDS=["actions","passes","shots","progressions"];
const cache={spatial:null,totals:null,error:null,loaded:false};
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
   const entry={x:s.x,y:s.y,goal:!!s.goal,player:s.player_name||"N/D"};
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
const px=x=>18+604*x/100,py=y=>18+364*y/100;
function clear(id){const e=byId(id);if(e)e.replaceChildren();return e}
function text(id,v){const el=byId(id);if(el)el.textContent=String(v)}
function stamp(svgRoot,msg){const t=svg("text",{x:320,y:204,"text-anchor":"middle",fill:"#e5f4ed","font-size":19,"font-weight":750});t.textContent=msg;svgRoot.append(t)}
function paint(id,title,draw,available,count,reason){
 const holder=clear(id);if(!holder)return;
 const pitch=basePitch(title);
 if(available){draw(pitch);if(count===0)stamp(pitch,"0 acciones registradas")}
 else stamp(pitch,"DATOS NO DISPONIBLES");
 holder.append(pitch);
 const foot=byId(id+"Foot");if(foot)foot.textContent=available?reason:("N/D · "+reason);
}
function visual(id,title,model,kind,draw,count){
 const d=model.kind[kind];
 const units=kind==="actions"?"acciones con balón":kind==="shots"?"remates":kind==="passes"?"conexiones":"progresiones";
 paint(id,title,draw,d.available,count,d.available?count+" "+units+" · "+d.reason:d.reason);
}
function drawHeat(p,m){
 const max=Math.max(0,...m.heat);if(!max)return;
 for(let i=0;i<192;i++){
  const n=m.heat[i];if(!n)continue;
  p.append(svg("rect",{x:px(i%16*100/16),y:py(Math.floor(i/16)*100/12),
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
function drawShots(p,arr){
 for(const s of arr){const c=svg("circle",{cx:px(s.x),cy:py(s.y),r:s.goal?7:4,fill:s.goal?"#ffd762":"#e7f6f7",stroke:"#ed8746","stroke-width":1.5});const title=svg("title");title.textContent=s.player+(s.goal?" · Gol":" · Remate");c.append(title);p.append(c)}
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
/* Reparto de actividad por carril: NO son progresiones ofensivas. */
function laneActivity(heat){
 const bands=[0,0,0];
 if(!Array.isArray(heat)||heat.length!==192||heat.some(n=>!number(n)||n<0))return null;
 for(let y=0;y<12;y++)for(let x=0;x<16;x++)bands[Math.floor(y/4)]+=heat[y*16+x];
 return bands;
}
function renderLaneActivity(model){
 const holder=byId("currentLanes"),foot=byId("currentLanesFoot");
 if(!holder)return;
 const d=model.kind.actions,counts=laneActivity(model.heat);
 if(!d.available||!counts||!counts.some(Boolean)){
  paint("currentLanes","Acciones por carril",()=>{},false,0,"Sin acciones territoriales; progresiones con coordenadas de inicio y final: N/D.");return;
 }
 const p=basePitch("Acciones con balón por carril, no progresiones ofensivas");
 const total=counts.reduce((a,b)=>a+b,0);
 const ys=[91,200,307],names=["CARRIL IZQUIERDO","CARRIL CENTRAL","CARRIL DERECHO"];
 for(let i=0;i<3;i++){
  const ratio=counts[i]/total,y=ys[i],tip=190+230*ratio;
  const path=i===0?"M 118 "+y+" Q "+(tip-70)+" "+y+" "+tip+" 200":i===2?"M 118 "+y+" Q "+(tip-70)+" "+y+" "+tip+" 200":"M 118 "+y+" L "+tip+" "+y;
  p.append(svg("path",{d:path,stroke:"#ffd15d","stroke-width":12,fill:"none",opacity:.78,"stroke-linecap":"round"}));
  const label=svg("text",{x:25,y:y-25,fill:"#f1f8f6","font-size":15,"font-weight":750});label.textContent=names[i];p.append(label);
  const pct=svg("text",{x:i===1?tip+8:470,y:i===0?169:i===2?237:y-14,fill:"#ffda77","font-size":21,"font-weight":850});pct.textContent=(100*ratio).toLocaleString("es-ES",{maximumFractionDigits:1})+" %";p.append(pct);
 }
 const label=svg("text",{x:320,y:377,"text-anchor":"middle",fill:"#fff","font-size":14,"font-weight":800});label.textContent="ACCIONES CON BALÓN · NO PROGRESIONES";p.append(label);
 holder.replaceChildren(p);
 if(foot)foot.textContent=total+" acciones con balón en "+d.matches.length+" partido(s): "+["izquierdo","central","derecho"].map((n,i)=>n+" "+counts[i]).join(" · ")+". Actividad territorial, NO progresiones ofensivas. Progresiones reales: N/D.";
}
function teamTotals(){
 const d=cache.totals,team=byId("team")?.value||"";
 if(d?.schema!=="fa360.isl.club-totals-v1"||d.season!==SEASON||d.competition!==LEAGUE)return null;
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
 source.textContent="ISL "+SEASON+" · resultados hasta "+snapshot.results_cutoff+" · auditoría Josefina 07/12: 13 clubes conciliados por ID con clasificación, remates y ocasiones. Los valores son colectivos, no eventos espaciales.";
 for(const [k,label] of [["standings","Clasificación"],["shots","Tiros"],["chances_created","Ocasiones creadas"]]){
  sourceLink(source,snapshot.sources?.[k],label);
 }
}
function renderIdentity(team){
 const report=byId("rivalVisualReport");
 if(!report)return;
 const theme=global.FA360ClubTheme?.identify?.(LEAGUE,team);
 // No reproducir imágenes remotas de PitchAPI o ISL sin licencia explícita de terceros.
 const source=theme?.crest||null;
 let mark=byId("rivalReportWatermark");
 if(!mark){mark=global.document.createElement("img");mark.id="rivalReportWatermark";mark.className="rival-report-watermark";mark.alt="";mark.setAttribute("aria-hidden","true");report.prepend(mark)}
 const show=!!source;
 mark.hidden=!show;
 if(show)mark.src=source;
 else mark.removeAttribute("src");
}
function passEvidence(doc,team){
 if(!audit(doc).ok)return [];
 const matches=doc.matches.filter(m=>m?.season===SEASON&&m.competition===LEAGUE&&(normalize(m.home)===normalize(team)||normalize(m.away)===normalize(team)));
 return matches.map(m=>({match:m,summary:m.passes_summary?.[identity(m,team)]}))
  .filter(x=>x.summary?.frame==="orientation_not_certified"&&Array.isArray(x.summary.edges)&&x.summary.edges.length>0&&x.summary.window?.kind==="first_substitution"&&number(x.summary.window.until_seconds)&&x.summary.window.until_seconds>0&&x.summary.edges.every(e=>e?.from&&e?.to&&Number.isSafeInteger(e.count)&&e.count>0));
}
/* Red RELACIONAL sobre un campograma. La disposición visual no equivale
 * a coordenadas reales: las posiciones medias originales carecen de
 * orientación de campo acreditada, pero conexiones y recuentos sí son reales.
 */
function renderPassEvidence(doc,team){
 const holder=byId("currentNetwork");
 const note=byId("currentNetworkFoot");
 if(!holder||!note)return false;
 const pieces=passEvidence(doc,team);
 if(!pieces.length)return false;
 const edges=new Map(),players=new Map();
 for(const {summary} of pieces){
  for(const n of summary.nodes||[])if(n.player_id){
   players.set(String(n.player_id),{id:String(n.player_id),name:n.name||String(n.player_id),shirt:n.shirt_number});
  }
  for(const edge of summary.edges){
   if(!edge.from||!edge.to||!Number.isSafeInteger(edge.count)||edge.count<=0)continue;
   const from=String(edge.from),to=String(edge.to),key=from+"|"+to;
   const item=edges.get(key)||{from,to,count:0};
   item.count+=edge.count;edges.set(key,item);
   if(!players.has(from))players.set(from,{id:from,name:edge.from_name||from});
   if(!players.has(to))players.set(to,{id:to,name:edge.to_name||to});
  }
 }
 if(!edges.size||!players.size)return false;
 const directed=[...edges.values()].sort((a,b)=>b.count-a.count).slice(0,40);
 const traffic=new Map();
 for(const edge of directed){traffic.set(edge.from,(traffic.get(edge.from)||0)+edge.count);traffic.set(edge.to,(traffic.get(edge.to)||0)+edge.count)}
 const nodes=[...players.values()].sort((a,b)=>(traffic.get(b.id)||0)-(traffic.get(a.id)||0)).slice(0,15);
 const present=new Set(nodes.map(n=>n.id));
 const links=directed.filter(e=>present.has(e.from)&&present.has(e.to));
 const max=Math.max(1,...links.map(e=>e.count));
 const root=basePitch("Red relacional de pases de "+team+"; campo esquemático sin geolocalización de jugadores");
 // Posiciones de nodos calculadas como esquema radial únicamente para
 // legibilidad, NO son posiciones medias, formaciones o zonas observadas.
 const location=new Map();
 const cx=320,cy=200,rx=235,ry=139;
 nodes.forEach((n,i)=>{
  const t=-Math.PI/2+2*Math.PI*i/nodes.length;
  location.set(n.id,{x:cx+rx*Math.cos(t),y:cy+ry*Math.sin(t)});
 });
 for(const link of links){
  const a=location.get(link.from),b=location.get(link.to);
  const line=svg("line",{x1:a.x,y1:a.y,x2:b.x,y2:b.y,
   stroke:"#f9c84e","stroke-width":(1+5*link.count/max).toFixed(2),opacity:.65});
  const title=svg("title");title.textContent=players.get(link.from)?.name+" → "+players.get(link.to)?.name+" · "+link.count+" pases";line.append(title);root.append(line);
 }
 nodes.forEach(n=>{
  const p=location.get(n.id),circle=svg("circle",{cx:p.x,cy:p.y,r:12,fill:"#f8fafb",stroke:"#f5b62a","stroke-width":2});
  const label=svg("title");label.textContent=n.name+" · jugador en esquema NO posicional";circle.append(label);root.append(circle);
  const shirt=svg("text",{x:p.x,y:p.y+4,"text-anchor":"middle",fill:"#0f3141","font-size":11,"font-weight":800});
  shirt.textContent=n.shirt||String(nodes.indexOf(n)+1);root.append(shirt);
 });
 const tag=svg("rect",{x:131,y:6,width:378,height:29,rx:9,fill:"#102f40",opacity:.94});root.append(tag);
 const label=svg("text",{x:320,y:25,"text-anchor":"middle",fill:"#fff","font-size":15,"font-weight":750});
 label.textContent="RED RELACIONAL · POSICIONES ESQUEMÁTICAS";root.append(label);
 holder.replaceChildren(root);
 const windows=pieces.map(x=>Math.round(x.summary.window.until_seconds/60)+"′").join(", ");
 note.textContent="PitchAPI · "+pieces.length+" partido(s) · "+nodes.length+" jugadores, "+links.length+" conexiones dirigidas · hasta primera sustitución ("+windows+"). Ubicación de los nodos: ESQUEMÁTICA, NO coordenadas reales de jugadores. Los recuentos y nombres de las conexiones sí proceden de los eventos.";
 return true;
}
/* El ataque se representa vertical, con portería arriba y media pista.
 * La proyección de los tiros en contra respeta la rotación previa de 180°
 * al invertir ambos ejes: se vuelven a orientar a la portería superior.
 */
function halfPitch(label){
 const root=svg("svg",{viewBox:"0 0 420 500",role:"img","aria-label":label});
 root.append(svg("rect",{x:8,y:5,width:404,height:490,rx:12,fill:"#0b3541"}));
 const g=svg("g",{stroke:"#e5f1ef","stroke-width":2.2,fill:"none"});
 [
 svg("rect",{x:21,y:33,width:378,height:450}),
 svg("rect",{x:90,y:33,width:240,height:151}),
 svg("rect",{x:163,y:33,width:94,height:53}),
 svg("line",{x1:21,y1:483,x2:399,y2:483}),
 svg("path",{d:"M 142 184 A 70 70 0 0 0 278 184"}),
 svg("circle",{cx:210,cy:144,r:3,fill:"#e5f1ef"}),
 svg("rect",{x:180,y:22,width:60,height:11}),
 svg("line",{x1:180,y1:22,x2:240,y2:22})
 ].forEach(x=>g.append(x));root.append(g);
 return root;
}
function drawHalfShots(root,arr,received){
 const width=378,height=450;
 let visible=0;
 for(const shot of arr){
  // Los tiros recibidos están rotados 180° en currentModel;
  // deshacemos la inversión horizontal para comparar ambos ataques
  // hacia la portería superior del campo vertical.
  const forward=received?100-shot.x:shot.x;
  const lateral=received?100-shot.y:shot.y;
  if(forward<50||forward>100||lateral<0||lateral>100)continue;
  const x=21+width*lateral/100;
  const y=33+(100-forward)/50*height;
  const circle=svg("circle",{cx:x,cy:y,r:shot.goal?9:5.5,
    fill:shot.goal?"#ffd067":"#e6f4f4",stroke:"#f08a39","stroke-width":1.8,opacity:.91});
  const tip=svg("title");tip.textContent=shot.player+(shot.goal?" · Gol":" · Remate");circle.append(tip);
  root.append(circle);visible++;
 }
 return visible;
}
function paintHalfShots(id,title,arr,available,reason,received){
 const holder=clear(id);if(!holder)return;
 const pitch=halfPitch(title);
 const count=available?drawHalfShots(pitch,arr,received):0;
 if(!available){
  const titleNode=svg("text",{x:210,y:280,"text-anchor":"middle",fill:"#e5f4ed","font-size":17,"font-weight":750});
  titleNode.textContent="DATOS NO DISPONIBLES";pitch.append(titleNode);
 }
 holder.append(pitch);
 const foot=byId(id+"Foot");
 if(foot)foot.textContent=available?count+" de "+arr.length+" remates localizados en medio campo ofensivo"+(count<arr.length?" ("+(arr.length-count)+" desde campo propio, fuera del encuadre)":"")+" · "+reason+(received?" · Portería propia arriba.":" · Portería rival arriba."):"N/D · "+reason;
}
function render(){
 const select=byId("team");
 const team=byId("competition")?.value===LEAGUE && select?.dataset.season===SEASON ? select.value : "";
 renderIdentity(team);
 text("rivalVisualTeam",team?team+" · "+SEASON:"Selecciona un equipo · "+SEASON);
 renderTotals(team);
 for(const id of ["printRival","printVisualReport"]){const button=byId(id);if(button)button.disabled=!team}
 clear("rivalVisualSource");
 if(!team){text("rivalVisualStatus","Selecciona Indian Super League 2026/27 y un equipo.");for(const id of ["currentHeat","currentNetwork","currentShotsFor","currentShotsAgainst","currentLanes"])paint(id,id,()=>{},false,0,"Sin equipo ISL 2026/27 seleccionado.");return}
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
  !parts.length?"Sin eventos espaciales del equipo "+team+" en 2026/27. El almacén cubre otros clubes, no este.":
  "Cobertura PARCIAL de "+team+": "+counted.size+" partido(s) documentados con "+parts.join(", ")+". No representan la temporada completa. Carriles: N/D.");
 const source=byId("rivalVisualSource");if(source){
  source.replaceChildren();
  const t=global.document.createElement("span");t.textContent="Fuente espacial: "+(sourceOk.ok?(doc.provider||"No identificado"):"Sin cobertura acreditada")+" · Temporada "+SEASON;
  source.append(t);
  if(sourceOk.ok){
   sourceLink(source,doc.source.url,"Calendario PitchAPI");
   sourceLink(source,doc.source.permission_url,"Permiso documentado");
   const sample=new Set([...Object.values(model.kind).flatMap(k=>k.matches),...connections.map(x=>x.match)]);
   for(const m of sample)sourceLink(source,m.source_url,[m.date,m.home,"–",m.away].join(" "));
  }else{
   sourceLink(source,"https://github.com/JoseFebrero2026/football-analysis-360/blob/bee1b158aad6eb33ae3e813ca6f791ea71882e76/data/verified/isl-spatial-2026-27.json","Estado documental de la cobertura");
  }
 }
 const sum=a=>a.reduce((x,y)=>x+y,0);
 visual("currentHeat","Densidad de acciones actuales de "+team,model,"actions",p=>drawHeat(p,model),sum(model.heat));
 if(!renderPassEvidence(doc,team))visual("currentNetwork","Conexiones de pase actuales de "+team,model,"passes",p=>drawNetwork(p,model),model.links.length);
 if(model.kind.passes.available){
  const firstSub=model.kind.passes.matches.every(m=>m.networks[identity(m,team)].window?.kind==="first_substitution");
  const foot=byId("currentNetworkFoot");if(foot&&firstSub)foot.textContent+=" · Red hasta la primera sustitución.";
 }
 paintHalfShots("currentShotsFor","Remates a favor de "+team+" · portería rival arriba",model.shotsFor,model.kind.shots.available,model.kind.shots.reason,false);
 paintHalfShots("currentShotsAgainst","Remates en contra de "+team+" · portería propia arriba",model.shotsAgainst,model.kind.shots.available,model.kind.shots.reason,true);
 renderLaneActivity(model);
}
async function load(){
 const reads=await Promise.allSettled([SPATIAL,TOTALS].map(async url=>{
  const response=await global.fetch(url+"?v=20261207",{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status);return response.json();
 }));
 cache.spatial=reads[0].status==="fulfilled"?reads[0].value:null;
 cache.totals=reads[1].status==="fulfilled"?reads[1].value:null;
 cache.loaded=true;cache.error=reads.filter(r=>r.status==="rejected").map(r=>r.reason.message).join(" · ");
 render();
}
const API=Object.freeze({audit,teamEvents,currentModel,passEvidence,coords,normalize,render,load,halfPitch,drawHalfShots,laneActivity});
global.FA360CurrentRivalVisuals=API;
if(global.document&&global.document.readyState==="loading")global.document.addEventListener("DOMContentLoaded",load);
else if(global.document)load();
})(typeof window!=="undefined"?window:globalThis);
