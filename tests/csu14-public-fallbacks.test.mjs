/* Contingencias públicas: scripts reales, datos sintéticos y DOM mínimo sin red. */
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import * as currentResultsEngine from "../fa360/isl-current-results-engine.js";
import {fixture} from "./fixtures/isl-current-results.cjs";

const read=path=>fs.readFileSync(new URL("../"+path,import.meta.url),"utf8");
const pilotHTML=read("piloto-isl.html"),homeHTML=read("presentacion-csu14.html");
const pilotScript=read("assets/fa360-isl-pilot.js"),homeScript=read("assets/fa360-home-routes.js");
const catalogue=JSON.parse(read("data/verified/isl-club-totals-2026-12-07.json"));
const importExpression='import("../fa360/isl-current-results-engine.js?v=20261210-daily-context")';

class Node {
 constructor(tag="div"){
  this.tagName=tag.toUpperCase();this.children=[];this.attributes=new Map();this.listeners=new Map();this.dataset={};
  this.style={setProperty(name,value){this[name]=value}};this.disabled=false;this.hidden=false;this._text="";this._value=undefined;
 }
 get textContent(){return this._text+this.children.map(n=>n.textContent).join("")}
 set textContent(value){this._text=String(value);this.children=[];if(this.tagName==="SELECT")this._value=undefined}
 get options(){return this.children.filter(n=>n.tagName==="OPTION")}
 get value(){return this._value===undefined?(this.tagName==="SELECT"?this.options[0]?.value||"":""):this._value}
 set value(value){const s=String(value);this._value=this.tagName==="SELECT"&&!this.options.some(o=>o.value===s)?"":s}
 get tabIndex(){return this.attributes.has("tabindex")?Number(this.attributes.get("tabindex")):this.tagName==="A"&&this.href?0:-1}
 set tabIndex(value){this.attributes.set("tabindex",String(value))}
 append(...nodes){for(const node of nodes)this.children.push(typeof node==="string"?Object.assign(new Node("#text"),{textContent:node}):node)}
 appendChild(node){this.append(node);return node}
 add(node){this.append(node)}
 replaceChildren(...nodes){this._text="";this.children=[];if(this.tagName==="SELECT")this._value=undefined;this.append(...nodes)}
 setAttribute(name,value){this.attributes.set(name,String(value));if(name==="disabled")this.disabled=true}
 getAttribute(name){return this.attributes.get(name)??null}
 removeAttribute(name){this.attributes.delete(name);if(name==="disabled")this.disabled=false}
 addEventListener(type,listener){const list=this.listeners.get(type)||[];list.push(listener);this.listeners.set(type,list)}
 dispatchEvent(event){for(const listener of this.listeners.get(event.type)||[])listener(event);return true}
}
function Option(text,value){const node=new Node("option");node.textContent=text;node.value=value;return node}
function attrs(text){return [...text.matchAll(/([\w-]+)(?:="([^"]*)")?/g)].map(m=>[m[1],m[2]??""])}
function documentFor(html){
 const nodes=new Map();
 for(const match of html.matchAll(/<([a-z][a-z0-9]*)\b([^>]*\bid="([^"]+)"[^>]*)>/gi)){
  const node=new Node(match[1]);
  for(const [name,value] of attrs(match[2])){
   node.setAttribute(name,value);if(name==="href")node.href=value;
   if(name==="hidden")node.hidden=true;
  }
  nodes.set(match[3],node);
 }
 for(const match of html.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/gi)){
  const node=nodes.get(match[1]);
  for(const option of match[2].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)){
   const attributes=new Map(attrs(option[1]));node.append(new Option(option[2],attributes.get("value")??option[2]));
  }
 }
 const callbacks=new Map(),document={readyState:"loading",documentElement:new Node("html"),
  getElementById:id=>nodes.get(id)||null,createElement:tag=>new Node(tag),createElementNS:(_ns,tag)=>new Node(tag),
  createTextNode:text=>Object.assign(new Node("#text"),{textContent:String(text)}),
  addEventListener(type,listener){const list=callbacks.get(type)||[];list.push(listener);callbacks.set(type,list)}};
 return {nodes,document,async boot(){for(const listener of callbacks.get("DOMContentLoaded")||[])await listener()}};
}
const response=data=>({ok:true,status:200,json:async()=>structuredClone(data)});
const failed=()=>({ok:false,status:503,json:async()=>null});
function weekly(){return {schema:"fa360.league-v1",competition:"IND_1_super-league",season:"2026/27",updated_at:"2026-12-06T09:00:00Z",
 provenance:{provider:"Archivo sintético",url:"https://example.com/fixture"},coverage:{matches:1,teams:2},
 matches:[{league:"IND_1_super-league",season:"2026/27",date:"2026-12-05",home:"FC GOA",away:"Odisha FC",home_goals:2,away_goals:1}]}}
async function pilot({live=null,daily=fixture()}={}){
 const dom=documentFor(pilotHTML),calls=[];
 const fetcher=async url=>{
  calls.push(String(url));
  if(String(url).includes("/live/leagues/"))return live===null?failed():response(live);
  if(String(url)===currentResultsEngine.CURRENT_RESULTS_URLS.data)return daily===null?failed():response(daily);
  return response({});
 };
 assert.equal(pilotScript.split(importExpression).length-1,1,"Se inyecta únicamente la importación dinámica del motor, no el código del Piloto");
 const window={document:dom.document,fetch:fetcher,__currentResultsEngine:currentResultsEngine};
 vm.runInNewContext(pilotScript.replace(importExpression,"Promise.resolve(window.__currentResultsEngine)"),{window,console,URL,Option},{filename:"fa360-isl-pilot.js"});
 await dom.boot();
 return {...dom,calls,select(id,value){dom.nodes.get(id).value=value;dom.nodes.get(id).dispatchEvent({type:"change"})}};
}
const text=(app,id)=>app.nodes.get(id).textContent;
const dailyCalls=app=>app.calls.filter(url=>url===currentResultsEngine.CURRENT_RESULTS_URLS.data);
function assertArchivedUnavailable(app){
 assert.deepEqual(["metricMatches","metricPoints","metricRecord","metricGoals"].map(id=>text(app,id)),["—","—","—","—"]);
 assert.match(text(app,"currentStatus"),/No disponible/);assert.equal(app.nodes.get("resultRows").children.length,0);
}

test("Piloto: semanal 503 y diario válido habilitan 13 clubes neutrales y enlaces sin sustituir el corte archivado",async()=>{
 const app=await pilot();
 for(const id of ["currentClub","visualCurrentClub"]){const select=app.nodes.get(id);assert.equal(select.disabled,false);assert.equal(select.options.length,14);assert.equal(select.value,"")}
 assert.equal(dailyCalls(app).length,1);assert.match(pilotHTML,/Balance del corte de goles · 06\/12\/2026/);
 for(const club of ["FC GOA","Odisha FC"]){
  app.select("currentClub",club);assertArchivedUnavailable(app);
  assert.equal(app.nodes.get("openSelectedRival").href,"./demo-csu5.html?team="+encodeURIComponent(club)+"#rival");
  assert.notEqual(app.nodes.get("openSelectedRival").getAttribute("aria-disabled"),"true");
  assert.equal(app.nodes.get("openSelectedRival").tabIndex,0);
  app.select("visualCurrentClub",club);
  assert.equal(app.nodes.get("visualCurrentOpen").href,"./demo-csu5.html?team="+encodeURIComponent(club)+"#rival");
  assert.equal(app.nodes.get("visualCurrentOpen").getAttribute("aria-disabled"),"false");
  assert.equal(app.nodes.get("visualCurrentOpen").tabIndex,0);
 }
 assert.match(text(app,"coverageCurrent"),/Sin dato marcadores archivados/);
});

test("Piloto: semanal malformado o vacío usa nombres del diario y conserva N/D del archivo",async()=>{
 for(const live of [{...weekly(),schema:"incompatible"},{...weekly(),matches:[]}]){
  const app=await pilot({live});
  assert.equal(app.nodes.get("currentClub").disabled,false);assert.equal(app.nodes.get("currentClub").options.length,14);assert.equal(dailyCalls(app).length,1);
  app.select("currentClub","Odisha FC");assertArchivedUnavailable(app);
 }
});

test("Piloto: diario corrupto, de otra temporada o inaccesible no habilita los selectores",async()=>{
 const corrupt=fixture();corrupt.teams[0].points=99;
 for(const daily of [corrupt,{...fixture(),season:"2021/22"},null]){
  const app=await pilot({daily});
  for(const id of ["currentClub","visualCurrentClub"]){assert.equal(app.nodes.get(id).disabled,true);assert.equal(app.nodes.get(id).value,"")}
  assert.equal(app.nodes.get("visualCurrentOpen").getAttribute("aria-disabled"),"true");assert.equal(app.nodes.get("visualCurrentOpen").tabIndex,-1);
  assert.equal(app.nodes.get("openSelectedRival").getAttribute("aria-disabled"),"true");assert.equal(dailyCalls(app).length,1);
 }
});

test("Piloto: un semanal utilizable conserva su muestra y no solicita el diario para el catálogo",async()=>{
 const app=await pilot({live:weekly(),daily:null});
 assert.equal(dailyCalls(app).length,0);assert.equal(app.nodes.get("currentClub").disabled,false);assert.equal(app.nodes.get("currentClub").options.length,3);
 assert.equal(app.nodes.get("currentClub").value,"");app.select("currentClub","Odisha FC");
 assert.equal(text(app,"metricMatches"),"1");assert.equal(text(app,"metricPoints"),"0");assert.equal(text(app,"metricGoals"),"1 / 2");
 assert.equal(app.nodes.get("resultRows").children.length,1);assert.match(text(app,"currentStatus"),/MUESTRA PARCIAL/);assert.match(text(app,"currentStatus"),/2026-12-06/);
});

async function home(data){
 const dom=documentFor(homeHTML),calls=[];
 const window={document:dom.document,fetch:async url=>{calls.push(String(url));return data===null?failed():response(data)}};
 vm.runInNewContext(homeScript,{window,console,Option},{filename:"fa360-home-routes.js"});await dom.boot();
 return {...dom,calls,select(id,value){dom.nodes.get(id).value=value;dom.nodes.get(id).dispatchEvent({type:"change"})}};
}
function assertHomeFallback(app){
 for(const [id,href] of [["homeRivalOpen","./demo-csu5.html#rival"],["homePrivateOpen","./index.html#5/5"]]){
  const link=app.nodes.get(id);assert.equal(link.href,href);assert.match(link.textContent,/Catálogo no disponible/);
  assert.notEqual(link.getAttribute("aria-disabled"),"true");assert.equal(link.tabIndex,0);
 }
}

test("Portada: fallo del catálogo conserva los accesos de respaldo incluso tras cambiar temporada",async()=>{
 for(const data of [null,{...catalogue,season:"2021/22"}]){
  const app=await home(data);
  assert.equal(app.nodes.get("homeRivalClub").disabled,true);assert.equal(app.nodes.get("homePrivateClub").disabled,true);
  assertHomeFallback(app);app.select("homePrivateSeason","2025/2026");assertHomeFallback(app);
 }
});

test("Portada: catálogo válido conserva elección neutral y enlaces de club y temporada",async()=>{
 const app=await home(catalogue);
 for(const id of ["homeRivalClub","homePrivateClub"]){assert.equal(app.nodes.get(id).disabled,false);assert.equal(app.nodes.get(id).options.length,14);assert.equal(app.nodes.get(id).value,"")}
 assert.equal(app.nodes.get("homeRivalOpen").getAttribute("aria-disabled"),"true");
 app.select("homeRivalClub","FC GOA");
 assert.equal(app.nodes.get("homeRivalOpen").href,"./demo-csu5.html?team=FC%20GOA#rival");assert.equal(app.nodes.get("homeRivalOpen").tabIndex,0);
 app.select("homePrivateClub","Odisha FC");app.select("homePrivateSeason","2025/2026");
 assert.equal(app.nodes.get("homePrivateOpen").href,"./index.html?team=Odisha%20FC&season=2025%2F2026#5/5");
 assert.equal(app.nodes.get("homePrivateOpen").getAttribute("aria-disabled"),"false");assert.equal(app.nodes.get("homePrivateOpen").tabIndex,0);
});
