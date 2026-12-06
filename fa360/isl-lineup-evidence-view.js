import {studyLineups} from "./isl-lineup-evidence-engine.js";
const el=(tag,cls,t)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(t!==undefined)e.textContent=String(t);return e};
const link=s=>{const e=el("a","source-link",s.label);e.href=s.url;e.target="_blank";e.rel="noopener noreferrer";return e};
const fmt=v=>v==null?"N/D":String(v);
const labels={possession:"Posesión (%)",shots:"Tiros",onTarget:"Tiros a puerta",corners:"Córneres",passes:"Pases",accuratePasses:"Pases completados"};
function table(headers,rows){const wrap=el("div","table-scroll"),t=el("table"),h=el("thead"),tr=el("tr");headers.forEach(x=>tr.append(el("th","",x)));h.append(tr);t.append(h);const b=el("tbody");for(const values of rows){const r=el("tr");for(const v of values){const td=el("td");if(v instanceof Node)td.append(v);else td.textContent=fmt(v);r.append(td)}b.append(r)}t.append(b);wrap.append(t);return wrap}
async function get(path){const r=await fetch(path,{cache:"no-store"});if(!r.ok)throw Error("HTTP "+r.status);return r.json()}
async function boot(){
 const host=document.getElementById("odishaStructure");if(!host)return;
 try{
  const [data,goals]=await Promise.all([get("./data/verified/odisha-lineups-2026-12-06.json"),get("./data/verified/isl-goal-events-2026-12-06.json")]),s=studyLineups(data,goals);
  host.replaceChildren(el("p","audit","Odisha FC · ISL 2026/27 · corte "+s.cut+" · "+s.rows.length+" listas de once, una figura como Squad en ISL y coincide con una fuente secundaria. No implica identidad táctica."));
  const kpis=el("div","stats");for(const [label,n] of [["Listas de once",s.rows.length],["Cronología de cambios",s.observedChanges+"/"+s.rows.length],["Sistemas discrepantes",s.disagreements],["Estadísticas secundarias",s.statMatches+"/"+s.rows.length]]){const card=el("div","stat");card.append(el("small","",label),el("strong","",n));kpis.append(card)}host.append(kpis);
  host.append(el("h3","","Sistemas iniciales documentados"),table(["Partido","Sistemas","Estado"],s.rows.map(r=>[r.match.date+" · "+(r.match.home===s.team?r.match.away:r.match.home),r.systems.map(x=>"1-"+x).join(" / "),r.systems.length>1?"Discrepancia · revisar vídeo":"Coincidencia entre publicaciones secundarias"])));
  const pick=el("select");pick.id="odishaMatch";for(const r of s.rows){const m=r.match;pick.append(new Option(m.date+" · "+m.home+" – "+m.away+" · "+m.homeGoals+"–"+m.awayGoals,r.id))}pick.value=s.rows.at(-1).id;
  const label=el("label","","EXPLORAR ENCUENTRO");label.htmlFor=pick.id;const detail=el("div");host.append(label,pick,detail);
  const cardPlayer=n=>{const p=el("div","xi-player");p.append(el("strong","",n),el("span","",data.people[n]));return p};
  function render(){
   const r=s.rows.find(x=>x.id===pick.value);detail.replaceChildren();if(!r)return;
   detail.append(el("h3","","Once registrado · "+r.match.date),link(r.xiSource));
   for(const f of r.forms){const p=el("p","compact-note","1-"+f.system+" · "+(f.kind==="squad"?"lista Squad":"estructura publicada")+" · ");p.append(link(f.source));detail.append(p)}
   if(r.lines){const pitch=el("div","xi-pitch");for(const line of [...r.lines].reverse()){const row=el("div","xi-row");line.forEach(n=>row.append(cardPlayer(n)));pitch.append(row)}detail.append(pitch,el("p","compact-note","Esquema de líneas según "+r.linesSource.label+". No es posición exacta, GPS ni ocupación en fase. Se mantiene orden de la publicación, no lateralidad verificada."))}
   else{detail.append(el("p","audit","Las fuentes discrepan. No se dibuja un sistema ni se asignan posiciones."));const cards=el("div","xi-grid");r.xi.slice().sort((a,b)=>a-b).forEach(n=>cards.append(cardPlayer(n)));detail.append(cards)}
   detail.append(el("h3","","Cambios y contexto de marcador"));
   if(r.changes===null)detail.append(el("p","audit","N/D · cronología oficial no disponible. No se supone cero cambios."));
   else{detail.append(link(r.changesSource),table(["Minuto oficial","Sale","Entra","Marcador Odisha antes"],r.changes.map(c=>[c.minute+(c.added?"+"+c.added:"")+"′",c.out+" · "+data.people[c.out],c.into+" · "+data.people[c.into],c.score?c.score.join("–"):"N/D · mismo minuto que gol"])))}
   detail.append(el("h3","","Estadística colectiva · fuente por separado"));
   if(!r.stats)detail.append(el("p","audit","N/D · no se localizó un registro comparable de la fuente elegida."));
   else for(const stat of [r.stats,...r.otherStats]){detail.append(link(stat.source),el("p","compact-note",stat.note||"Registro alternativo. No se promedia con la otra fuente."),table(["Indicador","Odisha","Rival"],Object.entries(stat.values).map(([key,v])=>[labels[key],...v])))}
  }pick.onchange=render;render();
  host.append(el("h3","","Continuidad de jugadores en listas de once"),table(["Dorsal en muestra","Jugador","Listas / "+s.rows.length],s.frequency.map(x=>[x.number,x.name,x.listed])));
  host.append(el("p","audit",s.lateChanges+" de "+s.totalChanges+" sustituciones registradas entre 76′ y final, en "+s.observedChanges+" encuentros con cronología disponible. No se calcula sobre los cinco partidos."));
  const limits=el("details");limits.append(el("summary","","Procedencia y límites"),...data.notes.map(n=>el("p","compact-note",n)));host.append(limits);
 }catch(e){host.replaceChildren(el("p","audit","No se puede publicar este estudio: "+String(e.message||e)))}
}boot();
