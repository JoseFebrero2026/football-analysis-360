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
