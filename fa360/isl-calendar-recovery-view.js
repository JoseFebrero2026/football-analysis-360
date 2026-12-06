import {ISL_2526_REFERENCE} from "./isl-official-calendar-engine.js";
const make=(t,s)=>{const e=document.createElement(t);if(s!==undefined)e.textContent=String(s);return e};
const fmt=v=>v==null?"N/D":String(v);
const labels={same:"Coincide ID y clubes",storedOnly:"Solo almacenado · conservar",candidate:"En proveedor · candidato a recuperar",notLocated:"No localizado en ambas listas",review:"Identidad o cruce por revisar"};
function table(headers,rows){const wrap=make("div");wrap.className="table-wrap";const t=make("table"),h=make("thead"),tr=make("tr");headers.forEach(x=>tr.append(make("th",x)));h.append(tr);t.append(h);const b=make("tbody");for(const values of rows){const r=make("tr");values.forEach(x=>r.append(make("td",fmt(x))));b.append(r)}t.append(b);wrap.append(t);return wrap}
export function drawCalendarSources(host,r){
 host.replaceChildren(make("h3","Contraste de fuentes · ISL 2025/26"));
 const cards=make("div");cards.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));gap:8px;margin:12px 0";
 const counters=[["Cruces oficiales",r.official],["Cruces almacenados",r.stored.located],["Cruces del proveedor",r.provider.located],["IDs coincidentes",r.rows.filter(x=>x.state==="same").length],["Candidatos a recuperar",r.candidates.length],["No localizados en ambas listas",r.rows.filter(x=>x.state==="notLocated").length]];
 for(const [label,value] of counters){const c=make("div");c.style.cssText="border:1px solid #d6e0ea;border-top:3px solid #ffbc00;border-radius:8px;padding:12px";const n=make("strong",value);n.style.cssText="display:block;font-size:23px";c.append(n,make("span",label));cards.append(c)}host.append(cards);
 host.append(make("p","Proveedor: "+r.providerReturned+" registros devueltos · "+r.providerNonFinal+" sin estado final · cuota restante: "+fmt(r.quotaRemaining)+" · consulta fuente: "+fmt(r.providerUpdatedAt)+". Almacén: "+r.stored.stored+" finalizados, "+r.storedNonFinal+" no finalizados."));
 host.append(make("p",r.clean?"Contraste de identidad sin incidencias detectadas. Los candidatos necesitan verificación de fecha y marcador oficial antes de escribir en la base.":"Hay discrepancias de identidad o cruces. No se habilita un plan de recuperación automático."));
 const exceptions=r.rows.filter(x=>x.state!=="same");
 const rows=exceptions.map(x=>[x.clubA+" / "+x.clubB,labels[x.state],x.storedIds.join(", ")||null,x.providerIds.join(", ")||null,x.providerMatch?.date,x.providerMatch?.homeGoals!=null&&x.providerMatch?.awayGoals!=null?x.providerMatch.homeGoals+"–"+x.providerMatch.awayGoals:null]);
 host.append(make("h3","Cruces que requieren atención"),table(["Cruce oficial","Estado","IDs almacenados","IDs proveedor","Fecha proveedor","Marcador proveedor"],rows));
 if(r.identityIssues.length||r.stored.issues.length||r.provider.issues.length){const d=make("details");d.append(make("summary","Incidencias de identidad y ámbito"),...r.identityIssues.map(x=>make("p",x)),...r.stored.issues.map(x=>make("p","Almacén: "+x.id+" · "+x.reason)),...r.provider.issues.map(x=>make("p","Proveedor: "+x.id+" · "+x.reason)));host.append(d)}
 const info=make("p","No se han leído bloques ni modificado Supabase. Si un cruce no aparece en ambas listas, no se puede afirmar que el proveedor nunca lo ofrezca. Los IDs de candidatos no acreditan el contenido estadístico, la fecha o el marcador oficial.");info.className="small";host.append(info);
 if(r.candidates.length){const button=make("button","Exportar candidatos a recuperar (JSON)");button.onclick=()=>{
  const data={schema:r.schema,season:r.season,leagueId:r.leagueId,providerUpdatedAt:r.providerUpdatedAt,generatedAt:new Date().toISOString(),candidates:r.candidates,notes:"Vista previa de solo lectura. Verificar calendario oficial y contrato de almacenamiento antes de importar."};
  const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=make("a");a.href=url;a.download="FA360-ISL-2025-26-candidatos-calendario.json";document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
 };host.append(button)}
 const link=make("a","Auditar y reparar bloques ausentes de partidos ya almacenados");link.href="./historico-isl.html";link.target="_blank";link.rel="noopener noreferrer";const p=make("p");p.append(link);host.append(p);
 const src=make("p");for(const s of ISL_2526_REFERENCE.sources){const a=make("a",s.label);a.href=s.url;a.target="_blank";a.rel="noopener noreferrer";src.append(a,document.createTextNode(" · "))}host.append(src);
}
