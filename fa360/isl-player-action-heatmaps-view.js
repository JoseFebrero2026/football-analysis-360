/* FOOTBALL ANALYSIS 360 - ISL 2026/27 individual on-ball action maps.
 * Reviewed samples are discovered through a validated catalog. Every map and
 * comparison belongs to one explicitly identified match, never a season total.
 */
(function(w){
"use strict";
const d=w.document;
const CATALOG="./data/verified/isl-player-map-catalog.json";
let contract=w.FA360PlayerMapCatalog||null,contractPending=null,catalog=null,catalogError="",catalogLoading=false,catalogVersion=0;
let teamName="",matchId="",playerId="",comparisonPlayerId="",evidence=null,evidenceError="",evidenceLoading=false,evidenceVersion=0,controller=null;
let reportModules=null,reportPending=false;
const cache=new Map();
async function getContract(){
 if(contract)return contract;
 if(!contractPending)contractPending=import("./isl-player-map-catalog.js?v=20261210-player-map-coverage").then(module=>(contract=module)).catch(error=>{contractPending=null;throw error});
 return contractPending;
}
// Without an entry this preserves the historical structural helper. The UI
// always verifies the exact catalog entry and the original file's SHA256.
function valid(doc,entry){
 try{if(!contract)return false;entry?contract.validatePlayerMapEvidence(doc,entry):contract.validatePlayerMapStructure(doc);return true}catch{return false}
}
function byId(id){return d.getElementById(id)}
function selectedTeam(){
 if(byId("competition")?.value!=="IND_1_super-league"||byId("competition")?.disabled||byId("team")?.dataset.season!=="2026/27"||byId("team")?.disabled)return "";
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
 grid.forEach((v,i)=>{if(!v)return;svg.append(el("rect",{x:18+(i%16)*604/16,y:18+(11-Math.floor(i/16))*364/12,width:604/16+.3,height:364/12+.3,fill:"#ffd46c",opacity:(.15+.8*v/maximum).toFixed(3)}))});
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
 for(const [x,y,n] of player.cells)counts[2-Math.min(2,Math.floor(y/4))]+=n;
 const total=counts.reduce((a,b)=>a+b,0);
 return {counts,total,percent:counts.map(v=>total?100*v/total:0)};
}
function currentReportInput(){
 if(!catalog||!contract||catalogLoading||catalogError||!evidence||evidenceLoading||evidenceError||selectedTeam()!==teamName)return null;
 const entry=catalog.matches.find(item=>item.id===matchId);
 if(!entry||evidence.isl_match_id!==entry.id)return null;
 const identity=contract.playerMapTeam(entry,teamName);
 const team=evidence.teams.find(item=>item.pitchapi_team_id===identity?.id);
 if(!team||!playerId||!comparisonPlayerId||playerId===comparisonPlayerId||![playerId,comparisonPlayerId].every(id=>team.players.some(player=>player.pitchapi_player_id===id)))return null;
 return {catalog,evidence,team:teamName,playerIds:[playerId,comparisonPlayerId]};
}
function syncReportAction(){const button=byId("fa360PlayerHeatReport");if(button)button.disabled=reportPending||!currentReportInput()}
function restoreReportFocus(){
 syncReportAction();
 const target=["fa360PlayerHeatReport","fa360PlayerHeatMatchSelect","fa360PlayerHeatSelect","team","competition"].map(byId).find(control=>control&&!control.disabled&&control.getClientRects().length);
 target?.focus({preventScroll:true});
}
async function prepareReport(){
 if(reportPending)return;
 const status=byId("fa360PlayerHeatReportStatus");
 const input=currentReportInput();if(!input){syncReportAction();return}
 // Capture the selection before loading the report code. A later change of
 // club or match must never alter the comparison the user asked to export.
 let captured;
 try{
  const entry=input.catalog.matches.find(item=>item.id===matchId);
  contract.validatePlayerMapEvidence(input.evidence,entry);
  captured=JSON.parse(JSON.stringify({...input,generatedAt:new Date().toISOString()}));
 }catch(error){if(status)status.textContent="Informe N/D. "+String(error?.message||error);return}
 reportPending=true;syncReportAction();if(status)status.textContent="Preparando la vista previa de la comparación…";
 try{
  if(!reportModules)reportModules=Promise.all([
   import("./isl-player-map-report.js?v=20261210-map-report"),
   import("./isl-player-map-report-view.js?v=20261210-map-report")
  ]).catch(error=>{reportModules=null;throw error});
  const [model,view]=await reportModules;
  view.openPlayerMapReport(model.buildPlayerMapReport(captured),{doc:d,onClose:restoreReportFocus});
  if(status)status.textContent="";
 }catch(error){if(status)status.textContent="No se pudo preparar el informe. "+String(error?.message||error)+". Puedes volver a intentarlo."}
 finally{reportPending=false;syncReportAction()}
}
function renderComparison(doc,team,player){
 const root=byId("fa360PlayerHeatComparison"),sel=byId("fa360PlayerHeatCompareSelect"),
  panel=byId("fa360PlayerHeatComparePanel"),msg=byId("fa360PlayerHeatCompareStatus"),
  pitch=byId("fa360PlayerHeatPitchB");
 if(!root||!sel||!panel||!pitch||!msg)return;
 const reportButton=byId("fa360PlayerHeatReport"),reportStatus=byId("fa360PlayerHeatReportStatus");
 if(reportButton)reportButton.disabled=true;if(reportStatus&&!reportPending)reportStatus.textContent="";
 const table=byId("fa360PlayerHeatCompareTable");
 root.hidden=!team||!player;panel.hidden=true;sel.disabled=!team||!player;
 pitch.replaceChildren();if(table)table.replaceChildren();msg.textContent="";sel.replaceChildren();
 if(!team||!player){comparisonPlayerId="";sel.value="";return;}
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
 table.replaceChildren();
 const caption=d.createElement("caption");
 caption.textContent=doc.isl_match_id+" · "+team.name+" · porcentajes dentro de las acciones de cada jugador";
 table.append(caption);
 const head=d.createElement("tr");for(const label of ["Franja",""+player.name,""+opponent.name]){
  const cell=d.createElement("th");cell.textContent=label;head.append(cell);
 }table.append(head);
 for(let i=0;i<3;i++){
  const row=d.createElement("tr"),labels=["Banda izquierda","Carril central","Banda derecha"];
  for(const value of [labels[i],first.total?first.percent[i].toLocaleString("es-ES",{maximumFractionDigits:1})+" %":"N/D",second.total?second.percent[i].toLocaleString("es-ES",{maximumFractionDigits:1})+" %":"N/D"]){
   const cell=d.createElement("td");cell.textContent=value;row.append(cell);
  }table.append(row);
 }
 const total=d.createElement("tr");
 for(const val of ["Acciones documentadas",String(first.total),String(second.total)]){
  const cell=d.createElement("td");cell.textContent=val;total.append(cell);
 }table.append(total);
 msg.textContent="Mismo partido "+doc.isl_match_id+". ESCALA COMÚN en ambos mapas: máxima intensidad de celda = "+sharedMaximum+" acciones con balón; mismo color significa el mismo número de acciones por celda. Distribuciones porcentuales por jugador en la tabla. Sin minutos individuales comparables ni equivalencia posicional acreditada: no constituyen ranking, valoración de rendimiento ni comparativa entre temporadas.";
 syncReportAction();
}
function addOption(select,value,label){const option=d.createElement("option");option.value=value;option.textContent=label;select.append(option)}
const dateLabel=value=>value.replace(/^(\d{4})-(\d{2})-(\d{2})$/,"$3/$2/$1");
const entryLabel=entry=>dateLabel(entry.date)+" · "+entry.home+"–"+entry.away+" · ISL "+entry.id;
function resetEvidence(){
 ++evidenceVersion;controller?.abort();controller=null;
 evidence=null;evidenceError="";evidenceLoading=false;playerId="";comparisonPlayerId="";
 const host=byId("fa360IndividualHeat");if(host)delete host.dataset.matchId;
 const select=byId("fa360PlayerHeatSelect");
 if(select){select.replaceChildren();addOption(select,"","Selecciona un jugador");select.value="";select.disabled=true;select.dataset.team=teamName;select.dataset.matchId=""}
 byId("fa360PlayerHeatPitch")?.replaceChildren();renderComparison(null,null,null);
 const source=byId("fa360PlayerHeatSource");if(source){source.hidden=true;source.removeAttribute("href");source.textContent=""}
 const retry=byId("fa360PlayerHeatRetry");if(retry)retry.hidden=true;
 const label=byId("fa360PlayerHeatLabel");if(label)label.textContent="JUGADOR · PARTIDO DOCUMENTADO";
}
function render(){
 const container=byId("fa360IndividualHeat"),sel=byId("fa360PlayerHeatSelect"),note=byId("fa360PlayerHeatStatus"),matches=byId("fa360PlayerHeatMatchSelect"),sub=byId("fa360PlayerHeatSubtitle"),retry=byId("fa360PlayerHeatRetry");
 if(!container||!sel||!note||!matches)return;
 const selected=selectedTeam();
 if(teamName!==selected){teamName=selected;matchId="";resetEvidence()}
 const quick=byId("playerMapsQuickAccess");if(quick)quick.hidden=!teamName;
 container.hidden=!teamName;retry.hidden=true;matches.replaceChildren();matches.disabled=true;
 if(!teamName){
  addOption(matches,"","Selecciona un equipo ISL 2026/27");
  note.textContent="Mapa individual: N/D. Selecciona un equipo ISL 2026/27.";
  sub.textContent="Un jugador y un partido por mapa. No son recorridos ni posiciones sin balón.";return;
 }
 if(!catalog){
  addOption(matches,"","Catálogo de partidos no disponible");
  note.textContent=catalogLoading?"Consultando los partidos con mapas individuales revisados…":"Mapa individual: N/D. "+(catalogError||"No se ha podido consultar el catálogo.");
  sub.textContent="Cada mapa pertenece a un partido documentado. Minutos individuales: N/D.";
  retry.hidden=!catalogError;return;
 }
 const entries=contract.playerMapEntriesForTeam(catalog,teamName);
 if(matchId&&!entries.some(entry=>entry.id===matchId)){matchId="";resetEvidence()}
 if(entries.length===1&&!matchId)matchId=entries[0].id;
 if(entries.length!==1)addOption(matches,"",entries.length?"Selecciona un partido":"No hay muestra disponible");
 for(const entry of entries)addOption(matches,entry.id,entryLabel(entry));
 matches.value=matchId;matches.disabled=entries.length<=1;
 if(!entries.length){
  note.textContent="Mapa individual: N/D. No hay un archivo de partido validado para este equipo en el catálogo.";
  sub.textContent="No se sustituyen los datos de este equipo por muestras de otros clubes.";return;
 }
 const entry=entries.find(item=>item.id===matchId);
 if(!entry){
  note.textContent=entries.length+" partidos documentados de este equipo. Elige un partido antes de seleccionar jugadores; sus acciones no se agregan.";
  sub.textContent="Cada muestra conserva su fecha, rival y jugadores. Minutos individuales: N/D.";return;
 }
 sub.textContent="Muestra real del partido "+entry.home+"–"+entry.away+" ("+dateLabel(entry.date)+"). Un jugador y un partido; no son recorridos ni posiciones sin balón.";
 if(!evidence){
  if(evidenceError){note.textContent="Mapa individual: N/D. "+evidenceError;retry.hidden=false;return}
  note.textContent="Comprobando los mapas del partido "+entry.id+" y sus identidades…";
  if(!evidenceLoading)void loadEvidence(entry);
  return;
 }
 const identity=contract.playerMapTeam(entry,teamName),team=evidence.teams.find(item=>item.pitchapi_team_id===identity?.id),doc=evidence;
 if(!team){resetEvidence();evidenceError="El equipo elegido no está vinculado por ID a la muestra.";render();return}
 container.dataset.matchId=entry.id;sel.dataset.team=teamName;sel.dataset.matchId=entry.id;
 sel.replaceChildren();addOption(sel,"","Selecciona un jugador");
 for(const player of team.players)addOption(sel,player.pitchapi_player_id,(player.shirt_number??"—")+" · "+player.name);
 sel.disabled=false;
 if(!team.players.some(player=>player.pitchapi_player_id===playerId))playerId="";
 sel.value=playerId;
 byId("fa360PlayerHeatLabel").textContent="JUGADOR · PARTIDO "+entry.id;
 const source=byId("fa360PlayerHeatSource");source.hidden=false;source.href=entry.provenance.sourceUrl;
 source.textContent="Fuente: Matchcentre ISL "+entry.id+" · datos espaciales PitchAPI · revisión "+dateLabel(entry.provenance.reviewedOn);
 const player=team.players.find(item=>item.pitchapi_player_id===playerId);
 if(!player){
  byId("fa360PlayerHeatPitch").replaceChildren();
  note.textContent=identity.name+" · partido "+entry.id+" · "+team.player_count+" jugadores disponibles. Elige un jugador para mostrar sus acciones. Minutos individuales: N/D.";
  renderComparison(doc,team,null);return;
 }
 paint(player);
 note.textContent=player.name+" · dorsal "+(player.shirt_number??"N/D")+" · "+player.actions+
  " acciones con balón verificadas · "+entry.home+"–"+entry.away+", "+dateLabel(entry.date)+" · partido "+entry.id+
  ". Minutos individuales: N/D. NO representa desplazamientos sin balón ni totales de temporada.";
 renderComparison(doc,team,player);
}
async function loadEvidence(entry){
 const version=++evidenceVersion,key=entry.path+"#"+entry.sha256;
 evidenceLoading=true;evidenceError="";
 const localController=new AbortController();controller=localController;
 try{
  let doc=cache.get(key);
  if(!doc){
   const response=await w.fetch(entry.path,{cache:"no-store",signal:localController.signal});
   if(!response.ok)throw Error("No se pudo consultar la fuente del partido "+entry.id+" (HTTP "+response.status+").");
   const bytes=new Uint8Array(await response.arrayBuffer());
   if(!w.crypto?.subtle)throw Error("El navegador no permite comprobar la integridad del archivo.");
   const digest=[...new Uint8Array(await w.crypto.subtle.digest("SHA-256",bytes))].map(value=>value.toString(16).padStart(2,"0")).join("");
   if(digest!==entry.sha256)throw Error("La huella del archivo del partido "+entry.id+" no coincide con la muestra revisada.");
   doc=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));
   contract.validatePlayerMapEvidence(doc,entry);
  }
  if(version!==evidenceVersion||selectedTeam()!==teamName||matchId!==entry.id)return;
  // A reused SHA still has to match the currently reviewed metadata.
  contract.validatePlayerMapEvidence(doc,entry);cache.set(key,doc);evidence=doc;
 }catch(error){
  if(version!==evidenceVersion)return;
  evidence=null;evidenceError=String(error?.message||error);
 }finally{
  if(version===evidenceVersion){evidenceLoading=false;controller=null;render()}
 }
}
async function loadCatalog(){
 const version=++catalogVersion;catalog=null;catalogError="";catalogLoading=true;resetEvidence();render();
 try{
  const api=await getContract(),response=await w.fetch(CATALOG,{cache:"no-store"});
  if(!response.ok)throw Error("No se pudo consultar el catálogo (HTTP "+response.status+").");
  const next=api.validatePlayerMapCatalog(await response.json());
  if(version!==catalogVersion)return;
  catalog=next;
 }catch(error){if(version===catalogVersion)catalogError=String(error?.message||error)}
 finally{if(version===catalogVersion){catalogLoading=false;render()}}
}
function refresh(){cache.clear();return loadCatalog()}
function init(){
 const root=byId("rivalVisualReport");if(!root||byId("fa360IndividualHeat"))return;
 const section=d.createElement("section");section.id="fa360IndividualHeat";section.className="fa360-individual-heat";section.hidden=true;
 const h=d.createElement("h3");h.textContent="Mapa individual de acciones con balón · ISL 2026/27";
 const sub=d.createElement("p");sub.id="fa360PlayerHeatSubtitle";
 sub.textContent="Muestras de partidos documentados de 2026/27. Un jugador y un partido por mapa.";
 const matchLabel=d.createElement("label");matchLabel.id="fa360PlayerHeatMatchLabel";matchLabel.textContent="PARTIDO DOCUMENTADO";matchLabel.htmlFor="fa360PlayerHeatMatchSelect";
 const matchSelect=d.createElement("select");matchSelect.id="fa360PlayerHeatMatchSelect";matchSelect.disabled=true;
 const label=d.createElement("label");label.id="fa360PlayerHeatLabel";label.textContent="JUGADOR · PARTIDO DOCUMENTADO";label.htmlFor="fa360PlayerHeatSelect";
 const select=d.createElement("select");select.id="fa360PlayerHeatSelect";select.disabled=true;
 const box=d.createElement("div");box.id="fa360PlayerHeatPitch";box.className="rival-pitch-box";
 const status=d.createElement("p");status.id="fa360PlayerHeatStatus";status.setAttribute("role","status");
 const retry=d.createElement("button");retry.id="fa360PlayerHeatRetry";retry.type="button";retry.textContent="Volver a consultar mapas";retry.hidden=true;
 const link=d.createElement("a");link.id="fa360PlayerHeatSource";link.hidden=true;link.target="_blank";link.rel="noopener noreferrer";
 const compare=d.createElement("section");compare.id="fa360PlayerHeatComparison";compare.className="fa360-player-compare";compare.hidden=true;
 const compareH=d.createElement("h4");compareH.textContent="Comparación espacial individual · mismo partido";
 const compareLabel=d.createElement("label");compareLabel.textContent="SEGUNDO JUGADOR · MISMO CLUB Y PARTIDO";compareLabel.htmlFor="fa360PlayerHeatCompareSelect";
 const compareSelect=d.createElement("select");compareSelect.id="fa360PlayerHeatCompareSelect";compareSelect.disabled=true;
 const pairPanel=d.createElement("div");pairPanel.id="fa360PlayerHeatComparePanel";pairPanel.hidden=true;
 const pairTitle=d.createElement("p");pairTitle.textContent="Mapa del segundo jugador · distribución de acciones con balón";
 const pairBox=d.createElement("div");pairBox.id="fa360PlayerHeatPitchB";pairBox.className="rival-pitch-box";
 const table=d.createElement("table");table.id="fa360PlayerHeatCompareTable";
 const comparisonStatus=d.createElement("p");comparisonStatus.id="fa360PlayerHeatCompareStatus";comparisonStatus.setAttribute("role","status");
 const reportActions=d.createElement("div");reportActions.className="fa360-player-map-report-actions no-print";
 const reportButton=d.createElement("button");reportButton.id="fa360PlayerHeatReport";reportButton.type="button";reportButton.disabled=true;reportButton.textContent="Preparar informe de esta comparación";
 const reportStatus=d.createElement("p");reportStatus.id="fa360PlayerHeatReportStatus";reportStatus.setAttribute("role","status");
 reportActions.append(reportButton,reportStatus);
 pairPanel.append(pairTitle,pairBox,table);
 compare.append(compareH,compareLabel,compareSelect,pairPanel,comparisonStatus,reportActions);
 section.append(h,sub,matchLabel,matchSelect,label,select,box,status,retry,compare,link);
 const grid=root.querySelector(".rival-visual-grid");
 if(grid)grid.after(section);else root.append(section);
 select.addEventListener("change",()=>{playerId=select.value;comparisonPlayerId="";render()});
 compareSelect.addEventListener("change",()=>{comparisonPlayerId=compareSelect.value;render()});
 matchSelect.addEventListener("change",()=>{matchId=matchSelect.value;resetEvidence();render()});
 reportButton.addEventListener("click",()=>{void prepareReport()});
 retry.addEventListener("click",()=>{if(catalogError||!catalog)void refresh();else{const entry=catalog.matches.find(item=>item.id===matchId);if(entry)cache.delete(entry.path+"#"+entry.sha256);resetEvidence();render()}});
 byId("team")?.addEventListener("change",render);
 byId("competition")?.addEventListener("change",render);
 if(w.MutationObserver){
  const observer=new w.MutationObserver(()=>render());
  for(const id of ["team","competition"]){const control=byId(id);if(control)observer.observe(control,{attributes:true,attributeFilter:["data-season","disabled"],childList:true})}
 }
 void loadCatalog();
}
w.FA360PlayerHeatmaps=Object.freeze({render,valid,actionZones,maxCellCount,refresh});
if(d.readyState==="loading")d.addEventListener("DOMContentLoaded",init);else init();
})(window);
