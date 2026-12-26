import {all,assigned,label} from './isl-role-minutes.js?v=20261225q';
import {data} from './isl-progression-data.js';
const $=id=>document.getElementById(id);
const roles=new Map();
for(const g of all)for(const s of g.segments){
 if(!g.t.fm||!/^\d(?:-\d)+$/.test(g.t.fm)||s[0]==='GK'||!assigned(g,s[0]))continue;
 if(!roles.has(s[0]))roles.set(s[0],new Set());
 roles.get(s[0]).add(g.t.fm);
}
const params=new URLSearchParams(location.search);
const setOption=(field,value)=>{if([...$(field).options].some(o=>o.value===value))$(field).value=value};
for(const role of [...roles.keys()].sort((a,b)=>label(a).localeCompare(label(b),'es')))$('pos').add(new Option(label(role),role));
setOption('pos',params.get('pos')||'RCB');
function formation(value){
 $('shape').replaceChildren(...[...roles.get($('pos').value)].sort().map(shape=>new Option(shape,shape)));
 setOption('shape',value);
}
formation(params.get('shape')||'4-2-3-1');
for(const id of ['metric','min','venue'])setOption(id,params.get(id));
const clubSelect=document.createElement('select'),rivalSelect=document.createElement('select'),period=document.createElement('select');
function picker(selector,id,title){
 const field=document.createElement('label');
 selector.id=id;field.append(title,selector);
 document.querySelector('.filters').prepend(field);
 selector.onchange=draw;
}
picker(period,'fa-period','Partidos');
picker(rivalSelect,'fa-opponent','Rival');
picker(clubSelect,'fa-club','Equipo');
const clubs=Object.entries(data.clubs).sort((a,b)=>a[1].localeCompare(b[1]));
for(const input of [clubSelect,rivalSelect]){
 input.add(new Option('Todos',''));
 for(const [code,name] of clubs)input.add(new Option(name,code));
}
const {clubIds,clubs:names}=await import('./isl-summary.js?v=209d');
const initial=names[clubIds.indexOf(params.get('clubId'))];
setOption('fa-club',clubs.find(([,name])=>name===initial)?.[0]||'');
setOption('fa-opponent',params.get('opponent'));
function periods(preferred,day){
 const code=clubSelect.value;
 const fixtures=Object.entries(data.matches).filter(([,m])=>!code||[m.h,m.a].includes(code))
  .sort((a,b)=>b[1].date.localeCompare(a[1].date)||b[0].localeCompare(a[0]));
 period.replaceChildren(new Option('Todos','all'));
 if(code)for(const k of ['5','3','1'])period.add(new Option('Últimos '+k,k));
 for(const [id,m] of fixtures)period.add(new Option(m.date+' · '+m.h+' – '+m.a,id));
 const same=fixtures.filter(([,m])=>m.date===day);
 setOption('fa-period',same.length===1?same[0][0]:preferred);
}
periods(params.get('range'),params.get('matchDate'));
clubSelect.onchange=()=>{periods(['1','3','5'].includes(period.value)?period.value:'all');draw()};
function draw(fromLeague=false){
 const current=new URLSearchParams(location.search);
 const lang=document.documentElement.lang, fmt=(n,d=0)=>n.toLocaleString(lang,{minimumFractionDigits:d,maximumFractionDigits:d});
 const [role,shape,venue,min,metric]=['pos','shape','venue','min','metric'].map(id=>{const v=$(id).value;current.set(id,v);return v});
 const club=clubSelect.value,opponent=rivalSelect.value,range=period.value;
 const index=names.indexOf(data.clubs[club]),day=data.matches[range]?.date||null;
 for(const key of ['clubId','opponent','range','matchDate'])if(fromLeague!==true||!['clubId','range','matchDate'].includes(key))current.delete(key);
 if(fromLeague!==true&&index>=0)current.set('clubId',clubIds[index]);
 if(opponent)current.set('opponent',opponent);
 if(fromLeague!==true){if(day&&club)current.set('matchDate',day);else if(range!=='all')current.set('range',range);}
 current.set('lang',lang);history.replaceState(null,'','?'+current+location.hash);
 if(fromLeague!==true)window.dispatchEvent(new CustomEvent('fa360-context',{detail:{index,range,day}}));
 const last=['1','3','5'].includes(range)?new Set([...period.options].filter(o=>data.matches[o.value]).slice(0,+range).map(o=>o.value)):null;
 const group=new Map();
 for(const g of all){
  if(club&&g.p.club!==club||opponent&&opponent!==(g.fixture.h===g.p.club?g.fixture.a:g.fixture.h))continue;
  if(last&&!last.has(String(g.mid))||day&&String(g.mid)!==range)continue;
  if(g.t.fm!==shape||venue&&venue!==(g.fixture.h===g.p.club?'home':'away'))continue;
  for(const s of g.segments){
   if(s[0]!==role||!assigned(g,role))continue;
   const item=group.get(g.p.pid)||{p:g.p,minutes:0,games:new Set(),hit:0,attempt:0};
   item.minutes+=s[1];item.games.add(g.mid);item.hit+=s[+metric];item.attempt+=s[+metric+1];group.set(g.p.pid,item);
  }
 }
 const rows=[...group.values()].filter(r=>r.minutes>=+min);
 for(const r of rows)r.rate=90*r.hit/r.minutes;
 rows.sort((a,b)=>b.rate-a.rate||b.minutes-a.minutes||a.p.name.localeCompare(b.p.name));
 const n=rows.length,peak=rows[0]?.rate||1;
 $('players').textContent=fmt(n);$('minutes').textContent=fmt(rows.reduce((s,r)=>s+r.minutes,0));
 $('games').textContent=fmt(new Set(rows.flatMap(r=>[...r.games])).size);
 $('median').textContent=n?fmt((rows[Math.floor(n/2)].rate+rows[Math.floor((n-1)/2)].rate)/2,2):'—';
 $('heading').textContent=metric==='3'?'Pases progresivos completados':'Pases completados al área';
 $('noRows').hidden=!!n;
 $('ranking').replaceChildren(...rows.map(r=>{
  const row=document.createElement('tr'),name=row.insertCell(),team=document.createElement('small');
  name.append(r.p.name,team);team.textContent=data.clubs[r.p.club];
  const cell=row.insertCell();cell.innerHTML='<div class="track"><b></b><span class="meter"><i></i></span></div>';
  cell.querySelector('b').textContent=fmt(r.rate,2);cell.querySelector('i').style.width=(100*r.rate/peak)+'%';
  for(const v of [r.minutes,r.games.size,r.hit,r.attempt])row.insertCell().textContent=fmt(v);
  const a=document.createElement('a');a.textContent='Ver tramos';a.href='minutos-isl.html?pid='+r.p.pid+'&role='+role+'&status=documented&formation='+shape+'&venue='+venue;row.insertCell().append(a);
  return row;
 }));
}
$('pos').onchange=()=>{
 formation($('shape').value);
 $('metric').value=/^(L|R)?(W|F|M$|AM)$|^(CF|AM|SS|ST)$/.test($('pos').value)?'5':'3';
 draw();
};
for(const id of ['shape','venue','min','metric'])$(id).onchange=draw;
addEventListener('fa360-context',e=>{const d=e.detail||{};if(d.origin!=='leagueAnalytics')return;
 clubSelect.value=clubs.find(([,name])=>name===d.name)?.[0]||'';periods(d.range,d.day);draw(true);
});
addEventListener('fa360-language',draw);draw();
