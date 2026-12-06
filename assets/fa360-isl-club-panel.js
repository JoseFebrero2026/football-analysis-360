/* FA360 — common club panel. Only dated, reconciled or explicitly provisional evidence. */
(function(root){
"use strict";
const PATHS={
 clubStats:"./data/review/isl-2026-27/league-club-stat-review-2026-12-06.json",
 goalEvents:"./data/verified/isl-goal-events-2026-12-06.json",
 shooting:"./data/verified/isl-shooting-review-2026-12-06.json",
 sourceAudit:"./data/review/isl-2026-27/results-source-audit-2026-12-06.json"
};
const LABELS={all:"Temporada disponible",recent:"Últimos cinco partidos",home:"Como local",away:"Como visitante"};
let request=0,cache=null;
const el=(tag,cls,text)=>{const x=root.document.createElement(tag);if(cls)x.className=cls;if(text!=null)x.textContent=String(text);return x};
const fmt=(n,d=0)=>Number.isFinite(n)?n.toLocaleString("es-ES",{minimumFractionDigits:d,maximumFractionDigits:d}):"Sin dato";
const mark=(text)=>el("p","cp-note",text);
function link(url,label){const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function card(parent,title,sub){const x=el("section","cp-card");x.append(el("h3","",title));if(sub)x.append(mark(sub));parent.append(x);return x}
function kpis(parent,items){const grid=el("div","cp-kpis");for(const [label,value] of items){const x=el("div","cp-kpi");x.append(el("small","",label),el("strong","",value));grid.append(x)}parent.append(grid)}
function bar(parent,label,value,max,suffix="",other=false,d=0){const line=el("div","cp-bar"),caption=el("div","cp-barhead"),track=el("div","cp-track"),fill=el("span",other?"cp-other":"cp-own");caption.append(el("span","",label),el("b","",fmt(value,d)+(Number.isFinite(value)?suffix:"")));if(Number.isFinite(value)&&max>0){fill.style.width=Math.max(0,Math.min(100,100*value/max))+"%";track.append(fill)}line.append(caption,track);parent.append(line)}
function table(parent,headers,rows){const wrap=el("div","cp-scroll"),t=el("table"),head=el("thead"),h=el("tr");headers.forEach(v=>h.append(el("th","",v)));head.append(h);const b=el("tbody");for(const row of rows){const tr=el("tr");for(const val of row){const c=el("td");if(val&&typeof val==="object")c.append(val);else c.textContent=String(val??"Sin dato");tr.append(c)}b.append(tr)}t.append(head,b);wrap.append(t);parent.append(wrap)}
function showLeaders(parent,title,group,label){const x=card(parent,title,group?"Filas destacadas de la tabla oficial. No equivalen a plantilla completa ni a minutos jugados.":"Sin tabla compatible con esta selección.");if(!group)return;const max=Math.max(1,...group.players.map(p=>p.value));for(const p of group.players)bar(x,p.name+" · "+p.appearances+" PJ",p.value,max);x.append(mark(label+" de equipo: "+group.total),link(group.source,"Fuente ISL · "+group.captured))}
function render(host,r,league,onTeam){
 host.replaceChildren();
 const hero=el("div","cp-hero"),text=el("div","cp-hero-text"),crest=root.FA360ClubTheme?.identify?.("IND_1_super-league",r.team)||root.FA360ISLOfficialCrests?.get?.("IND_1_super-league",r.team);
 text.append(el("div","cp-eyebrow","ISL 2026/27 · PERFIL DE CLUB"),el("h2","",r.team),el("p","",LABELS[r.scope]+" · Corte "+r.cut));
 if(crest?.crest){const img=el("img","cp-crest");img.alt="Escudo de "+r.team;img.onerror=()=>img.remove();img.src=crest.crest;hero.append(img)}
 hero.append(text);host.append(hero);
 const a=r.selected;kpis(host,[["Partidos",a.n],["Puesto",fmt(r.position)],["Puntos / partido",fmt(a.ppg,2)],["Goles / encajados",a.n?a.gf+" / "+a.ga:"Sin dato"]]);
 const boxes=el("div","cp-grid");host.append(boxes);
 const perf=card(boxes,"Rendimiento frente a la liga","Comparación ponderada por participaciones equipo-partido; mismo filtro, no estilos de juego.");
 for(const [label,k,max,d,suffix] of [["Puntos / partido","ppg",3,2,""],["Goles a favor / partido","gfpg",null,2,""],["Goles en contra / partido","gapg",null,2,""],["Porterías a cero","cleanPct",100,1," %"],["Victorias","winPct",100,1," %"]]){
  const scale=max??Math.max(1,a[k]??0,r.benchmark[k]??0);const group=el("div","cp-metric");group.append(el("h4","",label));bar(group,r.team,a[k],scale,suffix,false,d);bar(group,"Media ISL",r.benchmark[k],scale,suffix,true,d);perf.append(group)
 }
 const timing=card(boxes,"Cuándo marca y encaja","Actas documentadas: "+r.timing.covered+"/"+r.timing.total+" partidos · "+(r.timing.complete?"cobertura completa de la muestra":r.timing.covered?"MUESTRA PARCIAL: no equivale a toda la selección":"sin cobertura"));
 if(r.timing.bins){
  const max=Math.max(1,...r.timing.bins.flatMap(b=>[b.gf,b.ga]));
  const legend=el("p","cp-note","A favor / En contra · reloj de partido");timing.append(legend);
  for(const b of r.timing.bins){const row=el("div","cp-timing");row.append(el("b","",b.label));const pair=el("div");bar(pair,"Favor",b.gf,max);bar(pair,"Contra",b.ga,max,"",true);row.append(pair);timing.append(row)}
  if(!r.timing.complete)timing.append(mark("Un cero solo se refiere a los partidos documentados."));
 }else timing.append(mark("Sin minutos de gol comprobables en el archivo seleccionado."));
 const finishing=card(boxes,"Creación y finalización",r.scope==="all"?"Tablas de temporada compatibles en número de partidos. Remates provisionales; no verificados partido a partido.":"No se reparten cifras de temporada entre muestras parciales.");
 const sh=r.shot,ch=r.chances;
 kpis(finishing,[["Ocasiones creadas",fmt(ch?.total)],["Ocasiones / partido",fmt(ch?.perGame,2)],["Remates",fmt(sh?.total)],["A portería",fmt(sh?.onTarget)]]);
 if(sh&&sh.total>0)bar(finishing,"A puerta",sh.accuracy,100," %",false,1);
 if(ch)finishing.append(link(ch.source,"Ocasiones · fuente oficial ISL"));
 if(sh)for(const u of sh.sources)finishing.append(link(u,u.includes("fbref")?"FBref · remates":"OrcaScore · remates"));
 const provider=card(boxes,"Posesión y acciones registradas",r.provider?"FBref · tabla compatible en número de partidos; valores de proveedor, no tracking ni auditoría individual.":"Sin tabla FBref compatible con esta selección.");
 if(r.provider){const p=r.provider;bar(provider,"Posesión",p.possession,100," %",false,1);kpis(provider,[["Centros",fmt(p.crosses)],["Intercepciones",fmt(p.interceptions)],["Entradas ganadas",fmt(p.tacklesWon)],["Faltas",fmt(p.fouls)]]);provider.append(mark("Jugadores utilizados: "+p.playersUsed+" · captura "+p.captured),link(p.sources[1],"Fuente FBref"))}
 const leaders=el("div","cp-grid");host.append(leaders);showLeaders(leaders,"Creadores de ocasiones",r.chances,"Ocasiones");showLeaders(leaders,"Goleadores",r.goals,"Goles");
 const matchCard=card(host,"Partidos de la selección","Marcadores del corte conciliado; acta de goles solo cuando consta y cuadra con el marcador.");
 table(matchCard,["Fecha","Rival","L/V","GF–GC","Acta"],r.matches.slice().reverse().map(m=>[m.date,m.opponent,m.venue==="home"?"L":"V",m.gf+"–"+m.ga,m.source?link(m.source,"Consultar"):"Sin acta"]));
 const cover=card(host,"Mapa de cobertura de la liga","Pulsa un club para analizarlo. Los datos de proveedor no implican validación táctica.");
 const yes=v=>v?"Sí":"Sin dato";
 table(cover,["Club","Actas de gol","Ocasiones","Goleadores","FBref","Remates"],league.map(c=>{const btn=el("button","cp-club",c.team);btn.type="button";btn.setAttribute("aria-current",c.team===r.team?"true":"false");btn.addEventListener("click",()=>onTeam?.(c.team));return [btn,c.goalEvents+"/"+c.n,yes(c.chances),yes(c.goals),yes(c.provider),yes(c.shot)]}));
 host.append(mark("Mapas de calor, redes de pase, origen de remates, carriles y vídeo sincronizado actuales: sin eventos verificados. Los históricos se mantienen en el laboratorio de scouting."));
}
async function load(read){if(!cache){cache=Promise.allSettled(Object.values(PATHS).map(read)).then(values=>Object.fromEntries(Object.keys(PATHS).map((k,i)=>[k,values[i].status==="fulfilled"?values[i].value:null])))}return cache}
function clear(){++request;const panel=root.document.getElementById("islClubProfilePanel"),host=root.document.getElementById("islClubProfile");if(panel)panel.hidden=true;if(host)host.replaceChildren()}
async function select({competition,team,scope,audit,onTeam,refresh=false}){
 const seq=++request,panel=root.document.getElementById("islClubProfilePanel"),host=root.document.getElementById("islClubProfile");if(!panel||!host)return;
 host.replaceChildren();panel.hidden=competition!=="IND_1_super-league";if(panel.hidden)return;
 if(!audit?.ok||!team){host.append(mark("Esperando selección y conciliación de resultados."));return}
 host.append(mark("Consultando evidencia de "+team+"…"));
 if(refresh)cache=null;
 const read=async p=>{const x=await root.fetch(p,{cache:"no-cache"});if(!x.ok)throw Error("HTTP "+x.status);return x.json()};
 const input={audit,...await load(read)};if(seq!==request)return;
 try{
  const deps={reports:root.FA360Reports,metrics:root.FA360RivalMetrics},api=root.FA360ClubProfile;
  const r=api.build(input,{team,scope},deps),coverage=api.coverage(input,deps);
  render(host,r,coverage,onTeam);
  if(Object.keys(PATHS).some(k=>input[k]===null))host.append(mark("Alguna fuente adicional no está disponible. Las cifras correspondientes se omiten."));
 }catch(e){if(seq===request){host.replaceChildren();host.append(mark("No se puede construir un perfil fiable: "+e.message))}}
}
root.FA360ClubPanel=Object.freeze({select,clear,render});
})(window);
