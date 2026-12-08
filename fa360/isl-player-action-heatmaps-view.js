/* FOOTBALL ANALYSIS 360 - ISL 2026/27 individual on-ball action maps.
 * Seven documented matches, each a partial player-match sample.
 * Never infer player movements or season totals from these cells.
 */
(function(w){
"use strict";
const d=w.document, IDS=["194648","194658","194660","194661","194663","194669","194672"], URLS=IDS.map(id=>"./data/verified/isl-player-action-heatmaps-"+id+".json");
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
const aliases={scdelhi:"sportingclubdelhi",sportingclubdelhifc:"sportingclubdelhi"};
const clubKey=s=>aliases[norm(s)]||norm(s);
let documents=[],errors=[],teamName="",playerId="",matchId="",loaded=false;
function valid(x){
 if(!x||x.schema!=="fa360.isl.player-action-heatmaps-v1"||x.season!=="2026/27"||
 x.competition!=="IND_1_super-league"||!IDS.includes(x.isl_match_id)||
 x.grid?.frame!=="acting_ltr"||x.grid?.columns!==16||x.grid?.rows!==12||
 !Array.isArray(x.teams)||x.teams.length!==2)return false;
 let globalCount=0,playerCount=0;
 for(const t of x.teams){
  if(!Array.isArray(t.players)||t.players.length!==t.player_count)return false;
  const ids=new Set(),field=Array(192).fill(0);
  let count=0;
  for(const p of t.players){
   if(!p.pitchapi_player_id||ids.has(p.pitchapi_player_id)||!Array.isArray(p.cells))return false;
   ids.add(p.pitchapi_player_id);let n=0;const cells=new Set();
   for(const cell of p.cells){
    if(!Array.isArray(cell)||cell.length!==3)return false;
    const [cx,cy,v]=cell;
    if(![cx,cy,v].every(Number.isSafeInteger)||cx<0||cx>=16||cy<0||cy>=12||v<0||cells.has(cx+":"+cy))return false;
    cells.add(cx+":"+cy);n+=v;field[cy*16+cx]+=v;
   }
   if(n!==p.actions)return false;
   count+=n;
  }
  if(count!==t.team_actions)return false;
  playerCount+=t.players.length;globalCount+=count;
 }
 return globalCount===x.coverage?.documented_actions && playerCount===x.coverage?.players_with_grid;
}
function byId(id){return d.getElementById(id)}
function selectedTeam(){
 if(byId("competition")?.value!=="IND_1_super-league"||byId("team")?.dataset.season!=="2026/27")return "";
 return byId("team")?.value||"";
}
function paint(p){
 const holder=byId("fa360PlayerHeatPitch");if(!holder)return;
 holder.replaceChildren();
 const ns="http://www.w3.org/2000/svg";
 const el=(name,attrs={})=>{const e=d.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
 const svg=el("svg",{viewBox:"0 0 640 400",role:"img","aria-label":"Mapa de acciones con balón: "+p.name});
 svg.append(el("rect",{x:5,y:5,width:630,height:390,rx:9,fill:"#0b3541"}));
 const grid=Array(192).fill(0);for(const [x,y,v] of p.cells)grid[y*16+x]+=v;
 const maximum=Math.max(1,...grid);
 grid.forEach((v,i)=>{if(!v)return;svg.append(el("rect",{x:18+(i%16)*604/16,y:18+Math.floor(i/16)*364/12,width:604/16+.3,height:364/12+.3,fill:"#ffd46c",opacity:(.15+.8*v/maximum).toFixed(3)}))});
 const pitch=el("g",{stroke:"#dceae9","stroke-width":1.5,fill:"none"});
 [
 el("rect",{x:18,y:18,width:604,height:364}),
 el("line",{x1:320,y1:18,x2:320,y2:382}),
 el("circle",{cx:320,cy:200,r:52}),
 el("rect",{x:18,y:120,width:104,height:160}),
 el("rect",{x:518,y:120,width:104,height:160}),
 el("rect",{x:18,y:160,width:32,height:80}),
 el("rect",{x:590,y:160,width:32,height:80})
 ].forEach(x=>pitch.append(x));
 svg.append(pitch);holder.append(svg);
}
function render(){
 const container=byId("fa360IndividualHeat"),sel=byId("fa360PlayerHeatSelect");
 const matchSelect=byId("fa360PlayerHeatMatchSelect"),note=byId("fa360PlayerHeatStatus");
 if(!container||!sel||!matchSelect||!note)return;
 teamName=selectedTeam();
 const eligible=documents.filter(doc=>doc.teams.some(t=>clubKey(t.name)===clubKey(teamName)));
 const coverage=byId("fa360PlayerHeatCoverage");
 if(coverage){
  const count=documents.length, missing=IDS.length-count;
  const state=!loaded?"Cargando muestras":!count?"Carga no disponible":missing?"Carga parcial":"Carga completa";
  const issue=errors.length?" Archivos rechazados: "+errors.map(e=>e.id+" ("+e.reason+")").join("; ")+".":"";
  const clubMessage=!teamName?" Selecciona un club ISL.":eligible.length?
   " Club "+teamName+": "+eligible.length+" partido(s) con muestra individual.":
   " Club "+teamName+": "+(loaded&&missing?"sin muestra cargada; puede faltar un archivo.":"sin muestra individual disponible.") ;
  coverage.textContent=state+": "+count+"/"+IDS.length+" encuentros verificados."+clubMessage+issue;
 }
 // Limpiar toda seleccion al cambiar de club; nunca reutilizar mapas antiguos.
 if(sel.dataset.team!==teamName){playerId="";matchId="";sel.dataset.team=teamName}
 const option=(select,value,label)=>{const o=d.createElement("option");o.value=value;o.textContent=label;select.append(o)};
 sel.replaceChildren();option(sel,"","Selecciona un jugador");
 matchSelect.replaceChildren();
 if(!eligible.length){
  container.hidden=true;sel.disabled=true;matchSelect.disabled=true;
  byId("fa360PlayerHeatPitch").replaceChildren();
  note.textContent=!teamName?"Selecciona un equipo ISL 2026/27.":"Mapa individual N/D en los partidos cargados. Consulte el estado visible de cobertura.";
  return;
 }
 if(!eligible.some(doc=>doc.isl_match_id===matchId)){matchId=eligible[eligible.length-1].isl_match_id;playerId=""}
 const match=eligible.find(doc=>doc.isl_match_id===matchId);
 const team=match.teams.find(t=>clubKey(t.name)===clubKey(teamName));
 for(const item of eligible){
  option(matchSelect,item.isl_match_id,"Partido "+item.isl_match_id+" · "+item.match_date+" · "+item.teams.map(t=>t.name).join("–"));
 }
 matchSelect.value=matchId;matchSelect.disabled=eligible.length<2;
 const source=byId("fa360PlayerHeatSource");
 if(source){
  source.href="https://www.indiansuperleague.com/matchcentre/"+match.isl_match_id;
  source.textContent="Fuente: Matchcentre ISL "+match.isl_match_id+" · datos espaciales PitchAPI";
 }
 container.hidden=false;sel.disabled=false;
 for(const p of team.players)option(sel,p.pitchapi_player_id,(p.shirt_number??"—")+" · "+p.name);
 if(!team.players.some(p=>p.pitchapi_player_id===playerId))playerId="";
 sel.value=playerId;
 const player=team.players.find(p=>p.pitchapi_player_id===playerId);
 if(!player){
  byId("fa360PlayerHeatPitch").replaceChildren();
  note.textContent=team.name+" · partido "+match.isl_match_id+" · "+team.player_count+
   " jugadores documentados. Elige un jugador. Muestra de un encuentro, NO total de temporada.";
  return;
 }
 paint(player);
 note.textContent=player.name+" · dorsal "+(player.shirt_number??"N/D")+" · "+player.actions+
  " acciones con balón verificadas · "+match.teams.map(t=>t.name).join("–")+
  " · "+match.match_date+" · partido "+match.isl_match_id+
  ". NO representa desplazamientos sin balón ni totales de temporada.";
}
async function load(){
 const reads=await Promise.all(IDS.map(async (id,i)=>{
  try{
   const response=await w.fetch(URLS[i]+"?v=csu11-20261208", {cache:"no-store"});
   if(!response.ok)throw Error("HTTP "+response.status);
   const doc=await response.json();
   if(!valid(doc))throw Error("Integridad de celdas, IDs o totales no verificada");
   if(doc.isl_match_id!==id)throw Error("ID de partido distinto al solicitado: "+doc.isl_match_id);
   return {ok:true,id,doc};
  }catch(e){return {ok:false,id,reason:e.message}}
 }));
 const seen=new Set();
 documents=[];errors=[];
 for(const item of reads){
  if(!item.ok){errors.push({id:item.id,reason:item.reason});continue}
  if(seen.has(item.doc.isl_match_id)){
   errors.push({id:item.id,reason:"Partido duplicado"});continue;
  }
  seen.add(item.doc.isl_match_id);
  documents.push(item.doc);
 }
 loaded=true;
 render();
}
function init(){
 const root=byId("rivalVisualReport");if(!root)return;
 const coverage=d.createElement("p");coverage.id="fa360PlayerHeatCoverage";coverage.setAttribute("role","status");
 coverage.textContent="Cargando muestras individuales verificadas...";
 const section=d.createElement("section");section.id="fa360IndividualHeat";
 section.className="fa360-individual-heat";section.hidden=true;
 const h=d.createElement("h3");h.textContent="Mapa individual de acciones con balón · ISL 2026/27";
 const sub=d.createElement("p");sub.textContent="Muestras documentadas de siete encuentros de ISL 2026/27. Elige un partido y un jugador; no representan una temporada completa ni recorridos sin balón.";
 const matchLabel=d.createElement("label");matchLabel.textContent="PARTIDO CON DATOS VERIFICADOS";
 matchLabel.htmlFor="fa360PlayerHeatMatchSelect";
 const matchSelect=d.createElement("select");matchSelect.id="fa360PlayerHeatMatchSelect";matchSelect.disabled=true;
 const label=d.createElement("label");label.textContent="JUGADOR · ACCIONES CON BALÓN";
 label.htmlFor="fa360PlayerHeatSelect";
 const select=d.createElement("select");select.id="fa360PlayerHeatSelect";select.disabled=true;
 const box=d.createElement("div");box.id="fa360PlayerHeatPitch";box.className="rival-pitch-box";
 const status=d.createElement("p");status.id="fa360PlayerHeatStatus";status.setAttribute("role","status");
 const link=d.createElement("a");link.id="fa360PlayerHeatSource";link.target="_blank";
 link.rel="noopener noreferrer";link.textContent="Fuente: Matchcentre ISL · datos espaciales PitchAPI";
 section.append(h,sub,matchLabel,matchSelect,label,select,box,status,link);
 const grid=root.querySelector(".rival-visual-grid");
 if(grid){grid.after(coverage);coverage.after(section)}else root.append(coverage,section);
 matchSelect.addEventListener("change",()=>{matchId=matchSelect.value;playerId="";render()});
 select.addEventListener("change",()=>{playerId=select.value;render()});
 byId("team")?.addEventListener("change",render);
 byId("competition")?.addEventListener("change",render);
 render();
 load();
}
w.FA360PlayerHeatmaps=Object.freeze({render,valid,reload:load});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
