/* FA360 · Exportación local de campogramas a PNG. No envía datos a terceros. */
(function(global){
"use strict";
const LABELS=Object.freeze({
 pitch:"mapa-calor",
 passNetworkPitch:"red-pases",
 shotsForPitch:"remates-favor",
 shotsAgainstPitch:"remates-contra",
 lanes:"progresion-tres-carriles"
});
function safeName(v){return String(v||"sin-equipo").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"").slice(0,55)||"sin-equipo"}
function snapshotInfo(doc,id){
 if(!Object.prototype.hasOwnProperty.call(LABELS,id))return null;
 const host=doc.getElementById(id),svg=host?.querySelector("svg");
 if(!svg)return null;
 const club=doc.getElementById("historic")?.value;
 if(!club)return null;
 const match=doc.getElementById("histMatch")?.value;
 const status=doc.getElementById("spatialDataStatus");
 if((id==="shotsForPitch"||id==="shotsAgainstPitch"||id==="passNetworkPitch"&&doc.getElementById("networkScope")?.value==="match") && status?.dataset?.warning==="true")return null;
 const temporal=id==="pitch"||id==="lanes"||id==="passNetworkPitch"&&doc.getElementById("networkScope")?.value!=="match"?"temporada 2021/22":("partido "+(match||"sin-id")+" · "+(doc.getElementById("matchPeriod")?.selectedOptions?.[0]?.textContent||"partido completo"));
 const file=["fa360",LABELS[id],safeName(club),safeName(temporal)].join("-")+".png";
 return {svg,club,temporal,file};
}
function sourceLine(info){return "StatsBomb Open Data / Hudl · ISL 2021/22 · "+info.club+" · "+info.temporal+" · FA360";}
/* El SVG original se captura tal cual. No recrea, interpola ni modifica coordenadas. */
function serializableSvg(original){
 const copy=original.cloneNode(true);
 copy.setAttribute("xmlns","http://www.w3.org/2000/svg");
 copy.setAttribute("xmlns:xlink","http://www.w3.org/1999/xlink");
 return new XMLSerializer().serializeToString(copy);
}
async function exportPitch(doc,id){
 const info=snapshotInfo(doc,id);
 if(!info)throw Error("Este gráfico no está disponible o no tiene eventos verificados para exportar.");
 if(!global.document?.createElement||!global.URL?.createObjectURL)throw Error("Este navegador no permite exportación PNG.");
 const svg=info.svg;
 const rect=svg.viewBox?.baseVal;
 const w=rect?.width||760,h=rect?.height||476;
 if(!(w>0&&h>0&&w<5000&&h<5000))throw Error("El gráfico no tiene dimensiones SVG válidas.");
 const canvas=doc.createElement("canvas"),scale=2,footer=56;
 canvas.width=Math.round(w*scale);canvas.height=Math.round((h+footer)*scale);
 const context=canvas.getContext("2d");
 if(!context)throw Error("No disponible la exportación mediante Canvas.");
 const blob=new Blob([serializableSvg(svg)],{type:"image/svg+xml;charset=utf-8"});
 const url=global.URL.createObjectURL(blob);
 try{
  const image=await new Promise((resolve,reject)=>{
   const x=new Image();x.onload=()=>resolve(x);x.onerror=()=>reject(Error("No se pudo convertir el SVG original."));x.src=url;
  });
  context.fillStyle="#0b3440";context.fillRect(0,0,canvas.width,canvas.height);
  context.drawImage(image,0,0,w*scale,h*scale);
  context.fillStyle="#173a49";context.fillRect(0,h*scale,w*scale,footer*scale);
  context.fillStyle="#ffffff";context.font="bold 18px system-ui,Arial,sans-serif";
  context.fillText("FOOTBALL ANALYSIS 360° · "+LABELS[id].replaceAll("-"," ").toUpperCase(),20*scale,(h+21)*scale);
  context.fillStyle="#cdded9";context.font="12px system-ui,Arial,sans-serif";
  const line=sourceLine(info);
  context.fillText(line.slice(0,115),20*scale,(h+44)*scale,Math.max(1,w-30)*scale);
  const png=await new Promise((resolve,reject)=>canvas.toBlob?canvas.toBlob(x=>x?resolve(x):reject(Error("No se pudo codificar el PNG.")),"image/png"):reject(Error("El navegador no admite PNG desde Canvas.")));
  const pngUrl=global.URL.createObjectURL(png),link=doc.createElement("a");
  try{
   link.href=pngUrl;link.download=info.file;link.rel="noopener";link.style.display="none";
   doc.body.append(link);link.click();link.remove();
  }finally{global.setTimeout(()=>global.URL.revokeObjectURL(pngUrl),1500)}
  return info.file;
 }finally{global.URL.revokeObjectURL(url)}
}
function init(){
 global.document.querySelectorAll("[data-export-target]").forEach(button=>{
  button.addEventListener("click",async()=>{
   if(button.disabled)return;
   button.disabled=true;const original=button.textContent;
   button.textContent="Preparando PNG…";
   try{await exportPitch(global.document,button.dataset.exportTarget)}
   catch(error){global.alert?.("No se puede exportar el gráfico: "+error.message)}
   finally{button.textContent=original;button.disabled=false}
  });
 });
}
global.FA360PitchExport=Object.freeze({snapshotInfo,sourceLine,exportPitch});
if(global.document?.readyState==="loading")global.document.addEventListener("DOMContentLoaded",init);else if(global.document)init();
})(typeof window!=="undefined"?window:globalThis);
