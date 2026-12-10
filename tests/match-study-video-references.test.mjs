import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {buildMatchStudy} from "../fa360/match-study-engine.js";
import {buildStudyVideoReferences} from "../fa360/match-study-video-references.js";

const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8"));
const manifest = read("../data/media/goa-kerala-video-references.json");
const study = buildMatchStudy(read("../data/verified/isl-current-spatial-evidence-2026-12-07.json"),
 read("../data/verified/isl-player-action-heatmaps-194669.json"));
const fixture = () => [structuredClone(manifest), structuredClone(study)];

test("las referencias documentadas generan enlaces absolutos de narración y conservan 90+4, sin crear clips", () => {
 const [raw, model] = fixture(), before = JSON.stringify([raw, model]);
 const result = buildStudyVideoReferences(raw, model);
 assert.deepEqual(result.references.map(reference => [reference.eventId, reference.minuteLabel, reference.clockLabel, reference.href]), [
  ["s_1y72I1", "67′", "1:40:44", "https://www.youtube.com/watch?v=mqe2MK5Flw0&t=6044s"],
  ["s_0r5BuC", "90+4′", "2:07:18", "https://www.youtube.com/watch?v=mqe2MK5Flw0&t=7638s"]
 ]);
 assert.equal(result.video.durationLabel, "2:11:25");
 assert.equal(result.video.playbackVerified, false);
 assert.equal(result.status, "transcript-references-only");
 assert.ok(result.references.every(reference => reference.evidence.type === "youtube-transcript" && !Object.hasOwn(reference, "endSeconds")));
 assert.equal(Object.hasOwn(result, "clips"), false);
 result.references[0].evidence.note = "Edited copy"; result.video.title = "Edited copy"; result.notes[0] = "Edited copy";
 assert.equal(JSON.stringify([raw, model]), before);
});

test("la asociación exige partido, jugador, evento y añadido exactos", () => {
 const changes = [
  (raw) => { raw.matchId = "194658"; },
  (raw) => { raw.pitchapiMatchId = "m_other"; },
  (raw) => { raw.season = "2025/26"; },
  (raw, model) => { model.match.date = "2026-11-28"; },
  (raw, model) => { model.events.push({...model.events[0]}); },
  (raw) => { raw.references[0].eventId = "s_missing"; },
  (raw) => { raw.references[0].playerId = "p_3DlFFr"; },
  (raw) => { raw.references[0].matchMinute = 65; },
  (raw) => { raw.references[1].addedMinutes = null; },
  (raw) => { raw.references[1].addedMinutes = 5; },
  (raw) => { delete raw.references[1].addedMinutes; },
  (raw) => { raw.references.push(structuredClone(raw.references[0])); }
 ];
 for (const change of changes) { const [raw, model] = fixture(); change(raw, model); assert.throws(() => buildStudyVideoReferences(raw, model)); }
});

test("el origen conserva la URL canónica y los metadatos oficiales, sin declarar reproducción", () => {
 const changes = [
  video => { video.url = "https://youtube.com.example.test/watch?v=" + video.id; },
  video => { video.url = "javascript:alert(1)"; },
  video => { video.url += "&t=67s"; },
  video => { video.id = "another0000"; },
  video => { video.channelId = "UC_wrong_channel"; },
  video => { video.channelUrl = "https://www.youtube.com/@AnotherChannel"; },
  video => { video.publishedOn = "2026-05-18"; },
  video => { video.metadataVerification = "inferred"; },
  video => { video.playbackVerified = true; },
  video => { video.durationSeconds = 0; },
  video => { video.durationSeconds = 7885.5; },
  video => { video.checkedAt = "2027-02-30T12:00:00Z"; }
 ];
 for (const change of changes) { const [raw, model] = fixture(); change(raw.video); assert.throws(() => buildStudyVideoReferences(raw, model)); }
});

test("un anclaje necesita segundos absolutos contenidos en la grabación y evidencia de transcripción", () => {
 const changes = [
  reference => { reference.anchorSeconds = -1; },
  reference => { reference.anchorSeconds = 6044.5; },
  reference => { reference.anchorSeconds = "6044"; },
  reference => { reference.anchorSeconds = 7885; },
  reference => { reference.anchorSeconds = NaN; },
  reference => { delete reference.anchorSeconds; },
  reference => { reference.evidence.type = "match-minute-offset"; },
  reference => { reference.evidence.checkedAt = "2026-12-10"; },
  reference => { reference.evidence.note = " "; }
 ];
 for (const change of changes) { const [raw, model] = fixture(); change(raw.references[0]); assert.throws(() => buildStudyVideoReferences(raw, model)); }
 const [raw, model] = fixture(); raw.references[0].anchorSeconds = 0;
 assert.equal(buildStudyVideoReferences(raw, model).references[0].clockLabel, "0:00");
});

test("el contrato de narración rechaza intervalos, clips y verificación visual añadidos", () => {
 const changes = [
  raw => { raw.references[0].endSeconds = 6074; },
  raw => { raw.references[0].startSeconds = 6044; },
  raw => { raw.references[0].durationSeconds = 30; },
  raw => { raw.references[0].verification = {status: "visual"}; },
  raw => { raw.references[0].evidence.type = "visual"; },
  raw => { raw.clips = []; },
  raw => { raw.video.embeddingVerified = true; },
  raw => { raw.status = "verified-clips"; },
  raw => { raw.references = []; }
 ];
 for (const change of changes) { const [raw, model] = fixture(); change(raw); assert.throws(() => buildStudyVideoReferences(raw, model)); }
});
