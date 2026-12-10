import test from "node:test";
import assert from "node:assert/strict";
import {ingestVideoLinks,parseOfficialFeed,validateVideoCatalog,validVideoTimestamp,OFFICIAL_FEED_URL,VIDEO_CATALOG_FILE,VIDEO_STATUS_FILE} from "../pipeline/videos.mjs";
import {CHANNEL,NOW,feed,apiItem,apiPage} from "./fixtures/isl-video-feed.mjs";

async function ingest({previous=null,fetchText=async()=>feed(),...options}={}){
 const writes=new Map(),calls=[];
 const result=await ingestVideoLinks({output:"test-only",now:NOW,readJson:async()=>structuredClone(previous),
  fetchText:async(url,settings)=>{calls.push(url);return fetchText(url,settings)},
  writeJson:async(file,value)=>writes.set(file,structuredClone(value)),...options});
 return {...result,writes,calls};
}

test("Atom identity, entities, timezone and metadata-only scope are validated",()=>{
 const rows=parseOfficialFeed(feed([{title:"Synthetic Goa v. Odisha & replay → 'test'"}]),NOW);
 assert.equal(rows.length,1);assert.equal(rows[0].channel_id,CHANNEL);
 assert.equal(rows[0].title,"Synthetic Goa v. Odisha & replay → 'test'");
 assert.equal(rows[0].published,"2026-12-09T03:00:00.000Z");
 assert.equal(rows[0].match_candidate,true);assert.equal(rows[0].metadata_only,true);assert.equal(rows[0].playback_verified,false);
 assert.equal(rows[0].metadata_reverified_at,NOW);assert.equal(rows[0].video_data,undefined);
 const cdata=feed().replace("Synthetic FC Goa vs Odisha highlights","<![CDATA[Synthetic & replay]]>");
 assert.equal(parseOfficialFeed(cdata,NOW)[0].title,"Synthetic & replay");
 const numeric=feed().replace("Synthetic FC Goa vs Odisha highlights","Test &#x1F3C6; &#39; replay &amp;lt;");
 assert.equal(parseOfficialFeed(numeric,NOW)[0].title,"Test 🏆 ' replay &lt;");
});

test("HTML, empty feeds, malformed XML and foreign channels cannot certify a refresh",()=>{
 const valid=feed();
 for(const xml of ["<html><body>Verify request</body></html>","",feed([]),valid.slice(0,-7),valid.replace("</entry>","</title>"),
  valid.replace("http://www.w3.org/2005/Atom","https://example.test/atom"),feed([{}],{channel:"other-channel"}),feed([{channel:"other-channel"}]),
  valid.replace(/<yt:channelId>[^<]+<\/yt:channelId>/g,""),valid.replace("<entry>","<entry><!DOCTYPE fake>"),valid+"<feed/>",
  feed([{},{}]),valid.replace("highlights","&unknown;")])assert.throws(()=>parseOfficialFeed(xml,NOW));
});

test("live feed root without UC identifies the same channel; every video keeps the full ID",()=>{
 // Root identity observed in the public ISL Atom response on 2026-12-10.
 // The video entry remains synthetic and is never published as production data.
 const rootId=CHANNEL.slice(2),xml=feed([{}],{channel:rootId}).replace("<yt:channelId>","<id>yt:channel:"+rootId+"</id><yt:channelId>");
 const rows=parseOfficialFeed(xml,NOW);
 assert.equal(rows.length,1);assert.equal(rows[0].channel_id,CHANNEL);
 for(const foreign of ["X"+rootId.slice(1),"UU"+rootId,rootId.slice(1)]){
  assert.throws(()=>parseOfficialFeed(feed([{}],{channel:foreign}),NOW),/feed channel identity mismatch/);
 }
 assert.throws(()=>parseOfficialFeed(feed([{channel:rootId}],{channel:rootId}),NOW),/video channel identity mismatch/);
 assert.throws(()=>parseOfficialFeed(feed([{channel:"foreign-channel"}],{channel:rootId}),NOW),/video channel identity mismatch/);
});

test("invalid IDs and calendar dates are rejected rather than silently omitted",()=>{
 for(const row of [{id:"short"},{id:"abcdefghij!"},{title:" "},{published:""},{published:"2026-02-30T00:00:00Z"},
  {published:"2026-12-09"},{published:"2026-12-09T24:00:00Z"},{published:"2026-12-09T12:61:00Z"},{published:"2026-12-09T12:00:00+25:00"}]){
  assert.throws(()=>parseOfficialFeed(feed([row]),NOW));
 }
 assert.equal(validVideoTimestamp("2024-02-29T00:00:00Z"),true);
 assert.equal(validVideoTimestamp("2026-02-29T00:00:00Z"),false);
 assert.throws(()=>parseOfficialFeed(feed(),"bad-time"));
});

test("keyless ingestion calls only the public feed and publishes honest coverage",async()=>{
 const result=await ingest();
 assert.deepEqual(result.calls,[OFFICIAL_FEED_URL]);assert.equal(result.status.status,"ok");
 assert.equal(result.status.checked_at,NOW);assert.equal(result.status.last_attempt_at,NOW);assert.equal(result.status.last_success_at,NOW);
 assert.equal(result.catalog.schema,"fa360.video-links-v1");assert.equal(result.catalog.coverage.scope,"recent-feed");
 assert.equal(result.catalog.coverage.complete,false);assert.equal(result.catalog.coverage.all_match_broadcasts_verified,false);
 assert.equal(result.catalog.items[0].verification_status,"metadata_rechecked");
 assert.equal(result.catalog.items[0].first_seen,NOW);assert.equal(result.status.metadata_rechecked,1);
 assert.equal(result.writes.size,2);assert.equal(validateVideoCatalog(result.catalog),result.catalog);
});

test("refresh retains old item dates and first_seen while rechecking only returned items",async()=>{
 const first=await ingest({fetchText:async()=>feed([{id:"abcdefghijk"},{id:"zyxwvutsrqp",title:"Synthetic older link"}])});
 const later="2026-12-10T19:00:00.000Z";
 const second=await ingest({previous:first.catalog,now:later,fetchText:async()=>feed([{title:"Synthetic revised title"},{id:"11122233344"}])});
 assert.equal(second.count,3);assert.equal(second.status.metadata_rechecked,2);assert.equal(second.status.retained,1);
 const retained=second.catalog.items.find(x=>x.id==="zyxwvutsrqp"),rechecked=second.catalog.items.find(x=>x.id==="abcdefghijk");
 assert.equal(retained.metadata_reverified_at,NOW);assert.equal(retained.verification_status,"not_rechecked_this_run");
 assert.equal(rechecked.first_seen,NOW);assert.equal(rechecked.metadata_reverified_at,later);
 assert.equal(rechecked.title,"Synthetic revised title");assert.equal(first.catalog.items.length,2);
});

test("a failed attempt never rewrites or revalidates the last valid catalog",async()=>{
 const first=await ingest();
 for(const fetchText of [async()=>"<html>Verification</html>",async()=>feed([]),async()=>{throw Error("Network error")}]){
  const second=await ingest({previous:first.catalog,now:"2026-12-10T19:00:00.000Z",fetchText});
  assert.equal(second.status.status,"stale");assert.equal(second.status.last_success_at,NOW);assert.equal(second.status.metadata_rechecked,0);
  assert.deepEqual(second.catalog,first.catalog);assert.equal(second.writes.has("test-only/"+VIDEO_CATALOG_FILE),false);
  assert.equal(second.writes.size,1);assert.equal(second.writes.get("test-only/"+VIDEO_STATUS_FILE).status,"stale");
  assert.deepEqual(second.status.coverage,first.catalog.coverage);assert.equal(second.status.method,first.catalog.method);
 }
 const empty=await ingest({fetchText:async()=>"<html>Verification</html>"});
 assert.equal(empty.status.status,"unavailable");assert.equal(empty.status.last_success_at,null);assert.equal(empty.catalog,null);
 assert.equal(empty.writes.has("test-only/"+VIDEO_CATALOG_FILE),false);
});

test("API errors fall back to Atom and diagnostics redact credentials",async()=>{
 const key="synthetic-test-secret";
 const result=await ingest({youtubeKey:key,fetchText:async url=>{
  if(url.includes("googleapis"))throw Error("Failed https://www.googleapis.com/youtube/v3/playlistItems?key="+key+" token=private-value");
  return feed();
 }});
 assert.equal(result.calls.length,2);assert.equal(result.calls[1],OFFICIAL_FEED_URL);
 assert.equal(result.status.status,"ok");assert.equal(result.status.fallback_used,true);assert.equal(result.status.method,"official-channel-feed");
 assert.deepEqual(result.status.attempts.map(x=>x.status),["unavailable","ok"]);
 assert.ok(!JSON.stringify(result.status).includes(key));assert.ok(!JSON.stringify(result.status).includes("private-value"));
});

test("API schema, channel, empty responses and broken pagination fall back safely",async()=>{
 for(const raw of [null,"not json",JSON.stringify({error:{code:403,message:"private diagnostic"}}),JSON.stringify({items:[]}),apiPage([]),
  apiPage([apiItem({channel:"foreign"})]),apiPage([apiItem({published:"2026-02-30T00:00:00Z"})])]){
  const result=await ingest({youtubeKey:"test-key",fetchText:async url=>url.includes("googleapis")?raw:feed()});
  assert.equal(result.status.method,"official-channel-feed");assert.equal(result.status.attempts[0].status,"unavailable");
 }
 const repeated=await ingest({youtubeKey:"test-key",fetchText:async url=>url.includes("googleapis")?apiPage([apiItem()],"same-token"):feed()});
 assert.equal(repeated.status.method,"official-channel-feed");assert.match(repeated.status.attempts[0].error,/pagination/);
});

test("API pagination counts pages and exposes truncation, not full match coverage",async()=>{
 const response=await ingest({youtubeKey:"test-key",fetchText:async url=>{
  const q=new URL(url).searchParams;
  assert.equal(q.get("playlistId"),"UU"+CHANNEL.slice(2));assert.equal(q.get("maxResults"),"50");
  return q.has("pageToken")?apiPage([apiItem({id:"zyxwvutsrqp"})]):apiPage([apiItem(),apiItem({id:"11122233344",published:"2026-06-30T12:00:00Z"})],"page-two");
 }});
 assert.equal(response.status.method,"youtube-data-api");assert.equal(response.count,2);assert.equal(response.catalog.coverage.pages,2);
 assert.equal(response.catalog.coverage.truncated,false);assert.equal(response.catalog.coverage.upload_playlist_exhausted,true);
 assert.equal(response.catalog.coverage.complete,false);assert.equal(response.catalog.playback_verified,false);
 const limited=await ingest({youtubeKey:"test-key",maxPages:1,fetchText:async()=>apiPage([apiItem()],"more")});
 assert.equal(limited.catalog.coverage.pages,1);assert.equal(limited.catalog.coverage.truncated,true);
 assert.equal(limited.catalog.coverage.stopped_reason,"page-limit");assert.equal(limited.catalog.coverage.upload_playlist_exhausted,false);
});

test("legacy cached IDs remain usable but malformed caches are not called valid fallback",async()=>{
 const first=await ingest(),legacy=structuredClone(first.catalog);
 delete legacy.items[0].channel_id;delete legacy.items[0].first_seen;delete legacy.last_success_at;
 const refreshed=await ingest({previous:legacy,now:"2026-12-10T19:00:00.000Z"});
 assert.equal(refreshed.catalog.items[0].channel_id,CHANNEL);assert.equal(refreshed.catalog.items[0].first_seen,NOW);
 legacy.items[0].url="https://example.test/video";
 const failed=await ingest({previous:legacy,fetchText:async()=>"<html>blocked</html>"});
 assert.equal(failed.status.status,"unavailable");assert.equal(failed.count,0);assert.match(failed.status.prior_warning,/invalid/);
 assert.equal(failed.writes.has("test-only/"+VIDEO_CATALOG_FILE),false);
});

test("publication failure still writes failure diagnostics without a false success",async()=>{
 const first=await ingest(),writes=[];
 const result=await ingest({previous:first.catalog,writeJson:async(file,value)=>{
  if(file.endsWith(VIDEO_CATALOG_FILE))throw Error("Simulated disk failure");
  writes.push(value);
 }});
 assert.equal(result.status.status,"stale");assert.equal(result.status.last_success_at,NOW);
 assert.equal(result.status.failure_stage,"persistence");assert.equal(result.status.metadata_rechecked,0);
 assert.equal(writes.length,1);assert.deepEqual(result.catalog,first.catalog);
});
