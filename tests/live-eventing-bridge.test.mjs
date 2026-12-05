import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const bridge = require('../demo-ipad/assets/live-eventing-bridge.js');
const id = 'ih8UUSfLiq8';
function candidate(overrides={}) {
  return { id:'c_1',sourceId:id,type:'shot',label:'Posible remate',
    evidence:'commentary_only',status:'pending_video_review',
    excerpt:'What a shot!',source:'authorized_captions',capturedAt:'2026-12-05T12:30:00Z',
    videoSeconds:120,captionSeconds:null, ...overrides };
}
test('accept valid candidate JSON but never certify the event', () => {
  const data = bridge.parse(JSON.stringify({schema:bridge.SCHEMA,sourceId:id,events:[candidate()]}));
  assert.equal(data.events.length,1);
  assert.equal(data.events[0].review,'Pendiente');
  assert.equal(data.events[0].position,120);
  assert.match(data.youtubeUrl,/watch\?v=ih8UUSfLiq8/);
});
test('reject different stream, invalid JSON, forged status and invalid IDs',()=>{
  assert.throws(()=>bridge.parse('{'),/JSON/);
  assert.throws(()=>bridge.parse(JSON.stringify({schema:bridge.SCHEMA,sourceId:'wrong',events:[]})),/identificador/);
  assert.equal(bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate({status:'verified'})]}).events.length,0);
  assert.equal(bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate({sourceId:'other-id'})]}).events.length,0);
});
test('deduplicate candidates and retain unknown timing',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate(),candidate({excerpt:'duplicate'}),candidate({id:'c_2',videoSeconds:null})]});
  assert.equal(parsed.events.length,2);
  assert.equal(parsed.events[1].position,null);
});
test('draft remains pending review and only proposes a seekable window',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate()]});
  const draft=bridge.toDraft(parsed.events[0],id);
  assert.equal(draft.startSeconds,115);
  assert.equal(draft.endSeconds,132);
  assert.equal(draft.review,'Pendiente');
  assert.equal(draft.draft,true);
  assert.match(draft.observation,/SIN VERIFICAR/);
});
test('no fabricated timing when none was supplied',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate({videoSeconds:null,captionSeconds:null})]});
  const draft=bridge.toDraft(parsed.events[0],id);
  assert.equal(draft.startSeconds,null);
  assert.equal(draft.endSeconds,null);
});
test('bound candidate count and document length',()=>{
  assert.throws(()=>bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:Array.from({length:501},()=>candidate())}),/500/);
  assert.throws(()=>bridge.parse('x'.repeat(2*1024*1024+1)),/2 MiB/);
});

test('batch planner accepts up to thirty, with stable provenance and pending review',()=>{
  const events=Array.from({length:42},(_,i)=>candidate({id:'c_'+i,videoSeconds:i*20}));
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events});
  const plan=bridge.planBatch(parsed,[],{videoId:id,limit:30,maxActions:500});
  assert.equal(plan.selected.length,30);
  assert.equal(plan.deferred,12);
  const a=bridge.toAction(plan.selected[0],id,'a_unique_1',String);
  assert.equal(a.eventingRef,id+':c_0');
  assert.equal(a.review,'Pendiente');
  assert.equal(a.draft,true);
  assert.equal(a.team,'');
  assert.equal(a.playername,'');
  assert.equal(a.sectionId,'');
});
test('batch planner rejects another dossier video without mutating evidence',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate()]});
  const old=[{id:'unchanged'}];
  assert.throws(()=>bridge.planBatch(parsed,old,{videoId:'another12345'}),/no coincide/);
  assert.deepEqual(old,[{id:'unchanged'}]);
});
test('the same imported candidate is not cloned on a second batch',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate()]});
  const action=bridge.toAction(parsed.events[0],id,'stable',String);
  const plan=bridge.planBatch(parsed,[action],{videoId:id});
  assert.equal(plan.selected.length,0);
  assert.equal(plan.duplicate,1);
});
test('legacy v1.36.0 imported draft without event ref is deduplicated',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate()]});
  const legacy=bridge.toDraft(parsed.events[0],id);
  const previous={videourl:legacy.videourl,observation:legacy.observation,sourcematch:legacy.sourcematch};
  const plan=bridge.planBatch(parsed,[previous],{videoId:id});
  assert.equal(plan.selected.length,0);
  assert.equal(plan.duplicate,1);
});
test('capacity prevents overfilling a dossier and leaves remaining candidates',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate(),candidate({id:'c_2'})]});
  const plan=bridge.planBatch(parsed,[{id:'one'}],{videoId:id,maxActions:2,limit:30});
  assert.equal(plan.selected.length,1);
  assert.equal(plan.deferred,1);
  assert.equal(plan.capacity,1);
});
test('candidate with missing time is imported without a made-up range',()=>{
  const parsed=bridge.parse({schema:bridge.SCHEMA,sourceId:id,events:[candidate({videoSeconds:null,captionSeconds:null})]});
  const plan=bridge.planBatch(parsed,[],{videoId:id});
  const action=bridge.toAction(plan.selected[0],id,'a_no_time',String);
  assert.equal(plan.withoutTime,1);
  assert.equal(action.start,'');
  assert.equal(action.end,'');
  assert.equal(action.eventingType,'shot');
});
test('duplicate IDs within the candidates are never imported more than once',()=>{
  const a=candidate(),b=candidate({excerpt:'a repeated narration'});
  const data={sourceId:id,events:[a,b]};
  const plan=bridge.planBatch(data,[],{videoId:id});
  assert.equal(plan.selected.length,1);
  assert.equal(plan.duplicate,1);
});
