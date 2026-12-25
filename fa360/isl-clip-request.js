// Do not contact a third party, submit a form or persist media. The user reviews
// a draft and exports only references to already catalogued public broadcasts.
export const draft = `Subject: ISL 2026/27 | Request for no-fee academic access to match footage

Dear ISL Media Team,

I am developing FOOTBALL ANALYSIS 360° as a university football analysis project in Spain. Could you grant written permission, at no cost, for local playback of authorised match recordings and excerpts of up to 30 seconds for private academic presentations and internal coaching analysis?

Could we start with two uncut passages, preferably from the tactical camera, including the ball going out of play and the restart? All times below refer to the match clock.
• Chennaiyin FC v Kerala Blasters FC, 31 October 2026, match 194653, 16:20–17:40. We are checking whether the entries at 16:43 and 16:44 refer to one corner or two.
• Odisha FC v FC Goa, 9 December 2026, match 194679, 92:30–93:30. The broadcast cuts to a replay. We would like to confirm whether the awarded corner was taken, by whom and when.

If full matches are available, we would appreciate starting with FC Goa and extending to other ISL fixtures where permitted. Otherwise, could you provide selected clips or confirm the two events from the match logs?

We would keep files on the authorised device. The public site would not host or distribute the footage. Please specify permitted audiences, territory, attribution, retention and editing conditions, or direct me to the relevant rights holder. A separate written agreement would be required for any public use.

Many thanks,
[Your name]
FOOTBALL ANALYSIS 360°`;
export const clipName=r=>'FA360_'+r.key+'.mp4';
export function clipSheet(rows){
 const clean=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
 const table=[['File name','Date','Home','Away','Action','Beneficiary','Reference video ID','Start s (estimate)','End s (estimate)']];
 for(const r of rows){
  if(r.local||!r.times||!r.video)continue;
  table.push([clipName(r),r.match.date,r.match.home.name,r.match.away.name,r.description||r.situation,
   r.teamId===r.match.home.id?r.match.home.name:r.match.away.name,r.video,...r.times]);
 }
 return table.map(row=>row.map(clean).join(';')).join('\r\n');
}
export function matchClips(files,rows){
 const byName=new Map(rows.filter(r=>!r.local&&r.video&&r.times).map(r=>[clipName(r),r]));
 const matched=[],seen=new Set();
 for(const file of files){
  const r=byName.get(file.name);
  if(!r||seen.has(file.name))continue;
  seen.add(file.name);matched.push([file,r.key]);
 }
 return matched;
}
export function bindClips(rows,localFiles,refresh){
 const csv=document.getElementById("clipSheet"),input=document.getElementById("clipFiles"),out=document.getElementById("clipReport");
 csv.disabled=!rows.some(r=>r.video&&r.times&&!r.local);
 csv.onclick=()=>{
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob(['\ufeff',clipSheet(rows)],{type:'text/csv;charset=utf-8'}));
  a.download='FA360_ISL_Clips.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
 };
 input.onchange=async()=>{
  const files=Array.from(input.files),matched=matchClips(files,rows);
  let n=0;input.value='';input.disabled=true;
  try{
   for(const [file,key] of matched){
    const url=URL.createObjectURL(file),probe=document.createElement("video");
    out.textContent="Comprobando "+file.name;
    try{
     await new Promise((resolve,reject)=>{
      const timer=setTimeout(reject,12000);
      probe.onerror=()=>{clearTimeout(timer);reject()};
      probe.onloadedmetadata=()=>{clearTimeout(timer);resolve()};
      probe.preload="metadata";probe.src=url;
     });
     if(!Number.isFinite(probe.duration)||probe.duration<=0||probe.duration>30||!probe.videoWidth||localFiles.has(key))throw Error();
     localFiles.set(key,{file,name:file.name,url,duration:probe.duration,times:[0,probe.duration]});n++;
    }catch{URL.revokeObjectURL(url)}finally{probe.removeAttribute('src');probe.load()}
   }
   if(n)refresh();
   out.textContent=n+" de "+files.length+" vinculados."+(n<files.length?" Revisa el nombre exacto, la selección, la duración y los duplicados.":"");
  }finally{input.disabled=false}
 };
}

// These are match-clock review intervals, separate from the estimated broadcast clips.
export const reviewRequests = [
 ['194653','2026-10-31','Chennaiyin FC','Kerala Blasters FC','16:20','17:40','135 / 20','One or two separate corners at 16:43 and 16:44?'],
 ['194679','2026-12-09','Odisha FC','FC Goa','92:30','93:30','151','Was the awarded corner taken? Please confirm taker and time.']
];
// Alternate IDs cross-checked by date, home and away in the ISL match ledger.
const matchNumbers={
 "IND_1_super-league_25d0456c2c38f4294fb1": "194687",
 "IND_1_super-league_7b05fe823a9b9bc4bf7b": "194688",
 "IND_1_super-league_bcec4f584b4bb143bdd8": "194689",
 "IND_1_super-league_ff1a7d04921efd0f2628": "194691",
 "IND_1_super-league_377a1af9f62427b4eda8": "194692",
 "IND_1_super-league_8a38b2e8562b367b8387": "194693",
 "IND_1_super-league_3a9fc810405b0ac899ef": "194694",
 "IND_1_super-league_f03656e75e4efcfd8dc3": "194696",
 "IND_1_super-league_105bcfa4a8697e84fa18": "194697"
};
// Generate text only for a match with an archive reference, without contacting anyone.
export function matchRequest(m){
 const id=String(matchNumbers[m.id]||m.id);
 if(!m.replay||!/^\d+$/.test(id)||!/^[-\w]{11}$/.test(m.video||""))return null;
 const check=reviewRequests.find(row=>row[0]===id);
 const scope=check?'Please prioritise the uninterrupted match-clock interval '+check[4]+' to '+check[5]+'. '+check[7]+' A match-log confirmation would also help.':'If a full recording is unavailable, may we request selected passages instead?';
 const title=m.home+' v '+m.away+' ('+m.date+', ISL '+id+')';
 return {id,check,text:`Subject: ISL 2026/27 | No-fee footage request | ${title}

Dear ISL Media Team,

For FOOTBALL ANALYSIS 360°, a university football analysis project in Spain, could you provide an authorised recording of ${title} at no cost? A tactical camera angle would be ideal.

${scope}

Could you confirm in writing whether we may store the file locally and prepare clips of up to 30 seconds for private academic presentations and internal coaching analysis? We will not upload or redistribute the footage. Please specify permitted users, territory, attribution and retention period, or direct us to the rights holder.

Broadcast reference: https://www.youtube.com/watch?v=${m.video}

Thank you,
[Your name]
FOOTBALL ANALYSIS 360°`};
}
export function requestsFor(matches,recordings,broadcasts){
 const rows=new Map();
 for(const m of matches){
  const number=matchNumbers[m.id]||m.id;
  if(recordings.has(m.id)||!/^\d+$/.test(number)||!/^[-\w]{11}$/.test(broadcasts[m.id]||''))continue;
  rows.set(number,[number,m.date,m.home.name,m.away.name,'Full match','https://www.youtube.com/watch?v='+broadcasts[m.id],
   'Request only - permission required for local playback and private coaching analysis']);
 }
 return [...rows.values()].sort((a,b)=>a[1].localeCompare(b[1]));
}
function exportList(file,items){
 const csv=items.map(row=>row.map(x=>'"'+String(x).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';')).join('\r\n');
 const link=document.createElement('a');link.href=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
 link.download='FA360_ISL_'+file+'.csv';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),60000);
}
export function requestInventory(matches,recordings,broadcasts){
 const rows=requestsFor(matches,recordings,broadcasts);
 const label=document.getElementById('requestScope'),download=document.getElementById('requestList');
 label.textContent='Partidos con referencia oficial por solicitar · '+rows.length;
 download.disabled=!rows.length;
 download.onclick=()=>exportList('Matches',[['Match ID','Date','Home','Away','Scope','Broadcast reference','Use'],...rows]);
 document.getElementById('requestCorners').onclick=()=>exportList('Corner_review',[['Match ID','Date','Home','Away','Match clock from','Match clock to','Event ref','Verification requested'],...reviewRequests]);
}
