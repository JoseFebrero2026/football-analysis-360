/* CSU9: informe de rival actual en pantalla y en el PDF.
 * Se integra sin alterar los elementos de estadísticas y sin falsear eventos.
 */
(function(w){
"use strict";
const d=w.document;
function elt(tag,className,content){const e=d.createElement(tag);if(className)e.className=className;if(content!==undefined)e.textContent=content;return e}
function card(index,title,id,foot){
 const a=elt("article","rival-pitch-card"+(index===5?" wide":""));
 a.append(elt("h3","",String(index).padStart(2,"0")+" · "+title));
 const p=elt("div","rival-pitch-box");p.id=id;p.setAttribute("aria-label",title);a.append(p);
 const note=elt("p","",foot);note.id=id+"Foot";a.append(note);
 return a;
}
function build(){
 const root=d.getElementById("rivalVisualReport");if(!root)return;
 const head=elt("div","rival-report-heading"),t=elt("div");
 t.append(elt("div","section-eyebrow","INFORME UNIFICADO · ISL 2026/27"));
 const h=elt("h2","");h.append(d.createTextNode("Estudio visual del rival · "));
 const name=elt("span","","Selecciona un equipo");name.id="rivalVisualTeam";h.append(name);t.append(h);
 t.append(elt("p","muted","Cinco gráficos del equipo y la temporada seleccionados. Solo se representan eventos posicionales con fuente y cobertura acreditada. El archivo StatsBomb 2021/22 se reserva al estudio individual."));
 const identity=elt("div","rival-branding");identity.id="rivalBranding";
 const crest=elt("img","rival-team-crest");crest.id="rivalTeamCrest";crest.alt="";crest.hidden=true;identity.append(crest);
 const evidence=elt("small","","Identidad del club pendiente de fuente contrastada");evidence.id="rivalClubIdentityNote";identity.append(evidence);
 head.append(t,identity);
 const actions=elt("div","rival-report-actions");
 const btn=elt("button","no-print","Exportar informe PDF");btn.type="button";btn.addEventListener("click",()=>d.getElementById("printRival")?.click());actions.append(btn);head.append(actions);root.append(head);
 const status=elt("div","rival-report-status","Comprobando información espacial de 2026/27…");
 status.id="rivalVisualStatus";status.setAttribute("role","status");root.append(status);
 root.append(elt("h3","","Datos colectivos de la temporada · corte documental"));
 const totals=elt("div","rival-totals","Consultando estadísticas…");totals.id="currentRivalTotals";root.append(totals);
 const totalsSource=elt("p","muted","Indicadores generales y geometrías proceden de fuentes diferentes.");totalsSource.id="rivalTotalsSource";root.append(totalsSource);
 const grid=elt("div","rival-visual-grid");
 grid.append(
  card(1,"Mapa de calor","currentHeat","Densidad de acciones con balón en campo; solo coordenadas actuales."),
  card(2,"Red de pases","currentNetwork","Relaciones dirigidas y localizaciones de jugadores."),
  card(3,"Remates a favor","currentShotsFor","Localización y resultado de disparos realizados."),
  card(4,"Remates en contra","currentShotsAgainst","Localización de disparos recibidos."),
  card(5,"Progresiones ofensivas · carril izquierdo / central / derecho","currentLanes","Exige movimientos individuales y dirección documentados; N/D si faltan.")
 );root.append(grid);
 const source=elt("p","","Fuente espacial de temporada: pendiente de importar.");source.id="rivalVisualSource";root.append(source);
 root.append(elt("p","rival-readme","La ausencia de datos se identifica como N/D y nunca se interpreta como cero. Para guardar el informe en Safari, pulsa Exportar informe PDF y elige Guardar como PDF en el cuadro de impresión."));
}
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",build);else build();
})(window);
