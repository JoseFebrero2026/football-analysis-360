/* Explicit public comparison context. All club IDs and statistics come from
 * the audited archived ISL snapshot; malformed URLs never choose a fallback. */
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,".."),snapshot=require("../data/verified/isl-club-totals-2026-12-07.json");
const window={document:{readyState:"loading",addEventListener(){}},addEventListener(){},FA360ClubTotals:require("../fa360/isl-club-totals-engine.js")};
vm.runInNewContext(fs.readFileSync(path.join(root,"fa360/isl-team-compare.js"),"utf8"),{window,URL,URLSearchParams},{filename:"fa360/isl-team-compare.js"});
const api=window.FA360TeamCompare,ids=["656","506"],base="https://josefebrero2026.github.io/football-analysis-360/demo-csu5.html";
const query=(values={})=>"?"+new URLSearchParams({compareTeams:ids.join(","),compareCompetition:"IND_1_super-league",compareSeason:"2026/27",...values});
const plain=value=>JSON.parse(JSON.stringify(value));

test("El enlace restaura exactamente dos IDs de la misma colección ISL, con orden A/B",()=>{
 assert.deepEqual(plain(api.readComparisonContext(query(),snapshot)),{ids,invalid:false});
 assert.deepEqual(plain(api.readComparisonContext(query({compareTeams:"506,656"}),snapshot)),{ids:["506","656"],invalid:false});
 assert.deepEqual(plain(api.readComparisonContext("?team=Kerala%20Blasters%20FC&v=demo",snapshot)),{ids:[],invalid:false});
});
test("No se aceptan IDs desconocidos, repetidos, nombres, ceros iniciales ni otra forma de selección",()=>{
 for(const value of ["656,656","656,999999","Bengaluru FC,Mumbai City FC","0656,506","656","656,506,498",",506","656,","656, 506","656.0,506","-656,506","p_656,506","656%2C506"]){
  assert.deepEqual(plain(api.readComparisonContext(query({compareTeams:value}),snapshot)),{ids:[],invalid:true},value);
 }
});
test("Competición, temporada y parámetros de comparación deben aparecer una vez y coincidir",()=>{
 const bad=[query({compareCompetition:"LBY_1_premier-league"}),query({compareSeason:"2025/26"}),query({compareSeason:"2026/2027"}),"?compareTeams=656,506",query()+"&compareTeams=498,496",query()+"&compareCompetition=IND_1_super-league",query()+"&compareSeason=2026%2F27",null,"x".repeat(4097)];
 for(const search of bad)assert.deepEqual(plain(api.readComparisonContext(search,snapshot)),{ids:[],invalid:true},String(search).slice(0,100));
 const wrong=structuredClone(snapshot);wrong.competition="LBY_1_premier-league";
 assert.deepEqual(plain(api.readComparisonContext(query(),wrong)),{ids:[],invalid:true});
 const otherSeason=structuredClone(snapshot);otherSeason.season="2021/22";
 assert.deepEqual(plain(api.readComparisonContext(query(),otherSeason)),{ids:[],invalid:true});
});
test("Abrir el análisis actualiza el nombre canónico y conserva pareja, ruta, hash y parámetros ajenos",()=>{
 const input=base+"?team=Kerala%20Blasters%20FC&v=demo&from=piloto-isl#compare";
 const result=new URL(api.comparisonContextUrl(input,snapshot,ids,{team:"Bengaluru FC"}));
 assert.equal(result.origin,new URL(base).origin);assert.equal(result.pathname,new URL(base).pathname);assert.equal(result.hash,"#compare");
 assert.equal(result.searchParams.get("team"),"Bengaluru FC");assert.equal(result.searchParams.get("v"),"demo");assert.equal(result.searchParams.get("from"),"piloto-isl");
 assert.deepEqual(plain(api.readComparisonContext(result.search,snapshot)),{ids,invalid:false});
 const again=api.comparisonContextUrl(result.href,snapshot,ids,{team:"Bengaluru FC"});assert.equal(again,result.href);
});
test("Una selección incompleta retira solo la pareja, y abandonar ISL también retira team",()=>{
 const current=api.comparisonContextUrl(base+"?v=demo&from=piloto-isl#rival",snapshot,ids,{team:"Bengaluru FC"});
 const partial=new URL(api.comparisonContextUrl(current,snapshot,[]));
 for(const key of ["compareTeams","compareCompetition","compareSeason"])assert.equal(partial.searchParams.has(key),false);
 assert.equal(partial.searchParams.get("team"),"Bengaluru FC");
 const cleared=new URL(api.comparisonContextUrl(current,null,[],{clearTeam:true}));
 for(const key of ["compareTeams","compareCompetition","compareSeason","team"])assert.equal(cleared.searchParams.has(key),false);
 assert.equal(cleared.searchParams.get("v"),"demo");assert.equal(cleared.searchParams.get("from"),"piloto-isl");assert.equal(cleared.hash,"#rival");
});
test("No se construyen enlaces con clubes ajenos o datos incompatibles, ni se mutan fuente o IDs",()=>{
 const before=JSON.stringify(snapshot),selection=[...ids];
 for(const values of [["656","656"],["656","999"],[656,506],["656"],null])assert.throws(()=>api.comparisonContextUrl(base,snapshot,values));
 assert.throws(()=>api.comparisonContextUrl(base,snapshot,ids,{team:"Otro equipo"}));
 assert.throws(()=>api.comparisonContextUrl(base,null,ids));
 assert.throws(()=>api.comparisonContextUrl("javascript:alert(1)",snapshot,ids));
 api.comparisonContextUrl(base,snapshot,selection,{team:"Bengaluru FC"});
 assert.equal(JSON.stringify(snapshot),before);assert.deepEqual(selection,ids);
});
