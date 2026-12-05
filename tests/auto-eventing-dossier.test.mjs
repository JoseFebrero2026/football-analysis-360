import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { candidateToDraft, normalizeProviderExport, eventIdentity, mappedVideoSeconds } from '../demo-ipad/assets/auto-eventing-dossier.mjs';
import model from '../demo-ipad/assets/team-report-model.js';

const youtube = { kind: 'youtube', url: 'https://www.youtube.com/watch?v=ih8UUSfLiq8' };
const dossier = model.createDossier({ own: 'FC Goa', name: 'Mumbai City', primaryvideo: youtube.url });
const sample = { type: 'shot', label: 'Posible remate', source: 'authorized_captions',
  sourceId: 'ih8UUSfLiq8', excerpt: 'What a shot!', captionSeconds: 100,
  videoSeconds: null, status: 'pending_video_review' };

test('subtitulos autorizados generan borrador vinculado a YouTube sin validarlo', () => {
  const draft = candidateToDraft({ candidate: sample, source: youtube, dossier, model, offset: 5 });
  assert.equal(draft.start, model.formatTime(97));
  assert.equal(draft.end, model.formatTime(113));
  assert.equal(draft.review, 'Pendiente');
  assert.equal(draft.draft, true);
  assert.equal(draft.sectionId, '');
  assert.equal(draft.team, 'Sin determinar');
  assert.equal(draft.playername, '');
  assert.equal(draft.videourl, youtube.url);
  assert.equal(model.hasClip(draft), true);
  assert.equal(model.normalizeDossier({...dossier,actions:[draft]}).actions.length,1);
});

test('fuente YouTube diferente nunca recibe intervalo o enlace de otro partido', () => {
  const draft = candidateToDraft({ candidate: sample, source: {kind:'youtube',url:'https://youtu.be/dQw4w9WgXcQ'}, dossier, model });
  assert.equal(draft.videourl,'');
  assert.equal(draft.start,'');
  assert.equal(draft.end,'');
  assert.equal(draft.eventingVideoSeconds,null);
  assert.equal(model.hasClip(draft),false);
});

test('sin posicion conocida conserva evidencia pero no inventa clip', () => {
  const draft = candidateToDraft({ candidate: {...sample,captionSeconds:null,videoSeconds:null},source:youtube,dossier,model });
  assert.equal(draft.start,'');assert.equal(draft.end,'');
  assert.match(draft.observation,/Sin localizaci/);
  assert.equal(draft.eventingStatus,'pending_video_review');
});

test('dos candidatos distintos conservan identidades distinguibles', () => {
  const a = eventIdentity(sample,sample.sourceId);
  const b = eventIdentity({...sample,captionSeconds:101},sample.sourceId);
  assert.notEqual(a,b);
  assert.equal(a,eventIdentity(sample,sample.sourceId));
});

test('exportacion del proveedor exige match y tipos validos', () => {
  const input={version:'1.0',provider:'Soccer Data',record:{
    match_id:'match_abcd1234efgh',events:[{
      match_id:'match_abcd1234efgh',sequence:1,minute:12,extra_time:0,period:'first_half',
      type:'corner_kick',label:'Córner',team:{name:'Mumbai City'},player:null,reviewStatus:'provider_event_unverified_on_video'
    }]
  }};
  const rows=normalizeProviderExport(input);
  assert.equal(rows.length,1);assert.equal(rows[0].captionSeconds,null);
  assert.match(rows[0].excerpt,/según proveedor/);
  assert.throws(()=>normalizeProviderExport({...input,record:{...input.record,events:[input.record.events[0],input.record.events[0]]}}),/duplicado/);
  assert.throws(()=>normalizeProviderExport({...input,record:{...input.record,match_id:'match_otro'} }),/JSON/);
});
test('proveedor sin reloj sincronizado no inventa tiempo de video', () => {
  const candidate=normalizeProviderExport({version:'1.0',provider:'Soccer Data',record:{
    match_id:'match_abcd1234efgh',events:[{
      match_id:'match_abcd1234efgh',sequence:1,minute:12,extra_time:0,period:'first_half',
      type:'corner_kick',label:'Córner',team:null,player:null,reviewStatus:'provider_event_unverified_on_video'
    }]
  }})[0];
  assert.equal(mappedVideoSeconds(candidate,youtube,null,0,model),null);
  const draft=candidateToDraft({candidate,source:youtube,dossier,model});
  assert.equal(model.hasClip(draft),false);
});
