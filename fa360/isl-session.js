import {browserTools} from './isl-browser.js?v=1';
import {alternatives} from './isl-review-editions.js?v=2';
import {narration} from './isl-review-narration.js?v=3';
const $=id=>document.getElementById(id);
const time=n=>[Math.floor(n/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
const stamp=n=>Math.floor(n/3600)+':'+time(n%3600);
export function clips(data){
 if(data.season!=='2026/27')throw Error('Temporada incorrecta');
 return data.rows.flatMap(r=>{
  const ref=narration(r);
  if(!ref||!Number.isInteger(ref.start)||!Number.isInteger(ref.end)||ref.start<0||
   ref.end<=ref.start||ref.end-ref.start>30||!/^[-\w]{11}$/.test(r.edition))return [];
  const {date,key,edition:video,clubs}=r,home={name:clubs[r.home]},away={name:clubs[r.away]};
  return [{key,video,match:{id:r.match,date,home,away},times:[ref.start,ref.end],pair:home.name+' – '+away.name,
   description:time(r.previous[3])+' – '+time(r.end[3]),leagueTeam:clubs[r.team],
   priority:ref.priority,goa:Object.hasOwn(clubs,'496'),question:ref.question.split('|')[0]}];
 }).sort((a,b)=>a.match.date.localeCompare(b.match.date)||a.video.localeCompare(b.video)||a.times[0]-b.times[0]);
}
function showFeeds(row,locked){
 const box=$('otherFeeds'),links=$('feedLinks');
 const choices=locked?[]:alternatives({key:row.key,match:row.match.id,edition:row.video});
 links.replaceChildren();
 box.hidden=!choices.length;
 if(!choices.length){box.open=false;$('matchClock').textContent='';return}
 $('matchClock').textContent='Busca '+row.description+' en el reloj del partido. El tiempo del vídeo cambia según la emisión. Se abre en YouTube y puede incluir anuncios.';
 for(const feed of choices){
  const link=document.createElement('a');
  link.href=feed.href;
  link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=({hi:'Hindi',vertical:'Vertical',other:'Otra emisión'})[feed.kind]+(feed.marks.length?' · Referencia ≈ '+stamp(feed.marks[0]):'')+' ↗';
  links.append(link);
 }
}
export function prepare(data,query,play,stop,paused,localOnly=false){
 const all=clips(data),queue=[],type=$('type');
 if(!all.length)throw Error('Sin referencias');
 let index=0,locked=localOnly;
 function select(i){
  const row=queue[i];index=i;
  $('matchOption').textContent='Solo este partido · '+all.filter(r=>r.match.id===row.match.id).length;
  $('summary').textContent='JUGADA '+(i+1)+' / '+queue.length+'   ·   '+row.match.date;
  $('pair').textContent=row.pair;
  $('times').textContent='Partido '+row.description+'  ·  Emisión ≈ '+row.times.map(stamp).join(' – ');
  $('question').textContent=row.question;
  $('local').href='./revision-isl.html?filter=narrated&source=local&event='+row.key;
  $('local').hidden=false;
  const url=new URL('sesion-isl.html',location.href);
  url.searchParams.set('event',row.key);
  if(type.value!=='all')url.searchParams.set('group',type.value);
  if(locked)url.searchParams.set('source','local');
  history.replaceState(null,'',url);
  $('browser').replaceChildren(...(locked?[]:[browserTools(url)]));
  $('onlineTools').hidden=locked;
  if(locked)$('browserHelp').removeAttribute('href');
  showFeeds(row,locked);
  $('abpLink').href='./videoteca-abp.html'+(locked?'?source=local':'');
  $('one').disabled=$('play').disabled=locked;
  $('prev').disabled=locked||i===0;$('next').disabled=locked||i===queue.length-1;
  if(locked)$('status').textContent='Modo sin anuncios del reproductor: selecciona una jugada y abre una grabación autorizada. No se abrirá YouTube.';
  Array.from($('clips').children).forEach((b,n)=>b.setAttribute('aria-current',String(n===i)));
  const active=$('clips').children[i];
  if($('clips').clientHeight<$('clips').scrollHeight)
   $('clips').scrollTop=active.offsetTop-$('clips').children[0].offsetTop;
 }
 function render(key){
  const anchor=all.find(r=>r.key===key);
  const filtered=all.filter(r=>type.value==='match'?r.match.id===anchor?.match.id:type.value==='all'||r[type.value]===true);
  const target=Math.max(0,filtered.findIndex(r=>r.key===key));
  const held=queue.length&&!locked&&paused(filtered[target]);
  if(!held)stop();
  queue.splice(0,queue.length,...filtered);
  $('clips').replaceChildren(...queue.map((r,i)=>{
   const b=document.createElement('button'),s=document.createElement('span');
   b.textContent=r.pair;
   s.textContent=r.description+'  ·  '+(r.times[1]-r.times[0])+' s'+(r.priority?'  ·  Prioritaria':'');
   b.append(s);
   // Selecting a row alone must never start a remote video.
   b.onclick=()=>{
    if(i!==index){
     if(!paused(queue[i]))stop();
     else $('status').textContent='Pulsa Ver en línea para ir al nuevo corte.';
     select(i);
    }
    $(locked?'local':'one').focus();
   };
   return b;
  }));
  select(target);
  if(held)$('status').textContent='Emisión en pausa. Pulsa Ver en línea para reproducir la jugada.';
 }
 for(const opt of type.options)if(opt.value!=='match')opt.textContent+=' · '+all.filter(r=>opt.value==='all'||r[opt.value]===true).length;
 const key=query.get('event'),group=query.get('group');
 if(key&&!all.some(r=>r.key===key))throw Error('Jugada desconocida');
 if(group==='match'&&key)type.value=group;
 else if(['goa','priority'].includes(group)&&(!key||all.find(r=>r.key===key)[group]))type.value=group;
 type.onchange=()=>render(queue[index].key);
 $('play').onclick=()=>play(index,true);$('one').onclick=()=>play(index,false);
 $('prev').onclick=()=>play(index-1,false);$('next').onclick=()=>play(index+1,false);
 render(key);
 return {queue,select,lock(){
  locked=true;select(index);
 }};
}
