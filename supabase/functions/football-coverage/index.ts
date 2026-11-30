// Initial owner-only diagnostic. No external API key in source.
const origin = "https://josefebrero2026.github.io";
const cors = {"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
function reply(body:unknown,status=200){return Response.json(body,{status,headers:{...cors,"Cache-Control":"no-store"}})}
Deno.serve(async(req)=>{
 if(req.headers.get("origin") && req.headers.get("origin")!==origin)return reply({error:"Origen no autorizado"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Método no permitido"},405);
 try{
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [^\s]+$/i.test(auth))return reply({error:"Inicia sesión"},401);
 const url=Deno.env.get("SUPABASE_URL");
 const owner=Deno.env.get("API_FOOTBALL_ALLOWED_UID");
 const key=Deno.env.get("API_FOOTBALL_KEY");
 let publicKey=Deno.env.get("SUPABASE_ANON_KEY");
 if(!publicKey){const keys=JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}");publicKey=keys.default;}
 if(!url||!owner||!key||!publicKey)return reply({error:"Configuración del servidor incompleta"},503);
 const check=await fetch(url+"/auth/v1/user",{headers:{apikey:publicKey,Authorization:auth},signal:AbortSignal.timeout(10000)});
 if(!check.ok)return reply({error:"Sesión no válida"},401);
 const user=await check.json();
 if(user.id!==owner)return reply({error:"Acceso reservado al administrador"},403);
 const body=await req.json().catch(()=>null);
 const country=body?.country;
 if(country!=="Spain"&&country!=="India")return reply({error:"Selecciona España o India"},400);
 const action=body?.action??"coverage";
 if(!["coverage","standings","fixtures","teams"].includes(action))return reply({error:"Consulta no permitida"},400);
 let endpoint="leagues?country="+encodeURIComponent(country);
 if(action!=="coverage"){
 const league=body?.league,season=body?.season;
 if(!Number.isInteger(league)||league<1||league>100000||!Number.isInteger(season)||season<1900||season>2100)return reply({error:"Competición o temporada no válida"},400);
 endpoint=action+"?league="+league+"&season="+season;
 if(action==="fixtures")endpoint+="&timezone=Europe%2FMadrid";
 }
 const upstream=await fetch("https://v3.football.api-sports.io/"+endpoint,{headers:{"x-apisports-key":key},signal:AbortSignal.timeout(15000),redirect:"error"});
 if(!upstream.ok)return reply({error:"Proveedor no disponible",provider_status:upstream.status},502);
 const data=await upstream.json();
 if(Object.keys(data.errors||{}).length)return reply({error:"El proveedor devolvió un error; comprueba el plan, la clave y la cuota."},502);
 if(!Array.isArray(data.response))return reply({error:"Respuesta inesperada"},502);
 if(action!=="coverage")return reply({source:"API-Football",action,country,league:body.league,season:body.season,checked_at:new Date().toISOString(),items:data.response});
 const leagues=data.response.map((x:any)=>({id:x.league?.id,name:x.league?.name,type:x.league?.type,seasons:(x.seasons||[]).map((y:any)=>({year:y.year,current:y.current,coverage:y.coverage}))}));
 return reply({source:"API-Football",country,checked_at:new Date().toISOString(),leagues});
 }catch{return reply({error:"No se pudo completar la consulta"},502)}
});
