import {buildDirectory,filterDirectory,ageAt} from "./player-directory-engine.js";
import {rosterDossierUrl} from "./player-dossier-engine.js";
const ROOT="https://raw.githubusercontent.com/JoseFebrero2026/football-analysis-360/data/weekly/warehouse/live/players/";
const $=id=>document.getElementById(id),make=(t,s)=>{const el=document.createElement(t);if(s!==undefined)el.textContent=String(s);return el};
const state={records:[],results:[],page:0,asOf:new Date().toISOString().slice(0,10),failed:[]},SIZE=12;
const fmt=v=>v==null?"N/D":String(v);
const labels={country:"País",heightCm:"Altura",dateOfBirth:"Nacimiento",publishedPosition:"Posición publicada",pastPosition:"Demarcación descrita históricamente",footEvidence:"Evidencia sobre ambos pies"};
async function json(url){const r=await fetch(url,{cache:"no-cache"});if(!r.ok)throw Error("Fuente HTTP "+r.status);return r.json()}
function options(el,items,preferred=""){el.replaceChildren();for(const [v,t] of items)el.add(new Option(t,v));if(items.some(x=>x[0]===preferred))el.value=preferred}
function source(url,label){const a=make("a",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a}
function card(row){
 const p=row.player,c=make("article");c.className="card";
 const tag=make("span",row.status==="pending"?"Información insuficiente para filtros":row.status==="excluded"?"No cumple algún filtro":p.identity?"Identidad ISL revisada":"Ficha de plantilla archivada");tag.className="tag "+row.status;c.append(tag,make("h2",p.name));
 const sub=make("p",p.club+" · "+p.competition+" · "+fmt(p.position)+" · dorsal "+fmt(p.shirt));sub.className="muted";c.append(sub);
 const d=make("dl"),age=ageAt(p.fields.dateOfBirth?.value,state.asOf);
 const add=(k,v)=>d.append(make("dt",k),make("dd",fmt(v)));
 add("Identificador",p.identity?p.identity.source+" · "+p.identity.id:p.rosterId);
 add("País publicado",p.fields.country?.value);
 add("Edad calculada",age);
 add("Edad de la instantánea",p.reportedAge);
 add("Altura",p.fields.heightCm?String(p.fields.heightCm.value)+" cm":null);
 add("Posición publicada",p.fields.publishedPosition?.value);
 add("Pie dominante",null);
 add("Contrato actual",null);
 c.append(d);
 const foot=p.fields.footEvidence?.value;if(foot){const n=make("p",foot);n.className="muted";c.append(n)}
 const det=make("details");det.append(make("summary","Fuentes y trayectoria documental"));
 const list=make("ul");list.className="source-list";
 if(p.rosterSource){const li=make("li","Instantánea "+p.snapshotDate+" · "+p.season+" · ");li.append(source(p.rosterSource,"fuente de plantilla"));list.append(li)}
 if(p.identity){const li=make("li","Identidad revisada "+p.identity.reviewedAt+" · ");li.append(source(p.identity.url,"ficha oficial ISL"));list.append(li)}
 for(const [k,e] of Object.entries(p.fields)){const li=make("li",(labels[k]||k)+": "+e.value+" · "+(e.publishedAt?"Publicado "+e.publishedAt+" · ":"Fecha de publicación no indicada · ")+"Consultado "+e.checkedAt+" · ");li.append(source(e.url,"evidencia"));list.append(li)}
 for(const e of p.contractEvents){const li=make("li",e.announcedAt+" · "+e.kind+" · "+e.club+" · "+e.term+" · ");li.append(source(e.url,"anuncio oficial"));list.append(li)}
 det.append(list);c.append(det);const link=make("a","Abrir ficha integral");link.href=rosterDossierUrl(p);link.style.cssText="display:block;margin-top:12px;font-weight:700";c.append(link);return c;
}
function render(){
 $("cards").replaceChildren();
 const maxPage=Math.max(1,Math.ceil(state.results.length/SIZE));state.page=Math.min(state.page,maxPage-1);
 for(const r of state.results.slice(state.page*SIZE,(state.page+1)*SIZE))$("cards").append(card(r));
 if(!state.results.length)$("cards").append(make("p","No hay registros con los filtros de club, nombre y demarcación elegidos."));
 $("prev").disabled=state.page===0;$("next").disabled=state.page>=maxPage-1;$("page").textContent="Página "+(state.page+1)+" / "+maxPage;
}
function apply(){
 try{
  state.results=filterDirectory(state.records,{clubId:$("club").value,query:$("query").value,position:$("position").value,country:$("country").value,minimumHeight:$("height").value===""?null:Number($("height").value),maximumAge:$("age").value===""?null:Number($("age").value),asOf:state.asOf});
  const counts=["included","pending","excluded"].map(k=>state.results.filter(x=>x.status===k).length);
  $("summary").textContent=counts[0]+" cumplen filtros conocidos · "+counts[1]+" pendientes de evidencia · "+counts[2]+" no cumplen algún requisito. Orden alfabético.";
  state.page=0;render();
 }catch(e){$("summary").textContent="Filtros no válidos: "+e.message;state.results=[];render()}
}
function kpis(){
 $("kpis").replaceChildren();
 for(const [name,value] of [["Registros de plantilla",state.records.length],["Clubes cargados",new Set(state.records.map(p=>p.clubId)).size],["Identidades ISL revisadas",state.records.filter(p=>p.identity).length],["Con datos de altura",state.records.filter(p=>p.fields.heightCm).length],["Nacimiento acreditado",state.records.filter(p=>p.fields.dateOfBirth).length]]){
  const k=make("div");k.className="kpi";k.append(make("strong",value),make("span",name));$("kpis").append(k)
 }
}
async function init(){
 try{
  const [index,evidence]=await Promise.all([json(ROOT+"index.json"),json("./data/players/isl-profile-evidence.json")]);
  if(index?.schema!=="fa360.player-roster-index-v1"||!Array.isArray(index.teams))throw Error("Índice de plantillas inválido");
  const configs=index.teams.filter(x=>typeof x.id==="string"&&/^[a-z0-9-]+$/.test(x.id)&&x.url==="rosters/"+x.id+".json");
  const snapshots=[];
  await Promise.all(configs.map(async x=>{try{const s=await json(ROOT+x.url);if(s.club_id!==x.id||s.record_count!==x.records||s.league!==x.league)throw Error("Instantánea distinta del índice");snapshots.push(s)}catch(e){state.failed.push(x.id)}}));
  state.records=buildDirectory(snapshots,evidence);
  $("status").textContent="Cargados "+snapshots.length+"/"+configs.length+" clubes del índice archivado. No es un censo de las ligas ni acredita inscripción actual."+(state.failed.length?" Fuentes sin lectura: "+state.failed.join(", "):"");
  options($("club"),[["","Todos"],...[...new Map(state.records.map(p=>[p.clubId,p.club])).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es"))],"goa");
  options($("position"),[["","Todas"],...[...new Set(state.records.map(p=>p.position).filter(Boolean))].sort().map(p=>[p,p])]);
  options($("country"),[["","Todos"],...[...new Set(state.records.map(p=>p.fields.country?.value).filter(Boolean))].sort().map(p=>[p,p])]);
  kpis();$("apply").disabled=false;$("clear").disabled=false;apply();
 }catch(e){$("status").textContent="No se ha podido cargar el directorio: "+e.message}
}
$("apply").onclick=apply;$("clear").onclick=()=>{for(const id of ["club","query","position","country","height","age"])$(id).value="";apply()};
$("prev").onclick=()=>{state.page--;render()};$("next").onclick=()=>{state.page++;render()};init();
