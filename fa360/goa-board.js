import {sequences} from './goa-sequences.js';
const $=id=>document.getElementById(id);
const names={LP:'Pase largo',TB:'Pase al espacio',SP:'Pase',C:'Centro',H:'Cabeza',CS:'Remate',LS:'Remate lejano',THW:'Saque de banda'};
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
let all=[],rows=[],i=0,j=0,timer=null;
function pause(){
 clearInterval(timer);timer=null;$('play').textContent='▶ Reproducir';
}
function paint(){
 const {m,g,so,yes,seq,title,score}=rows[i];
 $('pick').value=i;$('game').textContent=m.home+' – '+m.away;$('score').textContent=score;
 $('side').textContent=yes?'GOL A FAVOR':'GOL EN CONTRA';$('side').style.color=yes?'#62f4ad':'#ff8886';
 $('goal').textContent=title;
 $('act').href=m.source;$('steps').href='https://www.stepout.ai/tournament/Indian%20Super%20League%202026_27/2027/matches/'+so;
 $('counter').textContent='Gol '+(i+1)+' de '+rows.length+' · '+m.date+' · '+(seq.length===1?'Solo remate':'Acción '+(j+1)+' de '+seq.length);
 $('stamp').textContent=clock(seq[j][1])+' · '+names[seq[j][3]]+' · StepOut #'+seq[j][0];
 $('back').disabled=!i;$('next').disabled=i===rows.length-1;
 $('pins').replaceChildren();$('track').replaceChildren();
 if($('events').dataset.key!==m.id+title){
  $('events').dataset.key=m.id+title;
  $('events').replaceChildren(...seq.map(([id,t,n,r],k)=>{
   const li=document.createElement('li'),b=document.createElement('button');
   b.textContent=(k+1)+' · '+clock(t)+' · '+(k===seq.length-1?g.scorer:n)+' · '+names[r];
   b.onclick=()=>{pause();j=k;paint()};li.append(b);return li;
  }));
 }
 seq.forEach(([,t,n,r,x,y],k)=>{
  const step=document.createElement('i');if(k<=j)step.className='on';$('track').append(step);
  $('events').children[k].firstChild.setAttribute('aria-current',String(k===j));
  if(k>j||seq.slice(k+1,j+1).some(e=>e[4]===x&&e[5]===y))return;
  const px=20+(10.5-x)*60,py=22+(y-.5)*48;
  const group=document.createElementNS('http://www.w3.org/2000/svg','g');
  group.innerHTML='<circle cx="'+px+'" cy="'+py+'" r="18" fill="'+(k===j?'#ffcc63':'#d7ecec')+'" stroke="#051c29" stroke-width="3"/><text x="'+px+'" y="'+(py+7)+'" text-anchor="middle" font-size="21" font-weight="bold" fill="#071e2b">'+(k+1)+'</text>';
  if(k===j)group.setAttribute('class','hot');
  $('pins').append(group);
 });
}
function pick(n){pause();i=n;j=0;paint()}
function filter(){
 rows=all.filter(r=>!$('filter').value||r.yes===($('filter').value==='yes'));
 $('pick').replaceChildren(...rows.map((r,k)=>new Option(r.m.date.slice(5).split('-').reverse().join('/')+' · '+(r.m.home==='FC Goa'?r.m.away:r.m.home)+' · '+r.title,k)));
 pick(0);
}
async function init(){
 const ledger=await (await fetch('./data/verified/isl-goal-events-2026-12-22.json')).json();
 for(const m of ledger.matches){
  const score={home:0,away:0};
  m.goals.forEach((g,n)=>{
   score[g.side]++;
   const item=sequences[m.id+'/'+n];if(!item)return;
   const [so,seq]=item;
   all.push({m,g,so,seq,score:score.home+' – '+score.away,yes:m[g.side]==='FC Goa',title:g.minute+(g.added?'+'+g.added:'')+'′ · '+g.scorer});
  });
 }
 $('filter').onchange=filter;$('pick').onchange=()=>pick(Number($('pick').value));
 $('next').onclick=()=>pick(i+1);$('back').onclick=()=>pick(i-1);
 $('play').onclick=()=>{
  if(timer){pause();return}
  if(j===rows[i].seq.length-1)j=0;
  $('play').textContent='Ⅱ Pausar';paint();
  timer=setInterval(()=>{
   if(j+1<rows[i].seq.length)j++;
   else if($('auto').checked&&i+1<rows.length){i++;j=0}
   else{pause();return}
   paint();
  },2200);
 };
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 filter();$('play').disabled=false;
 const chosen=new URLSearchParams(location.search).get('gol');
 const index=all.findIndex(r=>String(r.m.id)+'-'+r.g.minute===chosen);
 if(index>=0)pick(index);
}
init().catch(()=>{$('goal').textContent='No se pudo comprobar el acta de goles. Recarga la página.'});
