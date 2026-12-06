/* GioScore documented widget URLs only. No extraction from provider frames. */
(function(root){
"use strict";
const CLUB="ODISHA FC",LEAGUE="IND_1_super-league";
const ITEMS={
 team:[{id:"2358",label:"Odisha FC",note:"Ficha del proveedor; comprobar temporada y fecha de actualización."}],
 match:[
  {id:"19888226",label:"14 oct · Punjab 2–1 Odisha",note:"Identificado como finalizado en la ficha del proveedor."},
  {id:"19888212",label:"24 oct · Odisha 0–0 NorthEast",note:"Identificado como finalizado en la ficha del proveedor."},
  {id:"19665486",label:"4 dic · Odisha 1–2 Bengaluru",note:"Advertencia: la ficha consultada el 6 dic estaba congelada en el minuto 40. No utilizar como estadística final hasta que el proveedor la actualice."}],
 player:[
  {id:"226454",label:"Everton Nascimento",note:"La ficha consultada aún incluía cuatro partidos; comprobar corte antes de interpretar."},
  {id:"8416565",label:"Suhair VP",note:"Ficha del proveedor; separar ISL de otras competiciones."}]
};
function url(type,id){
 if(!Object.hasOwn(ITEMS,type)||!ITEMS[type].some(x=>x.id===String(id)))return null;
 return "https://gioscore.com/embed/"+type+"/"+id+"?theme=light&lang=es&accent=6b3fa0"+(type==="match"?"&view=stats":"");
}
const isOdisha=(league,team)=>league===LEAGUE&&String(team||"").trim().toUpperCase()===CLUB;
const $=id=>root.document?.getElementById(id);
let selected=false;
function setItems(){
 const type=$("odishaProviderView").value,select=$("odishaProviderItem");
 select.replaceChildren();
 for(const x of ITEMS[type]||[]){const o=root.document.createElement("option");o.value=x.id;o.textContent=x.label;select.append(o)}
 $("odishaProviderFrameHost").replaceChildren();
 updateScope();
}
function updateScope(){
 const item=ITEMS[$("odishaProviderView").value]?.find(x=>x.id===$("odishaProviderItem").value);
 $("odishaProviderScope").textContent=item?.note||"Registro no disponible.";
}
function load(){
 if(!selected)return;
 const type=$("odishaProviderView").value,id=$("odishaProviderItem").value,src=url(type,id);
 if(!src)return;
 const frame=root.document.createElement("iframe");
 frame.src=src;frame.title="GioScore · "+ITEMS[type].find(x=>x.id===id).label;
 frame.loading="lazy";frame.referrerPolicy="strict-origin-when-cross-origin";
 frame.setAttribute("sandbox","allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox");
 $("odishaProviderFrameHost").replaceChildren(frame);updateScope();
}
function select(league,team){
 const panel=$("odishaProviderPanel");if(!panel)return;
 const on=isOdisha(league,team);panel.hidden=!on;
 if(!on){selected=false;$("odishaProviderFrameHost").replaceChildren();return;}
 if(selected)return;
 selected=true;setItems();
 const crest=root.FA360ISLOfficialCrests?.get(league,team)?.crest,img=$("odishaProviderCrest");
 if(crest){img.onload=()=>{img.hidden=false};img.onerror=()=>{img.hidden=true};img.src=crest}
 load();
}
function init(){
 if(!$("odishaProviderPanel"))return;
 $("odishaProviderView").addEventListener("change",setItems);
 $("odishaProviderItem").addEventListener("change",()=>{$("odishaProviderFrameHost").replaceChildren();updateScope()});
 $("odishaProviderLoad").addEventListener("click",load);
 select($("competition")?.value,$("team")?.value);
}
const api=Object.freeze({url,isOdisha,select});
if(typeof module!=="undefined"&&module.exports)module.exports=api;
else{root.FA360OdishaProvider=api;if(root.document?.readyState==="loading")root.document.addEventListener("DOMContentLoaded",init,{once:true});else init()}
})(typeof globalThis!=="undefined"?globalThis:this);
