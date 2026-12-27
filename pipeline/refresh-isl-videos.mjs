/* Independent, keyless-by-default ISL channel metadata refresh. No media download. */
import {setTimeout as delay} from "node:timers/promises";
import fs from "node:fs/promises";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {ingestVideoLinks} from "./videos.mjs";

async function readJson(file,fallback=null){
 try{return JSON.parse(await fs.readFile(file,"utf8"))}catch(error){if(error.code==="ENOENT")return fallback;throw error}
}
export async function fetchVideoMetadata(url,{maxBytes=1500000,timeout=20000,fetchImpl=globalThis.fetch,sleep=delay}={}){
 const target=new URL(url);
 if(target.protocol!=="https:"||!((target.hostname==="www.youtube.com"&&target.pathname==="/feeds/videos.xml")||(target.hostname==="www.googleapis.com"&&target.pathname==="/youtube/v3/playlistItems")))throw Error("Video metadata endpoint is not allowed");
 // Only retry temporary failures of the public feed. Keep one time budget
 // for all attempts, including the response body. Do not repeat paid API calls.
 const signal=AbortSignal.timeout(timeout),started=Date.now();
 const headers={accept:"application/atom+xml,application/xml,application/json","user-agent":"FA360-Academic-Research/1.0; source-attributed; noncommercial"};
 let response;
 for(let attempt=0;attempt<3;attempt++){
  response=await fetchImpl(url,{headers,signal,redirect:"error"});
  if(response.ok)break;
  await response.body?.cancel?.();
  if(target.hostname!=="www.youtube.com"||attempt===2||![502,503,504].includes(response.status))break;
  const retry=response.headers?.get?.("retry-after")?.trim();
  const wait=retry==null?0:/^\d+$/.test(retry)?Number(retry)*1000:Date.parse(retry)-Date.now();
  const ms=Math.max(1000*2**attempt,wait);
  if(!Number.isFinite(ms)||Date.now()-started+ms>=timeout)break;
  await sleep(ms,undefined,{signal});
 }
 if(!response.ok)throw Error("YouTube metadata source HTTP "+response.status);
 if(Number(response.headers?.get?.("content-length")||0)>maxBytes)throw Error("Video metadata response exceeds size limit");
 // Bound streamed bodies before building a string. Test adapters may provide text() only.
 if(response.body?.getReader){
  const reader=response.body.getReader(),chunks=[];let size=0;
  try{
   for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes){await reader.cancel();throw Error("Video metadata response exceeds size limit")}chunks.push(value)}
  }finally{reader.releaseLock()}
  return Buffer.concat(chunks).toString("utf8");
 }
 const body=await response.text();
 if(Buffer.byteLength(body,"utf8")>maxBytes)throw Error("Video metadata response exceeds size limit");
 return body;
}
export async function refreshISLVideos({output="warehouse",now=new Date().toISOString(),fetchImpl=globalThis.fetch,youtubeKey="",sleep=delay}={}){
 return ingestVideoLinks({output:path.resolve(output),now,readJson,youtubeKey,
  fetchText:(url,options)=>fetchVideoMetadata(url,{...options,fetchImpl,sleep})});
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
 const args=process.argv.slice(2),index=args.indexOf("--output"),output=index>=0&&args[index+1]?args[index+1]:"warehouse";
 refreshISLVideos({output,youtubeKey:process.env.YOUTUBE_API_KEY||""}).then(({status})=>{
  console.log(JSON.stringify(status,null,2));if(status.status!=="ok")process.exitCode=2;
 }).catch(error=>{console.error("ISL video metadata refresh failed:",error.message);process.exitCode=1});
}
