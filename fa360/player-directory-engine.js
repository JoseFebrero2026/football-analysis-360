// FA360 · Directorio de evidencia de identidad deportiva. No fusiones automáticas.
const FIELDS=Object.freeze(["country","heightCm","dateOfBirth","publishedPosition","pastPosition","footEvidence"]);
const text=v=>typeof v==="string"&&v.trim().length>0;
const date=v=>typeof v==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v;
const official=v=>{try{const u=new URL(v);return u.protocol==="https:"&&["www.indiansuperleague.com","indiansuperleague.com","fcgoa.in","www.fcgoa.in"].includes(u.hostname)&&!u.username&&!u.password}catch{return false}};
export const normalizeText=v=>String(v??"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function ageAt(birth,asOf){
 if(!date(birth)||!date(asOf)||birth>asOf)return null;
 const n=Number(asOf.slice(0,4))-Number(birth.slice(0,4))-(asOf.slice(5)<birth.slice(5)?1:0);
 return n>=0&&n<=100?n:null;
}
export function validateEvidence(data){
 if(data?.schema!=="fa360.player-evidence-v1"||!date(data.checkedAt)||!Array.isArray(data.records))throw Error("Registro de evidencia inválido");
 const seen=new Set(),providerIds=new Set();
 for(const r of data.records){
  if(![r.rosterId,r.name,r.clubId,r.league].every(text)||!date(r.snapshotDate)||seen.has(r.rosterId))throw Error("Identidad archivada inválida o duplicada");
  seen.add(r.rosterId);
  const x=r.identity;
  if(x?.source!=="ISL oficial"||typeof x.id!=="string"||!/^\d+$/.test(x.id)||!official(x.url)||!new RegExp("-"+x.id+"-[^/]+-profile$").test(new URL(x.url).pathname)||!date(x.reviewedAt)||!official(x.rosterSource)||!text(x.method)||providerIds.has(x.id))throw Error("Vínculo de identidad sin revisar o duplicado");
  providerIds.add(x.id);
  if(!r.fields||typeof r.fields!=="object"||Array.isArray(r.fields))throw Error("Campos de evidencia inválidos");
  for(const [k,e] of Object.entries(r.fields)){
   if(!FIELDS.includes(k)||!official(e?.url)||!date(e.checkedAt)||e.checkedAt>data.checkedAt||(e.publishedAt!==null&&(!date(e.publishedAt)||e.publishedAt>e.checkedAt)))throw Error("Evidencia de campo no válida: "+k);
   if(k==="heightCm"?!(Number.isInteger(e.value)&&e.value>=100&&e.value<=250):k==="dateOfBirth"?(!date(e.value)||e.value>e.checkedAt):!text(e.value))throw Error("Valor de campo no válido: "+k);
  }
  if(!Array.isArray(r.contractEvents))throw Error("Eventos contractuales inválidos");
  for(const e of r.contractEvents){
   if(![e.club,e.kind,e.term].every(text)||!date(e.announcedAt)||!date(e.checkedAt)||e.announcedAt>e.checkedAt||e.checkedAt>data.checkedAt||!official(e.url))throw Error("Anuncio contractual sin evidencia");
  }
 }
 return data;
}
export function buildDirectory(snapshots,evidence){
 validateEvidence(evidence);
 if(!Array.isArray(snapshots))throw Error("Plantillas no válidas");
 const records=new Map(evidence.records.map(r=>[r.rosterId,r])),seen=new Set(),out=[];
 for(const s of snapshots){
  if(s?.schema!=="fa360.club-roster-snapshot-v1"||![s.club_id,s.league,s.team].every(text)||!Array.isArray(s.players)||s.record_count!==s.players.length)throw Error("Plantilla no válida");
  for(const p of s.players){
   if(![p.id,p.name,p.season].every(text)||p.league!==s.league||p.team!==s.team||!date(p.original_snapshot_date)||seen.has(p.id))throw Error("Registro de plantilla no válido o duplicado");
   seen.add(p.id);
   const r=records.get(p.id);
   // Exact reviewed snapshot binding: no fallback to names, shirt, position or other provider IDs.
   const matched=r&&r.name===p.name&&r.clubId===s.club_id&&r.league===p.league&&r.snapshotDate===p.original_snapshot_date?r:null;
   out.push({rosterId:p.id,identity:matched?.identity??null,name:p.name,clubId:s.club_id,club:p.team,competition:p.league,season:p.season,snapshotDate:p.original_snapshot_date,rosterSource:typeof p.source_url==="string"&&p.source_url.startsWith("https://")?p.source_url:null,position:p.position||null,shirt:Number.isInteger(p.shirt_number)&&p.shirt_number>=0?p.shirt_number:null,reportedAge:Number.isInteger(p.age)&&p.age>=0&&p.age<=100?p.age:null,
    fields:matched?.fields??{},contractEvents:matched?.contractEvents??[],currentContract:null,snapshotMetrics:Object.fromEntries(["appearances","minutes","goals","assists"].map(k=>[k,typeof p[k]==="number"&&Number.isFinite(p[k])&&p[k]>=0?p[k]:null])),statisticalScope:p.statistical_scope||null,metricAvailability:["minutes","goals","assists","appearances"].some(k=>typeof p[k]==="number"&&Number.isFinite(p[k])),linkedProviders:[]});
  }
 }
 return out.sort((a,b)=>a.name.localeCompare(b.name,"es")||a.rosterId.localeCompare(b.rosterId));
}
export function filterDirectory(records,{clubId="",query="",position="",country="",minimumHeight=null,maximumAge=null,asOf}={}){
 if(!Array.isArray(records)||!date(asOf)||minimumHeight!==null&&(!Number.isFinite(minimumHeight)||minimumHeight<0)||maximumAge!==null&&(!Number.isFinite(maximumAge)||maximumAge<0))throw Error("Filtros no válidos");
 return records.filter(p=>(!clubId||p.clubId===clubId)&&(!query||normalizeText(p.name+" "+p.rosterId+" "+(p.identity?.id||"")).includes(normalizeText(query)))&&(!position||p.position===position)).map(p=>{
  const checks=[];
  if(country)checks.push(p.fields.country?.value==null?"pending":p.fields.country.value===country?"included":"excluded");
  if(minimumHeight!==null){const h=p.fields.heightCm?.value;checks.push(h==null?"pending":h>=minimumHeight?"included":"excluded")}
  if(maximumAge!==null){const age=ageAt(p.fields.dateOfBirth?.value,asOf);checks.push(age==null?"pending":age<=maximumAge?"included":"excluded")}
  return {player:p,status:checks.includes("excluded")?"excluded":checks.includes("pending")?"pending":"included"};
 });
}
