/* FA360 | Seguimiento individual de tres temporadas.
 * Usa exclusivamente el cliente de histórico ya autenticado.
 * Los datos permanecen en memoria; no se consulta PitchAPI ni se escribe en Supabase.
 */
import '../assets/fa360-player-history.js';
const api=globalThis.FA360PlayerHistory;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=String(text);if(cls)e.className=cls;return e};
const fmt=v=>typeof v==="number"&&Number.isFinite(v)?v.toLocaleString("es-ES",{maximumFractionDigits:2}):"—";
const norm=v=>String(v||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
function option(s,value,label){const e=node("option",label);e.value=value;s.append(e)}
function button(text){const e=node("button",text,"hr-secondary");e.type="button";return e}
function table(host,headers,rows){const wrap=node("div",null,"ph-scroll"),t=node("table"),th=node("thead"),tr=node("tr");headers.forEach(h=>tr.append(node("th",h)));th.append(tr);t.append(th);const b=node("tbody");for(const row of rows){const r=node("tr");for(const c of row)r.append(node("td",c??"—"));b.append(r)}t.append(b);wrap.append(t);host.append(wrap)}
function makeDocument(c,m,blocks){
 return {format:"fa360-historical-export",version:"1.0",retrieved_at:new Date().toISOString(),competition:{league_id:c.league_id,season:c.season,name:c.name},match:m,blocks:blocks.filter(b=>["players","advancedPlayers","lineups"].includes(b.data_type))};
}
export function archiveKey(d){return api.season(d.competition.season)+"|"+d.match.match_id}
export function compactDocument(d){
 const x=makeDocument(d.competition,d.match,d.blocks);
 if(d.format!=="fa360-historical-export"||d.version!=="1.0")throw Error("Formato de exportación incompatible");
 const m=api.normalize(x);
 if(!m.coverage.players&&!m.coverage.advancedPlayers)throw Error("Sin bloques individuales utilizables");
 return x;
}
export function eligibleMatches(c,rows){return [...new Map(rows.filter(m=>api.supports(c,m)).map(m=>[m.match_id,m])).values()].sort((a,b)=>a.match_date.localeCompare(b.match_date))}
export function mountPlayerHistory(host,{client}={}){
 if(!host||!client)return ()=>{};
 const panel=node("section",null,"hr-panel ph-panel");
 const style=node("style");
 style.textContent=".ph-panel{min-width:0;margin-top:18px}.ph-panel .ph-scroll{overflow:auto;max-width:100%;margin:12px 0}.ph-panel table{width:100%;border-collapse:collapse;font-size:13px}.ph-panel td,.ph-panel th{padding:9px 10px;text-align:left;border-bottom:1px solid #dce5ed;white-space:nowrap}.ph-panel th{background:#f1f5fa;color:#061747}.ph-panel .ph-tools{display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin:12px 0}.ph-panel .ph-tools label{display:grid;gap:4px;flex:1;min-width:145px;font-size:12px;font-weight:700}.ph-panel input,.ph-panel select{min-width:0;width:100%;padding:9px;border:1px solid #b8cad9;border-radius:8px;font:inherit}.ph-panel .ph-muted{color:#60748a;font-size:12px;margin:6px 0}.ph-panel .ph-title{font-size:20px;margin-top:12px}.ph-panel .ph-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px}.ph-panel .ph-kpis div{padding:12px;background:#f1f5fa;border-radius:8px}.ph-panel .ph-kpis strong{display:block;font-size:20px;color:#061747}.ph-panel .ph-metric{font-size:12px;color:#60748a}.ph-panel [hidden]{display:none!important}";
 panel.append(style,node("h2","Historial individual · ISL"),node("p","Temporadas 2024/25, 2025/26 y 2026/27. El historial sigue al futbolista, incluso si cambia de equipo o un club deja la competición.","ph-muted"));
 const controls=node("div",null,"ph-tools"),lookup=button("Consultar temporadas guardadas"),load=button("Recuperar temporada"),cancel=button("Cancelar"),clear=button("Vaciar historial"),seasonSelect=node("select"),file=node("input");
 const label=(title,control)=>{const l=node("label",title);l.append(control);return l};
 file.type="file";file.multiple=true;file.accept=".json,application/json";option(seasonSelect,"","Consultar disponibilidad");
 controls.append(lookup,label("Temporada del archivo",seasonSelect),load,cancel,clear,label("Importar JSON de partidos",file));panel.append(controls);
 const status=node("p","Consulta las temporadas almacenadas o incorpora exportaciones de FA360.","hr-status");status.setAttribute("role","status");panel.append(status);
 const coverage=node("div"),filters=node("div",null,"ph-tools"),search=node("input"),player=node("select"),minimum=node("select"),body=node("div");
 search.type="search";search.placeholder="Nombre o ID PitchAPI";option(player,"","Seleccionar futbolista");for(const m of [450,900,180,0])option(minimum,String(m),m?m+" min":"Sin mínimo (exploratorio)");
 filters.append(label("Buscar futbolista",search),label("Perfil individual",player),label("Muestra mínima por métrica",minimum));panel.append(coverage,filters,body);host.append(panel);
 const comparison=node("section",null,"ph-comparison");
 comparison.append(node("h3","Comparador individual"),node("p","Compara dos futbolistas de la misma línea nominal o el rendimiento de un mismo jugador en dos temporadas. Usa las muestras recuperadas, no una valoración global del futbolista.","ph-muted"));
 const cmpTools=node("div",null,"ph-tools"),cmpA=node("select"),cmpB=node("select"),cmpSA=node("select"),cmpSB=node("select"),cmpMetric=node("select"),cmpBody=node("div");
 for(const s of api.SEASONS){option(cmpSA,s,s);option(cmpSB,s,s)}
 cmpSA.value="2026/27";cmpSB.value="2026/27";
 for(const m of api.METRICS)option(cmpMetric,m.key,m.label);
 cmpMetric.value="progressive_passes";
 cmpTools.append(label("Jugador A",cmpA),label("Temporada A",cmpSA),label("Jugador B",cmpB),label("Temporada B",cmpSB),label("Indicador",cmpMetric));
 comparison.append(cmpTools,cmpBody);panel.append(comparison);
 style.textContent+=".ph-panel .ph-comparison{margin-top:22px;border-top:2px solid #dce5ed;padding-top:16px}.ph-panel .ph-compare-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0}.ph-panel .ph-compare-card{border:1px solid #dce5ed;border-radius:12px;background:#f7fafc;padding:14px;min-width:0}.ph-panel .ph-compare-card strong{display:block;color:#061747;font-size:26px;margin:6px 0}.ph-panel .ph-compare-track{position:relative;height:12px;background:#e6edf2;border-radius:5px;margin:12px 0;overflow:hidden}.ph-panel .ph-compare-fill{position:absolute;height:100%;border-radius:4px}.ph-panel .ph-compare-zero{position:absolute;top:0;bottom:0;width:1px;background:#8292a5}.ph-panel .ph-compare-note{background:#f1f5fa;border-left:3px solid #124b59;padding:10px 12px;border-radius:6px;font-size:13px;margin:10px 0}@media(max-width:600px){.ph-panel .ph-compare-grid{grid-template-columns:1fr}}";
 const docs=new Map(),calendar=new Map();let competitions=[],closed=false,job=null,data=api.build([]);
 const setStatus=s=>{if(!closed)status.textContent=s};
 const sync=()=>{const busy=Boolean(job);lookup.disabled=busy;load.disabled=busy||!seasonSelect.value;cancel.disabled=!busy;clear.disabled=busy;file.disabled=busy;seasonSelect.disabled=busy;};
 const refreshPlayers=()=>{
  const prior=player.value,q=norm(search.value),p=data.profiles.filter(x=>norm(x.name+" "+x.id+" "+x.aliases.join(" ")+" "+x.lastObservedClub).includes(q));
  player.replaceChildren();option(player,"","Seleccionar futbolista ("+p.length+")");for(const x of p)option(player,x.id,x.name+" · "+x.lastObservedClub+" · "+x.lastObservedSeason);if(p.some(x=>x.id===prior))player.value=prior;renderProfile();
 };
 function renderProfile(){
  body.replaceChildren();const p=data.profiles.find(x=>x.id===player.value);if(!p){body.append(node("p","Selecciona un jugador para consultar su trayectoria por club y temporada.","ph-muted"));return}
  body.append(node("h3",p.name,"ph-title"),node("p","ID "+p.id+" · Último club observado: "+p.lastObservedClub+" ("+p.lastObservedDate+"). No acredita su club contractual actual.","ph-muted"));
  const clubs=p.seasons.flatMap(s=>s.clubs.map(c=>[s.season,c.clubName,c.firstObserved+" → "+c.lastObserved,c.records,c.appearances,fmt(c.minutes.value),fmt(c.advancedMinutes.value)]));
  table(body,["Temporada","Club observado","Fechas documentadas","Registros","PJ con minutos","Min. ficha","Min. avanzado"],clubs);
  table(body,["Temporada","PJ observados","Min. ficha","Cobertura minutos","Min. avanzado","Cobertura avanzada"],p.seasons.map(s=>[s.season,s.appearances||"—",fmt(s.minutes.value),s.minutes.known+"/"+s.minutes.expected,fmt(s.advancedMinutes.value),s.advancedMinutes.known+"/"+s.advancedMinutes.expected]));
  body.append(node("h3","Rendimiento por temporada"),node("p","Totales de la muestra recuperada, no totales oficiales de temporada. Los valores ausentes no se imputan. Los indicadores por 90 min se calculan con minutos de su propio bloque y solo si todas las participaciones observadas tienen esa métrica.","ph-muted"));
  const available=api.METRICS.filter(m=>p.seasons.some(s=>s.metrics[m.key].value!=null));
  table(body,["Indicador",...api.SEASONS.flatMap(s=>[s+" total",s+" /90",s+" cobertura"])],available.map(m=>[m.label,...p.seasons.flatMap(s=>{const x=s.metrics[m.key];return [fmt(x.value),fmt(x.per90),x.observedMatches+"/"+x.appearanceMatches]})]));
  body.append(node("p","Las métricas avanzadas dependen del modelo y de la versión del proveedor. No se calcula una mejora porcentual automática entre versiones o fuentes distintas.","ph-muted"));
  const detail=node("details");detail.append(node("summary","Partidos documentados"));table(detail,["Fecha","Temporada","Club","Min. ficha","Min. avanzado","ID partido"],p.rows.map(r=>[r.matchDate,r.season,r.clubName,fmt(r.minutes),fmt(r.advancedMinutes),r.matchId]));body.append(detail);
 }
 function syncComparison(){
  for(const s of [cmpA,cmpB]){
   const prior=s.value;s.replaceChildren();option(s,"","Seleccionar futbolista");
   for(const p of data.profiles)option(s,p.id,p.name+" · "+p.lastObservedClub);
   if(data.profiles.some(p=>p.id===prior))s.value=prior;
  }
  renderComparison();
 }
 function renderComparison(){
  cmpBody.replaceChildren();
  const a=data.profiles.find(p=>p.id===cmpA.value),b=data.profiles.find(p=>p.id===cmpB.value);
  if(!a||!b){cmpBody.append(node("p","Selecciona los dos perfiles que quieres comparar.","ph-muted"));return}
  const min=Number(minimum.value||450),c=api.compareProfiles(a,cmpSA.value,b,cmpSB.value,cmpMetric.value,min);
  if(!c.ok){cmpBody.append(node("p",c.reason,"ph-compare-note"));return}
  const grid=node("div",null,"ph-compare-grid"),lo=Math.min(0,c.left,c.right),hi=Math.max(0,c.left,c.right),span=hi-lo||1,zero=100*(0-lo)/span;
  for(const [i,p,v] of [[0,a,c.left],[1,b,c.right]]){
   const el=node("div",null,"ph-compare-card"),s=p.seasons.find(x=>x.season===c.seasons[i]);
   el.append(node("h3",p.name),node("p",s.season+" · "+s.clubs.map(x=>x.clubName).join(" / "),"ph-muted"),node("strong",fmt(v)+" /90"),node("span",c.label));
   const track=node("div",null,"ph-compare-track"),fill=node("span",null,"ph-compare-fill"),axis=node("span",null,"ph-compare-zero");
   const end=100*(v-lo)/span;fill.style.left=Math.min(zero,end)+"%";fill.style.width=Math.abs(end-zero)+"%";fill.style.background=i===0?"#124b59":"#aa7b0b";axis.style.left=zero+"%";track.append(fill,axis);el.append(track);
   el.append(node("p",fmt(c.totals[i])+" acumulados · "+fmt(c.minutes[i])+" min · "+c.matches[i]+" partidos","ph-muted"),node("p",(api.ROLE_LABELS[c.roles[i]]||c.roles[i])+" · alineaciones "+c.roleCoverage[i],"ph-muted"));grid.append(el);
  }
  cmpBody.append(grid,node("p","PitchAPI · versión "+c.version+" · "+c.warning+" Comparación descriptiva de la muestra; no indica por sí sola superioridad deportiva.","ph-compare-note"));
  if(min<450)cmpBody.append(node("p","Muestra exploratoria: mínimo inferior a 450 minutos.","ph-muted"));
 }
 function render(){
  data=api.build([...docs.values()],Number(minimum.value||450));coverage.replaceChildren();
  const k=node("div",null,"ph-kpis");for(const [v,t] of [[data.profiles.length,"Identidades de proveedor"],[data.profiles.filter(p=>p.seasons.some(s=>s.appearances>0)).length,"Con minutos documentados"],[docs.size,"Partidos con datos individuales"]]){const e=node("div");e.append(node("strong",v),node("span",t,"ph-metric"));k.append(e)}coverage.append(k);
  table(coverage,["Temporada","Partidos recuperados","Con ficha individual","Con avanzado","Calendario finalizado consultado"],data.coverage.map(c=>[c.season,c.matches,c.players,c.advancedPlayers,calendar.get(c.season)??"No consultado"]));refreshPlayers();syncComparison();
 }
 const add=d=>{const x=compactDocument(d),key=archiveKey(x);if(!docs.has(key))docs.set(key,x);return key};
 function begin(){if(closed||job)return null;job=new AbortController();sync();return job}
 function finish(j){if(job===j){job=null;sync();if(!closed)render()}}
 lookup.addEventListener("click",async()=>{const j=begin();if(!j)return;try{
  const c=await client.competitions({signal:j.signal});if(closed||j.signal.aborted)return;
  competitions=c.filter(x=>x.league_id==="l_1qpFVw"&&api.season(x.season));seasonSelect.replaceChildren();option(seasonSelect,"","Seleccionar temporada");
  competitions.forEach((c,i)=>option(seasonSelect,String(i),api.season(c.season)+" · "+c.season));setStatus(competitions.length?competitions.length+" temporadas/registros disponibles en el almacén.":"No hay temporadas ISL compatibles almacenadas.");
 }catch(e){if(!closed)setStatus(j.signal.aborted?"Consulta cancelada.":"No se pudo consultar la disponibilidad: "+e.message)}finally{finish(j)}});
 seasonSelect.addEventListener("change",sync);
 load.addEventListener("click",async()=>{const c=competitions[Number(seasonSelect.value)];if(!seasonSelect.value||!c)return;const j=begin();if(!j)return;let added=0,skipped=0,unavailable=0;try{
  const all=await client.matches(c.league_id,c.season,{signal:j.signal});if(closed||j.signal.aborted)return;
  const rows=eligibleMatches(c,all),s=api.season(c.season);calendar.set(s,rows.length);
  for(let i=0;i<rows.length;i++){
   if(closed||j.signal.aborted)break;const m=rows[i],key=s+"|"+m.match_id;
   if(docs.has(key)){skipped++;continue}
   setStatus(s+" · leyendo partido "+(i+1)+"/"+rows.length+" desde el almacén privado.");
   try{const b=await client.matchData(m.match_id,{signal:j.signal});if(closed||j.signal.aborted)break;add(makeDocument(c,m,b));added++}catch(e){if(j.signal.aborted||closed)break;unavailable++}
  }
  setStatus(s+" · "+added+" recuperados, "+skipped+" ya cargados, "+unavailable+" no disponibles"+(j.signal.aborted?". Consulta cancelada; se conserva lo recuperado.":". Sin consulta nueva a PitchAPI."));
 }catch(e){setStatus(j.signal.aborted?"Consulta cancelada.":"Error de recuperación: "+e.message)}finally{finish(j)}});
 file.addEventListener("change",async()=>{const j=begin();if(!j)return;let added=0,rejected=0;try{for(const f of file.files||[]){if(closed||j.signal.aborted)break;try{if(f.size>15000000)throw Error("Archivo demasiado grande");const d=JSON.parse(await f.text());if(closed||j.signal.aborted)break;const size=docs.size;add(d);if(docs.size>size)added++}catch{rejected++}}setStatus(added+" partidos importados; "+rejected+" archivos incompatibles. Los duplicados no se suman.")}finally{file.value="";finish(j)}});
 cancel.addEventListener("click",()=>job?.abort());
 clear.addEventListener("click",()=>{if(job)return;docs.clear();calendar.clear();setStatus("Historial en memoria eliminado.");render()});
 search.addEventListener("input",refreshPlayers);
 player.addEventListener("change",()=>{renderProfile();if(!cmpA.value&&player.value){cmpA.value=player.value;renderComparison()}});
 for(const s of [cmpA,cmpB,cmpSA,cmpSB,cmpMetric])s.addEventListener("change",renderComparison);
 minimum.addEventListener("change",render);render();sync();
 return ()=>{closed=true;job?.abort();job=null;docs.clear();calendar.clear();data=api.build([]);panel.remove()};
}
