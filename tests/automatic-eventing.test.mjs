import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { AutomaticEventing, detectCommentaryEvent, parseTimedCaptions, EVENTING_SCHEMA } from '../demo-ipad/assets/automatic-eventing.mjs';

test('disparo y tiro a puerta solo proponen candidato narrado', () => {
  const r = detectCommentaryEvent('Strikes the ball, what a shot!');
  assert.equal(r.type, 'shot');
  assert.equal(r.status, 'pending_video_review');
  assert.equal(r.evidence, 'commentary_only');
});
test('gol y parada se distinguen en ingles y espanol', () => {
  assert.equal(detectCommentaryEvent('GOOOAL! Finds the net!').type, 'goal');
  assert.equal(detectCommentaryEvent('Que golazo!').type, 'goal');
  assert.equal(detectCommentaryEvent('A brilliant save from the goalkeeper').type, 'save');
});
test('no convierte goal kick ni portero en gol', () => {
  assert.equal(detectCommentaryEvent('It is a goal kick'), null);
  assert.equal(detectCommentaryEvent('The goalkeeper passes to the right'), null);
});
test('no marca goles anulados, penaltis reclamados o faltas negadas', () => {
  assert.equal(detectCommentaryEvent('Goal disallowed, they are offside!').type, 'offside');
  assert.equal(detectCommentaryEvent('Not a goal'), null);
  assert.equal(detectCommentaryEvent('Penalty appeal from the attackers'), null);
  assert.equal(detectCommentaryEvent('No foul there'), null);
});
test('se detectan corner, tarjeta amarilla, roja, fuera de juego y cambio', () => {
  assert.equal(detectCommentaryEvent('Corner kick for the home team').type, 'corner');
  assert.equal(detectCommentaryEvent('Yellow card shown!').type, 'yellow_card');
  assert.equal(detectCommentaryEvent('Red card shown!').type, 'red_card');
  assert.equal(detectCommentaryEvent('Fuera de juego').type, 'offside');
  assert.equal(detectCommentaryEvent('Substitution at half time').type, 'substitution');
});
test('deduplicacion conserva eventos separados pero no repetidos al instante', () => {
  const engine = new AutomaticEventing({ sourceId:'ih8UUSfLiq8' });
  const t0 = '2026-12-05T12:30:00Z';
  assert.ok(engine.addSegment({ text:'Corner kick', capturedAt:t0,videoSeconds:100 }));
  assert.equal(engine.addSegment({ text:'Another corner', capturedAt:'2026-12-05T12:30:01Z',videoSeconds:105 }), null);
  assert.ok(engine.addSegment({ text:'Corner kick', capturedAt:'2026-12-05T12:30:20Z', videoSeconds:120 }));
  assert.equal(engine.events.length, 2);
});
test('nunca infiere minutos oficiales, jugadores ni equipo', () => {
  const engine = new AutomaticEventing({sourceId:'ih8UUSfLiq8'});
  const e=engine.addSegment({ text:'What a strike from Mumbai!', capturedAt:'2026-12-05T12:30:00Z',videoSeconds:123 });
  assert.equal(e.videoSeconds,123);assert.equal(e.captionSeconds,null);
  assert.equal(e.matchMinute,null);assert.equal(e.team,null);assert.equal(e.player,null);
});
test('exportacion incluye origen, estados y advertencia de no verificado', () => {
  const engine=new AutomaticEventing({sourceId:'abc12345678'});
  engine.addSegment({ text:'Penalty kick!',capturedAt:'2026-12-05T12:31:00Z'});
  const data=engine.export();assert.equal(data.schema,EVENTING_SCHEMA);
  assert.equal(data.events[0].status,'pending_video_review');
  assert.ok(data.notice.includes('SIN verificacion audiovisual'));
});
test('sin fuente, texto vacio y referencias ambiguas no genera eventos', () => {
  assert.equal(detectCommentaryEvent(''),null);
  assert.equal(detectCommentaryEvent('He runs to the far post, plays wide.'),null);
  assert.equal(new AutomaticEventing().addSegment({text:'Normal combination of passes'}),null);
});
test('VTT y SRT preservan tiempos propios sin convertirlos a minutos de partido', () => {
  const vtt = 'WEBVTT\n\n00:00:02.500 --> 00:00:05.000\nCorner kick!\n\n00:00:07.000 --> 00:00:09.000\nWhat a shot';
  const srt = '1\n00:00:02,500 --> 00:00:05,000\nCorner kick!';
  assert.deepEqual(parseTimedCaptions(vtt).map(x=>x.startSeconds),[2.5,7]);
  assert.equal(parseTimedCaptions(srt)[0].text,'Corner kick!');
  const engine=new AutomaticEventing({sourceId:'abc12345678'});
  const seg=parseTimedCaptions(vtt)[0];const event=engine.addSegment({text:seg.text,captionSeconds:seg.startSeconds,source:'authorized_captions'});
  assert.equal(event.captionSeconds,2.5); assert.equal(event.matchMinute,null);
});
test('entrada invalida se rechaza sin alterar estado', () => {
  const engine=new AutomaticEventing();
  assert.throws(()=>engine.addSegment({text:'Goal!',capturedAt:'no-date'}),/Fecha/);
  assert.equal(engine.events.length,0);
  assert.throws(()=>parseTimedCaptions('a'.repeat(2_000_001)),/demasiado grandes/);
});
test('origen distinto no mezcla la deduplicacion', () => {
  const engine=new AutomaticEventing({sourceId:'one'});
  const old=engine.addSegment({text:'Goal!',capturedAt:'2026-12-05T12:30:00Z'});
  engine.sourceId='two';
  const newer=engine.addSegment({text:'Goal!',capturedAt:'2026-12-05T12:30:02Z'});
  assert.ok(old);assert.ok(newer);assert.notEqual(old.sourceId,newer.sourceId);
});