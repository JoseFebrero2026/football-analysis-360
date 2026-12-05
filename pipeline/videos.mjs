/* FA360 Official Indian Super League video-link catalog.
 * Video bytes and frames are NOT downloaded. Metadata refreshed weekly.
 * YouTube Data API when the key is configured; otherwise official channel Atom feed.
 */
import path from "node:path";
const CHANNEL="UCJk-aQ7NZtqYtpcqKDt_vZg";
// Previously discovered official video links remain indexed; source refresh is tracked per item.
const xmlDecode=x=>String(x||"").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&#39;/g,"'");
const xmlTag=(x,t)=>xmlDecode(x.match(new RegExp("<"+t+">([\\s\\S]*?)</"+t+">","i"))?.[1]?.trim()||"");
export function parseOfficialFeed(xml,now) {
 return [...String(xml).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(m=>{
  const id=xmlTag(m[1],"yt:videoId"),title=xmlTag(m[1],"title"),published=xmlTag(m[1],"published");
  if(!/^[A-Za-z0-9_-]{11}$/.test(id))return null;
  return {id,title,published,url:"https://www.youtube.com/watch?v="+id,channel:"Indian Super League official",
   metadata_reverified_at:now,source:"Official channel Atom feed",
   match_candidate:/\b(vs|v\.|full match|highlights|replay)\b/i.test(title)};
 }).filter(Boolean);
}
async function youtubeAPI(fetchText,key,now){
 const playlist="UU"+CHANNEL.slice(2),cutoff="2026-07-01T00:00:00Z";
 const videos=[];let page="",pages=0;
 do{
  const q=new URLSearchParams({part:"snippet,contentDetails",playlistId:playlist,maxResults:"50",key});
  if(page)q.set("pageToken",page);
  const raw=await fetchText("https://www.googleapis.com/youtube/v3/playlistItems?"+q,{maxBytes:3500000});
  if(!raw)break;
  const response=JSON.parse(raw);
  if(response.error)throw Error("YouTube Data API returned error");
  const items=response.items||[];
  if(!items.length)break;
  for(const item of items){
   const id=item.contentDetails?.videoId||item.snippet?.resourceId?.videoId;
   const title=item.snippet?.title||"",published=item.contentDetails?.videoPublishedAt||item.snippet?.publishedAt||"";
   if(/^[A-Za-z0-9_-]{11}$/.test(id)&&published>=cutoff&&title!=="Deleted video"&&title!=="Private video"){
    videos.push({id,title,published,url:"https://www.youtube.com/watch?v="+id,
      channel:"Indian Super League official",metadata_reverified_at:now,source:"YouTube Data API",
      match_candidate:/\b(vs|v\.|full match|highlights|replay)\b/i.test(title)});
   }
  }
  if(items.some(x=>(x.contentDetails?.videoPublishedAt||"")<cutoff))break;
  page=response.nextPageToken||"";pages++;
 }while(page&&pages<15);
 return {items:videos,method:"youtube-data-api",pages};
}
export async function ingestVideoLinks({output,now,fetchText,readJson,writeJson,youtubeKey=""}){
 const dest=path.join(output,"videos","isl-catalog.json");
 const prior=await readJson(dest,{items:[]});
 let result,method="";
 try{
  if(youtubeKey){result=await youtubeAPI(fetchText,youtubeKey,now);method=result.method}
  else{
   const url="https://www.youtube.com/feeds/videos.xml?channel_id="+CHANNEL;
   const feed=await fetchText(url,{maxBytes:1500000});
   if(!feed)throw Error("Official channel feed not available");
   result={items:parseOfficialFeed(feed,now),method:"official-channel-feed",pages:1};
   method=result.method;
  }
  const collected=new Map((prior.items||[]).filter(x=>/^[A-Za-z0-9_-]{11}$/.test(x.id||"")).map(v=>[v.id,{...v,verification_status:"not_rechecked_this_run"}]));
  for(const entry of result.items){
   const old=collected.get(entry.id)||{};
   collected.set(entry.id,{...old,...entry,first_seen:old.first_seen||now,
    metadata_reverified_at:now,verification_status:"metadata_rechecked"});
  }
  const items=[...collected.values()].sort((a,b)=>b.published.localeCompare(a.published));
  await writeJson(dest,{schema:"fa360.video-links-v1",provider:"Indian Super League YouTube",channel_id:CHANNEL,
   channel_url:"https://www.youtube.com/@IndianSuperLeague",
   updated_at:now,status:"ok",method,
   coverage_note:method==="youtube-data-api"?"Current-season upload list. No guarantee of all live match broadcasts.":"Recent uploads only. An API key is needed for comprehensive season indexing.",
   copyright:"Official links/metadata only. No video or screenshots downloaded.",
   retention:"Known video URLs are preserved and each item records its last metadata verification. Older links are not guaranteed still public.",
   items});
  return {count:items.length,status:{source:"Official ISL YouTube channel",status:"ok",method,video_links:items.length}};
 }catch(e){
  const valid=(prior.items||[]).map(v=>({...v,verification_status:"source_unavailable_not_rechecked"}));
  await writeJson(dest,{schema:"fa360.video-links-v1",channel_id:CHANNEL,updated_at:now,status:"unavailable",
   error:String(e.message||e).slice(0,200),items:valid,
   retention:"Previously indexed official links retained but not reverified during this failed run. No video bytes stored."});
  return {count:valid.length,status:{source:"Official ISL YouTube channel",status:"unavailable",
   error:String(e.message||e).slice(0,200),retained:valid.length}};
 }
}
