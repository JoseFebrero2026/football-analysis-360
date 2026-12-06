/* FOOTBALL ANALYSIS 360° — escudos ISL 2026/27.
 * URLs obtenidas de las imágenes de club publicadas en https://www.indiansuperleague.com/clubs
 * Verificación visual: 2026-12-06. Se enlazan recursos remotos; no se almacenan ni redistribuyen.
 * El escudo identifica al club, NO proporciona métricas ni una licencia para su explotación.
 */
(function(global){
"use strict";
const LEAGUE="IND_1_super-league";
const BASE="https://www.indiansuperleague.com/static-assets/images/club/";
const SOURCE="https://www.indiansuperleague.com/clubs";
const VERIFIED="2026-12-06";
const CLUBS=Object.freeze({
 "BENGALURU FC":Object.freeze({name:"Bengaluru FC",id:"656"}),
 "CHENNAIYIN FC":Object.freeze({name:"Chennaiyin FC",id:"505"}),
 "CHURCHILL BROTHERS":Object.freeze({name:"Churchill Brothers SC",id:"1101"}),
 "EAST BENGAL FC":Object.freeze({name:"East Bengal FC",id:"1102"}),
 "FC GOA":Object.freeze({name:"FC Goa",id:"496"}),
 "INTER KASHI":Object.freeze({name:"Inter Kashi FC",id:"2354"}),
 "KERALA BLASTERS FC":Object.freeze({name:"Kerala Blasters FC",id:"498"}),
 "MOHUN BAGAN SUPER GIANT":Object.freeze({name:"Mohun Bagan Super Giant",id:"1874"}),
 "MUMBAI CITY FC":Object.freeze({name:"Mumbai City FC",id:"506"}),
 "NORTHEAST UNITED FC":Object.freeze({name:"NorthEast United FC",id:"504"}),
 "ODISHA FC":Object.freeze({name:"Odisha FC",id:"1499"}),
 "PUNJAB FC":Object.freeze({name:"Punjab FC",id:"1252"}),
 "SPORTING CLUB DELHI":Object.freeze({name:"Sporting Club Delhi",id:"3234"})
});
const ALIASES=Object.freeze({
 "CHURCHILL BROTHERS FC":"CHURCHILL BROTHERS",
 "CHURCHILL BROTHERS SC":"CHURCHILL BROTHERS",
 "INTER KASHI FC":"INTER KASHI",
 "KERALA BLASTERS":"KERALA BLASTERS FC",
 "MOHUN BAGAN SG":"MOHUN BAGAN SUPER GIANT",
 "MUMBAI CITY":"MUMBAI CITY FC",
 "NORTHEAST UNITED":"NORTHEAST UNITED FC"
});
function normal(name){return String(name||"").trim().replace(/\s+/g," ").toUpperCase()}
function get(league,team){
 if(league!==LEAGUE)return null;
 const key=normal(team),entry=CLUBS[ALIASES[key]||key];
 if(!entry)return null;
 return Object.freeze({name:entry.name,id:entry.id,crest:BASE+entry.id+".png?v=103.77",
  source:SOURCE,verified_at:VERIFIED,delivery:"remote-official-site"});
}
function list(){return Object.keys(CLUBS).map(key=>get(LEAGUE,key))}
global.FA360ISLOfficialCrests=Object.freeze({get,list});
})(typeof window!=="undefined"?window:globalThis);
