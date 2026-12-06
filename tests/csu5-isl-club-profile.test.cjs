/* node --test tests/csu5-isl-club-profile.test.cjs */
const {test}=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"..");
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),"utf8"));
const {reconcile}=require("../assets/fa360-isl-results-reconciliation.js");
const reports=require("../assets/fa360-professional-report.js");
const metrics=require("../assets/fa360-rival-metrics.js");
const api=require("../assets/fa360-isl-club-profile.js");
const audit=reconcile(read("data/snapshots/isl-archive-2026-12-05.json"),read("data/verified/isl-results-cut-2026-12-05.json"));
const input={audit,goalEvents:read("data/verified/isl-goal-events-2026-12-06.json"),clubStats:read("data/review/isl-2026-27/league-club-stat-review-2026-12-06.json"),shooting:read("data/verified/isl-shooting-review-2026-12-06.json"),sourceAudit:read("data/review/isl-2026-27/results-source-audit-2026-12-06.json")};
const deps={reports,metrics},clone=x=>JSON.parse(JSON.stringify(x));
const build=(team,scope="all",data=input)=>api.build(data,{team,scope},deps);
test("all clubs and all four scopes agree with match rows",()=>{
 assert.equal(Object.keys(audit.teams).length,13);
 for(const team of Object.keys(audit.teams))for(const scope of api.SCOPES){
  const r=build(team,scope);
  assert.equal(r.selected.n,r.matches.length);
  assert.equal(r.selected.gf,r.matches.reduce((n,m)=>n+m.gf,0));
  assert.equal(r.selected.ga,r.matches.reduce((n,m)=>n+m.ga,0));
  assert.equal(r.timing.total,r.selected.n);
  assert.ok(r.timing.covered<=r.timing.total);
  assert.equal(r.spatial,null);assert.equal(r.video,null);
  if(scope!=="all"){for(const k of ["chances","goals","provider","shot","position"])assert.equal(r[k],null)}
  if(r.timing.bins)assert.equal(r.timing.bins.reduce((n,b)=>n+b.gf+b.ga,0),r.timing.events.length);
 }
});
test("coverage counts documented matches once per club",()=>{
 const c=api.coverage(input,deps);
 assert.equal(c.length,13);
 assert.equal(c.reduce((n,t)=>n+t.n,0),2*audit.records.length);
 assert.equal(c.reduce((n,t)=>n+t.goalEvents,0),2*input.goalEvents.matches.length);
});
test("Goa baseline and partial match timelines",()=>{
 const r=build("FC GOA");assert.equal(r.selected.n,7);
 assert.equal(r.chances.total,66);assert.equal(r.provider.possession,54.7);
 assert.equal(r.shot.total,100);assert.ok(r.timing.covered>0);
 assert.equal(r.timing.complete,r.timing.covered===r.timing.total);
});
test("identity mismatch excluded without suppressing official facts",()=>{
 const r=build("Sporting Club Delhi");assert.equal(r.provider,null);assert.equal(r.shot,null);assert.equal(r.chances.total,62);
});
test("missing chance table is not zero",()=>assert.equal(build("Inter Kashi").chances,null));
test("wrong club identity, season, match count, duplicate row fail closed",()=>{
 for(const modify of [d=>d.teams.find(t=>t.team==="FC GOA").club_id=506,d=>d.season="2021/22",d=>d.teams.find(t=>t.team==="FC GOA").played=99,d=>d.teams.push(clone(d.teams.find(t=>t.team==="FC GOA")))]){
  const clubStats=clone(input.clubStats);modify(clubStats);const r=build("FC GOA","all",{...input,clubStats});assert.equal(r.chances,null);assert.equal(r.provider,null);assert.equal(r.goals,null);
 }
});
test("impossible goal and possession values rejected independently",()=>{
 const clubStats=clone(input.clubStats),r=clubStats.teams.find(t=>t.team==="FC GOA");r.goals.total=999;r.fbref.possession_pct=150;
 const p=build("FC GOA","all",{...input,clubStats});assert.equal(p.goals,null);assert.equal(p.provider,null);assert.equal(p.chances.total,66);
});
test("missing optional data is not fabricated",()=>{
 const p=build("FC GOA","all",{audit});assert.equal(p.timing.bins,null);assert.equal(p.timing.covered,0);assert.equal(p.chances,null);assert.equal(p.provider,null);assert.equal(p.shot,null);
});
test("invalid cut or foreign selection rejected",()=>{
 assert.throws(()=>build("FC GOA","all",{...input,audit:{...audit,ok:false}}),/UNVALIDATED_CUT/);
 assert.throws(()=>build("FC GOA","last"),/INVALID_SELECTION/);
 assert.throws(()=>build("FC Barcelona"),/INVALID_SELECTION/);
});
test("demo shares selection across tabs and includes common profile dependencies",()=>{
 const html=fs.readFileSync(path.join(root,"demo-csu5.html"),"utf8");
 assert.equal(html.split('id="team"').length,2);
 assert.ok(html.indexOf('id="team"')<html.indexOf('id="pane-club"'));
 assert.ok(html.indexOf('id="rivalScope"')<html.indexOf('id="pane-club"'));
 assert.ok(html.indexOf('fa360-isl-club-panel.js')<html.indexOf('const state={index:null'));
 assert.ok(html.includes('renderRivalExtras();renderClubProfile()'));
 assert.ok(html.includes('roster.team!==team||roster.league!==league'));
});
