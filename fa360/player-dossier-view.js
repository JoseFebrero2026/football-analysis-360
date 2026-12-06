import {buildDirectory} from "./player-directory-engine.js";
import {parseDossierRoute,rosterDossier,historicalDossier} from "./player-dossier-engine.js";
import {buildDossierReport} from "./player-report-model.js";
import {openPlayerReport} from "./player-report-view.js";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/";
const $=id=>document.getElementById(id),make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:3}):String(v);
const link=(url,label,external=false)=>{const a=make("a",label);a.href=url;if(external){a.target="_blank";a.rel="noopener noreferrer"}return a};
const panel=(title)=>{const p=make("section");p.className="panel";p.append(make("h2",title));return p};
function kpis(entries){const d=make("div");d.className="kpis";for(const [k,v] of entries){const c=make("div");c.className="kpi";c.append(make("strong",fmt(v)),make("span",k));d.append(c)}return d}
function table(headers,rows){const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");for(const row of rows){const r=make("tr");for(const v of row){const c=make("td");if(v instanceof Node)c.append(v);else c.textContent=fmt(v);r.append(c)}b.append(r)}t.append(b);wrap.append(t);return wrap}
async function json(url){const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw Error("Fuente HTTP "+r.status);return r.json()}
function section(text,content){const p=panel(text);for(const x of content)p.append(x);return p}
function renderRoster(d,root){
 const f=d.fields,identity=d.identity;
 root.append(section("Identidad deportiva",[
  kpis([["Edad calculada",d.age],["Altura (cm)",f.heightCm?.value],["País publicado",f.country?.value],["Dorsal archivado",d.shirt]]),
  table(["Campo","Valor"],[["Demarcación de plantilla",d.position],["Posición publicada",f.publishedPosition?.value],["Nacimiento",f.dateOfBirth?.value],["Edad en instantánea",d.reportedAge],["Pie dominante",null],["Contrato vigente",null],["ID oficial",identity?.id]]),
  make("p","Instantánea "+d.snapshotDate+" · "+d.season+". No acredita inscripción actual.")
 ]));
 const m=d.metrics;
 root.append(section("Rendimiento de la instantánea",[kpis([["Registros/partidos",m.appearances],["Minutos",m.minutes],["Goles",m.goals],["Asistencias",m.assists]]),make("p",d.metricScope+". No se presenta como rendimiento actual ni se calculan tasas sin denominadores acreditados.")]));
 const h=panel("Trayectoria documental y contratos");
 if(!d.contractEvents.length)h.append(make("p","N/D · Sin anuncios incorporados para este registro."));
 for(const e of d.contractEvents){const p=make("p",e.announcedAt+" · "+e.club+" · "+e.kind+" · "+e.term+" · ");p.append(link(e.url,"Fuente",true));h.append(p)}root.append(h);
 const visual=panel("Estudio visual y vídeo");visual.append(make("p","N/D · No hay un ID de eventos o vídeo verificado para este registro. No se asigna un campograma por coincidencia de nombre."));root.append(visual);
 const sources=panel("Fuentes");if(d.rosterSource)sources.append(link(d.rosterSource,"Instantánea de plantilla",true),make("p",d.snapshotDate));if(identity)sources.append(link(identity.url,"Ficha individual oficial · "+identity.id,true));
 for(const [k,e] of Object.entries(f)){const p=make("p",k+" · "+fmt(e.value)+" · "+(e.publishedAt||"fecha de publicación no indicada")+" · consultado "+e.checkedAt+" · ");p.append(link(e.url,"Evidencia",true));sources.append(p)}root.append(sources);
}
function renderHistorical(d,root){
 const m=d.metrics;
 root.append(section("Rendimiento registrado · temporada 2021/22",[kpis([["Partidos con eventos",m.matches],["Pases",m.passes],["Pases completos",m.completed],["Remates",m.shots],["Goles",m.goals],["xG",m.xg],["Recepciones",m.receipts],["Conducciones",m.carries],["Minutos acreditados",null]]),make("p","Acumulado del club seleccionado y del archivo de eventos. Sin minutos individuales contrastados no se calcula rendimiento /90.")]));
 root.append(section("Trayectoria observada en el archivo 2021/22",[table(["Club","Partidos con eventos","Pases","Goles","xG","Campogramas"],d.history.map(x=>[x.team,x.matches,x.passes,x.goals,x.xg,link(x.url,"Abrir")]))]));
 root.append(section("Estudio visual individual",[make("p","Mapas de calor de acciones, remates, pases, defensa, recepciones y conducciones de la misma identidad StatsBomb."),link(d.spatialUrl,"Abrir campogramas del jugador seleccionado")]));
 const p=panel("Identidad, contratos y vídeo");p.append(make("p","N/D · No existe vínculo de proveedor acreditado para esos datos."));root.append(p);
 const src=panel("Fuente y alcance");const img=make("img");img.src="https://raw.githubusercontent.com/hudl/open-data/master/img/SB%20-%20Icon%20Lockup%20-%20Colour%20positive.png";img.alt="StatsBomb";img.width=145;src.append(img,make("p","StatsBomb Open Data · uso académico · ISL 2021/22"),link("https://github.com/hudl/open-data","Repositorio original",true));root.append(src);
}
async function init(){
 try{
  const s=parseDossierRoute(window.location.search);
  let d;
  if(s.source==="roster"){
   const [index,evidence]=await Promise.all([json(ROOT+"live/players/index.json"),json("./data/players/isl-profile-evidence.json")]);
   if(index.schema!=="fa360.player-roster-index-v1"||!Array.isArray(index.teams))throw Error("Índice de plantillas no válido.");
   const configs=index.teams.filter(x=>x.id===s.club&&x.url==="rosters/"+s.club+".json");if(configs.length!==1)throw Error("Club archivado no encontrado");
   const snap=await json(ROOT+"live/players/"+configs[0].url);
   if(snap.club_id!==s.club||snap.record_count!==configs[0].records||snap.league!==configs[0].league)throw Error("La instantánea no coincide con el índice.");
   d=rosterDossier(buildDirectory([snap],evidence),s,new Date().toISOString().slice(0,10));
  }else d=historicalDossier(await json(ROOT+"historic/isl-2021-22/teams.json"),s);
  $("name").textContent=d.name;$("identity").textContent=d.club+" · "+d.season+" · "+(d.position||"Demarcación N/D")+" · "+(d.kind==="roster"?(d.identity?.source||"ID de instantánea")+" "+(d.identity?.id||d.rosterId):"StatsBomb "+d.id);
  document.title=d.name+" | FOOTBALL ANALYSIS 360°";
  const root=$("report");root.replaceChildren();
  const status=panel("Cobertura de la ficha");for(const x of d.limits)status.append(make("p",x));root.append(status);
  if(d.kind==="roster")renderRoster(d,root);else renderHistorical(d,root);
  const print=make("button","Preparar informe PDF");print.onclick=()=>{try{openPlayerReport(buildDossierReport(d));}catch(e){$("status").textContent="Informe no disponible: "+String(e.message||e)}};root.append(print);root.hidden=false;$("status").textContent="Identidad exacta localizada · fuentes separadas, sin fusiones por nombre.";
 }catch(e){$("status").textContent="Ficha no disponible: "+String(e.message||e);$("report").hidden=true;}
}
init();
