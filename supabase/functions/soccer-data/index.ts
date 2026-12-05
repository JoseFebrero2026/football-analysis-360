// FA360: owner-only Soccer Data diagnostic; no key, provider payload or private data in Git.
const origin="https://josefebrero2026.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,"Cache-Control":"no-store"}});
const clubs:Record<string,string>={goa:"team_fecrpn4bt7zv",mumbai:"team_yfhmwa6fav47"};
let last=0;
Deno.serve(async req=>{
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({ok:false,error:"Origen no autorizado"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({ok:false,error:"Método no permitido"},405);
 try{
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [^\s]+$/i.test(auth))return reply({ok:false,error:"Inicia sesión"},401);
 const url=Deno.env.get("SUPABASE_URL"),owner=Deno.env.get("API_FOOTBALL_ALLOWED_UID");
 let pub=Deno.env.get("SUPABASE_ANON_KEY");
 if(!pub)pub=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default;
 if(!url||!owner||!pub)return reply({ok:false,error:"Configuración de acceso incompleta"},503);
 const check=await fetch(url+"/auth/v1/user",{headers:{apikey:pub,Authorization:auth},signal:AbortSignal.timeout(10000),redirect:"error"});
 if(!check.ok)return reply({ok:false,error:"Sesión no válida"},401);
 const user=await check.json();
 if(user.id!==owner)return reply({ok:false,error:"Acceso reservado al administrador"},403);
 const key=Deno.env.get("SOCCER_DATA_KEY");
 if(!key)return reply({ok:false,error:"Falta SOCCER_DATA_KEY en Secrets"});
 const body=await req.json().catch(()=>null);
 let path="";
 if(body?.action==="matches"&&Object.hasOwn(clubs,body.club)){
 const q=new URLSearchParams({competition_id:"competition_vff2g8ztwqzb",season_id:"season_lrh53qex64og",team_id:clubs[body.club],status:"finished",per_page:"100",sort:"-utc_date"});
 path="/matches?"+q;
 }else if(body?.action==="live-matches"&&Object.hasOwn(clubs,body.club)){
 const q=new URLSearchParams({competition_id:"competition_vff2g8ztwqzb",team_id:clubs[body.club],status:"live",per_page:"20"});
 path="/matches?"+q;
 }else if(["live-timeline","timeline","live-stats"].includes(body?.action)&&typeof body.match_id==="string"&&/^match_[a-z0-9]{12}$/.test(body.match_id)){
 path="/matches/"+body.match_id+"/"+body.action;
 }else if(["player-stats","stats"].includes(body?.action)&&typeof body.match_id==="string"&&/^match_[a-z0-9]{12}$/.test(body.match_id)){
 path="/matches/"+body.match_id+"/"+body.action;
 }else return reply({ok:false,error:"Consulta no permitida"},400);
 // Local best-effort throttle; the provider enforces the real account-wide quota.
 if(Date.now()-last<7000)return reply({ok:false,error:"Espera al menos siete segundos entre consultas."});
 last=Date.now();
 const res=await fetch("https://api.soccer-data.co/v1"+path,{headers:{"X-Api-Key":key,Accept:"application/json"},signal:AbortSignal.timeout(15000),redirect:"error"});
 const quota=res.headers.get("X-Daily-Quota-Remaining");
 const json=await res.json().catch(()=>null);
 if(!res.ok){
 const messages:Record<number,string>={401:"Clave no válida o revocada",403:"Endpoint no incluido en el plan",404:"Estadísticas no disponibles o partido desconocido",409:body.action.startsWith("live-")?"Partido no esta en directo":"Partido todavia en juego",429:"Límite del proveedor alcanzado"};
 return reply({ok:false,error:messages[res.status]||"Error del proveedor",provider_status:res.status,remaining:quota});
 }
 if(!json||!Object.hasOwn(json,"data")||(["matches","live-matches","player-stats"].includes(body.action)&&!Array.isArray(json.data)))return reply({ok:false,error:"Respuesta inesperada del proveedor"});
 return reply({ok:true,source:"Soccer Data",checked_at:new Date().toISOString(),remaining:quota,data:json.data,meta:json.meta||null});
 }catch{return reply({ok:false,error:"No se pudo completar la consulta"})}
});
