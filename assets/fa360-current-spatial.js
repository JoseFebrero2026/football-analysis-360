(function(root){
"use strict";
function summarize(events,teamId){
 const seen=new Set(),lanes=[0,0,0],accepted=[];
 for(const e of Array.isArray(events)?events:[]){
 if(e?.season!=="2026/27"||e.competition!=="IND_1_super-league"||e.team_id!==teamId||e.source?.review_status!=="verified"||!e.match_id||!e.event_id)continue;
 const key=JSON.stringify([e.match_id,e.event_id]);if(seen.has(key))continue;seen.add(key);
 const p=e.location;if(!p||![p.x,p.y].every(v=>Number.isFinite(v)&&v>=0&&v<=100)||e.coordinate_orientation!=="attacking_left_to_right")continue;
 if(e.phase!=="con_balon"||e.action!=="progression")continue;
 lanes[Math.min(2,Math.floor(p.y*3/100))]++;accepted.push(e);
 }
 return {available:accepted.length>0,events:accepted.length,matches:new Set(accepted.map(e=>e.match_id)).size,lanes:accepted.length?lanes.map(n=>({count:n,pct:100*n/accepted.length})):null,scope:"verified_sample_only"};
}
const api={summarize};if(typeof module!=="undefined"&&module.exports)module.exports=api;else root.FA360CurrentSpatial=api;
})(typeof globalThis!=="undefined"?globalThis:this);