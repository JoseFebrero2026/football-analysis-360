import {validateOfficialGoals,clubGoalSummary,reconcileGoalArchive,referenceMatches} from "./isl-current-goals-engine.js";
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
  // No hay proximo rival universal: el calendario pertenece a cada club, no a FA360.
  const context=el("div","cg-next");
  context.append(el("small","","COMPETICION · INDIAN SUPER LEAGUE 2026/27"),
   el("h3","","Partidos y cronologia oficial por equipo"),
   el("p","","Elige un club para consultar la muestra documental. No se asigna un rival fijo al conjunto de la liga."));
  host.append(context);
  const scope=el("p","audit","ISL 2026/27 · corte "+snapshot.checkedOn+" · "+snapshot.matches.length+" fichas oficiales con cronología de goles conciliada. No equivalen al total de partidos de la liga.");host.append(scope);
  const select=el("select");select.id="currentGoalClub";select.append(new Option("Seleccionar un club de la ISL…",""));for(const c of clubs)select.append(new Option(c,c));select.value="";const label=el("label","","EQUIPO · MUESTRA DE GOLES OFICIALES");label.htmlFor=select.id;host.append(label,select);
  const details=el("div");host.append(details);
  function render(){
   const s=clubGoalSummary(snapshot,select.value);details.replaceChildren();
   const structure=document.getElementById("estructura-odisha");
   if(structure)structure.hidden=select.value!=="Odisha FC";
   if(!s){details.append(el("p","compact-note","Selecciona un equipo para consultar goles y partidos documentados."));return}
   const identity=window.FA360ClubTheme?.identify?.("IND_1_super-league",select.value);
   const goalsRoot=document.getElementById("currentGoalEvidence");
   goalsRoot?.style.setProperty("--goal-primary",identity?.navy||"#144654");
   goalsRoot?.style.setProperty("--goal-accent",identity?.accent||"#458a93");
   goalsRoot?.style.setProperty("--goal-highlight",identity?.highlight||identity?.accent||"#458a93");
   const full=referenceMatches(s,snapshot.reference);
   details.append(el("h3","",s.team+" · "+(full?"balance conciliado con clasificación":"muestra de partidos documentados")),stats([["Partidos",s.matches.length],["Puntos en muestra",s.points],["Goles a favor",s.gf],["Goles en contra",s.ga]]));
   details.append(el("p","compact-note",s.wins+" V · "+s.draws+" E · "+s.losses+" D · "+(full?"Coinciden PJ, V/E/D, GF/GC y puntos de la clasificación consultada el 06/12.":"No acredita cobertura de temporada completa.")));
   if(full)details.append(link(snapshot.reference.source,"Ver clasificación oficial"));
   details.append(el("h3","","Goles por franjas de 15 minutos"),bars(s),el("p","compact-note","El descuento de la primera parte se incluye en 31–45+ y el de la segunda en 76–90+. Los goles en propia puerta cuentan para el equipo beneficiario, no para sus goleadores."));
   details.append(el("p","audit","Primer gol marcado: "+s.firstScored+" · Primer gol encajado: "+s.firstConceded+" · 0–0: "+s.noGoals+" · "+(s.ga?"Encajados al inicio o al final: "+(s.bins[0].against+s.bins[5].against)+"/"+s.ga+".":"Sin goles recibidos en la muestra.")+" Descripción estadística, no explicación táctica."));
   details.append(el("h3","","Goleadores del equipo en la muestra"),table(["Nombre registrado","Goles"],[...s.scorers.map(p=>[p.name,p.goals]),...(s.ownGoals?[["En propia puerta del rival",s.ownGoals]]:[])]));
   details.append(el("h3","","Partidos y cronología oficial"),table(["Fecha","Partido","Resultado","Goles (L = local, V = visitante)","Fuente"],s.matches.slice().reverse().map(m=>[m.date,m.home+" – "+m.away,m.homeGoals+"–"+m.awayGoals,m.goals.length?m.goals.map(g=>num(g)+" "+(g.side==="home"?"L":"V")+" · "+g.scorer+(g.ownGoal?" (p. p.)":"")).join("\n"):"Sin goles (0–0)",link(m.source,"Matchcentre")])));
  }
  const mainTeam=document.getElementById("currentClub");
  function syncFromMain(){
   const selected=mainTeam?.value||"";
   select.value=clubs.includes(selected)?selected:"";
   render();
  }
  select.addEventListener("change",()=>{
   if(mainTeam&&select.value&&Array.from(mainTeam.options).some(o=>o.value===select.value)){
    mainTeam.value=select.value;mainTeam.dispatchEvent(new Event("change",{bubbles:true}));
   }else render();
  });
  mainTeam?.addEventListener("change",syncFromMain);
  syncFromMain();
  host.append(el("h3","","Actualización del 5 y 6 de diciembre"),table(["Fecha","Partido","Resultado","Fuente"],snapshot.matches.filter(m=>m.date>="2026-12-05").map(m=>[m.date,m.home+" – "+m.away,m.homeGoals+"–"+m.awayGoals,link(m.source,"Matchcentre")])));
  const coverage=el("p","audit","Contrastando el archivo semanal con los resultados oficiales…");host.append(coverage);
  try{const c=reconcileGoalArchive(await get(ROOT),snapshot);coverage.textContent=c.conflicts.length?"Discrepancias de marcador entre fuentes: "+c.conflicts.length+". No se presenta una suma consolidada.":c.archived+" marcadores del archivo hasta "+c.cut+" + "+c.added.length+" marcadores oficiales nuevos = "+c.total+" marcadores documentados (muestra parcial). "+c.matched.length+" fichas oficiales coinciden con el archivo. No modifica la rama semanal ni certifica una clasificación completa.";coverage.dataset.warning=String(c.conflicts.length>0)}catch(e){coverage.textContent="Archivo semanal no conciliado: "+String(e.message||e)+". Se mantienen las fichas oficiales verificadas.";coverage.dataset.warning="true"}
  const limits=el("details");limits.append(el("summary","","Procedencia y límites"),...snapshot.notes.map(n=>el("p","compact-note",n)),el("p","compact-note","No contiene tiros totales, pases, xG, coordenadas ni vídeo sincronizado. No se añaden métricas de los encuentros no cubiertos ni se mezclan identidades con PitchAPI."));host.append(limits);
 }catch(e){host.replaceChildren(el("p","audit","Evidencia actual no disponible: "+String(e.message||e)))}
}
boot();
