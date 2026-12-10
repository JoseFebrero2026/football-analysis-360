/* CSU11 · Portada: enrutamiento de informes por club, sin clubes fijos. */
(function(w){
"use strict";
const d=w.document;
const catalogue="./data/verified/isl-club-totals-2026-12-07.json";
const by=id=>d.getElementById(id);
let catalogueReady=false;
function initialize(items){
 const names=items.filter(c=>c&&typeof c.name==="string"&&c.name.trim()&&c.isl_club_id)
  .map(c=>c.name).sort((a,b)=>a.localeCompare(b,"es"));
 if(new Set(names).size!==13)throw Error("Catálogo de clubes ISL incompleto o duplicado");
 for(const id of ["homeRivalClub","homePrivateClub"]){
  const sel=by(id);if(!sel)continue;
  sel.replaceChildren(new Option("Seleccionar equipo (13 clubes)",""));
  for(const name of names)sel.add(new Option(name,name));
  sel.disabled=false;
 }
 catalogueReady=true;
}
function refresh(){
 if(!catalogueReady)return;
 const club=by("homeRivalClub")?.value||"";
 const a=by("homeRivalOpen");if(a){
  a.href=club?"./demo-csu5.html?team="+encodeURIComponent(club)+"#rival":"./demo-csu5.html#rival";
  a.textContent=club?"Abrir informe y campogramas disponibles de "+club+" ›":"Selecciona un equipo para abrir el informe ›";
  a.setAttribute("aria-disabled",club?"false":"true");
  a.tabIndex=club?0:-1;
 }
 const privateClub=by("homePrivateClub")?.value||"";
 const season=by("homePrivateSeason")?.value||"2026/2027";
 const p=by("homePrivateOpen");if(p){
  p.href=privateClub?"./index.html?team="+encodeURIComponent(privateClub)+"&season="+encodeURIComponent(season)+"#5/5":"./index.html#5/5";
  p.textContent=privateClub?"Acceder al comparador privado · "+privateClub+" ›":"Selecciona un club para acceder al espacio privado ›";
  p.setAttribute("aria-disabled",privateClub?"false":"true");
  p.tabIndex=privateClub?0:-1;
 }
}
async function load(){
 for(const id of ["homeRivalClub","homePrivateClub","homePrivateSeason"])by(id)?.addEventListener("change",refresh);
 try{
  const res=await w.fetch(catalogue,{cache:"no-store"});
  if(!res.ok)throw Error("HTTP "+res.status);
  const c=await res.json();
  if(c.competition!=="IND_1_super-league"||c.season!=="2026/27"||!Array.isArray(c.clubs))
   throw Error("Fuente incompatible");
  initialize(c.clubs);
 }catch(e){
  catalogueReady=false;
  for(const id of ["homeRivalClub","homePrivateClub"]){
   const el=by(id);if(!el)continue;el.replaceChildren(new Option("Catálogo ISL no disponible",""));el.disabled=true;
  }
  for(const id of ["homeRivalOpen","homePrivateOpen"]){
   const a=by(id);if(a){a.textContent="Catálogo no disponible · usar selector en el módulo ›";a.href=id==="homeRivalOpen"?"./demo-csu5.html#rival":"./index.html#5/5";a.removeAttribute("aria-disabled");a.tabIndex=0}
  }
  return;
 }
 refresh();
}
w.FA360HomeRoutes=Object.freeze({initialize,refresh});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",load);else load();
})(window);
