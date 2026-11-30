// Owner-only YouTube metadata search. No downloads or video processing.
const origin="https://josefebrero2026.github.io";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{...cors,"Cache-Control":"no-store"}});
let last=0,busy=false;
const cache=new Map<string,{time:number,body:unknown}>();
Deno.serve(async req=>{
 if(req.headers.get("origin")&&req.headers.get("origin")!==origin)return reply({error:"Origen no autorizado"},403);
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return reply({error:"Método no permitido"},405);
 try{
 const auth=req.headers.get("authorization")||"";
 if(!/^Bearer [^\s]+$/i.test(auth))return reply({error:"Inicia sesión"},401);
 const url=Deno.env.get("SUPABASE_URL"),owner=Deno.env.get("API_FOOTBALL_ALLOWED_UID"),key=Deno.env.get("YOUTUBE_API_KEY");
 const pk=Deno.env.get("SUPABASE_ANON_KEY")||JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS")||"{}").default;
 if(!url||!owner||!key||!pk)return reply({error:"Configuración incompleta"},503);
 const check=await fetch(url+"/auth/v1/user",{headers:{apikey:pk,Authorization:auth},signal:AbortSignal.timeout(10000)});
 if(!check.ok)return reply({error:"Sesión no válida"},401);
 if((await check.json()).id!==owner)return reply({error:"Acceso reservado al administrador"},403);
 const b=await req.json().catch(()=>null);
 const team=typeof b?.team==="string"?b.team.trim():"";
 const competition=typeof b?.competition==="string"?b.competition.trim():"";
 const season=typeof b?.season==="string"?b.season:"";
 if(!team||team.length>80||!competition||competition.length>80||!/^\d{4}(?:\/\d{2})?$/.test(season))return reply({error:"Revisa los filtros"},400);
 const q=team+" "+competition+" "+season.replace("/","-")+" full match replay";
 const c=cache.get(q);if(c&&Date.now()-c.time<300000)return reply(c.body);
 if(busy||Date.now()-last<10000)return reply({error:"Espera unos segundos antes de otra búsqueda"},429);
 busy=true;last=Date.now();
 try{
 const params=new URLSearchParams({part:"snippet",type:"video",q,videoDuration:"long",videoEmbeddable:"true",maxResults:"20",key});
 const res=await fetch("https://www.googleapis.com/youtube/v3/search?"+params,{signal:AbortSignal.timeout(15000),redirect:"error"});
 if(!res.ok)return reply({error:"YouTube rechazó la consulta",provider_status:res.status},res.status===429?429:502);
 const data=await res.json();
 if(!Array.isArray(data.items))return reply({error:"Respuesta inesperada"},502);
 const items=data.items.filter((x:any)=>/^[A-Za-z0-9_-]{11}$/.test(x.id?.videoId||"")).map((x:any)=>({id:x.id.videoId,title:String(x.snippet?.title||""),channel:String(x.snippet?.channelTitle||""),published:String(x.snippet?.publishedAt||"")}));
 const body={items,query:q,checked_at:new Date().toISOString()};
 if(cache.size>=30)cache.clear();cache.set(q,{time:Date.now(),body});
 return reply(body);
 }finally{busy=false}
 }catch{return reply({error:"No se pudo completar la búsqueda"},502)}
});