import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { normalizeLiveTimeline,minuteLabel,exportEventCSV,EVENT_TYPE_ES,isValidMatchId } from '../fa360/live-eventing-engine.mjs';
const id='match_abcd1234efgh';
const event={sequence:3,minute:45,extra_time:3,period:'first_half',type:'yellow_card',team:{id:'team_123',name:'Mumbai City'},player:{id:null,name:'Player unknown'}};
test('timeline match ID and original event fields persist',()=>{
 const o=normalizeLiveTimeline({data:{match_id:id,coverage:'full',events:[event]},meta:{last_updated:'2026-12-05T12:31:00Z'}},id);
 assert.equal(o.events[0].id,id+':3');assert.equal(o.events[0].team.name,'Mumbai City');assert.equal(o.events[0].player.id,null);
 assert.equal(o.events[0].tacticalPhase,null);assert.equal(o.events[0].videoTime,null);assert.equal(minuteLabel(o.events[0]),"45+3′");
});
test('no silent fabrication of events, team or player',()=>{
 const o=normalizeLiveTimeline({data:{match_id:id,coverage:'none',events:[]},meta:{reason:'not_supported'}},id);
 assert.equal(o.event_count,0); assert.equal(o.coverage,'none');assert.equal(o.reason,'not_supported');
});
test('timeline from another match is rejected',()=>assert.throws(()=>normalizeLiveTimeline({data:{match_id:'match_anothr12345',events:[]}},id),/otro partido/));
test('duplicate sequences rejected',()=>assert.throws(()=>normalizeLiveTimeline({data:{match_id:id,coverage:'full',events:[event,event]}},id),/duplicada/));
test('invalid events dropped, original fields not guessed',()=>{
 const events=[{...event,sequence:1,minute:null},{...event,sequence:2,type:'invented'},event];
 const o=normalizeLiveTimeline({data:{match_id:id,coverage:'full',events}},id);
 assert.equal(o.events.length,1);
});
test('ids and labels are exact',()=>{
 assert.equal(isValidMatchId(id),true);assert.equal(isValidMatchId('match_invalid'),false);
 assert.equal(EVENT_TYPE_ES.penalty_scored,'Penalti marcado');assert.equal(EVENT_TYPE_ES.own_goal,'Gol en propia puerta');
});
test('csv quotes, escapes and does not execute spreadsheet formulas',()=>{
 const o=normalizeLiveTimeline({data:{match_id:id,coverage:'full',events:[{...event,team:{id:'team_123',name:'=1+1'},player:null}]}},id);
 const csv=exportEventCSV(o.events);assert.ok(csv.includes("'=1+1"));assert.ok(csv.includes('yellow_card'));
});