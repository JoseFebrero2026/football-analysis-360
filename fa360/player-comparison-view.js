import {normalizeMatch,aggregatePlayers,METRICS} from "./player-season-engine.js";
import {pitchSampleProfile,MIN_MINUTES} from "./player-comparison-policy.js";
import {ROLE_PROFILES,getRoleProfile,compareRole,selectedIds} from "./player-role-profiles.js";
import {createHistoricalClient} from "./historical-engine.js";
import {renderPlayerHistory} from "./player-history-view.js";
import {renderCandidateSearch} from "./candidate-search-view.js";
import {renderPrivateDossier} from "./player-dossier-private.js";
import {inspectMatch,failedMatch} from "./player-coverage-engine.js";
import {drawSeasonCoverage} from "./player-coverage-view.js";
import {drawOfficialCalendar} from "./isl-official-calendar-view.js";
import {inspectCalendarSources} from "./isl-calendar-recovery-engine.js";
import {drawCalendarSources} from "./isl-calendar-recovery-view.js";
import {renderRecentStudy} from "./player-recent-study-view.js";
import {renderComparisonReportActions} from "./player-comparison-report-actions.js";
import {renderTacticalFit} from "./player-tactical-fit-view.js";
import {resolvePlanningPair} from "./player-squad-planning-engine.js";
const COLORS=["#ffbc00","#08a8b7","#dd5777","#8b72dc","#23a877"];
const make=(tag,txt)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x};
const fmt=v=>v==null||!Number.isFinite(v)?"N/D":v.toLocaleString("es-ES",{maximumFractionDigits:2});
const select=(options)=>{const x=make("select");for(const [value,name] of options)x.add(new Option(name,value));return x};
const STYLES=[
 ".cmp{padding-bottom:30px;color:#061747}.cmp *{box-sizing:border-box}.cmp h2,.cmp h3{margin:0 0 12px}",
 ".cmp .hero{background:#061747;border-bottom:5px solid #ffbc00;color:white;padding:25px;border-radius:12px}",
 ".cmp .hero h2{color:white}.cmp .hero p{color:#dbe4f3}",
 ".cmp .panel{border:1px solid #d6e0ea;border-radius:12px;background:white;padding:20px;margin-top:18px}",
 ".cmp button{min-height:44px;background:#ffbc00;color:#061747;font-weight:700;border-radius:7px}",
 ".cmp button:disabled{opacity:.55}.cmp select{font:inherit;width:100%;padding:10px;border:1px solid #9aacc2;border-radius:7px;min-height:44px;background:white;color:#061747}",
 ".cmp label{display:block;font-weight:650;margin-bottom:5px}.cmp .choices{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}",
 ".cmp .pick{border:1px solid #d8e2ee;border-top:4px solid #ffbc00;border-radius:8px;padding:13px}.cmp .pick select{margin-bottom:10px}",
 ".cmp .status{padding:12px;border-left:4px solid #5b7a9e;background:#edf2f8;margin:12px 0;white-space:pre-wrap;overflow-wrap:anywhere}",
 ".cmp .error{background:#ffefeb;border-color:#bf4545}.cmp .small{color:#526179;font-size:13px;line-height:1.55}",
 ".cmp .table-wrap{overflow:auto}.cmp table{width:100%;border-collapse:collapse;font-size:13px}.cmp th,.cmp td{border-bottom:1px solid #e0e6ef;text-align:right;padding:10px;white-space:nowrap}",
 ".cmp th:first-child,.cmp td:first-child{text-align:left}.cmp th{background:#061747;color:white}",
 ".cmp .legend{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 14px;font-size:13px}.cmp .dot{display:inline-block;width:11px;height:11px;margin-right:5px;border-radius:2px}",
 ".cmp [hidden]{display:none!important}"
].join("\n");
function drawCommonMetrics(players,target,roleId){
 target.replaceChildren();
 const {profile,base,advanced}=compareRole(players,roleId);
 const title=make("h3",profile.position+" · "+profile.label);target.append(title);
 const status=make("div","Base común: "+base.common+" / "+base.requested+" · avanzada: "+advanced.common+" / "+advanced.requested+" · cobertura informativa, no valoración deportiva");status.className="status";target.append(status);
 const note=make("p","Perfil de búsqueda seleccionado, no rol verificado de los jugadores. Muestra observada, no totales oficiales. "+(!base.sampleAdequate?"Algún jugador tiene menos de "+MIN_MINUTES+" minutos. ":"")+"No se genera ranking ni puntuación global.");note.className="small";target.append(note);
 const reading=make("p",profile.reading);reading.className="small";target.append(reading);
 for(const [section,model] of [["Métricas comunes /90",base],["Métricas avanzadas /90 · solo equivalentes",advanced]]){
  if(!model.requested)continue;
  target.append(make("h3",section));
  const table=make("table"),thead=make("thead"),head=make("tr");["Indicador",...players.map(p=>p.name),"Comparabilidad"].forEach(x=>head.append(make("th",x)));thead.append(head);table.append(thead);
  const body=make("tbody");
  for(const r of model.rows){
   const tr=make("tr"),label=METRICS.find(m=>m.key===r.key)?.label||r.key;
   tr.append(make("td",label));
   for(const c of r.cells){const td=make("td",fmt(c.value));td.title=c.reason||"Por 90 minutos de registros observados";tr.append(td)}
   tr.append(make("td",r.comparable?"Misma base · descriptivo":r.reason));body.append(tr);
  }
  table.append(body);const wrap=make("div");wrap.className="table-wrap";wrap.append(table);target.append(wrap);
 }
 if(profile.missing.length){
  target.append(make("h3","Evidencia complementaria pendiente de integración"));
  const missing=make("ul");for(const item of profile.missing)missing.append(make("li",item+" · N/D en este comparador"));target.append(missing);
 }
 const visualNote=make("p","Visualizaciones prioritarias del perfil (según cobertura): "+profile.visuals.join(" · ")+". No se deducen coordenadas de recuentos.");visualNote.className="small";target.append(visualNote);
 const bars=[...base.rows,...advanced.rows].filter(r=>r.comparable);
 if(!bars.length){target.append(make("p","No hay indicadores comunes para representar en un gráfico comparado."));return}
 const legend=make("div");legend.className="legend";
 players.forEach((p,i)=>{const s=make("span"),dot=make("i");dot.className="dot";dot.style.background=COLORS[i];s.append(dot,document.createTextNode(p.name));legend.append(s)});target.append(legend);
 for(const r of bars){
  const max=Math.max(...r.cells.map(c=>c.value),1e-9);
  const group=make("div");group.style.cssText="margin:15px 0";group.append(make("strong",(METRICS.find(m=>m.key===r.key)?.label||r.key)+" /90"));
  r.cells.forEach((c,i)=>{const row=make("div");row.style.cssText="display:flex;align-items:center;gap:8px;margin:5px 0";
   const n=make("span",players[i].name);n.style.cssText="width:28%;font-size:12px;overflow-wrap:anywhere";
   const track=make("div");track.style.cssText="flex:1;background:#edf2f8;height:12px;border-radius:4px;overflow:hidden";
   const bar=make("div");bar.style.cssText="height:100%;background:"+COLORS[i]+";width:"+(100*c.value/max)+"%";track.append(bar);
   const v=make("span",fmt(c.value));v.style.cssText="width:55px;text-align:right;font-size:12px";row.append(n,track,v);group.append(row)});
  target.append(group);
 }
 const scale=make("p","Cada indicador utiliza su propia escala visual. Un valor mayor no significa necesariamente mejor rendimiento.");scale.className="small";target.append(scale);
}
export function renderPlayerComparison(container,{request,watchlist,recoverRequest,fitLibrary,planning=null,initial=null}={}){
 const client=createHistoricalClient(request);
 let cancelled=false,busy=false,players=[],matches=[],season="2025/2026",sampleCut="",disposeReport=()=>{};
 const root=make("section");root.className="cmp";
 const style=make("style");style.textContent=STYLES;root.append(style);
 const hero=make("div");hero.className="hero";
 hero.append(make("h2","Comparador ISL · perfiles tácticos"),make("p","Datos 2025/26 y 2026/27 almacenados en Supabase · 2 a 5 jugadores · Comparación según función de búsqueda"));
 const spatialLink=make("a","Abrir estudio visual individual · ISL 2021/22");
 spatialLink.href="./estudio-individual.html";spatialLink.style.color="#ffbc00";hero.append(spatialLink);
 const directory=make("a","Directorio de fichas deportivas · fuentes públicas");directory.href="./directorio-jugadores.html";directory.style.cssText="display:block;color:#ffbc00;margin-top:8px";hero.append(directory);
 if(planning)hero.append(make("p","Desde planificación: "+planning.target+" · "+planning.slot+" · selecciona la temporada indicada y carga el almacén. "+(planning.profileRef?"Perfil guardado v"+planning.profileRef.version+": puedes cargarlo en Encaje táctico.":"")));
 root.append(hero);
 const disposeRecent=renderRecentStudy(root,{client,recoverRequest});
 const panel=make("div");panel.className="panel";
 panel.append(make("h3","1. Seleccionar temporada"));
 const seasonSelect=select([["2025/2026","2025/26"],["2026/2027","2026/27"]]);
 seasonSelect.style.maxWidth="220px";
 if(planning)seasonSelect.value=planning.season;
 else if(["2025/2026","2026/2027"].includes(initial?.season))seasonSelect.value=initial.season;
 const load=make("button","Cargar datos almacenados"),auditCalendar=make("button","Auditar solo calendario"),contrastCalendar=make("button","Contrastar calendario con PitchAPI");
 const syncContrast=()=>{contrastCalendar.disabled=busy||seasonSelect.value!=="2025/2026"||typeof recoverRequest!=="function"};seasonSelect.addEventListener("change",()=>{syncContrast();auditHost.hidden=true});syncContrast();
 const status=make("div","Seleccione la temporada y pulse Cargar datos almacenados.");status.className="status";
 const progress=make("progress");progress.max=100;progress.value=0;progress.style.cssText="display:none;width:100%;height:13px";
 const cancelLoad=make("button","Cancelar lectura");cancelLoad.hidden=true;
 panel.append(seasonSelect,load,auditCalendar,contrastCalendar,cancelLoad,status,progress,make("p","La aplicación consulta Supabase con tu sesión actual. La cobertura se calcula sobre el calendario almacenado."));root.append(panel);
 const auditHost=make("section");auditHost.className="panel";auditHost.hidden=true;root.append(auditHost);let controller=null;cancelLoad.onclick=()=>controller?.abort();
 const choices=make("div");choices.className="panel";choices.hidden=true;choices.append(make("h3","2. Seleccionar perfil y jugadores"));
 const roleSelect=select(ROLE_PROFILES.map(p=>[p.id,p.position+" · "+p.label]));roleSelect.id="fa360-role-select";if(planning)roleSelect.value=planning.roleId;
 const roleLabel=make("label","Función de scouting buscada");roleLabel.htmlFor=roleSelect.id;
 const countSelect=select([["2","2 jugadores"],["3","3 jugadores"],["4","4 jugadores"],["5","5 jugadores"]]);countSelect.id="fa360-compare-count";
 const countLabel=make("label","Número de jugadores");countLabel.htmlFor=countSelect.id;
 const roleInfo=make("p");roleInfo.className="small";
 const controls=make("div");controls.className="choices";const roleControl=make("div"),countControl=make("div");roleControl.append(roleLabel,roleSelect,roleInfo);countControl.append(countLabel,countSelect);controls.append(roleControl,countControl);choices.append(controls);
 const candidates=renderCandidateSearch(choices,{onUse:useCandidates,onOpen:openDossier});
 const picker=make("div");picker.className="choices";choices.append(picker);
 const compare=make("button","Comparar jugadores");compare.disabled=true;choices.append(compare);
 const refs=[];
 for(let i=0;i<5;i++){
  const block=make("div");block.className="pick";block.style.borderTopColor=COLORS[i];
  const title=make("strong","Jugador "+(i+1)),teamLabel=make("label","Equipo"),playerLabel=make("label","Jugador");
  const team=select([["","Seleccionar equipo"]]),player=select([["","Seleccionar jugador"]]);
  block.append(title,teamLabel,team,playerLabel,player);picker.append(block);refs.push({team,player,block});
 }
 root.append(choices);
 const result=make("div");result.className="panel";result.hidden=true;
 result.append(make("h3","3. Rendimiento comparado"));
 const radarHost=make("div"),tableHost=make("div");tableHost.className="table-wrap";
 const note=make("p","La comparación utiliza exclusivamente métricas de igual definición y por 90 minutos observados. La profundidad del dato no se confunde con el rendimiento.");note.className="small";
 result.append(note,radarHost,tableHost);root.append(result);container.append(root);
 const dossier=renderPrivateDossier(root,{client,watchlist});
 const disposeHistory=renderPlayerHistory(root,{client});
 function openDossier(id){const p=players.find(x=>x.id===id);if(p)dossier.show(pitchSampleProfile(p,{competition:"IND_1_super-league",asOf:sampleCut}))}
 function refresh(i){
  const pair=refs[i],old=pair.player.value;
  pair.player.replaceChildren(new Option("Seleccionar jugador",""));
  players.filter(p=>p.teams.some(t=>t.id===pair.team.value)).forEach(p=>pair.player.add(new Option(p.name+" · "+p.minutes+" min",p.id)));
  if([...pair.player.options].some(o=>o.value===old))pair.player.value=old;
  updateSelection();
 }
 function updateSelection(){
  disposeReport();disposeReport=()=>{};
  const count=Number(countSelect.value);
  refs.forEach((ref,i)=>{ref.block.hidden=i>=count;if(i>=count){ref.team.value="";ref.player.replaceChildren(new Option("Seleccionar jugador",""))}});
  compare.disabled=!selectedIds(refs.map(x=>x.player.value),count);result.hidden=true;
 }
 function useCandidates(ids){
  if(!selectedIds(ids,ids.length))return;
  const chosen=ids.map(id=>players.find(p=>p.id===id));if(chosen.some(p=>!p?.teams?.length))return;
  countSelect.value=String(ids.length);updateSelection();
  chosen.forEach((p,i)=>{const ref=refs[i];ref.team.value=p.teams[0].id;refresh(i);ref.player.value=p.id});
  updateSelection();picker.scrollIntoView({block:"start",behavior:"smooth"});
 }
 function updateRole(){disposeReport();disposeReport=()=>{};const p=getRoleProfile(roleSelect.value);roleInfo.textContent=p.reading+" Seleccionar el perfil no verifica la posición de los jugadores.";result.hidden=true;candidates.setRole(p.id)}
 countSelect.onchange=updateSelection;roleSelect.onchange=updateRole;updateRole();updateSelection();
 refs.forEach((x,i)=>{x.team.onchange=()=>refresh(i);x.player.onchange=()=>refresh(i)});
 function progressText(text,isError=false){status.textContent=text;status.className="status"+(isError?" error":"")}
 auditCalendar.onclick=async()=>{
  if(busy||cancelled)return;
  busy=true;load.disabled=auditCalendar.disabled=contrastCalendar.disabled=seasonSelect.disabled=true;cancelLoad.hidden=false;controller=new AbortController();const signal=controller.signal;
  try{progressText("Consultando solo el calendario almacenado…");const calendar=(await client.matches("l_1qpFVw",seasonSelect.value,{signal})).filter(m=>m.status==="finished");if(cancelled||signal.aborted)return;
   drawOfficialCalendar(auditHost,calendar,seasonSelect.value);auditHost.hidden=false;progressText("Auditoría de calendario: "+calendar.length+" registros finalizados. No se han consultado bloques ni al proveedor.");
  }catch(e){if(!cancelled)progressText(signal.aborted?"Lectura cancelada.":"Auditoría no disponible: "+String(e.message||e),!signal.aborted)}
  finally{controller=null;busy=false;load.disabled=auditCalendar.disabled=seasonSelect.disabled=false;cancelLoad.hidden=true;syncContrast()}
 };
 contrastCalendar.onclick=async()=>{
  if(busy||cancelled||contrastCalendar.disabled)return;
  busy=true;load.disabled=auditCalendar.disabled=contrastCalendar.disabled=seasonSelect.disabled=true;cancelLoad.hidden=false;controller=new AbortController();const signal=controller.signal;
  auditHost.hidden=true;auditHost.replaceChildren();
  try{const r=await inspectCalendarSources(client,recoverRequest,{signal,onProgress:msg=>progressText(msg)});if(cancelled||signal.aborted)return;
   drawCalendarSources(auditHost,r);auditHost.hidden=false;progressText("Contraste terminado: "+r.candidates.length+" candidatos a recuperar. No se ha escrito en la base.");
  }catch(e){if(!cancelled)progressText(signal.aborted?"Consulta cancelada.":"Contraste no disponible: "+String(e.message||e),!signal.aborted)}
  finally{controller=null;busy=false;load.disabled=auditCalendar.disabled=seasonSelect.disabled=false;cancelLoad.hidden=true;syncContrast()}
 };
 load.onclick=async()=>{
  if(busy||cancelled)return;
  disposeReport();disposeReport=()=>{};busy=true;load.disabled=auditCalendar.disabled=contrastCalendar.disabled=true;seasonSelect.disabled=true;choices.hidden=true;result.hidden=true;auditHost.hidden=true;auditHost.replaceChildren();players=[];matches=[];sampleCut="";controller=new AbortController();const signal=controller.signal;cancelLoad.hidden=false;const reports=[];
  dossier.reset();season=seasonSelect.value;progress.style.display="block";progress.value=0;
  try{
   progressText("Consultando calendario de "+season+"...");
   matches=(await client.matches("l_1qpFVw",season,{signal})).filter(m=>m.status==="finished");
   if(signal.aborted||cancelled)return;
   drawSeasonCoverage(auditHost,{season,matches,reports});auditHost.hidden=false;
   if(!matches.length)throw Error("La temporada no tiene partidos finalizados almacenados.");
   const rows=[],errors=[];let cursor=0,done=0;
   async function worker(){
    while(cursor<matches.length&&!cancelled&&!signal.aborted){
     const m=matches[cursor++];
     try{
      let blocks;
      for(let a=1;a<=3;a++){
       try{blocks=await client.matchData(m.match_id,{signal});break}
       catch(e){if(a===3||signal.aborted)throw e;await new Promise(r=>setTimeout(r,a*900));if(signal.aborted)throw new DOMException("Cancelada","AbortError")}
      }
      const normalized=normalizeMatch(m,blocks,season);
      reports.push(inspectMatch(m,blocks,normalized));rows.push(...normalized);
     }catch(e){if(signal.aborted)return;errors.push(m.match_id+" · "+String(e.message||e));reports.push(failedMatch(m))}
     done++;progress.value=100*done/matches.length;
     if(done%4===0||done===matches.length)progressText("Consultados "+done+"/"+matches.length+" partidos"+(errors.length?" · errores "+errors.length:""));
    }
   }
   await Promise.all([worker(),worker()]);
   if(cancelled)return;
   drawSeasonCoverage(auditHost,{season,matches,reports});
   if(signal.aborted){progressText("Lectura cancelada. Se muestra solo la auditoría parcial, no estadísticas de jugadores.");return}
   if(errors.length)throw Error("No se mostrará una temporada parcialmente cargada. Partidos sin lectura: "+errors.slice(0,8).join("; "));
   players=aggregatePlayers(rows.filter(r=>r.minutes>0));
   drawSeasonCoverage(auditHost,{season,matches,reports,players});
   if(!players.length)throw Error("No hay registros individuales con minutos positivos; consulta la auditoría de cobertura.");
   sampleCut=new Date().toISOString(); // Misma sesión de lectura; no certifica una fecha de corte del proveedor.
   const teams=[...new Map(players.flatMap(p=>p.teams.map(t=>[t.id,t.name]))).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es"));
   refs.forEach(x=>{
    x.team.replaceChildren(new Option("Seleccionar equipo",""));
    teams.forEach(([id,label])=>x.team.add(new Option(label,id)));
    x.player.replaceChildren(new Option("Seleccionar jugador",""));
   });
   candidates.setData(players.map(p=>pitchSampleProfile(p,{competition:"IND_1_super-league",asOf:sampleCut})),roleSelect.value);
   choices.hidden=false;updateSelection();
   let entryClubNote="";
   if(!planning&&initial?.team){
    const normalizeClub=name=>String(name||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]/g,"");
    const requested=normalizeClub(initial.team);
    const matched=teams.find(([,label])=>normalizeClub(label)===requested);
    if(matched){refs[0].team.value=matched[0];refresh(0);entryClubNote=" · Equipo de entrada: "+matched[1]+" (elige jugador).";}
    else entryClubNote=" · Equipo de entrada sin jugadores observados en la temporada cargada; puedes elegir otro.";
   }
   let handoffNote="";
   if(planning&&planning.season===season){const pair=resolvePlanningPair(planning,players);countSelect.value="2";updateSelection();[pair.incumbent,pair.candidate].forEach((p,i)=>{if(p){refs[i].team.value=p.clubId;refresh(i);refs[i].player.value=p.id}});updateSelection();handoffNote=pair.incumbent&&pair.candidate?" · Integrante y candidato seleccionados por ID.":!pair.incumbent?" · Integrante sin muestra en el club/temporada seleccionados.":pair.candidateFound?" · El candidato tiene varios clubes observados; selecciona el club explícitamente.":" · Candidato no observado en esta temporada.";planning=null}
   progressText("Temporada "+season+" · "+matches.length+" partidos finalizados · "+players.length+" jugadores identificados. Los datos no observados se muestran como N/D."+handoffNote+entryClubNote);
  }catch(e){if(!cancelled)progressText(signal.aborted?"Lectura cancelada; sin agregados de jugadores.":"Carga incompleta: "+String(e.message||e),!signal.aborted)}
  finally{controller=null;cancelLoad.hidden=true;busy=false;load.disabled=auditCalendar.disabled=false;seasonSelect.disabled=false;progress.style.display="none";syncContrast()}
 };
 compare.onclick=()=>{
  if(compare.disabled||cancelled)return;
  const ids=selectedIds(refs.map(x=>x.player.value),Number(countSelect.value));if(!ids)return;
  const five=ids.map(id=>players.find(p=>p.id===id)).filter(Boolean);
  if(five.length!==ids.length)return;
  const profiles=five.map(p=>pitchSampleProfile(p,{competition:"IND_1_super-league",asOf:sampleCut}));
  disposeReport();disposeReport=()=>{};
  drawCommonMetrics(profiles,radarHost,roleSelect.value);
  tableHost.replaceChildren();
  const t=make("table"),thead=make("thead"),h=make("tr");
  ["Indicador",...five.map(p=>p.name)].forEach(x=>h.append(make("th",x)));
  thead.append(h);t.append(thead);
  const tb=make("tbody");
  function row(label,values){const tr=make("tr");tr.append(make("td",label));values.forEach(x=>tr.append(make("td",x)));tb.append(tr)}
  row("Equipo",five.map(p=>p.team));
  row("Partidos",five.map(p=>String(p.appearances)));
  row("Minutos",five.map(p=>String(p.minutes)));
  row("Fuente",five.map(p=>p.source));
  row("Alcance",five.map(()=> "Muestra de partidos almacenados"));
  row("Partidos con mapa de calor",five.map(p=>String(p.hasHeatmap)));
  t.append(tb);tableHost.append(t);const actions=make("div");actions.style.cssText="display:flex;flex-wrap:wrap;gap:8px;margin:12px 0";
  five.forEach(p=>{const b=make("button","Ficha · "+p.name);b.onclick=()=>openDossier(p.id);actions.append(b)});tableHost.append(actions);result.hidden=false;
  const disposeFit=renderTacticalFit(result,{profiles,roleId:roleSelect.value,fitLibrary});
  const disposePdf=profiles.length===2?renderComparisonReportActions(result,{client,profiles,clubIds:refs.slice(0,2).map(x=>x.team.value),matches:[...matches],roleId:roleSelect.value}):()=>{};
  disposeReport=()=>{disposeFit();disposePdf()};
 };
 return ()=>{cancelled=true;controller?.abort();disposeReport();disposeRecent();disposeHistory();dossier.dispose();root.remove()};
}
