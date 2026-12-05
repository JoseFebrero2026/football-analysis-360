/* FOOTBALL ANALYSIS 360° — Visualización de progresiones en tres carriles.
 * Única fuente: progression_lanes (cinco zonas) y progressions de StatsBomb ISL 2021/22.
 * Nunca se calculan porcentajes con datos faltantes, incoherentes o de otra temporada.
 * Agrupación: carril izquierdo (carriles 0+1); central (2); carril derecho (3+4).
 */
(function(global){
"use strict";
const LABELS=["Carril izquierdo","Carril central","Carril derecho"];
const GROUPS=[[0,1],[2],[3,4]];
const SVG_NS="http://www.w3.org/2000/svg";
function summarize(lanes,expectedTotal){
 if(!Array.isArray(lanes)||lanes.length!==5||!Number.isSafeInteger(expectedTotal)||expectedTotal<=0)return null;
 const byIndex=new Map();
 for(const x of lanes){
  if(!x||!Number.isInteger(x.lane)||x.lane<0||x.lane>4||
     byIndex.has(x.lane)||!Number.isSafeInteger(x.count)||x.count<0)return null;
  byIndex.set(x.lane,x.count);
 }
 if(byIndex.size!==5)return null;
 const counts=GROUPS.map(group=>group.reduce((sum,id)=>sum+byIndex.get(id),0));
 if(counts.reduce((a,b)=>a+b,0)!==expectedTotal)return null;
 // Método de restos mayores: cada décima de porcentaje se asigna al
 // grupo con mayor resto para sumar EXACTAMENTE 100,0 % sin inventar acciones.
 const exact=counts.map(n=>n*1000/expectedTotal);
 const tenths=exact.map(Math.floor);
 const residual=1000-tenths.reduce((a,b)=>a+b,0);
 const order=exact.map((n,i)=>({i,f:n-tenths[i]}))
  .sort((a,b)=>b.f-a.f||a.i-b.i);
 for(let i=0;i<residual;i++)tenths[order[i%order.length].i]++;
 return {total:expectedTotal,segments:counts.map((n,i)=>({
  label:LABELS[i],count:n,percentTenths:tenths[i],percentage:(tenths[i]/10).toFixed(1).replace(".",",")+" %"
 }))};
}
function node(doc,name,attrs,text){
 const e=doc.createElementNS(SVG_NS,name);
 for(const [k,v] of Object.entries(attrs||{}))e.setAttribute(k,String(v));
 if(text!==undefined)e.textContent=String(text);
 return e;
}
function render(host,lanes,expectedTotal,matchCount,documentRef){
 const doc=documentRef||global.document;
 if(!host||!doc)return false;
 host.replaceChildren();
 const data=summarize(lanes,expectedTotal);
 if(!data){
  const empty=doc.createElement("div");empty.className="three-lane-empty";
  const heading=doc.createElement("strong");heading.textContent="No disponible";
  const caption=doc.createElement("span");caption.textContent="El total de progresiones y los cinco carriles originales no coinciden, o faltan datos verificables.";
  empty.append(heading,caption);host.append(empty);
  return false;
 }
 const svg=node(doc,"svg",{viewBox:"0 0 840 475",role:"img",
   "aria-label":"Campograma de tres carriles. Sentido de ataque hacia la derecha. "+
   data.segments.map(x=>x.label+" "+x.percentage).join("; ")});
 svg.append(node(doc,"title",{},"Distribución de progresiones ofensivas · ISL 2021/22"));
 svg.append(node(doc,"desc",{},"El carril izquierdo agrupa lateral e interior superiores del esquema con ataque a la derecha; el central corresponde al carril central y el derecho agrupa interior y lateral inferiores. Es una convención de orientación visual del proveedor. Datos históricos StatsBomb."));
 const defs=node(doc,"defs");const marker=node(doc,"marker",{id:"fa360-lane-head",viewBox:"0 0 12 12",refX:11,refY:6,markerWidth:6,markerHeight:6,orient:"auto"});
 marker.append(node(doc,"path",{d:"M1 1L11 6L1 11Z",fill:"#ffd46c"}));defs.append(marker);svg.append(defs);
 const x=38,y=26,w=764,h=414,lh=h/3,max=Math.max(...data.segments.map(v=>v.count),1);
 svg.append(node(doc,"rect",{x:18,y:10,width:804,height:448,rx:14,fill:"#0b3440"}));
 data.segments.forEach((lane,i)=>{
  const top=y+i*lh;
  const intensity=.12+.48*(lane.count/max);
  const background=node(doc,"rect",{x,y:top,width:w,height:lh,fill:i===1?"#38a39c":"#2d95a6",opacity:intensity.toFixed(3)});
  background.append(node(doc,"title",{},lane.label+": "+lane.percentage+" ("+lane.count+" progresiones registradas)."));
  svg.append(background);
 });
 const lines=node(doc,"g",{"stroke":"#d4e9e5","stroke-width":1.8,"stroke-opacity":.77,fill:"none"});
 [
  node(doc,"rect",{x,y,width:w,height:h}),
  node(doc,"line",{x1:x+w/2,y1:y,x2:x+w/2,y2:y+h}),
  node(doc,"circle",{cx:x+w/2,cy:y+h/2,r:64}),
  node(doc,"rect",{x,y:y+118,width:113,height:178}),
  node(doc,"rect",{x:x+w-113,y:y+118,width:113,height:178}),
  node(doc,"rect",{x,y:y+165,width:42,height:84}),
  node(doc,"rect",{x:x+w-42,y:y+165,width:42,height:84})
 ].forEach(e=>lines.append(e));svg.append(lines);
 [1,2].forEach(i=>svg.append(node(doc,"line",{x1:x,y1:y+i*lh,x2:x+w,y2:y+i*lh,
  stroke:"#e0f6ef","stroke-width":2,"stroke-dasharray":"7 7","stroke-opacity":.8})));
 data.segments.forEach((lane,i)=>{
  const top=y+i*lh;
  const label=node(doc,"text",{x:71,y:top+42,fill:"#f4fffe","font-size":23,
    "font-weight":750,"paint-order":"stroke",stroke:"#0b3440","stroke-width":4,
    "stroke-linejoin":"round"},lane.label.toUpperCase());
  const pct=node(doc,"text",{x:755,y:top+44,"text-anchor":"end",fill:"#ffda74",
    "font-size":40,"font-weight":900,"paint-order":"stroke",stroke:"#0b3440",
    "stroke-width":5,"stroke-linejoin":"round"},lane.percentage);
  svg.append(label,pct);
  const posY=top+95;
  svg.append(node(doc,"line",{x1:269,y1:posY,x2:595,y2:posY,stroke:"#08313a",
    "stroke-width":12,"stroke-linecap":"round","stroke-opacity":.58}));
  svg.append(node(doc,"line",{x1:269,y1:posY,x2:595,y2:posY,stroke:"#ffd46c",
    "stroke-width":5,"stroke-linecap":"round","marker-end":"url(#fa360-lane-head)"}));
 });
 svg.append(node(doc,"text",{x:420,y:467,"text-anchor":"middle",fill:"#cfe9e8",
   "font-size":17,"font-weight":750},"SENTIDO DEL ATAQUE →"));
 host.append(svg);
 const note=doc.createElement("div");note.className="three-lane-key";
 for(const lane of data.segments){
  const item=doc.createElement("span");item.className="three-lane-key-item";
  const name=doc.createElement("small");name.textContent=lane.label;
  const percent=doc.createElement("strong");percent.textContent=lane.percentage;
  item.append(name,percent);note.append(item);
 }
 host.append(note);
 const sub=doc.createElement("p");sub.className="three-lane-source";
 sub.textContent="StatsBomb Open Data · ISL 2021/22 · "+
  (Number.isSafeInteger(matchCount)?matchCount+" partidos con eventos · ":"")+
  "100 % de las progresiones observadas. No representa posesión, ataques totales ni datos actuales.";
 host.append(sub);
 return true;
}
global.FA360ThreeLanePitch=Object.freeze({summarize,render});
})(typeof window!=="undefined"?window:globalThis);
