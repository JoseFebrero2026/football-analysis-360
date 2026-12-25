import { data } from './isl-progression-data.js';
import { all, sample, totals, label } from './isl-role-minutes.js';

const $=id=>document.getElementById(id);
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const num=n=>n.toLocaleString('es-ES');
const date=m=>m.date.slice(5).split('-').reverse().join('/');
const match=m=>date(m)+' · '+m.h+' – '+m.a;
const link=(url,text)=>'<a target="_blank" rel="noopener noreferrer" href="'+esc(url)+'">'+esc(text)+'</a>';
const table=(head,rows)=>'<table><thead><tr>'+head.map(k=>'<th>'+k+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const profile=r=>'<a href="?pid='+r.p.pid+'">'+esc(r.p.name)+'</a>';
const source=r=>['https://www.indiansuperleague.com/matchcentre/'+r.mid,r.fixture.fot,'https://www.stepout.ai/tournament/Indian%20Super%20League%202026_27/2027/matches/'+r.fixture.so];
const sorted=items=>items.sort((a,b)=>a[1].localeCompare(b[1],'es'));
const fields=['club','pid','mid','role','status','limit'];
const query=new URLSearchParams(location.search);
function options(id,title,items,value){
  $(id).replaceChildren(new Option(title,''),...items.map(([k,v])=>new Option(v,k)));
  $(id).value=String(value||'');
  if($(id).selectedIndex<0)$(id).selectedIndex=0;
}
function roster(value){
  const club=$('club').value;
  const players=data.rows.filter(p=>!club||p.club===club);
  options('pid','Todos los jugadores',sorted(players.map(p=>[p.pid,p.name+' · '+p.club])),value);
}
function matches(value){
  const ids=new Set(sample({club:$('club').value,pid:$('pid').value}).map(r=>r.mid));
  options('mid','Todos los partidos',Array.from(ids,mid=>[mid,match(data.matches[mid])]),value);
}
const player=data.rows.find(p=>p.pid===Number(query.get('pid')));
options('club','Toda la liga',sorted(Object.entries(data.clubs)),player?.club||query.get('club'));
roster(player?.pid);
matches(query.get('mid'));
options('role','Todos los puestos',sorted(totals(all).roles.map(r=>[r.role,label(r.role)])),query.get('role'));
for(const id of ['limit','status'])if([...$(id).options].some(o=>o.value===query.get(id)))$(id).value=query.get(id);
if($('mid').value)$('limit').value='';
let rows=[],page=0;
const size=20;
const passes=(r,i)=>r.channels?r.channels.slice(i,i+3).join(' / '):'N/D';
const desc=r=>r.segments.map(([role,n])=>label(role)+' · '+n+'′').join('<br>');
function games(){
  const count=Math.ceil(rows.length/size);
  $('prev').disabled=page===0;
  $('next').disabled=page+1>=count;
  $('csv').disabled=!rows.length;
  $('page').textContent=count?'Página '+(page+1)+' / '+count:'';
  $('games').innerHTML=rows.length?table(['Jugador','Partido','Puesto y minutos','Evidencia','1.ª parte','2.ª parte','Fuentes'],
   rows.slice(page*size,(page+1)*size).map(r=>[
    profile(r)+'<small>'+r.p.club+' · #'+r.p.no+'</small>',
    '<a href="?mid='+r.mid+'">'+match(r.fixture)+'</a><small>'+r.t.fm+' ante '+r.t.opp+'</small>',
    desc(r)+(r.t.sub?'<small>Entrada '+esc(r.t.sub[0])+'</small>':''),
    '<b class="'+(r.keeper||r.doc?'ok':'pending')+'">'+r.kind+'</b>'+(r.alert?'<small>Revisar · '+r.alert+'</small>':''),
    passes(r,0),passes(r,3),source(r).map((url,i)=>link(url,['ISL','FotMob','StepOut'][i])).join(' · ')
   ])):'<p>Sin participaciones para estos filtros.</p>';
  $('games').scrollLeft=0;
}
function render(){
  const state=Object.fromEntries(fields.map(k=>[k,$(k).value]).filter(([,v])=>v));
  history.replaceState(null,'',location.pathname+'?'+new URLSearchParams(state));
  rows=sample(state);
  page=0;
  const s=totals(rows);
  $('stats').innerHTML=[[new Set(rows.map(r=>r.p.pid)).size,'Jugadores'],[s.minutes,'Minutos seleccionados'],[s.documented,'Minutos documentados'],[s.pending,'Minutos por confirmar']].map(([n,k])=>'<div><b>'+num(n)+'</b><small>'+k+'</small></div>').join('');
  $('roles').innerHTML=rows.length?table(['Puesto','Doc.','Pend.'],s.roles.map(r=>{
    const scale=100/s.minutes;
    return [label(r.role)+'<div class="stack"><span style="width:'+r.confirmed*scale+'%"></span><i style="width:'+r.pending*scale+'%"></i></div>',
     '<b class="ok">'+num(r.confirmed)+'</b>','<b class="pending">'+num(r.pending)+'</b>'];
  })):'Sin tramos seleccionados.';
  const changes=rows.filter(r=>r.doc), alerts=rows.filter(r=>r.alert);
  $('changes').innerHTML=changes.map(r=>'<article>'+profile(r)+' · '+match(r.fixture)+'<p class="hint">'+esc(r.doc.note)+'</p><div class="scroll">'+
    table(['Tramo','Puesto','Min','Prog.','Área'],r.segments.map(([role,n,time,a,b,c,d])=>[time,label(role),n,a+'/'+b,c+'/'+d]))+'</div><small>Completados / intentados · '+r.doc.sources.map((url,i)=>link(url,'Crónica '+(i+1))).join(' · ')+' · '+link(source(r)[0],'Acta')+'</small></article>').join('')+
    (alerts.length?'<article><b class="pending">Cambios de banda por revisar</b><p class="hint">Indicios por origen de los pases. Minuto y función pendientes de vídeo.</p>'+alerts.map(r=>profile(r)+' · '+match(r.fixture)+' · '+r.alert).join('<br>')+'</article>':'')+
    (!changes.length&&!alerts.length?'<p>Sin cambios documentados ni alertas de banda en esta muestra. Esto no acredita que se mantuviera el mismo puesto todo el partido.</p>':'');
  games();
}
for(const field of fields)$(field).onchange=()=>{
  if(field==='club')roster();
  if(field==='club'||field==='pid')matches();
  if(field==='mid')$('limit').value='';
  if(field==='limit')$('mid').value='';
  render();
};
for(const [btn,step]of [['prev',-1],['next',1]])$(btn).onclick=()=>{page+=step;games();$('games').scrollIntoView({block:'start'});};
$('csv').onclick=()=>{
 const body=[['ISL','Fecha','Local','Visitante','ID jugador','Jugador','Equipo','Puesto','Minutos','Evidencia','Tramo','Progresivos completados','Intentos progresivos','Al área completados','Intentos al área','Alerta de partido','Acta','Alineación','Acciones','Crónica']];
 for(const r of rows)for(const [role,n,time,a,b,c,d]of r.segments)body.push([r.mid,r.fixture.date,r.fixture.h,r.fixture.a,r.p.pid,r.p.name,r.p.club,label(role),n,r.kind,time,a,b,c,d,r.alert,...source(r),r.doc?.sources.join(' ')]);
 const csv=body.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n');
 const a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
 a.download='FA360_ISL_minutos_por_puesto.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000);
};
render();
