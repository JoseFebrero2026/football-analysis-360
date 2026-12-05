/* Archived advanced data and HTML display validations */
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {SNAPSHOTS,validateAdvancedSnapshot} from "../pipeline/advanced.mjs";
const html=readFileSync(new URL("../warehouse.html",import.meta.url),"utf8");
test("Advanced source inventory includes 20 LaLiga and 2 ISL teams",()=>{
 assert.equal(SNAPSHOTS.length,2);
 assert.equal(SNAPSHOTS.find(x=>x.id==="ESP_1_la-liga").expectedMinimum,20);
 assert.equal(SNAPSHOTS.find(x=>x.id==="IND_1_super-league").expectedMinimum,2);
});
test("Original snapshot date is preserved; derived rates use own sample only",()=>{
 const raw={
  schema:"FA360-advanced-team-snapshot/v1",captured_at:"2026-12-05",season:"2026/27",
  competition:"IND_1_super-league",
  sources:[{id:"test-source",name:"Provider",url:"https://example.com/data",kind:"tercero",fields:["goals","xg","shots"]}],
  advanced:[
   {team:"FC GOA",games:6,goals:8,xg:6.89,shots:90,shots_on_target:25,big_chances:9,possession:56,as_of:"antes del partido 05/12",source_id:"test-source"},
   {team:"Mumbai City FC",games:6,goals:4,xg:7.94,shots:75,shots_on_target:28,big_chances:8,possession:51,as_of:"antes del partido 05/12",source_id:"test-source"}
  ]
 };
 const result=validateAdvancedSnapshot(SNAPSHOTS[1],raw,"2026-12-12T10:00:00Z");
 assert.equal(result.coverage.teams,2);
 assert.equal(result.original_capture_date,"2026-12-05");
 assert.equal(result.checked_at,"2026-12-12T10:00:00Z");
 assert.equal(result.teams[0].xg_per_match,1.148);
 assert.equal(result.teams[1].xg_per_match,1.323);
 assert.equal(result.teams[1].sample_matches,6);
 assert.equal(result.teams[1].video_analyzed,false);
 assert.equal(result.teams[1].passing_network_available,false);
 assert.equal(result.archive_only,true);
});
test("Reject a snapshot that loses provider traceability",()=>{
 const raw={schema:"FA360-advanced-team-snapshot/v1",captured_at:"2026-12-05",
  competition:"IND_1_super-league",sources:[],advanced:[
   {team:"Goa",games:6,goals:8,xg:7,source_id:"missing"},{team:"Mumbai",games:6,goals:4,xg:8,source_id:"missing"}]};
 assert.throws(()=>validateAdvancedSnapshot(SNAPSHOTS[1],raw,"2026-12-05"),/Missing named provider/);
});
test("The HTML shows advanced source, period, and all public KPIs without fake location maps",()=>{
 const js=html.match(/<script>([\s\S]*?)<\/script>/i)?.[1];
 assert.doesNotThrow(()=>new Function(js));
 for(const marker of ["function advancedHTML(","advanced/index.json","view.advancedCache",
   "No hay una muestra de xG","Captura original","Goles esperados (xG)","Ocasiones claras:"])
  assert.ok(html.includes(marker),marker);
 assert.match(html,/métricas pueden diferir de otras fuentes/i);
});
