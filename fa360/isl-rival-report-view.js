import {buildRivalReport,scoreLabel,matchStateLabel} from "./isl-rival-report-engine.js";
const node=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=String(t);return e};
const a=(url,label)=>{const e=node("a","source",label);e.href=url;e.target="_blank";e.rel="noopener noreferrer";return e};
const num=n=>n==null?"N/D":String(n);
const min=e=>e.minute+(e.added?"+"+e.added:"")+"′";
const day=v=>v.split("-").reverse().join("/");
const table=(headers,rows)=>{const wrap=node("div","table-wrap"),t=node("table"),h=node("thead"),tr=node("tr");headers.forEach(x=>tr.append(node("th","",x)));h.append(tr);t.append(h);const b=node("tbody");for(const row of rows){const r=node("tr");for(const v of row){const d=node("td");if(v instanceof Node)d.append(v);else d.textContent=num(v);r.append(d)}b.append(r)}t.append(b);wrap.append(t);return wrap};
const grid=(...children)=>{const e=node("div","grid");e.append(...children);return e};
const card=(title,...children)=>{const e=node("article","card");if(title)e.append(node("h3","",title));e.append(...children);return e};
const copy=t=>node("p","small",t);
const kpis=items=>{const e=node("div","kpis");for(const [label,value] of items){const k=node("div","kpi");k.append(node("strong","",value),node("span","",label));e.append(k)}return e};
function bars(bins,kind){
 const holder=node("div","bars"),dual=kind==="goals",max=Math.max(1,...bins.flatMap(x=>dual?[x.for,x.against]:[x.count]));
 for(const b of bins){const r=node("div","bin"),pair=node("div","pair");r.append(node("strong","",b.label));
  for(const [cls,v] of dual?[["for",b.for],["against",b.against]]:[["changes",b.count]]){const l=node("div","barline"),track=node("div","track"),bar=node("div","bar "+cls);bar.style.width=100*v/max+"%";track.append(bar);l.append(track,node("span","",v));pair.append(l)}
  r.append(pair);holder.append(r)
 }return holder
}
function pitch(m){
 const p=node("div","pitch");
 for(const line of [...m.lines].reverse()){const row=node("div","pitch-row");for(const v of line){const player=node("div","player");player.append(node("strong","",v.number),node("span","",v.name));row.append(player)}p.append(row)}
 return p;
}
function timeline(m){
 const root=node("div","match-timeline");const heading=node("div","timeline-head");heading.append(node("strong","",m.opponent),node("span","",day(m.date)+" · "+(m.venue==="home"?"Local":"Visitante")+" · "+m.score.join("–")),a(m.source,"Ficha oficial"));root.append(heading);
 const track=node("div","timeline-track");for(const tick of [0,15,30,45,60,75,90]){const e=node("i");e.style.left=tick/90*100+"%";track.append(e)}
 for(const e of m.events){const dot=node("span","dot "+(e.forTeam?"for":"against"));dot.style.left=e.minute/90*100+"%";dot.title=min(e)+" "+e.scorer+" · "+scoreLabel(e);track.append(dot)}root.append(track);
 const events=node("div","timeline-events");for(const e of m.events){const v=node("span",e.forTeam?"scored":"conceded",min(e)+" · "+e.scorer+(e.ownGoal?" (p. p.)":"")+" · "+scoreLabel(e));events.append(v)}if(!m.events.length)events.append(node("span","small","Sin goles · 0–0"));root.append(events);return root
}
function page(report,index,title){
 const root=node("section","sheet");root.dataset.page=index;
 const header=node("header","sheet-head"),brand=window.FA360_REPORT_BRANDS?.fc_goa;
 if(brand?.logoDataUrl){const img=node("img","crest");img.src=brand.logoDataUrl;img.alt="Escudo de FC Goa";header.append(img)}
 const text=node("div","head-text");text.append(node("span","eyebrow","FC GOA · SCOUTING DEL RIVAL · FA360"),node("h2","",title),node("p","",report.fixture.home+" – "+report.fixture.away+" · "+day(report.fixture.date)+" · ISL "+report.season));header.append(text,node("strong","page-no",String(index).padStart(2,"0")));root.append(header);
 return root;
}
function closePage(root,r){root.append(node("footer","sheet-foot","FOOTBALL ANALYSIS 360° · Evidencia pública · Corte "+day(r.cut)+" · No es un plan aprobado por el entrenador."));return root}
const metrics=["possession","shots","onTarget","corners","passes","accuratePasses"];
const metricNames=["Posesión %","Tiros","A puerta","Córneres","Pases","Completados"];
const pair=v=>v.map(num).join(" / ");
function buildPages(r){
 const s=r.summary,pages=[],p1=page(r,1,"Informe prepartido · "+r.team);
 p1.append(node("p","subtitle",(r.fixture.venue||"Sede N/D")+" · "+s.played+" partidos conciliados con la clasificación del corte"),kpis([["Partidos",s.played],["Puntos",s.points],["V / E / D",[s.wins,s.draws,s.losses].join(" / ")],["GF / GC",s.gf+" / "+s.ga]]));
 const strip=node("div","form-strip");for(const m of r.matches){const box=node("div","match-card "+m.result);box.append(node("span","small",day(m.date)),node("strong","score",m.score.join("–")),node("span","",m.opponent),node("span","small",m.venue==="home"?"Local":"Visitante"),a(m.source,"Matchcentre"));strip.append(box)}p1.append(strip);
 const lead=card("Goles por franja · Odisha",copy("Azul: a favor · naranja: en contra · descuento incluido en la mitad correspondiente."),bars(s.bins,"goals"));
 const summary=card("Claves documentadas",kpis([["GC al inicio/final",s.earlyLate+"/"+s.ga],["Último gol rival cambia resultado",s.lateFinal+"/"+s.played]]),copy("Primer gol a favor: "+s.firstScored+" · Primer gol encajado: "+s.firstConceded+" · 0–0: "+s.noGoals),table(["Condición","PJ","V–E–D","GF–GC","Pts"],s.byVenue.map(x=>[x.venue==="home"?"Local":"Visitante",x.played,[x.wins,x.draws,x.losses].join("–"),x.gf+"–"+x.ga,x.points])),a(r.reference.source,"Clasificación oficial del corte"));p1.append(grid(lead,summary));pages.push(closePage(p1,r));
 const p2=page(r,2,"Estructuras iniciales y continuidad");
 p2.append(table(["Encuentro","Sistemas publicados","Evidencia"],r.matches.map(m=>[m.opponent,m.systems.map(x=>"1-"+x).join(" / "),m.lines?"Coincidencia entre publicaciones; esquema de una fuente":"Discrepancia o falta de esquema · no inferir posiciones"])));
 const candidates=r.matches.filter(m=>m.lines),seen=new Set(),representatives=[];for(const m of candidates){if(!seen.has(m.systems[0])){seen.add(m.systems[0]);representatives.push(m)}}
 const formations=grid();for(const m of representatives){formations.append(card("1-"+m.systems[0]+" · "+m.opponent,pitch(m),a(m.linesSource.url,"Fuente del esquema"),copy("Líneas publicadas, no ocupación por fase ni lateralidad verificada.")))}if(!representatives.length)formations.append(copy("N/D · no hay sistemas corroborados con esquema publicado."));p2.append(formations);
 const stable=node("div","stable");stable.append(node("strong","","Presentes en todas las listas documentadas · "+r.formationCoverage.allList.length+" jugadores"));const chips=node("div","chips");r.formationCoverage.allList.forEach(p=>chips.append(node("span","chip",p.number+" · "+p.name)));stable.append(chips,copy("Incluye la lista Squad de NorthEast; no acredita titularidad efectiva ni minutos."));p2.append(stable,a("./piloto-isl.html#estructura-odisha","Abrir todos los onces y sus fuentes"));pages.push(closePage(p2,r));
 const p3=page(r,3,"Goles y contexto de marcador");p3.append(copy("Minutos de la cronología Matchcentre. Los puntos indican goles, no posición en el campo; los goles al 90+ comparten extremo de la línea."));
 for(const m of r.matches)p3.append(timeline(m));
 p3.append(grid(card("Encajados desde el 76′",table(["Rival","Minuto","Marcador Odisha","Estado"],r.lateConceded.map(g=>[g.opponent,min(g),scoreLabel(g),g.changesState?(g.finalEvent?"Cambia resultado final":"Cambia estado"):"Mismo estado"])),copy("No se estima el número de puntos que habría obtenido sin esos goles.")),card("Goleadores documentados",table(["Jugador / origen","Goles"],[...s.scorers.map(p=>[p.name,p.goals]),...(s.ownGoals?[["En propia puerta del rival",s.ownGoals]]:[])]))));pages.push(closePage(p3,r));
 const p4=page(r,4,"Sustituciones y datos colectivos");
 p4.append(grid(card("Momento de los cambios",kpis([["Partidos con cronología",r.changes.matches+"/"+s.played],["Cambios",r.changes.total],["Desde 76′",r.changes.late]]),bars(r.changes.bins,"changes"),copy("N/D no equivale a cero cambios. No se asume relación causal con goles.")),card("Cambios por encuentro",table(["Rival","Cambios","Desde 76′"],r.matches.map(m=>[m.opponent,m.changes?.length??null,m.changes?.filter(c=>c.minute>=76).length??null])),a("./piloto-isl.html#estructura-odisha","Consultar salidas, entradas y marcador previo"))));
 const statsRows=r.matches.flatMap(m=>m.stats.length?m.stats.map((d,i)=>[m.opponent,a(d.source.url,i===0?"Scoretable · principal":"Fuente alternativa"),...metrics.map(k=>pair(d.values[k]))]):[[m.opponent,"N/D",...metrics.map(()=>null)]]);
 p4.append(node("h3","","Datos colectivos por fuente · Odisha / rival"),table(["Partido","Origen",...metricNames],statsRows),copy("Fuente secundaria y definiciones no equivalentes; se muestran parejas por encuentro, sin sumar, promediar o convertir a xG. No se rellenan datos ausentes."));pages.push(closePage(p4,r));
 const p5=page(r,5,"Fases del juego · cuestiones para el cuerpo técnico");
 p5.append(copy("Los datos y las descripciones oficiales no prueban cómo juega el equipo. Las preguntas orientan el visionado; no son instrucciones ni decisiones atribuidas al entrenador."));
 const phases=node("div","phase-grid");for(const phase of r.phases){const c=card(phase.title,node("span","phase-status",phase.status),node("p","observation",phase.observation),node("p","question",phase.question));if(phase.refs.length){const refs=node("div","source-row");for(const id of phase.refs){const m=r.matches.find(x=>x.id===id);refs.append(a(m.source,m.opponent))}c.append(refs)}phases.append(c)}p5.append(phases);pages.push(closePage(p5,r));
 const p6=page(r,6,"Agenda de revisión · vídeo oficial");
 p6.append(kpis([["Enlaces por partido",r.coverage.videos+"/"+s.played],["Etiquetados Full Replay",r.coverage.replays],["Vídeos visionados",0],["Clips sincronizados",0]]),copy("Verificación de título, canal y fecha; no se ha comprobado reproducción completa. Cada enlace abre el original. Busca el minuto de juego en el marcador de la retransmisión, no en la barra temporal."));
 p6.append(a("./demo-ipad/index.html?vista=rival","Abrir cuaderno de vídeo · Cargar agenda Odisha (06/12)"),copy("En el cuaderno, pulsa Cargar agenda Odisha. Las referencias se generan desde las mismas evidencias; el guardado es local. Los tiempos se marcan tras comprobar el vídeo."));
 const list=node("div","video-list");for(const m of r.matches){const extra=r.evidence.describedEvents.filter(e=>e.matchId===m.id),ev=m.events.map(e=>min(e)+(e.forTeam?" GF":" GC")).join(" · ");const c=card(m.opponent+" · "+day(m.date)+" · "+m.score.join("–"),copy(ev||"0–0 · revisar fases, no solo goles."));for(const e of extra)c.append(copy(min(e)+" · "+e.description));const refs=node("div","source-row");if(m.video)refs.append(a(m.video.url,(m.video.kind==="full-replay"?"Repetición publicada":"Enlace retransmisión")+" · "+m.video.language.toUpperCase()));else refs.append(copy("Vídeo N/D"));refs.append(a(m.source,"Cronología oficial"));c.append(refs);list.append(c)}p6.append(list);pages.push(closePage(p6,r));
 const p7=page(r,7,"Trazabilidad y discrepancias");
 p7.append(node("h3","","Discrepancias de fuentes preservadas"),table(["Rival / indicador","Registro principal","Alternativo","Tratamiento"],r.evidence.discrepancies.map(d=>{const m=r.matches.find(m=>m.id===d.matchId),first=node("div"),second=node("div");first.append(node("span","",d.primary),a(d.primarySource,"Fuente"));second.append(node("span","",d.alternative),a(d.alternativeSource,"Fuente"));return [m.opponent+" · "+d.metric,first,second,d.note]})));
 p7.append(node("h3","","Fuentes de los cinco encuentros"));const refs=node("div","source-list");for(const m of r.matches){const row=node("div","source-item");row.append(node("strong","",m.opponent+" · "+day(m.date)));const used=new Set();for(const x of m.sources)if(!used.has(x.url)){used.add(x.url);row.append(a(x.url,x.label))}refs.append(row)}p7.append(refs,node("h3","","Límites de uso"),...r.limits.map(t=>copy(t)));pages.push(closePage(p7,r));return pages;
}
async function get(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status+" · "+path);return r.json()}
async function boot(){
 const host=document.getElementById("report"),status=document.getElementById("reportStatus"),print=document.getElementById("printReport");
 try{const base="./data/verified/",[goals,lineups,media]=await Promise.all([get(base+"isl-goal-events-2026-12-06.json"),get(base+"odisha-lineups-2026-12-06.json"),get(base+"odisha-media-2026-12-06.json")]);const r=buildRivalReport(goals,lineups,media);const pages=buildPages(r);host.replaceChildren(...pages);status.textContent="Informe generado desde las tres evidencias versionadas · corte "+day(r.cut)+". La actualización de la fuente requiere un nuevo corte verificado.";print.disabled=false;print.onclick=()=>window.print()}
 catch(e){host.replaceChildren(node("p","error","Informe no disponible: "+String(e.message||e)+". No se publican cifras sustitutas."));status.textContent="Falta evidencia compatible.";print.disabled=true}
}
boot();
