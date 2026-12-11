import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {canonicalStudyTeam,selectTeamStudies,buildTeamStudyLink,readTeamStudyContext,readStudyTeamRoute,buildTeamMatchListLink} from "../fa360/team-study-context.js";

const catalog=JSON.parse(readFileSync(new URL("../data/verified/isl-match-study-catalog.json",import.meta.url),"utf8"));
const scope={competition:"IND_1_super-league",season:"2026/27"};
const selected=team=>selectTeamStudies(catalog,{...scope,team});
const goa=catalog.matches.find(entry=>entry.id==="194669"),mohun=catalog.matches.find(entry=>entry.id==="194658");
const url=href=>new URL(href,"https://example.test/football-analysis-360/");
const search=(team="FC Goa",origin="piloto-isl",match="194669")=>"?"+new URLSearchParams({match,studyTeam:team,studyFrom:origin});
const names=["FC Goa","Kerala Blasters FC","Odisha FC","Punjab FC","Inter Kashi","NorthEast United FC",
 "Mohun Bagan Super Giant","Bengaluru FC","Mumbai City FC","Chennaiyin FC","Churchill Brothers SC","Sporting Club Delhi","East Bengal FC"];

test("the current 13-club vocabulary accepts exact canonical names and only explicit UI aliases",()=>{
 assert.equal(new Set(names.map(canonicalStudyTeam)).size,13);
 for(const name of names)assert.equal(canonicalStudyTeam(name),name);
 for(const [alias,canonical] of [["FC GOA","FC Goa"],["Churchill Brothers","Churchill Brothers SC"],["Inter Kashi FC","Inter Kashi"]])assert.equal(canonicalStudyTeam(alias),canonical);
 for(const invalid of [null,undefined,123,{},[],"","Goa","fc goa"," FC Goa","FC Goa ","FC  Goa","FCGoa","FC Goa B","Mohun Bagan","Jamshedpur FC","Al Ahli Tripoli","constructor","__proto__","FC Goa\u0000","a".repeat(151)])assert.equal(canonicalStudyTeam(invalid),null,String(invalid));
});

test("club selection supports either side and uses each club's own study without a Goa fallback",()=>{
 for(const team of ["FC Goa","FC GOA","Kerala Blasters FC"]){
  const result=selected(team);assert.equal(result.team,canonicalStudyTeam(team));assert.equal(result.reason,null);
  assert.deepEqual(result.matches.map(entry=>entry.id),["194669"]);
 }
 for(const team of ["Mohun Bagan Super Giant","Odisha FC"]){
  const result=selected(team);assert.equal(result.reason,null);assert.deepEqual(result.matches.map(entry=>entry.id),["194658"]);
 }
 for(const team of ["Mumbai City FC","Bengaluru FC","Churchill Brothers","Inter Kashi"]){
  const result=selected(team);assert.equal(result.team,canonicalStudyTeam(team));assert.deepEqual(result.matches,[]);assert.match(result.reason,/No hay estudios de partido validados/);
 }
 for(const team of [null,"","Unknown FC","Al Ahli Tripoli"]){
  const result=selected(team);assert.equal(result.team,null);assert.deepEqual(result.matches,[]);assert.match(result.reason,/Selecciona un equipo reconocido/);
 }
});

test("other competitions, seasons and missing scope never borrow the current ISL studies",()=>{
 for(const input of [{team:"FC GOA",competition:"LIB_1_premier-league",season:"2026/27"},
  {team:"FC GOA",competition:"IND_1_super-league",season:"2021/22"},
  {team:"FC GOA",competition:"IND_1_super-league",season:"2026/2027"},
  {team:"FC GOA",competition:"IND_1_super-league"},{team:"FC GOA"},{}]){
  const result=selectTeamStudies(catalog,input);assert.deepEqual(result.matches,[]);assert.match(result.reason,/ISL 2026\/27/);
 }
 const foreign=structuredClone(catalog);foreign.competition="LIB_1_premier-league";
 assert.throws(()=>selectTeamStudies(foreign,{...scope,team:"FC GOA"}),/Catálogo/);
 const historical=structuredClone(catalog);historical.season="2021/22";
 assert.throws(()=>selectTeamStudies(historical,{...scope,team:"FC GOA"}),/Catálogo/);
});

test("study links carry only a validated match, canonical participating club and admitted origin",()=>{
 for(const [entry,team] of [[goa,"FC GOA"],[goa,"Kerala Blasters FC"],[mohun,"Mohun Bagan Super Giant"],[mohun,"Odisha FC"]]){
  for(const origin of ["piloto-isl","rival"]){
   const link=url(buildTeamStudyLink(entry,team,origin));
   assert.equal(link.origin,"https://example.test");assert.equal(link.pathname,"/football-analysis-360/estudio-partido.html");
   assert.deepEqual([...link.searchParams.keys()],["match","studyTeam","studyFrom"]);
   assert.equal(link.searchParams.get("match"),entry.id);assert.equal(link.searchParams.get("studyTeam"),canonicalStudyTeam(team));
   assert.equal(link.searchParams.get("studyFrom"),origin);assert.equal(link.hash,"");
  }
 }
 for(const team of ["Odisha FC","Mumbai City FC","Unknown FC",null])assert.throws(()=>buildTeamStudyLink(goa,team,"rival"),/club seleccionado/);
 for(const origin of [null,"","scouting","directorio-jugadores","https://evil.example/","//evil.example","constructor","__proto__",{}])assert.throws(()=>buildTeamStudyLink(goa,"FC GOA",origin),/origen/);
});

test("a source entry must keep exact identity, safe files, coverage and current-league participants",()=>{
 const mutations=[
  entry=>{entry.id="194669/../../other";},entry=>{entry.id="194658";},
  entry=>{entry.sources.spatial="https://evil.example/source.json";},
  entry=>{entry.sources.grids="./data/verified/isl-player-action-heatmaps-194658.json";},
  entry=>{entry.sources.grids+="?token=secret";},entry=>{entry.coverage.shots++;},
  entry=>{entry.capabilities.periods={available:false,reason:null};},
  entry=>{entry.away="Al Ahli Tripoli";},entry=>{entry.away="FC GOA";},
  entry=>{entry.competition="LIB_1_premier-league";},entry=>{entry.season="2021/22";}
 ];
 for(const mutate of mutations){const entry=structuredClone(goa);mutate(entry);assert.throws(()=>buildTeamStudyLink(entry,"FC GOA","rival"));}
 for(const entry of [null,undefined,{},[],"194669"])assert.throws(()=>buildTeamStudyLink(entry,"FC GOA","rival"));
 const foreign=structuredClone(catalog);foreign.matches[0].away="Al Ahli Tripoli";
 assert.deepEqual(selectTeamStudies(foreign,{...scope,team:"FC GOA"}).matches,[]);
  assert.equal(readTeamStudyContext(search("Odisha FC","rival","194669"),foreign),null);
  const foreignScope=structuredClone(catalog);foreignScope.matches[1].competition="LIB_1_premier-league";
  assert.equal(readTeamStudyContext(search("FC Goa","rival","194658"),foreignScope),null);
});

test("return navigation restores the UI club and admitted page for home and away club origins",()=>{
 for(const [entry,team] of [[goa,"FC GOA"],[goa,"Kerala Blasters FC"],[mohun,"Odisha FC"]]){
  for(const origin of ["piloto-isl","rival"]){
   const context=readTeamStudyContext(url(buildTeamStudyLink(entry,team,origin)).search,catalog);
   assert.equal(context.team,canonicalStudyTeam(team));assert.equal(context.origin,origin);
   const back=url(context.href);
   assert.equal(back.origin,"https://example.test");
   assert.equal(back.pathname,origin==="piloto-isl"?"/football-analysis-360/piloto-isl.html":"/football-analysis-360/demo-csu5.html");
   assert.equal(back.searchParams.get("team"),team);assert.deepEqual([...back.searchParams.keys()],["team"]);
   assert.equal(back.hash,origin==="piloto-isl"?"#actual":"#rival");assert.ok(context.label.includes(canonicalStudyTeam(team)));
  }
 }
});

test("explicit aliases restore selector values through data-only future study entries",()=>{
 const fixture=structuredClone(catalog),entry=fixture.matches[0];
 entry.home="Churchill Brothers SC";entry.away="Inter Kashi";
 for(const [canonical,selector] of [["Churchill Brothers SC","Churchill Brothers"],["Inter Kashi FC","Inter Kashi"]]){
  const context=readTeamStudyContext(search(canonical,"rival"),fixture);
  assert.equal(context.team,canonicalStudyTeam(canonical));assert.equal(url(context.href).searchParams.get("team"),selector);
 }
});

test("the origin survives selecting another available match without pretending its club participates",()=>{
 const context=readTeamStudyContext(search("FC Goa","piloto-isl","194658"),catalog);
 assert.equal(context.team,"FC Goa");assert.equal(url(context.href).searchParams.get("team"),"FC GOA");
 assert.ok(![mohun.home,mohun.away].includes(context.team));
 assert.equal(readTeamStudyContext(search("Mumbai City FC","piloto-isl","194658"),catalog),null);
 assert.equal(readTeamStudyContext(search("Al Ahli Tripoli","rival","194658"),catalog),null);
});

test("malformed, duplicated, unknown or incomplete context cannot create a return link",()=>{
 const base=search();
 const invalid=[null,undefined,123,"","?match=194669","?studyTeam=FC+Goa&studyFrom=rival",
  "?match=194669&studyFrom=rival","?match=194669&studyTeam=FC+Goa",
  base+"&match=194669",base+"&match=194658",base+"&studyTeam=FC+Goa",base+"&studyFrom=rival",
  base+"&%73tudyTeam=FC+Goa",search("FC Goa","rival","999999"),search("FC Goa","rival","0194669"),
  search("FC Goa","rival","194669/else"),search("FC Goa","https://evil.example/"),search("FC Goa","constructor"),
  base+"&bad=%",base+"&bad=%GG",base+"&bad=%C3%28",base+"&bad=%FF",base+"\u0000",base+"&long="+"a".repeat(4096)];
 for(const query of invalid)assert.equal(readTeamStudyContext(query,catalog),null,String(query).slice(0,100));
 for(const invalidCatalog of [null,{},[],{...catalog,season:"2021/22"},{...catalog,defaultMatchId:"999999"}])assert.equal(readTeamStudyContext(base,invalidCatalog),null);
});

test("irrelevant player-comparison and redirect parameters never enter the return destination",()=>{
 const plain=readTeamStudyContext(search(),catalog);
 const extras=new URLSearchParams({from:"https://evil.example/",compare:"157105,186472<script>",metric:"javascript:alert(1)",
  href:"//evil.example/",returnTo:"https://evil.example/",team:"Al Ahli Tripoli"});
 const context=readTeamStudyContext(search()+"&"+extras,catalog);
 assert.deepEqual(context,plain);
 const back=url(context.href);
 assert.deepEqual([...back.searchParams.keys()],["team"]);assert.equal(back.searchParams.get("team"),"FC GOA");
 for(const key of ["from","compare","metric","href","returnTo"])assert.equal(back.searchParams.has(key),false);
});

test("selection, link creation and context reading leave the shared catalog unchanged",()=>{
 const before=JSON.stringify(catalog),result=selected("FC GOA");result.matches.pop();
 buildTeamStudyLink(goa,"FC GOA","rival");readTeamStudyContext(search("Odisha FC","rival","194658"),catalog);
 assert.equal(JSON.stringify(catalog),before);
});

test("all-team match links work for the 13 clubs and aliases without an advanced match or catalog",()=>{
 const selectors=new Map([["FC Goa","FC GOA"],["Churchill Brothers SC","Churchill Brothers"]]);
 for(const team of [...names,"FC GOA","Churchill Brothers","Inter Kashi FC"]){
  for(const origin of ["piloto-isl","rival"]){
   const link=url(buildTeamMatchListLink(team,origin)),canonical=canonicalStudyTeam(team);
   assert.equal(link.origin,"https://example.test");assert.equal(link.pathname,"/football-analysis-360/estudio-partido.html");
   assert.deepEqual([...link.searchParams.keys()],["studyTeam","studyFrom"]);
   assert.equal(link.searchParams.get("studyTeam"),canonical);assert.equal(link.searchParams.get("studyFrom"),origin);
   const route=readStudyTeamRoute(link.search);
   assert.equal(route.team,canonical);assert.equal(route.invalid,false);assert.equal(route.notice,null);
   assert.equal(route.returnContext.team,canonical);assert.equal(route.returnContext.origin,origin);
   const back=url(route.returnContext.href);
   assert.equal(back.pathname,origin==="piloto-isl"?"/football-analysis-360/piloto-isl.html":"/football-analysis-360/demo-csu5.html");
   assert.equal(back.searchParams.get("team"),selectors.get(canonical)||canonical);
   assert.deepEqual([...back.searchParams.keys()],["team"]);assert.equal(back.hash,origin==="piloto-isl"?"#actual":"#rival");
  }
 }
 assert.deepEqual(selected("Bengaluru FC").matches,[]);
 assert.equal(readStudyTeamRoute(url(buildTeamMatchListLink("Bengaluru FC","rival")).search).returnContext.team,"Bengaluru FC");
});

test("an explicit studyTeam filters without inventing a club return route or reading player context",()=>{
 const empty={team:null,returnContext:null,invalid:false,notice:null};
 for(const query of ["","?","?match=194669","?match=unknown&match=194658","?team=FC+Goa&from=rival&compare=157105%2C186472&basis=per_appearance"]){
  assert.deepEqual(readStudyTeamRoute(query),empty);
 }
 for(const team of names){
  const query="?"+new URLSearchParams({studyTeam:team,from:"scouting",compare:"157105,186472",metric:"shots",basis:"per_appearance"});
  assert.deepEqual(readStudyTeamRoute(query),{...empty,team});
 }
 assert.deepEqual(readStudyTeamRoute("?studyTeam=FC+GOA"),{...empty,team:"FC Goa"});
});

test("team routing is independent of a missing, different, duplicated or unknown match selection",()=>{
 const base=url(buildTeamMatchListLink("Mumbai City FC","rival")).search,expected=readStudyTeamRoute(base);
 assert.ok(expected.returnContext);assert.equal(expected.invalid,false);
 for(const suffix of ["&match=194669","&match=194658","&match=999999","&match=bad/id","&match=194669&match=194658"]){
  assert.deepEqual(readStudyTeamRoute(base+suffix),expected);
 }
 // The original catalog-dependent contract remains strict for its callers.
 assert.equal(readTeamStudyContext(base,catalog),null);
 assert.equal(readTeamStudyContext(base+"&match=194669",catalog),null);
});

test("invalid or ambiguous namespaced team routes report the problem without a filter or return link",()=>{
 const base=url(buildTeamMatchListLink("FC Goa","piloto-isl")).search;
 const invalid=[null,undefined,123,{},[],"?studyFrom=rival","?studyFrom=","?studyTeam=","?studyTeam=Unknown+FC",
  "?studyTeam=Al+Ahli+Tripoli","?studyTeam=FC+Goa&studyFrom=","?studyTeam=FC+Goa&studyFrom=scouting",
  base+"&studyTeam=FC+Goa",base+"&%73tudyTeam=FC+Goa",base+"&studyTeam=Mumbai+City+FC",
  base+"&studyFrom=piloto-isl",base+"&studyFrom=rival",base+"&%73tudyFrom=rival",
  "?studyTeam=FC+Goa&studyFrom=https%3A%2F%2Fevil.example%2F","?studyTeam=FC+Goa&studyFrom=constructor",
  "?studyTeam=__proto__",base+"&bad=%",base+"&bad=%GG",base+"&bad=%C3%28",base+"&bad=%FF",base+"\u0000",base+"&long="+"a".repeat(4096)];
 for(const query of invalid){
  const route=readStudyTeamRoute(query);
  assert.equal(route.team,null,String(query));assert.equal(route.returnContext,null,String(query));assert.equal(route.invalid,true,String(query));
  assert.match(route.notice,/contexto de equipo.*no es válido/);
 }
});

test("all-match builders and returns cannot create foreign redirects or inherit comparison origins",()=>{
 for(const team of [null,undefined,"",{},"Goa","fc goa","FC Goa ","Jamshedpur FC","Al Ahli Tripoli"]){
  assert.throws(()=>buildTeamMatchListLink(team,"rival"),/club reconocido/);
 }
 for(const origin of [null,undefined,{},"","scouting","directorio-jugadores","https://evil.example/","//evil.example","constructor","__proto__"]){
  assert.throws(()=>buildTeamMatchListLink("FC Goa",origin),/origen/);
 }
 const base=url(buildTeamMatchListLink("Churchill Brothers","piloto-isl")).search;
 const unrelated=new URLSearchParams({from:"https://evil.example/",href:"//evil.example/",returnTo:"https://evil.example/",team:"Al Ahli Tripoli",compare:"157105,186472<script>",metric:"javascript:alert(1)",basis:"per_appearance"});
 assert.deepEqual(readStudyTeamRoute(base+"&"+unrelated),readStudyTeamRoute(base));
});
