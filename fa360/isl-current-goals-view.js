import {validateOfficialGoals,clubGoalSummary,reconcileGoalArchive,referenceMatches,nextFixtureForClub} from "./isl-current-goals-engine.js?v=20261210-fixture";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/live/leagues/IND_1_super-league.json";
const el=(tag,cls,text)=>{const x=document.createElement(tag);if(cls)x.className=cls;if(text!==undefined)x.textContent=String(text);return x};
const link=(url,label)=>{const a=el("a","source-link",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a};
const num=g=>g.minute+(g.added?"+"+g.added:"")+"′";
async function get(url){const r=await fetch(url,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
function stats(values){const root=el("div","stats");for(const [label,value] of values){const b=el("div","stat");b.append(el("small","",label),el("strong","",value));root.append(b)}return root}
function table(headers,rows){const wrap=el("div","table-scroll"),t=el("table"),h=el("thead"),tr=el("tr");headers.forEach(x=>tr.append(el("th","",x)));h.append(tr);t.append(h);const b=el("tbody");for(const values of rows){const r=el("tr");for(const value of values){const cell=el("td");if(value instanceof Node)cell.append(value);else cell.textContent=String(value??"N/D");r.append(cell)}b.append(r)}t.append(b);wrap.append(t);return wrap}
function bars(summary){
 const root=el("div","cg-bars"),legend=el("p","compact-note","Azul: goles a favor · naranja: goles en contra · escala común en toda la gráfica");
 root.append(legend);const max=Math.max(1,...summary.bins.flatMap(x=>[x.for,x.against]));
 for(const b of summary.bins){const row=el("div","cg-bin");row.append(el("strong","",b.label));const pair=el("div","cg-pair");
  for(const [type,n] of [["for",b.for],["against",b.against]]){const line=el("div","cg-line"),track=el("div","cg-track"),bar=el("div","cg-bar "+type);bar.style.width=100*n/max+"%";track.append(bar);line.append(track,el("span","",n));pair.append(line)}
  row.append(pair);root.append(row)
 }return root
}
async function boot(){
 const host=document.getElementById("currentGoalEvidence");if(!host)return;
 try{
  const snapshot=validateOfficialGoals(await get("./data/verified/isl-goal-events-2026-12-06.json")),clubs=[...new Set(snapshot.matches.flatMap(m=>[m.home,m.away]))].sort((a,b)=>a.localeCompare(b,"es"));
  host.replaceChildren();
  const next=el("div","cg-next");host.append(next);
  const scope=el("p","audit","ISL 2026/27 · corte "+snapshot.checkedOn+" · "+snapshot.matches.length+" fichas oficiales con cronología de goles conciliada. No equivalen al total de partidos de la liga.");host.append(scope);
  const mainSelect=document.getElementById("currentClub");
  const scopeLabel=el("p","compact-note","Goles oficiales del equipo seleccionado en ISL Piloto. La muestra puede ser parcial; se mantiene separada de los datos espaciales.");
  host.append(scopeLabel);
  const details=el("div","cg-club-evidence");host.append(details);
  function render(){
   const selected=mainSelect?.value||"";
   next.replaceChildren();
   const fixture=nextFixtureForClub(snapshot,selected,new Date().toISOString().slice(0,10));
   if(fixture){
    next.append(el("small","","PRÓXIMO PARTIDO DOCUMENTADO · "+selected),el("h3","",fixture.home+" — "+fixture.away),el("p","",fixture.date.split("-").reverse().join("/")+" · "+fixture.venue),link(fixture.source,"Consultar calendario oficial"));
    next.dataset.available="true";
   }else{
    next.dataset.available="false";
    next.append(el("small","","PRÓXIMO PARTIDO · "+(selected||"SIN EQUIPO")),el("p","",selected?"N/D · La instantánea del "+snapshot.checkedOn+" no acredita el próximo encuentro pendiente de disputar de "+selected+". No se presupone que un partido siga pendiente si solo tenemos su fecha.":"Selecciona un equipo ISL para consultar su próximo partido acreditado."),link(snapshot.next.source,"Consultar calendario oficial actualizado"));
   }
   const s=selected?clubGoalSummary(snapshot,selected):null;
   details.replaceChildren();
   if(!s){
    details.append(el("p","audit",selected?"Cronología de goles oficiales N/D para "+selected+" en esta muestra. No se asignan goles de Odisha ni de otro club.":"Selecciona un equipo en el selector principal ISL para consultar los goles oficiales documentados."));
    return;
   }
   const reference=(snapshot.references||[snapshot.reference]).find(r=>r?.club===s.team&&r.checkedOn===snapshot.checkedOn);
   const full=referenceMatches(s,reference);
   details.append(el("h3","",s.team+" · "+(full?"balance conciliado con clasificación":"muestra de partidos documentados")),stats([["Partidos",s.matches.length],["Puntos en muestra",s.points],["Goles a favor",s.gf],["Goles en contra",s.ga]]));
   details.append(el("p","compact-note",s.wins+" V · "+s.draws+" E · "+s.losses+" D · "+(full?"Coinciden PJ, V/E/D, GF/GC y puntos de la clasificación consultada el 06/12.":"No acredita cobertura de temporada completa.")));
   if(full)details.append(link(reference.source,"Ver clasificación oficial"));
   details.append(el("h3","","Goles por franjas de 15 minutos"),bars(s),el("p","compact-note","El descuento de la primera parte se incluye en 31–45+ y el de la segunda en 76–90+. Los goles en propia puerta cuentan para el equipo beneficiario, no para sus goleadores."));
   details.append(el("p","audit","Primer gol marcado: "+s.firstScored+" · Primer gol encajado: "+s.firstConceded+" · 0–0: "+s.noGoals+" · "+(s.ga?"Encajados al inicio o al final: "+(s.bins[0].against+s.bins[5].against)+"/"+s.ga+".":"Sin goles recibidos en la muestra.")+" Descripción estadística, no explicación táctica."));
   details.append(el("h3","","Goleadores del equipo en la muestra"),table(["Nombre registrado","Goles"],[...s.scorers.map(p=>[p.name,p.goals]),...(s.ownGoals?[["En propia puerta del rival",s.ownGoals]]:[])]));
   details.append(el("h3","","Partidos y cronología oficial"),table(["Fecha","Partido","Resultado","Goles (L = local, V = visitante)","Fuente"],s.matches.slice().reverse().map(m=>[m.date,m.home+" – "+m.away,m.homeGoals+"–"+m.awayGoals,m.goals.length?m.goals.map(g=>num(g)+" "+(g.side==="home"?"L":"V")+" · "+g.scorer+(g.ownGoal?" (p. p.)":"")).join("\n"):"Sin goles (0–0)",link(m.source,"Matchcentre")])));
  }
  mainSelect?.addEventListener("change",render);render();
  host.append(el("h3","","Actualización del 5 y 6 de diciembre"),table(["Fecha","Partido","Resultado","Fuente"],snapshot.matches.filter(m=>m.date>="2026-12-05").map(m=>[m.date,m.home+" – "+m.away,m.homeGoals+"–"+m.awayGoals,link(m.source,"Matchcentre")])));
  const coverage=el("p","audit","Contrastando el archivo semanal con los resultados oficiales…");host.append(coverage);
  try{const c=reconcileGoalArchive(await get(ROOT),snapshot);coverage.textContent=c.conflicts.length?"Discrepancias de marcador entre fuentes: "+c.conflicts.length+". No se presenta una suma consolidada.":c.archived+" marcadores del archivo hasta "+c.cut+" + "+c.added.length+" marcadores oficiales nuevos = "+c.total+" marcadores documentados (muestra parcial). "+c.matched.length+" fichas oficiales coinciden con el archivo. No modifica la rama semanal ni certifica una clasificación completa.";coverage.dataset.warning=String(c.conflicts.length>0)}catch(e){coverage.textContent="Archivo semanal no conciliado: "+String(e.message||e)+". Se mantienen las fichas oficiales verificadas.";coverage.dataset.warning="true"}
  const limits=el("details");limits.append(el("summary","","Procedencia y límites"),...snapshot.notes.map(n=>el("p","compact-note",n)),el("p","compact-note","No contiene tiros totales, pases, xG, coordenadas ni vídeo sincronizado. No se añaden métricas de los encuentros no cubiertos ni se mezclan identidades con PitchAPI."));host.append(limits);
 }catch(e){host.replaceChildren(el("p","audit","Evidencia actual no disponible: "+String(e.message||e)))}
}
boot();
