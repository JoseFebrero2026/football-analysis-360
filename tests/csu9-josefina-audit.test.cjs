/* CSU9: los rangos oficiales permanecen ligados a ID y fecha de corte. */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const totals=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/verified/isl-club-totals-2026-12-07.json"),"utf8"));
const audit=JSON.parse(fs.readFileSync(path.resolve(__dirname,"../data/audits/isl-2026-27-issue-50-audit-2026-12-07.json"),"utf8"));
test("La auditoria de Josefina corresponde a 13 clubes y temporada ISL 2026/27",()=>{
 assert.equal(totals.season,"2026/27");
 assert.equal(audit.season,"2026/27");
 assert.equal(totals.clubs.length,13);
 assert.equal(audit.clubs.length,13);
 assert.equal(audit.standings_audit.numeric_discrepancies.length,0);
});
test("Cada posicion oficial y sus cifras se enlazan por ID, no por indice visible",()=>{
 const ref=new Map(audit.standings_audit.rows.map(x=>[String(x.isl_club_id),x]));
 assert.equal(ref.size,13);
 for(const team of [...totals.clubs].reverse()){
  const row=ref.get(String(team.isl_club_id));assert.ok(row,team.name);
  for(const field of ["played","points","gf","ga","shots","chances_created","won","drawn","lost","official_rank"]){
   assert.equal(team[field],row[field],team.name+" "+field);
  }
  assert.equal(team.played,team.won+team.drawn+team.lost);
 }
 assert.equal(totals.clubs.find(x=>x.isl_club_id==="496").official_rank,6);
 assert.equal(totals.clubs.find(x=>x.isl_club_id==="1499").official_rank,11);
});
test("La auditoria no convierte localizacion de escudos en licencia de publicacion",()=>{
 for(const team of audit.clubs){
  assert.equal(team.crest.license_status,"public_reference_only_reuse_not_verified");
  assert.match(team.official_club_url,/^https:\/\/www\.indiansuperleague\.com\//);
 }
 assert.equal(audit.pitchapi.direct_live_authenticated_calls_performed,false);
 assert.equal(audit.lanes.counts,null);
});
