// FA360: owner-only Soccer Data diagnostic; no key, provider payload or private data in Git.
const origin="https://josefebrero2026.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,"Cache-Control":"no-store"}});
const clubs:Record<string,string>={goa:"team_fecrpn4bt7zv",mumbai:"team_yfhmwa6fav47"};
const diagnostics={
 configuration:{code:"SD_CONFIGURATION",message:"No se pudo leer la configuración de acceso"},
 auth_request:{code:"SD_AUTH_REQUEST",message:"No se pudo verificar la sesión con Supabase"},
 auth_response:{code:"SD_AUTH_RESPONSE",message:"No se pudo leer la verificación de la sesión"},
 key_preparation:{code:"SD_KEY_PREPARATION",message:"No se pudo preparar SOCCER_DATA_KEY para la consulta; vuelve a copiar la clave desde Soccer Data"},
 request_preparation:{code:"SD_REQUEST_PREPARATION",message:"No se pudo preparar la consulta solicitada"},
 provider_request:{code:"SD_PROVIDER_REQUEST",message:"No se pudo completar la petición a Soccer Data"},
 provider_response:{code:"SD_PROVIDER_RESPONSE",message:"No se pudo leer la respuesta de Soccer Data"}
} as const;
type Stage=keyof typeof diagnostics;
type FailureKind="timeout"|"aborted"|"invalid_json"|"invalid_header"|"type_error"|"unexpected";
const failureKind=(error:unknown):FailureKind=>{
 const name=error instanceof Error||error instanceof DOMException?error.name:"";
 if(name==="TimeoutError")return "timeout";
 if(name==="AbortError")return "aborted";
 if(name==="SyntaxError")return "invalid_json";
 if(name==="TypeError")return "type_error";
 return "unexpected";
};
const fail=(stage:Stage,kind:FailureKind)=>{
 const {code,message}=diagnostics[stage];
 console.error({code,stage,kind});
 return reply({ok:false,error:message+" ["+code+"/"+kind+"]",code,stage,kind});
};
let last=0;
Deno.serve(async req=>{
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({ok:false,error:"Origen no autorizado"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({ok:false,error:"Método no permitido"},405);
 let stage:Stage="configuration";
 try{
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [^\s]+$/i.test(auth))return reply({ok:false,error:"Inicia sesión"},401);
 const url=Deno.env.get("SUPABASE_URL"),owner=Deno.env.get("API_FOOTBALL_ALLOWED_UID");
 let pub=Deno.env.get("SUPABASE_ANON_KEY");
 if(!pub)pub=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default;
 if(!url||!owner||!pub)return reply({ok:false,error:"Configuración de acceso incompleta"},503);
 stage="auth_request";
 const check=await fetch(url+"/auth/v1/user",{headers:{apikey:pub,Authorization:auth},signal:AbortSignal.timeout(10000),redirect:"error"});
 if(!check.ok)return reply({ok:false,error:"Sesión no válida"},401);
 stage="auth_response";
 const user=await check.json();
 if(user.id!==owner)return reply({ok:false,error:"Acceso reservado al administrador"},403);
 stage="key_preparation";
 const key=(Deno.env.get("SOCCER_DATA_KEY")||"").trim();
 if(!key)return reply({ok:false,error:"Falta SOCCER_DATA_KEY en Secrets"});
 if(/[\r\n]/.test(key))return fail(stage,"invalid_header");
 let providerHeaders:Headers;
 try{providerHeaders=new Headers({"X-Api-Key":key,Accept:"application/json"});}
 catch{return fail(stage,"invalid_header");}
 stage="request_preparation";
 const body=await req.json().catch(()=>null);
 let path="";
 if(body?.action==="matches"&&Object.hasOwn(clubs,body.club)){
 const q=new URLSearchParams({competition_id:"competition_vff2g8ztwqzb",season_id:"season_lrh53qex64og",team_id:clubs[body.club],status:"finished",per_page:"100",sort:"-utc_date"});
 path="/matches?"+q;
 }else if(["player-stats","stats"].includes(body?.action)&&typeof body.match_id==="string"&&/^match_[a-z0-9]{12}$/.test(body.match_id)){
 path="/matches/"+body.match_id+"/"+body.action;
 }else return reply({ok:false,error:"Consulta no permitida"},400);
 // Local best-effort throttle; the provider enforces the real account-wide quota.
 if(Date.now()-last<7000)return reply({ok:false,error:"Espera al menos siete segundos entre consultas."});
 last=Date.now();
 stage="provider_request";
 const res=await fetch("https://api.soccer-data.co/v1"+path,{headers:providerHeaders,signal:AbortSignal.timeout(15000),redirect:"error"});
 const quota=res.headers.get("X-Daily-Quota-Remaining");
 if(!res.ok){
 const messages:Record<number,string>={401:"Clave no válida o revocada",403:"Endpoint no incluido en el plan",404:"Estadísticas no disponibles o partido desconocido",409:"Partido todavía en juego",429:"Límite del proveedor alcanzado"};
 return reply({ok:false,error:messages[res.status]||"Error del proveedor",provider_status:res.status,remaining:quota});
 }
 stage="provider_response";
 const json=await res.json();
 if(!json||!Object.hasOwn(json,"data")||(body.action!=="stats"&&!Array.isArray(json.data)))return reply({ok:false,error:"Respuesta inesperada del proveedor"});
 return reply({ok:true,source:"Soccer Data",checked_at:new Date().toISOString(),remaining:quota,data:json.data,meta:json.meta||null});
 }catch(error){return fail(stage,failureKind(error))}
});
