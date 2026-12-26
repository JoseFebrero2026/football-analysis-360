import flags from "./isl-shot-flags.js?v=20261217-1";

export const shotCode=s=>s.flag??flags[s.matchId]?.[s.sourceEventId||s.id];
export function shotSet(rows,target){
 const known=rows.every(s=>shotCode(s));
 const on=known?rows.filter(s=>["G","S","L"].includes(shotCode(s))):null;
 return {rows:target?on:rows,total:rows.length,on:on?.length??null};
}
export function shotControl(target,change){
 const select=document.createElement("select");
 select.setAttribute("aria-label","Remates a favor y en contra");
 select.style.cssText="max-width:100%;padding:6px 10px;border:1px solid #76969e;border-radius:7px;background:white;color:#124b59;font:inherit;font-weight:700";
 select.add(new Option("Todos los remates","all"));
 select.add(new Option("Remates a portería","target"));
 select.value=target?"target":"all";
 select.addEventListener("change",()=>change(select.value==="target"));
 select.title="A portería incluye goles, paradas y despejes sobre la línea. Excluye autogoles, bloqueos ordinarios y palos sin gol.";
 return select;
}
export function shotCaption(set){
 return set.total+" remates · "+(set.on===null?"N/D":set.on)+" a portería";
}
