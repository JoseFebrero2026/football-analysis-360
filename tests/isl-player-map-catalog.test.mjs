import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {validatePlayerMapCatalog,validatePlayerMapEvidence,validatePlayerMapStructure,
 canonicalPlayerMapTeam,playerMapTeam,playerMapEntriesForTeam} from "../fa360/isl-player-map-catalog.js";

const root=new URL("../",import.meta.url),read=path=>readFileSync(new URL(path,root));
const catalog=JSON.parse(read("tests/fixtures/isl-player-map-catalog-2026-12-10.json"));
const documents=new Map(catalog.matches.map(entry=>[entry.id,JSON.parse(read(entry.path))]));
const fixture=(id="194663")=>[structuredClone(documents.get(id)),structuredClone(catalog.matches.find(entry=>entry.id===id))];

test("the seven reviewed files conserve exact bytes, all217 records,206 player IDs and9375 actions",()=>{
 assert.equal(validatePlayerMapCatalog(catalog),catalog);
 const ids=new Set(),clubs=new Set();let records=0,actions=0;
 for(const entry of catalog.matches){
  const bytes=read(entry.path),doc=documents.get(entry.id);
  assert.equal(createHash("sha256").update(bytes).digest("hex"),entry.sha256,entry.id);
  assert.equal(validatePlayerMapStructure(doc),doc);
  assert.equal(validatePlayerMapEvidence(doc,entry),doc);
  for(const team of doc.teams){clubs.add(team.pitchapi_team_id);actions+=team.team_actions;records+=team.players.length;team.players.forEach(player=>ids.add(player.pitchapi_player_id))}
 }
 assert.deepEqual({matches:catalog.matches.length,clubs:clubs.size,playerMatchRecords:records,uniquePlayers:ids.size,documentedActions:actions},
  {matches:7,clubs:13,playerMatchRecords:217,uniquePlayers:206,documentedActions:9375});
 assert.deepEqual(catalog.coverage,{matches:7,clubs:13,playerMatchRecords:217,uniquePlayers:206,documentedActions:9375});
});

test("club lookup uses explicit identities and preserves both Punjab matches as separate entries",()=>{
 assert.deepEqual(playerMapEntriesForTeam(catalog,"Punjab FC").map(entry=>entry.id),["194672","194648"]);
 for(const [club,id] of [["FC GOA","194669"],["Kerala Blasters FC","194669"],["Odisha FC","194658"],
  ["Bengaluru FC","194663"],["Mumbai City FC","194663"],["Sporting Club Delhi","194660"],
  ["SC Delhi","194660"],["Churchill Brothers","194648"],["Inter Kashi FC","194660"],["Northeast United FC","194672"]]){
  const entries=playerMapEntriesForTeam(catalog,club);assert.deepEqual(entries.map(entry=>entry.id),[id],club);
  assert.ok(playerMapTeam(entries[0],club));
 }
 for(const unknown of ["",null,"Goa","fc goa","Mumbai","Punjab FC B","Delhi FC","SC  Delhi","SC Delhi "])
  assert.deepEqual(playerMapEntriesForTeam(catalog,unknown),[],String(unknown));
});

test("SC Delhi has exactly the documented Sporting Club Delhi provider identity",()=>{
 assert.equal(canonicalPlayerMapTeam("SC Delhi","t_2YlYYn"),"Sporting Club Delhi");
 for(const id of [undefined,null,"t_wrong","t_1ZNrIo"])assert.equal(canonicalPlayerMapTeam("SC Delhi",id),null);
 const [doc,entry]=fixture("194660");
 assert.equal(entry.teams[1].name,"Sporting Club Delhi");assert.equal(doc.teams[1].name,"SC Delhi");
 assert.equal(validatePlayerMapEvidence(doc,entry),doc);
 doc.teams[1].pitchapi_team_id="t_wrong";assert.throws(()=>validatePlayerMapEvidence(doc,entry));
 entry.teams[1].id="t_wrong";assert.throws(()=>validatePlayerMapEvidence(doc,entry));
});


test("Mohun Bagan abbreviation is permitted only with its verified provider team ID",()=>{
 assert.equal(canonicalPlayerMapTeam("Mohun Bagan SG","t_3p0lpu"),"Mohun Bagan Super Giant");
 for(const id of [undefined,null,"t_wrong","t_2YlYYn","t_3p0lpu2"])
  assert.equal(canonicalPlayerMapTeam("Mohun Bagan SG",id),null);
 assert.equal(canonicalPlayerMapTeam("Mohun Bagan Super Giant","t_3p0lpu"),"Mohun Bagan Super Giant");
 assert.equal(canonicalPlayerMapTeam("Mohun Bagan SG ", "t_3p0lpu"),null);
});

test("a compatible additional match does not require adding its ID to a code whitelist",()=>{
 const next=structuredClone(catalog),[doc,entry]=fixture("194663");
 Object.assign(entry,{id:"299999",providerMatchId:"m_NewSample",path:"./data/verified/player-maps/isl-player-action-heatmaps-299999.json"});
 entry.provenance.sourceUrl="https://www.indiansuperleague.com/matchcentre/299999";
 Object.assign(doc,{isl_match_id:entry.id,pitchapi_match_id:entry.providerMatchId,official_match_url:entry.provenance.sourceUrl});
 entry.sha256=createHash("sha256").update(JSON.stringify(doc)).digest("hex");
 next.matches.push(entry);next.coverage.matches++;next.coverage.playerMatchRecords+=entry.coverage.players;next.coverage.documentedActions+=entry.coverage.actions;
 // The synthetic copy reuses the same player IDs, so the union remains206.
 assert.equal(validatePlayerMapCatalog(next),next);
 assert.equal(validatePlayerMapEvidence(doc,entry),doc);
 assert.deepEqual(playerMapEntriesForTeam(next,"Mumbai City FC").map(match=>match.id),["194663","299999"]);
});

test("a catalog cannot redirect evidence, duplicate identities or contradict its derived coverage",()=>{
 const mutations=[
  value=>{value.competition="LIB_1_premier-league";},value=>{value.season="2021/22";},
  value=>{value.updatedAt="2026-02-30";},value=>{value.scope="";},value=>{value.matches=[];},
  value=>{value.matches.push(structuredClone(value.matches[0]));},
  value=>{value.matches[0].providerMatchId=value.matches[1].providerMatchId;},
  value=>{value.matches[0].path="https://evil.example/map.json";},
  value=>{value.matches[0].path="./data/verified/player-maps/../private.json";},
  value=>{value.matches[0].path="./data/verified/player-maps/%2e%2e/private.json";},
  value=>{value.matches[0].path+="?token=1";},value=>{value.matches[0].path=value.matches[1].path;},
  value=>{value.matches[0].sha256="abcd";},value=>{value.matches[0].sha256=value.matches[0].sha256.toUpperCase();},
  value=>{value.matches[0].teams[1].id="t_otherPunjab";},
  value=>{value.matches[0].teams[0].islClubId="656";},
  value=>{value.matches[0].teams[0].providerName="Bengaluru FC";},
  value=>{value.matches[0].teams[0].side="away";},
  value=>{value.matches[0].coverage.actions++;},
  value=>{value.coverage.clubs++;},value=>{value.coverage.playerMatchRecords++;},
  value=>{value.coverage.uniquePlayers=value.coverage.playerMatchRecords+1;},
  value=>{value.coverage.uniquePlayers=0;},value=>{value.coverage.documentedActions++;},
  value=>{value.matches[0].provenance.kind="unverified_export";},
  value=>{value.matches[0].provenance.auditPath="https://evil.example/audit.json";},
  value=>{value.matches[0].provenance.reviewedOn="2026-12-11";},
  value=>{value.matches[0].provenance.sourceExportedAt=null;},
  value=>{value.matches[0].provenance.sourceUrl="https://www.indiansuperleague.com/matchcentre/194669";}
 ];
 for(const mutate of mutations){const value=structuredClone(catalog);mutate(value);assert.throws(()=>validatePlayerMapCatalog(value));}
});

test("evidence is linked by official/provider/team IDs, exact source names and original timestamps",()=>{
 const mutations=[
  doc=>{doc.isl_match_id="194661";},doc=>{doc.pitchapi_match_id="m_wrong";},doc=>{doc.match_date="2026-11-21";},
  doc=>{doc.official_match_url="https://www.indiansuperleague.com/matchcentre/194661";},
  doc=>{doc.teams.reverse();},doc=>{doc.teams[0].pitchapi_team_id="t_wrong";},
  doc=>{doc.teams[0].name="FC Goa";},doc=>{doc.teams[1].name=doc.teams[0].name;},
  doc=>{doc.source.source_exported_at="2026-12-08T00:00:00.000Z";},
  doc=>{doc.source.provider="Other";},doc=>{doc.source.endpoint_documentation="https://example.com";},
  doc=>{doc.source.terms="https://example.com/terms";},doc=>{doc.source.permission="unverified";},
  doc=>{doc.source.verified_on_utc="2026-11-01";},doc=>{doc.measurement="off_ball_tracking";},
  doc=>{doc.grid.frame="home_ltr";},doc=>{doc.grid.field_length_m=100;},doc=>{doc.grid.cell_encoding=["y_index","x_index","action_count"];}
 ];
 for(const mutate of mutations){const [doc,entry]=fixture();mutate(doc);assert.throws(()=>validatePlayerMapEvidence(doc,entry));}
 const [doc,entry]=fixture();entry.teams[0].providerName="FC Goa";assert.throws(()=>validatePlayerMapEvidence(doc,entry));
});

test("players cannot cross teams or invent actions outside the exact counted grid",()=>{
 const mutations=[
  doc=>{doc.teams[0].players[1].pitchapi_player_id=doc.teams[0].players[0].pitchapi_player_id;},
  doc=>{doc.teams[1].players[0].pitchapi_player_id=doc.teams[0].players[0].pitchapi_player_id;},
  doc=>{doc.teams[0].players[0].pitchapi_player_id="not-an-id";},
  doc=>{doc.teams[0].players[0].name="";},doc=>{doc.teams[0].players[0].actions++;},
  doc=>{doc.teams[0].players[0].cells[0][0]=16;},doc=>{doc.teams[0].players[0].cells[0][1]=12;},
  doc=>{doc.teams[0].players[0].cells[0][2]=-1;},doc=>{doc.teams[0].players[0].cells[0][2]=.5;},
  doc=>{doc.teams[0].players[0].cells.push([...doc.teams[0].players[0].cells[0]]);},
  doc=>{doc.teams[0].team_actions++;},doc=>{doc.teams[0].player_count++;},
  doc=>{doc.coverage.documented_actions++;},doc=>{doc.coverage.players_with_grid++;},doc=>{doc.coverage.matches=2;}
 ];
 for(const mutate of mutations){const [doc,entry]=fixture();mutate(doc);assert.throws(()=>validatePlayerMapEvidence(doc,entry));}
});

test("original UTC dates stay exact, and absent review fields are not invented on workflow sources",()=>{
 for(const value of ["2026-12-08T15:18:23.617+00:00","2026-12-08T15:18:23.617Z","2026-12-08T15:18:23Z"]){
  const [doc,entry]=fixture();doc.source.source_exported_at=value;entry.provenance.sourceExportedAt=value;
  assert.equal(validatePlayerMapEvidence(doc,entry),doc);
 }
 for(const value of ["2026-12-08T15:18:23.617","2026-12-08T15:18:23.617+01:00","2026-11-31T15:18:23.617Z","2026-12-08T24:00:00Z","2026-11-01T00:00:00Z","2026-12-11T00:00:00Z"]){
  const [doc,entry]=fixture();doc.source.source_exported_at=value;entry.provenance.sourceExportedAt=value;
  assert.throws(()=>validatePlayerMapEvidence(doc,entry),undefined,value);
 }
 const [workflow,entry]=fixture();assert.equal(workflow.source.verified_on_utc,undefined);assert.equal(workflow.source.fetched_at,undefined);
 validatePlayerMapEvidence(workflow,entry);assert.equal(workflow.source.verified_on_utc,undefined);assert.equal(workflow.source.fetched_at,undefined);
 const [legacy,legacyEntry]=fixture("194658");assert.ok(legacy.source.fetched_at.endsWith("+00:00"));assert.equal(validatePlayerMapEvidence(legacy,legacyEntry),legacy);
});

test("validation and team discovery neither mutate files nor merge player records across matches",()=>{
 const before=JSON.stringify([catalog,[...documents]]);
 validatePlayerMapCatalog(catalog);catalog.matches.forEach(entry=>validatePlayerMapEvidence(documents.get(entry.id),entry));
 const entries=playerMapEntriesForTeam(catalog,"Punjab FC");entries.pop();
 assert.equal(JSON.stringify([catalog,[...documents]]),before);
 const sources=playerMapEntriesForTeam(catalog,"Punjab FC").map(entry=>documents.get(entry.id));
 assert.equal(sources.length,2);assert.notEqual(sources[0].isl_match_id,sources[1].isl_match_id);
});
