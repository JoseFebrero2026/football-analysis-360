/* FA360 · Published ISL totals and rates per appearance, never per 90.
 * Input rows come from the already validated, filtered season collection.
 */
import {availablePlayerMetrics,measuredMetricOf,formatMetricMeasure,validateComparisonBasis,GOALKEEPER_METRIC_KEYS} from "./isl-player-current-engine.js?v=20261211-per-appearance";
import "../assets/fa360-club-theme.js";

// Match the official club IDs to the identity catalog already used by the site.
const CLUB_IDENTITIES=Object.freeze({
 "496":"FC GOA","656":"BENGALURU FC","505":"CHENNAIYIN FC","1102":"EAST BENGAL FC",
 "2354":"INTER KASHI","498":"KERALA BLASTERS FC","1101":"CHURCHILL BROTHERS",
 "3234":"SPORTING CLUB DELHI","1874":"MOHUN BAGAN SUPER GIANT","506":"MUMBAI CITY FC",
 "504":"NORTHEAST UNITED FC","1499":"ODISHA FC","1252":"PUNJAB FC"
});
export function scatterClubCrest(clubId){
 if(!Object.hasOwn(CLUB_IDENTITIES,clubId))return null;
 const crest=globalThis.FA360ClubTheme?.identify("IND_1_super-league",CLUB_IDENTITIES[clubId])?.crest;
 if(typeof crest!=="string")return null;
 if(crest.startsWith("./assets/isl-crests/"))return new URL("../"+crest.slice(2),import.meta.url).href;
 if(crest.startsWith("data:image/png;base64,")&&clubId==="496")return crest;
 if(crest==="https://www.indiansuperleague.com/static-assets/images/club/"+clubId+".png")return crest;
 return null;
}

export function buildPlayerScatter(data,rows,xKey,yKey,{basis="total"}={}){
 validateComparisonBasis(basis);
 const definitions=availablePlayerMetrics(data),x=definitions.find(m=>m.key===xKey),y=definitions.find(m=>m.key===yKey);
 if(!x||!y||xKey===yKey)throw Error("Selecciona dos métricas publicadas distintas.");
 const groups=new Map(),points=[];let missing=0,incompatible=0;
 for(const p of rows){
  const a=measuredMetricOf(p,xKey,basis),b=measuredMetricOf(p,yKey,basis);
  if(!a.available||!b.available){missing++;continue}
  // Different appearances for the two axes do not describe the same exposure.
  if(a.appearances!==b.appearances){incompatible++;continue}
  const point={id:p.isl_player_id,name:p.name,club:p.club_name,clubId:p.club_id,x:a.measuredValue,y:b.measuredValue,appearances:a.appearances};
  if(basis==="per_appearance"){point.xTotal=a.value;point.yTotal=b.value}
  points.push(point);
  const key=point.x+","+point.y;
  if(!groups.has(key))groups.set(key,{key,x:point.x,y:point.y,players:[]});
  groups.get(key).players.push(point);
 }
 const maximum=key=>basis==="total"?Math.max(1,...points.map(p=>p[key])):Math.max(0,...points.map(p=>p[key]))||1;
 return {x,y,basis,points,groups:[...groups.values()],population:rows.length,missing,incompatible,
  xMax:maximum("x"),yMax:maximum("y"),
  appearancesDiffer:new Set(points.map(p=>p.appearances)).size>1,
  sourceDatesDiffer:data.sources[xKey].checked_at!==data.sources[yKey].checked_at,
  sources:[data.sources[xKey],data.sources[yKey]]};
}

export function playerScatterTicks(max,basis="total"){
 validateComparisonBasis(basis);
 if(!Number.isFinite(max)||max<0)throw Error("Escala de dispersión inválida.");
 if(basis==="total"){
  const step=Math.max(1,Math.ceil(max/5)),last=Math.ceil(Math.max(1,max)/step)*step;
  return Array.from({length:last/step+1},(_,i)=>i*step);
 }
 const domain=max||1,rough=domain/5,magnitude=10**Math.floor(Math.log10(rough)),normal=rough/magnitude;
 const step=(normal<=1?1:normal<=2?2:normal<=5?5:10)*magnitude;
 const count=Math.ceil(domain/step-1e-12);
 // Round only the axis decoration to suppress binary artefacts. Player coordinates
 // and grouping keys always keep the unrounded quotient from the source values.
 return Array.from({length:count+1},(_,i)=>Number((i*step).toPrecision(12)));
}

export function mountPlayerScatter(host,{onToggle=()=>{}}={}){
 const doc=host.ownerDocument,make=(tag,txt,cls)=>{const n=doc.createElement(tag);if(txt!=null)n.textContent=txt;if(cls)n.className=cls;return n};
 const svg=(tag,attrs={},txt)=>{const n=doc.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));if(txt!=null)n.textContent=txt;return n};
 const panel=make("details",null,"icp-scatter"),summary=make("summary","Mapa comparativo de jugadores · dos métricas");
 const controls=make("div",null,"icp-scatter-controls"),xSelect=make("select"),ySelect=make("select");
 for(const [label,control,key] of [["Eje X",xSelect,"x"],["Eje Y",ySelect,"y"]]){
  const wrap=make("label",label);control.dataset.axis=key;wrap.append(control);controls.append(wrap);
 }
 const styleSelect=make("select"),styleLabel=make("label","Marcadores");styleSelect.dataset.markerStyle="true";
 for(const [value,label] of [["crests","Escudos de clubes"],["dots","Puntos"]]){const option=make("option",label);option.value=value;styleSelect.append(option)}
 styleLabel.append(styleSelect);controls.append(styleLabel);
 const status=make("p",null,"icp-scatter-status");status.setAttribute("role","status");
 const chart=make("div",null,"icp-scatter-chart"),detail=make("div",null,"icp-scatter-detail"),sources=make("p",null,"icp-note");
 detail.setAttribute("aria-live","polite");panel.append(summary,controls,status,chart,detail,sources);
 panel.hidden=true;host.append(panel);
 let data=null,rows=[],selected=[],active=null,lastX="",lastY="",lastScope="all",basis="total";
 const axisLabel=metric=>metric.label+(basis==="per_appearance"?" / PJ":"");
 const measured=value=>formatMetricMeasure(value,basis);
 function playerExposure(player,model){
  if(basis!=="per_appearance")return player.appearances+" PJ";
  return model.x.label+": "+measured(player.x)+" / PJ ("+player.xTotal+" / "+player.appearances+" PJ) · "+model.y.label+": "+measured(player.y)+" / PJ ("+player.yTotal+" / "+player.appearances+" PJ)";
 }
 const stamp=s=>new Intl.DateTimeFormat("es-ES",{timeZone:"Europe/Madrid",day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false}).format(new Date(s))+" · Madrid";
 function selectOptions(control,defs,value){
  control.replaceChildren();
  for(const d of defs){const o=make("option",d.label);o.value=d.key;control.append(o)}
  if(defs.some(d=>d.key===value))control.value=value;
 }
 function showDetail(model,group){
  const focusedPlayerId=detail.contains(doc.activeElement)?doc.activeElement.dataset.scatterPlayerId:null;
  detail.replaceChildren();
  if(!group){detail.append(make("p","Selecciona un punto para consultar sus jugadores y añadirlos a la comparación."));return}
  detail.append(make("strong",axisLabel(model.x)+": "+measured(group.x)+" · "+axisLabel(model.y)+": "+measured(group.y)+" · "+group.players.length+" jugador(es)"));
  const list=make("ul");
  for(const p of group.players){
   const li=make("li"),label=make("span",null,"icp-scatter-player-label"),button=make("button",selected.includes(p.id)?"Quitar":"Añadir a comparación");
   const crest=styleSelect.value==="crests"?scatterClubCrest(p.clubId):null;
   if(crest){const img=make("img",null,"icp-scatter-detail-crest");img.alt="";img.width=24;img.height=24;img.addEventListener("error",()=>img.remove(),{once:true});img.src=crest;label.append(img)}
   label.append(doc.createTextNode(p.name+" · "+p.club+" · "+playerExposure(p,model)));
   button.type="button";button.dataset.scatterPlayerId=p.id;button.setAttribute("aria-label",(selected.includes(p.id)?"Quitar a ":"Añadir a ")+p.name);button.addEventListener("click",()=>onToggle(p.id));li.append(label,button);list.append(li);
  }
  detail.append(list);
  if(focusedPlayerId)[...list.querySelectorAll("button[data-scatter-player-id]")].find(button=>button.dataset.scatterPlayerId===focusedPlayerId)?.focus({preventScroll:true});
 }
 function render(){
  if(!data||panel.hidden||!panel.open)return;
  const model=buildPlayerScatter(data,rows,xSelect.value,ySelect.value,{basis});
  status.textContent=model.points.length+" de "+model.population+" jugadores filtrados con ambas métricas y PJ compatibles. "+model.missing+" sin alguna cifra; "+model.incompatible+" con PJ distintos entre ejes.";
  chart.replaceChildren();sources.replaceChildren();
  const measureNote=basis==="per_appearance"?"Valores por partido disputado (total / PJ). Cada aparición cuenta igual, aunque dure menos de 90 minutos. ":"Totales publicados. ";
  const keeperNote=basis==="per_appearance"&&[model.x.key,model.y.key].includes("clean_sheets")?"Porterías a cero / PJ expresa una frecuencia de partidos, no el porcentaje de remates detenidos. ":"";
  sources.append(doc.createTextNode(measureNote+data.season+". Corte de partidos: "+(data.results_cutoff||"no declarado")+". "+(model.sourceDatesDiffer?"Los ejes proceden de consultas distintas; los PJ coincidentes no acreditan un corte común. ":"")+"Sin tasas por 90. "+keeperNote+"Los PJ pueden diferir entre jugadores; no es un ranking de calidad. Las coincidencias se agrupan con su número de jugadores; si falta un escudo se conserva el punto. El tamaño de los marcadores se adapta al espacio, sin representar otra métrica. Fuentes: "));
  for(const [i,s] of model.sources.entries()){
   if(i)sources.append(doc.createTextNode(" · "));
   const link=make("a",i?model.y.label:model.x.label);link.href=s.source_url;link.target="_blank";link.rel="noopener noreferrer";sources.append(link,doc.createTextNode(" · consulta "+stamp(s.checked_at)));
  }
  if(!model.points.length){active=null;chart.append(make("p","N/D · No hay jugadores con ambas métricas compatibles en esta selección."));showDetail(model,null);return}
  const xt=playerScatterTicks(model.xMax,basis),yt=playerScatterTicks(model.yMax,basis),xEnd=xt.at(-1),yEnd=yt.at(-1),L=58,R=22,T=18,B=68,W=680,H=410;
  const tickLabel=(value,axisTicks)=>basis==="total"?String(value):new Intl.NumberFormat("es-ES",{maximumFractionDigits:Math.min(20,Math.max(0,-Math.floor(Math.log10(axisTicks[1]||1))))}).format(value);
  const X=n=>L+n/xEnd*(W-L-R),Y=n=>H-B-n/yEnd*(H-T-B);
  const locations=model.groups.map(group=>({group,x:X(group.x),y:Y(group.y)})),nodes=new Map();
  // Keep the published coordinates exact. Only marker decoration shrinks in dense areas.
  for(const point of locations){
   const distance=Math.min(Infinity,...locations.filter(other=>other!==point).map(other=>Math.hypot(other.x-point.x,other.y-point.y)));
   // Quotients can be arbitrarily close. Keep a visible centre without rounding,
   // shifting or merging their numerical positions; pointer selection stays nearest.
   point.radiusLimit=Math.max(basis==="per_appearance"?0.5:0,(distance-3)/2);
  }
  const plot=svg("svg",{viewBox:"0 0 "+W+" "+H,role:"group","aria-label":axisLabel(model.x)+" frente a "+axisLabel(model.y)+(basis==="per_appearance"?", valores por partido disputado":", totales publicados")});
  for(const tick of xt){plot.append(svg("line",{x1:X(tick),y1:T,x2:X(tick),y2:H-B,class:"icp-scatter-grid"}),svg("text",{x:X(tick),y:H-B+19,"text-anchor":"middle",class:"icp-scatter-tick"},tickLabel(tick,xt)))}
  for(const tick of yt){plot.append(svg("line",{x1:L,y1:Y(tick),x2:W-R,y2:Y(tick),class:"icp-scatter-grid"}),svg("text",{x:L-9,y:Y(tick)+4,"text-anchor":"end",class:"icp-scatter-tick"},tickLabel(tick,yt)))}
  plot.append(svg("line",{x1:L,y1:H-B,x2:W-R,y2:H-B,class:"icp-scatter-axis"}),svg("line",{x1:L,y1:T,x2:L,y2:H-B,class:"icp-scatter-axis"}),svg("text",{x:(L+W-R)/2,y:H-15,"text-anchor":"middle",class:"icp-scatter-label"},basis==="per_appearance"?axisLabel(model.x):model.x.label+" · total"),svg("text",{transform:"translate(15 "+((T+H-B)/2)+") rotate(-90)","text-anchor":"middle",class:"icp-scatter-label"},basis==="per_appearance"?axisLabel(model.y):model.y.label+" · total"));
  let current=model.groups.find(g=>g.key===active)||null;active=current?.key??null;
  const activate=group=>{active=group.key;showDetail(model,group)};
  function activatePointer(event,fallback){
   // Keyboard/assistive clicks have no pointer coordinates and keep their focused group.
   if(!event.detail){activate(fallback);return}
   const matrix=plot.getScreenCTM();if(!matrix){activate(fallback);return}
   const cursor=plot.createSVGPoint();cursor.x=event.clientX;cursor.y=event.clientY;
   const local=cursor.matrixTransform(matrix.inverse());
   let closest=null,distance=Infinity;
   for(const point of locations){const d=Math.hypot(point.x-local.x,point.y-local.y);if(d<distance){closest=point;distance=d}}
   if(closest){nodes.get(closest.group.key)?.focus({preventScroll:true});activate(closest.group)}
  }
  for(const point of locations){
   const group=point.group;
   const g=svg("g",{transform:"translate("+point.x+" "+point.y+")",class:"icp-scatter-point",tabindex:0,role:"button","aria-label":axisLabel(model.x)+" "+measured(group.x)+", "+axisLabel(model.y)+" "+measured(group.y)+", "+group.players.length+" jugadores: "+group.players.map(p=>p.name).join(", "),"data-coordinate":group.key,"data-selected":String(group.players.some(p=>selected.includes(p.id)))});
   const crest=styleSelect.value==="crests"&&group.players.length===1?scatterClubCrest(group.players[0].clubId):null;
   const preferredRadius=group.players.length===1?(crest?11:4.8):Math.min(13,7+Math.sqrt(group.players.length));
   const radius=Math.min(preferredRadius,point.radiusLimit),scale=radius/preferredRadius;
   g.append(svg("title",{},group.players.map(p=>p.name+" · "+playerExposure(p,model)).join("\n")),svg("circle",{r:Math.max(preferredRadius+3,9),class:"icp-scatter-hit"}),svg("circle",{r:radius,class:crest?"icp-scatter-dot icp-scatter-crest-ring":"icp-scatter-dot"}));
   if(crest){
    const side=Math.min(18,radius*Math.SQRT2);
    const img=svg("image",{href:crest,x:-side/2,y:-side/2,width:side,height:side,preserveAspectRatio:"xMidYMid meet",class:"icp-scatter-crest","aria-hidden":"true"});
    img.addEventListener("error",()=>{img.remove();const ring=g.querySelector(".icp-scatter-crest-ring");ring?.classList.remove("icp-scatter-crest-ring");ring?.setAttribute("r",String(Math.min(4.8,point.radiusLimit)))},{once:true});
    g.append(img);
   }
   if(group.players.length>1)g.append(svg("text",{"text-anchor":"middle",dy:3.5*scale,style:"font-size:"+10*scale+"px",class:"icp-scatter-group-count"},group.players.length));
   g.addEventListener("click",event=>activatePointer(event,group));g.addEventListener("keydown",event=>{if(event.key==="Enter"||event.key===" "){event.preventDefault();activate(group)}});
   nodes.set(group.key,g);plot.append(g);
  }
  chart.append(plot);showDetail(model,current);
 }
 function change(axis){
  if(xSelect.value===ySelect.value){
   if(axis==="x")ySelect.value=lastX;else xSelect.value=lastY;
  }
  lastX=xSelect.value;lastY=ySelect.value;active=null;render();
 }
 xSelect.addEventListener("change",()=>change("x"));ySelect.addEventListener("change",()=>change("y"));panel.addEventListener("toggle",render);
 styleSelect.addEventListener("change",render);
 return {open(){panel.open=true},update(next,filtered,ids,{scope="all",basis:nextBasis="total"}={}){
  validateComparisonBasis(nextBasis);
  if(basis!==nextBasis){active=null;basis=nextBasis}
  data=next;rows=filtered;selected=ids.slice();
  if(scope!==lastScope){active=null;lastX="";lastY="";lastScope=scope}
  const defs=availablePlayerMetrics(next).filter(metric=>scope!=="goalkeepers"||GOALKEEPER_METRIC_KEYS.includes(metric.key));panel.hidden=defs.length<2;
  if(panel.hidden){chart.replaceChildren();detail.replaceChildren();status.textContent="";return}
  const keys=defs.map(d=>d.key);
  const x=keys.includes(lastX)?lastX:keys.includes("shots")?"shots":keys[0];
  const y=keys.includes(lastY)&&lastY!==x?lastY:keys.includes("chances_created")&&x!=="chances_created"?"chances_created":keys.find(k=>k!==x);
  if(x!==lastX||y!==lastY){active=null;lastX=x;lastY=y}
  // Rebuild options only when the available categories change, preserving focus.
  if([...xSelect.options].map(o=>o.value).join(",")!==keys.join(",")){selectOptions(xSelect,defs,x);selectOptions(ySelect,defs,y)}
  else{xSelect.value=x;ySelect.value=y}
  render();
 }};
}
