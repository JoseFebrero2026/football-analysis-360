/* FA360 · Official ISL video metadata, never video bytes or playback evidence.
 * A failed attempt writes diagnostics only; the last valid catalog is unchanged.
 * API credentials are optional. A failed API attempt falls back to the public feed.
 */
import fs from "node:fs/promises";
import path from "node:path";
import {randomUUID} from "node:crypto";

export const OFFICIAL_CHANNEL_ID="UCJk-aQ7NZtqYtpcqKDt_vZg";
export const OFFICIAL_FEED_URL="https://www.youtube.com/feeds/videos.xml?channel_id="+OFFICIAL_CHANNEL_ID;
export const VIDEO_CATALOG_FILE="videos/isl-catalog.json",VIDEO_STATUS_FILE="videos/isl-status.json";
const CHANNEL_NAME="Indian Super League official",API_URL="https://www.googleapis.com/youtube/v3/playlistItems";
const ATOM="http://www.w3.org/2005/Atom",YT="http://www.youtube.com/xml/schemas/2015";
const VIDEO_ID=/^[A-Za-z0-9_-]{11}$/;
const record=x=>!!x&&typeof x==="object"&&!Array.isArray(x);
const text=x=>typeof x==="string"&&x.trim().length>0;
const fail=message=>{throw Error(message)};

export function validVideoTimestamp(value){
 if(typeof value!=="string")return false;
 const m=value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|[+-]\d{2}:\d{2})$/);
 if(!m||Number(m[4])>23||Number(m[5])>59||Number(m[6])>59)return false;
 if(m[7]!=="Z"&&(Number(m[7].slice(1,3))>23||Number(m[7].slice(4))>59))return false;
 const date=new Date(Date.UTC(Number(m[1]),Number(m[2])-1,Number(m[3])));
 return Number.isFinite(date.getTime())&&date.toISOString().slice(0,10)===value.slice(0,10)&&Number.isFinite(Date.parse(value));
}

function xmlDecode(value){
 const entities={amp:"&",lt:"<",gt:">",quot:'"',apos:"'"};
 if(/&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/.test(value))fail("Invalid XML entity in official feed");
 return value.replace(/&([^;]+);/g,(_match,entity)=>{
  if(Object.hasOwn(entities,entity))return entities[entity];
  const code=entity.startsWith("#x")?parseInt(entity.slice(2),16):Number(entity.slice(1));
  if(!Number.isInteger(code)||!(code===9||code===10||code===13||code>=32&&code<=0xD7FF||code>=0xE000&&code<=0xFFFD||code>=0x10000&&code<=0x10FFFF))fail("Invalid XML character in official feed");
  return String.fromCodePoint(code);
 });
}

// Small, bounded XML reader for Atom. No DTDs, external entities or HTML fallback.
function atomDocument(xml){
 if(typeof xml!=="string"||!xml.trim()||xml.length>1500000)fail("Official feed is empty or oversized");
 xml=xml.replace(/^\uFEFF/,"");
 const tokens=/<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<\/[A-Za-z_][\w.:-]*\s*>|<[A-Za-z_][\w.:-]*(?:\s+[A-Za-z_][\w.:-]*\s*=\s*(?:"[^"<]*"|'[^'<]*'))*\s*\/?>|[^<]+/g;
 const stack=[];let root=null,cursor=0,nodes=0;
 for(const match of xml.matchAll(tokens)){
  if(match.index!==cursor)fail("Malformed official Atom feed");
  const token=match[0];cursor=match.index+token.length;
  if(token.startsWith("<!--")||token.startsWith("<?"))continue;
  if(token.startsWith("<![CDATA[")){
   if(!stack.length)fail("CDATA outside official feed");
   stack.at(-1).text+=token.slice(9,-3);continue;
  }
  if(token.startsWith("</")){
   if(!stack.length||stack.at(-1).tag!==token.slice(2,-1).trim())fail("Unbalanced official Atom feed");
   stack.pop();continue;
  }
  if(token.startsWith("<")){
   if(++nodes>15000||stack.length>32)fail("Official feed exceeds XML limits");
   const tag=token.match(/^<([A-Za-z_][\w.:-]*)/)[1],attrs=new Map();
   const namespaces={...(stack.at(-1)?.namespaces||{xml:"http://www.w3.org/XML/1998/namespace"})};
   for(const a of token.matchAll(/\s+([A-Za-z_][\w.:-]*)\s*=\s*(?:"([^"<]*)"|'([^'<]*)')/g)){
    if(attrs.has(a[1]))fail("Duplicate XML attribute in official feed");
    const value=xmlDecode(a[2]??a[3]);attrs.set(a[1],value);
    if(a[1]==="xmlns")namespaces[""]=value;
    else if(a[1].startsWith("xmlns:"))namespaces[a[1].slice(6)]=value;
   }
   const parts=tag.split(":"),prefix=parts.length===2?parts[0]:"";
   if(parts.length>2||prefix&&!namespaces[prefix])fail("Unknown XML namespace in official feed");
   const node={tag,name:parts.at(-1),namespace:namespaces[prefix]||"",namespaces,children:[],text:""};
   if(stack.length)stack.at(-1).children.push(node);
   else if(root)fail("Multiple roots in official feed");
   else root=node;
   if(!token.endsWith("/>"))stack.push(node);
   continue;
  }
  if(!stack.length){if(token.trim())fail("Content outside official feed")}
  else stack.at(-1).text+=xmlDecode(token);
 }
 if(cursor!==xml.length||stack.length||root?.name!=="feed"||root.namespace!==ATOM)fail("Expected a complete official Atom feed");
 return root;
}
const children=(node,namespace,name)=>node.children.filter(x=>x.namespace===namespace&&x.name===name);
function scalar(node,namespace,name,{optional=false}={}){
 const found=children(node,namespace,name);
 if(optional&&!found.length)return null;
 if(found.length!==1||found[0].children.length||!found[0].text.trim())fail("Missing or ambiguous "+name+" in official video metadata");
 return found[0].text.trim();
}
function videoEntry(id,title,published,now,source){
 if(!VIDEO_ID.test(id||"")||!text(title)||!validVideoTimestamp(published))fail("Invalid official video ID, title or publication date");
 return {id,title:title.trim(),published:new Date(published).toISOString(),url:"https://www.youtube.com/watch?v="+id,
  channel:CHANNEL_NAME,channel_id:OFFICIAL_CHANNEL_ID,metadata_reverified_at:now,source,
  metadata_only:true,playback_verified:false,
  match_candidate:/(?:\b(?:vs|versus|full match|highlights|replay)\b|\bv\.(?=\s|$))/i.test(title)};
}

export function parseOfficialFeed(xml,now){
 if(!validVideoTimestamp(now))fail("Invalid video metadata check timestamp");
 const root=atomDocument(xml),rootChannel=scalar(root,YT,"channelId",{optional:true});
 // The live channel feed omits UC at the root; every entry still requires the full ID.
 if(rootChannel!==null&&rootChannel!==OFFICIAL_CHANNEL_ID&&rootChannel!==OFFICIAL_CHANNEL_ID.slice(2))fail("Official feed channel identity mismatch");
 const entries=children(root,ATOM,"entry"),ids=new Set();
 if(!entries.length)fail("Official feed returned no video entries; previous catalog retained");
 return entries.map(entry=>{
  if(scalar(entry,YT,"channelId")!==OFFICIAL_CHANNEL_ID)fail("Official video channel identity mismatch");
  const item=videoEntry(scalar(entry,YT,"videoId"),scalar(entry,ATOM,"title"),scalar(entry,ATOM,"published"),now,"Official channel Atom feed");
  if(ids.has(item.id))fail("Duplicate video ID in official feed");ids.add(item.id);return item;
 });
}

export function validateVideoCatalog(doc){
 if(!record(doc)||doc.schema!=="fa360.video-links-v1"||doc.channel_id!==OFFICIAL_CHANNEL_ID||!Array.isArray(doc.items)||!doc.items.length)fail("Previous video catalog is not valid");
 const ids=new Set();
 for(const v of doc.items){
  if(!record(v)||!VIDEO_ID.test(v.id||"")||ids.has(v.id)||v.url!=="https://www.youtube.com/watch?v="+v.id||v.channel!==CHANNEL_NAME||v.channel_id!==undefined&&v.channel_id!==OFFICIAL_CHANNEL_ID||!text(v.title)||!validVideoTimestamp(v.published)||!validVideoTimestamp(v.metadata_reverified_at)||v.first_seen!==undefined&&!validVideoTimestamp(v.first_seen))fail("Previous video catalog has invalid metadata");
  ids.add(v.id);
 }
 return doc;
}

async function youtubeAPI(fetchText,key,now,{publicationFrom,maxPages}){
 const videos=new Map(),playlist="UU"+OFFICIAL_CHANNEL_ID.slice(2),tokens=new Set();
 let page="",pages=0,stoppedReason="playlist-exhausted";
 do{
  const query=new URLSearchParams({part:"snippet,contentDetails",playlistId:playlist,maxResults:"50",key});
  if(page)query.set("pageToken",page);
  const raw=await fetchText(API_URL+"?"+query,{maxBytes:3500000});
  if(!raw)fail("YouTube Data API returned no document");
  let response;try{response=JSON.parse(raw)}catch{fail("YouTube Data API returned invalid JSON")}
  if(response?.error)fail("YouTube Data API returned an error"+(Number.isInteger(response.error.code)?" ("+response.error.code+")":""));
  if(!record(response)||response.kind!=="youtube#playlistItemListResponse"||!Array.isArray(response.items)||response.nextPageToken!==undefined&&typeof response.nextPageToken!=="string")fail("YouTube Data API returned an unexpected schema");
  pages++;
  for(const entry of response.items){
   if(!record(entry)||!record(entry.snippet)||!record(entry.contentDetails))fail("YouTube Data API returned incomplete playlist metadata");
   const snippet=entry.snippet,id=entry.contentDetails.videoId||snippet.resourceId?.videoId;
   if(["Deleted video","Private video"].includes(snippet.title))continue;
   if(snippet.channelId!==OFFICIAL_CHANNEL_ID||snippet.videoOwnerChannelId!==undefined&&snippet.videoOwnerChannelId!==OFFICIAL_CHANNEL_ID)fail("YouTube API channel identity mismatch");
   const video=videoEntry(id,snippet.title,entry.contentDetails.videoPublishedAt,now,"YouTube Data API");
   if(Date.parse(video.published)>=Date.parse(publicationFrom))videos.set(video.id,video);
  }
  page=response.nextPageToken||"";
  if(page){
   if(tokens.has(page))fail("YouTube Data API repeated a pagination token");tokens.add(page);
   if(!response.items.length)fail("YouTube Data API returned an empty intermediate page");
  }
 }while(page&&pages<maxPages);
 if(page)stoppedReason="page-limit";
 if(!videos.size)fail("YouTube Data API returned no video metadata in the publication window");
 return {items:[...videos.values()],method:"youtube-data-api",coverage:{scope:"paged-api",complete:false,
  publication_from:publicationFrom,pages,truncated:!!page,stopped_reason:stoppedReason,
  upload_playlist_exhausted:!page,all_match_broadcasts_verified:false}};
}

export async function writeVideoJson(file,value){
 await fs.mkdir(path.dirname(file),{recursive:true});
 const temporary=file+".tmp-"+process.pid+"-"+randomUUID();
 try{
  await fs.writeFile(temporary,JSON.stringify(value,null,2)+"\n",{encoding:"utf8",flag:"wx"});
  await fs.rename(temporary,file);
 }finally{await fs.rm(temporary,{force:true})}
}
function safeError(error,key){
 let message=String(error?.message||error);
 if(key)message=message.split(key).join("[redacted]");
 return message.replace(/https?:\/\/[^\s]+/g,url=>url.split("?")[0]).replace(/\b(?:key|api_key|token)=[^\s&]+/gi,"credential=[redacted]").slice(0,260);
}
function previousSuccess(prior){
 if(!prior)return null;
 if(validVideoTimestamp(prior.last_success_at))return prior.last_success_at;
 if(prior.status==="ok"&&validVideoTimestamp(prior.updated_at))return prior.updated_at;
 return prior.items.map(v=>v.metadata_reverified_at).sort((a,b)=>Date.parse(b)-Date.parse(a))[0];
}

export async function ingestVideoLinks({output,now,fetchText,readJson,writeJson=writeVideoJson,youtubeKey="",publicationFrom="2026-07-01T00:00:00Z",maxPages=15}){
 if(!validVideoTimestamp(now)||!validVideoTimestamp(publicationFrom)||!Number.isInteger(maxPages)||maxPages<1||maxPages>50)fail("Invalid video refresh configuration");
 const catalogFile=path.join(output,VIDEO_CATALOG_FILE),statusFile=path.join(output,VIDEO_STATUS_FILE);
 let prior=null,priorWarning=null;
 try{const old=await readJson(catalogFile,null);if(old)prior=validateVideoCatalog(old)}catch{priorWarning="Previous catalog unreadable or invalid; not used as a fallback"}
 const attempts=[];let result=null;
 async function attempt(method,run){
  try{const data=await run();attempts.push({method,status:"ok",metadata_items:data.items.length});return data}
  catch(error){attempts.push({method,status:"unavailable",error:safeError(error,youtubeKey)});return null}
 }
 if(youtubeKey)result=await attempt("youtube-data-api",()=>youtubeAPI(fetchText,youtubeKey,now,{publicationFrom,maxPages}));
 if(!result)result=await attempt("official-channel-feed",async()=>({
  items:parseOfficialFeed(await fetchText(OFFICIAL_FEED_URL,{maxBytes:1500000}),now),method:"official-channel-feed",
  coverage:{scope:"recent-feed",complete:false,publication_from:null,pages:1,truncated:null,
   stopped_reason:"recent-feed-window",upload_playlist_exhausted:false,all_match_broadcasts_verified:false}
 }));
 const status={schema:"fa360.isl-video-status-v1",source:"Official ISL YouTube channel",channel_id:OFFICIAL_CHANNEL_ID,
  status:prior?"stale":"unavailable",checked_at:now,last_attempt_at:now,last_success_at:previousSuccess(prior),method:prior?.method||null,
  video_links:prior?.items.length||0,metadata_rechecked:0,retained:prior?.items.length||0,
  metadata_only:true,playback_verified:false,coverage:prior?.coverage||null,attempts,
  fallback_used:attempts.length>1&&result?.method==="official-channel-feed",error:null,
  ...(priorWarning?{prior_warning:priorWarning}:{})};
 if(!result){
  status.error=attempts.map(a=>a.method+": "+a.error).join("; ").slice(0,600);
  await writeJson(statusFile,status);
  return {count:status.video_links,status,catalog:prior};
 }
 const collected=new Map((prior?.items||[]).map(v=>[v.id,{...v,channel_id:OFFICIAL_CHANNEL_ID,
  metadata_only:true,playback_verified:false,verification_status:"not_rechecked_this_run"}]));
 for(const entry of result.items){
  const old=collected.get(entry.id);
  collected.set(entry.id,{...old,...entry,first_seen:old?.first_seen||old?.metadata_reverified_at||now,verification_status:"metadata_rechecked"});
 }
 const items=[...collected.values()].sort((a,b)=>Date.parse(b.published)-Date.parse(a.published)||a.id.localeCompare(b.id));
 const rechecked=result.items.length,retained=items.length-rechecked;
 const coverage={...result.coverage,source_items:rechecked,indexed_items:items.length,retained_items:retained};
 const catalog={schema:"fa360.video-links-v1",provider:"Indian Super League YouTube",channel_id:OFFICIAL_CHANNEL_ID,
  channel_url:"https://www.youtube.com/@IndianSuperLeague",updated_at:now,last_success_at:now,last_attempt_at:now,
  status:"ok",method:result.method,metadata_only:true,playback_verified:false,coverage,
  coverage_note:result.method==="youtube-data-api"?"Uploads filtered by publication date; not verified match-season coverage. Inspect pagination limits. Playback and full-match integrity are not checked.":"Recent channel uploads only; no complete season or historical coverage. Playback and full-match integrity are not checked.",
  copyright:"Official links/metadata only. No video or screenshots downloaded.",
  retention:"Known links retain their last metadata check. Items absent from this response are not reverified and may no longer be public. See isl-status.json for the latest attempt.",items};
 validateVideoCatalog(catalog);
 try{await writeJson(catalogFile,catalog)}catch(error){
  status.error="Could not publish video catalog: "+safeError(error,youtubeKey);status.failure_stage="persistence";
  await writeJson(statusFile,status);return {count:status.video_links,status,catalog:prior};
 }
 Object.assign(status,{status:"ok",last_success_at:now,method:result.method,video_links:items.length,metadata_rechecked:rechecked,retained,coverage});
 await writeJson(statusFile,status);
 return {count:items.length,status,catalog};
}
