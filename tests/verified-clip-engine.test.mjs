import test from "node:test";
import assert from "node:assert/strict";
import {validateReviewClips, reviewClipLink} from "../fa360/verified-clip-engine.js";

// Synthetic contract fixture only; no real match footage or timestamps.
const events = [
 {id:"s_synthetic65", playerId:"p_syntheticNemil", minute:65},
 {id:"s_synthetic67", playerId:"p_syntheticNemil", minute:67}
];
function fixture() {
 return {
  schema:"fa360.verified-review-clips-v1", competition:"IND_1_super-league", season:"2026/27",
  matchId:"194669", pitchapiMatchId:"m_2FQjQr",
  video:{id:"abcdefghijk", url:"https://www.youtube.com/watch?v=abcdefghijk", title:"Synthetic verification video",
   channel:"Synthetic fixture — not match footage", durationSeconds:300, checkedAt:"2026-12-10T10:00:00Z", embeddingVerified:true},
  clips:[
   {id:"synthetic-65", eventId:"s_synthetic65", playerId:"p_syntheticNemil", matchMinute:65,
    startSeconds:10, endSeconds:38, actionStartSeconds:14, actionEndSeconds:34, actionSeconds:30,
    verification:{status:"visual", actionComplete:true, checkedAt:"2026-12-10T10:00:00Z", gameClock:"64:43", notes:"Synthetic validation record, not a match observation."}},
   {id:"synthetic-67", eventId:"s_synthetic67", playerId:"p_syntheticNemil", matchMinute:67,
    startSeconds:60, endSeconds:90, actionStartSeconds:64, actionEndSeconds:86, actionSeconds:80,
    verification:{status:"visual", actionComplete:true, checkedAt:"2026-12-10T10:00:00Z", gameClock:"66:48", notes:"Synthetic validation record, not a match observation."}}
  ]
 };
}
test("verified clips retain evidence and exact IDs without mutating source; 30 seconds accepted", () => {
 const raw=fixture(), before=JSON.stringify(raw), result=validateReviewClips(raw, events);
 assert.deepEqual(result.clips.map(c=>[c.eventId,c.durationSeconds]),[["s_synthetic65",28],["s_synthetic67",30]]);
 result.clips[0].verification.notes="Changed returned copy";
 assert.equal(JSON.stringify(raw), before);
 assert.equal(result.video.embeddingVerified,true);
});
test("interval limits and action containment reject longer, inverted, missing or foreign timing", () => {
 const edits=[
  c=>{c.endSeconds=c.startSeconds+30.001;}, c=>{c.startSeconds=-1;},
  c=>{c.endSeconds=c.startSeconds;}, c=>{c.endSeconds=301;},
  c=>{c.actionSeconds=9;}, c=>{c.actionSeconds=39;},
  c=>{c.actionStartSeconds=9;}, c=>{c.actionEndSeconds=39;},
  c=>{delete c.actionStartSeconds;}, c=>{c.actionEndSeconds=c.actionStartSeconds;},
  c=>{c.startSeconds=NaN;}, c=>{delete c.endSeconds;}
 ];
 for(const change of edits){const raw=fixture();change(raw.clips[0]);assert.throws(()=>validateReviewClips(raw,events));}
});
test("event identity and unique clip mapping cannot be substituted by name or minute", () => {
 const edits=[
  r=>{r.clips[0].eventId="s_other";},r=>{r.clips[0].playerId="p_other";},
  r=>{r.clips[0].matchMinute=67;},r=>{r.clips[1].id=r.clips[0].id;},
  r=>{r.clips.push({...r.clips[0],id:"copy"});},r=>{r.matchId="194658";},
  r=>{r.pitchapiMatchId="m_other";},r=>{r.season="2021/22";}
 ];
 for(const change of edits){const raw=fixture();change(raw);assert.throws(()=>validateReviewClips(raw,events));}
 assert.throws(()=>validateReviewClips(fixture(),[...events,events[0]]));
});
test("metadata-only, unverified embedding and malformed source never enable a clip", () => {
 const edits=[
  r=>{r.video.embeddingVerified=false;},r=>{r.video.durationSeconds=0;},
  r=>{r.video.url="https://youtube.com.example.test/watch?v=abcdefghijk";},
  r=>{r.video.url="javascript:alert(1)";},r=>{r.video.id="otherVideoID";},
  r=>{r.video.checkedAt="not a date";},r=>{r.clips[0].verification.status="metadata-only";},
  r=>{r.clips[0].verification.actionComplete=false;},
  r=>{r.clips[0].verification.notes=" ";},r=>{r.clips[0].verification.gameClock="65";},
  r=>{r.clips[0].verification.checkedAt="2026-12-10";}
 ];
 for(const change of edits){const raw=fixture();change(raw);assert.throws(()=>validateReviewClips(raw,events));}
 assert.throws(()=>validateReviewClips({...fixture(),clips:[]},events));
});
test("share URLs preserve the page and encode only a validated clip ID", () => {
 assert.equal(reviewClipLink("synthetic-65","https://example.test/caso.html?v=1#before"),
  "https://example.test/caso.html?v=1&clip=synthetic-65#studyReviewHeading");
 assert.throws(()=>reviewClipLink("../other","https://example.test/caso.html"));
 assert.throws(()=>reviewClipLink("synthetic-65","javascript:alert(1)"));
});
