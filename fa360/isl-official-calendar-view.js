import {reconcileOfficialCalendar} from "./isl-official-calendar-engine.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
function table(headers,rows){
 const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");
 for(const values of rows){const r=make("tr");values.forEach(x=>r.append(make("td",x)));b.append(r)}t.append(b);wrap.append(t);return wrap;
}
export function drawOfficialCalendar(host,matches,season){
 const r=reconcileOfficialCalendar(matches,season);host.replaceChildren();
 if(!r){host.append(make("p","Calendario oficial de esta temporada: N/D · no se ha contrastado un denominador completo."));return null}
 host.append(make("h3","Contraste con calendario oficial · ISL 2025/26"));
 const cards=make("div");cards.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0";
 for(const [label,value] of [["Cruces oficiales",r.reference.expected],["Registros finalizados almacenados",r.stored],["Cruces distintos localizados",r.located],["Cruces no localizados",r.missing.length],["Cruces repetidos",r.duplicates.length],["Incidencias de identidad",r.issues.length]]){
  const c=make("div");c.style.cssText="padding:12px;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px";const n=make("strong",value);n.style.cssText="display:block;font-size:23px";c.append(n,make("span",label));cards.append(c)
 }
 host.append(cards,make("p",r.complete?"Los 91 cruces están representados sin incidencias de identidad detectadas. No se han conciliado fechas, marcadores ni contenido de bloques.":r.clean?"Muestra incompleta por cruces de clubes. Los cruces no localizados son candidatos a revisión, no una confirmación de IDs ausentes.":"Conciliación provisional: existen registros incompatibles, repetidos o identidades ambiguas. No declarar partidos ausentes de forma definitiva."));
 const detail=make("details");detail.append(make("summary","Detalle de clubes, cruces no localizados e incidencias"),table(["Club","Cruces localizados","Esperados"],r.clubs.map(c=>[c.club,c.located,c.expected])));
 if(r.missing.length)detail.append(make("h4","Cruces no localizados · verificar en fuente original"),table(["Club A","Club B"],r.missing.map(x=>[x.clubA,x.clubB])));
 if(r.duplicates.length)detail.append(make("h4","Cruces repetidos"),table(["Club A","Club B","IDs"],r.duplicates.map(x=>[x.home,x.away,x.ids.join(", ")])));
 if(r.issues.length)detail.append(make("h4","Registros no conciliados"),table(["ID","Incidencia"],r.issues.map(x=>[x.id,x.reason])));
 host.append(detail);
 const sources=make("p","Referencia: 14 clubes, una vuelta, 13 partidos por club. Cruces sin orientación local/visitante; coincidencia de nombres mediante equivalencias explícitas, no una vinculación de IDs oficiales. ");
 for(const src of r.reference.sources){const a=make("a",src.label);a.href=src.url;a.target="_blank";a.rel="noopener noreferrer";sources.append(a,document.createTextNode(" · "))}
 sources.className="small";host.append(sources);
 return r;
}
