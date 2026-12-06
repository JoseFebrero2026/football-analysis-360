import {normalizeMatch,aggregatePlayers,METRICS,metricPer90,compareScale} from "./player-season-engine.js";
import {createHistoricalClient} from "./historical-engine.js";
import {renderPlayerHistory} from "./player-history-view.js";
const NS="http://www.w3.org/2000/svg";
const COLORS=["#ffbc00","#08a8b7","#dd5777","#8b72dc","#23a877"];
const make=(tag,txt)=>{const x=document.createElement(tag);if(txt!==undefined)x.textContent=txt;return x};
const fmt=v=>v==null||!Number.isFinite(v)?"N/D":v.toLocaleString("es-ES",{maximumFractionDigits:2});
const svg=(tag,attrs={})=>{const x=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,v);return x};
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
function drawRadar(players,target){
 target.replaceChildren();
 const preferred=["progressivePasses","keyPasses","chances","progressiveCarries","tackles","interceptions","shots","recoveries"];
 const axes=compareScale(players,preferred).filter(x=>x.comparable);
 if(axes.length<3){target.append(make("p","Radar no disponible: no hay tres métricas con cobertura completa y un máximo positivo para los cinco jugadores."));return}
 const S=svg("svg",{viewBox:"0 0 720 560",role:"img","aria-label":"Radar relativo por 90 minutos de cinco jugadores; no son percentiles"});
 S.style.cssText="max-width:720px;width:100%;display:block;margin:auto";
 const cx=360,cy=280,R=190,n=axes.length;
 const pt=(i,r)=>{const a=i*2*Math.PI/n-Math.PI/2;return [cx+Math.cos(a)*r,cy+Math.sin(a)*r]};
 for(const ring of [.25,.5,.75,1])S.append(svg("polygon",{points:axes.map((_,i)=>pt(i,R*ring).join(",")).join(" "),fill:"none",stroke:"#d7deea"}));
 axes.forEach((a,i)=>{
  const [x,y]=pt(i,R),[lx,ly]=pt(i,R+48);
  S.append(svg("line",{x1:cx,y1:cy,x2:x,y2:y,stroke:"#c9d4e5"}));
  const t=svg("text",{x:lx,y:ly,"font-size":12,fill:"#061747","text-anchor":lx<cx-15?"end":lx>cx+15?"start":"middle"});
  t.textContent=METRICS.find(m=>m.key===a.key)?.label||a.key;S.append(t);
 });
 players.forEach((p,j)=>{
  const points=axes.map((a,i)=>pt(i,R*metricPer90(p,a.key)/a.max));
  S.append(svg("polygon",{points:points.map(x=>x.join(",")).join(" "),fill:COLORS[j]+"25",stroke:COLORS[j],"stroke-width":2.5}));
  points.forEach(([x,y])=>S.append(svg("circle",{cx:x,cy:y,r:3,fill:COLORS[j]})));
 });
 target.append(S);
 const legend=make("div");legend.className="legend";
 players.forEach((p,i)=>{const span=make("span"),dot=make("i");dot.className="dot";dot.style.background=COLORS[i];span.append(dot,document.createTextNode(p.name+" · "+p.team));legend.append(span)});
 target.append(legend);
 const note=make("p","Escala relativa por indicador: 100 = el mayor valor por 90 de estos cinco jugadores. No equivale a un percentil; no se asigna cero a los valores ausentes.");note.className="small";target.append(note);
}
export function renderPlayerComparison(container,{request}={}){
 const client=createHistoricalClient(request);
 let cancelled=false,busy=false,players=[],matches=[],season="2025/2026";
 const root=make("section");root.className="cmp";
 const style=make("style");style.textContent=STYLES;root.append(style);
 const hero=make("div");hero.className="hero";
 hero.append(make("h2","Comparador ISL · cinco jugadores"),make("p","Datos 2025/26 y 2026/27 almacenados en Supabase · Radar relativo · N/D cuando falta cobertura"));
 const spatialLink=make("a","Abrir estudio visual individual · ISL 2021/22");
 spatialLink.href="./estudio-individual.html";spatialLink.style.color="#ffbc00";hero.append(spatialLink);
 root.append(hero);
 const panel=make("div");panel.className="panel";
 panel.append(make("h3","1. Seleccionar temporada"));
 const seasonSelect=select([["2025/2026","2025/26"],["2026/2027","2026/27"]]);
 seasonSelect.style.maxWidth="220px";
 const load=make("button","Cargar datos almacenados");
 const status=make("div","Seleccione la temporada y pulse Cargar datos almacenados.");status.className="status";
 const progress=make("progress");progress.max=100;progress.value=0;progress.style.cssText="display:none;width:100%;height:13px";
 panel.append(seasonSelect,load,status,progress,make("p","La aplicación consulta Supabase con tu sesión actual. La primera carga puede ser extensa: no abandones la página durante la lectura."));root.append(panel);
 const choices=make("div");choices.className="panel";choices.hidden=true;choices.append(make("h3","2. Seleccionar cinco jugadores"));
 const picker=make("div");picker.className="choices";choices.append(picker);
 const compare=make("button","Comparar cinco jugadores");compare.disabled=true;choices.append(compare);
 const refs=[];
 for(let i=0;i<5;i++){
  const block=make("div");block.className="pick";block.style.borderTopColor=COLORS[i];
  const title=make("strong","Jugador "+(i+1)),teamLabel=make("label","Equipo"),playerLabel=make("label","Jugador");
  const team=select([["","Seleccionar equipo"]]),player=select([["","Seleccionar jugador"]]);
  block.append(title,teamLabel,team,playerLabel,player);picker.append(block);refs.push({team,player});
 }
 root.append(choices);
 const result=make("div");result.className="panel";result.hidden=true;
 result.append(make("h3","3. Rendimiento comparado"));
 const radarHost=make("div"),tableHost=make("div");tableHost.className="table-wrap";
 const note=make("p","Los valores son acumulaciones de las filas de cada partido. El radar utiliza una escala relativa, no percentiles ni rankings por posición.");note.className="small";
 result.append(note,radarHost,tableHost);root.append(result);container.append(root);
 const disposeHistory=renderPlayerHistory(root,{client});
 function refresh(i){
  const pair=refs[i],old=pair.player.value;
  pair.player.replaceChildren(new Option("Seleccionar jugador",""));
  players.filter(p=>p.teams.some(t=>t.id===pair.team.value)).forEach(p=>pair.player.add(new Option(p.name+" · "+p.minutes+" min",p.id)));
  if([...pair.player.options].some(o=>o.value===old))pair.player.value=old;
  const ids=refs.map(x=>x.player.value).filter(Boolean);
  compare.disabled=ids.length!==5||new Set(ids).size!==5;result.hidden=true;
 }
 refs.forEach((x,i)=>{x.team.onchange=()=>refresh(i);x.player.onchange=()=>refresh(i)});
 function progressText(text,isError=false){status.textContent=text;status.className="status"+(isError?" error":"")}
 load.onclick=async()=>{
  if(busy||cancelled)return;
  busy=true;load.disabled=true;seasonSelect.disabled=true;choices.hidden=true;result.hidden=true;
  season=seasonSelect.value;progress.style.display="block";progress.value=0;
  try{
   progressText("Consultando calendario de "+season+"...");
   matches=(await client.matches("l_1qpFVw",season)).filter(m=>m.status==="finished");
   if(!matches.length)throw Error("La temporada no tiene partidos finalizados almacenados.");
   const rows=[],errors=[];let cursor=0,done=0;
   async function worker(){
    while(cursor<matches.length&&!cancelled){
     const m=matches[cursor++];
     try{
      let blocks;
      for(let a=1;a<=3;a++){
       try{blocks=await client.matchData(m.match_id);break}
       catch(e){if(a===3)throw e;await new Promise(r=>setTimeout(r,a*900))}
      }
      rows.push(...normalizeMatch(m,blocks,season));
     }catch(e){errors.push(m.match_id+" · "+String(e.message||e))}
     done++;progress.value=100*done/matches.length;
     if(done%4===0||done===matches.length)progressText("Consultados "+done+"/"+matches.length+" partidos"+(errors.length?" · errores "+errors.length:""));
    }
   }
   await Promise.all([worker(),worker()]);
   if(cancelled)return;
   if(errors.length)throw Error("No se mostrará una temporada parcialmente cargada. Partidos sin lectura: "+errors.slice(0,8).join("; "));
   players=aggregatePlayers(rows);
   const teams=[...new Map(players.flatMap(p=>p.teams.map(t=>[t.id,t.name]))).entries()].sort((a,b)=>a[1].localeCompare(b[1],"es"));
   refs.forEach(x=>{
    x.team.replaceChildren(new Option("Seleccionar equipo",""));
    teams.forEach(([id,label])=>x.team.add(new Option(label,id)));
    x.player.replaceChildren(new Option("Seleccionar jugador",""));
   });
   choices.hidden=false;compare.disabled=true;
   progressText("Temporada "+season+" · "+matches.length+" partidos finalizados · "+players.length+" jugadores identificados. Los datos no observados se muestran como N/D.");
  }catch(e){if(!cancelled)progressText("Carga incompleta: "+String(e.message||e),true)}
  finally{busy=false;load.disabled=false;seasonSelect.disabled=false;progress.style.display="none"}
 };
 compare.onclick=()=>{
  if(compare.disabled||cancelled)return;
  const five=refs.map(x=>players.find(p=>p.id===x.player.value)).filter(Boolean);
  if(five.length!==5)return;
  drawRadar(five,radarHost);
  tableHost.replaceChildren();
  const t=make("table"),thead=make("thead"),h=make("tr");
  ["Indicador",...five.map(p=>p.name)].forEach(x=>h.append(make("th",x)));
  thead.append(h);t.append(thead);
  const tb=make("tbody");
  function row(label,values){const tr=make("tr");tr.append(make("td",label));values.forEach(x=>tr.append(make("td",x)));tb.append(tr)}
  row("Equipo",five.map(p=>p.team));
  row("Partidos",five.map(p=>String(p.appearances)));
  row("Minutos",five.map(p=>String(p.minutes)));
  METRICS.forEach(m=>row(m.label+" /90",five.map(p=>fmt(metricPer90(p,m.key)))));
  t.append(tb);tableHost.append(t);result.hidden=false;
 };
 return ()=>{cancelled=true;disposeHistory();root.remove()};
}
