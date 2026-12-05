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
