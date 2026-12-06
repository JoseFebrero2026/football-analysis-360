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
// Flechas esquemáticas, no trayectorias medidas. X crece hacia la portería rival.
// Las dos exteriores avanzan y se orientan SUAVEMENTE hacia el carril central.
// Geometría fija: no se calcula ni modifica a partir de porcentajes de progresión.
// Una sola silueta para AMBAS bandas; nunca se trazan por separado.
// El campo va de y=26 a y=440 (eje horizontal y=233). La flecha superior
// queda centrada en el carril izquierdo. La inferior es su REFLEJO EXACTO.
// Las curvas son sólo indicaciones visuales, no trayectorias medidas.
const OUTER_ARROW="M337 79 C393 78 435 94 481 108 L481 95 L548 130 L481 158 L481 140 C437 127 392 102 337 105 Z";
const ADVANCE_ARROWS=[
 {lane:"Carril izquierdo",d:OUTER_ARROW},
 {lane:"Carril central",d:"M337 221 H475 V201 L548 233 L475 265 V245 H337 Z"},
 {lane:"Carril derecho",d:OUTER_ARROW,transform:"translate(0 466) scale(1 -1)"}
];
// Invariante geométrica: para cualquier punto (x,y) de una flecha exterior,
// su equivalente en el otro carril está en (x,466-y), sin diferencias de
// tamaño, longitud, inclinación, distancia a la separación ni grosor.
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
function render(host,lanes,expectedTotal,matchCount,documentRef,clubName){
 const doc=documentRef||global.document;
 if(!host||!doc)return false;
 host.replaceChildren();
 const club=typeof clubName==="string"&&clubName.trim()?clubName.trim():"Club histórico no identificado";
 const data=summarize(lanes,expectedTotal);
 if(!data){
  const empty=doc.createElement("div");empty.className="three-lane-empty";
  const heading=doc.createElement("strong");heading.textContent="No disponible";
  const caption=doc.createElement("span");caption.textContent="El total de progresiones y los cinco carriles originales no coinciden, o faltan datos verificables.";
  empty.append(heading,caption);host.append(empty);
  return false;
 }
 const svg=node(doc,"svg",{viewBox:"0 0 840 475",role:"img",
   "aria-label":"Campograma histórico ISL 2021/22 de "+club+". "+expectedTotal+" progresiones definidas por FA360. Sentido de ataque hacia la derecha. "+
   data.segments.map(x=>x.label+" "+x.percentage).join("; ")});
 svg.append(node(doc,"title",{},"Distribución de acciones progresivas · "+club+" · ISL 2021/22"));
 svg.append(node(doc,"desc",{},"El carril izquierdo agrupa lateral e interior superiores del esquema con ataque a la derecha; el central corresponde al carril central y el derecho agrupa interior y lateral inferiores. Es una convención de orientación visual del proveedor. Datos históricos StatsBomb."));
 // No hay marcadores de línea: las flechas se pintan como figuras rellenas.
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
  const arrow=ADVANCE_ARROWS[i];
  const shape=node(doc,"path",{
    d:arrow.d,fill:"#ffd46c",stroke:"#103a41","stroke-width":3,
    "stroke-linejoin":"round","data-arrow-lane":String(i),
    ...(arrow.transform?{transform:arrow.transform}:{})
  });
  shape.append(node(doc,"title",{},arrow.lane+" · flecha orientativa de avance hacia el centro cuando corresponde; NO es la trayectoria de una acción"));
  svg.append(shape);
 });
 svg.append(node(doc,"text",{x:420,y:467,"text-anchor":"middle",fill:"#cfe9e8",
   "font-size":17,"font-weight":750},"SENTIDO DEL ATAQUE →"));
 host.append(svg);
 const note=doc.createElement("div");note.className="three-lane-key";
 for(const lane of data.segments){
  const item=doc.createElement("span");item.className="three-lane-key-item";
  const name=doc.createElement("small");name.textContent=lane.label;
  const percent=doc.createElement("strong");percent.textContent=lane.percentage;
  const count=doc.createElement("small");count.textContent=lane.count.toLocaleString("es-ES")+" acciones verificadas";
 item.append(name,percent,count);note.append(item);
 }
 host.append(note);
 const sub=doc.createElement("p");sub.className="three-lane-source";
 sub.textContent=club+" · StatsBomb Open Data · ISL 2021/22 · "+
  (Number.isSafeInteger(matchCount)?matchCount+" partidos con eventos · ":"")+
  data.total.toLocaleString("es-ES")+" acciones que cumplen el criterio FA360. "+
  "Definición operativa: pase COMPLETADO que avanza al menos 10 unidades X o conducción que avanza al menos 5 unidades X, "+
  "ambos desde X ≥ 40; ubicación del carril = promedio de Y inicial/final sobre el campo StatsBomb de 120×80 unidades. "+
  "Agrupación: Y 0–32, 32–48 y 48–80. No equivale al número total de ataques ni a posesión; flechas esquemáticas, "+
  "NO son trayectorias medidas. No describe la temporada actual.";
 host.append(sub);
 const link=doc.createElement("a");link.href="https://github.com/hudl/open-data/tree/master/data/events";
 link.target="_blank";link.rel="noopener noreferrer";link.textContent="Consultar eventos originales de StatsBomb";
 link.className="three-lane-source-link";host.append(link);
 return true;
}
global.FA360ThreeLanePitch=Object.freeze({summarize,render});
})(typeof window!=="undefined"?window:globalThis);
