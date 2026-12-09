/* FOOTBALL ANALYSIS 360 - ISL 2026/27 individual on-ball action maps.
 * Two audited match samples: Mohun Bagan - Odisha (194658) and Goa - Kerala (194669).
 * One match per club; never infer movements, passes or season totals from cells.
 */
(function(w){
"use strict";
const d=w.document;
const SAMPLES=Object.freeze([
 {id:"194658",url:"./data/verified/isl-player-action-heatmaps-194658.json"},
 {id:"194669",url:"./data/verified/isl-player-action-heatmaps-194669.json"}
]);
const norm=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
let datasets=[],error="",teamName="",playerId="",comparisonPlayerId="";
function valid(x){
 if(!x||x.schema!=="fa360.isl.player-action-heatmaps-v1"||x.season!=="2026/27"||
 x.competition!=="IND_1_super-league"||!SAMPLES.some(s=>s.id===String(x.isl_match_id))||
 x.source?.provider!=="PitchAPI"||x.measurement!=="documented_on_ball_actions"||
 x.coverage?.matches!==1||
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
function maxCellCount(p){return Math.max(1,...p.cells.map(c=>c[2]))}
function paint(p,holderId="fa360PlayerHeatPitch",sharedMaximum=null){
 const holder=byId(holderId);if(!holder)return;
 holder.replaceChildren();
 const ns="http://www.w3.org/2000/svg";
 const el=(name,attrs={})=>{const e=d.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));return e};
 const svg=el("svg",{viewBox:"0 0 640 400",role:"img","aria-label":"Mapa de acciones con balón: "+p.name});
 svg.append(el("rect",{x:5,y:5,width:630,height:390,rx:9,fill:"#0b3541"}));
 const grid=Array(192).fill(0);for(const [x,y,v] of p.cells)grid[y*16+x]+=v;
 const maximum=sharedMaximum??Math.max(1,...grid);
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
/* Distribución transversal de las acciones con balón: 3 franjas del mismo
   partido, expresadas como proporción de las acciones documentadas, nunca
   como tiempo ocupado ni indicador de rendimiento superior. */
function actionZones(player){
 const counts=[0,0,0];
 for(const [x,y,n] of player.cells)counts[Math.min(2,Math.floor(y/4))]+=n;
 const total=counts.reduce((a,b)=>a+b,0);
 return {counts,total,percent:counts.map(v=>total?100*v/total:0)};
}
function renderComparison(doc,team,player){
 const root=byId("fa360PlayerHeatComparison"),sel=byId("fa360PlayerHeatCompareSelect"),
  panel=byId("fa360PlayerHeatComparePanel"),msg=byId("fa360PlayerHeatCompareStatus"),
  pitch=byId("fa360PlayerHeatPitchB");
 if(!root||!sel||!panel||!pitch||!msg)return;
 root.hidden=!team||!player;panel.hidden=true;
 if(!team||!player){comparisonPlayerId="";pitch.replaceChildren();return;}
 sel.replaceChildren();
 const empty=d.createElement("option");empty.value="";empty.textContent="Selecciona segundo jugador";sel.add(empty);
 for(const p of team.players){
  if(p.pitchapi_player_id===player.pitchapi_player_id)continue;
  const opt=d.createElement("option");opt.value=p.pitchapi_player_id;
  opt.textContent=(p.shirt_number??"—")+" · "+p.name;sel.add(opt);
 }
 const opponent=team.players.find(p=>p.pitchapi_player_id===comparisonPlayerId&&p.pitchapi_player_id!==player.pitchapi_player_id);
 if(!opponent){comparisonPlayerId="";sel.value="";pitch.replaceChildren();msg.textContent="Elige un segundo futbolista del mismo club y partido para comparar dónde se registran sus acciones con balón.";return;}
 sel.value=comparisonPlayerId;panel.hidden=false;
 const sharedMaximum=Math.max(maxCellCount(player),maxCellCount(opponent));
 paint(player,"fa360PlayerHeatPitch",sharedMaximum);
 paint(opponent,"fa360PlayerHeatPitchB",sharedMaximum);
 const first=actionZones(player),second=actionZones(opponent);
 const table=byId("fa360PlayerHeatCompareTable");table.replaceChildren();
 const caption=d.createElement("caption");
 caption.textContent=doc.isl_match_id+" · "+team.name+" · porcentajes dentro de las acciones de cada jugador";
 table.append(caption);
 const head=d.createElement("tr");for(const label of ["Franja",""+player.name,""+opponent.name]){
  const cell=d.createElement("th");cell.textContent=label;head.append(cell);
 }table.append(head);
 for(let i=0;i<3;i++){
  const row=d.createElement("tr"),labels=["Banda izquierda","Carril central","Banda derecha"];
  for(const value of [labels[i],first.percent[i].toLocaleString("es-ES",{maximumFractionDigits:1})+" %",second.percent[i].toLocaleString("es-ES",{maximumFractionDigits:1})+" %"]){
   const cell=d.createElement("td");cell.textContent=value;row.append(cell);
  }table.append(row);
 }
 const total=d.createElement("tr");
 for(const val of ["Acciones documentadas",String(first.total),String(second.total)]){
  const cell=d.createElement("td");cell.textContent=val;total.append(cell);
 }table.append(total);
 msg.textContent="Mismo partido "+doc.isl_match_id+". ESCALA COMÚN en ambos mapas: máxima intensidad de celda = "+sharedMaximum+" acciones con balón; mismo color significa el mismo número de acciones por celda. Distribuciones porcentuales por jugador en la tabla. Sin minutos individuales comparables ni equivalencia posicional acreditada: no constituyen ranking, valoración de rendimiento ni comparativa entre temporadas.";
}
function render(){
 const container=byId("fa360IndividualHeat"),sel=byId("fa360PlayerHeatSelect"),note=byId("fa360PlayerHeatStatus");
 if(!container||!sel||!note)return;
 teamName=selectedTeam();
 const located=datasets.map(doc=>({doc,team:doc.teams.find(t=>norm(t.name)===norm(teamName))})).find(x=>x.team);
 const team=located?.team,doc=located?.doc;
 // Clear stale player selection on a club OR match change, never inherit players.
 if(sel.dataset.team!==teamName||sel.dataset.matchId!==(doc?.isl_match_id||"")){
  playerId="";comparisonPlayerId="";sel.dataset.team=teamName;sel.dataset.matchId=doc?.isl_match_id||"";
 }
 sel.replaceChildren();
 const option=(value,label)=>{const o=d.createElement("option");o.value=value;o.textContent=label;sel.append(o)};
 option("","Selecciona un jugador");
 if(!team){
  container.hidden=true;
  sel.disabled=true;byId("fa360PlayerHeatPitch").replaceChildren();
  note.textContent=!teamName?"Selecciona un equipo ISL 2026/27.":error||"Mapa individual: N/D. Los dos partidos documentados solo cubren Mohun Bagan, Odisha, FC Goa y Kerala Blasters.";
  renderComparison(null,null,null);
  return;
 }
 container.hidden=false;
 const date=String(doc.match_date||"").replace(/^(\d{4})-(\d{2})-(\d{2})$/,"$3/$2/$1");
 const fixture=doc.teams.map(t=>t.name).join("–");
 const sub=byId("fa360PlayerHeatSubtitle");
 if(sub)sub.textContent="Muestra real del partido "+fixture+" ("+date+"). Un jugador y un partido; no son recorridos ni posiciones sin balón.";
 const fieldLabel=byId("fa360PlayerHeatLabel");
 if(fieldLabel)fieldLabel.textContent="JUGADOR · PARTIDO "+doc.isl_match_id;
 const sourceLink=byId("fa360PlayerHeatSource");
 if(sourceLink){sourceLink.href="https://www.indiansuperleague.com/matchcentre/"+doc.isl_match_id;
  sourceLink.textContent="Fuente: Matchcentre ISL "+doc.isl_match_id+" · datos espaciales PitchAPI";}
 for(const p of team.players){option(p.pitchapi_player_id,(p.shirt_number??"—")+" · "+p.name)}
 sel.disabled=false;
 if(!team.players.some(p=>p.pitchapi_player_id===playerId))playerId="";
 sel.value=playerId;
 const player=team.players.find(p=>p.pitchapi_player_id===playerId);
 if(!player){byId("fa360PlayerHeatPitch").replaceChildren();note.textContent=team.name+" · partido "+doc.isl_match_id+" · "+team.player_count+" jugadores disponibles. Elige un jugador para mostrar sus acciones.";renderComparison(doc,team,null);return}
 paint(player);
 note.textContent=player.name+" · dorsal "+(player.shirt_number??"N/D")+" · "+player.actions+
 " acciones con balón verificadas · "+fixture+", "+date+" · partido "+doc.isl_match_id+". NO representa desplazamientos sin balón ni totales de temporada.";
 renderComparison(doc,team,player);
}
async function load(){
 const outcome=await Promise.allSettled(SAMPLES.map(async sample=>{
  const response=await w.fetch(sample.url+"?v=csu12-20261209",{cache:"no-store"});
  if(!response.ok)throw Error("HTTP "+response.status+" "+sample.id);
  const x=await response.json();
  if(String(x.isl_match_id)!==sample.id||!valid(x))throw Error("Integridad de cuadrículas, IDs, temporada o totales sin verificar: "+sample.id);
  return x;
 }));
 datasets=outcome.filter(r=>r.status==="fulfilled").map(r=>r.value);
 error=outcome.filter(r=>r.status==="rejected").map(r=>String(r.reason?.message||r.reason)).join(" · ");
 render();
}
function init(){
 const root=byId("rivalVisualReport");if(!root)return;
 const section=d.createElement("section");section.id="fa360IndividualHeat";section.className="fa360-individual-heat";section.hidden=true;
 const h=d.createElement("h3");h.textContent="Mapa individual de acciones con balón · ISL 2026/27";
 const sub=d.createElement("p");sub.id="fa360PlayerHeatSubtitle";
 sub.textContent="Dos partidos documentados de 2026/27: Mohun–Odisha y Goa–Kerala. Un jugador y un partido por mapa.";
 const label=d.createElement("label");label.id="fa360PlayerHeatLabel";label.textContent="JUGADOR · PARTIDO DOCUMENTADO";label.htmlFor="fa360PlayerHeatSelect";
 const select=d.createElement("select");select.id="fa360PlayerHeatSelect";select.disabled=true;
 const box=d.createElement("div");box.id="fa360PlayerHeatPitch";box.className="rival-pitch-box";
 const status=d.createElement("p");status.id="fa360PlayerHeatStatus";status.setAttribute("role","status");
 const link=d.createElement("a");link.id="fa360PlayerHeatSource";link.href="https://www.indiansuperleague.com/";link.target="_blank";link.rel="noopener noreferrer";link.textContent="Fuente: Matchcentre ISL · datos espaciales PitchAPI";
 const compare=d.createElement("section");compare.id="fa360PlayerHeatComparison";compare.className="fa360-player-compare";compare.hidden=true;
 const compareH=d.createElement("h4");compareH.textContent="Comparación espacial individual · mismo partido";
 const compareLabel=d.createElement("label");compareLabel.textContent="SEGUNDO JUGADOR · MISMO CLUB Y PARTIDO";compareLabel.htmlFor="fa360PlayerHeatCompareSelect";
 const compareSelect=d.createElement("select");compareSelect.id="fa360PlayerHeatCompareSelect";
 const pairPanel=d.createElement("div");pairPanel.id="fa360PlayerHeatComparePanel";pairPanel.hidden=true;
 const pairTitle=d.createElement("p");pairTitle.textContent="Mapa del segundo jugador · distribución de acciones con balón";
 const pairBox=d.createElement("div");pairBox.id="fa360PlayerHeatPitchB";pairBox.className="rival-pitch-box";
 const table=d.createElement("table");table.id="fa360PlayerHeatCompareTable";
 const comparisonStatus=d.createElement("p");comparisonStatus.id="fa360PlayerHeatCompareStatus";comparisonStatus.setAttribute("role","status");
 pairPanel.append(pairTitle,pairBox,table);
 compare.append(compareH,compareLabel,compareSelect,pairPanel,comparisonStatus);
 section.append(h,sub,label,select,box,status,compare,link);
 const grid=root.querySelector(".rival-visual-grid");
 if(grid)grid.after(section);else root.append(section);
 select.addEventListener("change",()=>{playerId=select.value;comparisonPlayerId="";render()});
 compareSelect.addEventListener("change",()=>{comparisonPlayerId=compareSelect.value;render()});
 byId("team")?.addEventListener("change",render);
 byId("competition")?.addEventListener("change",render);
 load();
}
w.FA360PlayerHeatmaps=Object.freeze({render,valid,actionZones,maxCellCount});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
