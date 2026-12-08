/* FOOTBALL ANALYSIS 360 - ISL 2026/27 individual on-ball action maps.
 * Coverage limited to two documented matches: 194658 and 194669.
 * Never infer player movements or season totals from these cells.
 */
(function(w){
"use strict";
const d=w.document, FILES=["194658","194669"].map(id=>({id,url:"./data/verified/isl-player-action-heatmaps-"+id+".json"}));
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
let data=[],error="",teamName="",playerId="",matchId="";
function valid(x){
 if(!x||x.schema!=="fa360.isl.player-action-heatmaps-v1"||x.season!=="2026/27"||
 x.competition!=="IND_1_super-league"||!FILES.some(f=>f.id===x.isl_match_id)||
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
 const container=byId("fa360IndividualHeat"),sel=byId("fa360PlayerHeatSelect"),note=byId("fa360PlayerHeatStatus");
 if(!container||!sel||!note)return;
 teamName=selectedTeam();
 const record=data.find(x=>x.teams.some(t=>norm(t.name)===norm(teamName)));
 const team=record?.teams.find(t=>norm(t.name)===norm(teamName));
 matchId=record?.isl_match_id||"";
 // Always clear stale player selection when the club changes.
 if(sel.dataset.team!==teamName){playerId="";sel.dataset.team=teamName}
 sel.replaceChildren();
 const option=(value,label)=>{const o=d.createElement("option");o.value=value;o.textContent=label;sel.append(o)};
 option("","Selecciona un jugador");
 if(!team){
  container.hidden=true;
  sel.disabled=true;byId("fa360PlayerHeatPitch").replaceChildren();
  note.textContent=!teamName?"Selecciona un equipo ISL 2026/27.":error||"Mapa individual: N/D. Solo existen muestras para Mohun Bagan, Odisha, FC Goa y Kerala Blasters.";
  return;
 }
 container.hidden=false;
 const sourceLink=byId("fa360PlayerHeatSource");
 if(sourceLink)sourceLink.href="https://www.indiansuperleague.com/matchcentre/"+matchId;
 for(const p of team.players){option(p.pitchapi_player_id,(p.shirt_number??"—")+" · "+p.name)}
 sel.disabled=false;
 if(!team.players.some(p=>p.pitchapi_player_id===playerId))playerId="";
 sel.value=playerId;
 const player=team.players.find(p=>p.pitchapi_player_id===playerId);
 if(!player){byId("fa360PlayerHeatPitch").replaceChildren();note.textContent=team.name+" · partido "+matchId+" · "+team.player_count+" jugadores disponibles. Elige un jugador para mostrar sus acciones.";return}
 paint(player);
 note.textContent=player.name+" · dorsal "+(player.shirt_number??"N/D")+" · "+player.actions+
 " acciones con balón verificadas · "+(matchId==="194658"?"Mohun Bagan–Odisha, 05/11/2026":"FC Goa–Kerala Blasters, 29/11/2026")+" · partido "+matchId+". NO representa desplazamientos sin balón ni totales de temporada.";
}
async function load(){
 data=[];const failures=[];
 for(const file of FILES){
  try{
   const response=await w.fetch(file.url+"?v=csu10-20261208",{cache:"no-store"});
   if(!response.ok)throw Error("HTTP "+response.status);
   const payload=await response.json();
   if(payload.isl_match_id!==file.id||!valid(payload))throw Error("integridad no verificada");
   data.push(payload);
  }catch(e){failures.push(file.id+": "+e.message)}
 }
 error=failures.length?"Cobertura parcial: "+failures.join(" · "):"";
 render();
}

function init(){
 const root=byId("rivalVisualReport");if(!root)return;
 const section=d.createElement("section");section.id="fa360IndividualHeat";section.className="fa360-individual-heat";section.hidden=true;
 const h=d.createElement("h3");h.textContent="Mapa individual de acciones con balón · ISL 2026/27";
 const sub=d.createElement("p");sub.textContent="Muestras reales Mohun Bagan–Odisha y Goa–Kerala (2026/27); cada jugador corresponde a un único partido documentado. No son recorridos ni posiciones sin balón.";
 const label=d.createElement("label");label.textContent="JUGADOR · MUESTRA DEL PARTIDO";label.htmlFor="fa360PlayerHeatSelect";
 const select=d.createElement("select");select.id="fa360PlayerHeatSelect";select.disabled=true;
 const box=d.createElement("div");box.id="fa360PlayerHeatPitch";box.className="rival-pitch-box";
 const status=d.createElement("p");status.id="fa360PlayerHeatStatus";status.setAttribute("role","status");
 const link=d.createElement("a");link.id="fa360PlayerHeatSource";link.href="https://www.indiansuperleague.com/";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Fuente: Matchcentre ISL y datos espaciales PitchAPI. Partido 194658 o 194669 según club.";
 section.append(h,sub,label,select,box,status,link);
 const grid=root.querySelector(".rival-visual-grid");
 if(grid)grid.after(section);else root.append(section);
 select.addEventListener("change",()=>{playerId=select.value;render()});
 byId("team")?.addEventListener("change",render);
 byId("competition")?.addEventListener("change",render);
 load();
}
w.FA360PlayerHeatmaps=Object.freeze({render,valid});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
