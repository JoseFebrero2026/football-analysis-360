/* FA360 — dated ISL source selection. A backup is never described as live. */
(function(root){
"use strict";
const OFFICIAL="./data/verified/isl-results-cut-2026-12-05.json";
const SNAPSHOT="./data/snapshots/isl-archive-2026-12-05.json";
async function load(read,remoteUrl,reconcile=root.FA360ISLResults?.reconcile){
 if(typeof read!=="function"||typeof reconcile!=="function")throw Error("Motor de conciliación no disponible");
 const official=await read(OFFICIAL);
 let warning;
 try{
  const doc=await read(remoteUrl),audit=reconcile(doc,official);
  if(audit.ok)return {doc,official,audit,mode:"remote",warning:null};
  warning="Fuente remota no conciliada: "+audit.reason;
 }catch(e){warning="Fuente remota inaccesible: "+(e?.message||"error");}
 const doc=await read(SNAPSHOT),audit=reconcile(doc,official);
 if(!audit.ok)throw Error(warning+"; respaldo rechazado: "+audit.reason);
 return {doc,official,audit,mode:"snapshot",warning};
}
const api=Object.freeze({load,OFFICIAL,SNAPSHOT});
if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360ISLCut=api;
})(typeof globalThis!=="undefined"?globalThis:this);
