import {createHistoricalClient} from "./historical-engine.js";
import {ROLE_PROFILES,getRoleProfile} from "./player-role-profiles.js";
import {fitLibraryEntries,getFitRevision} from "./player-fit-library-engine.js";
import {FORMATIONS,SEASONS,NEEDS,slotInfo,draftSquad,normalizeSquad,newSquadId,saveSquad,squadCoverage,observedSquad,planningHandoff} from "./player-squad-planning-engine.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const select=items=>{const e=make("select");for(const [v,t] of items)e.add(new Option(t,v));return e};
const field=(s,c)=>{const e=make("label",s);e.append(c);return e};
const input=(v,max)=>{const e=make("input");e.type="text";e.value=v;e.maxLength=max;return e};
const copy=v=>JSON.parse(JSON.stringify(v));
const css=".squad-plan{margin:16px 0}.squad-plan [hidden]{display:none!important}.squad-plan .sq-controls{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.squad-plan input,.squad-plan select,.squad-plan textarea{display:block;width:100%;padding:9px;min-height:44px;font:inherit;color:#061747;background:white;border:1px solid #aebacc;border-radius:7px;box-sizing:border-box}.squad-plan textarea{min-height:80px}.squad-plan .sq-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.squad-plan .sq-field{position:relative;width:min(100%,550px);aspect-ratio:0.78;margin:15px auto;background:#124b59;border-radius:9px;overflow:hidden}.squad-plan .sq-field svg{position:absolute;width:100%;height:100%;inset:0}.squad-plan .sq-slot{position:absolute;transform:translate(-50%,-50%);width:clamp(34px,11%,58px);height:clamp(32px,8%,48px);min-height:0;padding:3px;border:2px solid #fff;border-radius:9px;font-size:12px;line-height:1.05;background:#e8eef5;color:#061747;box-shadow:0 2px 6px #0005}.squad-plan .sq-slot[aria-pressed=true]{outline:3px solid #ffbc00;outline-offset:2px}.squad-plan .sq-slot.urgent{background:#ffccbd}.squad-plan .sq-slot.reinforce{background:#ffdb78}.squad-plan .sq-slot.covered{background:#c9ead4}.squad-plan .sq-slot.monitor{background:#c4e0ff}.squad-plan .sq-kpi{padding:10px;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;min-width:0}.squad-plan .sq-kpi strong{display:block;font-size:23px}.squad-plan .sq-item{border:1px solid #d6e0ea;border-radius:7px;padding:8px;margin:6px 0;overflow-wrap:anywhere}.squad-plan .sq-item button{margin:5px 4px 0 0}.squad-plan .sq-status{white-space:pre-wrap;overflow-wrap:anywhere}.squad-plan .sq-detail{border:1px solid #d6e0ea;padding:12px;border-radius:9px}.squad-plan .sq-muted{font-size:12px;color:#526179}";
const ns="http://www.w3.org/2000/svg";
function sv(t,a){const e=document.createElementNS(ns,t);for(const [k,v] of Object.entries(a))e.setAttribute(k,String(v));return e}
function background(){const s=sv("svg",{viewBox:"0 0 78 100",preserveAspectRatio:"none","aria-hidden":"true"}),g=sv("g",{stroke:"#dceee6","stroke-width":.35,fill:"none"});g.append(sv("rect",{x:2,y:2,width:74,height:96}),sv("path",{d:"M2 50H76 M18 2V17H60V2 M30 2V7H48V2 M18 98V83H60V98 M30 98V93H48V98"}),sv("ellipse",{cx:39,cy:50,rx:9,ry:7}));s.append(g);return s}
export function renderSquadPlanning(host,{store,watchlist,fitLibrary,request,onCompare}={}){
 const client=createHistoricalClient(request),root=make("section");root.className="panel squad-plan";const style=make("style");style.textContent=css;
 const intro=make("p","Plan de plantilla para un entrenador y temporada. Las asignaciones son decisiones del analista, no inscripciones oficiales. La profundidad prevista y la prioridad de refuerzo se definen manualmente. El déficit de puestos no mide calidad deportiva.");intro.className="sq-muted";
 const saved=select([["","Nuevo plan"]]),open=make("button","Cargar plan"),newPlan=make("button","Nuevo plan"),goa=make("button","Borrador FC Goa"),save=make("button","Guardar plan privado"),status=make("p");status.className="sq-status";status.setAttribute("role","status");
 const top=make("div");top.className="sq-actions";top.append(saved,open,newPlan,goa,save);
 const name=input("",100),target=input("",100),season=select(SEASONS.map(s=>[s,s.slice(0,4)+"/"+s.slice(-2)])),formation=select(Object.keys(FORMATIONS).map(s=>[s,s]));
 const controls=make("div");controls.className="sq-controls";controls.append(field("Nombre del plan",name),field("Equipo destino declarado",target),field("Temporada",season),field("Sistema",formation));
 const source=select([["","Sin club de origen vinculado"]]),loadCalendar=make("button","Consultar clubes ISL almacenados"),loadObserved=make("button","Consultar jugadores observados"),cancel=make("button","Cancelar lectura"),sourceStatus=make("p");cancel.hidden=true;sourceStatus.className="sq-muted";
 const dataActions=make("div");dataActions.className="sq-actions";dataActions.append(loadCalendar,source,loadObserved,cancel);
 const kpis=make("div");kpis.className="sq-controls";
 const pitch=make("div");pitch.className="sq-field";
 const legend=make("p","Cada ficha: integrantes asignados / profundidad prevista. Color = necesidad declarada (gris por valorar, verde sin refuerzo, azul monitorizar, amarillo reforzar, rojo prioritario).");legend.className="sq-muted";
 const detail=make("div");detail.className="sq-detail";
 const warning=make("p","No se suman candidatos a la cobertura de plantilla. Un jugador solo cuenta en una posición principal. Los nombres manuales no se enlazan automáticamente con PitchAPI. Los datos observados pueden ser incompletos y no acreditan el club actual.");warning.className="sq-muted";
 root.append(style,make("h2","Planificación de plantilla · FA360"),intro,top,controls,make("h3","Jugadores observados · lectura opcional del almacén"),dataActions,sourceStatus,kpis,pitch,legend,detail,status,warning);host.append(root);
 let library=null,watch=null,profiles=null,draft=draftSquad(),loaded=null,baseline="",selected="GK",calendar=[],observed=null,controller=null,saving=false,disposed=false,available=false;
 const isDirty=()=>JSON.stringify(draft)!==baseline;
 function syncFields(){name.value=draft.name;target.value=draft.target;season.value=draft.season;formation.value=draft.formation}
 function resetSource(){calendar=[];observed=null;source.replaceChildren(new Option("Sin club de origen vinculado",""));if(draft.sourceClubId){source.add(new Option("Club guardado · "+draft.sourceClubId,draft.sourceClubId));source.value=draft.sourceClubId}sourceStatus.textContent="Consulta opcional: club(s) y futbolistas con minutos observados, no plantilla oficial."}
 function refreshList(){saved.replaceChildren(new Option("Seleccionar plan guardado",""));for(const p of library?.plans||[])saved.add(new Option(p.name+" · "+p.target+" · "+p.season+" · v"+p.version,p.id));if(loaded)saved.value=loaded.id}
 function install(d,p=null){draft=copy(d);loaded=p?{id:p.id,version:p.version}:null;baseline=JSON.stringify(draft);selected=draft.slots[0].key;syncFields();resetSource();draw();sync()}
 function confirmDiscard(){return !isDirty()||window.confirm("¿Descartar cambios sin guardar de este plan?")}
 function sync(){
  const blocked=saving||!!controller;for(const e of [name,target,season,formation,saved,open,newPlan,goa,source,loadCalendar])e.disabled=blocked;open.disabled=blocked||!saved.value;
  save.disabled=blocked||!available;loadObserved.disabled=blocked||!source.value||!calendar.length;cancel.hidden=!controller;
  detail.querySelectorAll("input,select,textarea,button").forEach(e=>{if(blocked)e.disabled=true});
 }
 function changed(){status.textContent="Plan modificado; guarda para conservar los cambios.";drawPitch();sync()}
 function drawPitch(){
  const c=squadCoverage(draft.slots);kpis.replaceChildren();
  for(const [label,n] of [["Asignados (declarados)",c.assigned],["Puestos previstos",c.target],["Déficit por posición",c.gap],["Refuerzos prioritarios",c.priority],["Posiciones por valorar",c.unreviewed]]){
   const b=make("div");b.className="sq-kpi";b.append(make("strong",n),make("span",label));kpis.append(b)
  }
  pitch.replaceChildren(background());
  for(const r of c.rows){const p=slotInfo(r.key),b=make("button");b.className="sq-slot "+r.need;b.style.left=p.x+"%";b.style.top=p.y+"%";b.setAttribute("aria-pressed",String(selected===r.key));b.setAttribute("aria-label",p.label+" "+r.declared+" de "+r.target+" · "+NEEDS[r.need]);b.append(make("strong",p.abbr),make("div",r.declared+"/"+r.target));b.onclick=()=>{if(saving||controller)return;selected=r.key;draw()};pitch.append(b)}
 }
 function drawDetail(){
  detail.replaceChildren();const s=draft.slots.find(x=>x.key===selected),p=slotInfo(selected);detail.append(make("h3",p.label));
  const depth=select([["1","1 jugador"],["2","2 jugadores"],["3","3 jugadores"]]),need=select(Object.entries(NEEDS)),role=select(ROLE_PROFILES.map(x=>[x.id,x.position+" · "+x.label]));
  depth.value=String(s.depth);need.value=s.need;role.value=s.roleId;
  const note=make("textarea");note.value=s.note;note.maxLength=500;
  const basics=make("div");basics.className="sq-controls";basics.append(field("Profundidad prevista",depth),field("Necesidad declarada",need),field("Función de scouting",role));
  const ref=select([["","Sin perfil guardado vinculado"]]);let refs=[];
  if(profiles){refs=fitLibraryEntries(profiles,s.roleId);for(const e of refs){for(const v of e.versions){const r=getFitRevision(profiles,e.id,v.version);ref.add(new Option(r.name+" · "+r.model.target+" · "+r.model.system+" · v"+v.version,JSON.stringify([e.id,v.version])))}}}
  if(s.profileRef){const v=JSON.stringify([s.profileRef.id,s.profileRef.version]);if(![...ref.options].some(o=>o.value===v))ref.add(new Option("Referencia no disponible · "+v,v));ref.value=v}
  basics.append(field("Perfil de contratación · versión exacta",ref));detail.append(basics,field("Necesidad / justificación del entrenador",note));
  depth.onchange=()=>{s.depth=Number(depth.value);changed()};need.onchange=()=>{s.need=need.value;changed()};role.onchange=()=>{s.roleId=role.value;s.profileRef=null;changed();drawDetail()};note.oninput=()=>{s.note=note.value;changed()};ref.onchange=()=>{const v=ref.value?JSON.parse(ref.value):null;s.profileRef=v?{id:v[0],version:v[1]}:null;changed()};
  detail.append(make("h4","Integrantes asignados por el analista"));
  const used=new Set(draft.slots.flatMap(x=>x.incumbents.map(y=>y.id))),candidateUsed=new Set(draft.slots.flatMap(x=>x.candidateIds));
  const manual=input("",200);manual.placeholder="Nombre manual, sin ID verificado";
  const addManual=make("button","Asignar nombre manual"),pick=select([["","Seleccionar ID observado"],...(observed?.players||[]).filter(x=>!used.has(x.id)&&!candidateUsed.has(x.id)).map(x=>[x.id,x.name+" · "+x.minutes+" min observados"])]),addObserved=make("button","Asignar jugador observado");
  addManual.disabled=s.incumbents.length>=3;addObserved.disabled=s.incumbents.length>=3||!observed?.players.length;
  const incActions=make("div");incActions.className="sq-actions";incActions.append(manual,addManual,pick,addObserved);detail.append(incActions);
  addManual.onclick=()=>{try{if(!manual.value.trim()||s.incumbents.length>=3)throw Error("Nombre o límite de integrantes no válido.");const d=copy(draft),t=d.slots.find(x=>x.key===selected);t.incumbents.push({kind:"manual",id:newSquadId("sm"),name:manual.value.trim()});if(d.name.trim()&&d.target.trim())normalizeSquad(d);else if(d.slots.flatMap(x=>x.incumbents).filter(x=>x.kind==="manual"&&x.name.toLowerCase()===manual.value.trim().toLowerCase()).length>1)throw Error("Nombre manual repetido.");draft=d;changed();drawDetail()}catch(e){status.textContent=String(e.message||e)}};
  addObserved.onclick=()=>{const x=observed?.players.find(x=>x.id===pick.value);if(!x||s.incumbents.length>=3||used.has(x.id)||candidateUsed.has(x.id))return;s.incumbents.push({kind:"pitch",id:x.id,name:x.name,clubId:observed.clubId,season:observed.season,asOf:observed.asOf});changed();drawDetail()};
  if(!s.incumbents.length)detail.append(make("p","Sin integrantes asignados."));
  for(const x of s.incumbents){const c=make("div");c.className="sq-item";c.append(make("strong",x.name),make("div",x.kind==="manual"?"Declarado · sin ID de proveedor":"PitchAPI · "+x.id+" · observado "+x.asOf.slice(0,10)+" · asignación manual"));const remove=make("button","Quitar asignación");remove.onclick=()=>{s.incumbents=s.incumbents.filter(y=>y.id!==x.id);changed();drawDetail()};c.append(remove);detail.append(c)}
  detail.append(make("h4","Candidatos de la lista privada"));
  const options=(watch?.entries||[]).filter(x=>x.stage!=="archived"&&!used.has(x.id)&&!s.candidateIds.includes(x.id));
  const candidate=select([["","Seleccionar candidato en seguimiento"],...options.map(x=>[x.id,x.name+" · "+x.team+" · "+x.season])]),addCandidate=make("button","Vincular candidato");
  addCandidate.disabled=!options.length||s.candidateIds.length>=5;
  const actions=make("div");actions.className="sq-actions";actions.append(candidate,addCandidate);detail.append(actions);
  addCandidate.onclick=()=>{if(options.some(x=>x.id===candidate.value)&&s.candidateIds.length<5){s.candidateIds.push(candidate.value);changed();drawDetail()}};
  for(const id of s.candidateIds){
   const x=watch?.entries?.find(x=>x.id===id),c=make("div");c.className="sq-item";c.append(make("strong",x?.name||id),make("div",x?x.team+" · última muestra "+x.season+(x.stage==="archived"?" · archivado":""):"Referencia no disponible en seguimiento"));
   const remove=make("button","Desvincular");remove.onclick=()=>{s.candidateIds=s.candidateIds.filter(y=>y!==id);changed();drawDetail()};c.append(remove);
   const incumbents=s.incumbents.filter(y=>y.kind==="pitch");if(incumbents.length&&x&&x.stage!=="archived"&&onCompare){
    const incumbent=select(incumbents.map(y=>[y.id,y.name])),compare=make("button","Preparar comparación con integrante");
    compare.onclick=()=>{if(isDirty()){status.textContent="Guarda el plan antes de abrir el comparador.";return}try{onCompare(planningHandoff(draft,s.key,incumbent.value,id))}catch(e){status.textContent=String(e.message||e)}};
    c.append(field("Comparar con",incumbent),compare);
   }detail.append(c)
  }
  if(!s.candidateIds.length)detail.append(make("p","Sin candidatos vinculados. Añade jugadores a Seguimiento desde su ficha integral."));
  const link=make("a","Abrir seguimiento de jugadores");link.href="#4/2";detail.append(link);sync()
 }
 function draw(){drawPitch();drawDetail()}
 name.oninput=()=>{draft.name=name.value;changed()};target.oninput=()=>{draft.target=target.value;changed()};
 season.onchange=()=>{
  if(draft.slots.some(s=>s.incumbents.some(x=>x.kind==="pitch"))&&!window.confirm("Cambiar temporada elimina asignaciones PitchAPI de la temporada anterior. ¿Continuar?")){season.value=draft.season;return}
  draft.season=season.value;draft.slots.forEach(s=>s.incumbents=s.incumbents.filter(x=>x.kind==="manual"));draft.sourceClubId=null;resetSource();changed();drawDetail()
 };
 formation.onchange=()=>{
  if(draft.slots.some(s=>s.incumbents.length||s.candidateIds.length||s.note||s.profileRef||s.need!=="unset"||s.roleId!=="general"||s.depth!==2)&&!window.confirm("Cambiar el sistema reinicia las posiciones y sus asignaciones. ¿Continuar?")){formation.value=draft.formation;return}
  draft.formation=formation.value;draft.slots=draftSquad(draft.formation,draft.season).slots;selected=draft.slots[0].key;changed();drawDetail()
 };
 source.onchange=()=>{
  if(draft.sourceClubId!==(source.value||null)&&draft.slots.some(s=>s.incumbents.some(x=>x.kind==="pitch"))&&!window.confirm("Cambiar club de origen elimina las asignaciones PitchAPI anteriores. ¿Continuar?")){source.value=draft.sourceClubId||"";return}
  if(draft.sourceClubId!==(source.value||null))draft.slots.forEach(s=>s.incumbents=s.incumbents.filter(x=>x.kind==="manual"));
  draft.sourceClubId=source.value||null;observed=null;changed();drawDetail()
 };
 saved.onchange=sync;
 open.onclick=()=>{if(!confirmDiscard())return;const p=library?.plans.find(x=>x.id===saved.value);if(p)install(normalizeSquad(p),p)};
 newPlan.onclick=()=>{if(confirmDiscard()){install(draftSquad());saved.value="";status.textContent="Nuevo plan; define sus datos."}};
 goa.onclick=()=>{if(confirmDiscard()){const d=draftSquad();d.name="FC Goa · planificación por definir";d.target="FC Goa";install(d);baseline="";saved.value="";status.textContent="Borrador de trabajo. Sistema inicial editable; no es una alineación ni un modelo confirmado de FC Goa."}};
 async function run(task){
  if(controller||saving||disposed)return;const ctl=new AbortController();controller=ctl;sync();
  try{await task(ctl.signal)}catch(e){if(!disposed)sourceStatus.textContent=ctl.signal.aborted?"Lectura cancelada.":"No disponible: "+String(e.message||e)}finally{if(!disposed){controller=null;drawDetail();sync()}}
 }
 cancel.onclick=()=>controller?.abort();
 loadCalendar.onclick=()=>run(async signal=>{
  sourceStatus.textContent="Leyendo calendario ISL almacenado…";const rows=await client.matches("l_1qpFVw",draft.season,{signal});if(disposed||signal.aborted)return;
  calendar=rows.filter(m=>m.status==="finished");const teams=new Map(calendar.flatMap(m=>[[m.home_team_id,m.home_team_name],[m.away_team_id,m.away_team_name]]));
  source.replaceChildren(new Option("Sin club de origen vinculado",""));for(const [id,n] of [...teams].sort((a,b)=>String(a[1]).localeCompare(String(b[1]),"es")))source.add(new Option(n||id,id));
  if(draft.sourceClubId&&!teams.has(draft.sourceClubId))source.add(new Option("Club guardado · no observado",draft.sourceClubId));source.value=draft.sourceClubId||"";
  sourceStatus.textContent=calendar.length+" partidos finalizados almacenados; selecciona explícitamente el club de origen."
 });
 loadObserved.onclick=()=>run(async signal=>{
  observed=null;const s=await observedSquad(client,calendar,{season:draft.season,sourceClubId:draft.sourceClubId,signal,onProgress:p=>{if(!disposed)sourceStatus.textContent="Lectura "+p.done+"/"+p.total}});
  if(disposed||signal.aborted)return;observed=s;sourceStatus.textContent=s.players.length+" IDs con minutos positivos · "+s.read+"/"+s.stored+" partidos leídos · "+s.errors.length+" errores · consulta "+s.asOf.slice(0,10)+". Selección manual, no confirma inscripción ni demarcación.";
 });
 save.onclick=async()=>{
  if(save.disabled||disposed)return;let model,id;
  try{model=normalizeSquad(draft);id=loaded?.id||newSquadId()}catch(e){status.textContent=String(e.message||e);return}
  saving=true;sync();status.textContent="Guardando plan privado…";
  try{
   const next=await store.change(old=>saveSquad(old,{id,expectedVersion:loaded?.version??null,draft:model},new Date().toISOString()));
   if(disposed)return;library=next;const p=next.plans.find(x=>x.id===id);install(normalizeSquad(p),p);refreshList();status.textContent="Guardado en Supabase · versión "+p.version+".";
  }catch(e){if(!disposed)status.textContent="No guardado: "+String(e.message||e)+". Se conserva el borrador."}
  finally{saving=false;if(!disposed){drawDetail();sync()}}
 };
 try{library=store.read();available=true}catch(e){status.textContent="Planificación remota no disponible: "+String(e.message||e)}
 try{watch=watchlist.read()}catch(e){detail.append(make("p","Seguimiento no disponible."))}
 try{profiles=fitLibrary.read()}catch(e){profiles=null}
 install(draft);refreshList();sync();
 return {isDirty,dispose(){disposed=true;controller?.abort();root.remove()}};
}
