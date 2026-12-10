/* Datos sintéticos: comprueban los renderizadores reales sin consultar proveedores. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import * as engine from "../fa360/isl-current-results-engine.js";
import {fixture,status} from "./fixtures/isl-current-results.cjs";

const ISL="IND_1_super-league",OTHER="TEST_other-league";
const rivalHTML=fs.readFileSync(new URL("../demo-csu5.html",import.meta.url),"utf8");
const homeHTML=fs.readFileSync(new URL("../presentacion-csu14.html",import.meta.url),"utf8");
const homeScript=fs.readFileSync(new URL("../assets/fa360-presentation.js",import.meta.url),"utf8");

function twoMatches(){
 const data=fixture(),base=data.provenance.url;
 const official="https://www.indiansuperleague.com/matchcentre/test-only-fixture";
 data.matches[0].source_url=official;
 data.matches.push({id:"test-away-goa",date:"2026-12-08",home:data.teams[2].team,away:"FC Goa",home_id:"3",away_id:"1",home_goals:3,away_goals:1,source_url:base});
 const keys=["played","wins","draws","losses","goals_for","goals_against","points"];
 for(const team of data.teams)for(const key of keys)team[key]=0;
 for(const match of data.matches){
  for(const [id,gf,ga] of [[match.home_id,match.home_goals,match.away_goals],[match.away_id,match.away_goals,match.home_goals]]){
   const team=data.teams.find(t=>t.isl_club_id===id);
   team.played++;team.goals_for+=gf;team.goals_against+=ga;
   if(gf>ga){team.wins++;team.points+=3}else if(gf===ga){team.draws++;team.points++}else team.losses++;
  }
 }
 data.match_count=data.matches.length;data.source_results_through="2026-12-08";
 data.provenance.sources=[{provider:"Archivo sintético",url:base},{provider:"Ficha oficial de prueba",url:official,verified_at:data.checked_at}];
 engine.validateCurrentResults(data);
 return data;
}

class Node {
 constructor(tag="div"){
  this.tagName=tag.toUpperCase();this.children=[];this.attributes={};this.dataset={};this.style={};this.listeners=new Map();
  this.hidden=false;this.disabled=false;this._text="";this._value=undefined;this.classes=new Set();
  this.classList={add:(...names)=>names.forEach(n=>this.classes.add(n)),remove:(...names)=>names.forEach(n=>this.classes.delete(n)),contains:n=>this.classes.has(n),toggle:(n,force)=>{const add=force===undefined?!this.classes.has(n):force;add?this.classes.add(n):this.classes.delete(n);return add}};
 }
 get textContent(){return this._text+this.children.map(n=>n.textContent).join("")}
 set textContent(value){this._text=String(value);this.children=[];if(this.tagName==="SELECT")this._value=undefined}
 get options(){return this.children.filter(n=>n.tagName==="OPTION")}
 get value(){return this._value===undefined?(this.tagName==="SELECT"?this.options[0]?.value||"":""):this._value}
 set value(value){const s=String(value);this._value=this.tagName==="SELECT"&&!this.options.some(o=>o.value===s)?"":s}
 append(...nodes){for(const node of nodes)this.children.push(typeof node==="string"?Object.assign(new Node("#text"),{textContent:node}):node)}
 appendChild(node){this.append(node);return node}
 replaceChildren(...nodes){this._text="";this.children=[];if(this.tagName==="SELECT")this._value=undefined;this.append(...nodes)}
 setAttribute(key,value){this.attributes[key]=String(value)}
 getAttribute(key){return this.attributes[key]??null}
 removeAttribute(key){delete this.attributes[key]}
 addEventListener(type,listener){const list=this.listeners.get(type)||[];list.push(listener);this.listeners.set(type,list)}
 dispatchEvent(event){for(const listener of this.listeners.get(event.type)||[])listener(event);return true}
}

function documentFor(html){
 const nodes=new Map();
 for(const match of html.matchAll(/<([a-z][a-z0-9]*)\b[^>]*\bid="([^"]+)"[^>]*>/gi))nodes.set(match[2],new Node(match[1]));
 const document={readyState:"loading",visibilityState:"visible",body:new Node("body"),listeners:new Map(),
  getElementById:id=>nodes.get(id)||null,createElement:tag=>new Node(tag),createElementNS:(_ns,tag)=>new Node(tag),
  createTextNode:text=>Object.assign(new Node("#text"),{textContent:String(text)}),querySelectorAll:()=>[],
  addEventListener(type,listener){const list=this.listeners.get(type)||[];list.push(listener);this.listeners.set(type,list)}};
 return {document,nodes};
}

function response(data){return {ok:true,status:200,json:async()=>structuredClone(data)}}
function network(){
 const data=twoMatches(),control={data,status:{...status(),match_count:data.match_count},offline:false,waitForData:null,calls:[]};
 control.fetch=async url=>{
  const key=String(url);control.calls.push(key);
  if(key===engine.CURRENT_RESULTS_URLS.data){
   if(control.waitForData)await control.waitForData;
   if(control.offline)throw Error("Fallo de prueba");
   return response(control.data);
  }
  if(key===engine.CURRENT_RESULTS_URLS.status)return response(control.offline?{...control.status,status:"stale",checked_at:"2026-12-10T19:17:00Z",error:"Fallo de prueba"}:control.status);
  if(key.includes("live/leagues/"+OTHER+".json"))return response({schema:"fa360.league-v1",competition:OTHER,season:"2026/27",updated_at:"2026-12-07T10:00:00Z",provenance:{provider:"Otra liga sintética"},coverage:{matches:1},matches:[{league:OTHER,season:"2026/27",date:"2026-12-07",home:"Other Home",away:"Other Away",home_goals:3,away_goals:0}]});
  return {ok:false,status:503,json:async()=>null};
 };
 return control;
}

function option(select,value){const node=new Node("option");node.value=value;node.textContent=value;select.append(node)}
function rival(control,{search="?team=FC%20Goa"}={}){
 const {document,nodes}=documentFor(rivalHTML),window={document,fetch:control.fetch,addEventListener(){},print(){}};
 const context=vm.createContext({window,document,fetch:control.fetch,console,URL,URLSearchParams,Date,Intl,location:{search,hash:"#rival"},history:{replaceState(){}},Event:class{constructor(type){this.type=type}}});
 const script=[...rivalHTML.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes("const BRIDGE=window.FA360WarehouseBridge"));
 const automatic="loadLive();loadHistoric();loadScoutingIndex();loadVideos();switchTab(location.hash.slice(1));";
 assert.ok(script?.includes(automatic),"El arranque automático debe aislarse sin sustituir el código del renderizador");
 vm.runInContext(script.replace(automatic,""),context,{filename:"demo-csu5-inline.js"});
 const options=[];
 context.__dailyEngine={...engine,createCurrentResultsStore:config=>{options.push(config);return engine.createCurrentResultsStore({...config,fetcher:control.fetch})}};
 vm.runInContext("dailyEngine=__dailyEngine",context);
 option(nodes.get("competition"),ISL);option(nodes.get("competition"),OTHER);nodes.get("competition").value=ISL;
 return {nodes,context,options,run:code=>vm.runInContext(code,context),select(name){nodes.get("team").value=name;nodes.get("team").dispatchEvent({type:"change"})}};
}

function links(node){return [node,...node.children.flatMap(links)].filter(n=>n.tagName==="A")}
const text=(app,id)=>app.nodes.get(id).textContent;
const dailyCalls=control=>control.calls.filter(url=>url===engine.CURRENT_RESULTS_URLS.data||url===engine.CURRENT_RESULTS_URLS.status);

test("Rival usa el mismo paquete para balance, tabla, interpretación y selección de club",async()=>{
 const control=network(),app=rival(control);await app.run("loadLeague()");
 assert.equal(app.nodes.get("team").value,"FC GOA");assert.equal(app.nodes.get("team").options.length,14);
 assert.equal(text(app,"games"),"2");assert.equal(text(app,"goals"),"3 / 4");assert.equal(text(app,"ppg"),"1,50");assert.equal(text(app,"form"),"V · D");
 assert.match(text(app,"gamesScope"),/09\/12\/2026/);
 assert.match(text(app,"interpretation"),/2 resultados documentados de 2026\/27/);assert.match(text(app,"interpretation"),/3 goles a favor y 4 en contra, 1,50/);
 const rows=app.nodes.get("results").children;assert.equal(rows.length,2);
 assert.equal(rows[0].children[0].textContent,"2026-12-09");assert.equal(rows[0].children[3].textContent,"V");assert.equal(rows[1].children[3].textContent,"D");
 assert.deepEqual(rows.map(row=>links(row)[0].href),control.data.matches.map(m=>m.source_url));
 assert.equal(links(rows[0])[0].textContent,"ISL oficial");assert.equal(links(rows[0])[0].rel,"noopener noreferrer");
 assert.match(text(app,"provenance"),/último resultado incluido 09\/12\/2026/);assert.match(text(app,"provenance"),/Archivo base hasta 08\/12\/2026/);
 assert.equal(links(app.nodes.get("provenance")).length,2);
 const rects=app.nodes.get("trendChart").children[0].children.filter(n=>n.tagName==="RECT").slice(0,4);
 assert.deepEqual(rects.map(n=>Number(n.getAttribute("height"))),[56,168,112,56],"El visitante de Goa y sus locales conservan el lado de los goles");
 app.select("Odisha FC");
 assert.equal(text(app,"games"),"1");assert.equal(text(app,"goals"),"1 / 2");assert.equal(text(app,"ppg"),"0,00");
 assert.match(text(app,"interpretation"),/Lectura de Odisha FC: 1 resultados documentados/);assert.equal(app.nodes.get("results").children.length,1);
 assert.equal(app.nodes.get("results").children[0].children[3].textContent,"D");
 app.select("FC GOA");assert.equal(text(app,"goals"),"3 / 4");
 assert.equal(dailyCalls(control).length,2);assert.equal(app.options[0].includeAdvanced,false);
 assert.ok(!control.calls.includes(engine.CURRENT_RESULTS_URLS.advanced));assert.ok(!control.calls.includes(engine.CURRENT_RESULTS_URLS.advancedFallback));
});

test("Rival conserva selección, snapshot y corte cuando falla la recarga",async()=>{
 const control=network(),app=rival(control);await app.run("loadLeague()");app.select("Odisha FC");
 const previous=app.run("state.league");control.offline=true;await app.run("loadLeague()");
 assert.equal(app.run("state.league"),previous);assert.equal(app.nodes.get("team").value,"Odisha FC");
 assert.equal(text(app,"games"),"1");assert.equal(text(app,"goals"),"1 / 2");assert.match(text(app,"gamesScope"),/09\/12\/2026/);
 assert.match(text(app,"leagueAuditStatus"),/Se conserva la última copia válida/);assert.equal(app.nodes.get("leagueAuditStatus").dataset.warning,"true");
 assert.match(text(app,"interpretation"),/Se conserva la última copia válida/);assert.equal(app.nodes.get("refresh").disabled,false);
 assert.equal(dailyCalls(control).length,4);
});

test("Sin primera copia válida Rival muestra ausencia y permite reintentar",async()=>{
 const control=network();control.data.teams[0].goals_for=999;
 const app=rival(control);await app.run("loadLeague()");
 assert.equal(app.run("state.league"),null);assert.equal(text(app,"games"),"No disponible");assert.equal(text(app,"goals"),"Sin dato");
 assert.match(text(app,"leagueAuditStatus"),/N\/D/);assert.match(text(app,"provenance"),/no disponibles/);
 assert.equal(app.nodes.get("team").disabled,true);assert.equal(app.nodes.get("refresh").disabled,false);
 assert.equal(app.nodes.get("results").children.length,1);assert.equal(links(app.nodes.get("results")).length,0);
 control.data=twoMatches();await app.run("loadLeague()");
 assert.equal(text(app,"games"),"2");assert.equal(text(app,"goals"),"3 / 4");assert.equal(app.nodes.get("team").disabled,false);
});

test("Una respuesta ISL tardía no pisa otra competición ni su interpretación",async()=>{
 const control=network();let release;control.waitForData=new Promise(resolve=>{release=resolve});
 const app=rival(control),pending=app.run("loadLeague()");
 app.nodes.get("competition").value=OTHER;app.context.location.search="";await app.run("loadLeague()");app.select("Other Home");
 const other=app.run("state.league"),before=[text(app,"games"),text(app,"goals"),text(app,"interpretation"),text(app,"provenance")];
 assert.equal(text(app,"games"),"1");assert.equal(text(app,"goals"),"3 / 0");assert.match(text(app,"interpretation"),/muestra parcial/i);
 release();await pending;
 assert.equal(app.run("state.league"),other);assert.equal(app.context.window.FA360ActiveLeagueId,OTHER);assert.equal(app.nodes.get("team").value,"Other Home");
 assert.deepEqual([text(app,"games"),text(app,"goals"),text(app,"interpretation"),text(app,"provenance")],before);
 assert.equal(app.nodes.get("resultsSourceColumn").hidden,true);assert.equal(app.nodes.get("results").children[0].children.length,4);
 assert.equal(app.nodes.get("refresh").disabled,false);
});

test("El fallo del catálogo semanal no impide cargar los resultados diarios ISL",async()=>{
 const control=network(),app=rival(control);await app.run("loadLive()");
 assert.equal(app.nodes.get("competition").value,ISL);assert.equal(text(app,"games"),"2");assert.equal(text(app,"goals"),"3 / 4");
 assert.ok(control.calls.some(url=>url.includes("live/index.json")));assert.equal(dailyCalls(control).length,2);
 assert.ok(!control.calls.some(url=>url.includes("live/leagues/"+ISL+".json")));
});

function home(control){
 const {document,nodes}=documentFor(homeHTML),window={document,fetch:control.fetch};
 const context=vm.createContext({window,document,fetch:control.fetch,console,URL,Date,Intl});
 vm.runInContext(homeScript,context,{filename:"fa360-presentation.js"});
 return {nodes,load:()=>window.FA360Presentation.loadCurrentLeague(engine)};
}

test("La portada calcula FC Goa con el mismo diario y conserva sus cifras y fuentes al fallar",async()=>{
 const control=network(),app=home(control),first=await app.load(),snapshot=first.data;
 assert.deepEqual(["liveGames","liveWins","liveDraws","liveLosses"].map(id=>text(app,id)),["2","1","0","1"]);
 assert.match(text(app,"leagueAuditNote"),/2 partidos incluidos, 3 puntos, goles 3–4/);assert.match(text(app,"clubVerifiedTag"),/09\/12\/2026/);
 const rows=app.nodes.get("matchRows").children;assert.equal(rows.length,2);assert.equal(rows[0].children[0].textContent,"09/12/2026");
 assert.deepEqual(rows.map(row=>row.children[3].textContent),["V","D"]);assert.deepEqual(rows.map(row=>links(row)[0].href),control.data.matches.map(m=>m.source_url));
 assert.match(text(app,"leagueSource"),/Archivo base hasta 08\/12\/2026/);assert.equal(links(app.nodes.get("leagueSource")).length,2);
 control.offline=true;const retained=await app.load();assert.equal(retained.data,snapshot);
 assert.deepEqual(["liveGames","liveWins","liveDraws","liveLosses"].map(id=>text(app,id)),["2","1","0","1"]);
 assert.match(text(app,"liveCoverage"),/09\/12\/2026.*Se conserva la última copia válida/);assert.equal(app.nodes.get("liveCoverage").classList.contains("error"),true);
 assert.equal(app.nodes.get("homeResultsRefresh").disabled,false);assert.equal(dailyCalls(control).length,4);
 assert.ok(!control.calls.includes(engine.CURRENT_RESULTS_URLS.advanced));
});

test("La portada sin resultados válidos no publica ceros y se recupera al reintentar",async()=>{
 const control=network();control.offline=true;const app=home(control);await app.load();
 assert.deepEqual(["liveGames","liveWins","liveDraws","liveLosses"].map(id=>text(app,id)),["—","—","—","—"]);
 assert.match(text(app,"liveCoverage"),/N\/D/);assert.equal(links(app.nodes.get("matchRows")).length,0);
 assert.equal(app.nodes.get("homeResultsRefresh").disabled,false);
 control.offline=false;await app.load();assert.equal(text(app,"liveGames"),"2");assert.match(text(app,"liveCoverage"),/09\/12\/2026/);
});
