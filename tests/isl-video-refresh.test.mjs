/* Local filesystem + injected network only. No real YouTube request or production data. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {refreshISLVideos,fetchVideoMetadata} from "../pipeline/refresh-isl-videos.mjs";
import {writeVideoJson,OFFICIAL_FEED_URL,VIDEO_CATALOG_FILE,VIDEO_STATUS_FILE} from "../pipeline/videos.mjs";
import {NOW,feed} from "./fixtures/isl-video-feed.mjs";

const mock=body=>async()=>({ok:true,status:200,headers:{get:()=>null},text:async()=>body});
const read=(dir,file)=>fs.readFile(path.join(dir,file),"utf8");
async function temporary(run){
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"fa360-video-refresh-"));
 try{return await run(dir)}finally{await fs.rm(dir,{recursive:true,force:true})}
}

test("independent keyless refresh persists a catalog and a separate attempt status",async()=>temporary(async dir=>{
 const calls=[];
 const result=await refreshISLVideos({output:dir,now:NOW,fetchImpl:async(url,options)=>{
  calls.push(url);assert.equal(options.redirect,"error");assert.ok(options.signal);return mock(feed())();
 }});
 assert.deepEqual(calls,[OFFICIAL_FEED_URL]);assert.equal(result.status.status,"ok");
 assert.deepEqual(JSON.parse(await read(dir,VIDEO_CATALOG_FILE)),result.catalog);
 assert.deepEqual(JSON.parse(await read(dir,VIDEO_STATUS_FILE)),result.status);
 assert.equal(result.catalog.metadata_only,true);assert.equal(result.catalog.playback_verified,false);
 assert.deepEqual((await fs.readdir(path.join(dir,"videos"))).sort(),["isl-catalog.json","isl-status.json"]);
}));

test("HTTP, verification HTML, broken Atom and invalid dates preserve exact catalog bytes",async()=>temporary(async dir=>{
 await refreshISLVideos({output:dir,now:NOW,fetchImpl:mock(feed())});
 const before=await read(dir,VIDEO_CATALOG_FILE),later="2026-12-10T19:00:00.000Z";
 const attempts=[async()=>({ok:false,status:403}),async()=>{throw Error("Connection unavailable")},mock("<html>Verify request</html>"),
  mock(feed([])),mock(feed([{channel:"foreign-channel"}])),mock(feed([{published:"2026-02-30T00:00:00Z"}])),mock(feed().slice(0,-8))];
 for(const fetchImpl of attempts){
  const result=await refreshISLVideos({output:dir,now:later,fetchImpl});
  assert.equal(result.status.status,"stale");assert.equal(result.status.checked_at,later);
  assert.equal(result.status.last_success_at,NOW);assert.equal(result.status.metadata_rechecked,0);
  assert.equal(await read(dir,VIDEO_CATALOG_FILE),before);
  assert.equal(JSON.parse(await read(dir,VIDEO_STATUS_FILE)).status,"stale");
 }
 const recovered=await refreshISLVideos({output:dir,now:later,fetchImpl:mock(feed([{title:"Synthetic corrected title"},{id:"zyxwvutsrqp"}]))});
 assert.equal(recovered.status.status,"ok");assert.equal(recovered.count,2);assert.equal(recovered.status.last_success_at,later);
 assert.equal(recovered.catalog.items.find(x=>x.id==="abcdefghijk").first_seen,NOW);
 assert.ok(!(await fs.readdir(path.join(dir,"videos"))).some(name=>name.includes(".tmp-")));
}));

test("first failure publishes only status, and a corrupt cache is not reported as usable",async()=>temporary(async dir=>{
 const failed=await refreshISLVideos({output:dir,now:NOW,sleep:async()=>{},fetchImpl:async()=>({ok:false,status:503})});
 assert.equal(failed.status.status,"unavailable");assert.equal(failed.status.last_success_at,null);
 await assert.rejects(fs.access(path.join(dir,VIDEO_CATALOG_FILE)));
 assert.equal(JSON.parse(await read(dir,VIDEO_STATUS_FILE)).video_links,0);
 await fs.writeFile(path.join(dir,VIDEO_CATALOG_FILE),"{invalid test cache\n");
 const corrupt=await refreshISLVideos({output:dir,now:NOW,fetchImpl:mock("<html>Not Atom</html>")});
 assert.equal(corrupt.status.status,"unavailable");assert.match(corrupt.status.prior_warning,/invalid/);
 assert.equal(await read(dir,VIDEO_CATALOG_FILE),"{invalid test cache\n");
}));

test("metadata transport bounds declared, text and streamed response sizes",async()=>{
 await assert.rejects(fetchVideoMetadata(OFFICIAL_FEED_URL,{maxBytes:10,fetchImpl:async()=>({ok:true,headers:{get:()=>"11"},text:async()=>""})}),/size/);
 await assert.rejects(fetchVideoMetadata(OFFICIAL_FEED_URL,{maxBytes:3,fetchImpl:mock("áá")}),/size/);
 await assert.rejects(fetchVideoMetadata(OFFICIAL_FEED_URL,{maxBytes:10,fetchImpl:async()=>new Response("01234567890")}),/size/);
 const xml=feed();assert.equal(await fetchVideoMetadata(OFFICIAL_FEED_URL,{fetchImpl:async()=>new Response(xml)}),xml);
 let called=false;
 await assert.rejects(fetchVideoMetadata("https://www.youtube.com/watch?v=abcdefghijk",{fetchImpl:async()=>{called=true}}),/endpoint/);
 assert.equal(called,false);
});

test("atomic JSON writer cleans temporary files and preserves old bytes if serialization fails",async()=>temporary(async dir=>{
 const file=path.join(dir,VIDEO_CATALOG_FILE);await writeVideoJson(file,{fixture:"previous valid bytes"});
 const before=await fs.readFile(file,"utf8"),bad={};bad.circular=bad;
 await assert.rejects(writeVideoJson(file,bad));
 assert.equal(await fs.readFile(file,"utf8"),before);
 assert.deepEqual(await fs.readdir(path.dirname(file)),["isl-catalog.json"]);
}));

test("ISL · reintentos del canal tras un 503 sin atribuir reproducción ni alterar el último catálogo válido",async()=>temporary(async dir=>{
 const waits=[],sleep=async ms=>{waits.push(ms)};
 let calls=0;
 const recovered=await refreshISLVideos({output:dir,now:NOW,sleep,fetchImpl:async url=>{
  assert.equal(url,OFFICIAL_FEED_URL);
  return ++calls===1?new Response("",{status:503,headers:{"Retry-After":"4"}}):new Response(feed());
 }});
 assert.deepEqual(waits,[4000]);
 assert.equal(calls,2);assert.equal(recovered.status.status,"ok");
 assert.equal(recovered.status.playback_verified,false);
 const before=await read(dir,VIDEO_CATALOG_FILE);
 calls=0;waits.length=0;
 const failed=await refreshISLVideos({output:dir,now:"2026-12-27T08:00:00.000Z",sleep,
  fetchImpl:async()=>{calls++;return new Response("",{status:503})}});
 assert.equal(calls,3);assert.deepEqual(waits,[1000,2000]);
 assert.equal(failed.status.status,"stale");assert.equal(failed.status.last_success_at,NOW);
 assert.equal(failed.status.metadata_rechecked,0);
 assert.equal(await read(dir,VIDEO_CATALOG_FILE),before);
}));

test("ISL · no insistir ante acceso denegado ni superar el plazo de Retry-After",async()=>{
 for(const status of [403,429,503]){
  let calls=0;
  await assert.rejects(fetchVideoMetadata(OFFICIAL_FEED_URL,{sleep:async()=>assert.fail("unexpected wait"),
   fetchImpl:async()=>{calls++;return new Response("",{status,headers:{"Retry-After":status===503?"90":"1"}})}}),new RegExp("HTTP "+status));
  assert.equal(calls,1);
 }
});
