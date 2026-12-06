/* Tests del contrato CSU 5. Ejecutar: node --test tests/csu5-warehouse-bridge.test.cjs */
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const vm=require("node:vm");
const source=fs.readFileSync(path.resolve(__dirname,"../csu-demo/assets/fa360-warehouse-bridge.js"),"utf8");

function harness(responses={},seed={}){
 const memory=new Map(Object.entries(seed));
 const localStorage={getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,String(v))};
 const fakeFetch=async url=>{
   const id=(String(url).match(/live\/leagues\/([A-Za-z0-9_-]+)\.json/)||[])[1];
   const response=responses[id];
   if(!response)return {ok:false,status:404};
   return {ok:true,status:200,json:async()=>response};
 };
 const ctx={window:{localStorage,fetch:fakeFetch},Intl,Date,JSON,Object,Array,Number,String};
 vm.createContext(ctx);vm.runInContext(source,ctx,{filename:"fa360-warehouse-bridge.js"});
 return {bridge:ctx.window.FA360WarehouseBridge,memory};
}
const fixture={date:"2026-12-05",home:"R. Racing Club",away:"RC Deportivo"};
const result={date:"2026-12-05",home:"R. Racing Club",away:"RC Deportivo",ft_home:1,ft_away:2};
test("La fecha 05/12 no aparece como futuro ni aunque falte marcador",()=>{
 const {bridge:b}=harness();
 assert.equal(b.fixtureStatus(fixture,[],"2026-12-05"),"today-unconfirmed");
 assert.equal(b.fixtureStatus(fixture,[],"2026-12-06"),"result-pending");
 assert.equal(b.isUpcoming(fixture,[],"2026-12-06"),false);
 assert.equal(b.isUpcoming({...fixture,date:"2026-12-07"},[],"2026-12-06"),true);
});
test("Racing 1-2 Deportivo se reconoce una sola vez cuando tiene evidencia",()=>{
 const {bridge:b}=harness();
 assert.equal(b.completedMatch(fixture,[result]),true);
 assert.equal(b.fixtureStatus(fixture,[result],"2026-12-06"),"completed");
 assert.equal(b.isUpcoming(fixture,[result],"2026-12-04"),false);
});
test("Valores ausentes no se convierten en 0 ni resultados terminados",()=>{
 const {bridge:b}=harness();
 const blank={...result,ft_home:"",ft_away:""};
 const missing={...result,ft_home:undefined,ft_away:undefined};
 assert.equal(b.completedMatch(fixture,[blank,missing]),false);
 assert.equal(b.fixtureStatus(fixture,[blank],"2026-12-08"),"result-pending");
});
test("Coordenadas y eventos de temporadas históricas nunca se crean desde marcadores",()=>{
 const {bridge:b}=harness();
 const league=b.normalizeLeague({
  schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2026/27",
  provenance:{provider:"open-matchday"},updated_at:"2026-12-05T19:00:00Z",
  matches:[{id:"g",date:"2026-12-01",home:"FC GOA",away:"Mumbai City FC",home_goals:2,away_goals:0,stats:{home_shots:null,away_shots:4}}],
  fixtures:[{id:"f",date:"2026-12-05",home:"FC GOA",away:"Mumbai City FC"}]
 });
 assert.equal(league.results.length,1);
 assert.equal(league.results[0].home_shots,"");
 assert.equal(league.results[0].away_shots,4);
 assert.equal(league.results[0].ft_away,0);
 assert.equal(league.results[0].heat_grid,undefined);
 assert.equal(league.fixtures.length,1);
 assert.equal(b.completedMatch(league.fixtures[0],league.results),false);
});
test("La selección permanece entre módulos, sanitizada y con temporada independiente",()=>{
 const {bridge:b}=harness();
 const saved=b.saveContext({league:"IND_1_super-league",team:"FC GOA",opponent:"Mumbai City FC",view:"rival"});
 assert.equal(saved.team,"FC GOA");
 assert.equal(b.readContext().opponent,"Mumbai City FC");
 assert.equal(b.readContext().league,"IND_1_super-league");
 assert.equal(b.saveContext({view:"scouting"}).view,"scouting");
});
test("Rechazar esquema o temporada inesperados",()=>{
 const {bridge:b}=harness();
 assert.throws(()=>b.normalizeLeague({schema:"incorrecto"}),/Esquema/);
 assert.throws(()=>b.normalizeLeague({schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2021/22",matches:[],fixtures:[]}),/Temporada/);
});
test("La llamada HTTP aplica el mismo contrato compartido",async()=>{
 const raw={schema:"fa360.league-v1",competition:"ESP_1_la-liga",season:"2026/27",
 matches:[{id:"match",date:"2026-12-01",home:"A",away:"B",home_goals:0,away_goals:2,stats:{}}],
 fixtures:[],provenance:{provider:"open-matchday"},updated_at:"2026-12-05T20:00:00Z"};
 const {bridge:b}=harness({"ESP_1_la-liga":raw});
 const data=await b.fetchLeague("ESP_1_la-liga");
 assert.equal(data.results[0].ft_home,0);
 assert.equal(data.teams.length,2);
 await assert.rejects(b.fetchLeague("../private"),/ID de competición/);
 await assert.rejects(b.fetchLeague("IND_1_super-league"),/404/);
});

test("Marcadores imposibles no cierran partidos ni contaminan resultados",()=>{
 const {bridge:b}=harness();
 for(const score of [-1,1.5,"-1","1.5","0x2","1e2",NaN,Infinity]){
   assert.equal(b.completedMatch(fixture,[{...result,ft_home:score}]),false);
 }
 assert.equal(b.completedMatch(fixture,[{...result,ft_home:"0",ft_away:"0"}]),true);
 const raw={schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2026/27",fixtures:[],matches:[
  {id:"valid",home:"A",away:"B",home_goals:0,away_goals:0},
  {id:"negative",home:"A",away:"C",home_goals:-1,away_goals:2},
  {id:"fraction",home:"B",away:"C",home_goals:1.5,away_goals:0}
 ]};
 assert.equal(b.normalizeLeague(raw).results.length,1);
 assert.equal(b.normalizeLeague(raw).results[0].id,"valid");
});
