import {summarizeClubSpatial} from "./player-season-spatial-engine.js";
import {compareSpatialPair} from "./player-spatial-comparison-engine.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":typeof v==="number"?v.toLocaleString("es-ES",{maximumFractionDigits:2}):String(v);
const ns="http://www.w3.org/2000/svg";
function svg(tag,attrs={},text){const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e}
function select(items){const el=make("select");for(const [v,t] of items)el.add(new Option(t,v));return el}
function field(name,control){const l=make("label",name);l.append(control);return l}
function cellColor(r){return r>.75?"#e85f4d":r>.5?"#ff962d":r>.25?"#ffc342":"#f5e29b"}
function map(p,maximum,unit){
 const c=make("article");c.className="card";c.style.cssText="min-width:0;border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;padding:12px;background:white";
 c.append(make("h3",p.name),make("p",p.club+" · "+p.id));
 const s=svg("svg",{viewBox:"0 0 105 74",role:"img","aria-label":"Distribución espacial de "+p.name+" en "+unit});s.style.cssText="display:block;width:100%;height:auto;max-height:300px";
 s.append(svg("rect",{width:105,height:74,rx:1.5,fill:"#103f49"}));
 p.values.forEach((v,i)=>{if(v<=0||!maximum)return;const q=v/maximum,r=svg("rect",{x:i%16*105/16,y:Math.floor(i/16)*68/12,width:105/16,height:68/12,fill:cellColor(q),opacity:.92});r.append(svg("title",{},fmt(v)+" "+unit+" · "+p.raw[i]+" acciones localizadas"));s.append(r)});
 const g=svg("g",{stroke:"#dcefed","stroke-width":.28,fill:"none"});
 g.append(svg("rect",{x:.5,y:.5,width:104,height:67}),svg("path",{d:"M52.5 .5V67.5 M.5 13.84H16.5V54.16H.5 M104.5 13.84H88.5V54.16H104.5 M.5 24.84H5.5V43.16H.5 M104.5 24.84H99.5V43.16H104.5"}),svg("circle",{cx:52.5,cy:34,r:9.15}));s.append(g,svg("text",{x:52.5,y:72,"font-size":2.5,"text-anchor":"middle",fill:"#fff"},"Dirección de ataque →"));c.append(s,make("p",fmt(p.located)+" acciones localizadas de "+fmt(p.total)+" observadas."));
 return c;
}
function table(headers,rows){const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");for(const values of rows){const r=make("tr");values.forEach(x=>r.append(make("td",fmt(x))));b.append(r)}t.append(b);wrap.append(t);return wrap}
function legend(max,unit){
 const r=make("div");r.style.cssText="display:flex;gap:8px;flex-wrap:wrap;font-size:12px;align-items:center;margin:10px 0";
 if(max===0){r.append(make("span","Escala común: 0 "+unit+" observados."));return r}
 for(const [a,b] of [[0,.25],[.25,.5],[.5,.75],[.75,1]]){
  const item=make("span"),swatch=make("i");swatch.style.cssText="display:inline-block;width:12px;height:12px;margin-right:4px;background:"+cellColor((a+b)/2);
  item.append(swatch,document.createTextNode(fmt(a*max)+"–"+fmt(b*max)+" "+unit));r.append(item)
 }
 return r;
}
export function drawSpatialComparison(host,pair){
 host.replaceChildren();host.hidden=false;
 const same=pair.a.clubId===pair.b.clubId,venue=select([["all","Todos los encuentros"],["home","Local"],["away","Visitante"]]),mode=select([["share","Distribución porcentual por celda"],["per90","Acciones localizadas por 90 minutos"]]),scope=select([["all","Muestras observadas"],["common","Solo partidos comunes por indicador"]]);
 scope.disabled=!same;if(same)scope.value="common";
 const a=select([]),b=select([]),controls=make("div");controls.className="choices";controls.append(field("Condición",venue),field("Normalización",mode),field("Alcance",scope),field("Jugador A · "+pair.a.club,a),field("Jugador B · "+pair.b.club,b));
 const result=make("div"),intro=make("p","Misma temporada y fuente PitchAPI, leída desde Supabase. Los clubes pueden tener calendarios y rivales diferentes. La comparación es descriptiva; no acredita el rol, no mide ocupación sin balón y no establece un ranking.");intro.className="small";
 host.append(make("h3","Comparador espacial · "+pair.season),intro,controls,result);
 function fill(el,list){const old=el.value;el.replaceChildren(new Option("Seleccionar jugador",""));for(const p of list)el.add(new Option(p.name+" · "+p.id,p.id));if(list.some(p=>p.id===old))el.value=old;el.disabled=!list.length}
 function draw(){
  result.replaceChildren();if(!a.value||!b.value){result.append(make("p","Selecciona dos identidades distintas."));return}
  try{
   const c=compareSpatialPair(pair,{playerA:a.value,playerB:b.value,venue:venue.value,mode:mode.value,common:scope.value==="common"});
   result.append(table(["Club","Partidos almacenados","Leídos","Errores","Sin leer"],c.coverage.map(x=>[x.club,x.stored,x.read,x.failed,x.unread])));
   const unit=c.mode==="share"?"%":"acciones /90";
   for(const m of c.metrics){
    const section=make("section");section.style.margin="20px 0";section.append(make("h3",m.key==="heat"?"Mapa de actividad registrada":"Mapa de localización de remates"));
    if(m.commonMatches!==null)section.append(make("p","Encuentros comunes con dato en ambos jugadores: "+m.commonMatches+"."));
    section.append(table(["Jugador","Partidos con dato","Partidos con evidencia","Conflictos","Minutos conocidos del indicador","Partidos sin minutos","Acciones observadas","Con coordenadas"],m.players.map(p=>[p.name,p.records,p.observedMatches,p.conflicts,p.minutes,p.unknown,p.total,p.located])));
    if(!m.comparable){
     section.append(make("p","Comparación gráfica no disponible. "+m.players.filter(p=>p.reason).map(p=>p.name+": "+p.reason).join(" ")));
    }else{
     const grid=make("div");grid.className="choices";grid.append(...m.players.map(p=>map(p,m.maximum,unit)));section.append(grid,legend(m.maximum,unit));
    }
    result.append(section);
   }
   const note=make("p","Porcentajes calculados sobre acciones localizadas de cada jugador. Las tasas solo se calculan con minutos positivos conocidos y, para remates, todas las coordenadas disponibles. No se imputan ceros ni se extrapola a encuentros sin cobertura. La escala es común a ambos mapas de cada indicador, no entre indicadores.");note.className="small";result.append(note);
  }catch(e){result.append(make("p","Comparación no disponible: "+String(e.message||e)))}
 }
 function refresh(){fill(a,summarizeClubSpatial(pair.a,venue.value).players);fill(b,summarizeClubSpatial(pair.b,venue.value).players);draw()}
 venue.onchange=refresh;mode.onchange=scope.onchange=a.onchange=b.onchange=draw;refresh();
}

 // Cards from exactly the comparison model returned by compareSpatialPair.
 export function comparisonReportCharts(c){
  if(!c||!Array.isArray(c.metrics)||c.metrics.length!==2)throw Error("Comparación espacial no válida.");
  const unit=c.mode==="share"?"%":"acciones /90",cards=[];
  for(const m of c.metrics){
   const title=m.key==="heat"?"Actividad registrada":"Localización de remates";
   for(let i=0;i<2;i++){
    const p=m.players[i],card=m.comparable?map(p,m.maximum,unit):make("article");
    card.className="card";
    if(!m.comparable){
     card.append(make("h3",p.name),make("p",p.club+" · "+p.id),make("p","N/D · "+(p.reason||"El otro candidato no permite una comparación gráfica.")));
    }
    const heading=make("strong",title+" · candidato "+(i===0?"A":"B"));card.prepend(heading);
    if(m.comparable)card.append(legend(m.maximum,unit));
    card.append(make("p","Partidos con dato: "+p.records+" · minutos conocidos: "+fmt(p.minutes)+" · sin minutos: "+p.unknown+(m.commonMatches!==null?" · comunes: "+m.commonMatches:"")));
    cards.push(card);
   }
  }
  return cards;
 }
